-- Colección visible con un enlace, y seguir la de otros.
-- Va después de 08_publico.sql. Se puede ejecutar varias veces. No borra ni cambia ninguna carta, álbum ni wishlist.
--
-- Qué cambia:
--   1. Cada uno puede hacer visible su colección con un nombre (`showcases`). Por defecto, nadie la enseña.
--   2. Quien tenga el enlace ve el nombre y las cartas, con o sin cuenta. Nunca el correo, los álbumes ni las wishlists.
--   3. Con cuenta se puede seguir (`follows`). Si el dueño la oculta, deja de verse al momento, también para quien le sigue.
-- No hay forma de listar las colecciones visibles: hay que saber el nombre.

create table if not exists public.showcases (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 24),
  name       text not null check (char_length(name) between 2 and 24 and name = btrim(name) and name ~ '^[[:alnum:]][[:alnum:] ._''-]*$'),
  visible    boolean not null default false,
  blocked    boolean not null default false,   -- solo desde el panel: para ocultar un nombre ofensivo o que suplante a alguien
  created_at timestamptz not null default now(),
  constraint showcases_reserved check (slug !~ '(pokemon|pokealbum|holoalbum|nintendo|gamefreak|creatures)' and slug not in ('admin', 'oficial', 'official', 'soporte', 'support', 'ayuda', 'help'))
);
alter table public.showcases enable row level security;
drop policy if exists "read my showcase"   on public.showcases;
drop policy if exists "create my showcase" on public.showcases;
drop policy if exists "change my showcase" on public.showcases;
create policy "read my showcase"   on public.showcases for select to authenticated using (user_id = (select auth.uid()));
create policy "create my showcase" on public.showcases for insert to authenticated with check (user_id = (select auth.uid()));
create policy "change my showcase" on public.showcases for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.showcases from public, anon, authenticated;
grant select on public.showcases to authenticated;
grant insert (slug, name, visible), update (slug, name, visible) on public.showcases to authenticated;

create table if not exists public.follows (
  follower   uuid not null references auth.users on delete cascade,
  owner      uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, owner),
  check (follower <> owner)
);
create index if not exists follows_owner on public.follows (owner);
alter table public.follows enable row level security;
drop policy if exists "read my follows" on public.follows;
drop policy if exists "stop following"  on public.follows;
create policy "read my follows" on public.follows for select to authenticated using (follower = (select auth.uid()));
create policy "stop following"  on public.follows for delete to authenticated using (follower = (select auth.uid()));
revoke all on public.follows from public, anon, authenticated;
grant select, delete on public.follows to authenticated;   -- se empieza a seguir con follow(), que comprueba que sea visible

-- a quién sigo de los que siguen siendo visibles
create or replace function public.following()
returns table (id uuid, name text, slug text) language sql stable security definer set search_path = '' as $$
  select s.user_id, s.name, s.slug from public.follows f join public.showcases s on s.user_id = f.owner
  where f.follower = auth.uid() and s.visible and not s.blocked order by f.created_at, s.slug;
$$;
create or replace function public.followers()
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.follows where owner = auth.uid();
$$;
create or replace function public.follow(who text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  if auth.uid() is null then raise exception using errcode = 'PT401', message = 'sin sesión'; end if;
  select s.user_id into o from public.showcases s where s.slug = who and s.visible and not s.blocked;
  if o is null or o = auth.uid() then return null; end if;
  if (select count(*) from public.follows where follower = auth.uid()) >= 200 then
    raise exception using errcode = 'PT413', message = 'has llegado al máximo de personas que puedes seguir';
  end if;
  insert into public.follows (follower, owner) values (auth.uid(), o) on conflict do nothing;
  return o;
end $$;

-- lo que ve quien abre el enlace: el nombre y las cartas en una sola respuesta. Nada más del dueño
create or replace function public.showcase(who text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', s.name, 'slug', s.slug,
    'mine', s.user_id is not distinct from auth.uid(),
    'following', exists (select 1 from public.follows f where f.owner = s.user_id and f.follower = auth.uid()),
    'cards', coalesce((select json_object_agg(t.set_code, t.m) from (
      select c.set_code, json_object_agg(c.card_id, c.count) m from public.collection c where c.user_id = s.user_id and c.count > 0 group by c.set_code) t), '{}'::json),
    'last', coalesce((select json_agg(l.r) from (
      select c.set_code || ':' || c.card_id r from public.collection c where c.user_id = s.user_id and c.count > 0 and c.set_code <> 'dexalbum'
      order by c.updated_at desc, c.set_code, c.card_id limit 100) l), '[]'::json))
  from public.showcases s where s.slug = who and s.visible and not s.blocked;
$$;
revoke all on function public.following(), public.followers(), public.follow(text), public.showcase(text) from public, anon, authenticated;
grant execute on function public.following(), public.followers(), public.follow(text), public.showcase(text) to authenticated;
grant execute on function public.showcase(text) to anon;

-- quien sigue lee las cartas, y solo las cartas. Se suma a la regla que ya había, sin tocarla
drop policy if exists "view followed collection" on public.collection;
create policy "view followed collection" on public.collection for select to authenticated using (user_id in (select f.id from public.following() f));

notify pgrst, 'reload schema';

-- Para ocultar una colección desde el panel (nombre ofensivo o que suplanta a alguien):
--   update public.showcases set blocked = true where slug = 'el-nombre';
