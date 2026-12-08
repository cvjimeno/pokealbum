-- Pokémon Collection · esquema de Supabase
-- Una colección compartida por las personas de la lista "members".
-- Las definiciones de sets y cartas viven en el repo (sets/*.json); aquí solo se guarda qué tenéis.

-- 1. Quién puede usar la app (emails que inician sesión con enlace mágico)
create table if not exists public.members (
  email text primary key,
  name  text
);
alter table public.members enable row level security;
revoke all on public.members from anon, authenticated;

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.members
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

-- 2. La colección: cuántas copias hay de cada carta
create table if not exists public.collection (
  set_code   text not null,
  card_id    text not null,
  count      integer not null default 1 check (count >= 0 and count < 1000),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (set_code, card_id)
);
alter table public.collection enable row level security;
revoke all on public.collection from anon;
grant select, insert, update, delete on public.collection to authenticated;

drop policy if exists "members read"   on public.collection;
drop policy if exists "members insert" on public.collection;
drop policy if exists "members update" on public.collection;
drop policy if exists "members delete" on public.collection;
create policy "members read"   on public.collection for select to authenticated using (public.is_member());
create policy "members insert" on public.collection for insert to authenticated with check (public.is_member());
create policy "members update" on public.collection for update to authenticated using (public.is_member()) with check (public.is_member());
create policy "members delete" on public.collection for delete to authenticated using (public.is_member());

create or replace function public.touch_collection()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists collection_touch on public.collection;
create trigger collection_touch before insert or update on public.collection
  for each row execute function public.touch_collection();

-- 3. Cambios en directo entre móviles
do $$
begin
  alter publication supabase_realtime add table public.collection;
exception when duplicate_object then null;
end $$;

-- 4. Miembros (cambia los emails)
-- insert into public.members (email, name) values ('tu@email.com', 'Carlos'), ('hermano@email.com', 'Hermano');
