import { createApp, h, nextTick } from 'vue'
import { page } from 'vitest/browser'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'

describe('QeFab', () => {
  let app, host, layout

  // Mimics a FAB whose actions open on the left of the trigger, outside the hosting box.
  const TestFab = {
    props: {
      label: String,
      direction: String,
      verticalActionsAlign: String
    },
    setup (props) {
      return () => h('div', {
        'data-testid': props.label,
        'data-direction': props.direction,
        'data-align': props.verticalActionsAlign,
        style: { position: 'relative', width: '56px', height: '56px' }
      }, [
        h('button', {
          type: 'button',
          'data-testid': `${props.label}-action`,
          style: { position: 'absolute', right: '100%', top: '8px', width: '100px', height: '40px' }
        }, 'Action')
      ])
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function createFab (presentation = {}, options = {}) {
    return {
      id: 'fab',
      component: 'TestFab',
      props: { label: 'fab' },
      presentation,
      ...options
    }
  }

  function isReachable (selector) {
    const element = find(selector)
    const { left, top, right, bottom } = element.getBoundingClientRect()
    return element.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
  }

  async function drag (element, dx, dy) {
    const handle = element.querySelector('.qe-drag-handle')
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

  async function mount (configuration) {
    await page.viewport(1000, 800)
    await layout.configure({ page: configuration })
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
    app.component('TestFab', TestFab)
    app.mount(host)
    await nextTick()
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().width
    }).toBeCloseTo(800)
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
  }

  beforeAll(async () => {
    layout = await setupLayout({ persistence: false })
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

  it('lets hosted content extend past its frame unlike a sticky', async () => {
    await mount({
      stickies: [{ id: 'sticky', component: 'TestFab', props: { label: 'sticky' }, presentation: { position: 'top-right' } }],
      fabs: [createFab({ position: 'bottom-right' })]
    })
    const fab = find('.qe-fab')
    expect(fab.classList.contains('qe-sticky')).toBe(true)
    expect(globalThis.getComputedStyle(fab).overflow).toBe('visible')
    expect(isReachable('[data-testid="fab-action"]')).toBe(true)
    expect(globalThis.getComputedStyle(find('.qe-sticky:not(.qe-fab)')).overflow).toBe('auto')
    expect(isReachable('[data-testid="sticky-action"]')).toBe(false)
  })
  it('moves a fab and stores its requested geometry under its own path', async () => {
    await mount({
      stickies: [{ id: 'fab', component: 'TestFab', props: { label: 'sticky' } }],
      fabs: [createFab({ position: 'bottom-right', draggable: true })]
    })
    const fab = find('.qe-fab')
    const initial = fab.getBoundingClientRect()
    await drag(fab, -100, -80)
    const moved = fab.getBoundingClientRect()
    expect(moved.left).toBeCloseTo(initial.left - 100)
    expect(moved.top).toBeCloseTo(initial.top - 80)
    expect(layout.state.page.fabs[0].requestedGeometry).toMatchObject({ x: expect.any(Number), y: expect.any(Number) })
    expect(layout.state.page.stickies[0].requestedGeometry).toBeUndefined()
  })
  it('stacks fabs above windows and stickies and follows focus', async () => {
    await mount({
      windows: [{ id: 'window', presentation: { type: 'floating', width: 200, height: 150 } }],
      stickies: [{ id: 'sticky', component: 'TestFab', props: { label: 'sticky' } }],
      fabs: [createFab()]
    })
    const zIndex = selector => Number(globalThis.getComputedStyle(find(selector)).zIndex)
    expect(zIndex('.qe-fab')).toBeGreaterThan(zIndex('.qe-sticky:not(.qe-fab)'))
    expect(zIndex('.qe-fab')).toBeGreaterThan(zIndex('.qe-window'))
    layout.focus('page.windows.window')
    await nextTick()
    expect(zIndex('.qe-window')).toBeGreaterThan(zIndex('.qe-fab'))
  })
  it('keeps always-on-top fabs above focused elements', async () => {
    await mount({
      windows: [{ id: 'window', presentation: { type: 'floating', width: 200, height: 150 } }],
      fabs: [createFab({ alwaysOnTop: true })]
    })
    layout.focus('page.windows.window')
    await nextTick()
    const zIndex = selector => Number(globalThis.getComputedStyle(find(selector)).zIndex)
    expect(zIndex('.qe-fab')).toBeGreaterThan(zIndex('.qe-window'))
  })
  it.each([
    ['top-left', 'vertical', 'down', 'left'],
    ['top', 'vertical', 'down', 'center'],
    ['bottom-right', 'vertical', 'up', 'right'],
    ['left', 'horizontal', 'right', 'center'],
    ['bottom-right', 'horizontal', 'left', 'center']
  ])('opens a %s %s fab %s aligned %s', async (position, orientation, direction, align) => {
    await mount({ fabs: [createFab({ position, orientation })] })
    const content = find('[data-testid="fab"]')
    await expect.poll(() => content.dataset.direction).toBe(direction)
    expect(content.dataset.align).toBe(align)
  })
  it('updates the opening direction and alignment when the fab is dragged', async () => {
    await mount({ fabs: [createFab({ position: 'bottom-right', draggable: true })] })
    const content = find('[data-testid="fab"]')
    await expect.poll(() => content.dataset.direction).toBe('up')
    expect(content.dataset.align).toBe('right')
    await drag(find('.qe-fab'), -700, -500)
    await expect.poll(() => content.dataset.direction).toBe('down')
    expect(content.dataset.align).toBe('left')
  })
  it('lets configured props force the direction', async () => {
    await mount({ fabs: [createFab({}, { props: { label: 'fab', direction: 'right' } })] })
    expect(find('[data-testid="fab"]').dataset.direction).toBe('right')
  })
  it('follows the visibility of its layout path', async () => {
    await mount({ fabs: [createFab()] })
    layout.hide('page.fabs.fab')
    await nextTick()
    expect(globalThis.getComputedStyle(find('.qe-fab')).display).toBe('none')
    layout.show('page.fabs.fab')
    await nextTick()
    expect(globalThis.getComputedStyle(find('.qe-fab')).display).not.toBe('none')
  })
})
