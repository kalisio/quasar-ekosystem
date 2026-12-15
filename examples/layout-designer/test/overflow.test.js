import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium, devices } from 'playwright'
import { createServer } from 'vite'
import { initialLayout } from '../layout.js'

async function assertEllipsis (locator) {
  const { clientWidth, scrollWidth, textOverflow } = await locator.evaluate(element => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
    textOverflow: globalThis.getComputedStyle(element).textOverflow
  }))
  assert.ok(clientWidth > 0 && scrollWidth > clientWidth, `Expected text width ${scrollWidth} to exceed visible width ${clientWidth}`)
  assert.equal(textOverflow, 'ellipsis')
}

test('realistic labels fit the Designer during resize, maximize and minimize', { timeout: 30000 }, async () => {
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
    const [toolboxConfig, notesConfig, activityConfig] = initialLayout.page.windows
    const button = name => page.getByRole('button', { name, exact: true })
    const windowFor = label => page.locator('.qe-window').filter({ has: button(`Minimize ${label}`) })
    const tooltip = label => page.getByRole('tooltip').filter({ hasText: label })
    const resizeBy = async (window, delta) => {
      const { x, y, width, height } = await window.locator('.qe-resize-right').boundingBox()
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      await page.mouse.move(x + width / 2 + delta, y + height / 2)
      await page.mouse.up()
    }

    await page.goto(server.resolvedUrls.local[0])
    const toolbox = windowFor(toolboxConfig.label)
    const toolboxTab = toolbox.getByRole('tab', { name: toolboxConfig.widgets[1].label })
    await toolboxTab.hover()
    await tooltip(toolboxConfig.widgets[1].label).waitFor()
    assert.ok((await toolbox.getByRole('tablist').boundingBox()).width <= 56)
    assert.equal(await toolboxTab.locator('.q-tab__label').textContent(), 'FU')
    const assetTab = toolbox.getByRole('tab', { name: toolboxConfig.widgets[0].label })
    assert.equal(await assetTab.locator('.q-tab__icon').count(), 1)
    assert.equal((await assetTab.boundingBox()).height, (await toolboxTab.boundingBox()).height)

    const activity = windowFor(activityConfig.label)
    const historyLabel = activityConfig.widgets.at(-1).label
    const historyIcon = activity.getByRole('tab', { name: historyLabel }).locator('.q-tab__icon')
    const originalTabIcon = await historyIcon.boundingBox()
    await resizeBy(activity, -250)
    const tabs = activity.locator('.q-tabs--horizontal')
    await tabs.waitFor()
    const tabContent = tabs.locator('.q-tabs__content')
    assert.ok(await tabContent.evaluate(element => element.scrollWidth > element.clientWidth))
    const overview = tabs.getByRole('tab', { name: activityConfig.widgets[0].label })
    const history = tabs.getByRole('tab', { name: historyLabel })
    const resizedTabIcon = await historyIcon.boundingBox()
    assert.deepEqual([resizedTabIcon.width, resizedTabIcon.height], [originalTabIcon.width, originalTabIcon.height])
    await overview.focus()
    await page.keyboard.press('End')
    assert.equal(await history.evaluate(element => element === document.activeElement), true)
    assert.ok(await tabContent.evaluate(element => element.scrollLeft > 0))
    await assertEllipsis(history.locator('.q-tab__label'))
    await history.hover()
    await tooltip(historyLabel).waitFor()

    const notes = windowFor(notesConfig.label)
    const title = notes.locator('.qe-window-label')
    await title.click()
    const titleIcon = notes.locator('.qe-window-title .q-icon')
    const originalIcon = await titleIcon.boundingBox()
    const controls = notes.locator('.qe-window-controls button')
    const assertTitleBarFits = async () => {
      const bar = await notes.locator('.qe-window-titlebar').boundingBox()
      const icon = await titleIcon.boundingBox()
      assert.deepEqual([icon.width, icon.height], [originalIcon.width, originalIcon.height])
      for (const control of await controls.all()) {
        const { x, y, width, height } = await control.boundingBox()
        assert.deepEqual([width, height], [24, 24])
        assert.ok(x >= bar.x && x + width <= bar.x + bar.width)
        assert.ok(y >= bar.y && y + height <= bar.y + bar.height)
      }
    }
    await resizeBy(notes, -350)
    await assertEllipsis(title)
    await title.hover()
    await tooltip(notesConfig.label).waitFor()
    await assertTitleBarFits()
    await button(`Maximize ${notesConfig.label}`).click()
    await button(`Restore ${notesConfig.label}`).waitFor()
    await assertTitleBarFits()
    await button(`Minimize ${notesConfig.label}`).click()
    await page.setViewportSize({ width: 1800, height: 800 })
    await page.waitForFunction(() => document.querySelector('.qe-page-content').getBoundingClientRect().width > 1500)
    await button('Minimized windows (1)').click()
    const dockButton = page.locator('.qe-window-dock-fab .q-fab__actions--opened')
      .getByRole('button', { name: `Restore ${notesConfig.label}`, exact: true })
    assert.ok(await dockButton.locator('.qe-window-dock-label').evaluate(label => label.scrollWidth === label.clientWidth))
    assert.ok(await dockButton.locator('.q-icon').evaluate(icon => icon.offsetWidth > 0 && icon.offsetWidth === icon.offsetHeight))
    await tooltip(notesConfig.label).waitFor({ state: 'hidden' })
    // The whole label fits, so hovering shows no tooltip
    await dockButton.hover()
    await page.waitForTimeout(300)
    assert.equal(await tooltip(notesConfig.label).count(), 0)
    await dockButton.click()
    await assertTitleBarFits()

    await page.setViewportSize({ width: 420, height: 720 })
    await page.getByText('desktop', { exact: true }).waitFor()
    const mobile = await browser.newPage({
      userAgent: devices['Pixel 5'].userAgent,
      viewport: { width: 420, height: 720 }
    })
    await mobile.goto(server.resolvedUrls.local[0])
    await mobile.getByText('mobile-portrait', { exact: true }).waitFor()
    // On phones the notes window is a resizable side sheet, whose handle replaces its buttons
    const mobileNotes = mobile.locator('.qe-window').filter({
      has: mobile.getByRole('separator', { name: `Resize ${notesConfig.label}`, exact: true })
    })
    await mobile.getByRole('button', { name: `Maximize ${notesConfig.label}` }).waitFor({ state: 'hidden' })
    const tablist = mobileNotes.locator('[role="tablist"][aria-orientation="vertical"]')
    await tablist.waitFor()
    const widgetLabel = notesConfig.widgets[1].label
    const widget = tablist.getByRole('tab', { name: widgetLabel, exact: true })
    await widget.hover()
    await mobile.getByRole('tooltip').filter({ hasText: widgetLabel }).waitFor()
    await widget.click()
    await mobileNotes.getByRole('button', { name: `Increment ${widgetLabel} counter, currently 0` }).waitFor()
  } finally {
    await browser?.close()
    await server.close()
  }
})
