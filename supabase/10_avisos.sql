-- Avisos: «Avisar de un fallo o dar una idea», en Ajustes. Con o sin cuenta.
-- Va después de 09_visible.sql. Se puede ejecutar varias veces. No toca cartas, álbumes ni wishlists.
--
-- Desde la app solo se puede enviar, con send_feedback(). Nadie puede leer, cambiar ni borrar avisos: se miran en el panel.
-- Contra abusos: 2000 caracteres por aviso, 5 al día por conexión, 200 al día y 3000 guardados entre todos.
-- De quién lo manda solo queda lo que escriba. Para contar esos 5, se guarda un día un código que no permite saber su IP sin la clave de abajo.

create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  msg        text not null check (char_length(msg) between 3 and 2000),
  contact    text check (char_length(contact) <= 120),
  version    text check (char_length(version) <= 20),
  browser    text check (char_length(browser) <= 300),
  done       boolean not null default false,
  sender     text
);
create index if not exists feedback_created on public.feedback (created_at);
create table if not exists public.feedback_key (one boolean primary key default true check (one), k text not null default gen_random_uuid()::text);
insert into public.feedback_key default values on conflict do nothing;
alter table public.feedback enable row level security;
alter table public.feedback_key enable row level security;
revoke all on public.feedback, public.feedback_key from public, anon, authenticated;

-- true = guardado. Con msg vacío no guarda nada: así sabe la app si el servidor tiene avisos
create or replace function public.send_feedback(msg text, contact text default null, version text default null, browser text default null)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  m text := btrim(coalesce(send_feedback.msg, ''), E' \t\r\n');
  h json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(h ->> 'cf-connecting-ip', btrim(split_part(h ->> 'x-forwarded-for', ',', 1)));
  who text;
begin
  -- limpieza: también al abrir Ajustes, para que se haga aunque no llegue ningún aviso
  update public.feedback f set sender = null where f.sender is not null and f.created_at < now() - interval '1 day';
  delete from public.feedback f where f.created_at < now() - interval '1 year';
  if m = '' then return false; end if;
  if char_length(m) not between 3 and 2000 then raise exception using errcode = 'PT400', message = 'el aviso tiene que tener entre 3 y 2000 caracteres'; end if;
  perform pg_advisory_xact_lock(7203110);   -- de uno en uno: dos envíos a la vez no se saltan el tope
  if coalesce(ip, '') <> '' then
    who := (select encode(sha256(convert_to(k.k || ip, 'UTF8')), 'hex') from public.feedback_key k);
    if (select count(*) from public.feedback f where f.sender = who) >= 5 then
      raise exception using errcode = 'PT429', message = 'demasiados avisos seguidos';
    end if;
  end if;
  if (select count(*) from public.feedback f where f.created_at > now() - interval '1 day') >= 200 or (select count(*) from public.feedback) >= 3000 then
    raise exception using errcode = 'PT429', message = 'demasiados avisos';
  end if;
  insert into public.feedback (msg, contact, version, browser, sender)
  values (m, nullif(left(btrim(coalesce(send_feedback.contact, '')), 120), ''), left(send_feedback.version, 20), left(send_feedback.browser, 300), who);
  return true;
end $$;
revoke all on function public.send_feedback(text, text, text, text) from public, anon, authenticated;
grant execute on function public.send_feedback(text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- Para leerlos:            select id, created_at, msg, contact, version, browser from public.feedback where not done order by id desc;
-- Para marcar uno visto:   update public.feedback set done = true where id = 1;
