import { expect, test, type Page } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, seedReturningUser } from './fixtures'

/** v0.20.3 — pictures are kept on the phone for a day, and a picture already shown appears at once when you come back to a tab. */
const at = Date.UTC(2026, 11, 8, 10, 0)
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

/** NASA's picture of the day gets a real picture (the shared fixtures have none). */
async function withPicture(page: Page) {
  const day = new Date(at).toUTCString()
  const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>APOD</title><link>https://apod.nasa.gov/</link><item><title>A quiet nebula</title><link>https://apod.nasa.gov/apod/ap261208.html</link><guid>apod-1</guid><pubDate>${day}</pubDate><description>&lt;img src="https://apod.nasa.gov/apod/calm.jpg"&gt; A soft cloud of gas and dust, lit by young stars far away.</description><enclosure url="https://apod.nasa.gov/apod/calm.jpg" type="image/jpeg"/></item></channel></rss>`
  await page.route('**/api/relay**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') ?? ''
    return /apod\.nasa\.gov/.test(target) ? route.fulfill({ status: 200, contentType: 'text/plain', body: rss }) : route.fallback()
  })
}

test.describe('image cache', () => {
  test.use({ serviceWorkers: 'allow' })
  test('the service worker keeps the pictures it showed (a day, any site)', async ({ context, page }) => {
    await page.clock.setFixedTime(new Date(at))
    await mockNetwork(page, at)
    await withPicture(page)
    // The service worker fetches images itself: answer them at the context level too.
    await context.route(/\.(png|jpe?g|webp|gif)(\?|$)/i, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: png }))
    await seedReturningUser(page, pkg.version, {})
    await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at).toDateString())
    await page.goto('/en/')
    await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 30_000 })
    await page.reload() // now the page is controlled by the service worker
    await expect(page.locator('.frame.ok img').first()).toBeVisible({ timeout: 30_000 })
    await expect
      .poll(async () => page.evaluate(async () => ((await caches.keys()).includes('sf-images-v1') ? (await (await caches.open('sf-images-v1')).keys()).length : 0)), { timeout: 15_000 })
      .toBeGreaterThan(0)
  })
})

test.describe('files next to the app', () => {
  test.use({ serviceWorkers: 'allow' })
  test('v0.38.2: with the app installed, sitemap.xml and robots.txt open as themselves, not as the app', async ({ page }) => {
    await page.clock.setFixedTime(new Date(at))
    await mockNetwork(page, at)
    await seedReturningUser(page, pkg.version, {})
    await page.goto('/en/')
    await page.waitForFunction(() => navigator.serviceWorker?.ready.then(() => !!navigator.serviceWorker.controller || true), null, { timeout: 30_000 })
    await page.reload()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30_000 })
    const sitemap = await page.goto('/sitemap.xml')
    expect(await sitemap!.text()).toContain('<urlset')
    const robots = await page.goto('/robots.txt')
    expect(await robots!.text()).toContain('Sitemap: https://www.balco.app/sitemap.xml')
    // v0.40: a public page comes as its own built page (its text for Google), with the app on it.
    const escena = await page.goto('/escena/')
    expect(await escena!.text()).toContain('<h1>Comedia, impro y teatro en salas pequeñas</h1>')
    const musica = await page.goto('/en/musica/')
    expect(await musica!.text()).toContain('<h1>Live music in small venues</h1>')
  })
})

test('a picture already shown appears at once when you come back to the Feed (no fade replay)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(at))
  await mockNetwork(page, at)
  await withPicture(page)
  await page.route(/apod\.nasa\.gov\/apod\/calm\.jpg/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: png }))
  await seedReturningUser(page, pkg.version, { city: 'barcelona' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(at).toDateString())
  await page.goto('/en/')
  await expect(page.locator('.frame.ok img').first()).toBeVisible({ timeout: 20_000 })
  await page.locator('.frame.ok img').first().evaluate((el) => el.setAttribute('data-mark', 'shown'))
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'You' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your Balcó' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Today' }).click()
  // v0.33: the Feed stays alive behind the other tabs, so it's the very same picture, already shown.
  await expect(page.locator('.frame.ok img[data-mark="shown"]').first()).toBeVisible()
})
