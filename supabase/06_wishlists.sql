-- PokeAlbum · wishlists: listas de cartas que quieres, aparte de las que tienes (tabla `collection`).
-- No confundir con `wishes` (04_wishes.sql), que es para pedir sets. Se puede ejecutar varias veces sin problema.

create table if not exists public.wishlists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  items      jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),   -- ["me2pt5:272", "m6a:019", …]
  created_at timestamptz not null default now()
);
create index if not exists wishlists_user_idx on public.wishlists (user_id);
alter table public.wishlists enable row level security;

drop policy if exists "view wishlists"   on public.wishlists;
drop policy if exists "insert wishlists" on public.wishlists;
drop policy if exists "update wishlists" on public.wishlists;
drop policy if exists "delete wishlists" on public.wishlists;
-- Quien puede ver tu colección ve tus wishlists; quien puede marcar tus cartas también puede crearlas, cambiarlas y borrarlas.
create policy "view wishlists"   on public.wishlists for select to authenticated using (public.can_view(user_id));
create policy "insert wishlists" on public.wishlists for insert to authenticated with check (public.can_edit(user_id));
create policy "update wishlists" on public.wishlists for update to authenticated using (public.can_edit(user_id)) with check (public.can_edit(user_id));
create policy "delete wishlists" on public.wishlists for delete to authenticated using (public.can_edit(user_id));

revoke all on public.wishlists from public, anon, authenticated;
grant select, insert, delete on public.wishlists to authenticated;
grant update (name, items) on public.wishlists to authenticated;   -- el dueño no se cambia
notify pgrst, 'reload schema';
