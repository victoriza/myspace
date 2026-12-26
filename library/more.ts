/**
 * v0.61 — more for the library, made on Victor's PC (see project doc `proposal-library.md`):
 * 1. the full text of articles whose feed only sends a teaser (Mozilla's Readability on the article's own page),
 * 2. Wikipedia's best articles (featured / quality) on calm subjects, in ca, es and en,
 * 3. hand-picked public-domain stories from Wikisource, one a day at the end of Avui.
 * Pure helpers here (tested in more.test.ts); build.ts does the fetching.
 */
import { Readability } from '@mozilla/readability'
import { JSDOM } from 'jsdom'
import { articleFromDoc, type PageArticle } from '../src/lib/readPage'
export { PAGE_MIN_WORDS } from '../src/lib/readPage'
import { politicalMatch, scoreText, threshold } from '../src/lib/filters'
import type { FeedItem, Lang } from '../src/lib/types'

const words = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0)

/* ------------------------------------------------------------------ 1. full text from the article's page */

/** At most this many article pages opened per source and run (gentle with the sites; the library fills over runs). */
export const PAGES_PER_SOURCE = 10

/** The main text of an article page, or null when there's none worth keeping (shared with the phone: src/lib/readPage.ts). */
export function readArticle(html: string, url: string): PageArticle | null {
  return articleFromDoc(new JSDOM(html, { url }).window.document)
}

