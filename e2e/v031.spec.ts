import { expect, test } from '@playwright/test'
import pkg from '../package.json' with { type: 'json' }
import { mockNetwork, revealRow, seedReturningUser } from './fixtures'

/** v0.31 — Barcelona Secreta's free, dated plans join Ciudad's days quietly: an ordinary row, no new section. */
const madrid = (y: number, mo: number, d: number, h: number) => Date.UTC(y, mo - 1, d, h - 1, 0)

async function open(page: import('@playwright/test').Page, path: string) {
  const now = madrid(2026, 12, 10, 12) // Thu 10 Dec
  await page.clock.setFixedTime(new Date(now))
  await mockNetwork(page, now)
  await seedReturningUser(page, pkg.version, { city: 'barcelona', lang: 'es' })
  await page.addInitScript((d) => localStorage.setItem('sf.morning.v1', d), new Date(now).toDateString())
  await page.goto(path)
}

test('a free plan shows on its day as an ordinary row; paid ones never', async ({ page }) => {
  await open(page, '/ciudad/')
  await expect(page.locator('.city-day').first()).toBeVisible({ timeout: 20_000 })
  const row = await revealRow(page, 'El mercado de las luces')
  await expect(row).toContainText('Gratis · Barcelona Secreta')
  await expect(row.locator('a').first()).toHaveAttribute('href', 'https://barcelonasecreta.com/mercat-de-llum/')
  await expect(page.getByText('Espectáculo de drones')).toHaveCount(0)
})

test('in Finde, a plan that needs booking says so', async ({ page }) => {
  await open(page, '/ciudad/tu-plan')
  await expect(page.locator('.city-row', { hasText: 'La fábrica de juguetes' })).toContainText('Gratis · con reserva · Barcelona Secreta', { timeout: 20_000 })
})
