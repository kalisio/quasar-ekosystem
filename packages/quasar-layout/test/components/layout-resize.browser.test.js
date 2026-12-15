import { page, userEvent } from 'vitest/browser'
import { createApp, h, nextTick } from 'vue'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import { getBreakpoint } from '../../src/runtime/breakpoint.js'
import QePage from '../../src/components/QePage.vue'

describe('layout resize', () => {
  let app, host, layout

  const TestWidget = {
    setup () {
      const breakpoint = getBreakpoint()
      return () => h('div', {
        'data-breakpoint': breakpoint.name,
        'data-width': breakpoint.width,
        'data-height': breakpoint.height
      }, 'Widget content')
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findHandle (direction) {
    return find(`.qe-resize-${direction}`)
  }

  function getGeometry () {
    const rect = find('.qe-window').getBoundingClientRect()
    const content = find('.qe-page-content').getBoundingClientRect()
    return {
      x: rect.left - content.left,
      y: rect.top - content.top,
      width: rect.width,
      height: rect.height
    }
  }

  function getPosition (element) {
    const rect = element.getBoundingClientRect()
    const workspace = find('.qe-page-workspace').getBoundingClientRect()
    return {
      x: rect.left - workspace.left + rect.width / 2,
      y: rect.top - workspace.top + rect.height / 2
    }
  }

  async function press (element) {
    const rect = element.getBoundingClientRect()
    await userEvent.pointer({
      target: element,
      coords: {
        x: rect.width / 2,
        y: rect.height / 2
      },
      keys: '[MouseLeft>]'
    })
    await nextTick()
  }

  async function move (x, y) {
    await userEvent.pointer({
      target: find('.qe-page-workspace'),
      coords: { x, y }
    })
    await nextTick()
  }

  async function release () {
    await userEvent.pointer('[/MouseLeft]')
    await nextTick()
  }

  async function interact (element, dx, dy) {
    const position = getPosition(element)
    await press(element)
    try {
      await move(position.x + dx, position.y + dy)
    } finally {
      await release()
    }
  }

  async function drag (dx, dy) {
    await interact(find('.qe-window-draggable'), dx, dy)
  }

  async function resize (direction, dx, dy) {
    await interact(findHandle(direction), dx, dy)
  }

  async function mount (
    presentation = { draggable: true, resizable: true },
    options = {},
    pageOptions = {}
  ) {
    await layout.configure({
      page: {
        ...pageOptions,
        windows: [{
          id: 'window',
          presentation: {
            type: 'floating',
            width: 200,
            height: 150,
            ...presentation
          },
          widgets: [{
            id: 'widget',
            component: 'TestWidget'
          }],
          ...options
        }]
      }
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
    app.use(createTestI18n())
    app.component('TestWidget', TestWidget)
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

  async function mountCentered (presentation = {}) {
    await mount({
      draggable: true,
      resizable: true,
      ...presentation
    })
    await drag(-250, 150)
    await expect.poll(getGeometry).toEqual({
      x: 350, y: 150, width: 200, height: 150
    })
  }

  beforeAll(async () => {
    layout = await setupLayout({ persistence: 'test-layout-resize' })
    await page.viewport(1000, 800)
  })

  beforeEach(() => {
    host = document.createElement('div')
    host.style.width = '800px'
    host.style.height = '600px'
    document.body.appendChild(host)
  })

  afterEach(() => {
    if (app) {
      app.unmount()
      app = null
    }
    host.remove()
  })

  describe('availability', () => {
    it('does not render resize handles by default', async () => {
      await mount({})
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(0)
    })
    it('renders all eight resize handles when enabled', async () => {
      await mount()
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(8)
    })
    it('supports resizing without dragging', async () => {
      await mount({ resizable: true })
      expect(find('.qe-window-draggable')).toBeNull()
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(8)
      await resize('left', -50, 0)
      expect(getGeometry()).toEqual({
        x: 550, y: 0, width: 250, height: 150
      })
    })
    it('supports dragging without resizing', async () => {
      await mount({ draggable: true })
      expect(find('.qe-window-draggable')).not.toBeNull()
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(0)
    })
    it('does not allow resizing a pane', async () => {
      await mount({
        type: 'pane',
        resizable: true
      })
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(0)
    })
    it.each([
      ['bottom-sheet', '.qe-sheet-handle'],
      ['side-sheet', '.qe-sheet-handle--left']
    ])('only resizes a %s from its free edge', async (type, selector) => {
      await mount({
        type,
        resizable: true
      })
      expect(host.querySelectorAll('.qe-resize-handle, .qe-sheet-handle')).toHaveLength(1)
      expect(find(selector)).not.toBeNull()
    })
    it('removes handles while the window is hidden', async () => {
      await mount()
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(8)
      layout.hide('page.windows.window')
      await nextTick()
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(0)
      layout.show('page.windows.window')
      await nextTick()
      expect(host.querySelectorAll('.qe-resize-handle')).toHaveLength(8)
    })
  })

  describe('handle styles', () => {
    // Handles lie inside the fixed 1 px window border.
    it.each([
      ['top', 'ns-resize', 174, 6],
      ['top-right', 'nesw-resize', 12, 12],
      ['right', 'ew-resize', 6, 124],
      ['bottom-right', 'nwse-resize', 12, 12],
      ['bottom', 'ns-resize', 174, 6],
      ['bottom-left', 'nesw-resize', 12, 12],
      ['left', 'ew-resize', 6, 124],
      ['top-left', 'nwse-resize', 12, 12]
    ])('applies the %s handle styles', async (direction, cursor, width, height) => {
      await mount()
      const handle = findHandle(direction)
      const style = globalThis.getComputedStyle(handle)
      const rect = handle.getBoundingClientRect()
      expect(style.cursor).toBe(cursor)
      expect(style.touchAction).toBe('none')
      expect(style.userSelect).toBe('none')
      expect(rect.width).toBe(width)
      expect(rect.height).toBe(height)
      expect(document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      )).toBe(handle)
    })
  })

  describe('native resizing', () => {
    it.each([
      ['top', 350, 170, 200, 130],
      ['top-right', 350, 170, 230, 130],
      ['right', 350, 150, 230, 150],
      ['bottom-right', 350, 150, 230, 170],
      ['bottom', 350, 150, 200, 170],
      ['bottom-left', 380, 150, 170, 170],
      ['left', 380, 150, 170, 150],
      ['top-left', 380, 170, 170, 130]
    ])('resizes natively from %s', async (direction, x, y, width, height) => {
      await mountCentered()
      await resize(direction, 30, 20)
      expect(getGeometry()).toEqual({
        x, y, width, height
      })
    })
    it('captures and releases the native pointer', async () => {
      await mountCentered()
      const handle = findHandle('bottom-right')
      const position = getPosition(handle)
      let pointerDown
      let pointerMove
      let gotCapture = false
      let lostCapture = false
      handle.addEventListener('pointerdown', event => {
        pointerDown = event
      })
      handle.addEventListener('pointermove', event => {
        pointerMove = event
      })
      handle.addEventListener('gotpointercapture', () => {
        gotCapture = true
      })
      handle.addEventListener('lostpointercapture', () => {
        lostCapture = true
      })
      await press(handle)
      try {
        expect(pointerDown).toBeDefined()
        expect(pointerDown.isTrusted).toBe(true)
        expect(handle.hasPointerCapture(pointerDown.pointerId)).toBe(true)
        await move(position.x + 100, position.y + 100)
        expect(gotCapture).toBe(true)
        expect(pointerMove.isTrusted).toBe(true)
        expect(pointerMove.target).toBe(handle)
        expect(getGeometry()).toEqual({
          x: 350, y: 150, width: 300, height: 250
        })
      } finally {
        await release()
      }
      expect(lostCapture).toBe(true)
      expect(handle.hasPointerCapture(pointerDown.pointerId)).toBe(false)
    })
    it('preserves geometry below the resize threshold', async () => {
      await mountCentered()
      const initial = getGeometry()
      await resize('bottom-right', 1, 1)
      expect(getGeometry()).toEqual(initial)
    })
    it('stops resizing after releasing the pointer', async () => {
      await mountCentered()
      await resize('bottom-right', 50, 40)
      const resized = getGeometry()
      await move(700, 500)
      expect(getGeometry()).toEqual(resized)
    })
  })

  describe('geometry constraints', () => {
    it('enforces default minimum dimensions', async () => {
      await mountCentered()
      await resize('top-left', 180, 130)
      expect(getGeometry()).toEqual({
        x: 450, y: 220, width: 100, height: 80
      })
    })
    it('supports custom minimum dimensions', async () => {
      await mountCentered({
        minWidth: 140,
        minHeight: 110
      })
      await resize('top-left', 180, 130)
      expect(getGeometry()).toEqual({
        x: 410, y: 190, width: 140, height: 110
      })
    })
    it('constrains resizing to the top left workspace corner', async () => {
      await mountCentered()
      await press(findHandle('top-left'))
      try {
        await move(1, 1)
        expect(getGeometry()).toEqual({
          x: 0, y: 0, width: 550, height: 300
        })
      } finally {
        await release()
      }
    })
    it('constrains resizing to the bottom right workspace corner', async () => {
      await mountCentered()
      await press(findHandle('bottom-right'))
      try {
        await move(799, 599)
        expect(getGeometry()).toEqual({
          x: 350, y: 150, width: 450, height: 450
        })
      } finally {
        await release()
      }
    })
    it('restores resized dimensions when the workspace expands', async () => {
      await mountCentered()
      await resize('bottom-right', 100, 100)
      host.style.width = '200px'
      host.style.height = '180px'
      await expect.poll(getGeometry).toEqual({
        x: 0, y: 0, width: 200, height: 180
      })
      host.style.width = '800px'
      host.style.height = '600px'
      await expect.poll(getGeometry).toEqual({
        x: 350, y: 150, width: 300, height: 250
      })
    })
  })

  describe('combined interactions', () => {
    it('changes automatic navigation at the container boundary without remounting the active widget', async () => {
      await mount({
        placement: 'left',
        resizable: true,
        navigation: { orientation: 'auto' }
      }, {
        widgets: [
          { id: 'first', component: 'TestWidget' },
          { id: 'second', label: 'Deployment history', component: 'TestWidget' }
        ]
      })
      const orientation = () => find('.qe-window-tabs').getAttribute('aria-orientation')
      const tab = () => find('.q-tab[aria-selected="true"] .q-tab__label')
      await page.getByRole('tab', { name: 'Deployment history' }).click()
      const activeWidget = find('.qe-window-widget [data-breakpoint]')
      expect(orientation()).toBe('horizontal')
      expect(tab().textContent).toBe('Deployment history')
      await resize('right', 278, 0)
      expect(getGeometry().width).toBe(478)
      expect(orientation()).toBe('horizontal')
      await resize('right', 4, 0)
      // The 1 px border on each side leaves a 480 px container.
      expect(getGeometry().width).toBe(482)
      await expect.poll(orientation).toBe('vertical')
      expect(tab().textContent).toBe('DH')
      expect(find('.qe-window-widget [data-breakpoint]')).toBe(activeWidget)
      expect(layout.state.page.windows[0].current).toBe('second')
      await resize('right', -4, 0)
      await expect.poll(orientation).toBe('horizontal')
      expect(tab().textContent).toBe('Deployment history')
      expect(find('.qe-window-widget [data-breakpoint]')).toBe(activeWidget)
    })

    it('updates the widget panel breakpoint through native window resize and maximize', async () => {
      await mount({ draggable: true, resizable: true }, {}, { component: 'TestWidget' })
      const readBreakpoint = selector => {
        const { breakpoint, width, height } = find(`${selector} [data-breakpoint]`).dataset
        return { breakpoint, width: Number(width), height: Number(height) }
      }
      const widget = () => readBreakpoint('.qe-window-widget')
      await expect.poll(() => readBreakpoint('.qe-page-content')).toEqual({ breakpoint: 'lg', width: 800, height: 600 })
      // Widget sizes exclude the fixed 1 px window border on each side.
      await expect.poll(widget).toEqual({ breakpoint: 'xs', width: 198, height: 113 })

      await drag(-250, 150)
      await resize('bottom-right', 160, 40)
      await expect.poll(widget).toEqual({ breakpoint: 'sm', width: 358, height: 153 })

      await page.getByRole('button', { name: 'Maximize window' }).click()
      await expect.poll(widget).toEqual({ breakpoint: 'lg', width: 798, height: 563 })
      await page.getByRole('button', { name: 'Restore window' }).click()
      await expect.poll(widget).toEqual({ breakpoint: 'sm', width: 358, height: 153 })
      find('.qe-window-widget').style.paddingInline = '24px'
      await expect.poll(widget).toEqual({ breakpoint: 'xs', width: 310, height: 153 })

      await layout.configure({
        page: {
          component: 'TestWidget',
          windows: [{
            id: 'pane',
            presentation: { type: 'pane', width: 210 },
            widgets: [{ id: 'widget', component: 'TestWidget' }]
          }]
        }
      })
      await expect.poll(() => readBreakpoint('.qe-page-content')).toEqual({ breakpoint: 'md', width: 590, height: 600 })
      await expect.poll(widget).toEqual({ breakpoint: 'xs', width: 208, height: 563 })
    })

    it('saves requested geometry and restores it under different workspace bounds', async () => {
      globalThis.localStorage.removeItem('test-layout-resize')
      try {
        await mountCentered()
        await resize('bottom-right', 100, 100)
        const requested = { x: 350, y: 150, width: 300, height: 250 }
        host.style.width = '200px'
        host.style.height = '180px'
        const constrained = { x: 0, y: 0, width: 200, height: 180 }
        await expect.poll(getGeometry).toEqual(constrained)
        expect(globalThis.localStorage.getItem('test-layout-resize')).toBeNull()
        await layout.save()
        const { page: savedPage } = JSON.parse(globalThis.localStorage.getItem('test-layout-resize'))
        expect(savedPage.windows[0].requestedGeometry).toMatchObject(requested)
        expect(savedPage.windows[0].presentation).toMatchObject({ width: 200, height: 150 })
        await layout.configure({})
        await nextTick()
        expect(await layout.load()).toBe(true)
        await expect.poll(getGeometry).toEqual(constrained)
        host.style.width = '800px'
        host.style.height = '600px'
        await expect.poll(getGeometry).toEqual(requested)
      } finally {
        globalThis.localStorage.removeItem('test-layout-resize')
      }
    })

    it('restores a minimized maximized window before restoring its interactive geometry', async () => {
      await mountCentered({ minimizable: true, maximizable: true })
      await resize('bottom-right', 40, 30)
      const beforeMaximize = getGeometry()
      await page.getByRole('button', { name: 'Maximize window' }).click()
      expect(getGeometry()).toEqual({ x: 0, y: 0, width: 800, height: 600 })
      expect(find('.qe-resize-handle')).toBeNull()
      expect(find('.qe-window-draggable')).toBeNull()
      await page.getByRole('button', { name: 'Minimize window' }).click()
      expect(layout.state.page.windows[0]).toMatchObject({ minimized: true, maximized: true })
      layout.restore('page.windows.window')
      await nextTick()
      expect(getGeometry()).toEqual({ x: 0, y: 0, width: 800, height: 600 })
      await page.getByRole('button', { name: 'Restore window' }).click()
      expect(getGeometry()).toEqual(beforeMaximize)
    })

    it.each(['.qe-window-draggable', '.qe-resize-bottom-right'])('interrupts interaction on %s when minimized', async selector => {
      await mountCentered({ minimizable: true })
      const target = find(selector)
      const position = getPosition(target)
      await press(target)
      try {
        await move(position.x + 30, position.y + 30)
        const beforeMinimize = getGeometry()
        layout.minimize('page.windows.window')
        await nextTick()
        expect(find('.qe-window').style.display).toBe('none')
        layout.restore('page.windows.window')
        await nextTick()
        await move(position.x + 80, position.y + 80)
        expect(getGeometry()).toEqual(beforeMinimize)
      } finally {
        await release()
      }
    })

    it('preserves resized dimensions when dragging', async () => {
      await mountCentered()
      await resize('bottom-right', 100, 100)
      await drag(-100, 50)
      expect(getGeometry()).toEqual({
        x: 250, y: 200, width: 300, height: 250
      })
    })
    it('preserves resized geometry when hidden and shown again', async () => {
      await mountCentered()
      await resize('bottom-right', 100, 100)
      const resized = getGeometry()
      layout.hide('page.windows.window')
      await nextTick()
      layout.show('page.windows.window')
      await nextTick()
      expect(getGeometry()).toEqual(resized)
    })
    it('does not mutate the configured presentation', async () => {
      await mountCentered()
      const presentation = layout.state.page.windows[0].presentation
      await resize('bottom-right', 100, 100)
      expect(getGeometry()).toEqual({
        x: 350, y: 150, width: 300, height: 250
      })
      expect(presentation.width).toBe(200)
      expect(presentation.height).toBe(150)
      expect(layout.state.page.windows[0].presentation).toBe(presentation)
    })
  })
})
