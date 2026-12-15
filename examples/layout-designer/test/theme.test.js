import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium, devices } from 'playwright'
import { createServer } from 'vite'

test('theme presets style controls and windows and sticky content keeps its own appearance', { timeout: 30000 }, async () => {
  const server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    server: { host: '127.0.0.1', port: 0 }
  })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch()
    const desktopPage = await browser.newPage({ viewport: { width: 1200, height: 800 } })
    const mobilePage = await browser.newPage({
      userAgent: devices['Pixel 5'].userAgent,
      viewport: { width: 420, height: 720 }
    })
    for (const target of [desktopPage, mobilePage]) {
      target.setDefaultTimeout(5000)
      await target.goto(server.resolvedUrls.local[0])
    }
    let page = desktopPage
    const button = name => page.getByRole('button', { name, exact: true })
    const background = element => globalThis.getComputedStyle(element).backgroundColor
    const readWindows = () => page.locator('.qe-window').evaluateAll(windows => windows.map(window => {
      const style = globalThis.getComputedStyle(window)
      const title = globalThis.getComputedStyle(window.querySelector('.qe-window-titlebar'))
      return [style.backgroundColor, style.borderRadius, style.boxShadow, title.backgroundColor]
    }))

    async function chooseTheme (name) {
      const elements = button('Elements')
      await elements.click()
      await page.getByRole('combobox', { name: 'Theme', exact: true }).click()
      await page.getByRole('option', { name, exact: true }).click()
      // QSelect leaves its menu or dialog mounted during the exit transition.
      await page.locator('.q-menu, .q-dialog').first().waitFor({ state: 'detached' })
      if (name !== 'Default') {
        const toggle = page.getByRole('switch', { name: 'Release assets', exact: true }).locator('.q-toggle__inner')
        assert.equal(await toggle.evaluate(el => globalThis.getComputedStyle(el).color),
          name === 'Ocean' ? 'rgb(0, 111, 136)' : 'rgb(85, 115, 40)')
      }
      if (page === mobilePage) {
        // The modal drawer covers the toolbar. Click the exposed part of its backdrop.
        const drawer = await page.locator('.q-drawer--left').boundingBox()
        const backdrop = page.locator('.q-drawer__backdrop:visible')
        const { x, width, height } = await backdrop.boundingBox()
        const drawerRight = drawer.x + drawer.width - x
        await backdrop.click({ position: { x: (drawerRight + width) / 2, y: height / 2 } })
      } else {
        await elements.click()
      }
      await page.waitForFunction(() => {
        const button = document.querySelector('button[aria-label="Elements"]')
        const { x, y, width, height } = button.getBoundingClientRect()
        return button.getAttribute('aria-pressed') === 'false' &&
          button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      })
    }

    async function desktop () {
      page = desktopPage
      await page.getByText('desktop', { exact: true }).waitFor()
    }

    await desktop()
    const original = await readWindows()
    const originalHeader = await page.locator('.qe-header').evaluate(background)
    for (const [theme, radius] of [['Default', '0px'], ['Ocean', '12px'], ['Orchard', '8px']]) {
      await desktop()
      await chooseTheme(theme)
      for (const dark of [false, true]) {
        await desktop()
        const themeToggle = button(dark ? 'Dark' : 'Light')
        if (await themeToggle.isVisible()) await themeToggle.click()
        await page.locator(dark ? 'body.body--dark' : 'body.body--light').waitFor()
        const [pane, floating] = await readWindows()
        assert.equal(pane[1], '0px')
        assert.equal(pane[2], 'none')
        assert.equal(floating[1], radius)
        // Floating windows always cast a shadow, the package tints the title bar unless a theme does.
        assert.notEqual(floating[2], 'none')
        assert.equal(floating[3] === 'rgba(127, 127, 127, 0.1)', theme === 'Default')
        assert.equal(await page.locator('.qe-header').evaluate(background), await page.locator('.qe-footer').evaluate(background))
        await button('State Editor').click()
        await page.getByRole('textbox', { name: 'Layout state JSON' }).waitFor()
        await button('State Editor').click()
        await button('Minimize Release assets').click()
        const dock = button('Minimized windows (1)')
        assert.equal(await dock.evaluate(background), {
          Default: 'rgb(38, 57, 77)',
          Ocean: 'rgb(0, 111, 136)',
          Orchard: 'rgb(85, 115, 40)'
        }[theme])
        assert.equal(await dock.evaluate(element => globalThis.getComputedStyle(element).color), 'rgb(255, 255, 255)')
        await dock.click()
        await button('Restore Release assets').click()
        page = mobilePage
        await page.getByText('mobile-portrait', { exact: true }).waitFor()
        if (!dark) await chooseTheme(theme)
        const mobileToggle = button(dark ? 'Dark' : 'Light')
        if (await mobileToggle.isVisible()) await mobileToggle.click()
        await page.locator(dark ? 'body.body--dark' : 'body.body--light').waitFor()
        await page.locator('.qe-window--side-sheet').waitFor()
        const [, sideSheet, bottomSheet] = await readWindows()
        // Sheets round their free corners, 16px by default
        const sheetRadius = theme === 'Default' ? '16px' : radius
        assert.equal(sideSheet[1], `${sheetRadius} 0px 0px ${sheetRadius}`)
        assert.equal(bottomSheet[1], `${sheetRadius} ${sheetRadius} 0px 0px`)
        await button('Quick actions').waitFor()
        const stickyBackgrounds = await page.locator('.qe-sticky').evaluateAll(elements =>
          elements.map(element => globalThis.getComputedStyle(element).backgroundColor))
        assert.deepEqual(stickyBackgrounds, Array(5).fill('rgba(0, 0, 0, 0)'))
      }
    }
    await desktop()
    await button('Light').click()
    await chooseTheme('Default')
    assert.deepEqual(await readWindows(), original)
    assert.equal(await page.locator('.qe-header').evaluate(background), originalHeader)
  } finally {
    await browser?.close()
    await server.close()
  }
})
