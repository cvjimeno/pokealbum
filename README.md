# PokeAlbum

Álbum de colecciones de cartas Pokémon TCG: cada carta es un hueco de la carpeta, se toca para marcarla y se cuentan las repes. Funciona como app en el móvil (PWA). Cada persona entra con su email y tiene su propia colección, que puede compartir con otros (solo ver, o ver y marcar).

App: https://cvjimeno.github.io/pokealbum/

- **App**: HTML + JS sin compilación, publicada con GitHub Pages.
- **Datos**: Supabase. Login con enlace mágico; tablas `profiles`, `shares` y `collection` con reglas RLS (cada uno ve lo suyo y lo que le han compartido).
- **Colecciones**: cada set es un `sets/<código>.json` con sus cartas e imágenes en `cards/<código>/thumb` y `cards/<código>/big`.

## Puesta en marcha
1. En Supabase, ejecuta `supabase/schema.sql`.
2. Rellena `config.js` con la URL del proyecto y la **clave publicable** (nunca la secreta).
3. En Supabase → Authentication → URL Configuration, pon la URL de GitHub Pages como Site URL.
4. Activa GitHub Pages (Settings → Pages → rama `main`, carpeta raíz).

## Añadir una colección
1. Crea `sets/<código>.json` (mismo formato que `sets/m6a.json`) y añádela a `sets/index.json`.
2. Copia las imágenes en `cards/<código>/thumb/<id>.webp` (≈200 px) y `cards/<código>/big/<id>.webp` (≈400 px).

Las ilustraciones son propiedad de The Pokémon Company / Nintendo / Creatures / GAME FREAK; este es un proyecto personal sin ánimo de lucro.
