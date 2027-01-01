# Notas de trabajo

## Publicación y dirección (1.93.0)

- `scripts/publicar.py` deja la web en `_site/`. Lo usa Cloudflare Pages (`holoalbum.carlosvj.com`, admite repositorio privado), con sus variables. GitHub Pages (`pages.yml`, dirección antigua) solo publica ya la mudanza.
- En Cloudflare: comando `python3 scripts/publicar.py`, carpeta `_site`. Quita `.html` de las direcciones (redirige), y sin `404.html` devolvería `index.html` con un 200 para cualquier archivo que falte: no borrar `404.html` ni poner `index.html` en el `SHELL` de `sw.js`.
- Lo guardado en un navegador va por dominio. `mudanza/index.html` es lo único que se publica en la dirección antigua (`publicar.py mudanza`): pasa las cartas con `#/mudanza?d=…` (copia gzip en base64url) y la app pregunta antes de añadirlas (`takeMove()`). A quien tiene servidor propio lo lleva a `#/conectar`; en la app instalada del iPhone, que no comparte lo guardado con Safari, da el enlace para pegarlo en Ajustes → Servidor. No lleva `noindex`, para que Google vea el salto.
- Por dentro sigue siendo «pokealbum» en minúsculas: `app` de las copias de seguridad y `X-Client-Info` (lo comprueba el servidor). No cambiarlo.

## Estadísticas (Umami, 1.95.0)
- Variable `UMAMI` del alojamiento: el id del sitio. Es el mismo sitio que carlosvj.com (el plan gratis deja uno): en el panel se separan con el filtro «Hostname». La web de Carlos solo mide `carlosvj.com` (`data-domains`), así que no se pisan.
- El script va con `data-auto-track="false"`: por su cuenta mandaría la dirección entera, con lo que lleve detrás de la `#` (el 28 dic se coló así un enlace de acceso en GoatCounter). Todo sale de `statSend`, con los datos elegidos a mano, y `statPath` solo deja pasar secciones de una lista; lo demás cuenta como «/otra». **Página nueva: añádela a esa lista.**
- Acciones (`act`): `primera-carta`, `entra-google`, `invitado`, `instala`. Nombres fijos y sin datos. No pongas `data-umami-event` en el HTML ni uses `umami.identify`. Si añades una, dilo en `privacidad.html`.
- No cuentan: servidor propio, «No contar mis visitas», navegadores automáticos, localhost ni `*.pages.dev`.

## Estado (13 dic 2026, 1.7.0)
La web pública (ver «Publicación y dirección») va **sin servidor**: modo local para todos. `config.js` está vacío en el repo y no debe llevar la URL ni la clave de ningún Supabase. Quien tenga servidor propio lo conecta desde «Ajustes → Servidor» (se guarda en su navegador). Para que un servidor sea privado: `supabase/05_privado.sql` (lista `members` + registros cerrados).

## Primeros pasos a mano (1.102.0)
- Tres indicaciones, una por pantalla: `#homeTip` (abre tu set) y `#firstTip` (toca las que tienes; tras la primera, mantén pulsada). `paintTip()` y `ringIt()` en `app.js`; el óvalo va dentro de lo que señala.
- Van dentro de la página, no encima, para no tapar nada. La fila se queda hasta salir del set: si desapareciera al marcar, las cartas se moverían bajo el dedo.
- `pa-tour`: 1 = ya abrió un set, 9 = ya marcó o las saltó. Con cartas en la colección no salen. Con cuenta, se espera a haber traído las cartas (`pulled`).
- Letra: Caveat Brush, que solo se descarga si hace falta (`handFont`). Color fijo `--pen`, igual en todos los temas.
- `#askAcc` sustituye a la bienvenida: ejemplo con cartas del 151, Google y sin cuenta. `#welcome` ya no existe.

## Primera visita y dónde viven las cartas (1.89.0)
- `#home.fresh`: sets nuevos en el idioma elegido (`newTiles`). El idioma se guarda en `pa-setsview.lang`, el mismo filtro de Sets, solo si se toca una bandera o «Ver todos».
- `storeNote()` decide el único aviso de Inicio sobre el guardado, solo sin servidor. Motivo: Safari y los navegadores del iPhone borran lo que guarda una web tras 7 días de uso del navegador sin entrar en ella; la app instalada cuenta aparte, pero **no comparte almacén con Safari** (bugs.webkit.org 181849), así que empieza vacía.
- `INAPP` reconoce por el agente de usuario los navegadores de dentro de otras apps. No reconoce las que abren un Safari integrado (SFSafariViewController), que se presenta igual que Safari.
- `#/compartir/instalar` abre «Instalar la app» en Ajustes. Si algún día hay cuentas para todos, revisa estos avisos.

## Cuentas (opcionales, con Google)
La web pública puede ofrecer cuentas sin dejar de funcionar en modo local. Todo sale de `CLOUD` en `app.js`: existe solo si `config.js` trae `CLOUD_URL`, `CLOUD_KEY` y `GOOGLE_CLIENT_ID` (los pone el workflow desde las variables del repo, junto con `PRIVACY_EMAIL`; si falta una, se publica sin cuentas) y el navegador no usa otro servidor. **Un servidor propio manda siempre**: no pongas la nube en `SUPABASE_URL`, que ganaría al conectado en Ajustes y obligaría a entrar.
- Sin sesión, `sb` y `user` están vacíos y la app no nota nada. Las librerías de Supabase y Google se descargan solo al usarlas.
- **Base de datos**: la misma del servidor de los miembros, con `supabase/08_publico.sql` (decisión de Carlos, 29 dic 2026). Con correo solo entran los miembros; con Google, cualquiera. Quien no es miembro ve solo lo suyo y no comparte por correo; hay topes por cuenta y `delete_my_account()` borra la cuenta entera (la de un miembro, solo desde el panel). En las cuentas públicas no hay cambios en directo. Un miembro que entra con Google ve igualmente lo que le comparten (`loadShared`); las reglas del servidor no enseñan nada a los demás.
- **Pasar lo local a la cuenta** (`accMerge`, `accAdd`): suma y se queda la cantidad mayor; lo local solo se quita cuando todo ha subido. `pa-merge` recuerda que falta terminar; repetir no duplica. Con cartas distintas en los dos sitios se pregunta, y si se eligen solo las de la cuenta, las locales se quedan en `counts.local` y vuelven al cerrar sesión.
- **Bienvenida**: en la primera visita, `#askAcc` da a elegir entre Google e invitado (`pa-guest`) y tapa el resto de la bienvenida hasta que se elige; el menú sigue funcionando. Al invitado, `storeNote` se lo recuerda una vez desde 10 cartas (`pa-noacc` = cartas que tenía al decir «Ahora no»).
- **Entrar**: botón de Google (`signInWithIdToken`) y, si no va, redirección (`signInWithOAuth`, PKCE).
- **Probar sin publicarlas**: con las variables vacías, `#/probar?u=<url>&k=<clave publicable>&g=<id de Google>` las enciende solo en ese navegador (`pa-cloud`). En la app instalada, pega el enlace en «Ajustes → Servidor».
- **`vendor/supabase.js`**: supabase-js empaquetada con esbuild (`export { createClient } from "@supabase/supabase-js"`, `--bundle --minify --format=esm --target=es2020`). Al actualizarla, cambia la versión en `SBLIB` (`app.js`) y `LIB` (`sw.js`).
- **Avisos** (1.101.0): `#fbCard` en Ajustes manda a `send_feedback()` (`supabase/10_avisos.sql`), siempre con la clave publicable, también con cuenta: no se unen a nadie. Desde la app no se pueden leer; se miran en el panel. La fila sale solo si el servidor tiene la función (se pregunta con un mensaje vacío, que no guarda). No enseñar ahí ningún correo: decisión de Carlos.
- **`privacidad.html`**: si cambia lo que se guarda o quién interviene, cámbiala también (español e inglés).

### Colección visible y seguir (1.94.0)
Hace falta `supabase/09_visible.sql`; sin él, Ajustes no enseña nada de esto y el enlace dice que no se pudo cargar. `#/@nombre` (`showPub`) funciona con o sin cuenta: `showcase()` devuelve de una vez el nombre, las cartas y las últimas añadidas, y nunca el correo ni el id. En la app el dueño de una visita es `v:nombre` (`isVisit`): sus cartas solo están en memoria, `saveCounts` no las guarda y los enlaces `#/s/<set>@v:nombre` y `#/cartas@v:nombre` son las páginas de siempre en solo lectura.
- **Seguir** (`follows`): quien sigue lee las cartas con su cuenta, por una política aparte (`view followed collection`) que no toca la de siempre. Entra en `sharedOwners` con `follow: <nombre>` y `canEdit: false`. Si el dueño la oculta, `loadShared` borra lo que hubiera guardado aquí.
- Sin cuenta, `pa-follow` (de la pestaña) recuerda a quién seguir después de entrar con Google.
- **Enlace corto** (1.99.0): en la web publicada se comparte `/@nombre`, y `_redirects` (Cloudflare) lo lleva a `#/@nombre`; si fallara, lo hace `404.html`. Los `#/@nombre` ya compartidos siguen valiendo. En otra dirección (`SHORT` en `app.js`) se comparte el largo.
- Con pocas cartas (`pubBest` ya las enseña todas) no sale «Últimas añadidas». En Inicio, `#homePub` lleva a tu página o a elegir nombre.
- No hay buscador de gente ni mensajes, a propósito: obligan a moderar. Un nombre ofensivo se oculta desde el panel con `blocked`.

