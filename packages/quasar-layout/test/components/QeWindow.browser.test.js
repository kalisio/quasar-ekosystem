import { cdp, page, userEvent } from 'vitest/browser'
import { createApp, h, ref, nextTick } from 'vue'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'
import { QeWindowDock } from '../../src/components/index.js'

describe('QeWindow', () => {
  let app, host, layout
  // Application translations of the component labels
  let messages = {}

  const TestWidget = {
    props: {
      label: String
    },
    setup (props) {
      const count = ref(0)
      return () => h('button', {
        'data-testid': props.label,
        onClick: () => count.value++
      }, `${props.label}: ${count.value}`)
    }
  }

  function createWidget (id, label = id) {
    return {
      id,
      label,
      component: 'TestWidget',
      props: { label }
    }
  }

  function createWindow (presentation = {}, options = {}) {
    return {
      id: 'window',
      presentation,
      widgets: [createWidget('widget')],
      ...options
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findWidget (label) {
    return find(`[data-testid="${label}"]`)
  }

  function findWindow (label) {
    return label
      ? findWidget(label).closest('.qe-window')
      : find('.qe-window')
  }

  function getGeometry (label) {
    const rect = findWindow(label).getBoundingClientRect()
    const content = find('.qe-page-content').getBoundingClientRect()
    return {
      x: rect.left - content.left,
      y: rect.top - content.top,
      width: rect.width,
      height: rect.height
    }
  }

  function findTab (label) {
    return Array.from(host.querySelectorAll('[role="tab"]'))
      .find(tab => tab.textContent.trim() === label)
  }

  async function drag (dx, dy) {
    const handle = find('.qe-window-draggable')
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
    expect(handle.setPointerCapture).toHaveBeenCalledWith(1)
    dispatch('pointermove', 100 + dx, 100 + dy)
    await nextTick()
    const during = {
      geometry: getGeometry(),
      requested: layout.state.page.windows[0].requestedGeometry
    }
    dispatch('pointerup', 100 + dx, 100 + dy)
    await nextTick()
    return during
  }

  async function mount (windows, fabs = []) {
    await layout.configure({
      page: { windows, fabs }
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
    app.component('TestWidget', TestWidget)
    app.component('QeWindowDock', QeWindowDock)
    app.mount(host)
    await nextTick()
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().width
    }).toBeCloseTo(800)
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().height
    }).toBeCloseTo(600)
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
  }

  beforeAll(async () => {
    layout = await setupLayout()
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

  describe('structure', () => {
    it('renders the window label and icon independently of its widget', async () => {
      await mount([createWindow({}, { label: 'Window title', icon: 'info' })])
      expect(find('.qe-window-label').textContent).toBe('Window title')
      expect(find('.qe-window-title .q-icon').textContent).toBe('info')
    })
    it.each([
      ['a truncated title', 'Release handoff: outstanding decisions, approval owners and partner commitments', true],
      ['a title that fits', 'Notes', false]
    ])('shows a tooltip on %s only', async (name, label, shown) => {
      await mount([createWindow({ width: 300 }, { label })])
      await userEvent.hover(find('.qe-window-label'))
      if (shown) {
        await expect.element(page.getByRole('tooltip')).toHaveTextContent(label)
      } else {
        await new Promise(resolve => setTimeout(resolve, 300))
        expect(document.querySelector('.q-tooltip')).toBeNull()
      }
      await userEvent.unhover(find('.qe-window-label'))
    })
    it('uses the window id when no label is provided', async () => {
      await mount([createWindow()])
      expect(find('.qe-window-label').textContent).toBe('window')
      expect(find('.qe-window-title .q-icon')).toBeNull()
    })
    it('renders a window with a single widget', async () => {
      await mount([createWindow()])
      expect(findWindow()).not.toBeNull()
      expect(findWidget('widget')).not.toBeNull()
    })
    it.each(['horizontal', 'vertical', 'auto'])('does not render %s tabs for a single widget', async orientation => {
      await mount([createWindow({ navigation: { orientation } })])
      expect(find('.q-tabs')).toBeNull()
      expect(findWidget('widget')).not.toBeNull()
    })
    it('renders tabs for multiple widgets', async () => {
      await mount([createWindow({}, {
        widgets: [
          createWidget('first', 'First'),
          createWidget('second', 'Second')
        ]
      })])
      expect(host.querySelectorAll('[role="tab"]')).toHaveLength(2)
      expect(findTab('First')).toBeDefined()
      expect(findTab('Second')).toBeDefined()
    })
    it('uses the widget id when no label is provided', async () => {
      await mount([createWindow({}, {
        widgets: [
          {
            id: 'first',
            component: 'TestWidget',
            props: { label: 'First' }
          },
          createWidget('second', 'Second')
        ]
      })])
      expect(findTab('first')).toBeDefined()
      expect(findTab('Second')).toBeDefined()
    })
    it('renders an empty window', async () => {
      await mount([createWindow({}, { widgets: [] })])
      expect(findWindow()).not.toBeNull()
      expect(find('.q-tabs')).toBeNull()
      expect(find('.qe-window-widget')).toBeNull()
    })
  })

  describe('closing', () => {
    it.each(['floating', 'pane', 'bottom-sheet', 'side-sheet'])('closes a %s by default', async type => {
      await mount([createWindow({ type })])
      await page.getByRole('button', { name: 'Close window' }).click()
      expect(layout.state.page.windows[0].visible).toBe(false)
      expect(findWindow().style.display).toBe('none')
    })
    it('allows closing to be disabled on a draggable and resizable window', async () => {
      await mount([createWindow({ closable: false, draggable: true, resizable: true })])
      expect(find('[aria-label="Close window"]')).toBeNull()
      expect(find('.qe-window-grip')).not.toBeNull()
      expect(find('.qe-resize-handle')).not.toBeNull()
    })
    it('closes from the keyboard and preserves widget state when reopened', async () => {
      await mount([createWindow({ draggable: true, resizable: true })])
      findWidget('widget').click()
      const button = find('[aria-label="Close window"]')
      button.focus()
      expect(document.activeElement).toBe(button)
      await userEvent.keyboard('{Enter}')
      expect(layout.state.page.windows[0].visible).toBe(false)
      layout.show('page.windows.window')
      await nextTick()
      expect(findWidget('widget').textContent).toBe('widget: 1')
    })
  })

  describe('translations', () => {
    it('translates its controls with the application messages', async () => {
      messages = {
        en: {
          QeWindow: {
            minimize: 'Réduire',
            minimizeWindow: 'Réduire {label}',
            maximize: 'Agrandir',
            maximizeWindow: 'Agrandir {label}',
            restore: 'Restaurer',
            restoreWindow: 'Restaurer {label}',
            closeWindow: 'Fermer {label}'
          }
        }
      }
      await mount([createWindow({ minimizable: true }, { label: 'Notes' })])
      const labels = () => Array.from(host.querySelectorAll('.qe-window-controls button')).map(button => button.getAttribute('aria-label'))
      expect(labels()).toEqual(['Réduire Notes', 'Agrandir Notes', 'Fermer Notes'])
      layout.maximize('page.windows.window')
      await nextTick()
      expect(labels()).toEqual(['Réduire Notes', 'Restaurer Notes', 'Fermer Notes'])
      await userEvent.hover(find('.qe-window-control--maximize'))
      await expect.element(page.getByRole('tooltip')).toHaveTextContent('Restaurer')
    })
    it('translates the handle of a resizable sheet', async () => {
      messages = { en: { QeWindow: { resizeWindow: 'Redimensionner {label}' } } }
      await mount([createWindow({ type: 'bottom-sheet', resizable: true }, { label: 'Notes' })])
      expect(find('.qe-sheet-handle').getAttribute('aria-label')).toBe('Redimensionner Notes')
    })
  })

  describe('title-bar controls', () => {
    it.each([
      [false, false, false, []],
      [false, false, true, ['Close']],
      [false, true, false, ['Maximize']],
      [false, true, true, ['Maximize', 'Close']],
      [true, false, false, ['Minimize']],
      [true, false, true, ['Minimize', 'Close']],
      [true, true, false, ['Minimize', 'Maximize']],
      [true, true, true, ['Minimize', 'Maximize', 'Close']]
    ])('lays out controls with minimize=%s, maximize=%s, close=%s', async (minimizable, maximizable, closable, actions) => {
      await mount([createWindow({ minimizable, maximizable, closable })])
      const controls = find('.qe-window-controls')
      expect(Boolean(controls)).toBe(actions.length > 0)
      const buttons = Array.from(controls?.querySelectorAll('button') ?? [])
      expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(actions.map(action => `${action} window`))
      expect(find('.qe-window-label').textContent).toBe('window')
      expect(find('.qe-window-title-area').getBoundingClientRect().height).toBe(28)
      buttons.forEach((button, index) => {
        const bounds = button.getBoundingClientRect()
        const icon = button.querySelector('svg').getBoundingClientRect()
        expect([bounds.width, bounds.height]).toEqual([24, 24])
        expect([icon.width, icon.height]).toEqual([16, 16])
        expect(icon.left - bounds.left).toBeCloseTo(4)
        expect(icon.top - bounds.top).toBeCloseTo(4)
        if (index > 0) expect(bounds.left - buttons[index - 1].getBoundingClientRect().right).toBeCloseTo(4)
      })
    })

    it('defaults to maximize and close for floating windows', async () => {
      await mount([createWindow()])
      await expect.element(page.getByRole('button', { name: 'Maximize window' })).toBeVisible()
      await expect.element(page.getByRole('button', { name: 'Close window' })).toBeVisible()
    })
  })

  describe('minimization', () => {
    it('requires opting in to show a minimize button', async () => {
      await mount([createWindow()])
      await expect.element(page.getByRole('button', { name: 'Minimize window' })).not.toBeInTheDocument()
    })

    it('restores one window at a time from the dock and preserves pane and widget state', async () => {
      await mount([
        createWindow({ type: 'pane', width: 200, minimizable: true }, {
          id: 'pane',
          label: 'Toolbox',
          icon: 'info',
          widgets: [createWidget('tools'), createWidget('other')],
          current: 'other'
        }),
        createWindow({ minimizable: true })
      ], [{ id: 'dock', component: 'QeWindowDock', presentation: { draggable: true, dragHandle: 'always' } }])
      const content = find('.qe-page-content')
      const dock = page.getByRole('group', { name: 'Minimized windows' })
      const [pane, window] = layout.state.page.windows
      expect(content.getBoundingClientRect().width).toBe(600)
      findWidget('other').click()
      await page.getByRole('button', { name: 'Minimize Toolbox' }).click()
      await page.getByRole('button', { name: 'Minimize window' }).click()
      expect(pane.minimized).toBe(true)
      expect(window.minimized).toBe(true)
      expect(content.getBoundingClientRect().width).toBe(800)
      const frame = find('.qe-fab')
      const grip = frame.querySelector('.qe-drag-handle')
      const frameOffset = () => frame.getBoundingClientRect().left - content.getBoundingClientRect().left
      const start = frameOffset()
      await userEvent.pointer({ target: grip, keys: '[MouseLeft>]' })
      try {
        await userEvent.pointer({ target: grip, coords: { x: 10, y: 5 } })
      } finally {
        await userEvent.pointer('[/MouseLeft]')
      }
      expect(frameOffset()).toBeLessThan(start)
      await dock.getByRole('button', { name: 'Minimized windows (2)' }).click()
      const paneButton = dock.getByRole('button', { name: 'Restore Toolbox' })
      await expect.element(paneButton).toBeVisible()
      expect(find('.qe-window-dock-action .q-icon').textContent).toBe('info')
      await paneButton.click()
      expect(pane.minimized).toBe(false)
      expect(window.minimized).toBe(true)
      expect(content.getBoundingClientRect().width).toBe(600)
      expect(pane.current).toBe('other')
      expect(findWidget('other').textContent).toBe('other: 1')
      find('.qe-window-dock-fab > button').focus()
      await userEvent.keyboard('{Enter}')
      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      expect(window.minimized).toBe(false)
      await page.getByRole('button', { name: 'Close window' }).click()
      await expect.element(dock).not.toBeInTheDocument()
      expect(layout.state.page.fabs[0].visible).toBe(true)
    })
  })

  describe('presentation', () => {
    it('defaults to a floating window', async () => {
      await mount([createWindow()])
      expect(globalThis.getComputedStyle(findWindow()).position).toBe('absolute')
      expect(getGeometry()).toEqual({
        x: 400, y: 0, width: 400, height: 500
      })
    })
    it('supports a left floating window', async () => {
      await mount([createWindow({
        type: 'floating',
        placement: 'left',
        width: 200,
        height: 150
      })])
      expect(getGeometry()).toEqual({
        x: 0, y: 0, width: 200, height: 150
      })
    })
    it('supports percentage dimensions', async () => {
      await mount([createWindow({
        type: 'floating',
        width: '50%',
        height: '25%'
      })])
      expect(getGeometry()).toEqual({
        x: 400, y: 0, width: 400, height: 150
      })
    })
    it('supports a pane presentation', async () => {
      await mount([createWindow({
        type: 'pane',
        placement: 'left',
        width: 200
      })])
      expect(globalThis.getComputedStyle(findWindow()).position).not.toBe('absolute')
      expect(getGeometry()).toEqual({
        x: -200, y: 0, width: 200, height: 600
      })
    })
    it('supports a bottom sheet', async () => {
      await mount([createWindow({
        type: 'bottom-sheet',
        height: '50%'
      })])
      expect(getGeometry()).toEqual({
        x: 0, y: 300, width: 800, height: 300
      })
    })
    it('supports a left side sheet', async () => {
      await mount([createWindow({
        type: 'side-sheet',
        placement: 'left',
        width: '25%'
      })])
      expect(getGeometry()).toEqual({
        x: 0, y: 0, width: 200, height: 600
      })
    })
    it('supports a right side sheet', async () => {
      await mount([createWindow({
        type: 'side-sheet',
        placement: 'right',
        width: '25%'
      })])
      expect(getGeometry()).toEqual({
        x: 600, y: 0, width: 200, height: 600
      })
    })
    it('constrains oversized floating windows', async () => {
      await mount([createWindow({
        type: 'floating',
        width: 2000,
        height: 2000
      })])
      expect(getGeometry()).toEqual({
        x: 0, y: 0, width: 800, height: 600
      })
    })
  })

  describe('widgets', () => {
    it('uses horizontal tabs by default and shows icons or initials at the same size in vertical tabs', async () => {
      const widgets = [createWidget('first', 'First'), createWidget('second', 'Second')]
      const longLabel = 'Production release approvals and outstanding cross-team dependencies'
      await mount([
        createWindow({}, { id: 'horizontal', widgets }),
        createWindow({ navigation: { orientation: 'vertical', props: { dense: true } } }, {
          widgets: [
            { ...createWidget('icon', 'Release checks'), icon: 'info', tab: { label: 'Ignored visible label' } },
            { ...createWidget('initials', longLabel), tab: { label: '' } },
            createWidget('asset-library', '   ')
          ]
        })
      ])
      expect(find('.q-tabs--horizontal').getAttribute('aria-orientation')).toBe('horizontal')
      const vertical = find('.q-tabs--vertical')
      expect(vertical.getAttribute('aria-orientation')).toBe('vertical')
      expect(vertical.classList.contains('q-tabs--dense')).toBe(true)
      const icon = vertical.querySelector('[aria-label="Release checks"]')
      const initials = vertical.querySelector(`[aria-label="${longLabel}"]`)
      const fallback = vertical.querySelector('[aria-label="asset-library"]')
      expect(icon.querySelector('.q-tab__label')).toBeNull()
      expect(icon.querySelector('.q-tab__icon').textContent).toBe('info')
      expect(initials.querySelector('.q-tab__label').textContent).toBe('PR')
      expect(fallback.querySelector('.q-tab__label').textContent).toBe('AL')
      const size = tab => {
        const { width, height } = tab.getBoundingClientRect()
        return { width, height }
      }
      expect(size(initials)).toEqual(size(icon))
      expect(size(fallback)).toEqual(size(icon))
      const tab = page.getByRole('tab', { name: longLabel })
      await tab.hover()
      await expect.element(page.getByRole('tooltip')).toHaveTextContent(longLabel)
      await tab.click()
      await nextTick()
      expect(findWidget(longLabel)).not.toBeNull()
    })

    it('selects the first widget by default', async () => {
      await mount([createWindow({}, {
        widgets: [
          createWidget('first'),
          createWidget('second')
        ]
      })])
      expect(findWidget('first')).not.toBeNull()
      expect(findWidget('second')).toBeNull()
    })
    it('selects the configured current widget', async () => {
      await mount([createWindow({}, {
        current: 'second',
        widgets: [
          createWidget('first'),
          createWidget('second')
        ]
      })])
      expect(findWidget('first')).toBeNull()
      expect(findWidget('second')).not.toBeNull()
    })
    it('selects widgets programmatically', async () => {
      await mount([createWindow({}, {
        widgets: [
          createWidget('first'),
          createWidget('second')
        ]
      })])
      layout.setCurrent('window', 'second')
      await nextTick()
      expect(findWidget('first')).toBeNull()
      expect(findWidget('second')).not.toBeNull()
    })
    it('selects widgets through tabs', async () => {
      await mount([createWindow({}, {
        widgets: [
          createWidget('first', 'First'),
          createWidget('second', 'Second')
        ]
      })])
      findTab('Second').click()
      await expect.poll(() => layout.state.page.windows[0].current)
        .toBe('second')
      await expect.poll(() => findWidget('Second')).not.toBeNull()
    })
    it('preserves widget state when switching tabs', async () => {
      await mount([createWindow({}, {
        widgets: [
          createWidget('first'),
          createWidget('second')
        ]
      })])
      findWidget('first').click()
      await nextTick()
      expect(findWidget('first').textContent).toBe('first: 1')
      layout.setCurrent('window', 'second')
      await nextTick()
      expect(findWidget('second')).not.toBeNull()
      layout.setCurrent('window', 'first')
      await nextTick()
      expect(findWidget('first').textContent).toBe('first: 1')
    })
  })

  describe('visibility', () => {
    it('supports initially hidden windows', async () => {
      await mount([createWindow({}, { visible: false })])
      expect(globalThis.getComputedStyle(findWindow()).display).toBe('none')
    })
    it('reacts to visibility changes', async () => {
      await mount([createWindow()])
      layout.hide('page.windows.window')
      await nextTick()
      expect(globalThis.getComputedStyle(findWindow()).display).toBe('none')
      layout.show('page.windows.window')
      await nextTick()
      expect(globalThis.getComputedStyle(findWindow()).display).not.toBe('none')
    })
    it('preserves widget state when hidden', async () => {
      await mount([createWindow()])
      findWidget('widget').click()
      await nextTick()
      layout.hide('page.windows.window')
      await nextTick()
      layout.show('page.windows.window')
      await nextTick()
      expect(findWidget('widget').textContent).toBe('widget: 1')
    })
  })

  describe('dragging', () => {
    it('does not render a drag handle by default', async () => {
      await mount([createWindow()])
      expect(find('.qe-window-draggable')).toBeNull()
    })
    it('renders a drag handle for draggable floating windows', async () => {
      await mount([createWindow({
        type: 'floating',
        draggable: true
      })])
      expect(find('.qe-window-draggable')).not.toBeNull()
    })
    async function emulateTouch (enabled) {
      await cdp().send('Emulation.setTouchEmulationEnabled', { enabled, maxTouchPoints: 1 })
      expect(globalThis.matchMedia('(pointer: coarse)').matches).toBe(enabled)
    }
    const longLabel = 'Release handoff: outstanding decisions, approval owners and partner commitments'

    it('shows no grip to a mouse, which drags the window by its title', async () => {
      await mount([createWindow({ draggable: true, width: 400 }, { label: longLabel })])
      expect(find('.qe-window-title-area').classList.contains('qe-window-draggable')).toBe(true)
      expect(globalThis.getComputedStyle(find('.qe-window-grip')).display).toBe('none')
      expect(globalThis.getComputedStyle(find('.qe-window-titlebar')).paddingTop).toBe('6px')
      expect(find('.qe-window-title').getBoundingClientRect().right).toBeCloseTo(find('.qe-window-title-area').getBoundingClientRect().right, 0)
    })
    it('places the grip above the title on touch screens, and the title keeps the full width up to the controls', async () => {
      await emulateTouch(true)
      try {
        await expectTouchGrip()
      } finally {
        await emulateTouch(false)
      }
    })

    async function expectTouchGrip () {
      await mount([createWindow({ draggable: true, width: 400 }, { label: longLabel })])
      const titlebar = find('.qe-window-titlebar').getBoundingClientRect()
      const area = find('.qe-window-title-area').getBoundingClientRect()
      const grip = find('.qe-window-grip').getBoundingClientRect()
      expect(grip.bottom).toBeLessThanOrEqual(area.top)
      expect(grip.left + grip.width / 2).toBeCloseTo(titlebar.left + titlebar.width / 2, 0)
      expect(find('.qe-window-title').getBoundingClientRect().right).toBeCloseTo(area.right, 0)
      // The strip above the title belongs to the draggable area
      expect(document.elementFromPoint(grip.left + grip.width / 2, grip.top + grip.height / 2)).toBe(find('.qe-window-title-area'))
      // The controls center on the whole title bar
      const controls = find('.qe-window-controls').getBoundingClientRect()
      const bottom = titlebar.bottom - Number.parseFloat(globalThis.getComputedStyle(find('.qe-window-titlebar')).borderBottomWidth)
      expect(controls.top + controls.height / 2).toBeCloseTo((titlebar.top + bottom) / 2, 0)
    }

    it('keeps the grip of narrow windows on touch screens', async () => {
      await emulateTouch(true)
      try {
        await mount([createWindow({ draggable: true, width: 200 })])
        expect(globalThis.getComputedStyle(find('.qe-window-grip')).display).toBe('block')
      } finally {
        await emulateTouch(false)
      }
    })
    it('supports dragging with the default presentation type', async () => {
      await mount([createWindow({ draggable: true })])
      expect(find('.qe-window-draggable')).not.toBeNull()
    })
    it('does not render a drag handle for panes', async () => {
      await mount([createWindow({
        type: 'pane',
        draggable: true
      })])
      expect(find('.qe-window-draggable')).toBeNull()
    })
    it('does not render a drag handle for bottom sheets', async () => {
      await mount([createWindow({
        type: 'bottom-sheet',
        draggable: true
      })])
      expect(find('.qe-window-draggable')).toBeNull()
    })
    it('does not render a drag handle for side sheets', async () => {
      await mount([createWindow({
        type: 'side-sheet',
        draggable: true
      })])
      expect(find('.qe-window-draggable')).toBeNull()
    })
    it('moves a floating window', async () => {
      await mount([createWindow({
        type: 'floating',
        width: 200,
        height: 150,
        draggable: true
      })])
      const during = await drag(-100, 80)
      expect(getGeometry()).toEqual({
        x: 500, y: 80, width: 200, height: 150
      })
      // The window follows the pointer, and the layout gets the position once the drag ends
      expect(during).toEqual({ geometry: getGeometry(), requested: undefined })
      expect(layout.state.page.windows[0].requestedGeometry).toMatchObject({ x: 500, y: 80, profile: null })
    })
    it('constrains movement to the content area', async () => {
      await mount([createWindow({
        type: 'floating',
        width: 200,
        height: 150,
        draggable: true
      })])
      await drag(-2000, 2000)
      expect(getGeometry()).toEqual({
        x: 0, y: 450, width: 200, height: 150
      })
    })
    it('moves relative to the content area when panes are present', async () => {
      await mount([
        createWindow({
          type: 'pane',
          placement: 'left',
          width: 200
        }, {
          id: 'pane',
          widgets: [createWidget('pane')]
        }),
        createWindow({
          type: 'floating',
          width: 200,
          height: 150,
          draggable: true
        })
      ])
      await drag(-100, 80)
      expect(getGeometry('widget')).toEqual({
        x: 300, y: 80, width: 200, height: 150
      })
    })
    it('preserves position when hidden and shown again', async () => {
      await mount([createWindow({
        type: 'floating',
        width: 200,
        height: 150,
        draggable: true
      })])
      await drag(-100, 80)
      layout.hide('page.windows.window')
      await nextTick()
      layout.show('page.windows.window')
      await nextTick()
      expect(getGeometry()).toEqual({
        x: 500, y: 80, width: 200, height: 150
      })
    })
  })

  describe('focus', () => {
    it('applies the configured stacking order', async () => {
      await mount([
        createWindow({}, {
          id: 'first',
          widgets: [createWidget('first')]
        }),
        createWindow({}, {
          id: 'second',
          widgets: [createWidget('second')]
        })
      ])
      expect(globalThis.getComputedStyle(findWindow('first')).zIndex).toBe('1')
      expect(globalThis.getComputedStyle(findWindow('second')).zIndex).toBe('2')
    })
    it('reacts to programmatic focus changes', async () => {
      await mount([
        createWindow({}, {
          id: 'first',
          widgets: [createWidget('first')]
        }),
        createWindow({}, {
          id: 'second',
          widgets: [createWidget('second')]
        })
      ])
      layout.focus('page.windows.first')
      await nextTick()
      expect(globalThis.getComputedStyle(findWindow('first')).zIndex).toBe('2')
      expect(globalThis.getComputedStyle(findWindow('second')).zIndex).toBe('1')
    })
    it('focuses a window on pointer down inside a widget', async () => {
      await mount([
        createWindow({}, {
          id: 'first',
          widgets: [createWidget('first')]
        }),
        createWindow({}, {
          id: 'second',
          widgets: [createWidget('second')]
        })
      ])
      findWidget('first').dispatchEvent(new globalThis.PointerEvent('pointerdown', {
        bubbles: true,
        isPrimary: true,
        pointerId: 1,
        button: 0
      }))
      await nextTick()
      expect(globalThis.getComputedStyle(findWindow('first')).zIndex).toBe('2')
      expect(globalThis.getComputedStyle(findWindow('second')).zIndex).toBe('1')
    })
    it('raises a window when a widget receives keyboard focus', async () => {
      await mount([
        createWindow({}, { id: 'first', widgets: [createWidget('first')] }),
        createWindow({}, { id: 'second', widgets: [createWidget('second')] })
      ])
      findWidget('first').focus()
      await nextTick()
      expect(globalThis.getComputedStyle(findWindow('first')).zIndex).toBe('2')
      expect(findWindow('first').classList.contains('qe-window--focused')).toBe(true)
    })
  })

  describe('sheet resizing', () => {
    const height = () => findWindow().getBoundingClientRect().height
    const width = () => findWindow().getBoundingClientRect().width
    const requested = () => layout.state.page.windows[0].requestedGeometry
    let requestedDuring

    async function dragSheet (handle, dx, dy, end = 'pointerup') {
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
          pointerType: 'touch',
          isPrimary: true,
          button: 0,
          bubbles: true,
          clientX: x,
          clientY: y
        }))
      }
      dispatch('pointerdown', 300, 300)
      dispatch('pointermove', 300 + dx, 300 + dy)
      await nextTick()
      const during = findWindow().getBoundingClientRect()
      requestedDuring = requested()
      dispatch(end, 300 + dx, 300 + dy)
      await nextTick()
      return during
    }

    function bottomSheet (presentation = {}, options = {}) {
      return createWindow({ type: 'bottom-sheet', height: 200, resizable: true, ...presentation }, options)
    }

    it.each(['bottom-sheet', 'side-sheet'])('does not render a %s handle unless resizable', async type => {
      await mount([createWindow({ type })])
      expect(find('.qe-sheet-handle')).toBeNull()
    })
    it.each([
      ['a resizable bottom sheet', { type: 'bottom-sheet', resizable: true }, false],
      ['a bottom sheet', { type: 'bottom-sheet' }, true],
      ['a resizable side sheet', { type: 'side-sheet', resizable: true }, false],
      ['a side sheet', { type: 'side-sheet' }, true]
    ])('toggles the minimize and close buttons of %s', async (name, presentation, shown) => {
      await mount([createWindow({ minimizable: true, ...presentation })])
      expect(Boolean(find('.qe-window-controls'))).toBe(shown)
    })
    it('resizes a bottom sheet from its handle and saves its height', async () => {
      await mount([bottomSheet()])
      const handle = find('.qe-sheet-handle')
      expect(handle.tagName).toBe('BUTTON')
      expect(handle.getAttribute('aria-label')).toBe('Resize window')
      expect(handle.getAttribute('aria-keyshortcuts')).toBe('ArrowUp ArrowDown')
      await dragSheet(handle, 0, -100)
      expect(height()).toBe(300)
      // The layout gets the size once the resize ends
      expect(requestedDuring).toBeUndefined()
      expect(requested()).toEqual({ height: 300, profile: null })
    })
    it.each([
      ['right', 'left', -50],
      ['left', 'right', 50]
    ])('resizes a %s side sheet from the handle on its %s edge', async (placement, edge, dx) => {
      await mount([createWindow({ type: 'side-sheet', placement, width: 300, resizable: true })])
      const handle = find(`.qe-sheet-handle--${edge}`)
      expect(handle.getAttribute('aria-keyshortcuts')).toBe('ArrowLeft ArrowRight')
      expect(handle.getBoundingClientRect().height).toBe(findWindow().clientHeight)
      // The handle sits in a gutter along the free edge, beside the content
      const gutter = globalThis.getComputedStyle(findWindow())[`padding${edge === 'left' ? 'Left' : 'Right'}`]
      expect(gutter).toBe('16px')
      await dragSheet(handle, dx, 0)
      expect(width()).toBe(350)
      expect(requested()).toEqual({ width: 350, profile: null })
    })
    it('limits a sheet that cannot be dismissed to its minimum size and the content area', async () => {
      await mount([bottomSheet({ closable: false, minHeight: 120 })])
      const content = find('.qe-page-content').getBoundingClientRect()
      const during = await dragSheet(find('.qe-sheet-handle'), 0, 150)
      expect(during.height).toBe(120)
      expect(height()).toBe(120)
      await dragSheet(find('.qe-sheet-handle'), 0, -1000)
      expect(height()).toBe(content.height)
    })
    it('minimizes a sheet released below its minimum size and brings it back at its previous size', async () => {
      await mount([bottomSheet({ minimizable: true })])
      await dragSheet(find('.qe-sheet-handle'), 0, -50)
      expect(height()).toBe(250)
      const during = await dragSheet(find('.qe-sheet-handle'), 0, 200)
      expect(during.height).toBe(50)
      expect(layout.state.page.windows[0].minimized).toBe(true)
      expect(requested()).toEqual({ height: 250, profile: null })
      layout.restore('page.windows.window')
      await nextTick()
      expect(height()).toBe(250)
    })
    it('closes a sheet released below its minimum size when it cannot be minimized', async () => {
      await mount([bottomSheet()])
      await dragSheet(find('.qe-sheet-handle'), 0, 150)
      expect(layout.state.page.windows[0].visible).toBe(false)
      expect(requested()).toBeUndefined()
    })
    it('keeps a sheet at its minimum size when the gesture is cancelled', async () => {
      await mount([bottomSheet()])
      await dragSheet(find('.qe-sheet-handle'), 0, 150, 'pointercancel')
      expect(layout.state.page.windows[0].visible).toBe(true)
      expect(height()).toBe(80)
    })
    it('resizes a bottom sheet with the arrow keys', async () => {
      await mount([bottomSheet()])
      find('.qe-sheet-handle').focus()
      await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}')
      expect(height()).toBe(210)
    })
    it('keeps floating geometry and sheet sizes apart', async () => {
      await mount([bottomSheet({}, { requestedGeometry: { x: 10, y: 20, width: 300, height: 400 } })])
      expect(height()).toBe(200)
      await layout.configure({
        page: { windows: [createWindow({}, { requestedGeometry: { height: 300 } })] }
      })
      await nextTick()
      expect(height()).toBe(500)
    })
  })

  describe('active window', () => {
    const borderColor = label => globalThis.getComputedStyle(findWindow(label)).borderTopColor
    const focused = () => Array.from(host.querySelectorAll('.qe-window--focused'))
      .map(element => element.querySelector('[data-testid]').dataset.testid)

    function createWindows () {
      return ['first', 'second', 'third'].map(id => createWindow({ minimizable: true }, { id, widgets: [createWidget(id)] }))
    }

    it('marks the displayed window raised last', async () => {
      await mount(createWindows())
      expect(focused()).toEqual(['third'])
      layout.focus('page.windows.first')
      await nextTick()
      expect(focused()).toEqual(['first'])
    })
    it.each(['hide', 'minimize'])('passes to the next window raised when the active one is %sd', async operation => {
      await mount(createWindows())
      layout[operation]('page.windows.third')
      await nextTick()
      expect(focused()).toEqual(['second'])
    })
    it('stays on the window when a FAB is raised above it', async () => {
      await mount(createWindows(), [{ id: 'fab', component: 'TestWidget', props: { label: 'fab' } }])
      layout.focus('page.windows.first')
      layout.focus('page.fabs.fab')
      await nextTick()
      expect(focused()).toEqual(['first'])
    })
    it('uses the primary color by default and the focus border variable when set', async () => {
      await mount(createWindows())
      expect(borderColor('third')).toBe('rgb(25, 118, 210)')
      expect(borderColor('first')).toBe('rgba(127, 127, 127, 0.3)')
      host.style.setProperty('--qe-window-focus-border-color', 'rgb(255, 0, 0)')
      expect(borderColor('third')).toBe('rgb(255, 0, 0)')
      expect(findWindow('third').getBoundingClientRect().width).toBe(findWindow('first').getBoundingClientRect().width)
    })
  })
})
