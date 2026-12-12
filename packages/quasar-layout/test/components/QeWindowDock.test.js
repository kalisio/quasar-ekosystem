import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { Quasar } from 'quasar'
import { QeWindowDock, setupLayout } from '../../src/index.js'

describe('QeWindowDock', () => {
  let layout, dock

  beforeAll(() => {
    layout = setupLayout({ persistence: false })
  })

  beforeEach(() => {
    layout.configure({
      page: { windows: [{ id: 'notes', label: 'Release notes', presentation: { minimizable: true } }] }
    })
  })

  afterEach(() => {
    dock?.unmount()
  })

  it('uses natural sizing by default and updates the nominal width when the prop changes', async () => {
    dock = mount(QeWindowDock, { global: { plugins: [Quasar] } })
    expect(dock.props('width')).toBeUndefined()
    expect(dock.props('mode')).toBe('collapsible')
    expect(dock.element.style.getPropertyValue('--qe-window-dock-width')).toBe('240px')
    await dock.setProps({ width: 180 })
    expect(dock.element.style.getPropertyValue('--qe-window-dock-width')).toBe('180px')
  })

  it('restores minimized windows and hides the empty dock', async () => {
    dock = mount(QeWindowDock, { props: { mode: 'expanded' }, global: { plugins: [Quasar] } })
    expect(dock.classes()).toContain('qe-window-dock--hidden')
    layout.minimize('page.windows.notes')
    await nextTick()
    expect(dock.classes()).not.toContain('qe-window-dock--hidden')
    await dock.get('button[aria-label="Restore Release notes"]').trigger('click')
    expect(dock.classes()).toContain('qe-window-dock--hidden')
    layout.minimize('page.windows.notes')
    await nextTick()
    layout.hide('page.windows.notes')
    await nextTick()
    expect(dock.find('button').exists()).toBe(false)
    expect(dock.classes()).toContain('qe-window-dock--hidden')
  })
})
