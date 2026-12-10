import { page, userEvent } from 'vitest/browser'
import { createApp, h, ref, nextTick } from 'vue'
import { Quasar } from 'quasar'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import { getScreen } from '../../src/runtime/screen.js'
import QeLayout from '../../src/components/QeLayout.vue'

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
    const handle = find('.qe-window .qe-drag-handle')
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
    layout = setupLayout()
  })

  beforeEach(async () => {
    await page.viewport(desktop.width, desktop.height)
    host = document.createElement('div')
    document.body.appendChild(host)
  })

  afterEach(() => {
    if (app) {
      app.unmount()
      app = null
    }
    host.remove()
  })

  describe('window presentation', () => {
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
      expect(find('.qe-drag-handle')).not.toBeNull()
      await resize(portrait)
      await expectGeometry('.qe-window', {
        x: 0, y: 350, width: 400, height: 350
      })
      expect(find('.qe-drag-handle')).toBeNull()
      expect(find('.qe-window')).toBe(window)
      await resize(landscape)
      await expectGeometry('.qe-window', {
        x: 350, y: 0, width: 200, height: 350
      })
      expect(find('.qe-drag-handle')).toBeNull()
      expect(find('.qe-window')).toBe(window)
      await resize(desktop)
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
      expect(find('.qe-drag-handle')).not.toBeNull()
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
      expect(find('.qe-drag-handle')).toBeNull()
      await resize(landscape)
      await expectGeometry('.qe-window', {
        x: 350, y: 0, width: 200, height: 350
      })
      await resize(desktop)
      await expectGeometry('.qe-window', {
        x: 800, y: 0, width: 200, height: 150
      })
      expect(find('.qe-drag-handle')).not.toBeNull()
      await dragWindow(-100, 50)
      await expectGeometry('.qe-window', {
        x: 700, y: 50, width: 200, height: 150
      })
    })
  })
})
