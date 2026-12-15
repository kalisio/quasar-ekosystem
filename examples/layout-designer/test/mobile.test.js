import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium, devices } from 'playwright'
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
        userAgent: devices['Pixel 5'].userAgent,
        hasTouch: true,
        isMobile: true
      })
      try {
        await page.goto(server.resolvedUrls.local[0])
        await page.getByText(`mobile-${orientation}`, { exact: true }).waitFor()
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
        const dock = page.getByRole('group', { name: 'Minimized windows' })
        const list = page.locator('.qe-window-dock-fab .q-fab__actions--opened')
        await dock.getByRole('button', { name: 'Minimized windows (1)' }).tap()
        const restore = list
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

        // Sheets have no minimize button, dragging their handle outward minimizes them
        for (const [label, type] of [[handoff.label, 'side-sheet'], [deployments.label, 'bottom-sheet']]) {
          const sheet = page.locator(`.qe-window--${type}`)
          assert.equal(await sheet.getByRole('button', { name: `Minimize ${label}` }).count(), 0)
          const handle = sheet.locator('.qe-sheet-handle')
          // The top of the side sheet handle stays clear of the bottom sheet. Hovering waits for the
          // handle to settle after the viewport change and to receive the pointer.
          const position = type === 'side-sheet' ? { x: 8, y: 24 } : undefined
          await handle.hover({ position })
          const box = await handle.boundingBox()
          const start = position ? { x: box.x + position.x, y: box.y + position.y } : { x: box.x + box.width / 2, y: box.y + box.height / 2 }
          const { width, height } = page.viewportSize()
          await page.mouse.down()
          await page.mouse.move(type === 'side-sheet' ? width : start.x, type === 'side-sheet' ? start.y : height, { steps: 5 })
          await page.mouse.up()
          await sheet.waitFor({ state: 'hidden' })
        }
        await dock.getByRole('button', { name: 'Minimized windows (2)' }).tap()
        const handoffButton = list.getByRole('button', { name: `Restore ${handoff.label}`, exact: true })
        const deploymentsButton = list.getByRole('button', { name: `Restore ${deployments.label}`, exact: true })
        await list.waitFor()
        await list.evaluate(element => Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished)))
        const [first, second] = await Promise.all([handoffButton.boundingBox(), deploymentsButton.boundingBox()])
        const align = await list.evaluate(element => globalThis.getComputedStyle(element).alignItems)
        if (align === 'flex-end') assert.ok(Math.abs((first.x + first.width) - (second.x + second.width)) < 1)
        else if (align === 'center') assert.ok(Math.abs((first.x + first.width / 2) - (second.x + second.width / 2)) < 1)
        else assert.equal(first.x, second.x)
        const opensUp = await list.evaluate(element => element.classList.contains('q-fab__actions--up'))
        const [upper, lower] = opensUp ? [second, first] : [first, second]
        assert.ok(Math.abs(lower.y - (upper.y + upper.height) - 8) < 1)
        assert.ok(await handoffButton.locator('.qe-window-dock-label').evaluate(label => label.scrollWidth > label.clientWidth))
        const listBounds = await list.boundingBox()
        const available = await content.boundingBox()
        assert.ok(listBounds.x >= available.x && listBounds.x + listBounds.width <= available.x + available.width)
        await deploymentsButton.tap()
        await list.waitFor({ state: 'hidden' })
        await dock.getByRole('button', { name: 'Minimized windows (1)' }).tap()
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
