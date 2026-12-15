import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('the draggable FAB expands in place and runs its actions with mouse and touch', { timeout: 30000 }, async () => {
  const server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    server: { host: '127.0.0.1', port: 0 }
  })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch()
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true })
    page.setDefaultTimeout(5000)
    await page.goto(server.resolvedUrls.local[0])
    const sticky = page.locator('.designer-quick-actions-fab')
    const fab = sticky.getByRole('button', { name: 'Quick actions' })
    const theme = sticky.getByRole('button', { name: 'Toggle dark mode' })
    const elements = sticky.getByRole('button', { name: 'Toggle workspace elements' })
    const handle = sticky.getByRole('button', { name: 'Move sticky' })
    const waitForGrip = visible => page.waitForFunction(show => {
      const grip = document.querySelector('.designer-quick-actions-fab .qe-drag-handle')
      return (globalThis.getComputedStyle(grip).opacity === '1') === show
    }, visible)
    const waitForExpansion = expanded => page.waitForFunction(open => {
      const trigger = document.querySelector('.designer-quick-actions .q-fab > button')
      return trigger.getAttribute('aria-expanded') === String(open)
    }, expanded)

    await fab.waitFor()
    const initial = await fab.boundingBox()
    await waitForGrip(false)

    await page.clock.install()
    await page.clock.pauseAt(new Date(Date.now() + 1000))
    const x = initial.x + initial.width / 2
    const y = initial.y + initial.height / 2
    const opacity = () => handle.evaluate(element => globalThis.getComputedStyle(element).opacity)
    await page.mouse.move(x, y)
    await page.clock.runFor(599)
    await page.mouse.down()
    await page.clock.runFor(1)
    assert.equal(await opacity(), '0')
    await page.mouse.up()
    assert.equal(await fab.getAttribute('aria-expanded'), 'true')
    await page.clock.runFor(599)
    assert.equal(await opacity(), '0')
    await page.clock.runFor(1)
    assert.equal(await opacity(), '1')
    await page.mouse.click(x, y)
    assert.equal(await fab.getAttribute('aria-expanded'), 'false')
    await page.mouse.move(0, 0)
    await page.clock.resume()

    await fab.hover()
    await waitForGrip(true)
    assert.deepEqual(await fab.boundingBox(), initial)
    const handleBounds = await handle.boundingBox()
    await page.mouse.move(handleBounds.x + handleBounds.width / 2, handleBounds.y + handleBounds.height / 2, { steps: 30 })
    assert.equal(await handle.evaluate(element => element.matches(':hover')), true)
    await waitForGrip(true)
    await fab.click()
    await waitForExpansion(true)
    assert.deepEqual(await fab.boundingBox(), initial)
    await page.waitForFunction(() => {
      const fab = document.querySelector('.designer-quick-actions-fab')
      const actions = fab.querySelectorAll('.q-fab__actions button')
      // Actions extend past the FAB frame but stay inside the workspace content.
      const bounds = document.querySelector('.qe-page-content').getBoundingClientRect()
      return [...actions].every(action => {
        const { left, top, right, bottom } = action.getBoundingClientRect()
        return left >= bounds.left && right <= bounds.right && top >= bounds.top &&
          bottom <= bounds.bottom && action.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
      })
    })
    await theme.click()
    await waitForExpansion(false)
    await page.locator('body.body--dark').waitFor()
    assert.deepEqual(await fab.boundingBox(), initial)

    await fab.tap()
    await waitForExpansion(true)
    await elements.tap()
    await waitForExpansion(false)
    await page.getByRole('switch', { name: 'Release assets', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Elements', exact: true }).click()
    await page.getByRole('switch', { name: 'Release assets', exact: true }).waitFor({ state: 'hidden' })

    const dock = page.getByRole('group', { name: 'Minimized windows' })
    await page.getByRole('button', { name: 'Minimize Release assets', exact: true }).click()
    await dock.waitFor()
    const dockHandle = page.locator('.qe-sticky').filter({ has: dock }).getByRole('button', { name: 'Move sticky' })
    assert.equal(await dockHandle.evaluate(element => globalThis.getComputedStyle(element).opacity), '0')
    await waitForGrip(false)

    const session = await page.context().newCDPSession(page)
    async function touch (type, point) {
      await session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] })
    }
    const center = async locator => {
      const { x, y, width, height } = await locator.boundingBox()
      return { x: x + width / 2, y: y + height / 2 }
    }
    await touch('touchStart', await center(fab))
    await waitForGrip(true)
    await touch('touchCancel')
    await waitForGrip(false)
    await waitForExpansion(false)

    await touch('touchStart', await center(fab))
    await waitForGrip(true)
    await touch('touchEnd')
    const expandedBeforeDrag = await fab.getAttribute('aria-expanded')
    assert.deepEqual(await fab.boundingBox(), initial)
    const grip = await center(handle)
    await touch('touchStart', grip)
    await touch('touchMove', { x: grip.x - 140, y: grip.y - 60 })
    await handle.evaluate(element => {
      if (!element.classList.contains('qe-dragging')) throw new Error('Expected the grip to be dragging')
    })
    await waitForGrip(true)
    await touch('touchEnd')
    await waitForGrip(false)
    const moved = await fab.boundingBox()
    assert.ok(Math.abs(moved.x - (initial.x - 140)) < 1)
    assert.ok(Math.abs(moved.y - (initial.y - 60)) < 1)
    assert.equal(await fab.getAttribute('aria-expanded'), expandedBeforeDrag)
  } finally {
    await browser?.close()
    await server.close()
  }
})
