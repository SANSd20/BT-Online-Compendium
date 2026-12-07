import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { describe, expect, it } from 'vitest'

const browserExecutablePath = process.env.ATOW_BROWSER_EXECUTABLE_PATH
const screenshotRoot = process.env.ATOW_SCREENSHOT_DIR ?? join(process.env.TEMP ?? '.', 'atow-independent-b4')

const contexts = [
  { name: 'parent', sub: 'No Sub-affiliation', skillCount: 0 },
  { name: 'antallos', sub: 'Antallos', skillCount: 2 },
  { name: 'astrokaszy', sub: 'Astrokaszy', skillCount: 2 },
  { name: 'generic', sub: 'Generic', skillCount: 4, nearest: true },
  { name: 'mercenary', sub: 'Mercenary', skillCount: 1 },
  { name: 'pirate', sub: 'Pirate', skillCount: 3, nearest: true },
  { name: 'spacer', sub: 'Spacer', skillCount: 1, nearest: true },
  { name: 'tortuga', sub: 'Tortuga', skillCount: 3, tortuga: true },
] as const

const startViteServer = async (repo: string) => {
  const server = await createServer({ root: repo, server: { host: '127.0.0.1', port: 0, strictPort: true } })
  await server.listen()
  const address = server.httpServer?.address()
  if (!address || typeof address === 'string') { await server.close(); throw new Error('Vite server did not expose an assigned loopback port.') }
  return { url: `http://127.0.0.1:${address.port}`, close: () => server.close() }
}

describe('Independent player-facing Stage 0 acceptance', () => {
  it('exercises all eight contexts, atomic commitment, save feedback, and responsive layouts', async () => {
    const repo = fileURLToPath(new URL('..', import.meta.url))
    const server = await startViteServer(repo)
    const browser = await chromium.launch({ headless: true, ...(browserExecutablePath ? { executablePath: browserExecutablePath } : {}) })
    await mkdir(screenshotRoot, { recursive: true })
    try {
      for (const context of contexts) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
        const consoleErrors: string[] = []
        page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })
        await page.goto(`${server.url}/#/`, { waitUntil: 'domcontentloaded' })
        await page.getByRole('link', { name: 'Start Life Modules' }).click()
        await page.getByLabel('Character name').fill(`Independent ${context.name}`)
        await page.getByLabel('Campaign Year').fill('3059')
        await page.getByRole('button', { name: 'Next' }).click()
        await page.selectOption('#stage0-affiliation', { label: 'Independent' })
        await page.selectOption('#stage0-affiliation-language', { label: 'English' })
        await page.selectOption('#stage0-affiliation-context', { label: context.sub })
        await page.screenshot({ path: join(screenshotRoot, `independent-${context.name}-desktop.png`), fullPage: true })
        const continueButton = page.getByRole('button', { name: 'Continue' }).last()
        if (context.skillCount === 0) {
          expect(await continueButton.isEnabled()).toBe(true)
        } else {
          expect(await continueButton.isDisabled()).toBe(true)
        }
        if (context.nearest) {
          await page.selectOption('#stage0-independent-nearest-state', { index: 1 })
          await page.selectOption('#stage0-independent-language', { index: 1 })
        } else if (context.tortuga) {
          await page.selectOption('#stage0-independent-language', { index: 1 })
          expect(await page.locator('#stage0-independent-nearest-state').count()).toBe(0)
        }
        const allIndependentSelects = page.locator('select[id^="stage0-independent-"]')
        const selectCount = await allIndependentSelects.count()
        for (let index = 0; index < selectCount; index++) {
          const id = await allIndependentSelects.nth(index).getAttribute('id')
          if (id === 'stage0-independent-nearest-state' || id === 'stage0-independent-language') continue
          const skillLabel = context.tortuga ? 'melee-weapons' : ['generic', 'mercenary', 'spacer'].includes(context.name) ? 'negotiation' : 'martial-arts'
          await allIndependentSelects.nth(index).selectOption({ label: skillLabel })
        }
        expect(selectCount).toBe(context.skillCount + (context.nearest ? 2 : context.tortuga ? 1 : 0))
        expect(await continueButton.isEnabled()).toBe(true)
        await page.screenshot({ path: join(screenshotRoot, `independent-${context.name}-complete.png`), fullPage: true })
        await continueButton.click()
        try {
          await page.getByText('Early Childhood module', { exact: false }).first().waitFor({ state: 'visible', timeout: 5000 })
        } catch (error) {
          console.log(`Independent ${context.name} post-commit body:\n${await page.locator('body').innerText()}`)
          throw error
        }
        await page.getByRole('button', { name: 'Save draft' }).click()
        await page.getByText('Life Module draft saved locally.').waitFor({ state: 'visible' })
        expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('bt-online-compendium:character:')).length)).toBe(1)
        await page.getByRole('link', { name: 'Return to character creator' }).click()
        const draftCard = page.locator('li').filter({ hasText: `Independent ${context.name}` })
        try {
          await draftCard.getByRole('button', { name: 'Resume' }).click({ timeout: 5000 })
        } catch (error) {
          console.log(`Independent ${context.name} resume body:\n${await page.locator('body').innerText()}`)
          throw error
        }
        await page.getByText('Early Childhood module', { exact: false }).first().waitFor({ state: 'visible' })
        expect(consoleErrors).toEqual([])
        await page.close()
      }

      for (const [name, viewport] of [['tablet', { width: 768, height: 1024 }], ['mobile', { width: 390, height: 844 }] as const]) {
        const page = await browser.newPage({ viewport })
        await page.goto(`${server.url}/#/`, { waitUntil: 'domcontentloaded' })
        await page.getByRole('link', { name: 'Start Life Modules' }).click()
        await page.getByLabel('Character name').fill(`Independent ${name}`)
        await page.getByLabel('Campaign Year').fill('3059')
        await page.getByRole('button', { name: 'Next' }).click()
        await page.selectOption('#stage0-affiliation', { label: 'Independent' })
        await page.selectOption('#stage0-affiliation-language', { label: 'English' })
        await page.selectOption('#stage0-affiliation-context', { label: 'Generic' })
        await page.screenshot({ path: join(screenshotRoot, `independent-generic-${name}.png`), fullPage: true })
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
        await page.close()
      }

      const keyboardPage = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      await keyboardPage.goto(`${server.url}/#/`, { waitUntil: 'domcontentloaded' })
      await keyboardPage.getByRole('link', { name: 'Start Life Modules' }).click()
      await keyboardPage.getByLabel('Character name').fill('Independent keyboard')
      await keyboardPage.getByLabel('Campaign Year').fill('3059')
      await keyboardPage.getByRole('button', { name: 'Next' }).click()
      const focusIds: string[] = []
      for (let index = 0; index < 18; index++) {
        await keyboardPage.keyboard.press('Tab')
        const id = await keyboardPage.evaluate(() => document.activeElement?.id ?? '')
        if (id) focusIds.push(id)
      }
      expect(focusIds).toContain('stage0-affiliation')
      await keyboardPage.screenshot({ path: join(screenshotRoot, 'independent-keyboard-focus.png'), fullPage: true })
      await keyboardPage.close()
    } finally {
      await browser.close()
      await server.close()
    }
  }, 120000)
})
