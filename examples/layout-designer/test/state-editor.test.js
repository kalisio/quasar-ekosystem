import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('the state editor applies and resets drafts while tracking runtime changes', { timeout: 30000 }, async () => {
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
    const button = name => page.getByRole('button', { name, exact: true })
    const editor = page.getByRole('textbox', { name: 'Layout state JSON' })
    const apply = button('Apply')
    const reset = button('Reset')
    const elements = button('Elements')
    const toggleEditor = button('State Editor')
    const error = page.getByRole('alert')
    const readState = async () => JSON.parse(await editor.inputValue())

    await page.goto(server.resolvedUrls.local[0])
    await toggleEditor.click()
    assert.equal(await toggleEditor.getAttribute('aria-pressed'), 'true')
    await editor.waitFor()
    const toolbar = page.getByRole('group', { name: 'State Editor actions' })
    const [leftInset, rightInset] = await toolbar.evaluate(element => {
      const { left, right } = element.getBoundingClientRect()
      const [apply, , copy] = element.querySelectorAll('button')
      return [apply.getBoundingClientRect().left - left, right - copy.getBoundingClientRect().right]
    })
    assert.ok(leftInset >= 23.5)
    assert.ok(rightInset >= 23.5)
    const initial = await readState()
    assert.equal(await editor.inputValue(), JSON.stringify(initial, null, 2))
    assert.equal(initial.drawers.right.visible, true)
    assert.equal(await apply.isDisabled(), true)
    assert.equal(await reset.isDisabled(), true)

    await elements.click()
    assert.equal((await readState()).drawers.left.visible, true)
    await editor.fill('{')
    assert.equal(await apply.isEnabled(), true)
    assert.equal(await reset.isEnabled(), true)
    await apply.click()
    assert.match(await error.innerText(), /^Invalid JSON\. .+/)
    assert.equal(await editor.inputValue(), '{')

    await elements.click()
    assert.equal(await elements.getAttribute('aria-pressed'), 'false')
    assert.equal(await editor.inputValue(), '{')
    await reset.click()
    assert.equal((await readState()).drawers.left.visible, false)
    assert.equal(await error.count(), 0)
    assert.equal(await apply.isDisabled(), true)
    assert.equal(await reset.isDisabled(), true)
    await elements.click()
    assert.equal((await readState()).drawers.left.visible, true)

    await editor.fill('[]')
    await apply.click()
    assert.match(await error.innerText(), /^Could not apply layout\. Layout configuration must be a plain object/)
    assert.equal(await editor.inputValue(), '[]')

    await editor.fill(JSON.stringify({ ...initial, page: { ...initial.page, windows: [{ ...initial.page.windows[0], id: ' ' }] } }))
    await apply.click()
    assert.match(await error.innerText(), /^Could not apply layout\. Invalid layout configuration: \/page\/windows\/0\/id must match pattern/)

    initial.page.windows[0].label = 'Edited release assets'
    await editor.fill(JSON.stringify(initial))
    await apply.click()
    await button('Minimize Edited release assets').waitFor()
    assert.equal(await error.count(), 0)
    assert.equal(await editor.inputValue(), JSON.stringify(await readState(), null, 2))
    assert.equal((await readState()).page.windows[0].label, 'Edited release assets')
    assert.equal(await apply.isDisabled(), true)
    assert.equal(await reset.isDisabled(), true)
    await elements.click()
    assert.equal((await readState()).drawers.left.visible, true)
    await toggleEditor.click()
    assert.equal(await toggleEditor.getAttribute('aria-pressed'), 'false')
    await editor.waitFor({ state: 'hidden' })
  } finally {
    await browser?.close()
    await server.close()
  }
})
