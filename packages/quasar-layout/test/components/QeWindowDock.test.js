import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { Quasar } from 'quasar'
import { createTestI18n } from '../i18n.js'
import { QeWindowDock, setupLayout } from '../../src/index.js'
import { provideFab } from '../../src/runtime/fab.js'

describe('QeWindowDock', () => {
  let layout, dock

  // Stands in for the QeFab frame that hosts the dock.
  const Host = defineComponent({
    props: { dock: Object },
    setup (props) {
      provideFab({ element: ref(null) })
      return () => h(QeWindowDock, props.dock)
    }
  })

  beforeAll(async () => {
    layout = await setupLayout({ persistence: false })
  })

  beforeEach(async () => {
    await layout.configure({
      page: { windows: [{ id: 'notes', label: 'Release notes', presentation: { minimizable: true } }] }
    })
  })

  afterEach(() => {
    dock?.unmount()
    dock = null
  })

  it('requires a hosting QeFab', () => {
    expect(() => mount(QeWindowDock, { global: { plugins: [Quasar, createTestI18n()] } })).toThrow('QeWindowDock must be hosted in a QeFab')
  })
  it('uses natural sizing by default', () => {
    dock = mount(Host, { global: { plugins: [Quasar, createTestI18n()] } })
    expect(dock.findComponent(QeWindowDock).props('width')).toBeUndefined()
  })
  it('lists minimized windows and renders nothing when empty', async () => {
    dock = mount(Host, { global: { plugins: [Quasar, createTestI18n()] } })
    expect(dock.find('.qe-window-dock').exists()).toBe(false)
    layout.minimize('page.windows.notes')
    await nextTick()
    expect(dock.find('.qe-window-dock').exists()).toBe(true)
    expect(dock.get('.qe-window-dock-badge').text()).toBe('1')
    expect(dock.find('button[aria-label="Restore Release notes"]').exists()).toBe(true)
    layout.restore('page.windows.notes')
    await nextTick()
    expect(dock.find('.qe-window-dock').exists()).toBe(false)
    layout.minimize('page.windows.notes')
    await nextTick()
    layout.hide('page.windows.notes')
    await nextTick()
    expect(dock.find('.qe-window-dock').exists()).toBe(false)
  })
})