## Versión mínima en el servidor (1.44.0)
La app envía `X-Client-Info: pokealbum/<versión>` y `supabase/07_version_minima.sql` rechaza (`PT426`) añadir o cambiar cartas desde una versión menor que la mínima. Si alguna vez un fallo de sincronización obliga a cortar versiones viejas: publicar, comprobar que los dispositivos se han actualizado, subir `minima` en ese archivo y ejecutarlo. Se usa esa cabecera porque supabase-js ya la envía siempre, así que no hay permisos CORS nuevos que puedan fallar.

## Buscadores y vista previa (1.55.0)
- Solo hay dos direcciones que Google pueda guardar: `/` y `escaner/`. Lo que va detrás de `#` no cuenta como página. Las dos están en `sitemap.xml`; `robots.txt` no sirve aquí, porque solo se lee en la raíz del dominio.
- Título, descripción y etiquetas `og:` están escritos en `index.html` y `escaner/index.html`. `setHead()` conserva ese título en Inicio. Si cambias uno, cambia también su traducción en `i18n.js`.
- `#about` («¿Qué es HoloAlbum?») va en el HTML sin `hidden`, para que se lea sin ejecutar la app. La clase `boot` lo tapa al arrancar y `showHome()` solo lo enseña en la primera visita.
- Google entra con el navegador en inglés: `BOT`, en `i18n.js`, deja la página en español para los buscadores.
- `googlec1dc7014fd79257b.html` es la verificación de Google Search Console: no lo borres, o se pierde el acceso.
- Si cambia la dirección de la web: `canonical`, `og:url`, `og:image` y `sitemap.xml`.
- `icons/vista-previa.png` (1200×630) no lleva arte de Pokémon a propósito y dice que no es oficial. La genera `vista-previa.html` (scripts del proyecto, carpeta `seo`).

## Idioma en el escáner (1.67.0)
Al confundir idiomas, casi nunca fallaban las letras: fallaba el encaje. `recognize()` ajustaba el recuadro a la candidata que más se parecía y comparaba todas con ese recuadro; como cada idioma viene de imágenes recortadas distinto, la buena quedaba corrida unos 2 px y podía perder. Ahora ajusta cada idioma por su cuenta (`idx.langs`, lo pone `worker.js`), empezando por el favorito y dejando los que ya están descartados. Cuesta alrededor de 1,5 veces más por imagen.
- **`nombre.bin`** (5,4 MB, se baja después, como `pie.bin`): la franja del nombre con más detalle (`NAME` en `core.js`), solo para las cartas que comparten dibujo con una china. Se promedia con el parecido del texto. Lo genera `escaner/mknombre.mjs` (scripts del proyecto): pásalo si entra un set chino o uno con esos mismos dibujos, **siempre que cambien las posiciones de `cartas.json`**, y sube su `?v=`.
- Simulado con las 176 chinas del 30 aniversario: de 12 idiomas mal a 1, y ese avisa. Sigue flojo inglés/español en ese set (5 de 32), pero avisa. `escaner/z.mjs` compara la versión vieja y la nueva con las mismas fotos.
- **Logos chinos**: `mklogocn.py`, desde los sobres oficiales.

## Secretas de S7R y de S5a coreano (1.108.0)
`mksec7r5a.py` (scripts del proyecto; se puede repetir) añade `s7r` y `s7rkr` 068–090 y `s5akr` 071–096. TCGdex no lista las de S7R, pero Scrydex las tiene (`swsh7r_ja-83`). La web coreana solo tiene imagen de S7R 068–079: las demás coreanas enseñan la japonesa y no entran en el escáner, porque pasarían por japonesas. Los entrenadores de S5a coreano van en otro orden (`twin`). Si se regeneran estos sets con `mkjp.py` o `mkkroff.py`, pásalo después. Todos los sets normales tienen ya sus secretas.

## Gem Pack chinos y S5a coreano (1.106.0)
- **Gem Pack** (`cbb1c`–`cbb7c`, 宝石包): `mkgem.py` y `mkgemlogo.py` (scripts del proyecto), con datos e imágenes de duanxr/PTCG-CHS-Datasets. El id es lo impreso sin la barra (`0307` = Pokémon 3, versión 7) y `no` lleva un espacio («03 07/07») a propósito: sin él, `totalOf()` del buscador las tomaría por secretas. Las rarezas son los símbolos impresos (`●` a `★★★`, grupos propios en `RGRP`). La fuente traía mal el nombre y el ilustrador del Psyduck del Vol. 7: corregido en `FIX`.
- Muchos dibujos ya salieron en otros sets, pero no se enlazan: cada versión se juntaría con la misma carta japonesa. El Vol. 8 sale el 15 ene 2027: cuando esté en la fuente, añádelo a `VOLS` e `IDS`.
- **Escáner**: `addset.mjs` y `mknombre.mjs`; `simset.mjs` mide con fotos simuladas. Las versiones se distinguen por el número del pie; si duda, «Corregir» las enseña todas.
- **`s5akr`**: la web oficial coreana solo tiene las 70 numeradas; las secretas (071–096) no tienen ficha ni imagen (añadidas en la 1.108.0 con la japonesa). Para el escáner, antes `dwadd.py`, que quita la marca de agua. Al pasar `mkrar.py`, las doradas de `s5a` (093–096) cambian a SR: descártalo. `mklinks.py` falla si están los sets chinos sin pareja: pásalo en una copia sin ellos.

## 30th Celebration en chino (1.65.0)
`30thc` (chino simplificado) sale de `mk30cn.py` (scripts del proyecto), con datos e imágenes de duanxr/PTCG-CHS-Datasets. Lleva los mismos ids que `m6a`, también en energías y Mew RGB, y `CN_JP` en `app.js` une cada carta con su japonesa (por ahí llega a la inglesa, la española y la coreana). `151c` no está en `CN_JP`: sus secretas llevan otro número. Pasa `mk30cn.py` después de `mklinks.py`, que no conoce `30thc`. La edición en chino tradicional (Taiwán y Hong Kong, M6aF) no está. En el escáner entró con `addset.mjs`.

## Idiomas (1.8.0)
Cada set lleva `lang` ("EN"/"JP") en `sets/index.json`; la web muestra la bandera (🇬🇧/🇯🇵) y hay un desplegable «Idioma» en Inicio (guardado en `pa-lang`) que filtra también el menú lateral. Sets EN de dic 2024 a nov 2026 desde pokemon-tcg-data (`mkseten.py`) y JP desde tcgdex/cards-database (`mkjp.py`, sin imágenes: la ruta assets.tcgdex.net/ja/... no funcionó). Los scripts están en la carpeta de scripts del proyecto, no en el repo. Coreanos (🇰🇷, códigos `<id>kr`, 15 sets 2025-2026): datos del repo ce-dric/pokecard-kr (`mkkr.py`) e imágenes enlazadas de pokemoncard.co.kr/public-assets/.../images/{SV|MEGA}/<COD>/<COD>_<nnn>.png (no se copian sus imágenes con marca de agua).

## Sets de la colección física (1.20.0)
`mknew.py` + `mkfix.py` (scripts del proyecto): EN sv1–sv8 y swsh12/swsh12tg, JP SV/S, KR SV5–SV8 y 151C chino (`lang` CN, datos e imágenes de duanxr/PTCG-CHS-Datasets). Los JP cuyo código choca con el inglés llevan `jp` (sv3jp, sv6jp…). Orden: mknew, mkes, mkkroff, mkfix, mkartist, mkrar, mklogo. Los coreanos de SV1–SV4 y serie S salen de las fichas oficiales (`mkkroff.py`; ce-dric no los tiene).

## Sets antiguos en inglés (1.49.0)
`mkold.py` (scripts del proyecto) añade las 103 expansiones inglesas anteriores a 2023 y sus 6 apartados (`sma`, `swsh45sv`, `cel25c`, `swsh9tg`–`swsh11tg`). Después, `mkenjp.py` y `mkcm.py`. Sin gemelo ES ni huellas de escáner.
- **`old: true`** en `sets/index.json` (también `base1`). `inPlay(s)`: no es antiguo o está fijado con ★. Solo esos cuentan en porcentajes. No uses «tiene cartas» para decidirlo: lo marcado en una colección especial (V, GX, EX…) se guarda en su set antiguo.
- **Sets**: salen en su era como los demás (1.62.0), con un aviso de que no cuentan. **Rarezas e Ilustradores** (1.103.0): cuentan todo, sin distinguir antiguos; la era es un filtro.
- **Rarezas**: `Rainbow` (EN) = `HR` (JP/KR), grupo `HR`; `HR` en inglés sigue siendo la dorada (`UR`). `Secret` son las secretas anteriores a Sol y Luna.
- **Ids**: los Unown «!» y «?» de `ex10` son `EXC` y `QUE`, para que valgan en enlaces y copias. `cel25c` usa `15_A1`…: hay cuatro cartas con el número 15.
- **Wishlists**: `nowRefs()` pasa los ids de colección especial al set al leer (servidor, navegador, copias y enlaces compartidos).
- Peso: `all.json` pasa de 0,75 a 1,1 MB comprimido.

