import { createApp, h, ref, nextTick } from 'vue'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'

describe('QeWindow', () => {
  let app, host, layout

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
    const handle = find('.qe-drag-handle')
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
    dispatch('pointerup', 100 + dx, 100 + dy)
    await nextTick()
  }

  async function mount (windows) {
    layout.configure({
      page: { windows }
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

  beforeAll(() => {
    layout = setupLayout()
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
    vi.restoreAllMocks()
  })

  describe('structure', () => {
    it('renders a window with a single widget', async () => {
      await mount([createWindow()])
      expect(findWindow()).not.toBeNull()
      expect(findWidget('widget')).not.toBeNull()
    })
    it('does not render tabs for a single widget', async () => {
      await mount([createWindow()])
      expect(find('.q-tabs')).toBeNull()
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
      expect(find('.qe-drag-handle')).toBeNull()
    })
    it('renders a drag handle for draggable floating windows', async () => {
      await mount([createWindow({
        type: 'floating',
        draggable: true
      })])
      expect(find('.qe-drag-handle')).not.toBeNull()
    })
    it('supports dragging with the default presentation type', async () => {
      await mount([createWindow({ draggable: true })])
      expect(find('.qe-drag-handle')).not.toBeNull()
    })
    it('does not render a drag handle for panes', async () => {
      await mount([createWindow({
        type: 'pane',
        draggable: true
      })])
      expect(find('.qe-drag-handle')).toBeNull()
    })
    it('does not render a drag handle for bottom sheets', async () => {
      await mount([createWindow({
        type: 'bottom-sheet',
        draggable: true
      })])
      expect(find('.qe-drag-handle')).toBeNull()
    })
    it('does not render a drag handle for side sheets', async () => {
      await mount([createWindow({
        type: 'side-sheet',
        draggable: true
      })])
      expect(find('.qe-drag-handle')).toBeNull()
    })
    it('moves a floating window', async () => {
      await mount([createWindow({
        type: 'floating',
        width: 200,
        height: 150,
        draggable: true
      })])
      await drag(-100, 80)
      expect(getGeometry()).toEqual({
        x: 500, y: 80, width: 200, height: 150
      })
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
  })
})
