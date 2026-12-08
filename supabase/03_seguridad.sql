-- PokeAlbum · ajustes de seguridad que sugiere el asesor de Supabase. Se puede ejecutar varias veces.
-- La función del trigger de alta no debe poder llamarse desde la API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
-- Fijar search_path en las funciones que no lo tenían.
alter function public.my_email() set search_path = public;
alter function public.touch_collection() set search_path = public;
