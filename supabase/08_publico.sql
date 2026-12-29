-- PokéAlbum · cuentas para cualquiera, entrando con Google, en el mismo servidor que los miembros.
-- Va después de schema.sql y 02 a 07. Se puede ejecutar varias veces. No borra ni cambia ninguna carta, álbum ni wishlist.
--
-- Qué cambia:
--   1. Se puede crear cuenta con Google. Con correo y contraseña siguen entrando solo los de la lista `members`.
--   2. Quien no es miembro ve y toca solo lo suyo. Compartir por correo sigue siendo cosa de miembros.
--   3. Topes por cuenta, para que nadie llene la base de datos.
--   4. Cada uno puede borrar su cuenta desde la app. Las de los miembros, no: solo desde el panel.
-- Mientras Google y «Allow new users to sign up» estén apagados en el panel, sigue sin poder entrar nadie nuevo.

-- 1. Altas
create or replace function public.only_members()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and (
    exists (select 1 from public.members m where m.email = lower(new.email))
    or new.raw_app_meta_data ->> 'provider' = 'google'   -- lo pone el servidor: no se puede falsear desde la app
  ) then return new; end if;
  raise exception 'PokeAlbum: con correo solo entran los miembros; usa Google';
end $$;
revoke execute on function public.only_members() from public, anon, authenticated;

-- 2. Lo propio siempre; lo de otro, solo entre miembros y si lo ha compartido
create or replace function public.can_view(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select owner = auth.uid() or (public.is_member()
    and exists (select 1 from public.shares s where s.owner_id = owner and s.viewer_email = public.my_email()));
$$;
create or replace function public.can_edit(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select owner = auth.uid() or (public.is_member()
    and exists (select 1 from public.shares s where s.owner_id = owner and s.viewer_email = public.my_email() and s.can_edit));
$$;
create or replace function public.is_member_id(who uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p join public.members m on m.email = lower(p.email) where p.id = who);
$$;
revoke all on function public.can_view(uuid), public.can_edit(uuid), public.is_member_id(uuid) from public, anon;
grant execute on function public.can_view(uuid), public.can_edit(uuid), public.is_member_id(uuid) to authenticated;

drop policy if exists "insert albums" on public.albums;
drop policy if exists "delete albums" on public.albums;
create policy "insert albums" on public.albums for insert to authenticated with check (user_id = auth.uid());
create policy "delete albums" on public.albums for delete to authenticated using (user_id = auth.uid());
drop policy if exists "read wishes" on public.wishes;
drop policy if exists "add wish"    on public.wishes;
drop policy if exists "remove wish" on public.wishes;
-- los miembros ven lo que piden los miembros, como hasta ahora; lo que pide el resto se mira con la consulta del final
create policy "read wishes" on public.wishes for select to authenticated using (user_id = auth.uid() or (public.is_member() and public.is_member_id(user_id)));
create policy "add wish"    on public.wishes for insert to authenticated with check (user_id = auth.uid());
create policy "remove wish" on public.wishes for delete to authenticated using (user_id = auth.uid());
revoke truncate, references, trigger on public.profiles, public.shares, public.collection, public.albums, public.wishes, public.wishlists from anon, authenticated;
revoke insert, delete on public.profiles from anon, authenticated;

-- 3. Topes. «not valid» = no se repasa lo que ya hay, solo lo que se guarde desde ahora
alter table public.collection drop constraint if exists collection_ids_ok;
alter table public.collection add constraint collection_ids_ok check (set_code ~ '^[A-Za-z0-9_-]{1,40}$' and card_id ~ '^[A-Za-z0-9_-]{1,60}$') not valid;
alter table public.albums drop constraint if exists albums_size_ok;
alter table public.albums add constraint albums_size_ok check (jsonb_typeof(slots) = 'array' and octet_length(slots::text) <= 60000) not valid;
alter table public.wishlists drop constraint if exists wishlists_size_ok;
alter table public.wishlists add constraint wishlists_size_ok check (octet_length(items::text) <= 60000) not valid;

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

-- 4. Borrar mi cuenta: solo la de quien llama, con todo lo suyo
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if public.is_member() then raise exception 'la cuenta de un miembro se borra desde el panel'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

notify pgrst, 'reload schema';

-- Para ver qué sets pide la gente:
--   select set_id, count(*) from public.wishes group by 1 order by 2 desc;
