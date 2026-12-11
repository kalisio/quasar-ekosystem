import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('theme presets style Quasar controls and layout windows, and Default restores both', { timeout: 30000 }, async () => {
  const server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    server: { host: '127.0.0.1', port: 0 }
  })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch()
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
    page.setDefaultTimeout(5000)
    await page.goto(server.resolvedUrls.local[0])
    await page.getByRole('button', { name: 'Elements', exact: true }).click()

    const toggle = page.getByRole('switch', { name: 'Release assets', exact: true }).locator('.q-toggle__inner')
    const window = page.locator('.qe-window').filter({ has: page.getByRole('button', { name: 'Minimize Release assets', exact: true }) })
    const titlebar = window.locator('.qe-window-titlebar')

    const readAppearance = async () => ({
      primary: await toggle.evaluate(element => globalThis.getComputedStyle(element).color),
      titlebar: await titlebar.evaluate(element => globalThis.getComputedStyle(element).backgroundColor),
      radius: await window.evaluate(element => globalThis.getComputedStyle(element).borderTopLeftRadius)
    })

    const choose = async name => {
      await page.getByRole('combobox', { name: 'Theme', exact: true }).click()
      await page.getByRole('option', { name, exact: true }).click()
    }

    const original = await readAppearance()
    await choose('Ocean')
    assert.deepEqual(await readAppearance(), {
      primary: 'rgb(0, 111, 136)',
      titlebar: 'rgb(214, 241, 248)',
      radius: '12px'
    })
    await choose('Orchard')
    assert.deepEqual(await readAppearance(), {
      primary: 'rgb(85, 115, 40)',
      titlebar: 'rgb(232, 239, 216)',
      radius: '4px'
    })
    await choose('Default')
    assert.deepEqual(await readAppearance(), original)
  } finally {
    await browser?.close()
    await server.close()
  }
})
