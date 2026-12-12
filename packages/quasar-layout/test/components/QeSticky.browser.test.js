import { createApp, h, ref, nextTick } from 'vue'
import { page, userEvent } from 'vitest/browser'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'
import { QeWindowDock } from '../../src/components/index.js'

describe('QeSticky', () => {
  let app, host, layout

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
    layout.configure({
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
    app.component('TestContent', TestContent)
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

  beforeAll(() => {
    layout = setupLayout({ persistence: 'test-layout-sticky' })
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

  describe('window dock', () => {
    it('opens a collapsible dock above a dragged trigger and preserves its geometry', async () => {
      const requestedGeometry = { x: 40, y: 450 }
      const sticky = createSticky({
        draggable: true,
        style: { '--qe-window-dock-background': 'rgb(222, 230, 240)', '--qe-window-dock-color': '#234567' }
      }, {
        component: 'QeWindowDock',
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
      await mount([sticky], windows)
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
      expect(bounds.bottom).toBeCloseTo(findSticky().getBoundingClientRect().top)
      expect(triggerElement.getBoundingClientRect().top - bounds.bottom).toBeGreaterThanOrEqual(12)
      expect(popup().scrollHeight).toBeGreaterThan(popup().clientHeight)
      popup().scrollTop = -popup().scrollHeight
      expect(popup().scrollTop).toBeLessThan(0)
      popup().scrollTop = 0
      expect(getGeometry()).toEqual(initial)
      expectIconCentered()
      expect(layout.state.page.stickies[0].requestedGeometry).toEqual(requestedGeometry)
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
      const sticky = createSticky({ position: `top-${edge}`, offset: [8, 8] }, {
        component: 'QeWindowDock',
        props: {}
      })
      const windows = [
        { ...createWindow(), id: 'notes', label: 'Notes', minimized: true },
        { ...createWindow(), id: 'release', label: 'Detailed release notes '.repeat(5).trim(), minimized: true }
      ]
      await mount([sticky], windows)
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
      expect(layout.state.page.stickies[0].requestedGeometry).toBeUndefined()
      await page.getByRole('button', { name: 'Restore Notes', exact: true }).click()
      expect(list.getAttribute('aria-hidden')).toBe('true')
    })

    it('resolves clamp widths and changes orientation at the measured workspace boundary', async () => {
      const sticky = createSticky({ position: 'bottom', offset: [0, 0], draggable: true }, {
        component: 'QeWindowDock',
        props: { mode: 'expanded', width: 'clamp(180px, 30%, 300px)' }
      })
      const windows = ['first', 'second'].map(id => ({
        ...createWindow(), id, minimized: true
      }))
      await mount([sticky], windows)
      const dock = find('.qe-window-dock')
      const cases = [
        [1200, 300, false, 612],
        [800, 240, false, 492],
        [400, 180, false, 372],
        [300, 180, true, 180],
        [120, 180, true, 120]
      ]
      for (const [available, nominal, vertical, width] of cases) {
        host.style.width = `${available}px`
        await expect.poll(() => ({
          nominal: dock.style.getPropertyValue('--qe-window-dock-width'),
          vertical: dock.classList.contains('qe-window-dock--vertical'),
          width: dock.getBoundingClientRect().width
        })).toEqual({ nominal: `${nominal}px`, vertical, width })
        const buttons = [...dock.querySelectorAll('button')]
        expect(buttons.map(button => button.getBoundingClientRect().width))
          .toEqual(Array(2).fill(vertical ? width - 8 : nominal))
        expect(getGeometry().width).toBe(width)
        expect(getGeometry().height).toBe(dock.getBoundingClientRect().height + 24)
        expect(dock.scrollWidth).toBe(dock.clientWidth)
        expect(dock.scrollHeight).toBe(dock.clientHeight)
        expect(findSticky().scrollWidth).toBe(findSticky().clientWidth)
        expect(findSticky().scrollHeight).toBe(findSticky().clientHeight)
      }
    })

    it('updates different CSS expressions and remeasures after the dock is hidden', async () => {
      const sticky = createSticky({}, { component: 'QeWindowDock', props: { mode: 'expanded', width: 240 } })
      const window = { ...createWindow(), minimized: true, presentation: { minimizable: true } }
      await mount([sticky], [window])
      const dock = find('.qe-window-dock')
      const nominal = () => dock.style.getPropertyValue('--qe-window-dock-width')
      const changeWidth = width => layout.configure({
        page: { stickies: [{ ...sticky, props: { width } }], windows: [window] }
      })
      expect(nominal()).toBe('240px')
      for (const [value, expected] of [
        ['240px', '240px'], ['15rem', '240px'], ['30%', '240px'],
        ['min(210px, 30%)', '210px'], ['max(180px, 35%)', '280px']
      ]) {
        changeWidth(value)
        await expect.poll(nominal).toBe(expected)
      }
      layout.restore('page.windows.window')
      await nextTick()
      expect(find('.qe-window-dock-measure-target')).toBeNull()
      host.style.width = '500px'
      await expect.poll(() => find('.qe-page-content').getBoundingClientRect().width).toBe(500)
      layout.minimize('page.windows.window')
      await expect.poll(nominal).toBe('180px')
      host.style.width = '0px'
      await expect.poll(() => find('.qe-page-content').getBoundingClientRect().width).toBe(0)
      expect(nominal()).toBe('180px')
      host.style.width = '600px'
      await expect.poll(nominal).toBe('210px')
      changeWidth(156)
      await expect.poll(nominal).toBe('156px')
      expect(find('.qe-window-dock-measure-target')).toBeNull()
    })

    it('hides the empty host sticky and keeps its dragged position and stacking when shown again', async () => {
      const sticky = createSticky({ draggable: true, alwaysOnTop: true }, { component: 'QeWindowDock', props: { mode: 'expanded' } })
      const window = createWindow()
      window.presentation.minimizable = true
      await mount([sticky], [window])
      const hostSticky = findSticky()
      const dock = find('.qe-window-dock')
      expect(hostSticky.getClientRects()).toHaveLength(0)
      expect(dock.getClientRects()).toHaveLength(0)
      expect(find('.qe-window-dock-empty')).toBeNull()
      expect(layout.state.page.stickies[0].visible).toBe(true)

      layout.minimize('page.windows.window')
      await nextTick()
      expect(dock.getClientRects()).toHaveLength(1)
      await drag(-100, -100)
      const displaced = getGeometry()
      find('.qe-window-dock-button').click()
      await nextTick()
      expect(hostSticky.getClientRects()).toHaveLength(0)
      layout.minimize('page.windows.window')
      await expect.poll(getGeometry).toEqual(displaced)
      expect(findSticky()).toBe(hostSticky)
      expect(Number(globalThis.getComputedStyle(hostSticky).zIndex))
        .toBeGreaterThan(Number(globalThis.getComputedStyle(find('.qe-window')).zIndex))
      layout.hide('page.windows.window')
      await nextTick()
      expect(hostSticky.getClientRects()).toHaveLength(0)
    })

    it('keeps the empty state visible when hideIfEmpty is false', async () => {
      const sticky = createSticky({ draggable: true }, {
        component: 'QeWindowDock',
        props: { mode: 'expanded', hideIfEmpty: false }
      })
      await mount([sticky])
      expect(findSticky().getClientRects()).toHaveLength(1)
      expect(find('.qe-window-dock-empty').textContent).toBe('No minimized windows')
    })
  })

  describe('dragging', () => {
    it.each(['TestContent', 'QeWindowDock'])('restores a dragged sticky containing %s', async component => {
      globalThis.localStorage.removeItem('test-layout-sticky')
      try {
        const sticky = createSticky({ draggable: true, alwaysOnTop: true }, { component, props: component === 'QeWindowDock' ? {} : { label: 'sticky' } })
        const windows = component === 'QeWindowDock' ? [{ ...createWindow(), minimized: true }] : []
        await mount([sticky], windows)
        const initial = getGeometry()
        await drag(-100, -100)
        const displaced = getGeometry()
        expect(displaced.x).toBe(initial.x - 100)
        expect(displaced.y).toBe(initial.y - 100)
        expect(globalThis.localStorage.getItem('test-layout-sticky')).toBeNull()
        await layout.save()
        layout.configure({ page: { stickies: [sticky], windows } })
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
  })
})
