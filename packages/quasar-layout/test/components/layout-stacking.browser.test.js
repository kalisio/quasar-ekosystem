import { page } from 'vitest/browser'
import { createApp, h, ref, nextTick } from 'vue'
import { Quasar, QMenu, QDialog, QTooltip } from 'quasar'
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

  function createWindow () {
    return {
      id: 'window',
      presentation: {
        type: 'floating',
        width: '100%',
        height: '100%'
      },
      widgets: [{
        id: 'widget',
        component: 'TestWidget'
      }]
    }
  }

  function createSticky () {
    return {
      id: 'sticky',
      component: 'TestContent',
      props: { label: 'sticky' },
      presentation: {
        position: 'center',
        expand: true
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

  async function mount (configuration = {}) {
    layout.configure({
      view: 'hHh Lpr fFf',
      ...configuration,
      page: {
        windows: [createWindow()],
        stickies: [createSticky()]
      }
    })
    app = createApp(QeLayout)
    app.use(Quasar)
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
    layout = setupLayout()
    await page.viewport(1000, 800)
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
    it('keeps focused overlays below the header', async () => {
      await mount({
        header: createContent('header', '60px')
      })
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
    it('keeps focused overlays above the footer', async () => {
      await mount({
        footer: createContent('footer', '50px')
      })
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
    it.each(['left', 'right'])('keeps the %s drawer above focused overlays', async side => {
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
      })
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
    it('keeps a native menu above focused overlays', async () => {
      await mount()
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
    it('keeps a native dialog above focused overlays', async () => {
      await mount()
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
    it('keeps the dialog backdrop above the workspace', async () => {
      await mount()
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
    it('keeps a native tooltip above focused overlays', async () => {
      await mount()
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
