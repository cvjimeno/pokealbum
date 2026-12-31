// Servidor de Supabase de esta copia de la app. Vacío = modo local (cada uno guarda sus cartas en su navegador).
// La web pública se publica siempre vacía (ver .github/workflows/pages.yml). Para usar tu propio servidor:
//   - conéctalo desde «Ajustes → Servidor» (se guarda solo en tu navegador), o
//   - si publicas tu propia copia, pon la URL y la clave en las variables del repo (SUPABASE_URL, SUPABASE_KEY).
// Aquí solo va la clave PUBLICABLE (sb_publishable_…). NUNCA la secreta (sb_secret_… o service_role).
export const SUPABASE_URL = "";
export const SUPABASE_KEY = "";
// Estadísticas anónimas (Umami, sin cookies): el id del sitio («Website ID»). Vacío = sin estadísticas.
// En la web pública lo pone la variable UMAMI del alojamiento, para que las copias no cuenten aquí.
export const UMAMI = "";
// Cuentas opcionales de la web pública (supabase/08_publico.sql): la URL del Supabase, su clave PUBLICABLE y el id de cliente de Google.
// Vacío = sin cuentas. En la web pública los pone el workflow desde las variables CLOUD_URL, CLOUD_KEY y GOOGLE_CLIENT_ID del repo.
export const CLOUD_URL = "";
export const CLOUD_KEY = "";
export const GOOGLE_CLIENT_ID = "";
// Correo para avisar de fallos (Ajustes → «Avisar de un fallo o dar una idea»). Vacío = no sale. En la web pública es PRIVACY_EMAIL, el de la política de privacidad.
export const CONTACT = "";
