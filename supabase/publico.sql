-- PokéAlbum · servidor PÚBLICO: cuentas opcionales para cualquiera, entrando con Google.
-- Va en un proyecto de Supabase nuevo y vacío, aparte del privado: no ejecutes aquí los otros archivos ni este en el privado.
-- Se puede ejecutar varias veces sin problema.
--
-- Diferencias con el privado (schema.sql y siguientes): no hay perfiles ni se comparte por correo, cada cuenta solo
-- ve lo suyo, hay topes por cuenta para que nadie llene la base de datos y cada uno puede borrar su cuenta desde la app.

-- 1. Tablas. Al borrar la cuenta se borra todo lo suyo (on delete cascade)
create table if not exists public.collection (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  set_code   text not null check (set_code ~ '^[A-Za-z0-9_-]{1,40}$'),
  card_id    text not null check (card_id ~ '^[A-Za-z0-9_-]{1,60}$'),
  count      integer not null default 1 check (count between 1 and 999),
  updated_at timestamptz not null default now(),
  primary key (user_id, set_code, card_id)
);
create table if not exists public.albums (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  cols       integer not null default 3 check (cols between 2 and 5),
  rows       integer not null default 3 check (rows between 2 and 5),
  slots      jsonb not null default '[]'::jsonb check (jsonb_typeof(slots) = 'array' and octet_length(slots::text) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists albums_user_idx on public.albums (user_id);
create table if not exists public.wishlists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  items      jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and octet_length(items::text) <= 60000),
  created_at timestamptz not null default now()
);
create index if not exists wishlists_user_idx on public.wishlists (user_id);
create table if not exists public.wishes (          -- sets que la gente pide añadir
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  set_id     text not null check (char_length(set_id) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (user_id, set_id)
);

-- 2. Cada cuenta, solo lo suyo. Sin cuenta no se ve nada
do $$
declare t text;
begin
  foreach t in array array['collection', 'albums', 'wishlists', 'wishes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- 3. Fecha del último cambio
create or replace function public.touch_row()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
revoke execute on function public.touch_row() from public, anon, authenticated;
drop trigger if exists collection_touch on public.collection;
create trigger collection_touch before insert or update on public.collection for each row execute function public.touch_row();
drop trigger if exists albums_touch on public.albums;
create trigger albums_touch before update on public.albums for each row execute function public.touch_row();

-- 4. Topes por cuenta: muy por encima de una colección real
create or replace function public.check_quota()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n bigint; tope constant bigint := tg_argv[0]::bigint;
begin
  execute format('select max(c) from (select count(*) c from public.%I where user_id in (select distinct user_id from nuevas) group by user_id) t', tg_table_name) into n;
  if n > tope then raise exception using errcode = 'PT413', message = 'has llegado al máximo que se puede guardar en una cuenta'; end if;
  return null;
end $$;
revoke execute on function public.check_quota() from public, anon, authenticated;
drop trigger if exists collection_quota on public.collection;
create trigger collection_quota after insert on public.collection referencing new table as nuevas for each statement execute function public.check_quota(30000);
drop trigger if exists albums_quota on public.albums;
create trigger albums_quota after insert on public.albums referencing new table as nuevas for each statement execute function public.check_quota(50);
drop trigger if exists wishlists_quota on public.wishlists;
create trigger wishlists_quota after insert on public.wishlists referencing new table as nuevas for each statement execute function public.check_quota(50);
drop trigger if exists wishes_quota on public.wishes;
create trigger wishes_quota after insert on public.wishes referencing new table as nuevas for each statement execute function public.check_quota(3000);

-- 5. Borrar mi cuenta: solo la de quien llama, con todo lo suyo
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

notify pgrst, 'reload schema';

-- Para ver qué sets pide la gente:
--   select set_id, count(*) from public.wishes group by 1 order by 2 desc;