/** A teaser worth opening: too short to read, but calm and not political. */
export function worthOpening(item: FeedItem, minWords: number, readable: number): boolean {
  if (readable >= minWords || !/^https?:\/\//.test(item.link)) return false
  if (politicalMatch(item.title, item.summary)) return false
  const s = scoreText(item.title, item.summary)
  return !s.blocked && s.score < threshold('balanced')
}

/* ------------------------------------------------------------------ 2. Wikipedia's best articles */

export const WIKI_UA = 'BalcoLibrary/1.0 (https://www.balco.app; family reading list)'
/** New Wikipedia articles added per language and run (the library keeps at most PER_LIBRARY_ONLY of each). */
export const WIKI_PER_RUN = 8
/** Each article is cut near here, at the end of a paragraph (the reader links to the whole article). */
export const WIKI_WORDS = 1400

/**
 * Where the best articles are. Catalan keeps them in categories by subject (we take the calm ones: art, the Earth,
 * science, food, languages); Spanish and English in one big category, so each article's own categories decide.
 */
export const WIKI_CATEGORIES: Record<Lang, string[]> = {
  ca: [
    "Categoria:Articles de qualitat d'art", 'Categoria:Articles de qualitat de ciències de la Terra',
    'Categoria:Articles de qualitat de física', 'Categoria:Articles de qualitat de matemàtiques',
    'Categoria:Articles de qualitat de química i mineralogia', 'Categoria:Articles de qualitat de ciències de la vida',
    'Categoria:Articles de qualitat de gastronomia', 'Categoria:Articles de qualitat de lingüística',
  ],
  es: ['Categoría:Wikipedia:Artículos destacados'],
  en: ['Category:Featured articles'],
}
/** Spanish and English: an article is kept only if one of its categories names a calm subject. Catalan's are already chosen. */
export const WIKI_CALM: Record<Lang, RegExp | null> = {
  ca: null,
  es: /\b(especies|aves|mamíferos|plantas|árboles|flores|peces|insectos|hongos|astronom|planetas|satélites|estrellas|galaxias|geolog|minerales|volcanes|ríos|lagos|montañas|islas|parques|jardines|puentes|catedrales|iglesias|castillos|faros|museos|pinturas|pintores|escultur|compositores|óperas|novelas|poetas|científicos|matemátic|físic|químic|biolog|bioquím|genétic|proteín|anatom|botánic|zoolog|ecolog|ciencias|científic|arquitectura|arqueolog|patrimonio de la humanidad|inventos|exploradores|gastronom|platos|lenguas)/i,
  en: /\b(species|birds?|mammals?|plants?|trees?|flowers?|fish|insects?|fungi|astronom|planets?|moons?|stars|galax|geolog|minerals?|volcan|rivers?|lakes?|mountains?|islands?|national parks?|gardens?|bridges?|cathedrals?|churches|castles?|lighthouses?|museums?|paintings?|painters?|sculpt|composers?|operas?|novels?|poets?|scientists?|mathemati|physic|chemi|biolog|inventions?|explorers?|cuisine|dishes|languages?)\b/i,
}
/**
 * Where to start looking in a category: a random letter (v0.64.5). Starting at a random date didn't work —
 * Spanish Wikipedia tagged most of its featured articles at once, so almost every date gave the same 20.
 */
export const WIKI_LETTERS = 'ABCDEFGHIJKLMNOPRSTUVZ'
export const wikiStart = (random = Math.random) => WIKI_LETTERS[Math.floor(random() * WIKI_LETTERS.length)]

/** Never: wars, battles, crimes, disasters, politics (in any of the three languages). */
export const WIKI_NEVER = new RegExp(
  '\\b(?:guerra|guerras|war|wars|battle|battles|batalla|batalles|army|armies|nazi|nazis|crime|crimes|crímenes|disaster|disasters|desastre|desastres|hurricane|hurricanes|huracán|earthquake|terremoto|terratrèmol|shipwreck|naufragi|naufragio|masacre|massacre|murder|murders|atentado|atentados|atemptat|atemptats|attack|attacks)\\b' +
    '|\\b(?:militar|military|ejército|exèrcit|polític|politic|asesin|assassin|terroris|dictad|dictat|genocid|epidemi|pandemi)',
  'i',
)

/** Can this article go in? Its categories (Spanish, English) and title and lead (all three) decide. */
export function wikiOk(lang: Lang, title: string, lead: string, categories: string[]): boolean {
  if (WIKI_NEVER.test(title) || WIKI_NEVER.test(lead) || categories.some((c) => WIKI_NEVER.test(c))) return false
  if (politicalMatch(title, lead)) return false
  const s = scoreText(title, lead)
  if (s.blocked || s.score >= threshold('strict')) return false
  const calm = WIKI_CALM[lang]
  return !calm || categories.some((c) => calm.test(c))
}

/** Sections that end the reading part of an article. */
const WIKI_END = /^(referències|notes|bibliografia|vegeu també|enllaços externs|referencias|notas|véase también|enlaces externos|bibliografía|references|see also|external links|further reading|bibliography|citations|sources)$/i
/** A line under every Wikipedia article: where it comes from and its licence (CC BY-SA asks for both). */
export const WIKI_CREDIT: Record<Lang, string> = {
  ca: 'Text de la Viquipèdia, amb llicència CC BY-SA 4.0.',
  es: 'Texto de Wikipedia, con licencia CC BY-SA 4.0.',
  en: 'Text from Wikipedia, licensed CC BY-SA 4.0.',
}

/** The reading part of an article: up to its references, cut near `max` words at the end of a paragraph. */
export function trimWiki(html: string, max = WIKI_WORDS): { content: string; words: number } {
  const doc = new JSDOM(`<div id="w">${html}</div>`).window.document
  const root = doc.getElementById('w')!
  let stop = false
  let count = 0
  for (const el of [...root.children]) {
    if (/^H[2-6]$/.test(el.tagName) && WIKI_END.test(el.textContent!.trim())) stop = true
    if (!stop && count >= max && /^H[2-6]$/.test(el.tagName)) stop = true
    if (stop) {
      el.remove()
      continue
    }
    for (const a of [...el.attributes]) if (a.name.startsWith('data-')) el.removeAttribute(a.name)
    count += words(el.textContent || '')
    if (count >= max && el.tagName === 'P') stop = true
  }
  // An empty heading left at the end looks odd.
  while (root.lastElementChild && /^H[2-6]$/.test(root.lastElementChild.tagName)) root.lastElementChild.remove()
  return { content: root.innerHTML, words: count }
}

/* ------------------------------------------------------------------ 3. public-domain stories */

export interface StoryPick {
  lang: Lang
  /** The page on Wikisource / Viquitexts. */
  page: string
  author: string
}

/**
 * Hand-picked short stories, all in the public domain in Spain (authors and translators who died more than 80 years
 * ago), each checked to exist on Wikisource on 22 Dec 2026. Gentle ones: an evening's read, not a sad night.
 */
export const STORIES: StoryPick[] = [
  { lang: 'ca', page: "D'aquí i d'allà/El pati blau", author: 'Santiago Rusiñol' },
  { lang: 'ca', page: "D'aquí i d'allà/Jardins de secà", author: 'Santiago Rusiñol' },
  { lang: 'ca', page: 'Contes (Andersen) - El vell acluca-ulls', author: 'Hans Christian Andersen' },
  { lang: 'ca', page: 'Contes (Andersen) - La princesa i el pesol', author: 'Hans Christian Andersen' },
  { lang: 'ca', page: "La dòna d'aigua i altres contalles - L'intrepid soldat de plom", author: 'Hans Christian Andersen' },
  { lang: 'ca', page: 'Contes. Segona serie/El vestit nou del tzar', author: 'Lev Tolstoi' },
  { lang: 'ca', page: 'Contes. Primera serie/El jutge savi', author: 'Lev Tolstoi' },
  { lang: 'ca', page: 'Contes. Segona serie/El tzar i la camisa', author: 'Lev Tolstoi' },
  { lang: 'ca', page: 'Rondalles de Mallorca/En Pere de sa butza', author: 'Antoni M. Alcover' },
  { lang: 'ca', page: 'Urashima el pescadoret', author: 'Conte japonès' },
  { lang: 'es', page: 'El rayo de luna', author: 'Gustavo Adolfo Bécquer' },
  { lang: 'es', page: 'Maese Pérez el organista', author: 'Gustavo Adolfo Bécquer' },
  { lang: 'es', page: 'Los ojos verdes', author: 'Gustavo Adolfo Bécquer' },
  { lang: 'es', page: '¡Adiós, Cordera!', author: 'Leopoldo Alas, Clarín' },
  { lang: 'es', page: 'El rubí', author: 'Rubén Darío' },
  { lang: 'es', page: 'El palacio del sol', author: 'Rubén Darío' },
  { lang: 'es', page: 'El velo de la reina Mab', author: 'Rubén Darío' },
  { lang: 'en', page: 'The Gift of the Magi', author: 'O. Henry' },
  { lang: 'en', page: 'The Trimmed Lamp (1907)/The Last Leaf', author: 'O. Henry' },
  { lang: 'en', page: 'The Selfish Giant', author: 'Oscar Wilde' },
  { lang: 'en', page: 'The Happy Prince', author: 'Oscar Wilde' },
  { lang: 'en', page: 'The Nightingale and the Rose', author: 'Oscar Wilde' },
  { lang: 'en', page: 'The Remarkable Rocket', author: 'Oscar Wilde' },
  { lang: 'en', page: 'The Velveteen Rabbit', author: 'Margery Williams' },
  { lang: 'en', page: 'The Orange Fairy Book/The Ugly Duckling', author: 'Hans Christian Andersen' },
]
/** A story is an evening's read: shorter is a fragment, longer is a book (some fairy tales are barely 250 words). */
export const STORY_WORDS = { min: 200, max: 7000 }

export const storyId = (p: StoryPick) => `story:${p.lang}:${p.page}`
export const wikisourceHost = (lang: Lang) => `${lang}.wikisource.org`
export const storyUrl = (p: StoryPick) => `https://${wikisourceHost(p.lang)}/wiki/${encodeURIComponent(p.page.replace(/ /g, '_'))}`

/** The story's text from its Wikisource page: the page's own furniture (headers, page numbers, notes) taken out. */
export function readStory(html: string, url: string): { content: string; words: number; title?: string } | null {
  const doc = new JSDOM(html, { url }).window.document
  doc.querySelectorAll('.ws-noexport, .wst-header, #headertemplate, .headertemplate, .noprint, .mw-editsection, sup.reference, .reference, .ws-pagenum, .pagenum, .mw-references-wrap, .navbox, .licenseContainer, #catlinks').forEach((e) => e.remove())
  const art = new Readability(doc).parse()
  if (!art?.content || !art.textContent) return null
  const n = words(art.textContent)
  return n >= STORY_WORDS.min && n <= STORY_WORDS.max ? { content: art.content, words: n, title: art.title || undefined } : null
}

/** First words of a text, for the item's summary. */
export function summaryOf(html: string, max = 280): string {
  const text = new JSDOM(`<div>${html}</div>`).window.document.body.textContent!.replace(/\s+/g, ' ').trim()
  return text.length <= max ? text : text.slice(0, text.lastIndexOf(' ', max)) + '…'
}
