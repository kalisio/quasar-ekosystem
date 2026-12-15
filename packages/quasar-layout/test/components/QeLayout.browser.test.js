import { createApp, h, nextTick } from 'vue'
import { Quasar } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QeLayout from '../../src/components/QeLayout.vue'

describe('QeLayout', () => {
  let app, host, layout, drawers

  const TestContent = {
    props: {
      label: String
    },
    setup (props) {
      return () => h('div', {
        'data-testid': props.label
      }, props.label)
    }
  }

  function createContent (label, presentation = {}) {
    return {
      component: 'TestContent',
      props: { label },
      presentation
    }
  }

  function findContent (label) {
    return host.querySelector(`[data-testid="${label}"]`)
  }

  async function mount (configuration = {}) {
    await layout.configure(configuration)
    app = createApp(QeLayout)
    app.use(Quasar)
    app.use(createTestI18n())
    app.component('TestContent', TestContent)
    app.mixin({
      mounted () {
        if (this.$options.name === 'QDrawer') {
          drawers[this.side] = this
        }
      }
    })
    app.mount(host)
    await nextTick()
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
  }

  beforeAll(async () => {
    layout = await setupLayout()
  })

  beforeEach(() => {
    drawers = {}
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

  describe('structure', () => {
    it('renders an empty layout', async () => {
      await mount()
      expect(host.querySelector('.q-layout')).not.toBeNull()
      expect(host.querySelector('.q-page-container')).not.toBeNull()
      expect(host.querySelector('.q-page')).not.toBeNull()
    })
    it('does not render unconfigured sections', async () => {
      await mount()
      expect(host.querySelector('.q-header')).toBeNull()
      expect(host.querySelector('.q-footer')).toBeNull()
      expect(host.querySelector('.q-drawer')).toBeNull()
    })
    it('renders page content', async () => {
      await mount({
        page: createContent('Page')
      })
      expect(findContent('Page')).not.toBeNull()
    })
  })

  describe('header and footer', () => {
    it('renders header content', async () => {
      await mount({
        header: createContent('Header')
      })
      expect(host.querySelector('.q-header')).not.toBeNull()
      expect(findContent('Header')).not.toBeNull()
    })
    it('renders footer content', async () => {
      await mount({
        footer: createContent('Footer')
      })
      expect(host.querySelector('.q-footer')).not.toBeNull()
      expect(findContent('Footer')).not.toBeNull()
    })
    it('renders header and footer together', async () => {
      await mount({
        header: createContent('Header'),
        footer: createContent('Footer')
      })
      expect(findContent('Header')).not.toBeNull()
      expect(findContent('Footer')).not.toBeNull()
    })
    it('forwards header presentation properties', async () => {
      await mount({
        header: createContent('Header', { bordered: true })
      })
      expect(host.querySelector('.q-header--bordered')).not.toBeNull()
    })
    it('forwards footer presentation properties', async () => {
      await mount({
        footer: createContent('Footer', { bordered: true })
      })
      expect(host.querySelector('.q-footer--bordered')).not.toBeNull()
    })
  })

  describe('drawers', () => {
    it('renders a left drawer', async () => {
      await mount({
        drawers: {
          left: createContent('Left', { behavior: 'desktop' })
        }
      })
      expect(host.querySelector('.q-drawer--left')).not.toBeNull()
      expect(findContent('Left')).not.toBeNull()
    })
    it('renders a right drawer', async () => {
      await mount({
        drawers: {
          right: createContent('Right', { behavior: 'desktop' })
        }
      })
      expect(host.querySelector('.q-drawer--right')).not.toBeNull()
      expect(findContent('Right')).not.toBeNull()
    })
    it('renders both drawers', async () => {
      await mount({
        drawers: {
          left: createContent('Left', { behavior: 'desktop' }),
          right: createContent('Right', { behavior: 'desktop' })
        }
      })
      expect(host.querySelectorAll('.q-drawer')).toHaveLength(2)
      expect(findContent('Left')).not.toBeNull()
      expect(findContent('Right')).not.toBeNull()
    })
    it('forwards drawer dimensions', async () => {
      await mount({
        drawers: {
          left: createContent('Left', {
            behavior: 'desktop',
            width: 240
          })
        }
      })
      const drawer = host.querySelector('.q-drawer--left')
      expect(drawer.getBoundingClientRect().width).toBe(240)
    })
  })

  describe('drawer visibility', () => {
    it.each(['left', 'right'])('synchronizes %s drawer visibility from Quasar', async side => {
      await mount({
        drawers: {
          [side]: {
            ...createContent('Drawer', { behavior: 'desktop' }),
            visible: false
          }
        }
      })
      expect(drawers[side]).toBeDefined()
      expect(layout.state.drawers[side].visible).toBe(false)
      drawers[side].show()
      await expect.poll(() => layout.state.drawers[side].visible).toBe(true)
      drawers[side].hide()
      await expect.poll(() => layout.state.drawers[side].visible).toBe(false)
    })
  })

  describe('configuration', () => {
    it('reacts to layout configuration changes', async () => {
      await mount({
        page: createContent('Initial')
      })
      expect(findContent('Initial')).not.toBeNull()
      await layout.configure({
        page: createContent('Updated')
      })
      await nextTick()
      expect(findContent('Initial')).toBeNull()
      expect(findContent('Updated')).not.toBeNull()
    })
    it('renders newly configured sections', async () => {
      await mount()
      await layout.configure({
        header: createContent('Header'),
        footer: createContent('Footer'),
        drawers: {
          left: createContent('Left', { behavior: 'desktop' })
        }
      })
      await nextTick()
      expect(findContent('Header')).not.toBeNull()
      expect(findContent('Footer')).not.toBeNull()
      expect(findContent('Left')).not.toBeNull()
    })
    it('removes previously configured sections', async () => {
      await mount({
        header: createContent('Header'),
        footer: createContent('Footer'),
        drawers: {
          left: createContent('Left', { behavior: 'desktop' })
        }
      })
      await layout.configure({})
      await nextTick()
      expect(host.querySelector('.q-header')).toBeNull()
      expect(host.querySelector('.q-footer')).toBeNull()
      expect(host.querySelector('.q-drawer')).toBeNull()
    })
    it('preserves the layout root when reconfigured', async () => {
      await mount()
      const root = host.querySelector('.q-layout')
      await layout.configure({
        page: createContent('Updated')
      })
      await nextTick()
      expect(host.querySelector('.q-layout')).toBe(root)
    })
  })
})
