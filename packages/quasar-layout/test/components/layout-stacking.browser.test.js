import { page } from 'vitest/browser'
import { createApp, h, ref, nextTick } from 'vue'
import { Quasar, QMenu, QDialog, QTooltip } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QeLayout from '../../src/components/QeLayout.vue'

describe('layout stacking', () => {
  let app, host, layout
  let menu, dialog, tooltip

  const TestContent = {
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

  const TestWidget = {
    setup () {
      return () => h('div', [
        h('button', {
          style: {
            width: '160px',
            height: '40px'
          }
        }, [
          'Menu',
          h(QMenu, {
            modelValue: menu.value,
            'onUpdate:modelValue': value => {
              menu.value = value
            },
            anchor: 'bottom left',
            self: 'top left',
            noParentEvent: true
          }, {
            default: () => h('div', {
              'data-testid': 'menu',
              style: {
                width: '160px',
                height: '80px'
              }
            }, 'Menu content')
          })
        ]),
        h('button', {
          style: {
            width: '160px',
            height: '40px'
          }
        }, [
          'Tooltip',
          h(QTooltip, {
            modelValue: tooltip.value,
            'onUpdate:modelValue': value => {
              tooltip.value = value
            },
            anchor: 'bottom middle',
            self: 'top middle',
            noParentEvent: true
          }, {
            default: () => 'Tooltip content'
          })
        ]),
        h(QDialog, {
          modelValue: dialog.value,
          'onUpdate:modelValue': value => {
            dialog.value = value
          }
        }, {
          default: () => h('div', {
            'data-testid': 'dialog',
            style: {
              width: '200px',
              height: '120px',
              background: 'white'
            }
          }, 'Dialog content')
        })
      ])
    }
  }

  function createContent (label, height, presentation = {}) {
    return {
      component: 'TestContent',
      props: { label, height },
      presentation
    }
  }

  function createWindow (presentation = {}, id = 'window') {
    return {
      id,
      presentation: {
        type: 'floating',
        width: '100%',
        height: '100%',
        ...presentation
      },
      widgets: [{
        id: 'widget',
        component: 'TestWidget'
      }]
    }
  }

  function createSticky (presentation = {}, id = 'sticky') {
    return {
      id,
      component: 'TestContent',
      props: { label: id },
      presentation: {
        position: 'center',
        expand: true,
        ...presentation
      }
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findGlobal (selector) {
    return document.querySelector(selector)
  }

  function getCenter (element) {
    const rect = element.getBoundingClientRect()
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    }
  }

  function containsPoint (element, point) {
    const rect = element.getBoundingClientRect()
    return point.x >= rect.left &&
      point.x < rect.right &&
      point.y >= rect.top &&
      point.y < rect.bottom
  }

  function isOnTop (element, point = getCenter(element)) {
    const target = document.elementFromPoint(point.x, point.y)
    return element.contains(target)
  }

  async function expectOnTop (element, point) {
    await expect.poll(() => isOnTop(element, point)).toBe(true)
  }

  function expectOverlap (element) {
    const point = getCenter(element)
    expect(containsPoint(find('.qe-window'), point)).toBe(true)
    expect(containsPoint(find('.qe-sticky'), point)).toBe(true)
  }

  async function focus (type) {
    layout.focus(type === 'window'
      ? 'page.windows.window'
      : 'page.stickies.sticky')
    await nextTick()
  }

  async function mount (configuration = {}, alwaysOnTop = false) {
    await layout.configure({
      view: 'hHh Lpr fFf',
      page: {
        windows: [createWindow()],
        stickies: [alwaysOnTop ? createSticky({ alwaysOnTop }) : createSticky()]
      },
      ...configuration
    })
    app = createApp(QeLayout)
    app.use(Quasar)
    app.use(createTestI18n())
    app.component('TestContent', TestContent)
    app.component('TestWidget', TestWidget)
    app.mount(host)
    await nextTick()
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().width
    }).toBeGreaterThan(0)
    await expect.poll(() => {
      return find('.qe-page-workspace').getBoundingClientRect().height
    }).toBeGreaterThan(0)
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
  }

  beforeAll(async () => {
    layout = await setupLayout()
    await page.viewport(1000, 800)
  })

  describe('always-on-top floating elements', () => {
    it('keeps focus order within each level when focusing across levels', async () => {
      await mount({
        page: {
          windows: [createWindow(), createWindow({ alwaysOnTop: true }, 'top-window')],
          stickies: [createSticky(), createSticky({ alwaysOnTop: true }, 'top-sticky')]
        }
      })
      const [window, topWindow] = host.querySelectorAll('.qe-window')
      const [sticky, topSticky] = host.querySelectorAll('.qe-sticky')
      const point = getCenter(window)
      for (const element of [topWindow, sticky, topSticky]) {
        expect(containsPoint(element, point)).toBe(true)
      }
      await expectOnTop(topSticky, point)
      await focus('window')
      await expectOnTop(topSticky, point)
      layout.focus('page.windows.top-window')
      await nextTick()
      await expectOnTop(topWindow, point)
      await focus('sticky')
      await expectOnTop(topWindow, point)
      layout.hide('page.windows.top-window')
      await nextTick()
      await expectOnTop(topSticky, point)
      layout.hide('page.stickies.top-sticky')
      await nextTick()
      await expectOnTop(sticky, point)
      await focus('window')
      await expectOnTop(window, point)
    })

    it('keeps a top sticky accessible over a focused maximized window', async () => {
      await mount({
        page: {
          windows: [createWindow({ width: 400, height: 300, maximizable: true, minimizable: true })],
          stickies: [createSticky({ alwaysOnTop: true })]
        }
      })
      const sticky = find('.qe-sticky')
      const window = find('.qe-window')
      layout.maximize('page.windows.window')
      await nextTick()
      expectOverlap(sticky)
      expect(layout.state.page.windows[0].maximized).toBe(true)
      await expectOnTop(sticky)
      layout.minimize('page.windows.window')
      await nextTick()
      expect(window.getClientRects()).toHaveLength(0)
      await expectOnTop(sticky)
      layout.restore('page.windows.window')
      await nextTick()
      expectOverlap(sticky)
      expect(layout.state.page.windows[0]).toMatchObject({ maximized: true, minimized: false, zIndex: 2 })
      await expectOnTop(sticky)
    })

    it('updates effective stacking after workspace reconfiguration', async () => {
      const window = createWindow({ alwaysOnTop: true })
      const sticky = createSticky()
      await mount({ page: { windows: [window], stickies: [sticky] } })
      await expectOnTop(find('.qe-window'))
      const additional = Array.from({ length: 5 }, (_, index) => createSticky({}, `sticky-${index}`))
      await layout.configure({ page: { windows: [window], stickies: [sticky, ...additional] } })
      await nextTick()
      await expectOnTop(find('.qe-window'))
      expect(layout.state.page.windows[0].zIndex).toBe(1)
      await layout.configure({ page: { windows: [createWindow()], stickies: [sticky] } })
      await nextTick()
      await expectOnTop(find('.qe-sticky'))
    })
  })

  beforeEach(() => {
    menu = ref(false)
    dialog = ref(false)
    tooltip = ref(false)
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

  describe('workspace stacking context', () => {
    it('isolates the workspace stacking context', async () => {
      await mount()
      const style = globalThis.getComputedStyle(find('.qe-page-workspace'))
      expect(style.isolation).toBe('isolate')
      expect(style.position).toBe('relative')
      expect(style.zIndex).toBe('0')
    })
    it('applies the internal stacking order to overlapping elements', async () => {
      await mount()
      const window = find('.qe-window')
      const sticky = find('.qe-sticky')
      expectOverlap(sticky)
      await expectOnTop(sticky)
      await focus('window')
      await expectOnTop(window)
      await focus('sticky')
      await expectOnTop(sticky)
    })
  })

  describe('header and footer', () => {
    it.each([false, true])('keeps focused floating elements below the header (alwaysOnTop: %s)', async alwaysOnTop => {
      await mount({
        header: createContent('header', '60px')
      }, alwaysOnTop)
      const header = find('.q-header')
      const workspace = find('.qe-page-workspace')
      await expect.poll(() => {
        return workspace.getBoundingClientRect().top >=
          header.getBoundingClientRect().bottom
      }).toBe(true)
      await focus('window')
      await expectOnTop(header)
      await focus('sticky')
      await expectOnTop(header)
    })
    it.each([false, true])('keeps focused floating elements above the footer (alwaysOnTop: %s)', async alwaysOnTop => {
      await mount({
        footer: createContent('footer', '50px')
      }, alwaysOnTop)
      const footer = find('.q-footer')
      const workspace = find('.qe-page-workspace')
      await expect.poll(() => {
        return workspace.getBoundingClientRect().bottom <=
          footer.getBoundingClientRect().top
      }).toBe(true)
      await focus('window')
      await expectOnTop(footer)
      await focus('sticky')
      await expectOnTop(footer)
    })
  })

  describe('overlay drawers', () => {
    it.each([
      ['left', false], ['right', false], ['left', true], ['right', true]
    ])('keeps the %s drawer above focused floating elements (alwaysOnTop: %s)', async (side, alwaysOnTop) => {
      await mount({
        drawers: {
          [side]: {
            ...createContent('drawer', undefined, {
              overlay: true,
              behavior: 'desktop',
              width: 240
            }),
            visible: false
          }
        }
      }, alwaysOnTop)
      const workspace = find('.qe-page-workspace')
      const initialWidth = workspace.getBoundingClientRect().width
      layout.show(`drawers.${side}`)
      await nextTick()
      const drawer = find(`.q-drawer--${side}`)
      await expect.poll(() => isOnTop(drawer)).toBe(true)
      const point = getCenter(drawer)
      expectOverlap(drawer)
      expect(workspace.getBoundingClientRect().width).toBe(initialWidth)
      await focus('window')
      await expectOnTop(drawer, point)
      await focus('sticky')
      await expectOnTop(drawer, point)
      layout.hide(`drawers.${side}`)
      await nextTick()
      await expectOnTop(find('.qe-sticky'), point)
      expect(workspace.getBoundingClientRect().width).toBe(initialWidth)
    })
  })

  describe('menu', () => {
    it.each([false, true])('keeps a native menu above focused floating elements (alwaysOnTop: %s)', async alwaysOnTop => {
      await mount({}, alwaysOnTop)
      await focus('window')
      menu.value = true
      await expect.poll(() => findGlobal('[data-testid="menu"]')).not.toBeNull()
      const content = findGlobal('[data-testid="menu"]')
      const popup = content.closest('.q-menu')
      expect(host.contains(popup)).toBe(false)
      await expectOnTop(content)
      expectOverlap(content)
      await focus('sticky')
      await expectOnTop(content)
      await focus('window')
      await expectOnTop(content)
      await focus('sticky')
      await expectOnTop(content)
      const point = getCenter(content)
      menu.value = false
      await expect.poll(() => findGlobal('[data-testid="menu"]')).toBeNull()
      await expectOnTop(find('.qe-sticky'), point)
    })
  })

  describe('dialog', () => {
    it.each([false, true])('keeps a native dialog above focused floating elements (alwaysOnTop: %s)', async alwaysOnTop => {
      await mount({}, alwaysOnTop)
      await focus('window')
      dialog.value = true
      await expect.poll(() => findGlobal('[data-testid="dialog"]')).not.toBeNull()
      const content = findGlobal('[data-testid="dialog"]')
      expect(host.contains(content)).toBe(false)
      await expectOnTop(content)
      expectOverlap(content)
      await focus('sticky')
      await expectOnTop(content)
      await focus('window')
      await expectOnTop(content)
      await focus('sticky')
      await expectOnTop(content)
      const point = getCenter(content)
      dialog.value = false
      await expect.poll(() => findGlobal('[data-testid="dialog"]')).toBeNull()
      await expectOnTop(find('.qe-sticky'), point)
    })
    it.each([false, true])('keeps the dialog backdrop above the workspace (alwaysOnTop: %s)', async alwaysOnTop => {
      await mount({}, alwaysOnTop)
      await focus('window')
      dialog.value = true
      await expect.poll(() => findGlobal('.q-dialog__backdrop')).not.toBeNull()
      const backdrop = findGlobal('.q-dialog__backdrop')
      const bounds = find('.qe-page-workspace').getBoundingClientRect()
      const point = {
        x: bounds.left + 20,
        y: bounds.top + 100
      }
      expect(containsPoint(find('.qe-window'), point)).toBe(true)
      expect(containsPoint(find('.qe-sticky'), point)).toBe(true)
      await expectOnTop(backdrop, point)
      await focus('sticky')
      await expectOnTop(backdrop, point)
      await focus('window')
      await expectOnTop(backdrop, point)
    })
  })

  describe('tooltip', () => {
    it.each([false, true])('keeps a native tooltip above focused floating elements (alwaysOnTop: %s)', async alwaysOnTop => {
      await mount({}, alwaysOnTop)
      await focus('window')
      tooltip.value = true
      await expect.poll(() => findGlobal('.q-tooltip')).not.toBeNull()
      const popup = findGlobal('.q-tooltip')
      expect(host.contains(popup)).toBe(false)
      expect(globalThis.getComputedStyle(popup).pointerEvents).toBe('none')
      const previousStyle = popup.getAttribute('style')
      popup.style.setProperty('pointer-events', 'auto', 'important')
      try {
        await expectOnTop(popup)
        expectOverlap(popup)
        await focus('sticky')
        await expectOnTop(popup)
        await focus('window')
        await expectOnTop(popup)
        await focus('sticky')
        await expectOnTop(popup)
      } finally {
        if (previousStyle === null) {
          popup.removeAttribute('style')
        } else {
          popup.setAttribute('style', previousStyle)
        }
      }
      expect(globalThis.getComputedStyle(popup).pointerEvents).toBe('none')
      await expectOnTop(find('.qe-sticky'), getCenter(popup))
    })
  })
})
