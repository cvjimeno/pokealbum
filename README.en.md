[Español](README.md) · **English**

# HoloAlbum

An album for your Pokémon TCG collection: every card is a pocket in the binder, you tap it to mark it as yours, and duplicates are counted. It includes a national Pokédex (1025 Pokémon and their forms) and a "Pokédex Album" to track which Pokémon you own on at least one card. It works on your phone as an app (PWA), even offline.

Made by [Carlos VJ](https://carlosvj.com).

![Complete Base Set in a 3×3 binder](docs/img/en/base-set-completo.webp)

## Try it

👉 **https://holoalbum.carlosvj.com/**

The app is available in English and Spanish, and follows your device's language and its light or dark mode.

You can use the public site **without an account**: what you mark is saved in your browser and nobody else can see it. To have your cards on several devices, you can sign in with Google. On your phone, use "Add to Home Screen" to keep it as an app.

Screenshots use a sample collection (not anyone's real data):

| | |
|---|---|
| ![Home with collection progress](docs/img/en/inicio.webp) | ![Sets page with language tabs](docs/img/en/sets.webp) |
| Home: where to pick up, sets in progress, card of the day and the latest additions | Sets: language tabs, search, printed code and logo of each set |
| ![151 in grid view](docs/img/en/151-en-progreso.webp) | ![A card in large view](docs/img/en/carta-grande.webp) |
| 151 in "Grid" view, with the same set in other languages at the top | A card in large view: the languages it exists in, its approximate price and more cards of that Pokémon |
| ![Searching for Eevee across every set](docs/img/en/buscar.webp) | ![Sets as a table](docs/img/en/sets-tabla.webp) |
| Search across every set and language, with "View in color" on (with a tick: the ones you have) | Sets as a table. The ones not in the app yet can be requested |
| ![A custom album of Eevee and its evolutions](docs/img/en/album-propio.webp) | ![Pokédex Album](docs/img/en/album-pokedex.webp) |
| Your own album, with cards from several sets | Pokédex Album: which Pokémon you have and which are missing |
| ![Home in dark mode](docs/img/en/inicio-oscuro.webp) | ![151 in dark mode](docs/img/en/151-oscuro.webp) |
| Home in dark mode | A set in dark mode |

| On your phone | | | |
|---|---|---|---|
| ![Home on a phone](docs/img/en/movil-inicio.webp) | ![A set on a phone](docs/img/en/movil-set.webp) | ![A large card on a phone](docs/img/en/movil-carta.webp) | ![Search on a phone](docs/img/en/movil-buscar.webp) |

- **247 sets in English, Spanish, Japanese and Korean** (plus nine in Chinese: 151, 30th Celebration and the seven Gem Packs): every main English expansion since 1999, and the Japanese ones from 2023 to today. There are also special collections (Amazing, TAG TEAM, Rainbow, BREAK, VMAX…). Each set can be seen as a **binder** (pages from 2×2 to 4×4 pockets) or as a **grid** of large cards in three sizes, with a duplicates mode, a list of missing cards you can copy, and filters by rarity, type and illustrator.
- **Rarities** and **Illustrators**: every card of a rarity or by an artist, grouping the same card across languages.
- **Large card view**: move through cards with a swipe, the arrow keys, the mouse wheel or the slider, jump to the same artwork in another language, check its approximate price and open it on Cardmarket.
- **Search** every set and language at once by name, set, number, illustrator, rarity, year, type or region, and combine them ("pikachu 2000", "eevee evolutions", "missing charizard"). It forgives typos.
- **View in color** displays the cards you're missing in full color too, and **Lock** stops you from marking cards by accident.
- **Sets by era**: every set released in English and Japanese since 1996, whether or not it is in the app, as a grid or a table. You can request missing ones from there, in the language you want.
- **Your own albums**: binders with any cards you like, in any order.
- **Wishlists**: lists of cards you want, separate from the ones you have.
- **Pokédex** with filters by generation, type and **theme**: starters, legendary, mythical, pseudo-legendary, Ultra Beasts, Paradox, fossils, babies, and Eevee with its evolutions. Theme and generation can be combined (for example, Gen 4 legendaries).

> The site counts visits anonymously with [Umami](https://umami.is) (no cookies or personal data: which sections are opened, a few actions such as adding the first card, and the country, language and type of device). Browsers connected to their own server are not counted, and you can turn it off in any browser from Settings. Without an account, your cards never leave your browser.
>
> Because it runs in local mode, clearing your browser data deletes your collection. Save a **backup** from Settings now and then; you can also use it to move to another device. To sync automatically, set up your own server 👇

## Host it yourself

With your own free [Supabase](https://supabase.com) project you get accounts, sync between devices and the option to share your collection (view only, or view and mark) with the people you invite. Nobody else can create an account on your server.

1. **Create a Supabase project** and, in the SQL editor, run the files in [`supabase/`](supabase/) in order: `schema.sql`, `02_albums.sql`, `03_seguridad.sql`, `04_wishes.sql`, `05_privado.sql`, `06_wishlists.sql` and `07_version_minima.sql`.
2. **Invite your people** (yourself included) in the SQL editor:
   ```sql
   insert into public.members (email) values ('you@email.com'), ('your-friend@email.com') on conflict do nothing;
   ```
   Only those emails can create an account and see or change data. To remove someone, delete them from `members`.
3. **Close sign-ups**: Authentication → Sign In / Providers → turn off *Allow new users to sign up* (the members list already prevents it; this is a second lock). For each guest's first sign-in, create their account in Authentication → Users → *Add user*, or turn sign-ups back on for a moment while they join.
4. **App URL**: Authentication → URL Configuration → set the address where you will use the app as the *Site URL* (and in *Redirect URLs*).
5. **Connect the app** with the project URL and the **publishable key** (`sb_publishable_…`, in Project Settings → API Keys). Never the secret one. There are two ways:
   - **Without publishing anything**: open the public site (or your copy), go to Settings and connect your server. It is saved only in that browser. From there you can use "Copy link for another device" to connect another phone in one tap; send it to your guests.
   - **Your own copy on GitHub Pages**: fork the repository, choose *GitHub Actions* as the source in Settings → Pages and, in Settings → Secrets and variables → Actions → **Variables**, create `SUPABASE_URL` and `SUPABASE_KEY`. The [`pages.yml`](.github/workflows/pages.yml) workflow writes them to `config.js` when publishing. Without those variables, your copy runs in local mode.

### How it is protected
- RLS rules mean that each person sees only their own data and what has been shared with them, and can mark cards in someone else's collection only if they were given permission.
- `05_privado.sql` also requires being on the `members` list for everything, and a trigger blocks accounts with emails that are not on it.
- The publishable key can safely live in the browser: without an invited account it is useless. The secret key must never leave the Supabase dashboard.

For development notes, see the [Spanish README](README.md#para-desarrollar).

## Author and rights

© 2026 [Carlos VJ](https://carlosvj.com). All rights reserved.

You may read the code, but not reuse it: this is not open source. You can set up a copy for your personal use as explained above, but you may not publish it as your own, sell it or use it in another product without permission. The full notice is in [LICENSE](LICENSE).

Pokémon names, cards and artwork belong to The Pokémon Company / Nintendo / Creatures / GAME FREAK and are not covered by this notice. HoloAlbum is a personal, non-profit project with no connection to those companies.
