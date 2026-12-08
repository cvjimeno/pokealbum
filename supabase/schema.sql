-- PokeAlbum · esquema de Supabase
-- Cada usuario tiene su propia colección. Puede compartirla con otros emails,
-- en modo "ver" o "ver y editar". Las cartas de cada set viven en el repo (sets/*.json).

-- 1. Perfiles (se crean solos al registrarse)
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  email      text not null,
  name       text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Compartir: el dueño da acceso a un email
create table if not exists public.shares (
  owner_id     uuid not null default auth.uid() references auth.users on delete cascade,
  viewer_email text not null check (viewer_email = lower(viewer_email)),
  can_edit     boolean not null default false,
  created_at   timestamptz not null default now(),
  primary key (owner_id, viewer_email)
);
alter table public.shares enable row level security;

create or replace function public.my_email()
returns text language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.can_view(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select owner = auth.uid()
      or exists (select 1 from public.shares s where s.owner_id = owner and s.viewer_email = public.my_email());
$$;
create or replace function public.can_edit(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select owner = auth.uid()
      or exists (select 1 from public.shares s where s.owner_id = owner and s.viewer_email = public.my_email() and s.can_edit);
$$;
revoke all on function public.can_view(uuid), public.can_edit(uuid) from public, anon;
grant execute on function public.can_view(uuid), public.can_edit(uuid), public.my_email() to authenticated;

-- Políticas de shares: el dueño gestiona las suyas; el invitado ve las que le afectan
drop policy if exists "owner manages shares" on public.shares;
drop policy if exists "viewer sees shares"  on public.shares;
create policy "owner manages shares" on public.shares for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "viewer sees shares" on public.shares for select to authenticated
  using (viewer_email = public.my_email());

-- Perfiles: uno ve el suyo y el de quien comparte con él (o con quien comparte)
drop policy if exists "read profiles" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read profiles" on public.profiles for select to authenticated using (
  id = auth.uid()
  or exists (select 1 from public.shares s where s.owner_id = profiles.id and s.viewer_email = public.my_email())
  or exists (select 1 from public.shares s where s.owner_id = auth.uid() and s.viewer_email = lower(profiles.email))
);
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- 3. Colecciones
create table if not exists public.collection (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  set_code   text not null,
  card_id    text not null,
  count      integer not null default 1 check (count >= 0 and count < 1000),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (user_id, set_code, card_id)
);
alter table public.collection enable row level security;

drop policy if exists "view collection"   on public.collection;
drop policy if exists "insert collection" on public.collection;
drop policy if exists "update collection" on public.collection;
drop policy if exists "delete collection" on public.collection;
create policy "view collection"   on public.collection for select to authenticated using (public.can_view(user_id));
create policy "insert collection" on public.collection for insert to authenticated with check (public.can_edit(user_id));
create policy "update collection" on public.collection for update to authenticated using (public.can_edit(user_id)) with check (public.can_edit(user_id));
create policy "delete collection" on public.collection for delete to authenticated using (public.can_edit(user_id));

create or replace function public.touch_collection()
returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists collection_touch on public.collection;
create trigger collection_touch before insert or update on public.collection
  for each row execute function public.touch_collection();

-- 4. Permisos: nada para anónimos
revoke all on public.profiles, public.shares, public.collection from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.shares, public.collection to authenticated;

-- 5. Cambios en directo
do $$ begin alter publication supabase_realtime add table public.collection;
exception when duplicate_object then null; end $$;
