import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { describe, expect, it } from 'vitest'

const browserExecutablePath = process.env.ATOW_BROWSER_EXECUTABLE_PATH

async function startServer(root: string) {
  const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, strictPort: true } })
  await server.listen()
  const address = server.httpServer?.address()
  if (!address || typeof address === 'string') throw new Error('Clan selector server did not expose a port.')
  return { url: `http://127.0.0.1:${address.port}`, close: () => server.close() }
}

describe('CL0-E3 isolated Clan selector browser integration', () => {
  it('mounts behind the development-only boundary and keeps Clan Continue disabled', async () => {
    const server = await startServer(process.cwd())
    const browser = await chromium.launch({ headless: true, ...(browserExecutablePath ? { executablePath: browserExecutablePath } : {}) })
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
      await page.goto(`${server.url}/?clanSelectors=isolated#/life-modules`, { waitUntil: 'networkidle' })
      await page.getByLabel('Character name').fill('CL0-E3 browser draft')
      await page.getByLabel('Campaign Year').fill('3059')
      await page.getByRole('button', { name: 'Next' }).click()
      await page.getByTestId('clan-stage0-selectors').waitFor({ state: 'visible' })
      const parent = page.getByLabel('Parent affiliation')
      await parent.selectOption('invading-clan')
      expect(await page.getByLabel('Individual Clan').locator('option').allTextContents()).toContain('Diamond Shark')
      await page.getByLabel('Individual Clan').selectOption('snow-raven')
      await page.getByLabel('Primary caste').selectOption('warrior')
      await page.getByLabel('Warrior sub-caste').selectOption('aerospace-warrior')
      await page.getByLabel('Phenotype').selectOption('phenotype.aerospace')
      expect(await page.getByRole('status').filter({ hasText: 'Explicit Trueborn or Freeborn birth origin is required.' }).count()).toBeGreaterThan(0)
      expect(await page.getByRole('button', { name: 'Continue' }).last().isDisabled()).toBe(true)
      await page.getByLabel('Primary caste').selectOption('scientist')
      expect(await page.getByLabel('Warrior sub-caste').count()).toBe(0)
      expect(await page.getByLabel('Phenotype').isEnabled()).toBe(true)
      await page.getByLabel('Phenotype').selectOption('phenotype.normal-human')
      expect(await page.getByRole('button', { name: 'Continue' }).last().isDisabled()).toBe(true)
      await page.keyboard.press('Tab')
      expect(await page.locator(':focus').count()).toBe(1)
      await page.setViewportSize({ width: 600, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    } finally {
      await browser.close()
      await server.close()
    }
  }, 120000)

  it('does not expose the selector in the normal production configuration', async () => {
    const server = await startServer(process.cwd())
    const browser = await chromium.launch({ headless: true, ...(browserExecutablePath ? { executablePath: browserExecutablePath } : {}) })
    try {
      const page = await browser.newPage()
      await page.goto(`${server.url}/#/`, { waitUntil: 'networkidle' })
      expect(await page.getByTestId('clan-stage0-selectors').count()).toBe(0)
      expect(await page.getByText('Start Life Modules').count()).toBeGreaterThan(0)
    } finally {
      await browser.close()
      await server.close()
    }
  }, 120000)
})
