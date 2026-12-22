/**
 * The library for the Balcó app (see project doc `proposal-library.md`): `library.json` from the private repository
 * victoriza/myspace-library, read with a read-only key kept on Vercel (`LIBRARY_TOKEN`, never in the app or the code).
 * Same-origin only, like the relay; cached at the edge for an hour. Any failure is a plain error: the app treats the
 * library as a source that didn't answer and goes on.
 */
import { isSameOrigin } from './relay'

const FILE = 'https://api.github.com/repos/victoriza/myspace-library/contents/library.json'

function fail(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
}

export async function GET(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return fail(403, 'only for the Balcó app')
  const token = process.env.LIBRARY_TOKEN
  if (!token) return fail(503, 'no library')
  try {
    const res = await fetch(FILE, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github.raw+json', 'user-agent': 'balco-library', 'x-github-api-version': '2022-11-28' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return fail(502, `library ${res.status}`)
    return new Response(await res.text(), {
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400', 'x-robots-tag': 'noindex' },
    })
  } catch {
    return fail(502, 'library unreachable')
  }
}
