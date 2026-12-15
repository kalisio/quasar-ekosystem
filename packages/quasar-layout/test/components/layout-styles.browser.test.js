import { createApp, h, nextTick } from 'vue'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { getTheme, setupLayout } from '../../src/index.js'
import QePage from '../../src/components/QePage.vue'

describe('layout styles', () => {
  let app, host, layout, dark, previousDarkMode

  const TestContent = {
    setup () {
      return () => h('div', {
        style: {
          width: '100px',
          height: '50px'
        }
      }, 'Content')
    }
  }

  async function mount (type, customization = {}) {
    const page = {
      windows: type === 'window'
        ? [{
            id: 'window',
            presentation: {
              type: 'floating',
              draggable: true,
              ...customization
            },
            widgets: [{
              id: 'widget',
              component: 'TestContent'
            }]
          }]
        : [],
      stickies: type === 'sticky'
        ? [{
            id: 'sticky',
            component: 'TestContent',
            presentation: {
              draggable: true,
              ...customization
            }
          }]
        : []
    }
    await layout.configure({ page })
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
    dark = app.config.globalProperties.$q.dark
    previousDarkMode = dark.mode
    dark.set(false)
    app.mount(host)
    await nextTick()
    await expect.poll(() => {
      return host.querySelector('.qe-page-workspace').getBoundingClientRect().width
    }).toBeCloseTo(800)
    await expect.poll(() => {
      return host.querySelector('.qe-page-workspace').getBoundingClientRect().height
    }).toBeCloseTo(600)
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
  }

  function findHandle () {
    return host.querySelector('.qe-window-draggable, .qe-drag-handle')
  }

  function findWindow () {
    return host.querySelector('.qe-window')
  }

  function dispatch (element, type, x, y) {
    element.dispatchEvent(new globalThis.PointerEvent(type, {
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      bubbles: true,
      clientX: x,
      clientY: y
    }))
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
    if (app) {
      dark.set(previousDarkMode)
      app.unmount()
      app = null
    }
    host.remove()
    vi.restoreAllMocks()
  })

  describe('drag handle', () => {
    it('applies handle styles to a sticky', async () => {
      await mount('sticky')
      const handle = findHandle()
      const style = globalThis.getComputedStyle(handle)
      expect(handle.getBoundingClientRect().height).toBe(20)
      expect(style.display).toBe('flex')
      expect(style.alignItems).toBe('center')
      expect(style.justifyContent).toBe('center')
      expect(style.flexShrink).toBe('0')
      expect(style.cursor).toBe('grab')
      expect(style.touchAction).toBe('none')
      expect(style.userSelect).toBe('none')
    })
    it('renders the grip indicator on a sticky', async () => {
      await mount('sticky')
      const style = globalThis.getComputedStyle(findHandle(), '::before')
      expect(style.width).toBe('32px')
      expect(style.height).toBe('4px')
      expect(style.borderRadius).toBe('2px')
      expect(style.backgroundColor).toBe(style.color)
    })
    it.each(['window', 'sticky'])('updates the cursor while dragging a %s', async type => {
      await mount(type)
      const handle = findHandle()
      let captured = false
      vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {
        captured = true
      })
      vi.spyOn(handle, 'hasPointerCapture').mockImplementation(() => captured)
      vi.spyOn(handle, 'releasePointerCapture').mockImplementation(() => {
        captured = false
      })
      expect(globalThis.getComputedStyle(handle).cursor).toBe('grab')
      dispatch(handle, 'pointerdown', 100, 100)
      expect(handle.setPointerCapture).toHaveBeenCalledWith(1)
      dispatch(handle, 'pointermove', 80, 80)
      await nextTick()
      expect(handle.classList.contains('qe-dragging')).toBe(true)
      expect(globalThis.getComputedStyle(handle).cursor).toBe('grabbing')
      const gripStyle = type === 'window'
        ? globalThis.getComputedStyle(handle.querySelector('.qe-window-grip'))
        : globalThis.getComputedStyle(handle, '::before')
      expect(gripStyle.opacity).toBe('0.7')
      dispatch(handle, 'pointerup', 80, 80)
      await nextTick()
      expect(handle.classList.contains('qe-dragging')).toBe(false)
      expect(globalThis.getComputedStyle(handle).cursor).toBe('grab')
    })
    it('includes the handle height and 4 px spacing in sticky dimensions', async () => {
      await mount('sticky')
      const sticky = host.querySelector('.qe-sticky')
      expect(sticky.getBoundingClientRect().height).toBe(74)
      expect(sticky.lastElementChild.getBoundingClientRect().top - findHandle().getBoundingClientRect().bottom).toBe(4)
    })
  })

  describe('sticky appearance', () => {
    it('uses a transparent, unframed surface in light and dark mode', async () => {
      await mount('sticky', { draggable: false })
      for (const mode of [false, true]) {
        dark.set(mode)
        await nextTick()
        const style = globalThis.getComputedStyle(host.querySelector('.qe-sticky'))
        expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)')
        expect(style.borderTopStyle).toBe('none')
        expect(style.borderRadius).toBe('0px')
        expect(style.boxShadow).toBe('none')
      }
    })

    it('inherits application theme tokens and honors local presentation styles', async () => {
      await mount('sticky', {
        style: { '--qe-sticky-background': '#224466', '--qe-sticky-radius': '5px' }
      })
      const theme = getTheme()
      try {
        theme.apply({
          '--qe-sticky-background': '#123456',
          '--qe-sticky-color': '#fedcba',
          '--qe-sticky-border': '2px solid currentColor',
          '--qe-sticky-radius': '9px',
          '--qe-sticky-shadow': '0 1px 2px #123456'
        })
        const style = globalThis.getComputedStyle(host.querySelector('.qe-sticky'))
        expect(style.backgroundColor).toBe('rgb(34, 68, 102)')
        expect(style.color).toBe('rgb(254, 220, 186)')
        expect(style.borderTopWidth).toBe('2px')
        expect(style.borderRadius).toBe('5px')
        expect(style.boxShadow).not.toBe('none')
        theme.reset()
        expect(style.backgroundColor).toBe('rgb(34, 68, 102)')
        expect(style.borderTopStyle).toBe('none')
        expect(style.boxShadow).toBe('none')
      } finally {
        theme.reset()
      }
    })
  })

  describe('window background', () => {
    it('applies the light background', async () => {
      await mount('window')
      expect(globalThis.getComputedStyle(findWindow()).backgroundColor).toBe('rgb(255, 255, 255)')
    })
    it('reacts to Quasar dark mode changes', async () => {
      await mount('window')
      host.style.setProperty('--q-dark', '#202020')
      dark.set(true)
      await nextTick()
      expect(document.body.classList.contains('body--dark')).toBe(true)
      expect(globalThis.getComputedStyle(findWindow()).backgroundColor).toBe('rgb(32, 32, 32)')
      dark.set(false)
      await nextTick()
      expect(document.body.classList.contains('body--light')).toBe(true)
      expect(globalThis.getComputedStyle(findWindow()).backgroundColor).toBe('rgb(255, 255, 255)')
    })
    it('inherits global tokens and applies local tokens to internal parts in both modes', async () => {
      await mount('window', {
        style: {
          '--qe-window-background': '#224466',
          '--qe-window-titlebar-color': '#f0f8ff',
          '--qe-drag-handle-background': '#112233'
        }
      })
      host.style.setProperty('--qe-window-background', '#123456')
      host.style.setProperty('--qe-window-control-radius', '4px')
      host.style.setProperty('--qe-window-titlebar-background', '#334455')
      for (const mode of [false, true]) {
        dark.set(mode)
        await nextTick()
        const computed = selector => globalThis.getComputedStyle(host.querySelector(selector))
        expect(computed('.qe-window').backgroundColor).toBe('rgb(34, 68, 102)')
        expect(computed('.qe-window-titlebar').backgroundColor).toBe('rgb(51, 68, 85)')
        expect(computed('.qe-window-label').color).toBe('rgb(240, 248, 255)')
        expect(computed('.qe-window-control').borderRadius).toBe('4px')
        expect(computed('.qe-window-grip').backgroundColor).toBe('rgb(17, 34, 51)')
      }
    })
    it('inherits the applied application theme and returns to Quasar defaults on reset', async () => {
      await mount('window')
      const theme = getTheme()
      const background = () => globalThis.getComputedStyle(findWindow()).backgroundColor
      try {
        theme.apply({
          '--app-surface': '#123456',
          '--qe-window-background': 'var(--app-surface)'
        })
        expect(background()).toBe('rgb(18, 52, 86)')
        expect(dark.isActive).toBe(false)
        host.style.setProperty('--q-dark', '#202020')
        dark.set(true)
        await nextTick()
        expect(background()).toBe('rgb(18, 52, 86)')
        theme.reset()
        expect(dark.isActive).toBe(true)
        expect(background()).toBe('rgb(32, 32, 32)')
      } finally {
        theme.reset()
      }
    })
    it('supports a custom background in both themes', async () => {
      await mount('window')
      host.style.setProperty('--qe-window-background', '#123456')
      expect(globalThis.getComputedStyle(findWindow()).backgroundColor).toBe('rgb(18, 52, 86)')
      dark.set(true)
      await nextTick()
      expect(globalThis.getComputedStyle(findWindow()).backgroundColor).toBe('rgb(18, 52, 86)')
    })
  })

  describe('window frame', () => {
    it('frames floating windows with a border, a shadow and a light title bar', async () => {
      await mount('window')
      const style = globalThis.getComputedStyle(findWindow())
      expect(style.borderTopStyle).toBe('solid')
      expect(style.borderTopWidth).toBe('1px')
      // The only window is the active one
      expect(style.borderTopColor).toBe('rgb(25, 118, 210)')
      expect(style.boxShadow).not.toBe('none')
      expect(globalThis.getComputedStyle(findWindow().querySelector('.qe-window-titlebar')).backgroundColor)
        .toBe('rgba(127, 127, 127, 0.1)')
    })
    it('frames panes without a shadow', async () => {
      await mount('window', { type: 'pane' })
      const style = globalThis.getComputedStyle(findWindow())
      expect(style.borderTopWidth).toBe('1px')
      expect(style.boxShadow).toBe('none')
    })
    it('lets themes hide the border, the shadow and the title bar tint without changing the geometry', async () => {
      await mount('window')
      const bounds = findWindow().getBoundingClientRect()
      const content = findWindow().querySelector('.qe-window-body').getBoundingClientRect()
      host.style.setProperty('--qe-window-border-color', 'transparent')
      host.style.setProperty('--qe-window-focus-border-color', 'transparent')
      host.style.setProperty('--qe-window-shadow', 'none')
      host.style.setProperty('--qe-window-titlebar-background', 'transparent')
      const style = globalThis.getComputedStyle(findWindow())
      expect(style.borderTopColor).toBe('rgba(0, 0, 0, 0)')
      expect(style.boxShadow).toBe('none')
      expect(findWindow().getBoundingClientRect()).toEqual(bounds)
      expect(findWindow().querySelector('.qe-window-body').getBoundingClientRect()).toEqual(content)
      expect(globalThis.getComputedStyle(findWindow().querySelector('.qe-window-titlebar')).backgroundColor)
        .toBe('rgba(0, 0, 0, 0)')
    })
  })

  describe('sheet frame', () => {
    const none = 'rgba(0, 0, 0, 0)'
    const primary = 'rgb(25, 118, 210)'
    const style = () => globalThis.getComputedStyle(findWindow())
    const titlebar = () => globalThis.getComputedStyle(findWindow().querySelector('.qe-window-titlebar'))
    const edges = () => ['Top', 'Right', 'Bottom', 'Left'].map(edge => style()[`border${edge}Color`])
    const corners = () => ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(corner => style()[`border${corner}Radius`])

    it.each([
      ['bottom sheet', { type: 'bottom-sheet' }, null, [primary, none, none, none], ['16px', '16px', '0px', '0px'], '0px -2px 16px'],
      ['right side sheet', { type: 'side-sheet' }, 'right', [none, none, none, primary], ['16px', '0px', '0px', '16px'], '-2px 0px 16px'],
      ['left side sheet', { type: 'side-sheet', placement: 'left' }, 'left', [none, primary, none, none], ['0px', '16px', '16px', '0px'], '2px 0px 16px']
    ])('frames and rounds the free edge of a %s and casts its shadow toward the content', async (name, presentation, placement, colors, radii, shadow) => {
      await mount('window', presentation)
      expect(Array.from(findWindow().classList).filter(name => name.startsWith('qe-window--placement-')))
        .toEqual(placement ? [`qe-window--placement-${placement}`] : [])
      expect(edges()).toEqual(colors)
      expect(style().borderTopWidth).toBe('1px')
      expect(corners()).toEqual(radii)
      expect(style().boxShadow).toBe(`rgba(0, 0, 0, 0.18) ${shadow} 0px`)
      expect(titlebar().backgroundColor).toBe(none)
      expect(titlebar().borderBottomStyle).toBe('none')
    })
    it('lets themes set the sheet colors, radius, shadow and title bar', async () => {
      await mount('window', { type: 'bottom-sheet' })
      host.style.setProperty('--qe-window-border-color', 'rgb(0, 128, 0)')
      host.style.setProperty('--qe-window-focus-border-color', 'rgb(255, 0, 0)')
      host.style.setProperty('--qe-bottom-sheet-radius', '8px')
      host.style.setProperty('--qe-bottom-sheet-shadow', 'none')
      host.style.setProperty('--qe-window-titlebar-background', 'rgb(1, 2, 3)')
      expect(edges()).toEqual(['rgb(255, 0, 0)', none, none, none])
      expect(corners()).toEqual(['8px', '8px', '0px', '0px'])
      expect(style().boxShadow).toBe('none')
      expect(titlebar().backgroundColor).toBe('rgb(1, 2, 3)')
    })
    it('places panes on the left by default', async () => {
      await mount('window', { type: 'pane' })
      expect(findWindow().classList.contains('qe-window--placement-left')).toBe(true)
    })
  })
})
