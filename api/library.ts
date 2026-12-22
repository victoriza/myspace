/**
 * The library for the Balcó app (see project doc `proposal-library.md`): `index.json` and its parts from the private
 * repository victoriza/myspace-library, read with a read-only key kept on Vercel (`LIBRARY_TOKEN`, never in the app or the code).
 * Same-origin only, like the relay, and only for the family (v0.60.1): the request must carry the family key
 * (`x-balco-key`, kept on the family's phones) equal to `FAMILY_KEY` on Vercel; anyone else gets "not found". Never cached
 * at the edge (the edge would hand it to anyone); the phone keeps its own copy. Any failure is a plain error: the app
 * treats the library as a source that didn't answer and goes on.
 */

/**
 * Same check as the relay's. Kept here because Vercel runs each function as its own ES module and can't
 * resolve `./relay` without a file extension (ERR_MODULE_NOT_FOUND on 22 Dec 2026).
 */
function isSameOrigin(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')
  if (site) return site === 'same-origin'
  const self = new URL(request.url).host
  const from = request.headers.get('origin') || request.headers.get('referer')
  if (!from) return false
  try {
    return new URL(from).host === self
  } catch {
    return false
  }
}

/** v0.62: the library is an index plus parts (see src/lib/libraryFormat.ts); `?part=<name>` asks for one part. */
const REPO = 'https://api.github.com/repos/victoriza/myspace-library/contents/'
/** Same shape as PART_NAME in libraryFormat.ts (files in api/ don't import each other). */
const PART_NAME = /^(items|stories)-[a-f0-9]{10}\.json$/

function fail(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
}

/** Same length and every character compared, so the time taken says nothing about the key. */
function sameKey(given: string | null, wanted: string | undefined): boolean {
  if (!given || !wanted || given.length !== wanted.length) return false
  let diff = 0
  for (let i = 0; i < wanted.length; i++) diff |= given.charCodeAt(i) ^ wanted.charCodeAt(i)
  return diff === 0
}

export async function GET(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return fail(403, 'only for the Balcó app')
  if (!sameKey(request.headers.get('x-balco-key'), process.env.FAMILY_KEY)) return fail(404, 'not found')
  const token = process.env.LIBRARY_TOKEN
  if (!token) return fail(503, 'no library')
  try {
    const part = new URL(request.url).searchParams.get('part')
    if (part !== null && !PART_NAME.test(part)) return fail(400, 'not a part')
    const res = await fetch(REPO + (part ? `parts/${part}` : 'index.json'), {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github.raw+json', 'user-agent': 'balco-library', 'x-github-api-version': '2022-11-28' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return fail(502, `library ${res.status}`)
    return new Response(await res.text(), {
      // A part never changes (its name is its content's hash): the phone's own browser may keep it. The index may change.
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': part ? 'private, max-age=31536000, immutable' : 'private, no-store', 'x-robots-tag': 'noindex' },
    })
  } catch {
    return fail(502, 'library unreachable')
  }
}