## Sets por eras (1.62.0)
Sets e Histórico son la misma página, `#/sets` (`#/historico` y `#/pedir` redirigen). `setItems()` junta los sets de la app con los de `history.json` que no están (`out`: solo se pueden pedir; su `code` puede coincidir con el de un set inglés, no lo uses para mirar cartas). `eraBody` pinta cada era al abrirla y `pa-eras` guarda las abiertas; con búsqueda, año, era o «Pedidos» salen todas abiertas sin guardarlo. `flat` en `pa-setsview` es la lista seguida. La tabla (`.setrows`) pasa a dos líneas por debajo de 760 px. «Otro idioma» de un set que ya está sale dentro del set, en `paintSetLangs()`.

## Lista de todos los sets publicados (1.33.0)
`sets/history.json` lo genera `mkhist.py` (scripts del proyecto) desde pokemon-tcg-data (EN) y tcgdex data-asia (JP), más una tabla propia con el nombre y el equivalente inglés de cada set japonés. Pásalo cuando salga un set nuevo; al añadir a la app uno que ya está en la lista no hace falta: `inApp()` lo reconoce por el código. Los logos japoneses son de Scrydex, que responde 200 con un «?» si no existe (md5 3ac99084…): el script lo descarta y pone el inglés con su bandera.

## Pedir sets (1.45.0)
Se piden desde Sets. En `wishes.set_id` va el id de `history.json` (en el idioma de esa entrada: `s6a` = japonés) o ese id con `:ES` / `:KR` para la edición española o coreana, que no tienen entrada propia. Lo que ya está en la app (`inApp(s, idioma)`) deja de contar como pedido sin borrar la fila. Sin servidor se guarda en `pa-wishes`.

## Datos juntos, caché de imágenes y coreanas en WebP (1.32.0)
- **`sets/all.json`** no está en el repo: lo crea `scripts/publicar.py` al publicar, con todos los sets. `loadAllSets()` lo usa y, si no está (en local) o le falta alguno, pide los sets uno a uno.
- **`sw.js`** guarda en `pa-img-1` las miniaturas de TCGdex, pokemontcg.io y Scrydex (máx. 1.500, fuera las más antiguas). Esa caché no se borra al subir de versión. Las coreanas no van: su web no da CORS y el navegador las contaría como mucho más grandes, con riesgo de quedarse sin sitio para las marcas del modo local.
- **`mkkrwebp.py`** (scripts del proyecto) cambia las coreanas al WebP de la web oficial (`wmimages/…webp`). Pásalo después de `mkkr.py`, `mkkroff.py` o `mkm7.py`. El 23 dic faltaba el WebP de M7 079–114 y SV11B 109 (siguen en PNG); M6 072, 074 y 076, y M6a 152 y energía de metal, no cargan en ningún formato.

## La misma carta en otro idioma (1.37.3)
`artGroups()` empareja EN y JP por set gemelo, ilustrador, Pokémon y clase de rareza (`artRar`): sin la rareza, una dorada se unía con la normal del mismo autor. Los entrenadores coreanos no llevan el número japonés: `mkkrnum.py` (scripts del proyecto) compara las imágenes y pone en la carta coreana `twin`, el número de su gemela. Las japonesas con `solo: 1` tienen una ilustración que no salió en el set inglés gemelo y no se enlazan con él. Al añadir sets KR o JP: `mkrar.py` y después `mkkrnum.py`. Los entrenadores EN↔JP (1.38.0) no tienen Pokémon por el que unirse: `mkenjp.py` compara las imágenes y pone en la japonesa `en`, la referencia de su inglesa (también une VSTAR Universe con la Galería de Galar). Pásalo al final.

## Novedades (1.52.0)
`#/novedades` (`showNews`) lee `CHANGELOG.md`, que se publica con la web. Formato que espera: `## x.y.z · fecha` y líneas `- `. **La negrita de la primera línea es el titular** de cada versión: ponle el cambio más importante, corto y entendible solo. Desde la 1.90.0 no hay aviso en Inicio: se abre en Ajustes → «Qué hay de nuevo», y `paintNews()` pone «Nuevo» en esa fila (sin punto en el menú: Carlos no los quiere) mientras quede algo sin leer. `pa-ver` guarda la última versión leída; los arreglos (`x.y.1`) no avisan. No se traducen al inglés (`data-notr`).

## Menú lateral (1.51.0)
- Tres zonas: arriba (marca, ojo y candado en ordenador, y de quién es la colección), la lista, que es lo único que se desplaza, y abajo «Ajustes» con un punto de estado (`setSync`: verde, amarillo, rojo; gris sin servidor; texto solo si falla, completo en Ajustes) y el trofeo de Logros (1.83.0).
- `.intab`: enlaces que en móvil ya están en `#tabbar`; el menú los esconde ahí. Si cambias la barra, cambia también esto.
- Desplegables: `.navg[data-g]` con título, `+` (`.navadd`, opcional) y flecha, siempre en la misma columna. Abierto o cerrado se recuerda en `pa-navg`. Plegado y con la página actual dentro, el título va en rojo (`.here`).
- Idioma, versión, cuenta y cerrar sesión están en Ajustes (`#/compartir`). Desde la 1.111.0 es una lista (`#setnav`) y un apartado por fila (`#setpanes`): `#/compartir/<nombre>` enseña `#p-<nombre>`. Lo que se cambia con un toque va en la propia fila; el valor actual, en su `<small>`.
  - `setPane()` decide qué se ve: desde 1100 px, lista y apartado a la vez (sin llenar el historial); por debajo, el apartado es otra pantalla con «Volver». Una fila con `hidden` apaga su apartado; si se está preguntando al servidor si existe, va en `setWait`.
  - Apartado nuevo: fila, `#p-<nombre>` con su `<h2>` (es también el título en el móvil) y el nombre en la lista de `statPath()`.
  - «Servidor» no sale a quien ha entrado con Google, pero sí sin cuenta: la mudanza y la app recién instalada lo necesitan para pegar el enlace.
- `#ver` solo sale en el menú si hay versión nueva; `#uiQuick`, solo en la pantalla de entrar.

## Precio al escanear (1.50.0)
`escaner/precio.js` pide a TCGdex (`api.tcgdex.net`) la media de 30 días de Cardmarket de cada carta escaneada; lo usan el escáner y la revisión. **No se publican listas de precios en el repo**: no se han podido leer las condiciones de Cardmarket. Si algo falla no se avisa: se enseña el último precio guardado en el dispositivo (`pa-precios`, hasta 30 días) o nada. `sets/tcg.json` dice dónde está cada set en TCGdex; lo genera `mktcg.py` (scripts del proyecto): pásalo después de `mkcm.py` y de ampliar el escáner, y sube el `?v=` en `precio.js`. Un set que no esté ahí (coreanos, chinos, `m7`, `s7r`, `s6a`, `s5a`) sale sin precio.

Desde la 1.53.0 también sale en la carta en grande (`lbPrice` en `app.js`), solo para la carta abierta y solo si TCGdex trae el mismo número de producto que `cm.json`. Si la media de 30 días, la de 7 y la tendencia difieren en más de 1,5 veces (`LOOSE`), se enseña el tramo y «muy variable». `tcg.json` cubre ya todos los sets EN, ES y JP: pasa `mktcg.py` al añadir cualquiera. No tienen precio, porque TCGdex no los enlaza (o los enlaza mal): `cel25c`, `sma`, `ex4` y cartas sueltas de otros antiguos (sobre todo con dos versiones del mismo nombre).

### Coreanas (1.64.0)
Cardmarket tiene la coreana en la ficha de su gemela japonesa, así que se enseña ese precio, marcado como «(JP)» o «la japonesa» (`priceKR`). `mktcgkr.mjs` (scripts del proyecto) copia en `sets/tcg.json` la entrada japonesa con los números coreanos (`twin` y `KR_ID`): **pásalo el último**, después de `mktcg.py`, `tp3.py` y `mkkrnum.py`. Sin precio: `m7kr` y `s7rkr` (tampoco lo tienen en japonés) y 8 sueltas.

