import type { Lang, Settings, Source, Topic } from './types'

/**
 * Suggested sources shown on first open and in "Browse suggested".
 * Editorial line: positive and constructive news, science, culture — no politics, no gossip,
 * no sensationalism. Keep this list in sync with `suggested-sources.md` in the project.
 */
/**
 * Every source we know, including those switched off with `blocked` (a note on why): those are never listed, fetched or
 * switched on. Remove `blocked` to bring one back (v0.58.2, Victor: keep them in the code, easier to revert).
 */
export const ALL_SOURCES: Source[] = [
  // v0.60: the library, prepared at home (see proposal-library.md). Its articles keep their own sources.
  { id: 'library', name: 'Biblioteca', lang: 'es', type: 'news', kind: 'library', defaultOn: true, often: 'daily' },
  // v0.61: only in the library (made on the PC): Wikipedia's best articles and public-domain stories, one source per language.
  { id: 'wiki-best-ca', name: 'Viquipèdia', lang: 'ca', type: 'news', kind: 'wikibest', site: 'https://ca.wikipedia.org/', libraryOnly: true, often: 'daily' },
  { id: 'wiki-best-es', name: 'Wikipedia', lang: 'es', type: 'news', kind: 'wikibest', site: 'https://es.wikipedia.org/', libraryOnly: true, often: 'daily' },
  { id: 'wiki-best-en', name: 'Wikipedia', lang: 'en', type: 'news', kind: 'wikibest', site: 'https://en.wikipedia.org/', libraryOnly: true, often: 'daily' },
  { id: 'story-ca', name: 'Viquitexts', lang: 'ca', type: 'news', kind: 'story', site: 'https://ca.wikisource.org/', libraryOnly: true, often: 'daily' },
  { id: 'story-es', name: 'Wikisource', lang: 'es', type: 'news', kind: 'story', site: 'https://es.wikisource.org/', libraryOnly: true, often: 'daily' },
  { id: 'story-en', name: 'Wikisource', lang: 'en', type: 'news', kind: 'story', site: 'https://en.wikisource.org/', libraryOnly: true, often: 'daily' },
  // Progress, solutions & good news
  { id: 'positive-news', name: 'Positive News', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.positive.news/feed/', topic: 'society', angle: 'good', defaultOn: true, blocked: 'anti-bot wall for servers (checked 22 Dec 2026)', often: 'daily' },
  { id: 'reasons-cheerful', name: 'Reasons to be Cheerful', lang: 'en', type: 'news', kind: 'rss', url: 'https://reasonstobecheerful.world/feed', topic: 'solutions', angle: 'solutions', defaultOn: true, often: 'few' },
  { id: 'good-news-network', name: 'Good News Network', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.goodnewsnetwork.org/feed/', site: 'https://www.goodnewsnetwork.org/', topic: 'society', angle: 'good', often: 'daily' },
  { id: 'good-good-good', name: 'Good Good Good', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.goodgoodgood.co/articles/rss.xml', site: 'https://www.goodgoodgood.co/articles', topic: 'society', angle: 'good', often: 'daily' },
  { id: 'optimist-daily', name: 'The Optimist Daily', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.optimistdaily.com/feed/', topic: 'society', angle: 'good', defaultOn: true, often: 'daily' },
  { id: 'fix-the-news', name: 'Fix The News', lang: 'en', type: 'newsletter', kind: 'rss', url: 'https://substack.fixthenews.com/feed', topic: 'progress', angle: 'progress', defaultOn: true, often: 'weekly' },
  { id: 'noticias-positivas', name: 'Noticias Positivas', lang: 'es', type: 'newsletter', kind: 'rss', url: 'https://noticiaspositivas.substack.com/feed', topic: 'society', angle: 'good', defaultOn: true, often: 'weekly' },
  { id: 'owid', name: 'Our World in Data', lang: 'en', type: 'news', kind: 'rss', url: 'https://ourworldindata.org/atom-data-insights.xml', topic: 'progress', angle: 'progress', defaultOn: true, often: 'daily' },
  { id: 'en-positivo', name: 'En Positivo', lang: 'es', type: 'news', kind: 'rss', url: 'https://www.enpositivo.com/feed/', site: 'https://www.enpositivo.com/', topic: 'society', angle: 'good', defaultOn: true, often: 'daily' },
  { id: 'hay-luz', name: 'Hay luz al final del túnel', lang: 'es', type: 'news', kind: 'rss', url: 'https://www.hayluzalfinaldeltunel.com/feed/', site: 'https://www.hayluzalfinaldeltunel.com/', topic: 'society', angle: 'good', blocked: 'site gone (checked 22 Dec 2026)', often: 'daily' },
  { id: 'ethic', name: 'Ethic', lang: 'es', type: 'news', kind: 'rss', url: 'https://ethic.es/feed/', topic: 'planet', angle: 'solutions', defaultOn: true, often: 'daily' },
  { id: 'conversation-es', name: 'The Conversation España', lang: 'es', type: 'news', kind: 'rss', url: 'https://theconversation.com/articles.atom?language=es', topic: 'science', often: 'daily' },

  // Planet
  { id: 'anthropocene', name: 'Anthropocene Magazine', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.anthropocenemagazine.org/feed/', site: 'https://www.anthropocenemagazine.org/', topic: 'planet', angle: 'solutions', defaultOn: true, often: 'daily' },
  { id: 'ecoinventos', name: 'Ecoinventos', lang: 'es', type: 'news', kind: 'rss', url: 'https://ecoinventos.com/feed/', site: 'https://ecoinventos.com/', topic: 'planet', angle: 'solutions', often: 'daily' },
  // Clean-energy progress, but much of it is US policy (the politics filter drops part): never on by itself.
  { id: 'canary-media', name: 'Canary Media', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.canarymedia.com/rss', site: 'https://www.canarymedia.com/', topic: 'planet', angle: 'progress', often: 'daily' },

  // Nature & animals
  { id: 'quanta-biology', name: 'Quanta · Biology', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.quantamagazine.org/biology/feed/', topic: 'nature', often: 'few' },
  { id: 'jane-goodall', name: 'Jane Goodall · Good for All News', lang: 'en', type: 'news', kind: 'rss', url: 'https://janegoodall.org/good-for-all-news/feed/', site: 'https://janegoodall.org/good-for-all-news/', topic: 'nature', angle: 'good', blocked: 'anti-bot wall; moved to janegoodall.org/good-for-all-news/ (checked 22 Dec 2026)', often: 'few' },
  { id: 'hakai', name: 'Hakai Magazine', lang: 'en', type: 'news', kind: 'rss', url: 'https://hakaimagazine.com/feed/', site: 'https://hakaimagazine.com/', topic: 'nature', often: 'few' },

  // Places
  { id: 'atlas-obscura', name: 'Atlas Obscura', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.atlasobscura.com/feeds/latest', site: 'https://www.atlasobscura.com/', topic: 'places', onWithTopic: true, often: 'daily' },

  // Science
  { id: 'sinc', name: 'Agencia SINC', lang: 'es', type: 'news', kind: 'rss', url: 'https://www.agenciasinc.es/feed/Noticias', site: 'https://www.agenciasinc.es/', topic: 'science', defaultOnFor: ['es'], often: 'daily' },
  { id: 'naukas', name: 'Naukas', lang: 'es', type: 'news', kind: 'rss', url: 'https://naukas.com/feed/', site: 'https://naukas.com/', topic: 'science', defaultOnFor: ['es'], often: 'daily' },
  { id: 'cuaderno-cc', name: 'Cuaderno de Cultura Científica', lang: 'es', type: 'news', kind: 'rss', url: 'https://culturacientifica.com/feed/', site: 'https://culturacientifica.com/', topic: 'science', often: 'daily' },
  { id: 'metode', name: 'Revista Mètode', lang: 'ca', type: 'news', kind: 'rss', url: 'https://metode.cat/feed/', site: 'https://metode.cat/', topic: 'science', defaultOnFor: ['ca'], often: 'few' },
  { id: 'ciencia-oberta', name: 'Ciència Oberta', lang: 'ca', type: 'news', kind: 'rss', url: 'https://www.cienciaoberta.cat/feed/', site: 'https://www.cienciaoberta.cat/', topic: 'science', defaultOnFor: ['ca'], often: 'few' },
  { id: 'divulcat', name: 'Divulcat', lang: 'ca', type: 'news', kind: 'rss', url: 'https://www.enciclopedia.cat/divulcat/rss.xml', site: 'https://www.enciclopedia.cat/divulcat', topic: 'science', defaultOnFor: ['ca'], often: 'few' },
  { id: 'ara-ciencia', name: 'Ara · Ciència', lang: 'ca', type: 'news', kind: 'rss', url: 'https://www.ara.cat/rss/category/section/1000024/', site: 'https://www.ara.cat/ciencia-tecnologia/', topic: 'science', defaultOnFor: ['ca'], often: 'daily' },
  { id: 'quanta-physics', name: 'Quanta · Physics', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.quantamagazine.org/physics/feed/', topic: 'science', defaultOn: true, often: 'few' },
  { id: 'quanta-math', name: 'Quanta · Mathematics', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.quantamagazine.org/mathematics/feed/', topic: 'science', often: 'few' },

  // Space
  { id: 'esa', name: 'ESA', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.esa.int/rssfeed/TopNews', site: 'https://www.esa.int/', topic: 'space', defaultOn: true, often: 'daily' },
  { id: 'universe-today', name: 'Universe Today', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.universetoday.com/feed/', site: 'https://www.universetoday.com/', topic: 'space', often: 'daily' },

  // Mind & wellbeing
  { id: 'greater-good', name: 'Greater Good', lang: 'en', type: 'news', kind: 'rss', url: 'https://greatergood.berkeley.edu/site/rss', site: 'https://greatergood.berkeley.edu/', topic: 'mind', onWithTopic: true, often: 'daily' },
  { id: 'psyche', name: 'Psyche', lang: 'en', type: 'news', kind: 'rss', url: 'https://psyche.co/feed', site: 'https://psyche.co/', topic: 'mind', onWithTopic: true, often: 'daily' },

  // History
  { id: 'public-domain-review', name: 'The Public Domain Review', lang: 'en', type: 'news', kind: 'rss', url: 'https://publicdomainreview.org/rss.xml', site: 'https://publicdomainreview.org/', topic: 'history', onWithTopic: true, often: 'weekly' },
  { id: 'smithsonian-history', name: 'Smithsonian · History', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.smithsonianmag.com/rss/history/', site: 'https://www.smithsonianmag.com/history/', topic: 'history', onWithTopic: true, often: 'daily' },
  { id: 'sapiens', name: 'Sàpiens', lang: 'ca', type: 'news', kind: 'rss', url: 'https://www.sapiens.cat/rss', site: 'https://www.sapiens.cat/', topic: 'history', onWithTopic: true, blocked: 'anti-bot wall for servers (checked 22 Dec 2026)', often: 'daily' },

  // Art & design
  { id: 'colossal', name: 'Colossal', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.thisiscolossal.com/feed/', site: 'https://www.thisiscolossal.com/', topic: 'art', onWithTopic: true, often: 'daily' },
  { id: 'dezeen', name: 'Dezeen', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.dezeen.com/feed/', site: 'https://www.dezeen.com/', topic: 'art', often: 'daily' },

  // Music
  { id: 'bandcamp-daily', name: 'Bandcamp Daily', lang: 'en', type: 'news', kind: 'rss', url: 'https://daily.bandcamp.com/feed/', site: 'https://daily.bandcamp.com/', topic: 'music', onWithTopic: true, often: 'daily' },

  // Culture & ideas
  { id: 'marginalian', name: 'The Marginalian', lang: 'en', type: 'newsletter', kind: 'rss', url: 'https://www.themarginalian.org/feed/', topic: 'culture', onWithTopic: true, often: 'few' },
  { id: 'aeon', name: 'Aeon', lang: 'en', type: 'news', kind: 'rss', url: 'https://aeon.co/feed.rss', site: 'https://aeon.co/', topic: 'culture', often: 'daily' },
  { id: 'nuvol', name: 'Núvol', lang: 'ca', type: 'news', kind: 'rss', url: 'https://www.nuvol.com/feed', site: 'https://www.nuvol.com/', topic: 'culture', onWithTopic: true, blocked: 'anti-bot wall for servers (checked 22 Dec 2026)', often: 'daily' },

  // Pictures of the day
  { id: 'nasa-apod', name: 'NASA APOD', lang: 'en', type: 'picture', kind: 'rss', url: 'https://apod.nasa.gov/apod.rss', topic: 'space', defaultOn: true, often: 'daily' },
  { id: 'nasa-earth', name: 'NASA Earth Observatory', lang: 'en', type: 'picture', kind: 'rss', url: 'https://earthobservatory.nasa.gov/feeds/image-of-the-day.rss', site: 'https://earthobservatory.nasa.gov/', topic: 'planet', defaultOn: true, often: 'daily' },
  { id: 'wikipedia-potd', name: 'Wikipedia', lang: 'es', type: 'picture', kind: 'wikipedia', defaultOn: true, often: 'daily' },
  // More pictures (v0.14: up to 6 a day). Weekly ones are kept for a week, so they still show up.
  { id: 'nasa-iotd', name: 'NASA · Image of the Day', lang: 'en', type: 'picture', kind: 'rss', url: 'https://www.nasa.gov/feeds/iotd-feed/', site: 'https://www.nasa.gov/image-of-the-day/', topic: 'space', defaultOn: true, often: 'daily' },
  { id: 'eso-potw', name: 'ESO · Picture of the Week', lang: 'en', type: 'picture', kind: 'rss', url: 'https://www.eso.org/public/images/potw/feed/', site: 'https://www.eso.org/public/images/potw/', topic: 'space', defaultOn: true, often: 'weekly' },
  { id: 'hubble-potw', name: 'ESA/Hubble · Picture of the Week', lang: 'en', type: 'picture', kind: 'rss', url: 'https://esahubble.org/images/potw/feed/', site: 'https://esahubble.org/images/potw/', topic: 'space', defaultOn: true, often: 'weekly' },
  { id: 'webb-potm', name: 'ESA/Webb · Picture of the Month', lang: 'en', type: 'picture', kind: 'rss', url: 'https://esawebb.org/images/potm/feed/', site: 'https://esawebb.org/images/potm/', topic: 'space', often: 'weekly' },

  // Tech
  { id: 'smashing', name: 'Smashing Magazine', lang: 'en', type: 'tech', kind: 'rss', url: 'https://www.smashingmagazine.com/feed/', topic: 'tech', onWithTopic: true, often: 'daily' },
  { id: 'lowtech', name: 'Low-tech Magazine', lang: 'en', type: 'tech', kind: 'rss', url: 'https://solar.lowtechmagazine.com/posts/index.xml', site: 'https://solar.lowtechmagazine.com/', topic: 'tech', onWithTopic: true, often: 'few' },
  { id: 'lowtech-es', name: 'Low-tech Magazine (ES)', lang: 'es', type: 'tech', kind: 'rss', url: 'https://solar.lowtechmagazine.com/es/posts/index.xml', site: 'https://solar.lowtechmagazine.com/es/', topic: 'tech', onWithTopic: true, often: 'few' },
  { id: 'hackaday', name: 'Hackaday', lang: 'en', type: 'tech', kind: 'rss', url: 'https://hackaday.com/blog/feed/', site: 'https://hackaday.com/', topic: 'tech', onWithTopic: true, often: 'daily' },
  { id: 'hn', name: 'Hacker News', lang: 'en', type: 'tech', kind: 'hn', topic: 'tech', onWithTopic: true, blocked: 'links only, half unreadable, mostly debate (checked 22 Dec 2026)', often: 'daily' },

  // Barcelona (v0.14) — on when the person picks Barcelona in Personalizar → Tu ciudad. Science and culture made here; no city-hall politics.
  { id: 'isglobal', name: 'ISGlobal', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.isglobal.org/en/feeds/-/rss/all', site: 'https://www.isglobal.org/', topic: 'science', angle: 'progress', city: 'barcelona', often: 'few' },
  { id: 'beteve-cultura', name: 'betevé · Cultura', lang: 'ca', type: 'news', kind: 'rss', url: 'https://beteve.cat/cultura/feed/', site: 'https://beteve.cat/cultura/', topic: 'culture', city: 'barcelona', often: 'daily' },
  // v0.30.3 — off until turned on in Fuentes: city news, openings and plans; some of it is shops and offers.
  { id: 'barcelona-secreta', name: 'Barcelona Secreta', lang: 'es', type: 'news', kind: 'rss', url: 'https://barcelonasecreta.com/feed/', site: 'https://barcelonasecreta.com/', topic: 'culture', city: 'barcelona', cityOff: true, often: 'daily' },
  { id: 'ara-bsc', name: 'Ara · Barcelona Supercomputing Center', lang: 'en', type: 'news', kind: 'rss', url: 'https://en.ara.cat/rss/category/tag/1042176/', site: 'https://en.ara.cat/etiquetes/barcelona-supercomputing-center/', topic: 'science', city: 'barcelona', often: 'weekly' },

  // YouTube channels
  { id: 'yt-kurzgesagt', name: 'Kurzgesagt', lang: 'en', type: 'video', kind: 'youtube', channelId: 'UCsXVk37bltHxD1rDPwtNM8Q', topic: 'science', defaultOn: true, often: 'weekly' },
  { id: 'yt-kurzgesagt-es', name: 'En Pocas Palabras', lang: 'es', type: 'video', kind: 'youtube', handle: '@kurzgesagt_es', topic: 'science', defaultOn: true, often: 'weekly' },
  { id: 'yt-3b1b', name: '3Blue1Brown', lang: 'en', type: 'video', kind: 'youtube', channelId: 'UCYO_jab_esuFRV4b17AJtAw', topic: 'science', often: 'weekly' },
  { id: 'yt-curiosamente', name: 'CuriosaMente', lang: 'es', type: 'video', kind: 'youtube', channelId: 'UCX16cLWl6dCjlZMgUBxgGkA', topic: 'science', defaultOn: true, often: 'weekly' },
  { id: 'yt-quantumfracture', name: 'QuantumFracture', lang: 'es', type: 'video', kind: 'youtube', handle: '@QuantumFracture', topic: 'science', often: 'weekly' },
  { id: 'yt-cdeciencia', name: 'CdeCiencia', lang: 'es', type: 'video', kind: 'youtube', handle: '@CdeCiencia', topic: 'science', often: 'weekly' },
  { id: 'yt-dateunvoltio', name: 'Date un Voltio', lang: 'es', type: 'video', kind: 'youtube', handle: '@DateunVoltio', topic: 'science', often: 'weekly' },
  { id: 'yt-minutephysics', name: 'MinutePhysics', lang: 'en', type: 'video', kind: 'youtube', channelId: 'UCUHW94eEFW7hkUMVaZz4eDg', topic: 'science', often: 'weekly' },
  { id: 'yt-teded', name: 'TED-Ed', lang: 'en', type: 'video', kind: 'youtube', channelId: 'UCsooa4yRKGN_zEE8iknghZA', topic: 'culture', onWithTopic: true, often: 'few' },
  { id: 'yt-academiaplay', name: 'Academia Play', lang: 'es', type: 'video', kind: 'youtube', handle: '@AcademiaPlay', topic: 'history', onWithTopic: true, often: 'weekly' },
  { id: 'yt-altozano', name: 'Jaime Altozano', lang: 'es', type: 'video', kind: 'youtube', handle: '@JaimeAltozano', topic: 'music', onWithTopic: true, often: 'weekly' },
  // Videogames — off until "Videojuegos" is switched on in Interests. Craft and culture, not hype.
  { id: 'game-developer', name: 'Game Developer', lang: 'en', type: 'news', kind: 'rss', url: 'https://www.gamedeveloper.com/rss.xml', site: 'https://www.gamedeveloper.com/', topic: 'games', onWithTopic: true, blocked: 'industry news: lawsuits, layoffs, rows (checked 22 Dec 2026)', often: 'daily' },
  { id: 'devuego', name: 'DeVuego', lang: 'es', type: 'news', kind: 'rss', url: 'https://www.devuego.es/blog/feed/', site: 'https://www.devuego.es/blog/', topic: 'games', onWithTopic: true, blocked: 'refuses servers, HTTP 403 (checked 22 Dec 2026)', often: 'few' },
  { id: 'anaitgames', name: 'AnaitGames', lang: 'es', type: 'news', kind: 'rss', url: 'https://www.anaitgames.com/feed', site: 'https://www.anaitgames.com/', topic: 'games', onWithTopic: true, often: 'daily' },
  { id: 'yt-gmtk', name: "Game Maker's Toolkit", lang: 'en', type: 'video', kind: 'youtube', channelId: 'UCqJ-Xo29CKyLTjn6z2XwYAw', topic: 'games', onWithTopic: true, often: 'weekly' },
  { id: 'yt-noclip', name: 'Noclip', lang: 'en', type: 'video', kind: 'youtube', handle: '@NoclipDocs', topic: 'games', onWithTopic: true, often: 'weekly' },
  { id: 'yt-dayoscript', name: 'Dayoscript', lang: 'es', type: 'video', kind: 'youtube', handle: '@Dayoscript', topic: 'games', onWithTopic: true, blocked: 'nothing new for years (checked 22 Dec 2026)', often: 'weekly' },
]

export const SUGGESTED_SOURCES: Source[] = ALL_SOURCES.filter((s) => !s.blocked && !s.libraryOnly)

/**
 * Suggested sources people were already offered in v0.1. Used once to switch on new defaults for existing users.
 * Fix The News is left out on purpose: it became on-by-default in v0.2, so it counts as new.
 */
export const V01_SOURCE_IDS = ['reasons-cheerful', 'optimist-daily', 'noticias-positivas', 'owid', 'en-positivo', 'ethic', 'conversation-es', 'metode', 'ciencia-oberta', 'quanta-physics', 'quanta-biology', 'nasa-apod', 'wikipedia-potd', 'smashing', 'hn', 'marginalian', 'yt-kurzgesagt', 'yt-kurzgesagt-es', 'yt-3b1b', 'yt-curiosamente', 'yt-quantumfracture', 'yt-cdeciencia', 'yt-teded', 'yt-minutephysics']

const BY_ID = new Map(SUGGESTED_SOURCES.map((s) => [s.id, s]))
/** Topic and angle of a suggested source (custom sources have none). */
export const sourceMeta = (id: string): Source | undefined => BY_ID.get(id)
const ANY = new Map(ALL_SOURCES.map((s) => [s.id, s]))
/** v0.61: any source we know, blocked and library-only ones too (their library articles keep their language and topic). */
export const anySource = (id: string): Source | undefined => ANY.get(id)

export function defaultEnabledSources(lang?: Lang): string[] {
  return SUGGESTED_SOURCES.filter((s) => s.defaultOn || (lang && s.defaultOnFor?.includes(lang))).map((s) => s.id)
}

export function allSources(custom: Source[]): Source[] {
  return [...SUGGESTED_SOURCES, ...custom]
}

/** v0.48: the languages news can come in (Tú → Hoy → Idiomas de las noticias), in the order they're listed. */
export const NEWS_LANGS: Lang[] = ['es', 'ca', 'en']

/** The news languages that are on (never none: an empty or broken list means all three). */
export function newsLangs(s: Pick<Settings, 'newsLangs'>): Lang[] {
  const on = NEWS_LANGS.filter((l) => s.newsLangs?.includes(l))
  return on.length ? on : [...NEWS_LANGS]
}

/** Whether a source's items reach Hoy with these news languages. Pictures show in any language. */
export function inNewsLangs(src: Pick<Source, 'lang' | 'type'> | undefined, s: Pick<Settings, 'newsLangs'>): boolean {
  // The library holds every language; each of its articles is checked against its own source.
  return !src || src.type === 'picture' || (src as Partial<Source>).kind === 'library' || newsLangs(s).includes(src.lang)
}

/** A source in this language can be read by someone using the app in `appLang` (English is for everyone; Catalan users read Spanish too). */
export const readableIn = (sourceLang: Lang, appLang: Lang) => sourceLang === 'en' || sourceLang === appLang || (appLang === 'ca' && sourceLang === 'es')

/** Suggested sources that come on when a topic is switched on (its default ones for this language). */
export function sourcesForTopic(topic: Topic, lang: Lang): string[] {
  return SUGGESTED_SOURCES.filter(
    (s) => s.topic === topic && (s.defaultOn || s.defaultOnFor?.includes(lang) || (s.onWithTopic && readableIn(s.lang, lang))),
  ).map((s) => s.id)
}

/** All suggested sources of a topic. */
export const allSourcesOfTopic = (topic: Topic): string[] => SUGGESTED_SOURCES.filter((s) => s.topic === topic && !s.city).map((s) => s.id)

/** Interest a topic belongs to (since v0.10 every topic is its own interest). */
export const interestOf = (topic: Topic): Topic => topic

/** Topics covered by an interest. */
export const topicsOfInterest = (interest: Topic): Topic[] => [interest]

/** Settings change for switching an interest on or off: its suggested sources come and go with it. */
export function interestPatch(settings: Settings, interest: Topic): Pick<Settings, 'topicsOff' | 'enabledSources'> {
  const off = settings.topicsOff ?? []
  if (off.includes(interest)) {
    const add = sourcesForTopic(interest, settings.lang)
    return { topicsOff: off.filter((x) => x !== interest), enabledSources: [...new Set([...settings.enabledSources, ...add])] }
  }
  const remove = new Set(allSourcesOfTopic(interest))
  return { topicsOff: [...off, interest], enabledSources: settings.enabledSources.filter((id) => !remove.has(id)) }
}

/** The local sources of a city (empty for cities without any). */
export const citySourceIds = (city?: string): string[] => (city ? SUGGESTED_SOURCES.filter((s) => s.city === city && !s.cityOff).map((s) => s.id) : [])

/** True for a source that belongs to a city (shown with the city's tag, capped per day). */
export const isLocalSource = (id: string): boolean => !!sourceMeta(id)?.city

/**
 * Settings change for Tú → Ciudad: picking home (or none) swaps the local sources,
 * and switching "Fuentes de <city>" on/off adds or removes them.
 */
export function cityPatch(settings: Settings, change: { city?: string | null; cityNews?: boolean }): Partial<Settings> {
  // v0.66: this is home (Hoy's local news). Picking it also brings you there; switching the news leaves `city` alone.
  const city = change.city === undefined ? (settings.homeCity ?? settings.city) : change.city ?? undefined
  const news = change.cityNews ?? settings.cityNews ?? true
  const allLocal = new Set(SUGGESTED_SOURCES.filter((s) => s.city).map((s) => s.id))
  // A local source the person turned on by hand (cityOff) stays on while the city stays the same.
  const chosen = new Set(SUGGESTED_SOURCES.filter((s) => s.city && s.city === city && s.cityOff).map((s) => s.id))
  const keep = settings.enabledSources.filter((id) => !allLocal.has(id) || chosen.has(id))
  const add = news ? citySourceIds(city) : []
  return { ...(change.city !== undefined ? { city, homeCity: city } : {}), cityNews: news, enabledSources: [...new Set([...keep, ...add])] }
}

/** Language of an item's text when it differs from the app's (so screen readers pronounce it right). */
export function itemLang(sourceId: string, appLang: Lang): Lang | undefined {
  const s = sourceMeta(sourceId)
  if (!s || s.kind === 'wikipedia' || s.lang === appLang) return undefined
  return s.lang
}
