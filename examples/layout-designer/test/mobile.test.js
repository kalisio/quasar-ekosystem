import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { initialLayout } from '../layout.js'

test('touch minimization releases the pane track and restores widget state on small screens', { timeout: 30000 }, async () => {
  const server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    server: { host: '127.0.0.1', port: 0 }
  })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch()
    const [assets, handoff, deployments] = initialLayout.page.windows
    const widgetLabel = assets.widgets[1].label
    const cases = [
      { orientation: 'portrait', width: 320, height: 568, track: 'height', area: 'top' },
      { orientation: 'landscape', width: 400, height: 240, track: 'width', area: 'left' }
    ]

    for (const { orientation, width, height, track, area } of cases) {
      const viewport = { width, height }
      const page = await browser.newPage({
        viewport: orientation === 'portrait' ? viewport : { width: 568, height: 360 },
        hasTouch: true,
        isMobile: true
      })
      try {
        await page.goto(server.resolvedUrls.local[0])
        await page.getByText(`Mobile ${orientation}`, { exact: true }).waitFor()
        const minimize = page.getByRole('button', { name: `Minimize ${assets.label}`, exact: true })
        const pane = page.locator('.qe-window').filter({ has: minimize })
        await pane.getByRole('tab', { name: widgetLabel, exact: true }).tap()
        await pane.getByRole('button', { name: `Increment ${widgetLabel} counter, currently 0` }).tap()
        await page.setViewportSize(viewport)
        await page.waitForFunction(() => {
          const workspace = document.querySelector('.qe-page-workspace').getBoundingClientRect()
          const header = document.querySelector('.q-header').getBoundingClientRect()
          return workspace.top >= header.bottom
        })

        const workspace = page.locator('.qe-page-workspace')
        const content = page.locator('.qe-page-content')
        const occupied = await pane.boundingBox()
        const before = await content.boundingBox()
        assert.ok(before[track] < (await workspace.boundingBox())[track])
        assert.equal(await pane.evaluate(element => globalThis.getComputedStyle(element).gridArea), area)

        const { x, y, width: targetWidth, height: targetHeight } = await minimize.boundingBox()
        const point = { x: x + targetWidth / 2, y: y + targetHeight / 2 }
        assert.equal(await minimize.evaluate((element, { x, y }) => {
          return element.contains(document.elementFromPoint(x, y))
        }, point), true, `Minimize must receive the tap in ${orientation}`)
        await page.touchscreen.tap(point.x, point.y)
        const restore = page.getByRole('group', { name: 'Minimized windows' })
          .getByRole('button', { name: `Restore ${assets.label}`, exact: true })
        await restore.waitFor()
        await pane.waitFor({ state: 'hidden' })
        assert.equal((await content.boundingBox())[track], (await workspace.boundingBox())[track])

        await restore.tap()
        await pane.waitFor()
        await restore.waitFor({ state: 'hidden' })
        assert.equal((await pane.boundingBox())[track], occupied[track])
        assert.equal((await content.boundingBox())[track], before[track])
        assert.equal(await pane.evaluate(element => globalThis.getComputedStyle(element).gridArea), area)
        assert.equal(await pane.getByRole('tab', { name: widgetLabel }).getAttribute('aria-selected'), 'true')
        if (orientation === 'landscape') await page.setViewportSize({ width: 568, height: 360 })
        await pane.getByRole('button', { name: `Increment ${widgetLabel} counter, currently 1` }).waitFor()

        const dock = page.getByRole('group', { name: 'Minimized windows' })
        await page.getByRole('button', { name: `Minimize ${handoff.label}`, exact: true }).tap()
        await page.getByRole('button', { name: `Minimize ${deployments.label}`, exact: true }).tap()
        const handoffButton = dock.getByRole('button', { name: `Restore ${handoff.label}`, exact: true })
        const deploymentsButton = dock.getByRole('button', { name: `Restore ${deployments.label}`, exact: true })
        await page.waitForFunction(() => {
          const dock = document.querySelector('.qe-window-dock')
          return dock.style.getPropertyValue('--qe-window-dock-width') === '180px'
        })
        const [first, second] = await Promise.all([handoffButton.boundingBox(), deploymentsButton.boundingBox()])
        assert.equal(first.width, second.width)
        if (orientation === 'portrait') {
          assert.equal(first.x, second.x)
          assert.ok(first.y < second.y)
        } else {
          assert.ok(first.x < second.x)
          assert.equal(first.y, second.y)
        }
        assert.ok(await handoffButton.locator('.qe-window-dock-label').evaluate(label => label.scrollWidth > label.clientWidth))
        const dockBounds = await dock.boundingBox()
        const available = await content.boundingBox()
        assert.ok(dockBounds.x >= available.x && dockBounds.x + dockBounds.width <= available.x + available.width)
        await deploymentsButton.tap()
        await deploymentsButton.waitFor({ state: 'hidden' })
        await handoffButton.tap()
        await dock.waitFor({ state: 'hidden' })
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser?.close()
    await server.close()
  }
})
