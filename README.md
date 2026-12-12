# My Space

A calm daily feed — good news, science, culture and calm videos, then it **ends** — and, for Barcelona, a calm
**City** tab with the week: films, stand-up, impro and theatre in small rooms, live music, exhibitions and fairs,
a book, and where to eat and have a drink. No politics, no gossip, no sensationalism. Spanish, English and Catalan.
Lives at https://myspace.victoriza.com (called Space Feed until v0.35).

Installable web app (PWA): React + Vite + TypeScript, deployed on Vercel.

## How it works

- **Everything runs on the phone**: your sources, the calm and politics filters, picking the daily feed,
  what you've seen, your settings (stored in the browser, never on a server).
- **One tiny server function**, `api/relay.ts`, fetches RSS/Atom feeds for the app (browsers block most
  sites from being read directly). No keys, no database. It always answers as plain text and refuses
  private/internal addresses.
- **No API keys, no logins.** YouTube videos come from each channel's public RSS feed.

### How today's feed is built (`src/lib/feed.ts`)

1. **Collect** the latest items of every source you follow (cached 30 min).
2. **Keep only new** items (recent and not seen before).
3. **Filter**: content types you turned off, politics, drama/clickbait (calm filter), blocked words and channels, Shorts.
4. **Pick** your daily amount (10/20/30), newest first, max 3 per source.
5. **Order**: newest first, never two videos in a row. When everything is seen → "Done for today".

The feed day starts at 07:00 (`openHour` in settings).

## Sources

All suggested sources live in one file: **[`src/lib/sources.ts`](src/lib/sources.ts)** (about 70: news, newsletters, pictures and YouTube channels).
Each entry has its name, language, type, interest (`topic`), angle (good news / progress / solution), feed URL,
home page (`site`, used to find the feed again if the URL breaks), YouTube channel, whether it starts on, and how often it posts.
The one-line description shown when choosing sources is in **[`src/lib/sourceInfo.ts`](src/lib/sourceInfo.ts)** (ES / EN / CA).

Local sources carry a `city` (only Barcelona for now) and switch on with You → Your city. **New people start in
Barcelona** (since v0.37): the first-run step shows the city chips first, so someone elsewhere picks theirs — or none —
in one tap.

### City (Barcelona)

The City tab's week comes from public pages and open data only, each read on the phone through the relay:
Phenomena and SensaCine (films), betevé, Las Gafas de Mike and the city's open agenda (live music),
the open agenda ([Open Data BCN](https://opendata-ajuntament.barcelona.cat/), CC BY 4.0 — [`src/lib/plans.ts`](src/lib/plans.ts))
for exhibitions, fairs and **Stage** (stand-up, impro and theatre in ~20 hand-picked rooms, matched by address, with
the agenda's own timetable: days, hours, prices — [`src/lib/stage.ts`](src/lib/stage.ts)), bookshops for the book of the
week, Barcelona Secreta's free plans, and hand-picked guide lists for food and classic bars. Every hand-picked list
says where each fact comes from and is re-checked by hand every 120 days (`src/lib/curated.ts`). Each section is one
entry in [`src/screens/city/sections.tsx`](src/screens/city/sections.tsx) and draws its own strip at the top
(`src/components/SectionArt.tsx`: seats, a curtain, string lights, an awning).

Interests (14, in two groups) are in [`src/lib/types.ts`](src/lib/types.ts) (`INTEREST_GROUPS`).
The bar for a new source: calm, evidence-based, a few posts a day at most, and it doesn't end up mostly in "Hidden today".

## Tests

- `npm test` — unit tests (Vitest): feed picking, filters, parsing, sky contrast every 15 minutes, speech helpers.
- `npm run test:e2e` — browser tests (Playwright, phone size, mocked feeds and city sources): the home screen in **light and dark mode** at 7:30, 11:00, 15:00, 19:40 and 22:30, every City section, the first run. Text on the sky is checked by real pixel contrast (WCAG AA), cards and every other screen with axe. First time: `npx playwright install chromium`.

## Project layout

```
api/relay.ts            Vercel function: RSS relay
src/lib/sources.ts      Suggested sources (edit this list)
src/lib/sourceInfo.ts   One-line description per source (ES/EN/CA)
src/lib/filters.ts      Calm + politics filters, ES/EN/CA word lists
src/lib/feed.ts         The 5-step feed pipeline
src/lib/parse.ts        RSS/Atom/YouTube parsing, feed discovery
src/lib/fetchers.ts     Fetching sources (relay, Wikipedia, Hacker News), "Add your own"
src/i18n/{es,en,ca}.ts  All app text
src/lib/cityweek.ts     The City week: films, music, agenda, stage, readings (each source fails on its own)
src/lib/stage.ts        Stage rooms + the agenda's timetable reader
src/screens/            One file per screen; src/screens/city/ = the City tab's sections
```

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173 — the relay also runs in dev mode
npm test           # filters, feed pipeline and parsing tests
npm run build      # production build in dist/
```

## Deploy on Vercel

1. Push this folder to your GitHub repo.
2. In Vercel: **Add New → Project → Import** the repo. It detects Vite automatically; no settings needed.
3. **Settings → Domains → Add** your subdomain (e.g. `feed.yourdomain.com`) and create the CNAME record
   Vercel shows at your DNS provider. HTTPS is automatic.
4. On Android: open the site in Chrome → menu ⋮ → **Install app**.

## Before launch

- Check these feeds on the first deploy (marked ⚠️ in the sources doc): Fix The News, En Positivo,
  Hay luz al final del túnel, and the YouTube handles (`@kurzgesagt_es`, `@3blue1brown`, `@curiosamente`, `@QuantumFracture`).
  The Sources screen shows "Not responding" for any feed that fails.
- Add Catalan sources to `src/lib/sources.ts`.

## Later

Daily email digest (Vercel cron), AI one-line summaries, push reminders after Instagram/TikTok,
YouTube topic search (server key), Google sign-in. See the plan in the project.