### Ordenar por precio (1.58.0)
`rank()` en `escaner/precio.js`, desde `eurAsk()` en `app.js`; solo se pide al elegir ese orden. La lista de TCGdex no trae precios ni sabe ordenar por ellos, pero sí filtrar: `cards?id=eq:a|b|c&pricing.cardmarket=notnull:&pricing.cardmarket.avg30=gte:3` (hasta 100 cartas por petición). Partiendo por la mitad los tramos de `STEP` se coloca un set entero con unas 15-20 peticiones, una detrás de otra; después se pide el precio exacto de las 40 más caras desde 5 €. **`notnull` tiene que ir primero**: sin él, una sola carta sin precio de Cardmarket deja la petición colgada. Los tramos se guardan un día en `pa-tramos`. Los datos del filtro no están documentados por TCGdex: si un día dejan de ir, se queda el orden normal sin avisar.

### Valor de la colección (`#/valor`)
`showValue` / `valueNow` / `paintValue` en `app.js`, con `worth()` y `rank()` de `precio.js`. Suma precio × copias; vale también para la colección de otra persona.
- **Diseño** (31 dic 2026): una sola superficie, sin recuadros ni número gigante: cifras en línea, barra de reparto por idioma que también filtra y una tabla (Cartas, Sets, Álbumes) que se ordena por columnas. «Sin precio» enseña cuáles son. En el móvil quedan nombre y valor.
- **Peticiones**: los tramos salen de unas 60 por cada 1.000 cartas (tres a la vez) y después se pide el precio exacto de hasta 120 desde 5 €. Lo guardado vale tres días (`VAL_AGE`). Los tramos aciertan bien en suma (comparado con 259 precios exactos).
- **Moneda** (`pa-moneda`): el cambio es el del BCE, por `api.frankfurter.dev` (sin clave, CORS abierto), una vez al día en `pa-cambio`; se enseña con su fecha. Sin cambio no sale el selector y los dólares van aparte, sin sumarse.
- `worth()` devuelve 0 si la carta no tiene precio y `null` si no se ha podido mirar: son avisos distintos. `est` marca los estimados, que salen con «≈».
- **Total de cada día** (`pa-valordia`, `logValue`): solo en el dispositivo y sin gráfica todavía. Euros y dólares sin convertir, para poder elegir moneda después. No se apunta si queda algo sin mirar. Quien ya ha entrado en Valor lo tiene cada día que abra la app (`valueDaily`, a los 20 s).
- **Semana** (`drift`): media de 7 días frente a la de 30, de la misma respuesta de TCGdex. Solo en las que tienen precio exacto (las más caras), desde 1 € y si no varían mucho.
- **Evolución con precios antiguos, sin hacer**: valorar las cartas de hoy con los precios de cada día no necesita fechas. Para contar solo lo que se tenía ese día no bastan los datos: `collection.updated_at` es el último cambio, no el alta, y sin cuenta `pa-log` guarda las 1.500 últimas. Haría falta una columna con la fecha de alta.
- La explicación está en Ajustes, `#valCard` (`#/compartir/valor`): si cambia el cálculo, cámbiala también.

### Precio en dólares (1.59.0)
TCGdex da mal o no da el precio de Cardmarket de unas 1.150 inglesas (las artes completas de XY llevan el producto de la carta normal). TCGplayer sí separa versiones: en `sets/tcg.json` esas cartas llevan `"$<número>"` y se enseña su `marketPrice` como «≈ 132 $ en EE. UU.» (`priceUS`). Lo pone `precios/tp3.py`, **después de `mktcg.py`**, que las deja en 0; quedan fuera las que se alejan demasiado del dato de Cardmarket. Para ordenar se divide entre `USA` (1,6). Siguen sin precio unas 400: Shiny Vault, promos XY/BW/DP, `mcd21`, `cel25c`…

## McDonald's 2026 (1.54.0)
Las 15 son reimpresiones: mismo dibujo y texto que la original, y solo cambia el pie («M26 002/015»). `mcd26es` es la edición española; TCGdex y Scrydex no tienen sus imágenes, así que enseña las inglesas. Su huella se hace con la original española y el pie de la reimpresión (`compo.mjs` y luego `addset.mjs mcd26es`, scripts del proyecto). Si salen imágenes en español, cambia `img`/`big` y rehaz la huella. Las banderas para cambiar de idioma salen también en colecciones especiales si hay otra con el mismo código y `es`. Desde la 1.61.0 las dos ediciones salen como una sola en Inicio y en el menú (`editions()` y `mainEd()` en `app.js`); los datos y las marcas siguen separados por código, `mcd26` y `mcd26es`. No hay McDonald's 2021 en español: si se escanea una, entra como inglesa.

## Eevee Heroes y Matchless Fighters (1.46.0)
`mks5a6a.py` (scripts del proyecto) añade `s6a` y `s5a` (JP, 2021). TCGdex solo trae las numeradas, sin rareza ni nombre japonés: van escritos en el script, leídos de las cartas. **Scrydex sí tiene la serie S completa, con el código `swsh<set>_ja`** (`swsh6a_ja-95`, `swsh6a_ja-logo`): sirve para las secretas que TCGdex no tiene. Desde la 1.49.0 están en `FAMILY` con sus sets ingleses. El escáner se amplió con `escaner/addset.mjs`, que añade sets al final sin rehacer todas las huellas.

## Huecos desde 2023 (1.30.0)
`mk2023.py` (scripts del proyecto) añade EN Crown Zenith (+ Galería de Galar), Paldean Fates y Shrouded Fable, y JP SV1a, SV4K, SV4a, SV5K y SV6a. Los cuatro ingleses tienen gemelo español (`mkes.py`). TCGdex no trae la rareza de las secretas de SV1a y SV4K: sale del orden de los bloques (AR, SR, SAR, UR). Las cartas normales de SV4a tampoco la traen y van «Sin rareza», como en SV8a. Dos imágenes que no existen en TCGdex (`sv4pt5es` 143 grande y `sv1a` 043 pequeña) usan la del otro tamaño. Al repasar `mklinks.py`, `m2akr` 227 y 238 pierden su pareja: están conservadas a mano.

## Pokédex en todas las cartas (1.25.0)
`mkdexfill.py` (scripts del proyecto) pone `dex` por el nombre de la especie (PokeAPI, `pokemon_species_names.csv`) en las cartas que no lo traen, sobre todo KR. Pásalo al añadir sets; de paso compara con las que ya lo tenían.

## Fichas de formas (1.75.0)
Las formas regionales, las mega y las Gigamax tienen ficha en `#/dex/<id de PokeAPI>` (siempre mayor que 10000), con la misma `showMon()`. Las cartas solo guardan la especie, así que `isForm(carta, forma)` la saca del nombre en cada idioma (`FORM_RE`): si añades un idioma, añade ahí sus palabras. Gigamax = carta VMAX de una especie con forma Gigamax. Las «M …-EX» de Charizard y Mewtwo no dicen si son X o Y y salen en las dos. Las evoluciones que solo tiene la forma regional (Perrserker, Clodsire…) van en `FORM_EVO`. Tras `mkdex.py`, pasa `mkformas.py`.

## Buscador (1.57.0)
`buscador.js` no toca la página: `buildIndex()` prepara las cartas, `parse()` convierte el texto en términos y `search()` los aplica; `renderSearch()` (app.js) pinta. Si cambia, sube su `?v=` en `app.js` y `sw.js`.
- **Orden al interpretar**: comillas (texto tal cual), años, número/total, generación, nombre completo de set o serie (2+ palabras), Pokémon, palabras del vocabulario (`RARITIES`, `CARD_TYPES`, `MECHS`…), código de set y, si nada encaja, texto suelto.
- Todo se suma («y»), salvo dos rarezas, años, idiomas, tipos de carta o generaciones, que son «o». La coma y «o» unen el término anterior y el siguiente.
- «UR» y «HR» significan cosas distintas en inglés y en japonés: esos códigos sacan las dos; «dorada» y «arcoíris» son exactas.
- Un Pokémon se busca por `dex`, así que solo salen juntos los que están en el nombre de la carta, no los del dibujo de fondo. Las promos de las colecciones especiales no tienen fecha y no salen al buscar por año.
- Las erratas solo se miran cuando una palabra no está en ninguna carta.
- **Una ficha por ilustración** (1.98.0): `renderSearch` agrupa con `kin.find` (`loadKin`). Enseña la que tienes o, si no, la del primer idioma de las que coinciden (`sBest`). Contadores y «me faltan» van por ilustración, pero solo entre los idiomas buscados. Tocar una ficha siempre abre la carta y nunca marca, porque el idioma se elige dentro; al cerrar, `searchSync()` cambia la ficha a la versión marcada.

- **Dos sitios, un buscador** (1.109.0): `renderSearch(F)` pinta la página Buscar (`FIND`, ids con `s`) y «Añadir cartas» de un álbum (`PICK`, ids con `p`). El HTML del segundo se copia de `#search` al arrancar: un filtro nuevo se pone allí y sale en los dos. `PICK` tiene además filtro por set (`setIdx`) y, con algún filtro puesto, enseña cartas sin escribir nada. El Álbum Pokédex no sale.
- **Álbumes desde la carta en grande** (1.109.0): `#lbalb` abre `#albPick`. Añade al final; al desmarcar quita todas las copias y deja el hueco. Viendo a otra persona con permiso para cambiar, salen primero sus álbumes.

