# Adding a city to Ciudad

Victor adds a city when the family travels. Edinburgh (v0.67–v0.68, `src/lib/edinburgh.ts`) is the worked example: copy its shape.

## The format: the same six sections as Barcelona

**Every city kit fills the same sections as Barcelona** (Victor, 27 Dec 2026: "a city kit is supposed to respect the same format"):

| Section | What it holds | Where it comes from in a trip city |
|---|---|---|
| **Cine** | films with their sessions, a day picker | the cinemas' listings for the trip's days (`films`, `cinemas`) |
| **Escena** | comedy, impro and theatre, with sessions | the rooms' own pages (`shows`, rooms in `STAGE_VENUES`) |
| **Música** | concerts and regular nights | the programme, the venues' pages (`gigs`) |
| **Comer y beber** | restaurants and bars, walks from a start | a trusted guide (`FOOD`, `BARS`, `foodFrom`) |
| **Libros** | a book of the week | books to read there, hand-picked with our own synopsis (`bookPicks`) |
| **Expos y ferias** | exhibitions, fairs and markets | museums', galleries' and the city's pages (`agenda`) |

«Tot» shows all of it by day, as in Barcelona. There is **no per-city list of sections**: the tabs are the same everywhere. For a trip it's fine to **fix the content by hand** for the trip's dates, from official pages. Barcelona reads its sources every day; a trip city is typed in once. A section only stays empty when nothing in it can be checked; say so to Victor and link out instead.

### Optional: «Tu viaje» (a one-time trip plan)

