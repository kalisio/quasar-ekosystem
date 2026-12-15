import { page, userEvent } from 'vitest/browser'
import { createApp, h, nextTick } from 'vue'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'

describe('layout interactions', () => {
  let app, host, layout

  const TestContent = {
    props: {
      label: String
    },
    setup (props) {
      return () => h('div', {
        'data-testid': props.label,
        style: {
          width: '100px',
          height: '50px'
        }
      }, props.label)
    }
  }

  function createWindow () {
    return {
      id: 'window',
      presentation: {
        type: 'floating',
        width: 200,
        height: 150,
        draggable: true
      },
      widgets: [{
        id: 'widget',
        component: 'TestContent',
        props: { label: 'widget' }
      }]
    }
  }

  function createSticky (presentation = {}) {
    return {
      id: 'sticky',
      component: 'TestContent',
      props: { label: 'sticky' },
      presentation: {
        position: 'top-right',
        offset: [20, 30],
        draggable: true,
        dragHandle: 'always',
        ...presentation
      }
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findFloating (type) {
    return find(`.qe-${type}`)
  }

  function findHandle (type) {
    return findFloating(type).querySelector(type === 'window' ? '.qe-window-draggable' : '.qe-drag-handle')
  }

  function getGeometry (type) {
    const rect = findFloating(type).getBoundingClientRect()
    const content = find('.qe-page-content').getBoundingClientRect()
    return {
      x: rect.left - content.left,
      y: rect.top - content.top,
      width: rect.width,
      height: rect.height
    }
  }

  function getHandlePosition (type) {
    const rect = findHandle(type).getBoundingClientRect()
    const workspace = find('.qe-page-workspace').getBoundingClientRect()
    return {
      x: rect.left - workspace.left + rect.width / 2,
      y: rect.top - workspace.top + rect.height / 2
    }
  }

  async function press (type) {
    const handle = findHandle(type)
    const rect = handle.getBoundingClientRect()
    await userEvent.pointer({
      target: handle,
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

  async function mount (configuration) {
    await layout.configure({
      page: configuration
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
    app.component('TestContent', TestContent)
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

  async function mountFloating (type) {
    await mount({
      windows: type === 'window' ? [createWindow()] : [],
      stickies: type === 'sticky' ? [createSticky()] : []
    })
  }

  beforeAll(async () => {
    layout = await setupLayout()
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

  describe('native pointer capture', () => {
    it.each(['window', 'sticky'])('captures and releases the pointer on a %s', async type => {
      await mountFloating(type)
      const handle = findHandle(type)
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
      const initial = getGeometry(type)
      const position = getHandlePosition(type)
      await press(type)
      try {
        expect(pointerDown).toBeDefined()
        expect(pointerDown.isTrusted).toBe(true)
        expect(pointerDown.pointerType).toBe('mouse')
        expect(handle.hasPointerCapture(pointerDown.pointerId)).toBe(true)
        await move(position.x - 150, position.y + 100)
        expect(gotCapture).toBe(true)
        expect(pointerMove.isTrusted).toBe(true)
        expect(pointerMove.target).toBe(handle)
        expect(handle.hasPointerCapture(pointerDown.pointerId)).toBe(true)
        expect(handle.classList.contains('qe-dragging')).toBe(true)
        expect(getGeometry(type)).toEqual({
          ...initial,
          x: initial.x - 150,
          y: initial.y + 100
        })
      } finally {
        await release()
      }
      expect(lostCapture).toBe(true)
      expect(handle.hasPointerCapture(pointerDown.pointerId)).toBe(false)
      expect(handle.classList.contains('qe-dragging')).toBe(false)
    })
  })

  describe('native movement', () => {
    it.each(['window', 'sticky'])('preserves %s position below the drag threshold', async type => {
      await mountFloating(type)
      const initial = getGeometry(type)
      const position = getHandlePosition(type)
      await press(type)
      try {
        await move(position.x + 1, position.y + 1)
        expect(findHandle(type).classList.contains('qe-dragging')).toBe(false)
        expect(getGeometry(type)).toEqual(initial)
      } finally {
        await release()
      }
      expect(getGeometry(type)).toEqual(initial)
    })
    it.each(['window', 'sticky'])('constrains native movement of a %s', async type => {
      await mountFloating(type)
      const initial = getGeometry(type)
      await press(type)
      try {
        await move(1, 1)
        expect(getGeometry(type)).toEqual({
          ...initial,
          x: 0,
          y: 0
        })
      } finally {
        await release()
      }
    })
    it.each(['window', 'sticky'])('stops moving a %s after releasing the pointer', async type => {
      await mountFloating(type)
      const position = getHandlePosition(type)
      await press(type)
      try {
        await move(position.x - 150, position.y + 100)
      } finally {
        await release()
      }
      const moved = getGeometry(type)
      await move(position.x - 200, position.y + 150)
      expect(getGeometry(type)).toEqual(moved)
      expect(findHandle(type).classList.contains('qe-dragging')).toBe(false)
    })
  })

  describe('native focus', () => {
    it('focuses windows and stickies through native clicks', async () => {
      await mount({
        windows: [createWindow()],
        stickies: [createSticky({ position: 'bottom-left' })]
      })
      expect(globalThis.getComputedStyle(findFloating('window')).zIndex).toBe('1')
      expect(globalThis.getComputedStyle(findFloating('sticky')).zIndex).toBe('2')
      await userEvent.click(find('[data-testid="widget"]'))
      await nextTick()
      expect(globalThis.getComputedStyle(findFloating('window')).zIndex).toBe('2')
      expect(globalThis.getComputedStyle(findFloating('sticky')).zIndex).toBe('1')
      await userEvent.click(find('[data-testid="sticky"]'))
      await nextTick()
      expect(globalThis.getComputedStyle(findFloating('window')).zIndex).toBe('1')
      expect(globalThis.getComputedStyle(findFloating('sticky')).zIndex).toBe('2')
    })
    it('focuses a window when starting to drag it', async () => {
      await mount({
        windows: [createWindow()],
        stickies: [createSticky({ position: 'bottom-left' })]
      })
      expect(globalThis.getComputedStyle(findFloating('window')).zIndex).toBe('1')
      await press('window')
      try {
        expect(globalThis.getComputedStyle(findFloating('window')).zIndex).toBe('2')
        expect(globalThis.getComputedStyle(findFloating('sticky')).zIndex).toBe('1')
      } finally {
        await release()
      }
    })
  })
})