## Bloqueo, búsqueda y copia (1.25.0)
- **Bloquear** (`pa-lockall`, uno para todo, solo en ese navegador): `change()` no marca y los álbumes no se organizan. Desde la 1.29.0 el candado y «Ver en color» (`pa-peek`; icono de carta a medio colorear desde la 1.97.1, antes un ojo, clase `peek` en `body`) están en la barra de arriba (móvil) y en el menú lateral (ordenador); `paintToggles()` pinta las dos copias.
- **Barra de arriba** (1.29.0): `watchTitle()` pone `scrolled` en `body` cuando el título de la página queda tapado; solo entonces la barra enseña el nombre de la página.
- **Buscar** (`#/buscar`): ver «Buscador (1.57.0)». La consulta no va en la URL para que no acabe en las estadísticas.
- **Colección por defecto**: `pa-viewing` guarda de quién se ve («me» = la propia). Sin elección, si tienes menos de 10 cartas y te comparten una sola colección, se abre esa.
- **Copia de seguridad**: JSON con `counts` y álbumes propios. Importar solo en modo local, suma y no borra.

## Iniciales del 30 aniversario (1.26.0)
`m30p` (JP), `m30pkr` (KR) y `me30p` (EN) salen de `mkm30p.py` (scripts del proyecto). Son promos, no parte del M6a, así que van en su propio set y no cambian el total del M6a. Las coreanas llevan otra numeración (`KR_ID`) y sus imágenes están en `cards/m30pkr/`, recortadas de las páginas de producto porque pokemoncard.co.kr aún no publica las fichas. Falta el español: TCGdex no tiene las imágenes.

## Fluidez y menú (1.35.0)
- **Ninguna página espera a la red si ya hay algo guardado**: usa `await fresh(owner)`, no `pull(owner)`. `fresh` repite la descarga por detrás si hace más de un minuto de la última y `repaint()` repinta solo si algo cambió. `touched` evita que una descarga pise lo marcado mientras llegaba.
- **Datos**: `getData("nombre")` pide `sets/nombre.json?v=APP_BUILD`. sw.js da de su caché todo lo que lleva `?v=`, así que **cambiar un JSON exige subir la versión**. `pages.yml` crea `sets/all.json`; en local no está y los sets van uno a uno.
- `pa-cache` guarda álbumes y personas compartidas para pintar al abrir; se borra al cerrar sesión.
- **Menú**: abrir y cerrar solo con `openMenu()` y `closeMenu()`, que dejan inerte lo de detrás. `body.closing` mantiene el velo 350 ms para que el mismo toque no llegue abajo.
- **Cardmarket** (1.37.1): `sets/cm.json` lleva el número de producto de cada carta EN y JP (lo genera `mkcm.py`, scripts del proyecto, desde `thirdParty.cardmarket` de TCGdex): repásalo al añadir sets EN, JP o especiales. TCGdex no trae `m7`, `s7r`, `s6a` ni `s5a`: sus números salen del catálogo descargable de Cardmarket (1.47.1) y `mkcm.py` los conserva, como todo lo que ya esté en `cm.json`. En la 1.58.1 se sacaron del catálogo otros 1.148 (sets antiguos, `cel25c`, `sma`, `base6`, `mcd26`, promos) y se corrigieron los que TCGdex trae cambiados (`ex4` entero y 36 sueltas): scripts `precios/lk7.py` y luego `lk5.py`, que solo aceptan emparejamientos por nombre único, mismos ataques u orden entre vecinas. Quedan 478 inglesas sin número: el botón busca por nombre. En `cel25c` la clave lleva letra (`97_A`). Una japonesa sin número no enseña el botón. Las coreanas (1.58.2) abren la ficha de su gemela japonesa con `language=10` y sin precio. Ojo al emparejar con el catálogo: hay expansiones japonesas con las mismas cartas y nombres que la inglesa (`cel25c` es la 4347, no la 4346, que es la promo s8a-P). Idiomas en `CM_LANGS` (1 inglés, 4 español, 7 japonés). Los enlaces de prices.pokemontcg.io ya no se usan: algunos no existen.
- **Gestos de la carta grande** (1.37.0): un solo bloque para `#lb` y `#cv` decide la dirección (lados = pasar, abajo = cerrar). `watchBack()` da el «atrás» de Android a lo que esté abierto (CloseWatcher).
- `setBy(code)` en vez de `sets.find(…)` en lo que se llama por carta.

## Barra inferior, idiomas del set y paneles (1.31.0)
- `#tabbar` solo se ve por debajo de 900 px; `renderNav()` marca la pestaña. `#menu` vive ahí, el primero, y el menú lateral entra por la izquierda (1.35.0). `#mback` es el «Volver» del móvil. Desde la 1.76.0 la barra es Menú, Inicio, Sets, Buscar y Escanear, y la Pokédex va en el menú lateral; Inicio es también la bola de `.mbrand`, que no se esconde al bajar.
- **Teclado**: `body.kb` = hay un campo de texto con el foco en un táctil (la barra inferior se aparta). El foco en `#sQ` se pide dentro del toque, porque iOS no abre el teclado si se pide después de un `await`. Los campos de texto van a 16 px en móvil: con menos, iOS amplía la página.
- **Idiomas del set** (`paintSetLangs`): sale de `FAMILY` + `FAM_CN`; al añadir un set, basta con su pareja en `FAMILY`.
- **Filtros**: ver «Barra de controles común (1.72.0)».
- **Banderas de la carta grande** (`lbFlags`, 1.36.0): en todos los tamaños.
- **Paneles de la carta grande** (`lbSides`): solo desde 1180 px; especiales a la izquierda (`rareRank`) y el resto a la derecha; usan `loadTwins()`, que carga todos los sets.

## Código impreso (1.21.0)
`sets/index.json` lleva `abbr` (lo pone `mkabbr.py`, scripts del proyecto); pásalo al añadir sets.

