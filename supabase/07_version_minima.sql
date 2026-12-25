-- PokeAlbum · versión mínima para guardar cartas. Se puede ejecutar varias veces sin problema.
--
-- Por qué: hasta la 1.41, al volver la conexión la app subía la colección entera que tenía en memoria. Una pestaña
-- olvidada en el ordenador con esa versión devolvía al servidor cartas ya borradas. Eso no se arregla publicando una
-- versión nueva, porque la pestaña vieja sigue con su código: tiene que rechazarla el servidor.
--
-- Cómo: desde la 1.44.0 la app se presenta en cada petición (X-Client-Info: pokealbum/1.44.0). Aquí se rechaza añadir o
-- cambiar cartas a quien no se presente o lleve una versión menor. Leer y quitar cartas sigue funcionando.
-- El editor SQL del panel no pasa por la API y no le afecta.
--
-- Actualiza la app en tus dispositivos ANTES de ejecutarlo. Para quitarlo:
--   drop trigger if exists collection_min_version on public.collection;

create or replace function public.check_app_version()
returns trigger language plpgsql set search_path = public as $$
declare
  minima  constant int[] := array[1, 44, 0];
  headers constant text  := nullif(current_setting('request.headers', true), '');
  version text;
begin
  if headers is null then return null; end if;   -- no viene de la API
  version := substring(headers::json ->> 'x-client-info' from 'pokealbum/(\d{1,6}\.\d{1,6}\.\d{1,6})');
  if version is null or string_to_array(version, '.')::int[] < minima then
    raise exception using errcode = 'PT426', message = 'versión antigua de PokéAlbum: recarga la página';
  end if;
  return null;
end $$;
revoke execute on function public.check_app_version() from public, anon, authenticated;

drop trigger if exists collection_min_version on public.collection;
create trigger collection_min_version before insert or update on public.collection
  for each statement execute function public.check_app_version();
