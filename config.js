// Servidor de Supabase de esta copia de la app. Vacío = modo local (cada uno guarda sus cartas en su navegador).
// La web pública se publica siempre vacía (ver .github/workflows/pages.yml). Para usar tu propio servidor:
//   - conéctalo desde «Compartir y ajustes → Servidor» (se guarda solo en tu navegador), o
//   - si publicas tu propia copia, pon la URL y la clave en las variables del repo (SUPABASE_URL, SUPABASE_KEY).
// Aquí solo va la clave PUBLICABLE (sb_publishable_…). NUNCA la secreta (sb_secret_… o service_role).
export const SUPABASE_URL = "";
export const SUPABASE_KEY = "";
// Estadísticas anónimas (Umami, sin cookies): id del sitio. Vacío = sin estadísticas.
// En la web pública lo pone el workflow desde la variable UMAMI_ID del repo, para que las copias no cuenten aquí.
export const UMAMI_ID = "";