## Página de Sets (1.9.0)
La barra lateral ya no lista los sets: un enlace «Sets» (#/sets) abre una página con filtros en desplegables (idioma, año, serie) y orden (fecha, nombre, código, % completado, nº de cartas); el filtro se guarda en `pa-setsview`. `sets/index.json` lleva ahora `released` y `series` en cada set normal.

## Imagen intermedia en la cuadrícula (1.73.0)
- `midUrl(u)` da la intermedia de una miniatura (TCGdex `high.webp`, Scrydex `/medium`; pokemontcg.io pasa a Scrydex) y `artSrc(img, ancho)` decide: intermedia si `ancho × min(2, dpr) > 270` y no hay ahorro de datos; las de pokemontcg.io, siempre (su miniatura pesa el triple). Solo afecta a `img.art[data-src]` (`lazyImgs`). Si falla, vuelve a la miniatura (`midBad`).
- Los sets ingleses de 2003 a 2010 (`ex*`, `dp*`, `pl*`, `dc1`) se quedan con su miniatura: en Scrydex son otros escaneos, más apagados. El 28 dic 2026 se comprobó que Scrydex tiene todas las demás salvo `cel25c-15_A` a `15_D`; si no tiene una carta no da error, devuelve un dorso genérico de 82.623 bytes en `/medium`. Al añadir un set nuevo de Scrydex o pokemontcg.io, comprobarlo.
- `sw.js` guarda también las intermedias en `pa-img-1` y pide WebP/AVIF: sin la cabecera `accept`, Scrydex manda PNG, que pesa más del doble.

## Regla: textos en inglés (1.13.0)
La app se escribe en español; `i18n.js` traduce al inglés lo que se pinta (texto, placeholder, aria-label, title) con un diccionario `EN` de frases exactas, `RULES` para frases con números y `SUBS` para trozos. Al añadir un texto nuevo en la interfaz, añade su traducción a `EN` (o una regla). Idioma en `pa-ui` ("es"/"en"); `prompt`/`confirm` pasan por `tr()`.

## Regla: CHANGELOG
Cada publicación añade su entrada arriba en `CHANGELOG.md` (versión · fecha y lista de cambios en lenguaje de usuario), en el mismo PR que sube la versión.

## Ilustradores (1.11.0)
Cada carta lleva `il` (ilustrador) en `sets/*.json`, generado con `mkartist.py` (carpeta de scripts del proyecto): EN de pokemon-tcg-data (`artist`) o, si falta, de tcgdex `data/<serie>/<set>`; JP de tcgdex `data-asia`; KR de ce-dric/pokecard-kr; si falta, se cruza por número con el set equivalente del otro idioma. Al añadir o regenerar sets, vuelve a pasar `mkartist.py`. Página `#/ilustradores` y ficha `#/il/<nombre en minúsculas>`; las colecciones especiales no cuentan las cartas que ya están en un set normal. Sets EN, ES, JP y KR (`IL_LANGS`). Las colaboraciones («A + B») cuentan para cada autor y la clave quita espacios y puntuación. La vista «Por ilustración» junta EN y JP con `FAMILY` (set JP → set EN equivalente) + ilustrador + Pokémon; al añadir un set nuevo, añade su pareja a `FAMILY`. Desde 1.14.0 cada ilustración es una sola miniatura (EN por defecto) con botones 🇬🇧/🇯🇵/🇰🇷; las KR se unen por el número del set JP gemelo (`jpOfKr`). La lista tiene cuadrícula o tabla ordenable (`#ilView`).

## Sets en español (1.15.0)
Cada set inglés tiene su gemelo `<code>es` (lang `ES`), generado con `mkes.py` (carpeta de scripts del proyecto) desde tcgdex `cards-database/data`: nombres `es` y imágenes `assets.tcgdex.net/es/<serie>/<set>/<nnn>/low|high.webp`; ilustrador, Pokédex, rareza y tipo se copian del inglés. Al añadir un set inglés, añádelo a `MAP` en `mkes.py` y vuelve a pasarlo. En Ilustradores, la versión ES se une a la EN por el mismo número.

## Una carta, un solo sitio (1.16.0)
Las colecciones especiales (`kind: "special"`) repiten cartas de otros sets con id `<set>-<id>`. Si `<set>` es un set normal de la app, `canon()` en `app.js` convierte `megacards:me2pt5-272` en `me2pt5:272` y la marca se guarda solo ahí (`change`, `countOf`, `paintRef`). `foldAliases()` pasa a su set lo que se marcó en versiones anteriores (al cargar y al recibir cambios en tiempo real). Las especiales que comparten cartas llevan `"links": true` en `sets/index.json` (lo pone `mkmech.py`) y se cargan en segundo plano para contar su progreso.

## Especiales en otros idiomas (1.22.0)
Las colecciones especiales van por la edición inglesa. `sets/links.json` (lo genera `mklinks.py`, scripts del proyecto) dice qué carta ES/JP/KR/CN es la misma que la de cada hueco, por set gemelo, Pokémon, ilustrador, tipo y rareza; `"+exnew"` = es de ese tipo pero no tiene hueco. La app no copia marcas: `slotRef()` enseña en el hueco la carta que tienes en otro idioma si no tienes la inglesa, y `looseOf()` pinta aparte las que no tienen hueco. Vuelve a pasar `mklinks.py` al añadir sets (añade su pareja a `FAM`) y revisa lo que imprime.

## Aura Seeker (1.22.0)
`m7` y `m7kr` salen de `mkm7.py` (scripts del proyecto), a mano porque TCGdex y ce-dric aún no lo tenían. Los entrenadores coreanos van en otro orden (`KR_ID`). Cuando salga Flowing Fists (`me7`, 5-6 feb 2027): añade el set EN y ES, `m7: "me7"` a `FAMILY` (antes no: Rarezas necesita que el set exista) y vuelve a pasar `mklinks.py`.

## Logos de los sets (1.16.0)
**Japoneses (1.84.1): siempre de Scrydex**, `<set>_ja-logo/logo` (serie S: `swsh<set>_ja-logo`). TCGdex no tiene logos japoneses (404). `mklogo.py` comprueba cada uno y avisa si sale el «?»; entonces queda el inglés con su bandera. Los pares que comparten un logo doble (`bw1a`/`bw1b`, `l1a`/`l1b`…) se separan con `mklogopar.py` en `cards/logos/<id>.webp`, y `mkhist.py` los usa. Ojo: en Scrydex `xy8b` es el logo de Blue Shock (`xy8a`). Los españoles salen primero de TCGdex y luego de WikiDex. Siguen en inglés 44 japoneses antiguos del Histórico, sin fuente fiable.

`sets/index.json` lleva `logo`: lista que la app prueba en orden; cada entrada es `"url"` o `["url", "EN"]` (logo de otro idioma, se marca con la bandera `.lflag`). ES salen de WikiDex (tabla `WIKIDEX` en `mklogo.py`, con el sello de subida de cada archivo); KR usan `cards/logos/<código>.webp`, recortado del sobre oficial con `mklogokr.py` (scripts del proyecto; mira siempre el resultado), y si falla, el sobre. El listener de `error` de los logos va antes del que oculta imágenes rotas y corta la propagación. Antes: (`coverImg` y el listener de `error` con `data-fb`); si ninguna carga, usa `cover`. Lo genera `mklogo.py` (carpeta de scripts del proyecto) con `sets/en.json` de pokemon-tcg-data. Al añadir sets, vuelve a pasarlo.

## Rarezas (1.17.0)
Cada carta guarda su rareza tal cual (`rar`); `loadSet` le añade `rg`, el grupo común a todos los idiomas (`rgKey`, `RGRP` en `app.js`), con la nomenclatura japonesa: en EN/ES IR→AR, UR→SR, SIR→SAR, HR→UR (dorada), MHR→MUR, MAR→MA. Los JP usan ya códigos japoneses: `mkrar.py` (carpeta de scripts del proyecto) los copia del gemelo coreano; vuelve a pasarlo al añadir sets JP/KR. Página `#/rarezas` y `#/rarezas/<grupo>`, solo sets normales. Con «Idioma: Todos» cada carta cuenta una vez en cualquier idioma (decidido): `loadTwins()` une las versiones con los grupos de Ilustradores más ES↔EN y KR↔JP por id.

## Promos Mega y Mega Attack (1.19.0)
`mkmep.py` (scripts del proyecto) añade a `megacards` las promos Mega de MEP Black Star Promos (tcgdex/cards-database, `data/Mega Evolution/MEP Black Star Promos`; pokemon-tcg-data no tiene ese set) y saca a `megaattack` las `MEGA_ATTACK_RARE` y las promos de ese estilo (`MA_PROMOS`). Pásalo siempre después de `mkmech.py`, que rehace `megacards` sin MEP.

## Estilo inspirado en Collectr (1.18.0)
Barra lateral clara (el rojo solo en lo activo). Sets: pestañas `#fLangTabs` y vista `#fViewSeg` mueven los `<select>` ocultos `#fLang` y `#fView` (así `pa-setsview` no cambia), buscador `#fQ`, fecha `.sdate`. Dentro de un set, lo secundario va en `#morePanel` (botón `#moreBtn`, `pa-more`; `#moreN` cuenta filtros activos). Vista de cartas en `cv` / `pa-cardview` (`v`: binder|grid, `sz`: s|m|l): `#wrap.gridv` pinta las cartas seguidas y enseña `.cap` (nombre y «rareza · número», va en `pocketHTML`). Solo en sets; los álbumes propios son siempre carpeta. Collectr: solo inspiración de diseño (sus términos prohíben scraping).

## Mejoras inspiradas en TCG Collector (1.10.0)
- **Inicio**: ver «Inicio (1.48.0)».
- **Dentro de un set**: desplegables Rareza, Tipo y Orden (número, nombre, rareza por frecuencia en el set). Rareza y tipo se reinician al cambiar de set; el orden se guarda en `pa-cardord`. «Copiar faltas» y el CSV (menú ⋮) respetan esos filtros.
- **Visor**: «Buscar en Cardmarket» (solo sets EN) y «Copiar nombre».
- **Menú ⋮** (1.82.0, `kebOpen`, `#kebab`): un botón `[data-menu=<código>]` vale en cualquier sitio; dentro de un set o álbum va en `#headact`. Ahí van las acciones; en «Filtros», solo filtros. Cada acción lleva icono (`KICO`) y texto corto. Modo repes («Apuntar repetidas») activo = aviso `#repTip`. Vista con solo dos opciones (`.viewwrap.two`): en el móvil el botón cambia directamente, sin desplegable. Ordenar Sets por algo que no sea la fecha quita las eras.
- **Ficha de un Pokémon** (1.82.0): agrupa con `loadTwins()`, así que una carta en varios idiomas cuenta una vez.
- **Fuentes**: en Ajustes (`#srcCard`), no al pie de cada set; al añadir una fuente nueva, ponla ahí.
- **Sets**: desde ⋮ se fija un set arriba (`pa-setfav`) o se oculta (`pa-sethide`); «Ver ocultos» los enseña atenuados. Se guarda en el navegador, no en Supabase.
- Siguientes ideas pendientes: variantes (normal/reverse/holo, cambia la tabla `collection`) y precios para sets EN (pokemontcg.io trae Cardmarket).

## Regla: nada personal en el repo
El repo es público. No pongas aquí correos, nombres de usuario, ids de cuentas, ni la URL, la referencia o las claves del Supabase de nadie. El servidor se conecta desde Ajustes y se guarda solo en el navegador; la lista de miembros vive en Supabase.

## Regla: nada de límites de 1000 filas
Supabase (PostgREST) devuelve como mucho 1000 filas por consulta. En `app.js`:
- Toda lectura de una lista va por `selectAll(() => sb.from(...).select(...).order(...))`, que pide páginas de 1000. Ordena siempre por una clave única para que las páginas no se solapen.
- Toda escritura masiva va por `upsertAll(owner, {set: {id: n}})`, que manda lotes de 500.
- Nunca se sube la colección entera al volver la conexión: lo pendiente va en `dirty` (LS `pa-dirty`) y lo manda `flush()`.
- El Álbum Pokédex (`dexalbum`) son marcas, no cartas: no suma en los totales (`isMarks`, `nCards`). Desde la 1.91.0 enseña además, sin guardarlos, los Pokémon y formas de los que hay carta (`byCards`, dentro de `countOf`): en `collection` siguen solo las marcas a mano. Una carta de una forma cuenta para la forma y para su especie, como en la Pokédex. `rawCount` da solo la marca.
- Solo las lecturas de una fila (`.single()` / `.maybeSingle()`) pueden ir sin paginar.

## Wishlists (1.43.0)
Listas de cartas que se quieren, `#/w/<id>`, separadas de `collection` y de `albums`: nada de lo que se marca en un sitio cambia el otro. No confundir con `wishes` (pedir sets, en Sets).
- **Datos**: tabla `wishlists` (`06_wishlists.sql`). `pa-wl` es la copia del navegador y `pa-wlops` lo que falta por subir (por carta, no la lista entera, para que dos personas editen a la vez). `wlSync()` sube y luego baja, siempre en fila. Sin la tabla en el servidor funciona igual, se queda en el dispositivo y sube sola al crearla.
- **Permisos**: quien puede marcar tus cartas puede crear, cambiar y borrar tus wishlists. Las listas nuevas son de la colección que se está viendo.
- **Compartir** (1.47.0): `#/lista/<nombre>/<set>.<id>.<id>~<set>.<id>` (`shareLink`, `readShared`, `showShared`). La lista va dentro del enlace, sin servidor ni cuenta: es una copia del momento. Los enlaces ya enviados tienen que seguir abriéndose: no cambies el formato ni los ids de las cartas. `trackView()` cuenta `/lista/:id`, sin nombre ni cartas.
- **Modo elegir** (`wlMode`, `body.wanting`): tocar una carta en cualquier página llama a `wlToggle()` y nunca a `change()`. Respeta el candado; el ojo no actúa mientras dura. Fuera de ese modo, las cartas que están en alguna lista llevan un corazón (`.want`).

## Temas y papel holo (1.96.0)
- Temas: variables en `:root` y `[data-theme=…]` al principio de `style.css`; nombres en `THEMES` (app.js). Se guarda en `pa-theme` y se aplica en el `<head>`, antes de pintar, también en el escáner. Texto sobre `--gold`, siempre `--ongold`; sobre `--btn`, `--onbtn`.
- `--gold` es el acento de cada tema (lo activado, avisos): dorado solo en Clásico (Carlos, 1.97.0). Nada de colores escritos a mano: `python3 scripts/revisar-colores.py` los encuentra, y se pasa solo en cada PR que toca CSS. Lo que va siempre sobre negro (`.lb`, `.toast`, `#cam`) lleva `color-scheme:dark` para que el acento sea el claro.
- El progreso usa el degradado de cada tema (`--foil`), el mismo en barras y anillo: nada de arcoíris fuera del tema Arcoíris (Carlos). El de las cartas sí es siempre de colores, como el papel holo real.
- Patrones: `foilOf()` (app.js) dice cuál y en qué parte de la carta (`FOIL_WIN`, ventana por era). Por época en las holo normales (Bulbapedia, «Holofoil»); por rareza en el resto, elegido por nosotros porque no hay dato por carta.
- `holo.js` pinta la luz con WebGL en la vista grande y en la carta del día: cada pieza del patrón tiene su ángulo y solo se ve al coincidir con la inclinación. Nada de capas uniformes ni focos que sigan al ratón: Carlos lo vio falso. El Pokémon va sobre tinta opaca en las holo de ventana, por eso se baja el centro. Sin WebGL queda `.glare`.
- La carpeta usa CSS: dos franjas de luz sobre las texturas de `icons/holo/`, sacadas de `holo.js` con todo encendido (`draw(…, 1)`). Si cambian, subir su `?v=` en style.css. El movimiento usa `animation-timeline:view()`; donde no existe, se queda quieto.

## Inicio (1.48.0)
Todo sale de `renderDash()` → `paintDash()`, para la colección que se ve (`owner`), sea propia o compartida.
- **En marcha** (`underWay`): 10 cartas o el 10 % del set; con menos son «cartas sueltas». Un set antiguo (`old`) solo cuenta si está fijado con ★ (`inPlay`).
- **Recientes** (`recentMarks`): del servidor por `updated_at` (las 100 últimas, `LAST`, sea cuando sea: pedido expreso, nada de «esta semana»); en local, de `pa-log` ([ref, hora]). Al cambiar las repetidas de una carta también se mueve su fecha.
- **Logros** (`awards`, con niveles desde la 1.56.0): desde la 1.71.0 viven en `#/logros` y `#/logros/<id>` (`renderAwards`, `renderAward`), no en Inicio, que solo avisa al subir de nivel (`awardsUp`). `pa-logros` guarda, por dueño, el nivel más alto ya enseñado de cada uno. Para añadir uno basta una línea en la lista; su última función (`see`) devuelve lo que falta (`need`), lo que cuenta (`got`) y cómo pintarlo (`kind`: «cards», «rows» o Pokémon). Los Pokémon cuentan por cartas distintas, no por repetidas ni por marcas del Álbum Pokédex. Desde la 1.86.0 van por grupos (`AWG`); las cartas especiales se reconocen por el nombre (`KIND`) o la rareza. `FEW` son los Pokémon con menos de cinco cartas en la app, a los que se les pide tener las que haya: recontar al añadir sets, con las cartas agrupadas por `loadTwins()`. Desde la 1.86.1 la misma carta en varios idiomas cuenta una vez (`awKey`, `awUniq`), salvo en «Cartas»: hay que esperar a `awReady()` antes de llamar a `awards()`. La lista (1.87.0) se filtra con `awF` («Me faltan» = sin ninguna estrella) y dentro de cada logro `awTab` elige entre lo que falta y lo que cuenta; anterior y siguiente siguen el orden de la lista (`awSorted`) y no llenan el historial. Un logro nuevo se estrena sin aviso, y si suben varios a la vez sale uno solo. Objetivos (1.88.0): el primer nivel sale pronto, los del medio cuestan meses y el último, años, sin pasar nunca de las cartas que hay en la app. Al cambiarlos, sumar 1 a `AWV`: los niveles se apuntan de nuevo sin aviso. En `EACH`, `.5` es una carta de la mitad de los Pokémon. El último nivel (`t5`) es holo (`--holo`, y `--holot` para las letras).
- **Mis cartas**: `#/cartas`, `#/repetidas` y `#/nuevas` (con `@dueño`), en la sección `#mine`; tocar abre la carta, nunca marca. Filtros (1.68.0) en `mf`: cada opción cuenta las cartas que pasan los demás filtros (`mineFilter(l, but)`; en Repetidas, las copias de sobra), y solo salen opciones con cartas. Se conservan entre pestañas y al volver atrás; entrar por un enlace los quita (`mineKeep`). El globito con la X (`.filx`) sale en todos los botones «Filtros»; `FILX` dice qué limpia cada uno, que debe ser lo mismo que cuenta su número. En la Pokédex el tipo sigue en un desplegable: son 18.
- Tocar la franja de «Sigue por aquí» (`data-missall`) abre el set con el filtro de las que faltan solo para esa visita (`missFor`).
- **Estilo de secciones, en toda la app** (1.80.0; sustituye a «Sin cajas» de la 1.78.0): título fuera, encima, con su acción a la derecha (`.dhead` o `.blockh`), y debajo UN recuadro liso: fondo `--card`, borde de 1 px, radio `--r`, sin sombra. Dentro, filas separadas por líneas o barras, nunca otro recuadro. `--shadow` es ese borde fino: no volver a ponerle difuminado (las sombras quedan para cartas y lo que flota). Al pasar el ratón cambia el borde, no se levanta. En los sets con logo (`.haslogo`) el recuadro es `.logobox` y los datos van debajo, sin recuadro. Las hojas de carpeta conservan su fondo gris.
- **Sin catálogo en Inicio** (1.81.0): ni sets ni colecciones especiales ni «Compartidos conmigo»; ya tienen su página o su sitio en el menú. `#homeNew` (seis sets recientes) sale solo en la primera visita. El menú lista los álbumes de `defOwner()`.
- **Álbumes**: cada uno crea los suyos. En la colección de otra persona no sale «+ Nuevo álbum» (decidido el 28 dic 2026).
- **Sin parpadeos** (1.85.0): `paintDash` compara cada pieza (`dashP.html`) y solo cambia la que es distinta, aprovechando sus `<img>`. Cada función de pieza debe devolver un solo elemento raíz.
- **Carta del día** (1.85.0): `flipDay` da una vuelta de 700 ms; la siguiente se prepara antes (`prepDay`). Si hay que esperar a la red, se espera de cara: nunca parar la animación a mitad, que dejaba el dorso a la vista (1.85.1). Los dorsos (`dayBack`) son la imagen que Scrydex da para cartas que no tiene, en inglés y en japonés: si cambiara, queda un dorso azul liso.
- **Compacto** (1.77.0): en 402×874 y 360×800 deben caber en la primera pantalla los números, «Sigue por aquí», «Últimas añadidas» y «Sets en marcha». Nada nuevo por encima de «Sets en marcha» sin quitar otra cosa. Los tamaños pequeños van con `.dash` o `#home`: `.dcard` y `.drow` también los usan los logros. Zonas de toque de 44 px. Con 379 px o menos salen dos pastillas de set en vez de tres.

## Escáner de binder (1.63.0)
`escaner/rejilla.js`, sin DOM: `cells()` da los huecos de la guía, `predict()` los corrige con las cartas ya encontradas, `shift()` sigue el movimiento de la mano y `sheet()` lleva lo visto en cada hueco y decide cuándo se apunta la hoja. En `escaner.js`: `gridLoop` (cámara) y `gridPhoto` (foto).
- **Tamaño**: cualquiera de 2×2 a 4×4 (columnas × filas). Se elige en `#pick`, arrastrando sobre una plantilla; el último queda en `pa-escaner-size`.
- La hoja se apunta entera, no carta a carta: al encuadrar, una carta puede caer en el hueco de al lado. Con huecos sin reconocer espera 3,5 s desde la última. Volver a enseñar la última hoja no la duplica.
- Si cambian más de la mitad de las cartas, es otra hoja. Con menos, solo se apuntan las cambiadas.
- Pide vídeo a 1920×1080. Con más de 4 huecos usa `quick` en `recognize()`: se queda con el primer recuadro claro. Hasta dos `worker.js` a la vez.

## Escáner de cartas (1.39.0)
`escaner/` es una página aparte que no toca la colección: apunta lo que ve en `pa-escaner` y se revisa en la app, en `#/escaneadas` (`showScan`, `saveScan`), que respeta el candado y de quién es la colección. `fotos.js` (compartido con la app) guarda en IndexedDB `pa-fotos` la foto con la que se decidió cada carta (`p` en `pa-escaner`) y `tidyPhotos()` borra las que ya no están en la lista; no salen del dispositivo salvo que el usuario las comparta. Los fotogramas movidos (`sharp` en `core.js`) se saltan hasta 8 veces. `sw.js` guarda las huellas en la caché `pa-scan`, que no se borra al cambiar de versión. Todo se calcula en el dispositivo, sin IA de pago (`core.js`, en `worker.js`): 1) busca los bordes, 2) endereza y compara la huella del dibujo, 3) encaja mejor el recuadro, 4) compara el texto (nombre, ataques y pie) con las cartas del mismo dibujo para saber idioma y set, juntando varios fotogramas. Si no hay margen, marca la carta como dudosa.
- La página usa `../style.css` (barras, botones, filas `.scanrow`) y `escaner.css` solo añade lo propio: al subir versión, cambia también los `?v=` de `style.css` en `escaner/index.html` y de `i18n.js` en `escaner.js`. La barra inferior está copiada de `index.html`: si cambia una, cambia la otra. `data-s` en `body` es `home` o `cam`.
- **Permiso de la cámara** (1.110.0): `#camhelp` enseña los pasos de `STEPS` según el móvil y el navegador; con `NotAllowedError`, `noCam()` lo abre y deja el aviso fijo. Los pasos de Android con Chrome salen de la ayuda de Google; los de iPhone cambian según la versión de iOS.
- `cartas.json`: todos los sets normales; el último campo es el grupo de cartas con el mismo dibujo. `huellas.bin` va a la par y en el mismo orden. Si cambias algo, sube los `?v=` de `index.html`, `escaner.js` y `worker.js`. Si cambias `features()` o `textCode()` hay que rehacer las huellas.
- Al añadir pocos sets EN, ES o JP basta con `addset.mjs <set>…` (los pone al final con la matriz que ya hay). Para sets coreanos o muchos a la vez hay que rehacerlas. Scripts en `pokealbum-scripts/escaner/` (carpeta del proyecto), en este orden: `dl3.py`, `wm.py` y `dw.py` (quitan la marca de agua de las coreanas, solo para calcular la huella), `feat.mjs` ×4, `grp.py`, `lda2.py`, `txt.mjs` ×4, `join.py`, `mkcartas.py`, `amb.py` y `mkpie.mjs` (`pie.bin`: número y código del pie de las cartas con el mismo dibujo e idioma en varios sets). `ev2.mjs` + `sum2.py` miden con fotos simuladas y `e2e.cjs` prueba la página con cámara simulada.

