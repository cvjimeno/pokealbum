-- Quien puede marcar tus cartas puede también crear álbumes en tu colección (1.79.0).
-- Borrarlos sigue siendo solo del dueño. can_edit ya exige ser miembro.
drop policy if exists "insert albums" on public.albums;
create policy "insert albums" on public.albums for insert to authenticated with check (public.can_edit(user_id));
