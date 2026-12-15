import { createApp, h, nextTick } from 'vue'
import { page, userEvent } from 'vitest/browser'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'
import { QeWindowDock } from '../../src/components/index.js'

describe('QeWindowDock', () => {
  let app, host, layout
  // Application translations of the component labels
  let messages = {}

  const TestContent = {
    props: {
      label: String
    },
    setup (props) {
      return () => h('div', props.label)
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findFrame () {
    return find('.qe-fab')
  }

  function getGeometry () {
    const rect = findFrame().getBoundingClientRect()
    const content = find('.qe-page-content').getBoundingClientRect()
    return {
      x: rect.left - content.left,
      y: rect.top - content.top,
      width: rect.width,
      height: rect.height
    }
  }

  function createDock (presentation = {}, options = {}) {
    return {
      id: 'dock',
      component: 'QeWindowDock',
      props: {},
      presentation,
      ...options
    }
  }

  function createWindow () {
    return {
      id: 'window',
      presentation: {
        type: 'floating',
        width: 200,
        height: 150,
        minimizable: true
      },
      widgets: [{
        id: 'widget',
        component: 'TestContent',
        props: { label: 'widget' }
      }]
    }
  }

  async function drag (dx, dy) {
    const handle = findFrame().querySelector('.qe-drag-handle')
    let captured = false
    vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {
      captured = true
    })
    vi.spyOn(handle, 'hasPointerCapture').mockImplementation(() => captured)
    vi.spyOn(handle, 'releasePointerCapture').mockImplementation(() => {
      captured = false
    })
    function dispatch (type, x, y) {
      handle.dispatchEvent(new globalThis.PointerEvent(type, {
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        bubbles: true,
        clientX: x,
        clientY: y
      }))
    }
    dispatch('pointerdown', 100, 100)
    dispatch('pointermove', 100 + dx, 100 + dy)
    await nextTick()
    dispatch('pointerup', 100 + dx, 100 + dy)
    await nextTick()
  }

  async function mount (fabs, windows = []) {
    await layout.configure({
      page: { fabs, windows }
    })
    app = createApp({
      setup () {
        return () => h(QLayout, {
          container: true,
          style: {
            width: '100%',
            height: '100%'
          }
        }, {
          default: () => h(QPageContainer, null, {
            default: () => h(QePage)
          })
        })
      }
    })
    app.use(Quasar)
    app.use(createTestI18n(messages))
    app.component('TestContent', TestContent)
    app.component('QeWindowDock', QeWindowDock)
    app.mount(host)
    await nextTick()
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().width
    }).toBeCloseTo(800)
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
  }

  beforeAll(async () => {
    layout = await setupLayout({ persistence: 'test-layout-dock' })
  })

  beforeEach(() => {
    host = document.createElement('div')
    host.style.width = '800px'
    host.style.height = '600px'
    document.body.appendChild(host)
  })

  afterEach(() => {
    messages = {}
    if (app) {
      app.unmount()
      app = null
    }
    host.remove()
    vi.restoreAllMocks()
  })

  it('opens above a dragged trigger and preserves its geometry', async () => {
    const requestedGeometry = { x: 40, y: 450 }
    const dock = createDock({
      draggable: true,
      style: { '--qe-window-dock-background': 'rgb(222, 230, 240)', '--qe-window-dock-color': '#234567' }
    }, {
      props: { width: 'clamp(180px, 30%, 300px)' },
      requestedGeometry
    })
    const windows = Array.from({ length: 20 }, (_, index) => ({
      ...createWindow(),
      id: `window-${index}`,
      icon: 'web_asset',
      label: `Release notes for window ${index} with a label that needs truncation`,
      minimized: true
    }))
    await mount([dock], windows)
    const trigger = page.getByRole('button', { name: 'Minimized windows (20)', exact: true })
    const popup = () => find('.qe-window-dock-fab .q-fab__actions')
    const triggerElement = find('.qe-window-dock-fab > button')
    const icon = triggerElement.querySelector('.qe-window-dock-trigger-icon')
    function expectIconCentered () {
      const outer = triggerElement.getBoundingClientRect()
      const inner = icon.getBoundingClientRect()
      expect(inner.x + inner.width / 2).toBeCloseTo(outer.x + outer.width / 2)
      expect(inner.y + inner.height / 2).toBeCloseTo(outer.y + outer.height / 2)
    }
    const initial = getGeometry()
    const badge = find('.qe-window-dock-badge')
    expect(badge.textContent).toBe('20')
    expect(badge.offsetWidth).toBe(badge.offsetHeight)
    expect(badge.getBoundingClientRect().right).toBeGreaterThan(triggerElement.getBoundingClientRect().right)
    expect(badge.getBoundingClientRect().top).toBeLessThan(triggerElement.getBoundingClientRect().top)
    expect(triggerElement.offsetWidth).toBe(48)
    expect(triggerElement.offsetHeight).toBe(48)
    expect(globalThis.getComputedStyle(triggerElement).borderRadius).toBe('10px')
    expect(globalThis.getComputedStyle(triggerElement, '::before').boxShadow).not.toBe('none')
    expect(icon.getBoundingClientRect().width).toBe(28)
    expect(icon.querySelector('path').getAttribute('d').match(/M/g)).toHaveLength(4)
    expectIconCentered()
    expect(popup().getAttribute('aria-hidden')).toBe('true')

    triggerElement.focus()
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => triggerElement.getAttribute('aria-expanded')).toBe('true')
    await expect.poll(() => popup()?.offsetWidth).toBe(240)
    expect(globalThis.getComputedStyle(popup()).backgroundColor).toBe('rgb(222, 230, 240)')
    expect(globalThis.getComputedStyle(popup()).color).toBe('rgb(35, 69, 103)')
    const bounds = popup().getBoundingClientRect()
    const content = find('.qe-page-content').getBoundingClientRect()
    expect(bounds.top).toBeGreaterThanOrEqual(content.top)
    expect(bounds.bottom).toBeCloseTo(findFrame().getBoundingClientRect().top)
    expect(triggerElement.getBoundingClientRect().top - bounds.bottom).toBeGreaterThanOrEqual(12)
    expect(popup().scrollHeight).toBeGreaterThan(popup().clientHeight)
    popup().scrollTop = -popup().scrollHeight
    expect(popup().scrollTop).toBeLessThan(0)
    popup().scrollTop = 0
    expect(getGeometry()).toEqual(initial)
    expectIconCentered()
    expect(layout.state.page.fabs[0].requestedGeometry).toEqual(requestedGeometry)
    const label = popup().querySelector('.qe-window-dock-label')
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth)
    expect(popup().querySelector('.qe-window-dock-button .q-icon')).not.toBeNull()

    await userEvent.tab()
    expect(document.activeElement).toBe(popup().querySelector('button'))
    await userEvent.keyboard('{Escape}')
    expect(popup().getAttribute('aria-hidden')).toBe('true')
    expect(document.activeElement).toBe(triggerElement)
    await trigger.click()
    await expect.poll(() => globalThis.getComputedStyle(find('.qe-drag-handle')).opacity).toBe('1')
    await page.getByRole('button', { name: 'Move sticky' }).click()
    expect(popup().getAttribute('aria-hidden')).toBe('true')
    await trigger.click()
    await page.getByRole('button', { name: `Restore ${windows[0].label}`, exact: true }).click()
    expect(layout.state.page.windows[0].minimized).toBe(false)
    expect(popup().getAttribute('aria-hidden')).toBe('true')
    expect(document.activeElement).toBe(triggerElement)
    expect(find('.q-badge').textContent).toBe('19')
    expect(getGeometry()).toEqual(initial)
    host.style.setProperty('--qe-window-dock-trigger-background', '#202020')
    host.style.setProperty('--qe-window-dock-trigger-color', '#fdfdfd')
    host.style.setProperty('--qe-window-dock-badge-background', '#101090')
    host.style.setProperty('--qe-window-dock-badge-color', '#f0f0f0')
    const launcherStyle = globalThis.getComputedStyle(triggerElement)
    const badgeStyle = globalThis.getComputedStyle(badge)
    expect(launcherStyle.backgroundColor).toBe('rgb(32, 32, 32)')
    expect(launcherStyle.color).toBe('rgb(253, 253, 253)')
    expect(badgeStyle.backgroundColor).toBe('rgb(16, 16, 144)')
    expect(badgeStyle.color).toBe('rgb(240, 240, 240)')
  })

  it.each(['left', 'right'])('fits natural widths against the %s edge and reflows on resize', async edge => {
    const dock = createDock({ position: `top-${edge}`, offset: [8, 8] })
    const windows = [
      { ...createWindow(), id: 'notes', label: 'Notes', minimized: true },
      { ...createWindow(), id: 'release', label: 'Detailed release notes '.repeat(5).trim(), minimized: true }
    ]
    await mount([dock], windows)
    host.style.width = '320px'
    const content = find('.qe-page-content')
    await expect.poll(() => content.getBoundingClientRect().width).toBe(320)
    const trigger = find('.qe-window-dock-fab > button')
    const initial = trigger.getBoundingClientRect().toJSON()
    await page.getByRole('button', { name: 'Minimized windows (2)', exact: true }).click()
    const list = find('.qe-window-dock-fab .q-fab__actions--opened')
    const [short, long] = list.querySelectorAll('button')
    const label = button => button.querySelector('.qe-window-dock-label')
    await expect.poll(() => list.getAnimations({ subtree: true }).length).toBe(0)
    function expectFits () {
      const bounds = list.getBoundingClientRect()
      const viewport = content.getBoundingClientRect()
      expect(bounds.left).toBeGreaterThanOrEqual(viewport.left)
      expect(bounds.right).toBeLessThanOrEqual(viewport.right)
      expect(bounds.top - trigger.getBoundingClientRect().bottom).toBeCloseTo(12)
      expect(long.getBoundingClientRect().top - short.getBoundingClientRect().bottom).toBeCloseTo(8)
      expect(short.getBoundingClientRect()[edge]).toBeCloseTo(long.getBoundingClientRect()[edge])
      expect(short.offsetWidth).toBeLessThan(long.offsetWidth)
      expect(label(short).scrollWidth).toBe(label(short).clientWidth)
      expect(label(long).scrollWidth).toBeGreaterThan(label(long).clientWidth)
    }
    expectFits()
    expect(trigger.getBoundingClientRect().toJSON()).toEqual(initial)
    const width = long.offsetWidth
    expect(width).toBeGreaterThan(240)
    host.style.width = '230px'
    await expect.poll(() => content.getBoundingClientRect().width).toBe(230)
    await expect.poll(() => long.offsetWidth).toBeLessThan(width)
    expectFits()
    expect(layout.state.page.fabs[0].requestedGeometry).toBeUndefined()
    await page.getByRole('button', { name: 'Restore Notes', exact: true }).click()
    expect(list.getAttribute('aria-hidden')).toBe('true')
  })

  it('centers the actions above a trigger in the middle of the workspace', async () => {
    const windows = [
      { ...createWindow(), id: 'notes', label: 'Notes', minimized: true },
      { ...createWindow(), id: 'release', label: 'Detailed release notes', minimized: true }
    ]
    await mount([createDock({ position: 'bottom' })], windows)
    await page.getByRole('button', { name: 'Minimized windows (2)', exact: true }).click()
    const list = find('.qe-window-dock-fab .q-fab__actions--up.q-fab__actions--opened')
    await expect.poll(() => list.getAnimations({ subtree: true }).length).toBe(0)
    const trigger = find('.qe-window-dock-fab > button').getBoundingClientRect()
    const middle = trigger.left + trigger.width / 2
    for (const action of list.querySelectorAll('button')) {
      const bounds = action.getBoundingClientRect()
      expect(bounds.left + bounds.width / 2).toBeCloseTo(middle, 0)
    }
    expect(list.getBoundingClientRect().bottom).toBeLessThanOrEqual(trigger.top)
  })

  it.each([
    ['left', 'right'],
    ['right', 'left']
  ])('opens horizontally from the %s edge towards the %s with icons or initials', async (edge, direction) => {
    const windows = [
      { ...createWindow(), id: 'notes', label: 'Release notes', icon: 'description', minimized: true },
      { ...createWindow(), id: 'plan', label: 'Deployment plan', minimized: true }
    ]
    await mount([createDock({ position: `bottom-${edge}`, orientation: 'horizontal' })], windows)
    await page.getByRole('button', { name: 'Minimized windows (2)', exact: true }).click()
    const list = find(`.qe-window-dock-fab .q-fab__actions--${direction}.q-fab__actions--opened`)
    expect(list).not.toBeNull()
    await expect.poll(() => list.getAnimations({ subtree: true }).length).toBe(0)
    const [notes, plan] = list.querySelectorAll('button')
    expect(notes.getAttribute('aria-label')).toBe('Restore Release notes')
    expect(notes.querySelector('.q-icon').textContent).toBe('description')
    expect(notes.textContent).not.toContain('Release notes')
    expect(plan.getAttribute('aria-label')).toBe('Restore Deployment plan')
    expect(plan.textContent.trim()).toBe('DP')
    const trigger = find('.qe-window-dock-fab > button').getBoundingClientRect()
    const bounds = list.getBoundingClientRect()
    const content = find('.qe-page-content').getBoundingClientRect()
    if (direction === 'right') expect(bounds.left).toBeGreaterThanOrEqual(trigger.right)
    else expect(bounds.right).toBeLessThanOrEqual(trigger.left)
    expect(bounds.left).toBeGreaterThanOrEqual(content.left)
    expect(bounds.right).toBeLessThanOrEqual(content.right)
  })

  it.each([
    ['a vertical dock that fits the title', {}, 'Notes', false],
    ['a vertical dock that truncates the title', {}, 'Release handoff: outstanding decisions, approval owners and partner commitments', true],
    ['a horizontal dock', { orientation: 'horizontal' }, 'Notes', true]
  ])('shows the title of a minimized window as a tooltip in %s only when needed', async (name, presentation, label, shown) => {
    await mount([createDock({ position: 'bottom-left', ...presentation })], [{ ...createWindow(), label, minimized: true }])
    await page.getByRole('button', { name: 'Minimized windows (1)', exact: true }).click()
    const list = find('.qe-window-dock-fab .q-fab__actions--opened')
    await expect.poll(() => list.getAnimations({ subtree: true }).length).toBe(0)
    await page.getByRole('button', { name: `Restore ${label}`, exact: true }).hover()
    if (shown) {
      await expect.element(page.getByRole('tooltip')).toHaveTextContent(label)
    } else {
      await new Promise(resolve => setTimeout(resolve, 300))
      expect(document.querySelector('.q-tooltip')).toBeNull()
    }
  })

  it('translates its labels with the application messages', async () => {
    messages = {
      en: {
        QeWindowDock: {
          minimizedWindows: 'Fenêtres réduites',
          minimizedWindowCount: 'Fenêtres réduites ({count})',
          restoreWindow: 'Restaurer {label}',
          empty: 'Aucune fenêtre réduite'
        }
      }
    }
    await mount([createDock({ position: 'bottom' }, { props: { hideIfEmpty: false } })], [{ ...createWindow(), label: 'Notes', minimized: true }])
    expect(find('fieldset').getAttribute('aria-label')).toBe('Fenêtres réduites')
    await page.getByRole('button', { name: 'Fenêtres réduites (1)', exact: true }).click()
    await page.getByRole('button', { name: 'Restaurer Notes', exact: true }).click()
    await expect.poll(() => find('.qe-window-dock-empty')?.textContent).toBe('Aucune fenêtre réduite')
  })

  it('resolves CSS width expressions for the action strip', async () => {
    const window = { ...createWindow(), minimized: true }
    const dock = createDock()
    await mount([dock], [window])
    const measured = () => find('.qe-window-dock-measure-target')?.getBoundingClientRect().width
    for (const [width, expected] of [
      ['240px', 240], ['15rem', 240], ['30%', 240], ['min(210px, 30%)', 210], ['max(180px, 35%)', 280]
    ]) {
      await layout.configure({ page: { fabs: [{ ...dock, props: { width } }], windows: [window] } })
      await expect.poll(measured).toBe(expected)
    }
    await layout.configure({ page: { fabs: [{ ...dock, props: { width: 156 } }], windows: [window] } })
    await nextTick()
    expect(find('.qe-window-dock-measure-target')).toBeNull()
  })

  it('hides the empty FAB frame and keeps its dragged position and stacking when shown again', async () => {
    await mount([createDock({ draggable: true, alwaysOnTop: true })], [createWindow()])
    const frame = findFrame()
    expect(frame.getClientRects()).toHaveLength(0)
    expect(find('.qe-window-dock')).toBeNull()
    expect(layout.state.page.fabs[0].visible).toBe(true)
    layout.minimize('page.windows.window')
    await nextTick()
    expect(frame.getClientRects()).toHaveLength(1)
    await drag(-100, -100)
    const displaced = getGeometry()
    layout.restore('page.windows.window')
    await nextTick()
    expect(frame.getClientRects()).toHaveLength(0)
    layout.minimize('page.windows.window')
    await expect.poll(getGeometry).toEqual(displaced)
    expect(findFrame()).toBe(frame)
    expect(Number(globalThis.getComputedStyle(frame).zIndex))
      .toBeGreaterThan(Number(globalThis.getComputedStyle(find('.qe-window')).zIndex))
    layout.hide('page.windows.window')
    await nextTick()
    expect(frame.getClientRects()).toHaveLength(0)
  })

  it('keeps the trigger and the empty state when hideIfEmpty is false', async () => {
    await mount([createDock({ draggable: true }, { props: { hideIfEmpty: false } })])
    expect(findFrame().getClientRects()).toHaveLength(1)
    expect(find('.qe-window-dock-badge').textContent).toBe('0')
    expect(find('.qe-window-dock-empty').textContent).toBe('No minimized windows')
  })

  it('restores a dragged dock from persistence', async () => {
    globalThis.localStorage.removeItem('test-layout-dock')
    try {
      const dock = createDock({ draggable: true, alwaysOnTop: true })
      const windows = [{ ...createWindow(), minimized: true }]
      await mount([dock], windows)
      const initial = getGeometry()
      await drag(-100, -100)
      const displaced = getGeometry()
      expect(displaced.x).toBe(initial.x - 100)
      expect(displaced.y).toBe(initial.y - 100)
      await layout.save()
      await layout.configure({ page: { fabs: [dock], windows } })
      await expect.poll(getGeometry).toEqual(initial)
      expect(await layout.load()).toBe(true)
      await expect.poll(getGeometry).toEqual(displaced)
    } finally {
      globalThis.localStorage.removeItem('test-layout-dock')
    }
  })
})
