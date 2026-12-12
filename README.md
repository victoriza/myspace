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
- **One small server piece**, [`api/relay.ts`](api/relay.ts), reads public feeds and pages for the app (browsers
  block most sites from being read directly). It only accepts requests from the app's own site, is rate-limited,
  is capped at 3 MB and refuses private addresses.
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
3. **Filter out** content types you turned off, politics, drama and clickbait (the calm filter in
   [`src/lib/filters.ts`](src/lib/filters.ts)), invitations to events already past, items too short to read,
   blocked words and YouTube Shorts. What's left out is listed in "Ocultado hoy".
4. **Pick** what fits your daily time (10, 20 or 30 minutes): at most 3 per source, no topic over its share,
   a few pictures and 1–2 videos, and up to 3 local items with a city.
5. **Order** so that two videos or two pictures never come in a row.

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
