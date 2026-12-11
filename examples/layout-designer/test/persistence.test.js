import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { initialLayout } from '../layout.js'

test('the designer keeps the current layout separate from the saved snapshot', { timeout: 30000 }, async () => {
  const server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    server: { host: '127.0.0.1', port: 0 }
  })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch()
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
    const button = name => page.getByRole('button', { name, exact: true })
    const [assets, handoff, deployments] = initialLayout.page.windows
    const dock = page.getByRole('group', { name: 'Minimized windows' })
    const notifications = page.locator('.q-notification')
    const current = () => page.evaluate(() => globalThis.localStorage.getItem('qe-layout-designer:current'))
    const saved = () => page.evaluate(() => globalThis.localStorage.getItem('qe-layout-designer'))

    await page.goto(server.resolvedUrls.local[0])
    await button('Restore layout').waitFor()
    assert.equal(await button('Restore layout').isDisabled(), true)
    await dock.waitFor({ state: 'hidden' })

    await button(`Minimize ${deployments.label}`).click()
    await dock.getByRole('button', { name: `Restore ${deployments.label}` }).waitFor()
    assert.equal(await saved(), null)
    assert.equal(await notifications.count(), 0)
    await page.evaluate(() => {
      const key = 'qe-layout-designer:current'
      const configuration = JSON.parse(globalThis.localStorage.getItem(key))
      configuration.header.component = 'DesignerToolbar'
      configuration.footer.component = 'ScreenStatus'
      configuration.drawers.left.component = 'DrawerControls'
      configuration.drawers.right.component = 'StateInspector'
      globalThis.localStorage.setItem(key, JSON.stringify(configuration))
    })
    await page.reload()
    await dock.getByRole('button', { name: `Restore ${deployments.label}` }).waitFor()
    assert.equal(await notifications.count(), 0)

    await button('Save layout').click()
    await notifications.getByText('Layout saved', { exact: true }).waitFor()
    assert.equal(await button('Restore layout').isEnabled(), true)
    const snapshot = await saved()
    const { header, footer, drawers } = JSON.parse(snapshot)
    assert.equal(header.component, 'Header')
    assert.equal(footer.component, 'Footer')
    assert.equal(drawers.left.component, 'LeftDrawer')
    assert.equal(drawers.right.component, 'RightDrawer')
    await button(`Restore ${deployments.label}`).click()
    await dock.waitFor({ state: 'hidden' })
    await button(`Minimize ${assets.label}`).click()
    const shortLabel = dock.getByRole('button', { name: `Restore ${assets.label}` }).locator('.qe-window-dock-label')
    await shortLabel.waitFor()
    assert.equal(await shortLabel.evaluate(element => element.scrollWidth === element.clientWidth), true)
    assert.notEqual(await current(), snapshot)
    assert.equal(await saved(), snapshot)

    await button('Restore layout').click()
    await notifications.getByText('Layout restored', { exact: true }).waitFor()
    await dock.getByRole('button', { name: `Restore ${deployments.label}` }).waitFor()
    assert.equal(await current(), snapshot)

    await button('Reset layout').click()
    await dock.waitFor({ state: 'hidden' })
    assert.equal(await saved(), snapshot)
    await page.reload()
    await button(`Minimize ${deployments.label}`).waitFor()
    assert.equal(await dock.isVisible(), false)
    assert.equal(await button('Restore layout').isEnabled(), true)
    assert.equal(await notifications.count(), 0)

    await button(`Minimize ${deployments.label}`).click()
    await button(`Minimize ${handoff.label}`).click()
    const first = dock.getByRole('button', { name: `Restore ${handoff.label}` })
    const second = dock.getByRole('button', { name: `Restore ${deployments.label}` })
    await page.waitForFunction(() => {
      const dock = document.querySelector('.qe-window-dock')
      return parseFloat(dock.style.getPropertyValue('--qe-window-dock-width')) > 240
    })
    const horizontal = await dock.boundingBox()
    assert.ok(horizontal.width <= (await page.locator('.qe-page-content').boundingBox()).width)
    assert.equal((await first.boundingBox()).y, (await second.boundingBox()).y)
    const nominal = await dock.evaluate(element => parseFloat(element.style.getPropertyValue('--qe-window-dock-width')))
    assert.equal((await first.boundingBox()).width, nominal)
    const sticky = page.locator('.qe-sticky').filter({ has: dock })
    const grip = await sticky.locator('.qe-drag-handle').boundingBox()
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
    await page.mouse.down()
    await page.mouse.move(grip.x + grip.width / 2 - 60, grip.y + grip.height / 2 - 80)
    await page.mouse.up()
    const dragged = await sticky.boundingBox()
    assert.ok(dragged.y < horizontal.y)
    await page.setViewportSize({ width: 300, height: 568 })
    await page.locator('.qe-window-dock--vertical').waitFor()
    await page.waitForFunction(() => document.querySelector('.qe-window-dock').getBoundingClientRect().width === 180)
    assert.equal((await first.boundingBox()).x, (await second.boundingBox()).x)
    assert.equal((await first.boundingBox()).width, (await second.boundingBox()).width)
    const firstLabel = first.locator('.qe-window-dock-label')
    assert.equal(await firstLabel.evaluate(element => element.scrollWidth > element.clientWidth), true)
    const dockContentWidth = await dock.evaluate(element => {
      const style = globalThis.getComputedStyle(element)
      return element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    })
    assert.ok(Math.abs((await first.boundingBox()).width - dockContentWidth) < 1)
    const firstIcon = first.locator('.q-icon')
    const secondIcon = second.locator('.q-icon')
    assert.equal((await firstIcon.boundingBox()).x, (await secondIcon.boundingBox()).x)
    assert.equal((await firstLabel.boundingBox()).x, (await second.locator('.qe-window-dock-label').boundingBox()).x)
    await page.waitForFunction(() => {
      const content = document.querySelector('.qe-page-content').getBoundingClientRect()
      const dock = document.querySelector('.qe-window-dock').closest('.qe-sticky').getBoundingClientRect()
      const label = document.querySelector('.qe-window-dock-label')
      return dock.left >= content.left && dock.right <= content.right &&
        dock.top >= content.top && dock.bottom <= content.bottom && label.scrollWidth > label.clientWidth
    })
    await second.click()
    await second.waitFor({ state: 'hidden' })
  } finally {
    await browser?.close()
    await server.close()
  }
})
