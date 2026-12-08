-- PokeAlbum · lista de deseos de sets: cada usuario marca qué sets quiere que se añadan a la app.
-- Se puede ejecutar varias veces.
create table if not exists public.wishes (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  set_id     text not null check (char_length(set_id) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (user_id, set_id)
);
alter table public.wishes enable row level security;

drop policy if exists "read wishes"   on public.wishes;
drop policy if exists "add wish"      on public.wishes;
drop policy if exists "remove wish"   on public.wishes;
-- Los votos (qué set, sin email) los ve cualquiera con cuenta, para contar; cada uno solo toca los suyos.
create policy "read wishes" on public.wishes for select to authenticated using (true);
create policy "add wish"    on public.wishes for insert to authenticated with check (user_id = auth.uid());
create policy "remove wish" on public.wishes for delete to authenticated using (user_id = auth.uid());

revoke all on public.wishes from anon;
grant select, insert, delete on public.wishes to authenticated;
