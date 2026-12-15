import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { initialLayout } from '../layout.js'

test('Activity updates stale horizontal navigation and adapts on resize', { timeout: 30000 }, async () => {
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
    const legacy = structuredClone(initialLayout)
    const activityConfig = legacy.page.windows.find(window => window.id === 'activity')
    const notesConfig = legacy.page.windows.find(window => window.id === 'notes')
    const activityLabel = activityConfig.label
    const notesLabel = notesConfig.label
    const widgetLabel = activityConfig.widgets[1].label
    activityConfig.label = 'Activity'
    notesConfig.label = 'Notes'
    activityConfig.widgets[1].label = 'Second'
    activityConfig.widgets[1].props.label = 'Second'
    for (const presentation of Object.values(activityConfig.presentation)) {
      presentation.navigation = { orientation: 'horizontal', props: { dense: true } }
    }
    // The window body is 876 px wide inside the fixed 1 px border on each side.
    activityConfig.requestedGeometry = { x: 40, y: 20, width: 878, height: 310, profile: 'desktop' }

    await page.goto(server.resolvedUrls.local[0])
    await page.getByRole('button', { name: `Minimize ${activityLabel}` }).waitFor()
    await page.evaluate(configuration => {
      globalThis.localStorage.setItem('qe-layout-designer:current', JSON.stringify(configuration))
      globalThis.localStorage.setItem('qe-layout-designer', JSON.stringify(configuration))
    }, legacy)
    await page.reload()

    const activity = page.locator('.qe-window').filter({ has: page.getByRole('button', { name: `Minimize ${activityLabel}` }) })
    const tabs = activity.getByRole('tablist')
    const handle = activity.locator('.qe-resize-right')
    const expectOrientation = async (width, orientation, direction) => {
      await activity.locator(`[role="tablist"][aria-orientation="${orientation}"]`).waitFor({ timeout: 3000 })
      assert.equal(await tabs.getAttribute('aria-orientation'), orientation)
      const body = activity.locator('.qe-window-body')
      assert.equal(await body.evaluate(element => element.getBoundingClientRect().width), width)
      assert.equal(await body.evaluate(element => globalThis.getComputedStyle(element).flexDirection), direction)
      const tabBounds = await tabs.boundingBox()
      const panelBounds = await activity.locator('.qe-window-panels').boundingBox()
      if (orientation === 'vertical') {
        assert.equal(tabBounds.x + tabBounds.width, panelBounds.x)
        assert.equal(tabBounds.y, panelBounds.y)
      } else {
        assert.equal(tabBounds.x, panelBounds.x)
        assert.equal(tabBounds.y + tabBounds.height, panelBounds.y)
      }
    }
    const resizeBy = async delta => {
      const { x, y, width, height } = await handle.boundingBox()
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      // Start the resize before settling precisely on the boundary.
      if (Math.abs(delta) < 4) await page.mouse.move(x + width / 2 + Math.sign(delta) * 8, y + height / 2)
      await page.mouse.move(x + width / 2 + delta, y + height / 2)
      await page.mouse.up()
    }

    await expectOrientation(876, 'vertical', 'row')
    await page.getByRole('button', { name: `Minimize ${notesLabel}` }).waitFor()
    await activity.getByRole('tab', { name: widgetLabel }).click()
    const increment = activity.getByRole('button', { name: `Increment ${widgetLabel} counter, currently 0` })
    await increment.click()
    await resizeBy(-397)
    await expectOrientation(479, 'horizontal', 'column')
    await resizeBy(1)
    await expectOrientation(480, 'vertical', 'row')
    await activity.getByText(/Container: (xs|sm)/).waitFor()
    await resizeBy(-1)
    await expectOrientation(479, 'horizontal', 'column')
    assert.equal(await activity.getByRole('tab', { name: widgetLabel }).getAttribute('aria-selected'), 'true')
    await activity.getByRole('button', { name: `Increment ${widgetLabel} counter, currently 1` }).waitFor()

    await page.getByRole('button', { name: 'Restore layout', exact: true }).click()
    await expectOrientation(876, 'vertical', 'row')

    delete activityConfig.presentation.desktop.navigation
    await page.evaluate(configuration => {
      globalThis.localStorage.setItem('qe-layout-designer', JSON.stringify(configuration))
    }, legacy)
    await page.getByRole('button', { name: 'Restore layout', exact: true }).click()
    await expectOrientation(876, 'vertical', 'row')
  } finally {
    await browser?.close()
    await server.close()
  }
})
