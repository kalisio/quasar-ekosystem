import { page, userEvent } from 'vitest/browser'
import { createApp, h, ref, nextTick } from 'vue'
import { Platform, Quasar } from 'quasar'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import { getScreen } from '../../src/runtime/screen.js'
import QeLayout from '../../src/components/QeLayout.vue'

vi.mock('quasar', async (importOriginal) => {
  const quasar = await importOriginal()
  const { reactive } = await import('vue')
  return { ...quasar, Platform: { is: reactive({ mobile: false }) } }
})

describe('layout responsive', () => {
  let app, host, layout, screen

  const desktop = {
    width: 1000,
    height: 800,
    dense: false,
    orientation: 'landscape'
  }

  const portrait = {
    width: 400,
    height: 700,
    dense: true,
    orientation: 'portrait'
  }

  const landscape = {
    width: 550,
    height: 350,
    dense: true,
    orientation: 'landscape'
  }

  const TestWidget = {
    props: {
      label: String
    },
    setup (props) {
      const count = ref(0)
      return () => h('div', {
        'data-testid': props.label,
        style: {
          width: '100px',
          height: '50px'
        },
        onClick: () => count.value++
      }, `${props.label}: ${count.value}`)
    }
  }

  const TestSection = {
    props: {
      label: String,
      height: String
    },
    setup (props) {
      return () => h('div', {
        'data-testid': props.label,
        style: {
          height: props.height
        }
      }, props.label)
    }
  }

  function createWidget (id) {
    return {
      id,
      label: id,
      component: 'TestWidget',
      props: { label: id }
    }
  }

  function createWindow (options = {}) {
    return {
      id: 'window',
      widgets: [createWidget('widget')],
      presentation: {
        desktop: {
          type: 'floating',
          width: 200,
          height: 150,
          draggable: true
        },
        'mobile-portrait': {
          type: 'bottom-sheet',
          height: '50%'
        },
        'mobile-landscape': {
          type: 'side-sheet',
          placement: 'right',
          width: 200
        }
      },
      ...options
    }
  }

  function createSticky (presentation) {
    return {
      id: 'sticky',
      component: 'TestWidget',
      props: { label: 'sticky' },
      presentation
    }
  }

  function createSection (label, height, presentation) {
    return {
      component: 'TestSection',
      props: { label, height },
      presentation
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findWidget (id) {
    return find(`[data-testid="${id}"]`)
  }

  function getGeometry (selector) {
    const rect = find(selector).getBoundingClientRect()
    const workspace = find('.qe-page-workspace').getBoundingClientRect()
    return {
      x: rect.left - workspace.left,
      y: rect.top - workspace.top,
      width: rect.width,
      height: rect.height
    }
  }

  async function expectGeometry (selector, geometry) {
    await expect.poll(() => getGeometry(selector)).toEqual(geometry)
  }

  async function expectScreen (viewport) {
    await expect.poll(() => ({
      dense: screen.dense,
      orientation: screen.orientation
    })).toEqual({
      dense: viewport.dense,
      orientation: viewport.orientation
    })
    await nextTick()
  }

  async function resize (viewport) {
    Platform.is.mobile = viewport !== desktop
    await page.viewport(viewport.width, viewport.height)
    await expectScreen(viewport)
  }

  async function mount (configuration = {}) {
    layout.configure({
      view: 'hHh Lpr fFf',
      ...configuration
    })
    app = createApp(QeLayout)
    app.use(Quasar)
    app.component('TestWidget', TestWidget)
    app.component('TestSection', TestSection)
    app.mount(host)
    await nextTick()
    await expectScreen(desktop)
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().width
    }).toBeGreaterThan(0)
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().height
    }).toBeGreaterThan(0)
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
  }

  async function dragWindow (dx, dy) {
    const handle = find('.qe-window .qe-window-draggable')
    const rect = handle.getBoundingClientRect()
    const workspace = find('.qe-page-workspace')
    const bounds = workspace.getBoundingClientRect()
    const x = rect.left - bounds.left + rect.width / 2
    const y = rect.top - bounds.top + rect.height / 2
    await userEvent.pointer({
      target: handle,
      coords: {
        x: rect.width / 2,
        y: rect.height / 2
      },
      keys: '[MouseLeft>]'
    })
    try {
      await userEvent.pointer({
        target: workspace,
        coords: {
          x: x + dx,
          y: y + dy
        }
      })
      await nextTick()
    } finally {
      await userEvent.pointer('[/MouseLeft]')
      await nextTick()
    }
  }

  beforeAll(() => {
    screen = getScreen()
    layout = setupLayout({ persistence: 'test-layout-responsive' })
  })

  beforeEach(async () => {
    Platform.is.mobile = false
    await page.viewport(desktop.width, desktop.height)
    host = document.createElement('div')
    document.body.appendChild(host)
  })

  it('updates and persists presentation styling while keeping layout geometry and stacking', async () => {
    const classes = ['styled', { enabled: true, disabled: false }]
    const style = [
      'color: rgb(20, 40, 60); inset: 12px !important; height: 1px; -WEBKIT-TRANSFORM: scale(2) !important',
      {
        backgroundColor: ['rgb(220, 230, 240)', 'unsupported-color'],
        position: 'fixed',
        maxWidth: '1px',
        zIndex: 9000,
        '--qe-window-dock-width': '1px',
        '--q-drawer-width': '1px',
        '--custom-accent': 'teal'
      }
    ]
    const presentation = {
      desktop: { class: classes, style },
      'mobile-portrait': { class: 'portrait-style', style: { color: 'rgb(80, 90, 100)' } }
    }
    await mount({
      header: createSection('header', '30px', presentation),
      footer: createSection('footer', '30px', presentation),
      drawers: { left: createSection('drawer', '20px', { class: classes, style, width: 150, behavior: 'desktop' }) },
      page: {
        ...createSection('page', '50px', presentation),
        windows: [createWindow({
          presentation: {
            desktop: { ...presentation.desktop, width: 200, height: 150, placement: 'right' },
            'mobile-portrait': { ...presentation['mobile-portrait'], type: 'bottom-sheet' }
          }
        })],
        stickies: [createSticky({ class: classes, style, alwaysOnTop: true })]
      }
    })
    for (const selector of ['.qe-header', '.qe-footer', '.qe-drawer', '.qe-page-content', '.qe-window', '.qe-sticky']) {
      const element = find(selector)
      const computed = globalThis.getComputedStyle(element)
      expect(element.classList.contains('styled')).toBe(true)
      expect(element.classList.contains('enabled')).toBe(true)
      expect(element.classList.contains('disabled')).toBe(false)
      expect(computed.color).toBe('rgb(20, 40, 60)')
      expect(computed.backgroundColor).toBe('rgb(220, 230, 240)')
      expect(element.style.height).not.toBe('1px')
      expect(element.style.maxWidth).not.toBe('1px')
      expect(element.style.position).not.toBe('fixed')
      expect(element.style.inset).toBe('')
      expect(element.style.transform).toBe('')
      expect(element.style.getPropertyValue('--qe-window-dock-width')).toBe('')
      expect(element.style.getPropertyValue('--q-drawer-width')).toBe('')
      expect(element.style.getPropertyValue('--custom-accent')).toBe('teal')
    }
    expect(find('.qe-window').getBoundingClientRect().width).toBe(200)
    expect(find('.qe-window').getBoundingClientRect().height).toBe(150)
    expect(find('.qe-window').style.zIndex).toBe('1')
    expect(find('.qe-sticky').style.zIndex).toBe('4')

    await layout.save()
    layout.configure()
    expect(await layout.load()).toBe(true)
    await nextTick()
    expect(find('.qe-window').classList.contains('styled')).toBe(true)
    expect(find('.qe-window').style.backgroundColor).toBe('rgb(220, 230, 240)')

    await resize(portrait)
    for (const selector of ['.qe-header', '.qe-footer', '.qe-page-content', '.qe-window']) {
      const element = find(selector)
      expect(element.classList.contains('portrait-style')).toBe(true)
      expect(element.classList.contains('styled')).toBe(false)
      expect(element.style.backgroundColor).toBe('')
      expect(element.style.color).toBe('rgb(80, 90, 100)')
    }
    await resize(landscape)
    expect(find('.qe-window').classList.contains('styled')).toBe(true)
  })

  afterEach(() => {
    if (app) {
      app.unmount()
      app = null
    }
    host.remove()
  })

  describe('responsive stacking', () => {
    it('updates both floating element types without rewriting their logical focus order', async () => {
      const floating = { width: '100%', height: '100%' }
      const centered = { position: 'center', expand: true }
      await mount({
        page: {
          windows: [createWindow({
            presentation: {
              desktop: { ...floating, alwaysOnTop: true },
              'mobile-portrait': floating,
              'mobile-landscape': floating
            }
          })],
          stickies: [createSticky({
            desktop: centered,
            'mobile-landscape': { ...centered, alwaysOnTop: true }
          })]
        }
      })
      const [window] = layout.state.page.windows
      const [sticky] = layout.state.page.stickies
      const windowElement = find('.qe-window')
      const stickyElement = find('.qe-sticky')
      const hitFloating = () => {
        const { left, top, width, height } = find('.qe-page-workspace').getBoundingClientRect()
        return document.elementFromPoint(left + width / 2, top + height / 2)
          ?.closest('.qe-window, .qe-sticky')
      }

      expect([window.zIndex, sticky.zIndex]).toEqual([1, 2])
      expect(hitFloating()).toBe(windowElement)
      await resize(portrait)
      expect(hitFloating()).toBe(stickyElement)
      expect([window.zIndex, sticky.zIndex]).toEqual([1, 2])
      layout.focus('page.windows.window')
      await nextTick()
      expect(hitFloating()).toBe(windowElement)
      await resize(landscape)
      expect(hitFloating()).toBe(stickyElement)
      expect([window.zIndex, sticky.zIndex]).toEqual([2, 1])
      await resize(desktop)
      expect(hitFloating()).toBe(windowElement)
      expect([window.zIndex, sticky.zIndex]).toEqual([2, 1])
    })
  })

  describe('window presentation', () => {
    it('applies each profile’s controls without clearing maximized state', async () => {
      const path = 'page.windows.window'
      await mount({
        page: {
          windows: [createWindow({
            presentation: {
              desktop: { minimizable: true },
              'mobile-portrait': { maximizable: false, closable: false },
              'mobile-landscape': { type: 'side-sheet', maximizable: true }
            }
          })]
        }
      })
      const controls = () => Array.from(host.querySelectorAll('.qe-window-controls button'),
        button => button.getAttribute('aria-label'))
      expect(controls()).toEqual(['Minimize window', 'Maximize window', 'Close window'])
      layout.maximize(path)
      await nextTick()
      expect(controls()).toEqual(['Minimize window', 'Restore window', 'Close window'])
      await resize(portrait)
      expect(find('.qe-window-controls')).toBeNull()
      expect(layout.state.page.windows[0].maximized).toBe(true)
      layout.restore(path)
      await nextTick()
      expect(layout.state.page.windows[0].maximized).toBe(false)
      await resize(landscape)
      expect(controls()).toEqual(['Close window'])
      await resize(desktop)
      expect(controls()).toEqual(['Minimize window', 'Maximize window', 'Close window'])
    })

    it('switches between floating and sheet presentations', async () => {
      await mount({
        page: {
          windows: [createWindow()]
        }
      })
      const window = find('.qe-window')
      const presentation = layout.state.page.windows[0].presentation
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
      expect(find('.qe-window-draggable')).not.toBeNull()
      await resize(portrait)
      await expectGeometry('.qe-window', {
        x: 0, y: 350, width: 400, height: 350
      })
      expect(find('.qe-window-draggable')).toBeNull()
      expect(find('.qe-window')).toBe(window)
      await resize(landscape)
      await expectGeometry('.qe-window', {
        x: 350, y: 0, width: 200, height: 350
      })
      expect(find('.qe-window-draggable')).toBeNull()
      expect(find('.qe-window')).toBe(window)
      await resize(desktop)
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
      expect(find('.qe-window-draggable')).not.toBeNull()
      expect(find('.qe-window')).toBe(window)
      expect(layout.state.page.windows[0].presentation).toBe(presentation)
    })
    it('falls back to the desktop presentation when a mobile profile is missing', async () => {
      await mount({
        page: {
          windows: [createWindow({
            presentation: {
              desktop: {
                type: 'floating',
                width: 200,
                height: 150
              },
              'mobile-portrait': {
                type: 'bottom-sheet',
                height: '50%'
              }
            }
          })]
        }
      })
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
      await resize(portrait)
      await expectGeometry('.qe-window', {
        x: 0, y: 350, width: 400, height: 350
      })
      await resize(landscape)
      await expectGeometry('.qe-window', {
        x: 350, y: 0, width: 200, height: 150
      })
      await resize(desktop)
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
    })
  })

  describe('workspace geometry', () => {
    it('reallocates content space when a pane becomes a sheet', async () => {
      await mount({
        page: {
          windows: [createWindow({
            presentation: {
              desktop: {
                type: 'pane',
                placement: 'left',
                width: 240
              },
              'mobile-portrait': {
                type: 'bottom-sheet',
                height: '50%'
              },
              'mobile-landscape': {
                type: 'pane',
                placement: 'right',
                width: 150
              }
            }
          })]
        }
      })
      await expectGeometry('.qe-window', {
        x: 0, y: 0, width: 240, height: 800
      })
      await expectGeometry('.qe-page-content', {
        x: 240, y: 0, width: 760, height: 800
      })
      await resize(portrait)
      await expectGeometry('.qe-window', {
        x: 0, y: 350, width: 400, height: 350
      })
      await expectGeometry('.qe-page-content', {
        x: 0, y: 0, width: 400, height: 700
      })
      await resize(landscape)
      await expectGeometry('.qe-window', {
        x: 400, y: 0, width: 150, height: 350
      })
      await expectGeometry('.qe-page-content', {
        x: 0, y: 0, width: 400, height: 350
      })
      await resize(desktop)
      await expectGeometry('.qe-page-content', {
        x: 240, y: 0, width: 760, height: 800
      })
    })
  })

  describe('layout sections', () => {
    it('updates header and footer presentation properties', async () => {
      await mount({
        header: createSection('header', '60px', {
          desktop: { bordered: true },
          'mobile-portrait': { bordered: false },
          'mobile-landscape': { bordered: true }
        }),
        footer: createSection('footer', '50px', {
          desktop: { bordered: false },
          'mobile-portrait': { bordered: true },
          'mobile-landscape': { bordered: false }
        })
      })
      const header = findWidget('header')
      const footer = findWidget('footer')
      expect(find('.q-header--bordered')).not.toBeNull()
      expect(find('.q-footer--bordered')).toBeNull()
      await resize(portrait)
      expect(find('.q-header--bordered')).toBeNull()
      expect(find('.q-footer--bordered')).not.toBeNull()
      expect(findWidget('header')).toBe(header)
      expect(findWidget('footer')).toBe(footer)
      await resize(landscape)
      expect(find('.q-header--bordered')).not.toBeNull()
      expect(find('.q-footer--bordered')).toBeNull()
      await resize(desktop)
      expect(find('.q-header--bordered')).not.toBeNull()
      expect(find('.q-footer--bordered')).toBeNull()
    })
    it('updates drawer dimensions without changing visibility', async () => {
      await mount({
        drawers: {
          left: {
            ...createSection('drawer', undefined, {
              desktop: {
                behavior: 'desktop',
                overlay: true,
                width: 300
              },
              'mobile-portrait': {
                behavior: 'desktop',
                overlay: true,
                width: 240
              },
              'mobile-landscape': {
                behavior: 'desktop',
                overlay: true,
                width: 180
              }
            }),
            visible: false
          }
        }
      })
      layout.show('drawers.left')
      await nextTick()
      const drawer = findWidget('drawer')
      const getWidth = () => {
        return find('.q-drawer--left').getBoundingClientRect().width
      }
      await expect.poll(getWidth).toBe(300)
      expect(layout.state.drawers.left.visible).toBe(true)
      await resize(portrait)
      await expect.poll(getWidth).toBe(240)
      expect(layout.state.drawers.left.visible).toBe(true)
      expect(findWidget('drawer')).toBe(drawer)
      await resize(landscape)
      await expect.poll(getWidth).toBe(180)
      expect(layout.state.drawers.left.visible).toBe(true)
      await resize(desktop)
      await expect.poll(getWidth).toBe(300)
      expect(layout.state.drawers.left.visible).toBe(true)
    })
  })

  describe('sticky presentation', () => {
    it('updates sticky positioning and expansion', async () => {
      await mount({
        page: {
          stickies: [createSticky({
            desktop: {
              position: 'bottom-right',
              offset: [20, 20]
            },
            'mobile-portrait': {
              position: 'bottom',
              offset: [10, 10],
              expand: true
            },
            'mobile-landscape': {
              position: 'top-left',
              offset: [15, 15]
            }
          })]
        }
      })
      const sticky = find('.qe-sticky')
      await expectGeometry('.qe-sticky', {
        x: 880, y: 730, width: 100, height: 50
      })
      await resize(portrait)
      await expectGeometry('.qe-sticky', {
        x: 10, y: 640, width: 380, height: 50
      })
      expect(find('.qe-sticky')).toBe(sticky)
      await resize(landscape)
      await expectGeometry('.qe-sticky', {
        x: 15, y: 15, width: 100, height: 50
      })
      await resize(desktop)
      await expectGeometry('.qe-sticky', {
        x: 880, y: 730, width: 100, height: 50
      })
      expect(find('.qe-sticky')).toBe(sticky)
    })
  })

  describe('widget state', () => {
    it('preserves the current widget and widget state across presentations', async () => {
      await mount({
        page: {
          windows: [createWindow({
            widgets: [
              createWidget('first'),
              createWidget('second')
            ]
          })]
        }
      })
      await userEvent.click(findWidget('first'))
      await nextTick()
      expect(findWidget('first').textContent).toBe('first: 1')
      layout.setCurrent('window', 'second')
      await expect.poll(() => findWidget('second')).not.toBeNull()
      await userEvent.click(findWidget('second'))
      await nextTick()
      const widget = findWidget('second')
      expect(widget.textContent).toBe('second: 1')
      await resize(portrait)
      expect(layout.state.page.windows[0].current).toBe('second')
      expect(findWidget('second')).toBe(widget)
      expect(findWidget('second').textContent).toBe('second: 1')
      await resize(landscape)
      expect(layout.state.page.windows[0].current).toBe('second')
      expect(findWidget('second')).toBe(widget)
      expect(findWidget('second').textContent).toBe('second: 1')
      await resize(desktop)
      expect(layout.state.page.windows[0].current).toBe('second')
      expect(findWidget('second')).toBe(widget)
      expect(findWidget('second').textContent).toBe('second: 1')
      layout.setCurrent('window', 'first')
      await expect.poll(() => findWidget('first')).not.toBeNull()
      expect(findWidget('first').textContent).toBe('first: 1')
    })
  })

  describe('interactive geometry', () => {
    it('restores saved geometry only in its original presentation profile', async () => {
      try {
        await mount({ page: { windows: [createWindow()] } })
        await dragWindow(-150, 100)
        const displaced = { x: 650, y: 100, width: 200, height: 150 }
        await expectGeometry('.qe-window', displaced)
        await layout.save()
        await resize(portrait)
        expect(await layout.load()).toBe(true)
        await expectGeometry('.qe-window', { x: 0, y: 350, width: 400, height: 350 })
        await resize(desktop)
        await expectGeometry('.qe-window', displaced)
      } finally {
        globalThis.localStorage.removeItem('test-layout-responsive')
      }
    })

    it('resets displaced geometry when the presentation changes', async () => {
      await mount({
        page: {
          windows: [createWindow()]
        }
      })
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
      await dragWindow(-150, 100)
      await expectGeometry('.qe-window', {
        x: 650, y: 100, width: 200, height: 150
      })
      await resize(portrait)
      await expectGeometry('.qe-window', {
        x: 0, y: 350, width: 400, height: 350
      })
      expect(find('.qe-window-draggable')).toBeNull()
      await resize(landscape)
      await expectGeometry('.qe-window', {
        x: 350, y: 0, width: 200, height: 350
      })
      await resize(desktop)
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
      expect(find('.qe-window-draggable')).not.toBeNull()
      await dragWindow(-100, 50)
      await expectGeometry('.qe-window', {
        x: 700, y: 50, width: 200, height: 150
      })
    })
  })
})