## Cabeceras en el móvil (1.70.0)
- Hasta 599 px. **Set**: `.head.slim` oculta kicker y subtítulo; `#langBtn` abre `#setLangs` como desplegable y enseña las otras ediciones con cartas; `#viewBtn` abre `#viewPop` (vista y tamaño); `#qBtn` enseña `#q` (`.bar.finding`), que nunca se esconde con texto escrito: cerrar la lupa borra la búsqueda. En ordenador `.viewwrap` y `.viewpop` son `display:contents` y todo sigue a la vista. Tocar una carta con un desplegable abierto solo lo cierra.
- La nota del set (`note`) va al pie, en `#src`, salvo en el Álbum Pokédex.
- **Resto**: `setHead(kicker, título, sub, corto, tip)`; con `tip` el subtítulo solo explica la página y no sale en el móvil. El kicker va junto al título. Inicio (`.athome`) solo lleva el título (1.77.0).
- **Difuminado de iOS** sobre la barra de arriba: lo pone iOS 26/27 en apps instaladas con `black-translucent`. Ahora el meta es `default` y `.mbar` debe seguir pegada arriba (sticky), a todo el ancho, con fondo opaco y sin `backdrop-filter`. iOS guarda ese ajuste al instalar: hay que quitar y volver a poner el icono. No se puede comprobar en Chromium. Desde la 1.72.0, además, `--sat` (style.css) sustituye a `env(safe-area-inset-top)` en toda la app y, solo en iOS instalada, en vertical y con zona segura, suma 26 px para que los iconos queden bajo la franja (unos 97 px medidos en una captura de iPhone 17 Pro). Usar siempre `var(--sat)`. Al tirar de la página, iOS enseña el fondo de `<html>`: es oscuro arriba y pasa al de la página al bajar (`html.low`, `paintEdge`). `<body>` no puede llevar `background-color` en el móvil: WebKit lo pone encima del de `<html>`. El hueco solo desaparece con un icono nuevo (añadido desde la 1.70.0): ahí la zona segura es 0. Según el código de WebKit, un icono instalado con `black-translucent` conserva la franja haga lo que haga la página.

