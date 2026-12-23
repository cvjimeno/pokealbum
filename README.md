# PokéAlbum

Álbum de colecciones de cartas Pokémon TCG: cada carta es un hueco de la carpeta, se toca para marcarla y se cuentan las repes. Incluye una Pokédex nacional (1025 Pokémon y sus formas) y un «Álbum Pokédex» para marcar qué Pokémon tienes en alguna carta. Funciona en el móvil como app (PWA) y sin conexión.

![Base Set completo, en carpeta de 3×3](docs/img/base-set-completo.webp)

## Pruébalo

👉 **https://cvjimeno.github.io/pokealbum/**

La web pública funciona en **modo local**: no hay cuentas ni servidor, lo que marques se guarda en tu navegador y nadie más lo ve. En el móvil, «Añadir a pantalla de inicio» para tenerla como app.

Capturas con una colección de ejemplo (no son datos de nadie real):

| | |
|---|---|
| ![Inicio con el progreso de cada set](docs/img/inicio.webp) | ![Página Sets con pestañas de idioma](docs/img/sets.webp) |
| Inicio, con el progreso por idioma y los sets casi completos | Sets: pestañas de idioma, buscador, fecha y logo de cada set |
| ![151 en vista cuadrícula](docs/img/151-en-progreso.webp) | ![Álbum Pokédex filtrado por iniciales](docs/img/album-pokedex-iniciales.webp) |
| 151 en vista «Cuadrícula»: cartas grandes con nombre, rareza y número | Álbum Pokédex, tema «Iniciales» (en «Filtros») |
| ![Pokédex: legendarios de la Gen 4](docs/img/pokedex-legendarios.webp) | ![Ajustes: idioma y servidor](docs/img/ajustes-servidor.webp) |
| Pokédex: legendarios de la Gen 4 | Ajustes: idioma de la app y servidor propio |

| En el móvil | | |
|---|---|---|
| ![Un set en el móvil](docs/img/movil-set.webp) | ![Sets en el móvil](docs/img/movil-sets.webp) | ![Álbum Pokédex en el móvil](docs/img/movil-album.webp) |

- **Sets en inglés, español, japonés y coreano** y colecciones especiales (Amazing, TAG TEAM, Rainbow, BREAK, VMAX…). Cada set se ve como **carpeta** (hojas de 2×2 a 4×4 bolsillos) o como **cuadrícula** de cartas grandes en tres tamaños, con modo repes, «Copiar faltas» y filtros por rareza, tipo e ilustrador.
- **Rarezas** e **Ilustradores**: todas las cartas de una rareza o de un artista, juntando la misma carta en sus distintos idiomas.
- **Tus propios álbumes**: carpetas con las cartas que quieras, reordenables.
- **Pokédex** con filtros por generación, tipo y **tema**: iniciales, legendarios, singulares (míticos), pseudolegendarios, ultraentes, paradoja, fósiles, bebés y Eevee con sus evoluciones. Tema y generación se combinan (p. ej. legendarios de la Gen 4).

> La web cuenta visitas de forma anónima con [GoatCounter](https://www.goatcounter.com) (sin cookies ni datos personales; solo qué secciones se abren y desde qué tipo de dispositivo). Los navegadores conectados a un servidor propio no cuentan, y en «Compartir y ajustes → Estadísticas» puedes desactivarlo en cualquiera. Tus cartas nunca salen de tu navegador.
>
> Al ser modo local, si borras los datos del navegador se borra tu colección, y no se sincroniza entre dispositivos. Para eso, monta tu propio servidor 👇

## Móntalo tú

Con tu propio proyecto gratuito de [Supabase](https://supabase.com) tienes cuentas, sincronización entre dispositivos y la opción de compartir tu colección (solo ver, o ver y marcar) con quien tú invites. Nadie más puede crearse cuenta en tu servidor.

1. **Crea un proyecto en Supabase** y, en el editor SQL, ejecuta en orden los archivos de [`supabase/`](supabase/): `schema.sql`, `02_albums.sql`, `03_seguridad.sql`, `04_wishes.sql` y `05_privado.sql`.
2. **Invita a tu gente** (también a ti): en el editor SQL,
   ```sql
   insert into public.members (email) values ('tu@email.com'), ('tu-amigo@email.com') on conflict do nothing;
   ```
   Solo esos emails pueden crear cuenta y ver o tocar datos. Para quitar a alguien, bórralo de `members`.
3. **Cierra los registros**: Authentication → Sign In / Providers → desactiva *Allow new users to sign up* (la lista de miembros ya lo impide, esto es una segunda cerradura). Para el primer acceso de cada invitado, créale la cuenta en Authentication → Users → *Add user*, o vuelve a activarlo un momento mientras entra.
4. **URL de la app**: Authentication → URL Configuration → pon como *Site URL* (y en *Redirect URLs*) la dirección donde vayas a usar la app.
5. **Conecta la app** con la URL del proyecto y la **clave publicable** (`sb_publishable_…`, en Project Settings → API Keys). Nunca la secreta. Dos formas:
   - **Sin publicar nada**: abre la web pública (o tu copia) → «Compartir y ajustes» → **Servidor** → Conectar. Se guarda solo en ese navegador. Desde ahí, «Copiar enlace para otro dispositivo» te da un enlace que conecta otro móvil de un toque; pásaselo a tus invitados.
   - **Tu propia copia en GitHub Pages**: haz un fork, en Settings → Pages elige *GitHub Actions* como origen y, en Settings → Secrets and variables → Actions → **Variables**, crea `SUPABASE_URL` y `SUPABASE_KEY`. El workflow [`pages.yml`](.github/workflows/pages.yml) los mete en `config.js` al publicar. Sin esas variables, tu copia sale en modo local.

### Cómo se protege
- Las reglas RLS hacen que cada uno vea solo lo suyo y lo que le han compartido, y que solo marque en colecciones ajenas si le dieron permiso.
- `05_privado.sql` exige además estar en la lista `members` para todo, y un trigger impide crear cuentas con emails fuera de ella.
- La clave publicable puede ir en el navegador: sin cuenta invitada no sirve de nada. La secreta no debe salir nunca del panel de Supabase.

## Para desarrollar
- HTML + JS sin compilación: sirve la carpeta con cualquier servidor estático (`python3 -m http.server`).
- **Colecciones**: cada set es `sets/<código>.json` (mismo formato que `sets/m6a.json`), listado en `sets/index.json`, con imágenes en `cards/<código>/thumb/<id>.webp` (≈200 px) y `cards/<código>/big/<id>.webp` (≈400 px), o URLs completas en `img`/`big`. Los sets en inglés se pueden generar desde [pokemon-tcg-data](https://github.com/PokemonTCG/pokemon-tcg-data).
- **Pokédex**: `sets/pokedex.json` (de PokeAPI). Cada carta lleva `dex` con sus números de Pokédex.
- Supabase devuelve como mucho 1000 filas por consulta: las listas se leen con `selectAll()` y las escrituras masivas van con `upsertAll()` (ver [docs/SIGUIENTE.md](docs/SIGUIENTE.md)).
- Al publicar una versión, sube a la vez `APP_VERSION`/`APP_BUILD` en `app.js`, `version.json`, los `?v=` de `index.html` y `sw.js`, y `const V` de `sw.js`.

Las ilustraciones son propiedad de The Pokémon Company / Nintendo / Creatures / GAME FREAK; este es un proyecto personal sin ánimo de lucro.