On top of the six sections, a kit may carry one `trip` (`src/lib/trip.ts`, v0.69, Edinburgh's is `EDINBURGH_TRIP`): a plan day by day, the big night's options, places to keep and a few tips, in ES/CA/EN and in our own words. It shows as an extra word under the balcony («Tu viaje») only while `today <= trip.until`, then disappears by itself. Typical source: a plan Victor got elsewhere (a chat, a friend). Check every dated fact against the official page and leave out what nothing confirms; no prices, ratings or reviews. Stops with `saves` can go to Tu plan; links go to the official page, else a map search.

## What stays the same wherever you are

- **Hoy** (the daily news) follows `settings.homeCity` and never changes on a trip.
- **Ciudad, the sky, the weather, sunrise and sunset** follow `settings.city` (where you are).
- Tú → Ciudad → «Ahora estoy en» lists home plus every city in `KITS`. It calls `travelPatch(settings, city)`, or `null` to go back home.
- Each city keeps its own week (`sf.cityweek.v4`), its own saved plan (`sf.cityplan.v2`) and its own walking start (`settings.foodFrom[city]`). Trips never mix with Barcelona.

A city in `CITIES` (sun.ts) without a kit still gets the sky and the weather, but no Ciudad tab.

## Rules before you write anything

These come from `CLAUDE.md` and still apply on a trip:

1. **Propose first.** Ask Victor for the dates, what kind of plans the trip needs, and the landmark to draw. Wait for his yes. Build on a branch with a pull request, so he can test the Vercel preview before leaving.
2. **Never invent anything.** Every event, address and regular night comes from a public page you have checked. Each place has `refs`. Opening hours are never claimed. A regular night is said as one («habitual: confírmalo»). If the programme doesn't give a fact (a route, a price), leave it out or say it in general words.
3. **Same format, typed in by hand.** A trip city usually has no readers: fill each of the six sections from official pages for the trip's dates (see the table above). Only build a reader when a public, stable source exists and the city will be used for longer. If a venue gives no session times anywhere public, leave the show out and link to it (Edinburgh's King's Theatre panto). If only some sessions are known, list those and set `more: true` on the show, so its page says there are more on the room's site.
4. **The workspace can't reach most sites.** To check pages or get coordinates, use the `diag-feeds` branch on GitHub Actions (see "Checking sources" below), or ask Victor to run something on his PC.

## Step by step

### 1. The city itself — `src/lib/sun.ts`

Add it to `CITIES` if it isn't there yet:

```ts
{ id: 'edinburgh', name: 'Edinburgh', lat: 55.9533, lon: -3.1883, tz: 'Europe/London' },
```

- `id`: lower case, no accents, with dashes. It's the key everywhere else.
- `tz`: needed whenever the city isn't on Madrid time. The calendar file (`planIcs` in cityplan.ts) uses it, otherwise saved plans land an hour off in the calendar.

### 2. The city's own file — `src/lib/<city>.ts`

Copy `src/lib/edinburgh.ts`. It holds one block per section, plus the walking start and the links out:

- **The walking start**, e.g. `EDINBURGH_FROM = [{ id: 'castle', name: 'Edinburgh Castle', lat, lon }]`: a public place that Victor chooses. Comer's walking times and the «Després» bar are measured from it.
- **Dated events** (`AgendaItem`, kind `'plan'` / `'expo'` / `'feria'`), each with:
  - `day` (`YYYY-MM-DD`) and `time` (`HH:MM`, local time);
  - `url` (the official page);
  - `place` (with «con entrada» / «amb entrada» / «ticketed» when it needs a ticket);
  - `notable: true` for the trip's big moments;
  - `lang` (the title's language; the default is Catalan).

  Keep only those inside the 8-day window (`inWindow`), so past events disappear by themselves.
- **Cine** (`Film[]`, `cinema` = an id in the kit's `cinemas`): title, minutes, `sessions` as `{ day, time }`. A classic can carry its year as `label`. The List's listings site (film.datathistle.com) has per-day times for UK cinemas.
- **Escena** (`Show[]`): `kind` (`comedia` / `impro` / `teatro`), `venueId` (a room you add to `STAGE_VENUES` in stage.ts with `city: '<id>'`, empty `road`/`number`, `small`, `site`, `refs`), `sessions`, `until`, `url`, `from` (lowest price) and `minutes` when the page gives them, `more: true` when only some sessions are known.
- **Libros** (`<CITY>_BOOKS: Book[]`, `shop: 'picked'`): two or three books to read there, `category` = «Para leer en …» in three languages, `blurb` = our own short synopsis in three languages, `url` = a public page about the book (Wikipedia). The book of the week turns through them; Barcelona's library link only shows in Barcelona.
- **Concerts and regular nights**: use `Gig` (`gigs`), not agenda rows. A `Gig` gets music's drawing and the music sorting. Leave out `venueId` (that is only for Barcelona's `VENUES`). Put «habitual: confírmalo» in `note`. Give one per day for a nightly session.
- **Expos y ferias**: agenda rows of kind `'expo'` / `'feria'` with `day` (first day, even if before the trip) and `until`; the window keeps anything still running. Give each its coordinates (`at`, OpenStreetMap) for «Después».
- **Links out** (`<CITY>_LINKS(lang)`): the official programme, what couldn't be listed (another cinema, a show with no times), the city's listings. Their `id` is one of `'concerts' | 'weekend' | 'fairs' | 'more'`.

`read<City>Week(lang, get, now)` returns a `CityWeek` with `city`, `from`, `at`, `films`, `shows`, `gigs`, `agenda` (each cut to today + 7 days) and `failed: []`.

Write the file's header comment like Edinburgh's: what is read, from where, and the date it was checked.

### 3. The kit — `src/lib/citykit.ts`

Add an entry to `KITS`:

```ts
edinburgh: {
  id: 'edinburgh',
  cinemas: EDINBURGH_CINEMAS,       // Cine follows these
  readWeek: readEdinburghWeek,
  foodFrom: EDINBURGH_FROM,
  defaultFoodFrom: 'castle',
  skyline: 'edinburgh',             // the drawing behind the balcony; leave out = open sea
  bookPicks: EDINBURGH_BOOKS,       // Libros' book of the week
  links: EDINBURGH_LINKS,
  credit: 'Edinburgh’s Hogmanay, The List, …',   // the week's foot
  credits: { cine: 'The List', escena: 'The Stand, The Lyceum', musica: '…', expos: '…' }, // each section's foot
},
```

- There is no `sections` field: every kit has the six sections.
- `bookPicks`: required for any city but Barcelona (whose book of the week comes from its bookshops).
- `credit` and `credits`: the source names at the foot of the week and of each section (names only, no links). Without them the Barcelona lines would show.
- Coordinates for the cinemas and rooms go in `SPOTS` (spots.ts: `cine:<id>`, `escena:<id>`), from OpenStreetMap, so «Antes o después» finds a bar nearby.

The Ciudad tab appears as soon as the kit exists (`hasCityTab`). Away from home, Ciudad's title becomes the city's name.

### 4. Restaurants, pubs, outdoor spots — shared lists with `city`

They go in the same lists as Barcelona's. Every entry carries `city: '<id>'` and is filtered by it. Prefix ids with a short city tag (`edi-…`).

- **`src/lib/food.ts` → `FOOD`**:
  - Fields: `{ id, city, name, address, barrio, lat, lon, cuisine, refs, exceptional? }`.
  - A new guide: add it to `Guide` and `GUIDE_NAMES`.
  - A new cuisine: add it to `Cuisine`, then `cityTab.food.cuisine.<name>` in all three i18n files.
  - The `refs` tag: `'best'` with `rank` for a «best of» list. `exceptional: true` marks the guide's top few, shown every other week as «Si vale el paseo».
- **`src/lib/bars.ts` → `BARS`**: `{ id, city, name, kind, address, barrio, lat, lon, refs }`. A new kind (like `'pub'`) goes in `BarKind`, `cityTab.bars.kind.<name>` in the i18n files, and `BAR_KIND` in `seo/places.ts`.
- **`src/lib/outdoors.ts`**: `SUNSET_SPOTS` (shown on clear days until 30 min before sunset) and `WALKS` (shown on a good weekend day). Each has `text` in es/en/ca (our own words), `map`, `refs`.
- **Coordinates**: take them from OpenStreetMap (Nominatim) by address, not by guessing. If the address it returns doesn't match the guide's, leave the place out (Edinburgh lost Moss and Hendersons this way).
- About 10 restaurants and 8–10 pubs is plenty for a trip. Spread them around the walking start, so the nearest few are within 15 min.

`seo/places.ts` and `seo/sections.ts` build public web pages **only for Barcelona** (`city === 'barcelona'`). Trip places don't get pages. Keep it that way.

### 5. The skyline — `src/components/Sky.tsx`

- Add the name to `CityKit['skyline']` in citykit.ts (`'barcelona' | 'edinburgh' | …`).
- Draw `<City>Skyline` next to `ColourSkyline` and `EdinburghSkyline`, then render it in `SkyStrip` with the same `kitFor(settings.city)?.skyline === '<id>'` line.

How to draw it:

- **One landmark is the star**, centred and large enough to read (Edinburgh's castle is scaled ×1.25 at x ≈ 100–240). Keep the left edge quiet: the flower pot covers about x 0–110.
- **Victor wants landmarks at Casa Batlló's level of detail.** Each one is its own small function taking the `Landmark` props `{ c, lit }`:
  - `c(dayColour)` carries a day colour into dusk and night, so always paint through it;
  - `lit` turns on its lamps after dark.
  - If the real landmark is floodlit at night, give it fixed warm colours when `lit` (see `EdinburghCastle`).
- **Around it:** soft hills (mixed toward `look.sky[2]` at night), a few plain buildings in the city's own stone, windows from a `<CITY>_LIT` list that light up one by one (class `sky-window`), and sky between the shapes.
- The viewBox is `0 0 390 70`. The ground is `y = 70`. Stay below the title (about y < 5 at the top is fine).

**Check it by eye before showing Victor.** Write a throwaway Playwright spec (don't commit it) that:

1. seeds `{ city: '<id>', homeCity: 'barcelona', lang: 'ca' }` with `seedReturningUser`;
2. fixes the clock with `page.clock.setFixedTime` and calls `mockWeather(page, 'sunny', now)`;
3. opens `/ciudad/` at 390×844;
4. screenshots it at midday, dusk and night.

Note that the tests run on Madrid time (`playwright.config.ts`), so local times like the sunset look one hour off for a London city. On the phone they're right.

### 6. Optional — festes and the season line

- `src/lib/festes.ts` → `FESTES[city]`: lights or fireworks in the sky on fixed dates. Only if they're real and certain.
- `src/lib/almanac.ts` → `SEASONS[city]`: what's in season, from a public source.

Most trip cities need neither.

### 7. Strings

Every new word goes in `src/i18n/es.ts`, `ca.ts` and `en.ts`: cuisines, bar kinds, anything shown. Event titles stay in their own language, with `lang` set on the agenda row.

### 8. Tests

- **`src/lib/<city>.test.ts`** (copy `edinburgh.test.ts`). It checks that:
  - the kit exists, with its skyline, start, cinemas and book picks;
  - every section has something on the trip's days (films, shows, gigs, expos, a book);
  - every place is inside the city's box and has `refs`;
  - the nearest pubs and the week's restaurants come only from that city;
  - the events fall on their days, and are gone once the dates pass.
- **Hand-picked lists** are already checked by `curated.test.ts` (`CURATED_LISTS`). The 120-day check covers the new places too.
- Tests about Barcelona's data filter by `city === 'barcelona'` (`bars.test.ts`, `food.test.ts`). Do the same in any new Barcelona-only test.
- Run `npm test` and `npm run build`. Then run the Ciudad browser specs: `ciudad`, `city`, `v025`, `v036`, `v044`, `v049`, `v054`, `live-music`, `v017`, `v043`.

### 9. Release

- **Version:** bump `package.json` and add a `quiet: true` changelog entry («<City> en Ciudad: …», es/en/ca).
- **Changelog test:** update `src/lib/feed.test.ts` (`notesSince` lists and the `Balcó x.y.z ·` string).
- **Notes:** add a short bullet to the code map in `CLAUDE.md`, and an entry in the project doc `claude/space-feed-plan.md`.
- **Pull request:** open it with the preview link and a day/night screenshot of the skyline.

## Checking sources (the workspace has no open internet)

Use the GitHub diagnosis branch:

1. `git fetch origin diag-feeds`
2. `git checkout -b diag-tmp FETCH_HEAD`
3. `git checkout main -- .`
4. Write `diag/<x>.test.ts`. Use plain `fetch` with an honest User-Agent; Nominatim needs one and at most one request per second.
5. Point `.github/workflows/diag.yml` at your test.
6. `git commit` and `git push -f origin diag-tmp:diag-feeds`.
7. Read the job's log (look for your `DIAG` lines).
8. Delete `diag-tmp`.

If a site answers servers with an anti-bot wall or Cloudflare errors (Filmhouse did), make it a link out instead.

## After the trip

Nothing to undo: «Tu viaje» hides itself the day after `trip.until` (delete the `trip` when you next touch the kit). Victor sets «Ahora estoy en» back to home, and the city stays in the list for next time. Past dated events leave by themselves. Before a return visit, check its restaurants and pubs again (places close) and replace the dated events.

To remove a city completely, delete:

- its file;
- its `KITS` entry;
- its `city: '<id>'` rows in food/bars/outdoors;
- its skyline function;
- its test.

Nothing else depends on it.
