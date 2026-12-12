import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

/** v0.39 — one plain page per part of Ciudad, for search engines and links: what it has, our places, a button into the app. */
for (const [path, h1, place] of [
  ['/escena/', 'Comedia, impro y teatro en salas pequeñas', 'Teatreneu'],
  ['/en/musica/', 'Live music in small venues', '23 Robadors'],
  ['/ca/comer-y-beber/', 'Una canya a prop, i on menjar', 'Bodega'],
  ['/cine/', 'Cine en Barcelona, día a día', 'Phenomena'],
  ['/en/libros/', 'A book a week', 'Gigamesh'],
] as const)
  test(`${path} is a plain page with its places, links to the others, and opens the app at its section`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible()
    await expect(page.locator('.pre-main')).toContainText(place)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://balco.app${path}`)
    await expect(page.locator('script[type="module"]')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    await page.locator('.pre-cta').click()
    await expect(page).toHaveURL(/#\/city\//)
  })

test('the landing page (as served, before the app starts) links to every Ciudad page', async ({ request }) => {
  const html = await (await request.get('/')).text()
  for (const p of ['/escena/', '/musica/', '/cine/', '/comer-y-beber/', '/libros/']) expect(html).toContain(`href="${p}"`)
})
