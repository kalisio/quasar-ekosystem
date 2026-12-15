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
    const dock = page.getByRole('group', { name: 'Minimized windows', exact: true })
    const trigger = dock.getByRole('button', { name: /^Minimized windows/ })
    const list = page.locator('.qe-window-dock-fab .q-fab__actions--opened')
    const notifications = page.locator('.q-notification')
    const current = () => page.evaluate(() => globalThis.localStorage.getItem('qe-layout-designer:current'))
    const saved = () => page.evaluate(() => globalThis.localStorage.getItem('qe-layout-designer'))
    // The layout saves its changes after a short pause
    const waitForSave = previous => page.waitForFunction(previous => {
      return globalThis.localStorage.getItem('qe-layout-designer:current') !== previous
    }, previous)

    await page.goto(server.resolvedUrls.local[0])
    await button('Restore layout').waitFor()
    assert.equal(await button('Restore layout').isDisabled(), true)
    await dock.waitFor({ state: 'hidden' })

    await button(`Minimize ${deployments.label}`).click()
    await trigger.waitFor()
    await waitForSave(null)
    assert.equal(await saved(), null)
    assert.equal(await notifications.count(), 0)
    await page.evaluate(() => {
      const key = 'qe-layout-designer:current'
      const configuration = JSON.parse(globalThis.localStorage.getItem(key))
      configuration.header.component = 'DesignerToolbar'
      configuration.footer.component = 'ScreenStatus'
      configuration.footer.presentation.style = { backgroundColor: '#17253b' }
      configuration.drawers.left.component = 'DrawerControls'
      configuration.drawers.right.component = 'StateInspector'
      const dock = configuration.page.fabs.find(fab => fab.id === 'window-dock')
      dock.presentation.style = {
        '--qe-sticky-background': 'var(--designer-surface)',
        '--qe-window-dock-trigger-color': '#fff'
      }
      // Version 1 snapshots host the window dock and the quick actions in stickies.
      configuration.designerVersion = 1
      configuration.page.stickies.push(...configuration.page.fabs)
      delete configuration.page.fabs
      globalThis.localStorage.setItem(key, JSON.stringify(configuration))
    })
    await page.reload()
    await trigger.waitFor()
    await page.locator('.qe-fab').getByRole('button', { name: 'Quick actions', exact: true }).waitFor()
    assert.equal(await button('Quick actions').count(), 1)
    assert.equal(await page.locator('.qe-fab').filter({ has: dock }).count(), 1)
    const dockSticky = page.locator('.qe-sticky').filter({ has: dock })
    assert.equal(await dockSticky.evaluate(element => globalThis.getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)')
    assert.equal(await notifications.count(), 0)

    await button('Save layout').click()
    await notifications.getByText('Layout saved', { exact: true }).waitFor()
    assert.equal(await button('Restore layout').isEnabled(), true)
    const snapshot = await saved()
    const { header, footer, drawers, page: savedPage } = JSON.parse(snapshot)
    assert.equal(header.component, 'Header')
    assert.equal(footer.component, 'Footer')
    assert.equal(footer.presentation.style.backgroundColor, undefined)
    assert.equal(drawers.left.component, 'LeftDrawer')
    assert.equal(drawers.right.component, 'RightDrawer')
    assert.deepEqual(savedPage.fabs.find(fab => fab.id === 'window-dock').presentation.style,
      { '--qe-window-dock-trigger-color': '#fff' })
    await trigger.click()
    await list.getByRole('button', { name: `Restore ${deployments.label}` }).click()
    await dock.waitFor({ state: 'hidden' })
    await button(`Minimize ${assets.label}`).click()
    await trigger.click()
    const shortLabel = list.getByRole('button', { name: `Restore ${assets.label}` }).locator('.qe-window-dock-label')
    await shortLabel.waitFor()
    assert.equal(await shortLabel.evaluate(element => element.scrollWidth === element.clientWidth), true)
    await waitForSave(snapshot)
    assert.equal(await saved(), snapshot)

    await button('Restore layout').click()
    await notifications.getByText('Layout restored', { exact: true }).waitFor()
    await trigger.waitFor()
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
    const before = await trigger.boundingBox()
    await trigger.hover()
    const handle = dockSticky.locator('.qe-drag-handle:not(.qe-drag-handle--hidden)')
    await handle.waitFor()
    const grip = await handle.boundingBox()
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
    await page.mouse.down()
    await page.mouse.move(grip.x + grip.width / 2 - 60, grip.y + grip.height / 2 - 80)
    await page.mouse.up()
    const dragged = await trigger.boundingBox()
    assert.ok(dragged.y < before.y)
    await page.setViewportSize({ width: 300, height: 568 })
    await page.waitForFunction(() => {
      const sticky = document.querySelector('.qe-window-dock-fab').closest('.qe-sticky').getBoundingClientRect()
      const content = document.querySelector('.qe-page-content').getBoundingClientRect()
      return sticky.right <= Math.min(content.right, globalThis.innerWidth) &&
        sticky.bottom <= Math.min(content.bottom, globalThis.innerHeight)
    })

    const requestedGeometry = async () => JSON.parse(await current()).page.fabs
      .find(fab => fab.id === 'window-dock').requestedGeometry
    await page.waitForFunction(() => JSON.parse(globalThis.localStorage.getItem('qe-layout-designer:current')).page.fabs
      .find(fab => fab.id === 'window-dock').requestedGeometry)
    const requested = await requestedGeometry()
    const closedBounds = await trigger.boundingBox()
    await trigger.click()
    await list.waitFor()
    await page.waitForFunction(() => {
      const popup = document.querySelector('.qe-window-dock-fab .q-fab__actions--opened')
      return popup?.getBoundingClientRect().width > 0 && popup.getAnimations({ subtree: true }).length === 0
    })
    assert.deepEqual(await trigger.boundingBox(), closedBounds)
    assert.deepEqual(await requestedGeometry(), requested)
    const first = list.getByRole('button', { name: `Restore ${handoff.label}` })
    const second = list.getByRole('button', { name: `Restore ${deployments.label}` })
    const [firstBounds, secondBounds] = await Promise.all([first.boundingBox(), second.boundingBox()])
    const align = await list.evaluate(element => globalThis.getComputedStyle(element).alignItems)
    if (align === 'flex-end') assert.ok(Math.abs((firstBounds.x + firstBounds.width) - (secondBounds.x + secondBounds.width)) < 1)
    else assert.equal(firstBounds.x, secondBounds.x)
    const firstLabel = first.locator('.qe-window-dock-label')
    assert.ok(await firstLabel.evaluate(element => element.scrollWidth > element.clientWidth))
    const bounds = await list.boundingBox()
    const content = await page.locator('.qe-page-content').boundingBox()
    assert.ok(bounds.x >= content.x && bounds.x + bounds.width <= content.x + content.width)

    await trigger.evaluate(async button => {
      for (let index = 0; index < 4; index++) {
        button.click()
        await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
      }
    })
    await list.waitFor()
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
    assert.deepEqual(await trigger.boundingBox(), closedBounds)

    await trigger.click()
    await list.waitFor({ state: 'hidden' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await trigger.click()
    await list.waitFor()
    assert.equal(await list.evaluate(element => element.getAnimations({ subtree: true }).length), 0)
    await second.click()
    await list.waitFor({ state: 'hidden' })
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  } finally {
    await browser?.close()
    await server.close()
  }
})
