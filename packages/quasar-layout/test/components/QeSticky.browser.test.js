import { createApp, h, ref, nextTick } from 'vue'
import { page, userEvent } from 'vitest/browser'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'

describe('QeSticky', () => {
  let app, host, layout
  // Application translations of the component labels
  let messages = {}

  const TestContent = {
    props: {
      label: String,
      width: String,
      height: String
    },
    setup (props) {
      const count = ref(0)
      return () => h('div', {
        'data-testid': props.label,
        style: {
          width: props.width,
          height: props.height
        },
        onClick: () => count.value++
      }, `${props.label}: ${count.value}`)
    }
  }

  function createSticky (presentation = {}, options = {}) {
    return {
      id: 'sticky',
      component: 'TestContent',
      props: {
        label: 'sticky',
        width: '100px',
        height: '50px'
      },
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
        height: 150
      },
      widgets: [{
        id: 'widget',
        component: 'TestContent',
        props: { label: 'widget' }
      }]
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findContent (label = 'sticky') {
    return find(`[data-testid="${label}"]`)
  }

  function findSticky () {
    return find('.qe-sticky')
  }

  function getGeometry () {
    const rect = findSticky().getBoundingClientRect()
    const content = find('.qe-page-content').getBoundingClientRect()
    return {
      x: rect.left - content.left,
      y: rect.top - content.top,
      width: rect.width,
      height: rect.height
    }
  }

  function pointerDown (element) {
    element.dispatchEvent(new globalThis.PointerEvent('pointerdown', {
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      bubbles: true
    }))
  }

  async function drag (dx, dy, duringDrag = () => {}) {
    const handle = findSticky().querySelector('.qe-drag-handle')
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
    duringDrag(handle)
    dispatch('pointerup', 100 + dx, 100 + dy)
    await nextTick()
  }

  async function mount (stickies, windows = []) {
    await layout.configure({
      page: { stickies, windows }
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
    app.component('EmptyContent', { render: () => null })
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
    layout = await setupLayout({ persistence: 'test-layout-sticky' })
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
    it('renders sticky content and forwards props', async () => {
      await mount([createSticky()])
      expect(findSticky()).not.toBeNull()
      expect(findContent().textContent).toBe('sticky: 0')
      expect(findSticky().contains(findContent())).toBe(true)
      expect(getGeometry().width).toBe(100)
      expect(getGeometry().height).toBe(50)
    })
    it('does not render a drag handle by default', async () => {
      await mount([createSticky()])
      expect(find('.qe-drag-handle')).toBeNull()
    })
    it('hides a sticky and its drag handle when the hosted component renders nothing', async () => {
      await mount([createSticky({ draggable: true }, { component: 'EmptyContent', props: {} })])
      expect(find('.qe-drag-handle')).not.toBeNull()
      expect(findSticky().getClientRects()).toHaveLength(0)
      expect(layout.state.page.stickies[0].visible).toBe(true)
    })
  })

  describe('positioning', () => {
    it('defaults to the bottom right corner', async () => {
      await mount([createSticky()])
      expect(getGeometry()).toEqual({
        x: 700, y: 550, width: 100, height: 50
      })
    })
    it.each([
      ['top-left', 10, 15],
      ['top', 350, 15],
      ['top-right', 690, 15],
      ['left', 10, 275],
      ['center', 350, 275],
      ['right', 690, 275],
      ['bottom-left', 10, 535],
      ['bottom', 350, 535],
      ['bottom-right', 690, 535]
    ])('supports the %s position', async (position, x, y) => {
      await mount([createSticky({
        position,
        offset: [10, 15]
      })])
      expect(getGeometry()).toEqual({
        x, y, width: 100, height: 50
      })
    })
  })

  describe('expansion', () => {
    it.each([
      ['top', 10, 15],
      ['bottom', 10, 535]
    ])('expands horizontally at the %s position', async (position, x, y) => {
      await mount([createSticky({
        position,
        offset: [10, 15],
        expand: true
      })])
      expect(getGeometry()).toEqual({
        x, y, width: 780, height: 50
      })
    })
    it.each([
      ['left', 10, 15],
      ['right', 690, 15]
    ])('expands vertically at the %s position', async (position, x, y) => {
      await mount([createSticky({
        position,
        offset: [10, 15],
        expand: true
      })])
      expect(getGeometry()).toEqual({
        x, y, width: 100, height: 570
      })
    })
  })

  describe('constraints', () => {
    it('constrains oversized sticky content', async () => {
      await mount([createSticky({
        position: 'bottom-right',
        offset: [10, 15]
      }, {
        props: {
          label: 'sticky',
          width: '2000px',
          height: '2000px'
        }
      })])
      expect(getGeometry()).toEqual({
        x: 10, y: 15, width: 780, height: 570
      })
      expect(findSticky().scrollWidth).toBeGreaterThan(findSticky().clientWidth)
      expect(findSticky().scrollHeight).toBeGreaterThan(findSticky().clientHeight)
    })
    it('restores natural dimensions when the workspace expands', async () => {
      await mount([createSticky({
        position: 'bottom-right',
        offset: [10, 15]
      }, {
        props: {
          label: 'sticky',
          width: '300px',
          height: '200px'
        }
      })])
      expect(getGeometry()).toEqual({
        x: 490, y: 385, width: 300, height: 200
      })
      host.style.width = '200px'
      host.style.height = '150px'
      await expect.poll(getGeometry).toEqual({
        x: 10, y: 15, width: 180, height: 120
      })
      host.style.width = '800px'
      host.style.height = '600px'
      await expect.poll(getGeometry).toEqual({
        x: 490, y: 385, width: 300, height: 200
      })
    })
  })

  describe('offset constraints', () => {
    it('constrains negative offsets to zero', async () => {
      await mount([createSticky({
        position: 'bottom-right',
        offset: [-100, -100]
      })])
      expect(getGeometry()).toEqual({
        x: 700, y: 550, width: 100, height: 50
      })
    })
    it('constrains excessive horizontal offsets', async () => {
      await mount([createSticky({
        position: 'bottom-right',
        offset: [1000, 15]
      })])
      expect(getGeometry()).toEqual({
        x: 400, y: 535, width: 0, height: 50
      })
    })
    it('constrains excessive vertical offsets', async () => {
      await mount([createSticky({
        position: 'bottom-right',
        offset: [10, 1000]
      })])
      expect(getGeometry()).toEqual({
        x: 690, y: 300, width: 100, height: 0
      })
    })
    it('constrains excessive offsets for a top left sticky', async () => {
      await mount([createSticky({
        position: 'top-left',
        offset: [1000, 1000]
      })])
      expect(getGeometry()).toEqual({
        x: 400, y: 300, width: 0, height: 0
      })
    })
    it('constrains excessive offsets for a centered sticky', async () => {
      await mount([createSticky({
        position: 'center',
        offset: [1000, 1000]
      })])
      expect(getGeometry()).toEqual({
        x: 400, y: 300, width: 0, height: 0
      })
    })
    it('constrains excessive offsets for an expanded sticky', async () => {
      await mount([createSticky({
        position: 'top',
        offset: [1000, 15],
        expand: true
      })])
      expect(getGeometry()).toEqual({
        x: 400, y: 15, width: 0, height: 50
      })
    })
    it('restores requested offsets when the workspace expands', async () => {
      await mount([createSticky({
        position: 'bottom-right',
        offset: [250, 200]
      })])
      expect(getGeometry()).toEqual({
        x: 450, y: 350, width: 100, height: 50
      })
      host.style.width = '400px'
      host.style.height = '300px'
      await expect.poll(getGeometry).toEqual({
        x: 200, y: 150, width: 0, height: 0
      })
      expect(layout.state.page.stickies[0].presentation.offset).toEqual([250, 200])
      host.style.width = '800px'
      host.style.height = '600px'
      await expect.poll(getGeometry).toEqual({
        x: 450, y: 350, width: 100, height: 50
      })
    })
  })

  describe('visibility', () => {
    it('supports initially hidden stickies', async () => {
      await mount([createSticky({}, { visible: false })])
      expect(globalThis.getComputedStyle(findSticky()).display).toBe('none')
    })
    it('reacts to visibility changes', async () => {
      await mount([createSticky()])
      layout.hide('page.stickies.sticky')
      await nextTick()
      expect(globalThis.getComputedStyle(findSticky()).display).toBe('none')
      layout.show('page.stickies.sticky')
      await nextTick()
      expect(globalThis.getComputedStyle(findSticky()).display).not.toBe('none')
    })
    it('preserves component state when hidden', async () => {
      await mount([createSticky()])
      findContent().click()
      await nextTick()
      expect(findContent().textContent).toBe('sticky: 1')
      layout.hide('page.stickies.sticky')
      await nextTick()
      layout.show('page.stickies.sticky')
      await nextTick()
      expect(findContent().textContent).toBe('sticky: 1')
    })
  })

  describe('dragging', () => {
    it('restores a dragged sticky', async () => {
      globalThis.localStorage.removeItem('test-layout-sticky')
      try {
        const sticky = createSticky({ draggable: true, alwaysOnTop: true })
        const windows = []
        await mount([sticky], windows)
        const initial = getGeometry()
        await drag(-100, -100)
        const displaced = getGeometry()
        expect(displaced.x).toBe(initial.x - 100)
        expect(displaced.y).toBe(initial.y - 100)
        expect(globalThis.localStorage.getItem('test-layout-sticky')).toBeNull()
        await layout.save()
        await layout.configure({ page: { stickies: [sticky], windows } })
        await expect.poll(getGeometry).toEqual(initial)
        expect(await layout.load()).toBe(true)
        await expect.poll(getGeometry).toEqual(displaced)
        expect(layout.state.page.stickies[0].presentation.alwaysOnTop).toBe(true)
      } finally {
        globalThis.localStorage.removeItem('test-layout-sticky')
      }
    })

    it('renders a drag handle when enabled', async () => {
      await mount([createSticky({ draggable: true })])
      expect(find('.qe-drag-handle')).not.toBeNull()
    })
    it('preserves position below the drag threshold', async () => {
      await mount([createSticky({ draggable: true })])
      const initial = getGeometry()
      await drag(1, 1)
      expect(getGeometry()).toEqual(initial)
    })
    it('moves a sticky relative to its initial position', async () => {
      await mount([createSticky({ draggable: true })])
      const initial = getGeometry()
      await drag(-100, -80)
      expect(getGeometry()).toEqual({
        ...initial,
        x: initial.x - 100,
        y: initial.y - 80
      })
    })
    it('constrains movement to the content area', async () => {
      await mount([createSticky({ draggable: true })])
      const initial = getGeometry()
      await drag(-2000, -2000)
      expect(getGeometry()).toEqual({
        ...initial,
        x: 0,
        y: 0
      })
      await drag(2000, 2000)
      expect(getGeometry()).toEqual({
        ...initial,
        x: 800 - initial.width,
        y: 600 - initial.height
      })
    })
    it('preserves position when hidden and shown again', async () => {
      await mount([createSticky({ draggable: true })])
      await drag(-100, -80)
      const moved = getGeometry()
      layout.hide('page.stickies.sticky')
      await nextTick()
      layout.show('page.stickies.sticky')
      await nextTick()
      expect(getGeometry()).toEqual(moved)
    })
    it('preserves expanded dimensions after movement', async () => {
      await mount([createSticky({
        position: 'top',
        offset: [10, 15],
        expand: true,
        draggable: true
      })])
      const initial = getGeometry()
      expect(initial.width).toBe(780)
      await drag(0, 100)
      expect(getGeometry()).toEqual({
        ...initial,
        y: initial.y + 100
      })
    })
  })

  describe('adaptive drag handles', () => {
    function opacity () {
      return globalThis.getComputedStyle(find('.qe-drag-handle')).opacity
    }

    function contentGeometry () {
      const { x, y, width, height } = findContent().getBoundingClientRect()
      const { left, top } = findSticky().getBoundingClientRect()
      return { x: x - left, y: y - top, width, height }
    }

    it('keeps the handle visible in explicit always mode', async () => {
      await mount([createSticky({ draggable: true, dragHandle: 'always' })])
      expect(opacity()).toBe('1')
    })

    it.each([undefined, 'hover', 'auto'])('reveals on mouse hover in %s mode without shifting the sticky', async dragHandle => {
      await mount([createSticky({ draggable: true, dragHandle })])
      const initial = getGeometry()
      const content = contentGeometry()
      expect(opacity()).toBe('0')
      await page.getByTestId('sticky').hover()
      await expect.poll(opacity).toBe('1')
      expect(getGeometry()).toEqual(initial)
      expect(contentGeometry()).toEqual(content)
      await page.getByTestId('sticky').click()
      expect(findContent().textContent).toBe('sticky: 1')
      expect(layout.state.page.stickies[0].requestedGeometry).toBeUndefined()
      await drag(-80, -70, handle => {
        findSticky().dispatchEvent(new globalThis.PointerEvent('pointerleave', { pointerId: 1 }))
        expect(handle.classList.contains('qe-dragging')).toBe(true)
        expect(opacity()).toBe('1')
      })
      await expect.poll(opacity).toBe('0')
      expect(getGeometry()).toEqual({ ...initial, x: initial.x - 80, y: initial.y - 70 })
    })

    it('reveals on keyboard focus and moves within the workspace with the arrow keys', async () => {
      await mount([createSticky({ draggable: true, dragHandle: 'long-press' })])
      const initial = getGeometry()
      expect(opacity()).toBe('0')
      await userEvent.tab()
      expect(document.activeElement).toBe(find('.qe-drag-handle'))
      expect(opacity()).toBe('1')
      await userEvent.keyboard('{ArrowLeft}{ArrowUp}')
      expect(getGeometry()).toEqual({ ...initial, x: initial.x - 10, y: initial.y - 10 })
      await userEvent.keyboard('{ArrowRight}{ArrowRight}')
      expect(getGeometry().x).toBe(initial.x)
      await userEvent.tab()
      expect(opacity()).toBe('0')
    })
  })

  it('translates the label of its handle with the application messages', async () => {
    messages = { en: { QeSticky: { move: 'Déplacer' } } }
    await mount([createSticky({ draggable: true, dragHandle: 'always' })])
    expect(find('.qe-drag-handle').getAttribute('aria-label')).toBe('Déplacer')
  })

  describe('focus', () => {
    it('applies the initial stacking order', async () => {
      await mount([createSticky()], [createWindow()])
      expect(globalThis.getComputedStyle(find('.qe-window')).zIndex).toBe('1')
      expect(globalThis.getComputedStyle(findSticky()).zIndex).toBe('2')
    })
    it('shares the stacking order with windows', async () => {
      await mount([createSticky()], [createWindow()])
      pointerDown(findContent('widget'))
      await nextTick()
      expect(globalThis.getComputedStyle(find('.qe-window')).zIndex).toBe('2')
      expect(globalThis.getComputedStyle(findSticky()).zIndex).toBe('1')
      pointerDown(findContent())
      await nextTick()
      expect(globalThis.getComputedStyle(find('.qe-window')).zIndex).toBe('1')
      expect(globalThis.getComputedStyle(findSticky()).zIndex).toBe('2')
    })
    it('raises a sticky when it receives keyboard focus', async () => {
      await mount([createSticky({ draggable: true, dragHandle: 'always' })], [createWindow()])
      pointerDown(findContent('widget'))
      await nextTick()
      expect(globalThis.getComputedStyle(find('.qe-window')).zIndex).toBe('2')
      find('.qe-drag-handle').focus()
      await nextTick()
      expect(globalThis.getComputedStyle(find('.qe-window')).zIndex).toBe('1')
      expect(globalThis.getComputedStyle(findSticky()).zIndex).toBe('2')
    })
  })
})
