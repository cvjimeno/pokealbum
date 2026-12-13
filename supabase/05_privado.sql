-- PokeAlbum · servidor privado: solo entran los emails de la lista de miembros.
-- Se puede ejecutar varias veces. Ejecútalo después de schema.sql, 02, 03 y 04.
--
-- Qué hace:
--   1. Crea la tabla `members` (lista de invitados). Nadie la puede leer ni tocar desde la app:
--      solo tú, desde el editor SQL del panel de Supabase.
--   2. Impide crear cuentas con un email que no esté en la lista (también por enlace mágico).
--   3. Todas las reglas (RLS) exigen además ser miembro: aunque alguien tuviera una cuenta vieja,
--      no ve ni toca nada.
--   4. La lista de deseos de sets deja de ser legible por cualquiera con cuenta: solo miembros.
--   5. En tu perfil solo se puede cambiar el nombre (no el email que usan las reglas de compartir).
--
-- Después de ejecutarlo, añade a tu gente (cambia los emails):
--   insert into public.members (email) values ('tu@email.com'), ('tu-amigo@email.com') on conflict do nothing;
-- Y en Authentication → Sign In / Providers desactiva «Allow new users to sign up».

-- 1. Lista de miembros
create table if not exists public.members (
  email    text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);
alter table public.members enable row level security;   -- sin políticas: nadie la ve desde la API
revoke all on public.members from public, anon, authenticated;

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members m where m.email = public.my_email());
$$;
revoke all on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

-- 2. No se crean cuentas fuera de la lista
create or replace function public.only_members()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is null or not exists (select 1 from public.members m where m.email = lower(new.email)) then
    raise exception 'PokeAlbum: este servidor es privado y este email no está invitado';
  end if;
  return new;
end $$;
revoke execute on function public.only_members() from public, anon, authenticated;
drop trigger if exists only_members on auth.users;
create trigger only_members before insert on auth.users
  for each row execute function public.only_members();

-- 3. Ver y marcar: tienes que ser miembro, además de dueño o invitado
create or replace function public.can_view(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and (
    owner = auth.uid()
    or exists (select 1 from public.shares s where s.owner_id = owner and s.viewer_email = public.my_email()));
$$;
create or replace function public.can_edit(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and (
    owner = auth.uid()
    or exists (select 1 from public.shares s where s.owner_id = owner and s.viewer_email = public.my_email() and s.can_edit));
$$;
-- collection y la edición/lectura de albums ya usan can_view / can_edit.

drop policy if exists "owner manages shares" on public.shares;
drop policy if exists "viewer sees shares"  on public.shares;
create policy "owner manages shares" on public.shares for all to authenticated
  using (owner_id = auth.uid() and public.is_member()) with check (owner_id = auth.uid() and public.is_member());
create policy "viewer sees shares" on public.shares for select to authenticated
  using (viewer_email = public.my_email() and public.is_member());

drop policy if exists "read profiles" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read profiles" on public.profiles for select to authenticated using (
  public.is_member() and (
    id = auth.uid()
    or exists (select 1 from public.shares s where s.owner_id = profiles.id and s.viewer_email = public.my_email())
    or exists (select 1 from public.shares s where s.owner_id = auth.uid() and s.viewer_email = lower(profiles.email))));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_member()) with check (id = auth.uid() and public.is_member());
-- 5. del perfil solo se puede cambiar el nombre
revoke update on public.profiles from authenticated;
grant update (name) on public.profiles to authenticated;

drop policy if exists "insert albums" on public.albums;
drop policy if exists "delete albums" on public.albums;
create policy "insert albums" on public.albums for insert to authenticated with check (user_id = auth.uid() and public.is_member());
create policy "delete albums" on public.albums for delete to authenticated using (user_id = auth.uid() and public.is_member());

-- 4. Lista de deseos: solo miembros
drop policy if exists "read wishes" on public.wishes;
drop policy if exists "add wish"    on public.wishes;
drop policy if exists "remove wish" on public.wishes;
create policy "read wishes" on public.wishes for select to authenticated using (public.is_member());
create policy "add wish"    on public.wishes for insert to authenticated with check (user_id = auth.uid() and public.is_member());
create policy "remove wish" on public.wishes for delete to authenticated using (user_id = auth.uid() and public.is_member());
