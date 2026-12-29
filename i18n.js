// Idioma de la interfaz: español (base) o inglés.
// La app está escrita en español; en inglés, este módulo traduce los textos que aparecen en pantalla
// (texto, placeholder, aria-label, title) con un diccionario de frases exactas y unas pocas reglas para
// las frases con números. Un MutationObserver traduce lo que la app pinta después.
// Para añadir textos nuevos: pon la frase exacta en EN o una regla en RULES.
const KEY = "pa-ui";
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } })();
// los buscadores entran con el navegador en inglés: sin esto, Google guardaría traducida la página en español
const BOT = /bot\b|crawler|spider|InspectionTool/i.test(navigator.userAgent);
export const UI = saved === "en" || saved === "es" ? saved : (BOT || /^es\b/i.test(navigator.language || "es") ? "es" : "en");
export const setUI = l => { localStorage.setItem(KEY, JSON.stringify(l)); location.reload() };

const EN = {
  // navegación y general
  "Volver": "Back", "Secciones": "Sections", "Menú": "Menu", "Pulsa / para buscar": "Press / to search", "Este set en otros idiomas": "This set in other languages", "Más cartas": "More cards",
  "Navegación": "Navigation", "Inicio": "Home", "Álbum Pokédex": "Pokédex Album", "Ilustradores": "Illustrators", "Mis álbumes": "My albums",
  "Nuevo álbum": "New album", "Álbumes": "Albums", "Todavía no tienes álbumes.": "You have no albums yet.", "Todavía no tienes wishlists.": "You have no wishlists yet.", "+ Nuevo álbum": "+ New album", "Colecciones especiales": "Special collections", "Compartidos conmigo": "Shared with me",
  "Antiguos en inglés": "Older English sets", "Sets antiguos": "Older sets", "Con sets antiguos": "Include older sets", "Secreta (antiguas)": "Secret (older sets)", "Secretas y especiales": "Secret and special", "Arcoíris": "Rainbow",
  "Abrir todo": "Open all", "Cerrar todo": "Close all",
  "No se pudo cargar la lista de los que faltan": "The list of missing sets could not be loaded",
  "Negro y Blanco": "Black & White", "Platino": "Platinum", "Diamante y Perla": "Diamond & Pearl", "e-Card, VS y web": "e-Card, VS and web", "Base y Gym": "Base and Gym",
  "Ver la colección de": "Viewing the collection of",
  "Colección que ves": "Collection you are viewing", "Cargando…": "Loading…", "Versión de la app": "App version", "Cerrar sesión": "Sign out", "Cuenta": "Account", "Versión": "Version", "Buscar actualización": "Check for updates", "Buscando…": "Checking…", "Ya tienes la última versión": "You have the latest version", "No se pudo comprobar. Inténtalo con conexión": "Could not check. Try again when you are online", "solo ver": "view only",
  "Abrir menú": "Open menu", "‹ Volver": "‹ Back", "Progreso": "Progress", "Aún no tienes álbumes": "You have no albums yet", "Mía": "Mine",
  "Tus colecciones Pokémon, carta a carta.": "Your Pokémon collections, card by card.", "Sin sesión": "Not signed in", "Modo local": "Local mode",
  "Actualizando…": "Updating…", "Cerrar": "Close", "Cancelar": "Cancel", "Crear": "Create", "Guardar": "Save", "Hecho": "Done", "Deshacer": "Undo",
  "Quitar filtros": "Clear filters", "Nombre o número": "Name or number",
  "Quitar": "Remove", "Ajustes": "Settings", "Terminar": "Finish", "✎ Organizar": "✎ Arrange", "Explorar": "Explore", "Colección": "Collection",
  "Colección especial": "Special collection", 
  "Opciones": "Options", "Tamaño": "Size", "Salir": "Exit", "Ver cuáles son": "See which ones", "Copiar la lista": "Copy the list", "Compartir la lista": "Share the list", "Descargar .csv": "Download .csv", "Para abrirla en Excel": "Opens in Excel", "Falta 1 carta": "1 card missing", "Completo: no falta ninguna carta": "Complete: no cards missing",
  "Apuntar repetidas": "Add duplicates", "Dejar de apuntar repetidas": "Stop adding duplicates", "Apuntando repetidas": "Adding duplicates", "Sale el primero en Sets": "Shows first in Sets", "Deja de salir en Sets": "Stops showing in Sets", "Ocultar": "Hide", "Lista copiada: 1 carta": "List copied: 1 card",
  "Sets por eras": "Sets by era", "Todos los sets": "All sets", "Resultados": "Results", "Ver en cuadrícula": "View as grid", "Ver en tabla": "View as table",
  "Ajustes del álbum": "Album settings", "Fijado": "Pinned",
  "No se pudo cargar el set. Comprueba la conexión": "Couldn't load the set. Check your connection", "No se pudo copiar. Abre el set y prueba desde ahí": "Couldn't copy. Open the set and try from there",
  "Fuentes de datos e imágenes": "Data and image sources", "Cartas en inglés y español": "English and Spanish cards", "Cartas en japonés": "Japanese cards", "Cartas en coreano": "Korean cards", "Cartas en chino": "Chinese cards", "Lista de sets": "Set list", "Precios": "Prices",
  "pokemontcg.io, TCGdex y Scrydex": "pokemontcg.io, TCGdex and Scrydex", "TCGdex, Scrydex y pokemon-card.com": "TCGdex, Scrydex and pokemon-card.com", "pokemoncard.co.kr, en parte con los datos de ce-dric/pokecard-kr": "pokemoncard.co.kr, partly with data from ce-dric/pokecard-kr", "pokemontcg.io, TCGdex y Bulbapedia": "pokemontcg.io, TCGdex and Bulbapedia", "Cardmarket, a través de TCGdex": "Cardmarket, via TCGdex",
  "Las cartas sin ilustración se ven con el color de su tipo. En los sets sin añadir se cuentan las del número impreso, sin las secretas, y no están los mazos ni las promos japonesas.": "Cards without artwork are shown in their type colour. Sets not added yet count the printed number, without secret rares, and decks and Japanese promos aren't listed.", "En otros idiomas": "In other languages", "Ilustraciones especiales": "Special illustrations", "Cartas tuyas de este tipo que no tienen hueco en la edición inglesa. No cuentan en el total.": "Your cards of this type with no slot in the English edition. They don't count towards the total.", "Especial": "Special", "Alguien": "Someone", "otra persona": "someone else",
  // login
  "Entrar": "Sign in", "Entrando…": "Signing in…", "Email": "Email", "Contraseña": "Password", "Enviarme un enlace": "Email me a link", "Enviando…": "Sending…",
  "Entra con tu email y contraseña. Si aún no tienes contraseña, pide un enlace por email, ábrelo y ponla en «Ajustes».": "Sign in with your email and password. If you don't have a password yet, ask for a link by email, open it and set one in «Settings».",
  "¿No tienes cuenta en este servidor?": "No account on this server?", "Usar la app en modo local": "Use the app in local mode", ": tus cartas se guardan en este navegador.": ": your cards are saved in this browser.",
  "Este email no está invitado en este servidor.": "This email is not invited to this server.",
  "¡Enviado! Abre el enlace en este mismo navegador o cópialo y pégalo abajo. Después pon una contraseña en «Ajustes».": "Sent! Open the link in this same browser, or copy it and paste it below. Then set a password in «Settings».",
  "¿Has instalado la app en el móvil? Abre el enlace del correo, toca «Copiar» en la página que sale, vuelve aquí y pégalo.": "Installed the app on your phone? Open the link in the email, tap «Copy» on the page that appears, come back here and paste it.",
  "Enlace del correo": "Link from the email", "Entrar con el enlace": "Sign in with the link", "Ese no parece el enlace del correo.": "That doesn't look like the link from the email.",
  "Ese enlace ya se ha usado o ha caducado. Pide otro.": "That link has been used or has expired. Ask for another one.",
  "Un paso más": "One more step", "Copia el enlace, vuelve a la app HoloAlbum y pégalo en «Entrar con el enlace». No se lo pases a nadie: sirve para entrar en tu cuenta.": "Copy the link, go back to the HoloAlbum app and paste it in «Sign in with the link». Don't share it: it signs in to your account.", "¡Copiado! Vuelve a la app y pégalo.": "Copied! Go back to the app and paste it.", "Copiar": "Copy", "Usar HoloAlbum aquí": "Use HoloAlbum here",
  "Ya estás dentro en este navegador. Para entrar también en la app instalada, pon una contraseña en «Ajustes».": "You're signed in on this browser. To sign in to the installed app too, set a password in «Settings».", "Ya estás dentro. Pon una contraseña en «Ajustes» para la próxima vez.": "You're in. Set a password in «Settings» for next time.",
  "Email o contraseña incorrectos. Si aún no tienes contraseña, pide un enlace.": "Wrong email or password. If you don't have a password yet, ask for a link.",
  // cuenta opcional
  "¿Activar aquí las cuentas en pruebas?": "Turn on the test accounts here?",
  "No pierdas tus cartas": "Keep your cards safe",
  "Tus cartas se guardan en tu cuenta": "Your cards are saved to your account",
  "Ahora mismo no se pueden crear cuentas nuevas. Tus cartas siguen guardadas aquí.": "New accounts are closed right now. Your cards are still saved here.",
  "Guárdalas en tu cuenta y las tendrás en cualquier móvil u ordenador. Es opcional, y lo que ya has marcado aquí se sube solo.": "Save them to your account to have them on any phone or computer. It's optional, and what you've already marked here is uploaded for you.",
  "¿No se abre? Entrar por otra vía": "Not opening? Sign in another way",
  "La política de privacidad se publicará al abrir las cuentas.": "The privacy policy will be published when accounts open.",
  "Esta cuenta no se puede borrar desde la app.": "This account can't be deleted from the app.",
  "¿Cómo quieres empezar?": "How do you want to start?", "Entrar como invitado": "Continue as a guest", "Ahora no": "Not now", "Gratis": "Free",
  "Con Google, tus cartas se guardan en tu cuenta y las ves en cualquier móvil u ordenador. Como invitado, se guardan solo en este navegador.": "With Google, your cards are saved to your account and you can see them on any phone or computer. As a guest, they are saved only in this browser.",
  "Al entrar con Google confirmas que tienes 16 años o más y que has leído la": "By signing in with Google you confirm you are 16 or older and have read the",
  "política de privacidad": "privacy policy",
  "Política de privacidad": "Privacy policy",
  "Descargar mis datos": "Download my data",
  "Borrar mi cuenta": "Delete my account",
  "Si quieres verlas en otro móvil o no perderlas, puedes": "To see them on another phone, or to avoid losing them, you can",
  "entrar con Google": "sign in with Google",
  "¿Juntamos tus cartas?": "Combine your cards?",
  "En este navegador tienes": "In this browser you have",
  "y en tu cuenta,": "and in your account,",
  "Al juntarlas no se borra nada. Si una está en los dos sitios, se queda la cantidad mayor. Si eliges solo las de la cuenta, las de aquí se guardan aparte y vuelven al cerrar sesión.": "Combining them deletes nothing. If a card is in both places, the higher count is kept. If you choose only the account's cards, the ones here are set aside and come back when you sign out.",
  "Solo las de la cuenta": "Only the account's",
  "Juntarlas": "Combine",
  "Se borran del servidor tu correo, tus cartas, tus álbumes y tus wishlists. No se puede deshacer.": "Your email, cards, albums and wishlists are deleted from the server. This can't be undone.",
  "Dejar mis cartas en este navegador": "Keep my cards in this browser",
  "Descargar antes mis datos": "Download my data first",
  "Borrando…": "Deleting…",
  "No se pudo borrar. Comprueba la conexión y vuelve a intentarlo.": "Couldn't delete it. Check your connection and try again.",
  "Cuenta borrada.": "Account deleted.",
  "Tu sesión ha caducado. Vuelve a entrar en «Ajustes».": "Your session has expired. Sign in again in «Settings».",
  "No se pudo entrar con Google. Prueba otra vez.": "Couldn't sign in with Google. Try again.",
  "No se pudo abrir tu cuenta: solo puedes mirar. Recarga la página con conexión.": "Couldn't open your account: view only. Reload the page when you're online.",
  "Recarga la página con conexión para poder marcar.": "Reload the page when you're online to mark cards.",
  "Falta por subir algo de este navegador. Se reintentará al volver a abrir la app.": "Something from this browser still needs uploading. It will retry next time you open the app.",
  "Algún álbum o wishlist no cabe en la cuenta y sigue solo en este navegador.": "An album or wishlist doesn't fit in the account and stays only in this browser.",
  "Hay cambios que aún no se han subido a tu cuenta. Si cierras sesión ahora, se pierden. ¿Cerrar igualmente?": "Some changes haven't been uploaded to your account yet. If you sign out now, they're lost. Sign out anyway?",
  "Sesión cerrada. Tus cartas siguen en tu cuenta.": "Signed out. Your cards are still in your account.",
  "Ya estás dentro. Tus cartas se guardan en tu cuenta.": "You're in. Your cards are saved to your account.",
  "Google no deja entrar desde el navegador de otra app. Abre HoloAlbum en Safari o Chrome.": "Google doesn't allow signing in from another app's browser. Open HoloAlbum in Safari or Chrome.",
  "No se pudo cargar el botón de Google. Prueba el enlace de abajo.": "Couldn't load the Google button. Try the link below.",
  "Abriendo Google…": "Opening Google…",
  "No se pudo abrir Google. Comprueba la conexión.": "Couldn't open Google. Check your connection.",
  "Guardar en mi cuenta": "Save to my account",
  "No se pudo recuperar del todo. Comprueba la conexión y vuelve a intentarlo: no se duplica nada.": "Couldn't recover everything. Check your connection and try again: nothing gets duplicated.",
  // novedades
  "Qué hay de nuevo": "What's new", "Hay novedades": "There's news", "Sin leer": "Unread", "Nuevo": "New", "Ver versiones anteriores": "See earlier versions", "Las novedades están en español.": "Release notes are in Spanish.",
  "No se pudieron cargar las novedades. Comprueba la conexión y vuelve a entrar.": "The release notes could not be loaded. Check your connection and come back.",
  // sincronización
  "Todo guardado": "All saved", "Quedan cartas por subir": "Some cards still to upload", "Estado": "Status", "Sin conexión": "Offline", "Sincronizando…": "Syncing…", "Sin conexión: guardado aquí": "Offline: saved here", "Solo lectura": "Read only",
  "Guardado en este dispositivo": "Saved on this device", "Guardando…": "Saving…", "No se pudo guardar el álbum": "Couldn't save the album", "No se pudo guardar": "Couldn't save",
  // inicio
  "Tu colección": "Your collection",
  "Solo puedes verla.": "You can only view it.",
  "cartas distintas": "different cards", "✓ Por tus cartas": "✓ Have a card", "Se marca solo porque hay cartas suyas": "Marked automatically because there are cards of it", "Se marcan solos los Pokémon de los que tienes alguna carta. Los que tengas fuera de la app, márcalos a mano.": "Pokémon you have a card of are marked automatically. Mark any you own outside the app by hand.", "Todavía no tienes cartas de este Pokémon": "You have no cards of this Pokémon yet", "repetidas": "duplicates", "álbum": "album", "álbumes": "albums", "de todos los sets": "of all sets",
  "Todavía no tiene álbumes.": "No albums yet.",
  // Inicio (1.48) y Mis cartas
  "Logro": "Achievement", "Cuentan cartas distintas: no suman las repetidas ni la misma carta en otro idioma. Toca un Pokémon para ver sus cartas.": "Different cards count: duplicates and the same card in another language don't. Tap a Pokémon to see its cards.", "Toca un Pokémon para ver sus cartas.": "Tap a Pokémon to see its cards.", "Cuentan cartas distintas: no suman las repetidas ni la misma carta en otro idioma.": "Different cards count: duplicates and the same card in another language don't.", "Cuentan cartas distintas: no suman las repetidas ni la misma carta en otro idioma. Las que te sirven son de sets en los que ya tienes cartas.": "Different cards count: duplicates and the same card in another language don't. Suggestions come from sets where you already have cards.", "Vale cualquier set, con todas sus cartas.": "Any set counts, once you have all its cards.", "Cada idioma suma hasta el número del nivel.": "Each language counts up to the number for that level.", "Ten una carta en cada uno de los cinco idiomas.": "Own a card in each of the five languages.", "Ten una carta de la mitad de la familia Eevee.": "Own a card of half of the Eevee family.", "Ten una carta de la mitad de los 27 Pokémon iniciales.": "Own a card of half of the 27 starter Pokémon.", "Cuentan todas las copias de más de cada carta.": "Every extra copy of a card counts.", "Ver mis cartas": "See my cards", "Ver mis repetidas": "See my duplicates",
  "Regiones": "Regions", "Cartas especiales": "Special cards", "Variocolor": "Shiny", "Cartas ex": "ex cards", "Formas regionales": "Regional forms", "V, VMAX y VSTAR": "V, VMAX and VSTAR", "De otra época": "From another era", "Consigue tu primera ilustración especial (SAR).": "Get your first special illustration rare (SIR).", "Consigue tu primera carta variocolor.": "Get your first shiny card.", "Consigue tu primera carta de una Megaevolución.": "Get your first Mega Evolution card.", "Consigue tu primera carta de una forma regional.": "Get your first regional form card.", "Consigue tu primera carta V, VMAX o VSTAR.": "Get your first V, VMAX or VSTAR card.", "Consigue tu primera carta TAG TEAM.": "Get your first TAG TEAM card.", "Consigue tu primera carta EX, GX, BREAK o LV.X.": "Get your first EX, GX, BREAK or LV.X card.",
  "Cuentan como en Inicio: no suman las repetidas, pero sí la misma carta en otro idioma.": "Counted as on Home: duplicates don't add up, but the same card in another language does.",
  "Me faltan": "Missing", "Conseguidos": "Earned", "Especiales": "Special", "Especiales SAR": "Special SIR", "Megas": "Megas", "Familia V": "V family", "Te faltan": "Missing", "Te sirven": "These count", "Ya cuentan": "Already counting", "Más cerca de completar": "Closest to completion", "Qué logros": "Which achievements", "Grupo": "Group", "Otros logros": "Other achievements", "Qué se ve": "What to show", "Aquí ya tienes al menos una estrella en todos.": "You already have at least one star in all of these.", "Todavía no hay ninguno conseguido.": "None earned yet.",
  "Doradas": "Gold cards", "Bronce": "Bronze", "Plata": "Silver", "Oro": "Gold", "Diamante": "Diamond", "Aún sin estrellas": "No stars yet", "¡Todas las estrellas!": "All the stars!", "Máximo": "Max", "Consigue tu primera carta de Charizard.": "Get your first Charizard card.",
  "Ver todos ›": "See all ›", "Ver todas ›": "See all ›", "Sigue por aquí": "Pick up here", "Empieza por aquí": "Start here", "Elegir set": "Choose a set", "carta distinta": "different card", "repetida": "duplicate", "en wishlist": "on wishlists", "Sets en marcha": "Sets in progress", "Un set entra aquí cuando tienes 10 de sus cartas.": "A set shows up here once you have 10 of its cards.", "en marcha": "in progress", "completo": "complete", "completos": "complete", "Falta 1": "1 missing", "Tienes cartas sueltas de otro set.": "You have a few cards from 1 other set.", "Ver todos por progreso": "See all by progress", "Logros": "Achievements", "Completa un set entero.": "Complete a whole set.", "Familia Eevee": "Eevee family", "Ten una carta de Eevee y de sus ocho evoluciones.": "Own a card of Eevee and its eight evolutions.", "Los iniciales": "The starters", "Ten una carta de los 27 Pokémon iniciales.": "Own a card of all 27 starter Pokémon.", "Galería de arte": "Art gallery", "Consigue tu primera carta dorada.": "Get your first gold card.", "Políglota": "Polyglot", "Para cambiar": "To trade", "Carta del día": "Card of the day", "Dar la vuelta y sacar otra carta": "Flip it and draw another card", "Toca la carta para sacar otra.": "Tap the card to draw another.", "Aún no la tienes. Toca la carta para sacar otra.": "You don't have it yet. Tap the card to draw another.", "Últimas añadidas": "Latest additions", "Últimas": "Latest", "Últimas primero": "Latest first", "Ver más ›": "See more ›", "Mis cartas": "My cards", "Sus cartas": "Their cards", "Repetidas": "Duplicates", "Qué cartas": "Which cards", "Más raras primero": "Rarest first", "Todavía no hay cartas.": "No cards yet.", "No hay repetidas.": "No duplicates.",
  "Todavía no has marcado ninguna carta.": "You haven't marked any cards yet.", "Marca cartas en algún set y aquí verás los que tienes más cerca de completar.": "Mark cards in a set and you'll see here the ones closest to complete.",
  "Idioma de los sets": "Set language", "🌐 Todos los idiomas": "🌐 All languages", "🌐 Todos": "🌐 All", "🇬🇧 Inglés": "🇬🇧 English", "🇯🇵 Japonés": "🇯🇵 Japanese", "🇰🇷 Coreano": "🇰🇷 Korean", "🇨🇳 Chino": "🇨🇳 Chinese", "Chino": "Chinese", "Ver en color": "View in color", "Ver todas las cartas en color sin marcarlas": "See every card in color without marking them", "Modo ver: tocar una carta la abre en grande, sin marcarla": "View mode: tapping a card opens it large, without marking it", "🇪🇸 Español": "🇪🇸 Spanish",
  "Inglés": "English", "Japonés": "Japanese", "Coreano": "Korean", "Español": "Spanish", "No hay sets en ese idioma.": "No sets in that language.",
  // pokédex
  "Busca por nombre o número (p. ej. 537)…": "Search by name or number (e.g. 537)…", "Buscar Pokémon": "Search Pokémon", "Tipo": "Type", "Todos los tipos": "All types",
  "Cuadrícula": "Grid", "Columnas de la Pokédex": "Pokédex columns", "Automática": "Automatic", "2 columnas": "2 columns", "3 columnas": "3 columns", "4 columnas": "4 columns",
  "5 columnas": "5 columns", "6 columnas": "6 columns", "Solo los que tengo": "Only the ones I have", "Cartas": "Cards", "Carta": "Card", "carta": "card", "cartas": "cards",
  "Todavía no hay cartas de este Pokémon en los sets de la app.": "There are no cards of this Pokémon in the app's sets yet.", "Pokédex nacional": "National Pokédex",
  "Los 1025 Pokémon y sus formas regionales, megaevoluciones y Gigamax. Toca uno para ver sus evoluciones y tus cartas.": "All 1025 Pokémon with their regional forms, Mega Evolutions and Gigantamax. Tap one to see its evolutions and your cards.",
  "1 Pokémon": "1 Pokémon", "Ningún Pokémon coincide.": "No Pokémon match.", "En cartas especiales": "On special cards", "Evoluciones": "Evolutions", "Formas": "Forms", "Otras formas": "Other forms",
  "Todas las generaciones": "All generations", "Todos los temas": "All themes", "Tema": "Theme", "Generación o forma": "Generation or form", "Tu lista de Pokémon": "Your Pokémon list",
  "Iniciales": "Starters", "Legendarios": "Legendaries", "Singulares (míticos)": "Mythicals", "Pseudolegendarios": "Pseudo-legendaries", "Ultraentes": "Ultra Beasts",
  "Pokémon paradoja": "Paradox Pokémon", "Fósiles": "Fossils", "Bebés": "Babies", "Eevee y sus evoluciones": "Eevee and its evolutions", "Teselia": "Unova", "30th Celebration: iniciales": "30th Celebration: starters", "Iniciales": "Starters",
  "Una fila por región: Kanto, Johto, Hoenn, Sinnoh, Teselia, Kalos, Alola, Galar, Paldea.": "One row per region: Kanto, Johto, Hoenn, Sinnoh, Unova, Kalos, Alola, Galar, Paldea.",
  "Una fila por región: Kanto, Sinnoh, Alola, Johto, Teselia, Galar, Hoenn, Kalos, Paldea.": "One row per region: Kanto, Sinnoh, Alola, Johto, Unova, Galar, Hoenn, Kalos, Paldea.",
  "Las 27 promos de los 30th CELEBRATION Card Set coreanos: tres iniciales por región.": "The 27 promos from the Korean 30th CELEBRATION Card Sets: three starters per region.",
  "Las 27 promos de los 30th CELEBRATION Card Set japoneses: tres iniciales por región.": "The 27 promos from the Japanese 30th CELEBRATION Card Sets: three starters per region.",
  "Las 27 promos de First Partner Illustration Collection (series 1, 2 y 3): tres iniciales por región.": "The 27 promos from the First Partner Illustration Collection (series 1, 2 and 3): three starters per region.",
  "Megaevoluciones": "Mega Evolutions", "Gigamax": "Gigantamax", "EX (antiguas)": "EX (old)", "ex (nuevas)": "ex (new)", "Mega (cartas)": "Mega (cards)",
  "Radiantes": "Radiant", "Prisma ◇": "Prism Star ◇", "V-UNIÓN": "V-UNION", "Todos los Pokémon": "All Pokémon",
  // tipos (Pokédex y cartas)
  "Normal": "Normal", "Fuego": "Fire", "Agua": "Water", "Planta": "Grass", "Eléctrico": "Electric", "Hielo": "Ice", "Lucha": "Fighting", "Veneno": "Poison", "Tierra": "Ground",
  "Volador": "Flying", "Psíquico": "Psychic", "Bicho": "Bug", "Roca": "Rock", "Fantasma": "Ghost", "Dragón": "Dragon", "Siniestro": "Dark", "Acero": "Steel", "Hada": "Fairy",
  "Astral": "Stellar", "Rayo": "Lightning", "Oscuro": "Darkness", "Metálico": "Metal", "Incoloro": "Colorless", "Entrenador / Energía": "Trainer / Energy",
  // sets
  "Idioma": "Language", "Año": "Year", "Serie": "Series", "Vista": "View", "▦ Cuadrícula": "▦ Grid", "☰ Tabla": "☰ Table", "Ver ocultos": "Show hidden", "Ordenar": "Sort",
  "Todos los sets por eras, desde 1996. Si falta alguno en la app, toca «Pedir».": "Every set by era, since 1996. If one is missing from the app, tap «Request».",
  "Era": "Era", "★ Fijados": "★ Pinned", "Sin añadir todavía": "Not added yet",
  "Los sets antiguos en inglés no cuentan en tus porcentajes. Si coleccionas alguno, fíjalo desde ⋮.": "Older English sets don't count towards your percentages. If you collect one, pin it from its ⋮ menu.",
  "Todos": "All", "Por fila": "Per row", "Automático": "Automatic", "Tabla": "Table", "Nombre o número…": "Name or number…", "Buscar ilustrador…": "Search artists…", "Todas": "All", "Ningún set con esos filtros.": "No sets match those filters.", "Set": "Set", "Código": "Code", "Fecha": "Date", "Nombre": "Name", "Nº de cartas": "No. of cards",
  "% completado": "% complete", "Fijar arriba": "Pin to top", "Ninguna con ese filtro.": "None with that filter.", "Idioma de las cartas": "Card language", "Rarezas": "Rarities", "Resumen de todas": "Summary of all", "Común": "Common", "Infrecuente": "Uncommon", "Rara": "Rare", "Doble rara": "Double rare", "Ilustración rara": "Illustration rare", "Ultra rara": "Ultra rare", "Ilustración especial rara": "Special illustration rare", "Hiper rara (dorada)": "Hyper rare (gold)", "Mega ataque rara": "Mega attack rare", "Shiny rara": "Shiny rare", "Shiny ultra rara": "Shiny ultra rare", "Mega hiper rara": "Mega hyper rare", "Sin rareza": "No rarity", "Rara holo": "Holo rare", "Filtrar": "Filter", "Set en este idioma; el logo es de otro idioma porque no hay uno publicado en el suyo": "Set in this language; the logo is from another language because none was published in its own", "Quitar de arriba": "Unpin", "Ocultar este set": "Hide this set", "Volver a mostrar": "Show again",
  "Escarlata y Púrpura": "Scarlet & Violet", "Megaevolución": "Mega Evolution", "Espada y Escudo": "Sword & Shield", "Sol y Luna": "Sun & Moon",
  // ilustradores
  "Busca un ilustrador (p. ej. Jerky, Shinji Kanda)…": "Search an illustrator (e.g. Jerky, Shinji Kanda)…", "Buscar ilustrador": "Search illustrator", "Más cartas": "Most cards",
  "Nombre (A-Z)": "Name (A-Z)", "Las que más tengo": "Most owned", "Todas juntas": "All together", "Por set": "By set", "Mostrar": "Show", "Las que tengo": "The ones I have",
  "Las que me faltan": "The ones I'm missing", "Elige un ilustrador para ver todas sus cartas, set por set.": "Pick an illustrator to see all their cards, set by set.",
  "Cargando cartas…": "Loading cards…", "Ningún ilustrador con ese nombre.": "No illustrator with that name.", "No hay cartas de este ilustrador en la app.": "There are no cards by this illustrator in the app.",
  "Ninguna carta con ese filtro.": "No cards match that filter.", "Ilustrador": "Illustrator",
  // pedir sets
  "☆ Pedir": "☆ Request", "☆ Otro idioma": "☆ Other language", "★ Pedido": "★ Requested", "★ Pedidos": "★ Requested", "Pedir": "Request",
  "¿En qué idioma lo quieres? Puedes elegir varios.": "Which language do you want? You can pick several.", "No todos los sets salieron en español o en coreano.": "Not every set was released in Spanish or Korean.",
  "Sin servidor, lo que pidas se guarda solo en este dispositivo.": "Without a server, your requests are saved on this device only.",
  "No se pudo guardar. Comprueba la conexión y vuelve a tocarlo.": "Couldn't save. Check your connection and tap it again.",
  // compartir y ajustes
  "Para entrar desde otro navegador o desde la app del móvil sin esperar al email.": "To sign in from another browser or the phone app without waiting for the email.",
  "La otra persona entra con su email y elige tu colección arriba en el menú.": "They sign in with their email and pick your collection at the top of the menu.",
  "Tus datos": "Your data", "Conectado": "Connected", "Sin conectar": "Not connected", "Sin guardar": "Not saved yet", ", solo en este navegador.": ", in this browser only.",
  "Sirve para ver tus cartas en varios dispositivos y compartirlas. Pega el enlace que copiaste en el otro, o la URL de tu propio Supabase (mira «Móntalo tú» en el README).": "Lets you see your cards on several devices and share them. Paste the link you copied on the other one, or the URL of your own Supabase (see «Set it up yourself» in the README).",
  "Un archivo con tus cartas, álbumes y wishlists, por si borras los datos del navegador o cambias de móvil.": "A file with your cards, albums and wishlists, in case you clear your browser data or change phones.",
  "Estadísticas anónimas, sin cookies": "Anonymous statistics, no cookies",
  "Ajustes": "Settings", "Compartir mi colección": "Share my collection",
  "email@ejemplo.com": "email@example.com", "Email con quien compartir": "Email to share with", "Puede marcar cartas": "Can mark cards", "Compartir": "Share",
  "Nueva contraseña (mín. 6)": "New password (min. 6)", "Nueva contraseña": "New password", "Guardar contraseña": "Save password", "Mi nombre": "My name",
  "Cómo te verán los demás": "How others will see you", "Tu nombre": "Your name", "Servidor": "Server",
  "Enlace copiado o URL de Supabase": "Copied link or Supabase URL", "Clave publicable (sb_publishable_…)": "Publishable key (sb_publishable_…)", "Clave publicable": "Publishable key", "Conectar": "Connect",
  "Buscar cartas": "Search cards", "En todos los sets y en todos los idiomas a la vez.": "Across every set and every language at once.", "Cargando cartas…": "Loading cards…",
  "Escribe un Pokémon, un entrenador, un ilustrador, un set o un número. También puedes combinarlos: «gengar 151».": "Type a Pokémon, a trainer, an illustrator, a set or a number. You can combine them too: «gengar 151».",
  "Escribe un Pokémon, un entrenador, un ilustrador, un set o un número, y combínalos como quieras. Por ejemplo:": "Type a Pokémon, a trainer, an illustrator, a set or a number, and combine them any way you like. For example:",
  "Por año. También vale «1999-2003» o «desde 2020».": "By year. «1999-2003» or «since 2020» work too.", "Por rareza, con el código inglés o el japonés.": "By rarity, with the English or the Japanese code.", "Pokémon que salen juntos en la misma carta.": "Pokémon that share a card.",
  "Toda su línea evolutiva.": "Its whole evolution line.", "Por grupo: iniciales, legendarios, fósiles…": "By group: starters, legendaries, fossils…", "Por región o generación, tipo y mecánica.": "By region or generation, type and mechanic.",
  "Con un menos delante, lo que no quieres.": "A minus in front leaves something out.", "Con una coma, uno u otro.": "A comma means one or the other.", "Las que te faltan, tienes, repetidas o en wishlist.": "Missing, owned, duplicates or in a wishlist.",
  "Por ilustrador. «Antiguas», «nuevas» o «raras» las ordena.": "By illustrator. «Oldest», «newest» or «rarest» sorts them.", "Nuevas primero": "Newest first", "Antiguas primero": "Oldest first", "Lo que ha entendido el buscador": "What the search understood",
  "Quitando una palabra sí hay:": "Dropping one word there are some:", "No tienes ninguna de estas cartas.": "You don't have any of these cards.", "Las tienes todas.": "You have them all.", "sin": "not", "o": "or", "En tus wishlists": "In your wishlists", "Varios Pokémon juntos": "Several Pokémon together",
  "Dorada": "Gold", "Secretas": "Secret", "Ilustración (AR, SAR)": "Illustration (AR, SAR)",
  "Ninguna carta coincide con esa búsqueda.": "No cards match that search.", "Bloqueado": "Locked", "🔒 Bloqueado": "🔒 Locked", "Bloquear": "Lock",
  "Desbloquear para poder marcar cartas": "Unlock to mark cards", "Bloquear para no marcar cartas sin querer": "Lock to avoid marking cards by accident",
  "Todo bloqueado en este dispositivo: tocar una carta la abre en grande, sin marcarla": "Everything locked on this device: tapping a card opens it large, without marking it", "🔒 Está bloqueado: quita el candado, junto al ojo, para hacer cambios": "🔒 Locked: tap the padlock, next to the eye, to make changes", "Desbloqueado: ya puedes marcar cartas": "Unlocked: you can mark cards again",
  // primera visita e instalar (1.90)
  "Añade tu primera carta": "Add your first card",
  "Búscala por su nombre o abre su set y toca las que tienes.": "Search for it by name, or open its set and tap the ones you own.",
  "Gengar, Pikachu 151…": "Gengar, Pikachu 151…",
  "Escanear con la cámara": "Scan with the camera",
  "¿En qué idioma son tus cartas?": "What language are your cards in?",
  "Idioma de tus cartas": "Language of your cards",
  "Tus cartas se guardan solo en este navegador.": "Your cards are saved only in this browser.",
  "Toca las cartas que tienes": "Tap the cards you own",
  "Se guardan solas. Otro toque las quita.": "They save on their own. Tap again to remove.",
  "Instalar la app": "Install the app",
  "Instalar": "Install",
  "La app instalada empieza vacía. Si ya has marcado cartas aquí, guarda antes una": "The installed app starts empty. If you have already marked cards here, first save a",
  "copia de seguridad": "backup",
  "y recupérala en ella.": "and restore it there.",
  "Este navegador no deja guardar tus cartas. Prueba fuera del modo privado o en otro navegador.": "This browser won't let us save your cards. Try outside private mode or in another browser.",
  "Estás en el navegador de otra app: lo que marques aquí no lo verás luego en tu navegador de siempre. Ábrela allí.": "You are inside another app's browser: cards you mark here won't show up in your usual browser. Open it there.",
  "Copiar enlace": "Copy link",
  "Enlace copiado. Pégalo en Safari o Chrome.": "Link copied. Paste it in Safari or Chrome.",
  "¿Ya marcaste cartas en el navegador? Guarda allí una copia, en Ajustes, y ábrela aquí.": "Already marked cards in the browser? Save a backup there, in Settings, and open it here.",
  "En iPhone, mejor instálala antes de empezar: lo que marques aquí no pasa solo a la app instalada.": "On iPhone, install it before you start: cards you mark here don't move to the installed app on their own.",
  "Cómo instalarla": "How to install it",
  "Si pasas unos días sin entrar, este navegador puede borrar tus cartas.": "If you don't come back for a few days, this browser may delete your cards.",
  "Cómo evitarlo": "How to avoid it",
  "Se abre como una app más, a pantalla completa y sin barra de direcciones.": "It opens like any other app, full screen and without the address bar.",
  "Toca Compartir, el cuadrado con una flecha hacia arriba, y elige «Añadir a pantalla de inicio». Si no lo ves, abre la web en Safari.": "Tap Share, the square with an arrow pointing up, and choose “Add to Home Screen”. If you don't see it, open the site in Safari.",
  "En Safari, abre el menú Archivo y elige «Añadir al Dock».": "In Safari, open the File menu and choose “Add to Dock”.",
  "Abre el menú del navegador y elige «Instalar app» o «Añadir a pantalla de inicio».": "Open the browser menu and choose “Install app” or “Add to Home screen”.",
  "En Chrome o Edge, pulsa el icono de instalar que sale en la barra de direcciones.": "In Chrome or Edge, click the install icon in the address bar.",
  "Para apuntarlas, abre un set y elige «Apuntar repetidas» en el menú ⋮.": "To add them, open a set and choose “Add duplicates” in the ⋮ menu.",
  "Abre un set y toca las que tienes, o escanéalas.": "Open a set and tap the ones you own, or scan them.",
  "Ver los sets": "See the sets",
  "Sí, y la tendrás como una app más. En": "Yes, and it works like any other app. In",
  "tienes los pasos para tu móvil u ordenador.": "you'll find the steps for your phone or computer.",
  
  
  // primera visita y «Qué es»
  "App para coleccionar cartas Pokémon TCG, gratis · HoloAlbum": "Free Pokémon TCG card collection app · HoloAlbum", "Escáner de cartas Pokémon con la cámara, gratis · HoloAlbum": "Free Pokémon card scanner · HoloAlbum",
  "Tu álbum de cartas Pokémon": "Your Pokémon card album", "Gratis y sin cuenta": "Free, no account", "Marca las que tienes y mira cuáles te faltan.": "Mark the ones you own and see which are missing.",
  "¿Qué es HoloAlbum?": "What is HoloAlbum?", "Qué puedes hacer": "What you can do",
  "Una app web gratis para llevar tu colección de cartas Pokémon TCG. Es como una carpeta: cada carta tiene su hueco, tocas las que tienes y ves cuáles te faltan.": "A free web app to track your Pokémon TCG card collection. It works like a binder: every card has its pocket, you tap the ones you own and see which are missing.",
  "Completar más de 240 sets en español, inglés, japonés y coreano, y ver cuánto te falta de cada uno.": "Complete over 240 sets in English, Spanish, Japanese and Korean, and see how far you are in each one.",
  "Apuntar repetidas y sacar la lista de las cartas que te faltan para cambiar o comprar.": "Keep track of duplicates and get a list of your missing cards to trade or buy.",
  "Escanear cartas con la cámara del móvil para añadirlas más rápido.": "Scan cards with your phone camera to add them faster.",
  "Buscar cartas por nombre, número, set, rareza o ilustrador.": "Search cards by name, number, set, rarity or illustrator.",
  "Ver el precio orientativo de muchas cartas en Cardmarket.": "See a guide price from Cardmarket for many cards.",
  "Crear tus propios álbumes y wishlists, y completar la Pokédex con tus cartas.": "Create your own albums and wishlists, and complete the Pokédex with your cards.",
  "¿Hace falta crear una cuenta?": "Do I need an account?", "No. Entras y empiezas a marcar. Tus cartas se guardan solo en este navegador y nadie más las ve.": "No. Just open it and start marking. Your cards are saved only in this browser and nobody else can see them.",
  "¿Puedo perder mi colección?": "Can I lose my collection?", "Sí, si borras los datos del navegador o cambias de móvil. Guarda de vez en cuando una copia de seguridad desde Ajustes: es un archivo que puedes recuperar en cualquier dispositivo. En iPhone, el navegador también puede borrarlas si pasas unos días sin entrar: instala la app para evitarlo.": "Yes, if you clear your browser data or change phones. Save a backup from Settings now and then: it is a file you can restore on any device. On iPhone, the browser can also delete them if you don't come back for a few days: install the app to avoid it.",
  "¿Se puede instalar?": "Can I install it?", 
  "HoloAlbum es un proyecto personal de": "HoloAlbum is a personal project by", ". No es una web oficial ni tiene relación con The Pokémon Company, Nintendo, Creatures o GAME FREAK, dueños de los nombres y las imágenes de Pokémon.": ". It is not an official site and is not affiliated with The Pokémon Company, Nintendo, Creatures or GAME FREAK, who own the Pokémon names and images.",
  "Ver todos los sets": "See all sets", "Explorar la Pokédex": "Explore the Pokédex", "Recuperar una copia": "Restore a backup",
  "Tu colección vive solo en este navegador: si borras sus datos, se pierde.": "Your collection lives only in this browser: if you clear its data, it is lost.", "Guarda una copia de seguridad": "Save a backup",
  "Copia de seguridad": "Backup",
  "No hay sitio en este navegador para guardar las cartas.": "There is no room in this browser to save the cards.", "No se han podido traer tus cartas. Vuelve a la dirección antigua y guarda una copia.": "Your cards could not be brought over. Go back to the old address and save a backup.", "Cartas añadidas a tu cuenta": "Cards added to your account",
  "Guardar copia": "Save backup", "Recuperar copia": "Restore backup", "Ese archivo no es una copia de HoloAlbum.": "That file is not a HoloAlbum backup.",
  "Estadísticas": "Statistics", "No contar mis visitas": "Don't count my visits",
  "Este navegador ya no cuenta en las estadísticas": "This browser no longer counts in the statistics", "Este navegador vuelve a contar desde la próxima vez que abras la app": "This browser will count again the next time you open the app",
  "Conectado a": "Connected to", ". La conexión se guarda solo en este navegador.": ". The connection is saved only in this browser.", "Copiar enlace para otro dispositivo": "Copy link for another device",
  "Desconectar (modo local)": "Disconnect (local mode)",
  "Modo local: tus cartas se guardan solo en este navegador.": "Local mode: your cards are saved only in this browser.",
  "Esa es la clave secreta: no la pongas nunca en la app. Usa la publicable (sb_publishable_…).": "That's the secret key: never put it in the app. Use the publishable one (sb_publishable_…).",
  "Revisa la URL (https://…supabase.co) y la clave publicable (sb_publishable_…)": "Check the URL (https://…supabase.co) and the publishable key (sb_publishable_…)",
  "Enlace copiado. Ábrelo en el otro móvil o navegador y entra con tu cuenta.": "Link copied. Open it on the other phone or browser and sign in with your account.",
  "Contraseña guardada. Ya puedes entrar con ella en cualquier sitio.": "Password saved. You can now sign in with it anywhere.", "Nombre guardado": "Name saved",
  "Idioma de la app": "App language",
  // vista de set / álbum
  "Buscar carta o número…": "Search card or number…", "Buscar carta": "Search card", "Buscar": "Search", "Filtro": "Filter", "Tengo": "Have", "Me faltan": "Missing",
  "Cada toque suma una copia": "Each tap adds a copy", "Modo repes": "Duplicates mode", "Carpeta": "Binder", "Filtros": "Filters", "Buscar set…": "Search sets…", "Buscar set": "Search sets", "Vista de las cartas": "Card view", "Tamaño de las cartas": "Card size", "Hojas de carpeta con bolsillos": "Binder pages with pockets", "Cartas grandes con nombre y número": "Large cards with name and number", "Pequeñas": "Small", "Medianas": "Medium", "Grandes": "Large", "Tamaño de carpeta": "Binder size", "Sin páginas": "No pages",
  "2×2 · 4 bolsillos": "2×2 · 4 pockets", "3×3 · 9 bolsillos": "3×3 · 9 pockets", "4×3 · 12 bolsillos": "4×3 · 12 pockets", "4×4 · 16 bolsillos": "4×4 · 16 pockets",
  "Copiar faltas": "Copy missing", "Rareza": "Rarity", "Orden": "Order", "Número": "Number", "Rareza (comunes primero)": "Rarity (common first)", "Rareza (raras primero)": "Rarity (rare first)", "Precio (caras primero)": "Price (highest first)", "Más caras primero": "Most expensive first", "Buscando precios…": "Getting prices…", "Precios orientativos en Cardmarket. ↕ es muy variable; en $, precio de EE. UU. En las coreanas, el de la japonesa.": "Approximate Cardmarket prices. ↕ means it varies a lot; $ is the US price. Korean cards show the Japanese price.", "en EE. UU.": "in the US", "Precio orientativo": "Rough price", "Precio orientativo de la japonesa": "Rough price of the Japanese card", "la japonesa": "Japanese card", "la japonesa, muy variable": "Japanese card, varies a lot", "Precio orientativo de la japonesa: Cardmarket no lo da aparte para la coreana. El enlace abre las ofertas en coreano": "Rough price of the Japanese card: Cardmarket has no separate price for the Korean one. The link opens the Korean offers", "Precio en TCGplayer, de Estados Unidos: suele ser más alto que en Cardmarket": "TCGplayer price, from the US: usually higher than on Cardmarket",
  "Descargar las que faltan en una hoja de cálculo": "Download the missing ones as a spreadsheet", "Ver": "Show", "Todo el set": "Whole set", "Qué ver": "What to show",
  "Toca un hueco vacío para añadir una carta. Toca dos cartas para cambiarlas de sitio.": "Tap an empty pocket to add a card. Tap two cards to swap them.",
  "+ Añadir cartas": "+ Add cards", "Añadir cartas": "Add cards", "Lista de faltas": "Missing list", "Ninguna carta coincide con este filtro.": "No cards match this filter.",
  "Lista de faltas copiada": "Missing list copied", "Carta no encontrada": "Card not found", "Quitar del álbum": "Remove from album", "Añadir carta en este hueco": "Add a card in this pocket",
  "Quitar una": "Remove one", "Consejo: mantén pulsada una carta para verla en grande": "Tip: press and hold a card to see it large", "Nada coincide.": "Nothing matches.",
  "Pokémon": "Pokémon", "Entrenadores": "Trainers", "Energías": "Energy", "Secretas": "Secret rares", "Set principal": "Main set", "Los 30 Pikachu": "The 30 Pikachu",
  "Energías básicas": "Basic Energy", "Mew RGB secretos": "Secret RGB Mew", "Secretas AR · SAR · FUR": "Secret AR · SAR · FUR",
  "Ilustraciones de la base de datos oficial japonesa (pokemon-card.com) y de la web oficial del 30 aniversario.": "Artwork from the official Japanese database (pokemon-card.com) and the official 30th anniversary site.",
  "Datos e ilustraciones de pokemontcg.io.": "Data and artwork from pokemontcg.io.", "Ilustraciones oficiales vía PokeAPI.": "Official artwork via PokeAPI.",
  "Imágenes de monsterscollectors.com.": "Images from monsterscollectors.com.",
  "Actualiza HoloAlbum para guardar los cambios: recarga la página": "Update HoloAlbum to save your changes: reload the page",
  // wishlists
  "Wishlist compartida": "Shared wishlist", "Toca una carta para verla en grande.": "Tap a card to see it large.", "Copia el enlace:": "Copy the link:",
  "Enlace copiado: quien lo abra verá las cartas, sin cuenta": "Link copied: anyone who opens it will see the cards, no account needed",
  "Este enlace no tiene cartas. Pide que te lo manden otra vez.": "This link has no cards. Ask for it to be sent again.", "No se pudieron cargar las cartas. Comprueba la conexión y recarga.": "The cards could not be loaded. Check your connection and reload.",
  "Lista hecha con HoloAlbum, un álbum gratis para tus cartas Pokémon.": "List made with HoloAlbum, a free album for your Pokémon cards.", "Ver HoloAlbum": "See HoloAlbum",
  "Nueva wishlist": "New wishlist", "+ Nueva wishlist": "+ New wishlist", "Mi wishlist": "My wishlist", "Aún no hay wishlists": "No wishlists yet", "Todavía no tiene wishlists.": "No wishlists yet.",
  "Ajustes de la wishlist": "Wishlist settings", "Borrar wishlist": "Delete wishlist", "Para Navidad, Gengars, Próxima compra…": "For Christmas, Gengars, Next order…",
  "Añadir a wishlist": "Add to wishlist", "Nombre de otra wishlist": "Name of another wishlist", "Crear y añadir": "Create and add", "Toca las que quieres": "Tap the ones you want",
  "Eligiendo cartas para la wishlist": "Choosing cards for the wishlist", "♡ La quiero": "♡ I want it", "♥ En la wishlist": "♥ On the wishlist", "Lista copiada": "List copied", "Copia la lista:": "Copy the list:",
  "Esta wishlist está vacía.": "This wishlist is empty.", "Busca o abre un set y toca las cartas que quieres. No se marcan como que las tienes.": "Search or open a set and tap the cards you want. They are not marked as owned.",
  "Solo puedes ver esta wishlist": "You can only view this wishlist", "Esa wishlist no existe o no tienes acceso": "That wishlist doesn't exist or you don't have access",
  "Esta wishlist se guarda solo en este dispositivo hasta que se active la tabla de wishlists en Supabase.": "This wishlist is saved only on this device until the wishlists table is enabled in Supabase.",
  "No se pudo guardar la wishlist: no tienes permiso": "Couldn't save the wishlist: you don't have permission",
  // álbumes
  "Ese álbum no existe o no tienes acceso": "That album doesn't exist or you don't have access", "Mi álbum": "My album",
  "Este álbum se guarda solo en este dispositivo hasta que se active la tabla de álbumes en Supabase.": "This album is saved only on this device until the albums table is enabled in Supabase.",
  "Ajustes del álbum": "Album settings", "Un álbum vacío": "An empty album", "Todas las cartas que tengo": "All the cards I have", "Borrar álbum": "Delete album",
  "Mis favoritas, Pikachus, Para cambiar…": "My favourites, Pikachus, For trade…", "Tamaño de la carpeta": "Binder size", "4 por hoja": "4 per page", "9 por hoja": "9 per page",
  "12 por hoja": "12 per page", "16 por hoja": "16 per page", "Empezar con": "Start with", "Buscar carta…": "Search card…", "Buscar carta": "Search card",
  "Solo las que tengo": "Only the ones I have", "Toca las cartas para añadirlas al final del álbum.": "Tap cards to add them to the end of the album.",
  "Toca más cartas para añadirlas al final del álbum.": "Tap more cards to add them to the end of the album.",
  // visor
  "Carta en grande": "Large card", "Carta anterior": "Previous card", "Añadir repetida": "Add duplicate", "Carta siguiente": "Next card", "Pasar cartas": "Browse cards", "Ver en la web oficial": "View on the official site",
  "Buscar en Cardmarket": "Search on Cardmarket", "Ofertas en coreano, en la ficha de la japonesa": "Korean offers, on the Japanese card's page", "Ver en Cardmarket": "View on Cardmarket", "Copiar nombre": "Copy name", "Ver ficha": "View details", "Sin ilustración todavía": "No artwork yet", "✓ La tengo": "✓ I have it", "¡La tengo!": "I have it!",
  // ficha de un Pokémon
  "Generación": "Generation", "Legendario": "Legendary", "Singular": "Mythical",
  // colecciones especiales (notas)
  "Las 9 Amazing Rare de Espada y Escudo, con su fondo de arcoíris que se sale del marco.": "The 9 Amazing Rares from Sword & Shield, with their rainbow background bursting out of the frame.",
  "Todas las cartas TAG TEAM de Sol y Luna, con sus versiones full art, alternativas y arcoíris.": "All the TAG TEAM cards from Sun & Moon, with their full art, alternate and rainbow versions.",
  "Las cartas arcoíris (Rainbow Rare) de Sol y Luna y Espada y Escudo.": "The Rainbow Rare cards from Sun & Moon and Sword & Shield.",
  "Las cartas Prisma Estrella de Sol y Luna.": "The Prism Star cards from Sun & Moon.", "Las V-UNIÓN: cuatro cartas que juntas forman un Pokémon.": "V-UNION: four cards that together form one Pokémon.",
  "Las cartas V de Espada y Escudo.": "The V cards from Sword & Shield.", "Las VMAX de Espada y Escudo, incluidas las Gigamax.": "The VMAX cards from Sword & Shield, including Gigantamax.",
  "Las VSTAR de Espada y Escudo.": "The VSTAR cards from Sword & Shield.", "Las cartas GX de Sol y Luna.": "The GX cards from Sun & Moon.",
  "Las EX de Rubí y Zafiro, Blanco y Negro y XY.": "The EX cards from Ruby & Sapphire, Black & White and XY.", "Las ex de Escarlata y Púrpura y Megaevolución.": "The ex cards from Scarlet & Violet and Mega Evolution.",
  "Las LV.X de Diamante y Perla y Platino.": "The LV.X cards from Diamond & Pearl and Platinum.", "Las cartas de Megaevolución, de XY y de Megaevolución.": "Mega Evolution cards, from XY and Mega Evolution.",
  "Happy Meal de 2026: 15 cartas, 8 de ellas con holo confeti.": "2026 Happy Meal: 15 cards, 8 of them with confetti holo.", "Las holo confeti son 002–006, 008 y 012.": "The confetti holos are 002–006, 008 and 012.",
  "Una energía holo por sobre.": "One holo Energy per pack.", "Reportadas, fuera de la numeración oficial.": "Reported, outside the official numbering.",
  "Copia este enlace:": "Copy this link:", "Copia el nombre:": "Copy the name:", "Ya está": "Already in", "Energía": "Energy", "Formas de Alola": "Alolan forms",
  "Formas de Galar": "Galarian forms", "Formas de Hisui": "Hisuian forms", "Formas de Paldea": "Paldean forms",
  "001–103 (sin los Pikachu). Las ex son RR.": "001–103 (without the Pikachu). The ex are RR.",
  "017–046: uno en cada sobre, cada uno de un ilustrador distinto. El 01/30 es de Ken Sugimori.": "017–046: one per pack, each by a different illustrator. 01/30 is by Ken Sugimori.",
  "104–123 AR, 124–133 SAR y las dos Futuristic Rare de YOSHIROTTEN.": "104–123 AR, 124–133 SAR and the two Futuristic Rares by YOSHIROTTEN.",
  "30 reimpresiones de 30 años de historia del TCG (136–165).": "30 reprints from 30 years of TCG history (136–165).",
  "Quitar de la lista de deseos": "Remove from wishlist", "Generación o forma": "Generation or form",
  "Por ilustración": "By artwork", "Misma ilustración": "Same artwork",
  "Elige un ilustrador para ver todas sus ilustraciones.": "Pick an illustrator to see all their artworks.", "Con versión en": "With a version in",
  "🌐 Cualquier idioma": "🌐 Any language", "Ver en": "Show in", "Nombres de TCGdex (cards-database); imágenes de assets.tcgdex.net.": "Names from TCGdex (cards-database); images from assets.tcgdex.net.", "🌐 Todos (inglés primero)": "🌐 All (English first)", "Más ilustraciones": "Most artworks", "% que tengo": "% owned", "Ilustraciones": "Artworks",
  "Tienes": "Owned", "Idioma de la carta": "Card language",
  // escáner
  "Escanear": "Scan", "Escanear cartas": "Scan cards", "Escanear cartas con la cámara": "Scan cards with the camera", "Revisar cartas escaneadas": "Review scanned cards", "Escáner": "Scanner", "Prueba": "Beta",
  "Escanear más": "Scan more", "Acercar la cámara": "Zoom the camera in", "Nada se guarda hasta que pulses el botón de abajo.": "Nothing is saved until you press the button below.",
  "No hay cartas escaneadas. Pulsa «Escanear más» y ponlas delante de la cámara.": "No scanned cards. Tap «Scan more» and hold them in front of the camera.",
  "Las cartas están bloqueadas con el candado.": "Cards are locked with the padlock.", "Quitar el candado": "Unlock", "Nueva": "New", "Corregir": "Fix", "Descartar": "Discard",
  "Elige las cartas que quieres guardar": "Pick the cards you want to save", "Quitar el candado para guardar": "Unlock to save", "Solo puedes ver esta colección": "You can only view this collection",
  "¿Cuál es?": "Which one is it?", "No lo veo claro: comprueba el idioma": "Not sure: check the language", "Hay otra casi igual: comprueba el set": "There is a near-identical one: check the set",
  "Quitar una": "Remove one", "Añadir una": "Add one", "Tu colección": "Your collection", "Abrir la cámara": "Open the camera", "Usar una foto": "Use a photo", "Foto": "Photo", "Pausar": "Pause", "Seguir": "Resume", "Guardar foto": "Save photo", "Tu foto": "Your photo", "Carta oficial": "Official card", "Ver la foto del escáner": "View the scanner photo", "Imagen movida: sujeta el móvil un momento…": "Blurry image: hold still a moment…",
  "Copiar lista": "Copy list", "Copiada": "Copied", "Vaciar": "Clear", "Lista vaciada": "List cleared", "Qué sets reconoce": "Which sets it knows", "En pausa, con la cámara apagada": "Paused, camera off", "Cámara apagada. Pulsa «Seguir» para continuar.": "Camera off. Tap «Resume» to continue.", "Cámara apagada para no gastar batería. Pulsa «Seguir» para continuar.": "Camera off to save battery. Tap «Resume» to continue.", "Idioma": "Language", "Revisar y guardar": "Review and save", "‹ HoloAlbum": "‹ HoloAlbum",
  "Escáner · en pruebas": "Scanner · beta", "Escanea tus cartas": "Scan your cards", "De una en una, o una hoja entera del binder a la vez. Se apuntan solas.": "One at a time, or a whole binder page at once. They are added on their own.", "Cuántas cartas a la vez": "How many cards at once", "1 carta": "1 card", "Tamaño de la hoja": "Page size", "Binder: elegir columnas y filas": "Binder: choose columns and rows", "Arrastra el dedo hasta tener las columnas y filas de tu hoja": "Drag your finger until it matches your page's columns and rows", "Leyendo las cartas. Mantén el móvil quieto…": "Reading the cards. Hold still…", "Encaja la hoja en la cuadrícula…": "Fit the page to the grid…", "Hoja apuntada. Pasa a la siguiente.": "Page added. On to the next one.", "Esta hoja ya está apuntada. Pasa a la siguiente.": "This page is already added. On to the next one.", "No reconozco las cartas. Encaja cada una en su hueco, con luz y sin reflejos.": "I don't recognise the cards. Fit each one in its slot, with good light and no glare.", "No reconozco las cartas. Haz la foto de frente, con la hoja llenando la imagen y sin reflejos.": "I don't recognise the cards. Take the photo straight on, with the page filling the frame and no glare.",
  "Las imágenes no salen de tu dispositivo.": "Images never leave your device.", "sin guardar": "not saved yet", "Idioma y sets que reconoce": "Languages and sets it knows", "Idioma de las cartas": "Card language", "Cerrar la cámara": "Close the camera",
  "Aquí irán saliendo las cartas. Nada entra en tu colección hasta que lo guardes.": "Cards will show up here. Nothing enters your collection until you save it.",
  "Abriendo la cámara…": "Opening the camera…", "Buscando una carta…": "Looking for a card…", "Casi… no la muevas": "Almost… hold still", "Reconociendo…": "Recognising…", "Añadida. Pasa a la siguiente.": "Added. Next one.", "muy variable": "varies a lot", "en Cardmarket": "on Cardmarket", "Precio muy variable: pocas ventas o muy distintas entre sí": "Price varies a lot: few or very different sales", "Precio orientativo: media de 30 días en Cardmarket": "Rough price: 30-day average on Cardmarket", "Buscando la carta…": "Looking for the card…",
  "Esperando a la cámara…": "Waiting for the camera…", "Cargando las cartas (8 MB la primera vez)…": "Loading cards (8 MB the first time)…",
  "No veo los bordes de la carta. Ponla entera dentro del marco, sobre un fondo de otro color.": "I can't see the card's edges. Place it fully inside the frame, on a background of a different colour.",
  "Veo una carta, pero no estoy seguro. Evita el reflejo o acércala un poco.": "I see a card but I'm not sure. Avoid glare or move it closer.",
  "No la reconozco. Prueba con más luz y sin reflejos; si sigue igual, puede que su set no esté en la app.": "I don't recognise it. Try more light and no glare; if that doesn't help, its set may not be in the app.",
};
// frases con números o nombres
const RULES = [
  [/^(\d+) personas?$/, (m, n) => n + (n === "1" ? " person" : " people")],
  [/^(Binder: )?(\d) columnas por (\d) filas$/, (m, x, c, r) => `${x || ""}${c} columns by ${r} rows`],
  [/^(\d+) cartas? apuntadas?\.(?: (\d+) huecos? sin reconocer\.)?$/, (m, n, h) => `${n} card${n === "1" ? "" : "s"} added.${h ? ` ${h} slot${h === "1" ? "" : "s"} not recognised.` : ""}`],
  [/^(\d+) de (\d+)\. Mantén el móvil quieto…$/, "$1 of $2. Hold still…"], [/^Mirando la hoja… (\d+) de (\d+)$/, "Reading the page… $1 of $2"],
  [/^Más cerca de completar \((\d+)\)$/, "Closest to completion ($1)"], [/^Te faltan \(([\d.]+)\)$/, (m, n) => `Missing (${n.replace(".", ",")})`], [/^Te sirven \(([\d.]+)\)$/, (m, n) => `These would count (${n.replace(".", ",")})`], [/^Ya cuentan \(([\d.]+)\)$/, (m, n) => `Already counting (${n.replace(".", ",")})`], [/^([\d.]+) de ([\d.]+)$/, (m, a, b) => `${a.replace(".", ",")} of ${b.replace(".", ",")}`], [/^Nivel (\d) de (\d)$/, "Level $1 of $2"], [/^Nivel (\d) · (.+)$/, (m, n, t) => `Level ${n} · ${tr(t)}`], [/^Faltan? ([\d.]+) para (.+)$/, (m, n, t) => `${n.replace(".", ",")} more for ${tr(t)}`], [/^★ (\d+) de (\d+)$/, "★ $1 of $2"],
  [/^Reúne ([\d.]+) cartas distintas\.$/, (m, n) => `Collect ${n.replace(".", ",")} different cards.`], [/^Completa (\d+) sets\.$/, "Complete $1 sets."], [/^Ten cartas de ([\d.]+) Pokémon distintos\.$/, (m, n) => `Own cards of ${n.replace(".", ",")} different Pokémon.`],
  [/^Ten una carta de la mitad de los Pokémon de (.+)\.$/, (m, r) => `Own a card of half of the ${tr(r)} Pokémon.`], [/^Ten una carta de cada Pokémon de (.+)\.$/, (m, r) => `Own a card of every ${tr(r)} Pokémon.`], [/^Ten (\d) cartas distintas de cada Pokémon de (.+)\.$/, (m, n, r) => `Own ${n} different cards of every ${tr(r)} Pokémon.`], [/^(\d+) logros suben de nivel$/, "$1 achievements levelled up"],
  [/^Reúne (\d+) ilustraciones especiales \(SAR\)\.$/, "Collect $1 special illustration rares (SIR)."], [/^Reúne (\d+) cartas variocolor\.$/, "Collect $1 shiny cards."], [/^Reúne (\d+) cartas de Megaevoluciones\.$/, "Collect $1 Mega Evolution cards."], [/^Reúne (\d+) cartas de formas de Alola, Galar, Hisui o Paldea\.$/, "Collect $1 Alolan, Galarian, Hisuian or Paldean cards."], [/^Reúne (\d+) cartas (ex|TAG TEAM)\.$/, "Collect $1 $2 cards."], [/^Reúne (\d+) cartas V, VMAX o VSTAR\.$/, "Collect $1 V, VMAX or VSTAR cards."], [/^Reúne (\d+) cartas EX, GX, BREAK o LV\.X\.$/, "Collect $1 EX, GX, BREAK or LV.X cards."],
  [/^Ten (\d+) cartas distintas de Eevee y de cada una de sus ocho evoluciones\.$/, "Own $1 different cards of Eevee and each of its eight evolutions."], [/^Ten (\d) cartas distintas de cada uno de los 27 Pokémon iniciales\.$/, "Own $1 different cards of all 27 starter Pokémon."],
  [/^Reúne (\d+) cartas distintas de Charizard\.$/, "Collect $1 different Charizard cards."], [/^Reúne (\d+) ilustraciones raras \(AR y SAR\)\.$/, "Collect $1 illustration rares (IR and SIR)."], [/^Reúne (\d+) cartas doradas\.$/, "Collect $1 gold cards."], [/^Ten (\d+) cartas en cada uno de los cinco idiomas\.$/, "Own $1 cards in each of the five languages."], [/^Junta ([\d.]+) repetidas\.$/, (m, n) => `Gather ${n.replace(".", ",")} duplicates.`],
  [/^Tienes la versión ([\d.]+)$/, "You have version $1"],
  [/^Añadida · (.+)\. Pasa a la siguiente\.$/, "Added · $1. Next one."],
  [/^Ver las (\d+) que faltan$/, "See the $1 missing"], [/^Faltan (\d+)$/, "$1 missing"], [/^Ver las (\d+)$/, "See all $1"], [/^Tienes cartas sueltas de otros (\d+) sets\.$/, "You have a few cards from $1 other sets."],
  [/^cartas? en (\d+) sets?$/, (m, s) => `card${m.startsWith("cartas") ? "s" : ""} in ${s} set${s === "1" ? "" : "s"}`], [/^(\d+) de (\d+)$/, "$1 of $2"],
  [/^(\d+) repetidas?, de (\d+) cartas? distintas?$/, (m, a, b) => `${a} duplicate${a === "1" ? "" : "s"}, of ${b} different card${b === "1" ? "" : "s"}`],
  [/^Wishlist de (.+)$/, "$1's wishlist"], [/^♥ (.+) en «(.+)»$/, "♥ $1 on «$2»"], [/^(.+) fuera de «(.+)»$/, "$1 removed from «$2»"], [/^Se creará en la colección de (.+)$/, "It will be created in $1's collection"],
  [/^¿Borrar la wishlist «(.+)»\? Tus cartas y álbumes no cambian\.$/, "Delete the wishlist «$1»? Your cards and albums don't change."],
  [/^Se guardarán en la colección de (.+)$/, "They will be saved to $1's collection"], [/^Añadir (\d+) cartas? a tu colección$/, (m, n) => `Add ${n} card${n === "1" ? "" : "s"} to your collection`], [/^Añadir (\d+) cartas? a la colección de (.+)$/, (m, n, x) => `Add ${n} card${n === "1" ? "" : "s"} to ${x}'s collection`],
  [/^¿Añadir (\d+) cartas? a la colección de (.+)\? No es la tuya\.$/, (m, n, x) => `Add ${n} card${n === "1" ? "" : "s"} to ${x}'s collection? It isn't yours.`], [/^Ya la tienes ×(\d+): márcala si es otra copia$/, "You have it ×$1: tick it if it's another copy"], [/^Tienes (\d+) cartas? escaneadas? sin revisar ›$/, (m, n) => `${n} scanned card${n === "1" ? "" : "s"} to review ›`], [/^(\d+) cartas? guardadas?$/, (m, n) => `${n} card${n === "1" ? "" : "s"} saved`],
  [/^En inglés: (.+)$/, "In English: $1"], [/^Lo pide otra persona (.+)$/, "Requested by someone else $1"], [/^Lo pide (.+)$/, "Requested by $1"], [/^(\d+) (sets?) en la app$/, "$1 $2 in the app"], [/^(\d+) sin añadir$/, "$1 not added yet"], [/^(\d+) ocultos?$/, "$1 hidden"], [/^(\d+) empezados?$/, "$1 started"],
  [/^(\S+) (Inglés|Español|Japonés|Coreano|Chino)(?: · (.+))?$/, (m, f, l, se) => `${f} ${tr(l)}${se ? " · " + tr(se) : ""}`],
  [/^Serie (.+)$/, (m, s) => "Series " + s], [/^No hay cartas de esta rareza(?: en (.+))?\.$/, (m, l) => `No cards of this rarity${l ? " in " + tr(l[0].toUpperCase() + l.slice(1)) : ""}.`],
  [/^(\d+) cartas de (\d+) sets \(cada carta una vez, en cualquier idioma\)\. Toca una rareza para ver sus cartas\. Cada idioma la llama a su manera: se juntan \(AR = IR, SAR = SIR…\)\.$/, "$1 cards from $2 sets (each card once, in any language). Tap a rarity to see its cards. Each language names them its own way: they are merged (AR = IR, SAR = SIR…)."],
  [/^(\d+) cartas de (\d+) sets\. Toca una rareza para ver sus cartas\. Cada idioma la llama a su manera: se juntan \(AR = IR, SAR = SIR…\)\.$/, "$1 cards from $2 sets. Tap a rarity to see its cards. Each language names them its own way: they are merged (AR = IR, SAR = SIR…)."],
  [/^Tienes (\d+) de (\d+) cartas(?: en (.+))?\.$/, (m, h, t, l) => `You have ${h} of ${t} cards${l ? " in " + tr(l[0].toUpperCase() + l.slice(1)) : ""}.`],
  [/^(\S+ \/ \S+) · (.+)$/, (m, a, b) => `${a} · ${tr(b)}`],
  [/^Actualizar a la versión (.+)$/, "Update to version $1"], [/^Versión (.+)$/, "Version $1"],
  [/^(\d+) de (\d+) cartas$/, "$1 of $2 cards"], [/^(\d+) de (\d+) Pokémon$/, "$1 of $2 Pokémon"], [/^(\d+) (sets?) · (\d+) cartas(.*)$/, (m, a, b, c, d) => `${a} ${b} · ${c} cards${tr(d)}`],
  [/^ · (\d+) ocultos?$/, " · $1 hidden"], [/^(.+) fijado arriba$/, "$1 pinned to top"], [/^(.+) ya no está fijado$/, "$1 unpinned"],
  [/^(.+) oculto\. Márcalo en «Ver ocultos» para recuperarlo$/, "$1 hidden. Tick «Show hidden» to get it back"], [/^(.+) vuelve a verse$/, "$1 is visible again"],
  [/^(\d+) ilustraci(ón|ones) · tienes (\d+)(.*)$/, (m, n, x, h, r) => `${n} artwork${n === "1" ? "" : "s"} · you have ${h}${r ? " · " + tr(r.replace(/^ · /, "")) : ""}`],
  [/^(\d+) cartas? en (\d+) sets?$/, (m, n, s) => `${n} card${n === "1" ? "" : "s"} in ${s} set${s === "1" ? "" : "s"}`],
  [/^(\d+) antiguas?$/, "$1 older"],
  [/^(\d+) ilustraci(ón|ones) · (.+)$/, (m, n, x, r) => `${n} artwork${n === "1" ? "" : "s"} · ${tr(r)}`],
  [/^(\d+) ilustrador(es)?$/, (m, n, p) => `${n} illustrator${p ? "s" : ""}`], [/^(\d+) cartas? · tienes (\d+)$/, (m, n, h) => `${n} card${n === "1" ? "" : "s"} · you have ${h}`],
  [/^(\d+) cartas? en (\d+) sets? · tienes (\d+)$/, (m, n, s, h) => `${n} card${n === "1" ? "" : "s"} in ${s} set${s === "1" ? "" : "s"} · you have ${h}`],
  [/^Carpeta (\d+)×(\d+) · (\d+) cartas · (\d+) tengo$/, "Binder $1×$2 · $3 cards · $4 owned"], [/^Carpeta (\d+)×(\d+) · (\d+) cartas$/, "Binder $1×$2 · $3 cards"],
  [/^Carpeta (\d+)×(\d+)$/, "Binder $1×$2"], [/^La colección de (.+)$/, "$1's collection"], [/^Set · de (.+)$/, "Set · $1's"], [/^Álbum de (.+)$/, "$1's album"],
  [/^Tienes (\d+) de (\d+) cartas$/, "You have $1 of $2 cards"], [/^Ver los (\d+) sets$/, "See all $1 sets"], [/^Cartas que tienes: (\d+)$/, "Cards you have: $1"], [/^Copia guardada: (\d+) cartas$/, "Backup saved: $1 cards"], [/^Colección de (.+)$/, "$1's collection"],
  [/^¿Añadir aquí las (\d+) cartas que tenías en la dirección antigua\?$/, "Add the $1 cards you had at the old address here?"],
  [/^Recuperado: (\d+) cartas nuevas, (\d+) álbumes y (\d+) wishlists\.$/, "Restored: $1 new cards, $2 albums and $3 wishlists."],
  [/^Faltan (\d+)$/, "$1 missing"], [/^(\d+) \/ (\d+)$/, "$1 / $2"], [/^Hoja (\d+)$/, "Page $1"], [/^(.+) → hoja (\d+)$/, "$1 → page $2"],
  [/^Compartido con (.+)$/, "Shared with $1"], [/^Solo puedes ver la colección de (.+)$/, "You can only view $1's collection"],
  [/^¡(.+) al álbum!$/, "$1 added!"], [/^(.+) repetida \(×(\d+)\)$/, "$1 duplicate (×$2)"], [/^(.+) quitada$/, "$1 removed"], [/^(.+): quedan (\d+)$/, "$1: $2 left"],
  [/^Faltan (\d+) cartas$/, "$1 cards missing"], [/^Lista copiada: (\d+) cartas$/, "List copied: $1 cards"], [/^Me faltan \((\d+)\)/, "Missing ($1)"], [/^Nombre copiado: (.+)$/, "Name copied: $1"], [/^Cartas · tienes (\d+) de (\d+)$/, "Cards · you have $1 of $2"],
  [/^(\d+) repes$/, "$1 duplicates"], [/^· (\d+) repes$/, "· $1 duplicates"], [/^(\d+) Pokémon$/, "$1 Pokémon"], [/^Ver más \((\d+)\)$/, "Show more ($1)"],
  [/^Más de (.+)$/, "More $1"], [/^Ver ficha de (.+) ›$/, "View $1 ›"], [/^Ver colección (.+) ›$/, "View $1 collection ›"], [/^Todas las de (.+)$/, "All of $1"], [/^Tú y (\d+) más$/, "You and $1 more"],
  [/^Ver (.+) en grande$/, "View $1 large"], [/^Gen (\d+) · Teselia$/, "Gen $1 · Unova"], [/^Año (\d{4})$/, "Year $1"], [/^De (\d{4}) a (\d{4})$/, "$1 to $2"], [/^Desde (\d{4})$/, "Since $1"], [/^Hasta (\d{4})$/, "Up to $1"], [/^Sin «(.+)»$/, "Without «$1»"], [/^Quitar «(.+)» de la búsqueda$/, "Remove «$1» from the search"],
  [/^Evoluciones de (.+)$/, "$1 family"], [/^No encuentro «(.+)»\. Te enseño «(.+)»\.$/, "Can't find «$1». Showing «$2»."], [/^No hay cartas con (.+) a la vez\. Estas son las de cada uno\.$/, (m, a) => `No card has ${a.replace(/ y /g, " and ")} together. These are the ones for each.`],
  [/^Set (inglés|español|japonés|coreano|chino simplificado)( [^·]+)? · (\d+) cartas numeradas(.*)$/, (m, l, c, n, rest) => `${{ inglés: "English", español: "Spanish", japonés: "Japanese", coreano: "Korean", "chino simplificado": "Simplified Chinese" }[l]} set${c || ""} · ${n} numbered cards${rest.replace(/ \+ (\d+) secretas/, " + $1 secret").replace(/ \+ (\d+) energías/, " + $1 Energy")}`],
  [/^Por encima del (\d+): ilustraciones especiales(, doradas|, shiny)? y demás\.$/, (m, n, x) => `Above ${n}: special illustrations${x ? (x.includes("shiny") ? ", shinies" : ", golds") : ""} and more.`],
  [/^Cartas (de|del) (.+)$/, (m, d, x) => `Cards from ${x}`], [/^(.+) · Generación (\d+)(.*)$/, (m, a, g, r) => `${a} · Generation ${g}${r.replace("Legendario", "Legendary").replace("Singular", "Mythical")}`],
  [/^Este álbum está vacío\.(.*)$/, (m, r) => "This album is empty." + (r ? " Tap «Arrange» to add cards." : "")],
  [/^¿Borrar el álbum «(.+)»\? Las cartas marcadas siguen en tu colección\.$/, "Delete the album «$1»? Marked cards stay in your collection."],
  [/^Se pondrá en el hueco (\d+) de la hoja (\d+)\.$/, "It will go in pocket $1 of page $2."],
  [/^Recuperado en tu cuenta: (\d+) cartas nuevas\.$/, "Added to your account: $1 new cards."],
  [/^(\d+) cartas?( · .+)?$/, (m, n, r) => `${n} card${n === "1" ? "" : "s"}${r || ""}`],
  [/^(Fecha|Nombre|Código|Serie|Nº de cartas|% completado) ([↑↓]) (.+)$/, (m, a, d, b) => `${EN[a]} ${d} ${{ "antiguos primero": "oldest first", "nuevos primero": "newest first", "menos primero": "fewest first", "más primero": "most first" }[b] || b}`],
  [/^(.+) \((\d+)\)$/, (m, a, n) => { const t = tr(a); return t === a ? m : `${t} (${n})` }],
];
// trozos que se cambian dentro de cualquier frase (después de lo anterior)
const ADJ = { Alola: "Alolan", Galar: "Galarian", Hisui: "Hisuian", Paldea: "Paldean" };
const ENERGY = { Planta: "Grass", Fuego: "Fire", Agua: "Water", Rayo: "Lightning", Psíquica: "Psychic", Lucha: "Fighting", Oscura: "Darkness", Metálica: "Metal" };
const MON = { "Código Cero": "Type: Null", "Colmilargo": "Great Tusk", "Colagrito": "Scream Tail", "Furioseta": "Brute Bonnet", "Melenaleteo": "Flutter Mane", "Reptalada": "Slither Wing", "Pelarena": "Sandy Shocks", "Ferrodada": "Iron Treads", "Ferrosaco": "Iron Bundle", "Ferropalmas": "Iron Hands", "Ferrocuello": "Iron Jugulis", "Ferropolilla": "Iron Moth", "Ferropúas": "Iron Thorns", "Bramaluna": "Roaring Moon", "Ferropaladín": "Iron Valiant", "Ondulagua": "Walking Wake", "Ferroverdor": "Iron Leaves", "Flamariete": "Gouging Fire", "Electrofuria": "Raging Bolt", "Ferromole": "Iron Boulder", "Ferrotesta": "Iron Crown" };
const SUBS = [
  [/Forma de (Alola|Galar|Hisui|Paldea)/g, (m, r) => `${ADJ[r]} Form`],
  [/(?!Destinos )((?:Mr\. )?[A-ZÀ-Ý][\w’'.é-]*) de (Alola|Galar|Hisui|Paldea)\b/g, (m, n, r) => `${ADJ[r]} ${n}`],
  [/([A-Z][\wé]*) Gigamax/g, "Gigantamax $1"], [/\bGigamax\b/g, "Gigantamax"], [/\(Aguda\)/g, "(Amped)"], [/\(Grave\)/g, "(Low Key)"], [/\(Golpe Brusco\)/g, "(Single Strike)"], [/\(Fluido\)/g, "(Rapid Strike)"],
  [/\(Curvada\)/g, "(Curly)"], [/\(Recta\)/g, "(Stretchy)"], [/\(Color Original\)/g, "(Original Color)"],
  [/Regresión Primigenia/g, "Primal Reversion"], [/(Kyogre|Groudon) Primigenio/g, "Primal $1"], [/\(Modo Daruma\)/g, "(Zen Mode)"], [/\(Combatiente\)/g, "(Combat Breed)"], [/\(Ardiente\)/g, "(Blaze Breed)"],
  [/\(Acuático\)/g, "(Aqua Breed)"], [/\(Lánguida\)/g, "(Droopy)"], [/Energía (Planta|Fuego|Agua|Rayo|Psíquica|Lucha|Oscura|Metálica)/g, (m, t) => `${ENERGY[t]} Energy`],
  [new RegExp(Object.keys(MON).join("|"), "g"), m => MON[m]], [/Escarlata y Púrpura/g, "Scarlet & Violet"], [/Megaevolución/g, "Mega Evolution"],
  [/(\S+) de (Erika|Misty|Brock|Sabrina|Blaine|Koga|Giovanni|Iono|Ethan|Cynthia|Arven|Steven|Marnie|Hop|Lillie)\b/g, "$2's $1"],
  [/\bFormas (\d+)\/(\d+)/g, "Forms $1/$2"], [/ cartas\b/g, " cards"], [/\b(\d+) repes\b/g, "$1 duplicates"], [/\bEnergía\b$/g, "Energy"],
];
export function tr(s) {
  if (UI === "es" || !s) return s;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
  if (!core || !/[A-Za-zÁÉÍÓÚáéíóúñ¿¡]/.test(core)) return s;
  let out = EN[core];
  if (out === undefined) for (const [re, to] of RULES) if (re.test(core)) { out = core.replace(re, to); break }
  if (out === undefined && /[.!?] /.test(core)) { // varias frases: se traducen una a una
    const parts = core.split(/(?<=[.!?]) /), t = parts.map(p => EN[p] ?? p);
    if (t.some((x, i) => x !== parts[i])) out = t.join(" ");
  }
  if (out === undefined) { let x = core; for (const [re, to] of SUBS) x = x.replace(re, to); if (x !== core) out = x }
  return out === undefined ? s : m[1] + out + m[3];
}
const ATTRS = ["placeholder", "aria-label", "title"];
// data-notr: textos que no se traducen (las novedades, escritas solo en español)
const skip = n => n.nodeType === 1 && n.hasAttribute("data-notr") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
function walk(root) {
  if ((root.nodeType === 1 ? root : root.parentElement)?.closest("[data-notr]")) return;
  if (root.nodeType === 3) { const t = tr(root.nodeValue); if (t !== root.nodeValue) root.nodeValue = t; return }
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1) {
    if (root.tagName === "SCRIPT" || root.tagName === "STYLE" || root.tagName === "TEXTAREA") return;
    for (const a of ATTRS) if (root.hasAttribute(a)) { const v = root.getAttribute(a), t = tr(v); if (t !== v) root.setAttribute(a, t) }
    if (root.tagName === "OPTGROUP" && root.label) root.label = tr(root.label);
  }
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, skip);
  for (let n = it.nextNode(); n; n = it.nextNode()) {
    if (n.nodeType === 3) { if (n.parentNode?.tagName === "TEXTAREA") continue; const t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t }
    else { for (const a of ATTRS) if (n.hasAttribute(a)) { const v = n.getAttribute(a), t = tr(v); if (t !== v) n.setAttribute(a, t) } if (n.tagName === "OPTGROUP" && n.label) n.label = tr(n.label) }
  }
}
export function startI18n() {
  document.documentElement.lang = UI;
  if (UI === "es") return;
  walk(document.body); document.title = tr(document.title);
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === "characterData") walk(m.target);
      else if (m.type === "attributes") walk(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
