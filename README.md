**Español** · [English](README.en.md)

# HoloAlbum

Álbum de colecciones de cartas Pokémon TCG: cada carta es un hueco de la carpeta, se toca para marcarla y se cuentan las repes. Incluye una Pokédex nacional (1025 Pokémon y sus formas) y un «Álbum Pokédex» para marcar qué Pokémon tienes en alguna carta. Funciona en el móvil como app (PWA) y sin conexión.

Hecho por [Carlos VJ](https://carlosvj.com).

![Base Set completo, en carpeta de 3×3](docs/img/base-set-completo.webp)

## Pruébalo

👉 **https://holoalbum.carlosvj.com/**

La web pública se puede usar **sin cuenta**: lo que marques se guarda en tu navegador y nadie más lo ve. Si quieres tener tus cartas en varios dispositivos, puedes entrar con Google. En el móvil, «Añadir a pantalla de inicio» para tenerla como app.

Capturas con una colección de ejemplo (no son datos de nadie real):

| | |
|---|---|
| ![Inicio con el progreso de la colección](docs/img/inicio.webp) | ![Página Sets, por eras](docs/img/sets.webp) |
| Inicio: por dónde seguir, sets en marcha, carta del día y lo último añadido | Sets: todos por eras desde 1996, con pestañas de idioma, buscador, código impreso y logo |
| ![151 en vista cuadrícula](docs/img/151-en-progreso.webp) | ![Una carta en grande](docs/img/carta-grande.webp) |
| 151 en «Cuadrícula», con el mismo set en otros idiomas arriba | La carta en grande: en qué idiomas existe, su precio orientativo y más cartas de ese Pokémon |
| ![Buscar Eevee en todos los sets](docs/img/buscar.webp) | ![Sets en tabla](docs/img/sets-tabla.webp) |
| Buscar en todos los sets e idiomas, con «Ver en color» (con un tic: las que tienes) | Los sets en tabla. Los que aún no están en la app se pueden pedir |
| ![Un álbum propio de Eevee y sus evoluciones](docs/img/album-propio.webp) | ![Álbum Pokédex](docs/img/album-pokedex.webp) |
| Un álbum propio, con cartas de varios sets | Álbum Pokédex: qué Pokémon tienes y cuáles te faltan |
| ![Inicio en modo oscuro](docs/img/inicio-oscuro.webp) | ![151 en modo oscuro](docs/img/151-oscuro.webp) |
| Inicio en modo oscuro | Un set en modo oscuro |

| En el móvil | | | |
|---|---|---|---|
| ![Inicio en el móvil](docs/img/movil-inicio.webp) | ![Un set en el móvil](docs/img/movil-set.webp) | ![Una carta en grande en el móvil](docs/img/movil-carta.webp) | ![Buscar en el móvil](docs/img/movil-buscar.webp) |

- **247 sets, en inglés, español, japonés y coreano** (y nueve en chino: 151, 30 aniversario y los siete Gem Pack): todas las expansiones grandes en inglés desde 1999, y en japonés las de 2023 a hoy. También hay colecciones especiales (Amazing, TAG TEAM, Rainbow, BREAK, VMAX…). Cada set se ve como **carpeta** (hojas de 2×2 a 4×4 bolsillos) o como **cuadrícula** de cartas grandes en tres tamaños, con modo repes, «Copiar faltas» y filtros por rareza, tipo e ilustrador.
- **Rarezas** e **Ilustradores**: todas las cartas de una rareza o de un artista, juntando la misma carta en sus distintos idiomas.
- **La carta en grande**: pasa cartas con el dedo, las flechas, la rueda o la barra, salta a la misma ilustración en otro idioma, mira su precio orientativo y ábrela en Cardmarket.
- **Buscar** en todos los sets e idiomas a la vez, por nombre, set, número, ilustrador, rareza, año, tipo o región, y combinándolos («pikachu 2000», «eevee evoluciones», «me faltan charizard»). Perdona erratas.
- **Ver en color** enseña a todo color también las que te faltan, y **Bloquear** evita marcar cartas sin querer.
- **Sets por eras**: todos los publicados en inglés y japonés desde 1996, estén o no en la app, en cuadrícula o en tabla. Desde ahí se piden los que faltan, en el idioma que quieras.
- **Tus propios álbumes**: carpetas con las cartas que quieras, reordenables.
- **Wishlists**: listas de cartas que quieres, aparte de las que tienes.
- **Pokédex** con filtros por generación, tipo y **tema**: iniciales, legendarios, singulares (míticos), pseudolegendarios, ultraentes, paradoja, fósiles, bebés y Eevee con sus evoluciones. Tema y generación se combinan (p. ej. legendarios de la Gen 4).

> La web cuenta visitas de forma anónima con [Umami](https://umami.is) (sin cookies ni datos personales: qué secciones se abren, unas pocas acciones, como añadir la primera carta, y desde qué país, idioma y tipo de dispositivo). Los navegadores conectados a un servidor propio no cuentan, y en «Compartir y ajustes → Estadísticas» puedes desactivarlo en cualquiera. Sin cuenta, tus cartas nunca salen de tu navegador.
>
> Al ser modo local, si borras los datos del navegador se borra tu colección. Guarda de vez en cuando una **copia de seguridad** en «Ajustes»; también sirve para llevarla a otro dispositivo. Para que se sincronice sola, monta tu propio servidor 👇

## Móntalo tú

Con tu propio proyecto gratuito de [Supabase](https://supabase.com) tienes cuentas, sincronización entre dispositivos y la opción de compartir tu colección (solo ver, o ver y marcar) con quien tú invites. Nadie más puede crearse cuenta en tu servidor.

1. **Crea un proyecto en Supabase** y, en el editor SQL, ejecuta en orden los archivos de [`supabase/`](supabase/): `schema.sql`, `02_albums.sql`, `03_seguridad.sql`, `04_wishes.sql`, `05_privado.sql`, `06_wishlists.sql` y `07_version_minima.sql`.
2. **Invita a tu gente** (también a ti): en el editor SQL,
   ```sql
   insert into public.members (email) values ('tu@email.com'), ('tu-amigo@email.com') on conflict do nothing;
   ```
   Solo esos emails pueden crear cuenta y ver o tocar datos. Para quitar a alguien, bórralo de `members`.
3. **Cierra los registros**: Authentication → Sign In / Providers → desactiva *Allow new users to sign up* (la lista de miembros ya lo impide, esto es una segunda cerradura). Para el primer acceso de cada invitado, créale la cuenta en Authentication → Users → *Add user*, o vuelve a activarlo un momento mientras entra.
4. **URL de la app**: Authentication → URL Configuration → pon como *Site URL* (y en *Redirect URLs*) la dirección donde vayas a usar la app.
5. **Conecta la app** con la URL del proyecto y la **clave publicable** (`sb_publishable_…`, en Project Settings → API Keys). Nunca la secreta. Dos formas:
   - **Sin publicar nada**: abre la web pública (o tu copia) → «Ajustes» → **Servidor** → Conectar. Se guarda solo en ese navegador. Desde ahí, «Copiar enlace para otro dispositivo» te da un enlace que conecta otro móvil de un toque; pásaselo a tus invitados.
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
- Al publicar una versión, sube a la vez `APP_VERSION`/`APP_BUILD` en `app.js`, `version.json`, los `?v=` de `index.html`, `sw.js` y el `import` de `i18n.js` en `app.js`, y `const V` de `sw.js`.

## Autor y derechos

© 2026 [Carlos VJ](https://carlosvj.com). Todos los derechos reservados.

El código se puede mirar, no reutilizar: no es de código abierto. Puedes montar una copia para tu uso personal como se explica arriba, pero no publicarla como tuya, venderla ni usarla en otro producto sin permiso. El aviso completo está en [LICENSE](LICENSE).

Los nombres, las cartas y las ilustraciones de Pokémon son propiedad de The Pokémon Company / Nintendo / Creatures / GAME FREAK y este aviso no los cubre. HoloAlbum es un proyecto personal sin ánimo de lucro, sin relación con esas empresas.
