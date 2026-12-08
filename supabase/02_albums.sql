-- PokeAlbum · álbumes personalizados (carpetas propias con las cartas que tú elijas)
-- Se puede ejecutar varias veces sin problema.

create table if not exists public.albums (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  cols       integer not null default 3 check (cols between 2 and 5),
  rows       integer not null default 3 check (rows between 2 and 5),
  slots      jsonb not null default '[]'::jsonb,   -- ["m6a:019", null, "base1:4", …] un hueco por bolsillo
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists albums_user_idx on public.albums (user_id);
alter table public.albums enable row level security;

drop policy if exists "view albums"   on public.albums;
drop policy if exists "insert albums" on public.albums;
drop policy if exists "update albums" on public.albums;
drop policy if exists "delete albums" on public.albums;
-- Quien puede ver tu colección ve tus álbumes; quien puede marcar, puede reordenarlos. Crear y borrar, solo tú.
create policy "view albums"   on public.albums for select to authenticated using (public.can_view(user_id));
create policy "insert albums" on public.albums for insert to authenticated with check (user_id = auth.uid());
create policy "update albums" on public.albums for update to authenticated using (public.can_edit(user_id)) with check (public.can_edit(user_id));
create policy "delete albums" on public.albums for delete to authenticated using (user_id = auth.uid());

create or replace function public.touch_album()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists albums_touch on public.albums;
create trigger albums_touch before update on public.albums
  for each row execute function public.touch_album();

revoke all on public.albums from anon;
grant select, insert, update, delete on public.albums to authenticated;
