# Balcó

A calm space on your phone, in three tabs:

- **Feed**: good news, science, culture, pictures and calm videos from sources you choose. It **ends** ("Hecho por hoy").
- **Ciudad** (Barcelona): the week, calmly. Films, stand-up, impro and theatre in small rooms, live music,
  exhibitions and fairs, a book, and where to eat and have a drink, with a saved weekend plan you can share.
- **Tú**: your feed, your city, your sky, sharing with family, and your data.

No politics, no gossip, no sensationalism, no streaks or red badges. Spanish (default), English and Catalan.
Live at **https://balco.app** — *tu balcón al mundo y a tu ciudad*. It was called Space Feed until v0.35 and My Space until v0.38.

It's an installable web app (PWA) built with React 19, Vite and TypeScript, deployed on Vercel. What changed in each
version is in [`src/lib/changelog.ts`](src/lib/changelog.ts) (shown in the app as Novedades).

## Principles

- **Everything runs on the phone.** Sources, filters, the daily pick, what you've seen, your settings and your saved
  plan stay in the browser. There's no account, no login, no API keys and no database.
- **Two small server pieces.** [`api/relay.ts`](api/relay.ts) reads public feeds and pages for the app (browsers
  block most sites from being read directly). It only accepts requests from the app's own site, is rate-limited,
  is capped at 3 MB and refuses private addresses. [`api/library.ts`](api/library.ts) serves the family library
  (see [The library](#the-library-family-only)).
- **Privacy.** Vercel Web Analytics counts visits anonymously, without cookies. [`src/lib/analytics.ts`](src/lib/analytics.ts)
  drops everything after the page's path, so it never sees an article or screen.
- **Calm by design.** Warm colours, a living sky that follows the real time and weather, slow animations that play
  once, and "reduce motion" respected everywhere. There's no text that only tells you what to do.
- **Never invent a fact.** Every event, address, price or weekly night comes from a public source. The
  hand-picked lists say where each fact comes from and are checked again by hand at least every 120 days.
- **Accessible.** Landmarks on every screen, 44 px touch targets, WCAG AA contrast (the text over the sky is
  tested every 15 minutes of the day), and layouts that hold at 200% text.

## Feed

### How today's feed is built ([`src/lib/feed.ts`](src/lib/feed.ts))

1. **Collect** the latest items of every source you follow (cached; a source that fails keeps its last good items).
2. **Keep** what's recent and not seen before.
3. **Read the page** of anything that's only a title or a teaser (Hacker News, many newsletters): the phone opens
   the article through the relay and keeps its main text ([`src/lib/teasers.ts`](src/lib/teasers.ts)).
4. **Filter out** content types you turned off, politics, drama and clickbait (the calm filter in
   [`src/lib/filters.ts`](src/lib/filters.ts)), invitations to events already past, items too short to read (under 50 words),
   blocked words and YouTube Shorts. What's left out is listed in "Ocultado hoy".
5. **Pick** what fits your daily time (10, 20 or 30 minutes): at most 3 per source, no topic over its share,
   a few pictures and 1–2 videos, and up to 3 local items with a city.
6. **Order** so that two videos or two pictures never come in a row.

The feed day starts at 07:00. Pulling the Feed down tops it up to your time without reshuffling what's there.
You can also listen to the day's headlines, or to a whole article, with the phone's own voice.

### Sources

All the suggested sources (about 70: news, newsletters, pictures, YouTube channels, Wikipedia's picture of the day)
are in [`src/lib/sources.ts`](src/lib/sources.ts). Each source has a language, a type, an interest (14 interests in
two groups), an angle (good news, progress or solutions), its feed, its home page (used to find the feed again if
the address breaks) and how often it posts. Each source's one-line description is in
[`src/lib/sourceInfo.ts`](src/lib/sourceInfo.ts), in Spanish, English and Catalan.

To suggest a new source, it has to be calm and evidence-based, post a few times a day at most, and not end up mostly
in "Ocultado hoy".

A source that stops working stays in the code with `blocked: '<why> (checked <date>)'`: it's hidden, never fetched
and never switched on. Deleting that line brings it back.

### The library (family only)

For science, nature, places or history, a month-old article is as good as today's. The library is a set of up to
200 such articles, prepared at home, that fills the time the day's new stories leave and can be read offline. It
also brings in sources that block servers but open fine from a home connection.

```
Victor's PC ── npm run library ──▶ index + parts ──push──▶ private repo victoriza/myspace-library
                                                              │ (read-only token on Vercel)
phones with the family key ◀── /api/library on balco.app ◀────┘
```

- **Making it** ([`library/build.ts`](library/build.ts), rules in [`src/lib/library.ts`](src/lib/library.ts)):
  reads the sources with lasting topics (blocked ones included), keeps only full articles that pass the calm and
  politics filters, merges them with the last library (each topic stays from 2 months to a year; at most 100 per source, no
  overall limit) and writes `index.json` plus the text in parts of about 400 KB, grouped by month (`parts/`, each
  named by its content, so a run only changes the newest and oldest months; format in [`src/lib/libraryFormat.ts`](src/lib/libraryFormat.ts)). It's run by hand from time to time, on Windows, in a separate clone:
  ```bash
  git checkout main
  git pull
  npm install
  npm run library -- --out ..\myspace-library --push
  ```
  It prints ✓ / · / ✗ for each source. Refreshing it is part of the source check (every 120 days at most).
- **More in it** (v0.61, [`library/more.ts`](library/more.ts)): when a feed only sends a teaser, the script opens the
  article's own page and keeps its main text (Mozilla's Readability); a few of Wikipedia's best articles on calm
  subjects (nature, science, art, places, food) in Catalan, Spanish and English, cut before the references and
  credited (CC BY-SA); and 25 hand-picked public-domain stories from Wikisource, one a day in Avui's «Un conte per
  avui».
- **Serving it** ([`api/library.ts`](api/library.ts)): reads `index.json` and, when asked, one part from the private repo with
  `LIBRARY_TOKEN`, and answers only requests from the app that carry the family key (`FAMILY_KEY`); anyone else
  gets "not found". Never cached at the edge.
- **On the phone** ([`src/lib/libraryStore.ts`](src/lib/libraryStore.ts)): the index is read at most every 12 hours,
  only the parts not on the phone yet are downloaded, and they're kept in IndexedDB (no 5 MB limit) for offline days. However big it grows, about 200 of its articles are looked at each day, in turns. Its articles keep their own source's name, come after everything new, show their month when
  older than a week, and respect the sources you switched off. If it can't be read, Fonts says "No respon" for
  Biblioteca and the day is built as usual.
- **Joining** ([`src/lib/familyKey.ts`](src/lib/familyKey.ts)): a phone gets the key once, from
  `https://www.balco.app/unirse/casa/<key>` (letters, digits, `-` and `_`, 16 or more), or from the
  "Pasa el teu Balcó a algú de casa" link sent from a phone that has it. Without the key, Biblioteca doesn't appear
  at all. Changing `FAMILY_KEY` on Vercel shuts out every old link.

## Ciudad (Barcelona)

New people start with Barcelona as their city. The first step of setup shows the city choice first, so anyone
elsewhere can pick their own city, or none, in one tap. With Barcelona, local news sources switch on and the Ciudad
tab appears. Any city gets its real sunrise, sunset and weather in the sky.

The week (today plus 7 days) is read from public pages and open data, each source failing on its own
([`src/lib/cityweek.ts`](src/lib/cityweek.ts)):

| Section | Where it comes from |
|---|---|
| **Cine** | Phenomena's daily programme, SensaCine (Glòries) |
| **Escena** | The city's open agenda: shows at 19 hand-picked rooms, matched by address, with the agenda's own days, hours and prices ([`src/lib/stage.ts`](src/lib/stage.ts)) |
| **Música** | betevé's weekly concerts, Las Gafas de Mike's public calendar and the open agenda, at 13 hand-picked small rooms ([`src/lib/venues.ts`](src/lib/venues.ts)) |
| **Comer y beber** | Restaurants and classic bars hand-picked from guides (Time Out, The Infatuation, Michelin, Repsol…), with walks from a starting point you choose ([`src/lib/food.ts`](src/lib/food.ts), [`src/lib/bars.ts`](src/lib/bars.ts)). Opening hours are never claimed |
| **Libros** | One book a week from a different bookshop (Gigamesh, La Central, Premi Llibreter), plus readings from their agendas ([`src/lib/books.ts`](src/lib/books.ts)) |
| **Expos y ferias** | The city's open agenda ([Open Data BCN](https://opendata-ajuntament.barcelona.cat/), CC BY 4.0; [`src/lib/plans.ts`](src/lib/plans.ts)) |
| Free plans | Barcelona Secreta's feed, only free, dated plans ([`src/lib/secreta.ts`](src/lib/secreta.ts)) |

Only a few plans show per day: 3 today, 2 tomorrow, and one line for each later day that opens in place. Saved plans
make a weekend plan you can share as a link or add to your calendar. Each section is one entry in
[`src/screens/city/sections.tsx`](src/screens/city/sections.tsx) and draws its own strip
([`src/components/SectionArt.tsx`](src/components/SectionArt.tsx)): a curtain, seats, string lights, an awning.

Hand-picked lists share one rule ([`src/lib/curated.ts`](src/lib/curated.ts)): every entry has the sources of its
facts, and a unit test fails when the last check by hand is more than 120 days old. The checklist is a project doc,
`sources-check.md`.

## Project layout

```
api/relay.ts              The relay (Vercel function)
api/library.ts            The family library (Vercel function; api/ files don't import each other)
library/build.ts          Makes the library on the PC (npm run library)
src/App.tsx               Routes; the three tabs stay alive as panes; items open as a layer over the page
src/router.ts, lib/paths.ts  Plain addresses for every screen (/escena/, /cine/<film>, /leer/<id>, /tu…)
src/state.tsx             App state, refresh, offline
src/lib/                  Logic, no UI: feed.ts, filters.ts, sources.ts, parse.ts, fetchers.ts,
                          cityweek.ts, stage.ts, venues.ts, food.ts, bars.ts, books.ts, plans.ts,
                          sky.ts, sun.ts, weather.ts, skyevents.ts, speech.ts, familyshare.ts…
src/screens/              One file per screen; src/screens/city/ = Ciudad's sections
src/components/           Sky, SectionArt, Cosy (greeting, preparing), Listen, ui (header, tab bar)…
src/styles/00-…15-*.css   Styles in cascade order (imported by main.tsx)
src/i18n/{es,en,ca}.ts    Every string in the app
seo/landing.ts            Public pages built for search and link previews: /, /ciudad/, /escena/, /musica/,
                          /cine/, /comer-y-beber/, /libros/, /expos/ (and under /en/, /ca/), plus sitemap.xml
e2e/                      Browser tests (Playwright) and their fixtures
```

[`CLAUDE.md`](CLAUDE.md) has the detailed code map and the working agreement.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173 (the relay runs in dev mode too)
npm test           # unit tests (Vitest)
npm run build      # type check + production build in dist/
npm run test:e2e   # browser tests (Playwright); first time: npx playwright install chromium
```

## Tests

- **Unit tests** (`npm test`, Vitest): feed picking and filters, feed parsing, the city readers (each checked against
  real pages or data), the 120-day check, and text contrast on the sky every 15 minutes in clear, cloudy, rainy,
  foggy and dark skies.
- **Browser tests** (`npm run test:e2e`, Playwright, phone size, every feed and city source mocked): every screen in
  light and dark, the home sky's text by real pixel contrast, every other screen with axe, no page wider than the
  phone, and each version's features.
- Every push to `main` runs all of it on GitHub Actions ([`.github/workflows/tests.yml`](.github/workflows/tests.yml)).

## Deploy

Vercel builds every push to `main` (Vite is detected automatically). The app lives at its own domain, `balco.app`
(`.app` only works over HTTPS, which Vercel provides). To install it on Android, open the site in Chrome and choose
**menu ⋮ → Install app**; on an iPhone, open it in Safari and choose **Share → Add to Home Screen**. When a new
version is out, the app updates quietly in the background or offers "Nueva versión disponible".

The library needs two environment variables on Vercel (Production and Preview); after changing them, redeploy:

| Variable | What it is |
|---|---|
| `LIBRARY_TOKEN` | A fine-grained GitHub token with read-only Contents access to `victoriza/myspace-library` only |
| `FAMILY_KEY` | The family key in the `/unirse/casa/<key>` link: letters, digits, `-` and `_`, 16 or more |
