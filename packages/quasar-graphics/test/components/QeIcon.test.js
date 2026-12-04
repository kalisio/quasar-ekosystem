import { mount, enableAutoUnmount } from '@vue/test-utils'
import { Quasar, QIcon } from 'quasar'
import { QeIcon } from '../../src/components/index.js'

enableAutoUnmount(afterEach)

function mountIcon (props = {}) {
  return mount(QeIcon, {
    props,
    global: {
      plugins: [Quasar]
    }
  })
}

describe('QeIcon', () => {
  it('should render a Quasar icon', () => {
    const wrapper = mountIcon({ name: 'mdi-map' })
    const icon = wrapper.getComponent(QIcon)
    expect(icon.props('name')).toBe('mdi-map')
    expect(icon.classes()).toContain('mdi-map')
  })
  it('should forward the icon size', () => {
    const wrapper = mountIcon({
      name: 'mdi-map',
      size: '48px'
    })
    expect(wrapper.getComponent(QIcon).props('size')).toBe('48px')
  })
  it('should support native Quasar colors', () => {
    const wrapper = mountIcon({
      name: 'mdi-map',
      color: 'primary'
    })
    expect(wrapper.getComponent(QIcon).classes()).toContain('text-primary')
  })
  it('should support custom colors', () => {
    const wrapper = mountIcon({
      name: 'mdi-map',
      color: '#FF5733'
    })
    const icon = wrapper.getComponent(QIcon)
    expect(icon.classes()).toContain('text-qe-color')
    expect(icon.element.style.getPropertyValue('--qe-color')).toBe('#ff5733')
  })
  it('should support CSS named colors', () => {
    const wrapper = mountIcon({
      name: 'mdi-map',
      color: 'coral'
    })
    const icon = wrapper.getComponent(QIcon)
    expect(icon.classes()).toContain('text-qe-color')
    expect(icon.element.style.getPropertyValue('--qe-color')).toBe('#ff7f50')
  })
  it('should not render an overlay by default', () => {
    const wrapper = mountIcon({ name: 'mdi-map' })
    expect(wrapper.findAllComponents(QIcon)).toHaveLength(1)
    expect(wrapper.find('.qe-icon-overlay').exists()).toBe(false)
  })
  it('should render an overlay', () => {
    const wrapper = mountIcon({
      name: 'mdi-circle',
      overlay: {
        name: 'mdi-arrow-up',
        size: '24px',
        color: 'white'
      }
    })
    const icons = wrapper.findAllComponents(QIcon)
    expect(icons).toHaveLength(2)
    expect(icons[0].props('name')).toBe('mdi-circle')
    expect(icons[1].props('name')).toBe('mdi-arrow-up')
    expect(icons[1].props('size')).toBe('24px')
    expect(icons[1].classes()).toContain('text-white')
  })
  it('should support custom overlay colors', () => {
    const wrapper = mountIcon({
      name: 'mdi-circle',
      color: '#FF0000',
      overlay: {
        name: 'mdi-arrow-up',
        color: '#00FF00'
      }
    })
    const [icon, overlay] = wrapper.findAllComponents(QIcon)
    expect(icon.element.style.getPropertyValue('--qe-color')).toBe('#ff0000')
    expect(overlay.element.style.getPropertyValue('--qe-color')).toBe('#00ff00')
  })
  it('should rotate the overlay', () => {
    const wrapper = mountIcon({
      name: 'mdi-circle',
      overlay: {
        name: 'mdi-arrow-up',
        rotation: 45
      }
    })
    const overlay = wrapper.get('.qe-icon-overlay')
    expect(overlay.element.style.transform).toBe('rotate(45deg)')
  })
  it('should react to icon changes', async () => {
    const wrapper = mountIcon({ name: 'mdi-map' })
    await wrapper.setProps({ name: 'mdi-home' })
    expect(wrapper.getComponent(QIcon).props('name')).toBe('mdi-home')
  })
  it('should react to color changes', async () => {
    const wrapper = mountIcon({
      name: 'mdi-map',
      color: '#FF0000'
    })
    await wrapper.setProps({ color: '#00FF00' })
    expect(wrapper.getComponent(QIcon).element.style.getPropertyValue('--qe-color')).toBe('#00ff00')
  })
  it('should switch between custom and native colors', async () => {
    const wrapper = mountIcon({
      name: 'mdi-map',
      color: '#FF0000'
    })
    await wrapper.setProps({ color: 'primary' })
    const icon = wrapper.getComponent(QIcon)
    expect(icon.classes()).toContain('text-primary')
    expect(icon.classes()).not.toContain('text-qe-color')
    expect(icon.element.style.getPropertyValue('--qe-color')).toBe('')
  })
  it('should react to overlay changes', async () => {
    const wrapper = mountIcon({
      name: 'mdi-circle',
      overlay: {
        name: 'mdi-arrow-up',
        rotation: 0
      }
    })
    await wrapper.setProps({
      overlay: {
        name: 'mdi-arrow-down',
        rotation: 90
      }
    })
    expect(wrapper.findAllComponents(QIcon)[1].props('name')).toBe('mdi-arrow-down')
    expect(wrapper.get('.qe-icon-overlay').element.style.transform).toBe('rotate(90deg)')
  })
  it('should remove the overlay', async () => {
    const wrapper = mountIcon({
      name: 'mdi-circle',
      overlay: {
        name: 'mdi-arrow-up'
      }
    })
    await wrapper.setProps({ overlay: undefined })
    expect(wrapper.findAllComponents(QIcon)).toHaveLength(1)
    expect(wrapper.find('.qe-icon-overlay').exists()).toBe(false)
  })
})