## Barra de controles común (1.72.0)
- Cada página pone `<div class="bar"><div class="tools ctl" data-ctl="K">` con su control principal (buscador, pestañas o lista) y un `.viewpop` con las vistas, y después `<div class="morepanel" data-panel="K" hidden>` con los filtros. `app.js` («barra de controles») añade los botones: `[data-view=K]`, `[data-fil=K]` y la X `[data-filx=K]`. Una página nueva con filtros se hace así, sin botones propios.
- `filCount(K, valores)` pone el número; `FILX[K]` dice qué limpia la X; `viewBtn(K, v)` cambia el icono (grid, table, binder). Los paneles abiertos se guardan en `pa-fil` solo en ordenador; en el móvil empiezan cerrados.
- `[data-sel=id]`: pestañas que mueven un `<select>` oculto (se conserva lo guardado y los `change` de siempre).
- **Páginas de cartas** (1.103.0): un ilustrador, una rareza y Mis cartas son la misma pieza, `renderCards(k)` (`art`, `rar`, `mine`), y su HTML sale de la plantilla `CARDS`, al principio de `app.js`. Una página nueva de cartas: añádela ahí, no copies controles. Vista (seguido o por set), «Tengo / Me faltan» y orden se comparten en `pa-cards`; el orden de Mis cartas va en `pa-mineord`. Los demás filtros empiezan vacíos al entrar por un enlace y se conservan al volver. Las listas de ilustradores y de rarezas son `renderList(k)` y `LISTS`.
- Desde la 1.104.0, también son páginas de `CARDS` una wishlist (`wl`), una wishlist compartida (`vl`) y las cartas de un Pokémon (`mon`; `dex` es la Pokédex). `SOLO`: páginas donde no se juntan idiomas. `KEPT`: las que recuerdan «Tengo / Me faltan» y el orden; en las demás solo duran la visita, para que una wishlist no se abra vacía. Con `POCAS` cartas o menos no hay controles. Un set conserva su barra propia (`#cardf`), porque era, set e idioma no aportan dentro.
- Sin idioma elegido, cada carta es una ficha con sus versiones (`g`); con idioma, una ficha por versión. Se pintan 240 y «Ver más». «Más caras primero» se apaga con más de 800 cartas, para no abusar de TCGdex.
- Tamaño: `[data-size=set|flow|dex]`. En el móvil, número por fila, hasta 4 (`pa-fila`, `--nset`, `--nflow`, `--ndex`); en ordenador S/M/L (`pa-tam`). `body[data-nset]`, etc. llevan el valor para ajustar letras. Logros se queda siempre en 3 por fila.
