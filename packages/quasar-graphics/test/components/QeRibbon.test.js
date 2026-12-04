import { mount, enableAutoUnmount } from '@vue/test-utils'
import { QeRibbon } from '../../src/components/index.js'

enableAutoUnmount(afterEach)

function mountRibbon (props = {}) {
  return mount(QeRibbon, { props })
}

describe('QeRibbon', () => {
  describe('rendering', () => {
    it('should render a ribbon', () => {
      const wrapper = mountRibbon({ text: 'PREVIEW' })
      expect(wrapper.classes()).toContain('qe-ribbon')
      expect(wrapper.text()).toBe('PREVIEW')
    })
    it('should render an empty ribbon by default', () => {
      const wrapper = mountRibbon()
      expect(wrapper.text()).toBe('')
    })
    it('should use default dimensions', () => {
      const wrapper = mountRibbon()
      const { style } = wrapper.element
      expect(style.width).toBe('500px')
      expect(style.height).toBe('32px')
      expect(style.fontSize).toBe('24px')
      expect(style.letterSpacing).toBe('2px')
    })
    it('should support custom sizes', () => {
      const wrapper = mountRibbon({ size: 40 })
      const { style } = wrapper.element
      expect(style.height).toBe('40px')
      expect(style.fontSize).toBe('32px')
    })
    it('should support custom letter spacing', () => {
      const wrapper = mountRibbon({ letterSpacing: 4 })
      expect(wrapper.element.style.letterSpacing).toBe('4px')
    })
  })

  describe('positioning', () => {
    it('should use the top-left position by default', () => {
      const wrapper = mountRibbon()
      const { style } = wrapper.element
      expect(parseFloat(style.top)).toBe(0)
      expect(parseFloat(style.left)).toBe(0)
      expect(style.bottom).toBe('')
      expect(style.right).toBe('')
      expect(style.transform).toBe('translate(-200px, 34px) rotate(-45deg)')
    })
    it.each([
      ['top-left', 'top', 'left', -200, 34, -45],
      ['top-right', 'top', 'right', 200, 34, 45],
      ['bottom-right', 'bottom', 'right', 200, -34, -45],
      ['bottom-left', 'bottom', 'left', -200, -34, 45]
    ])('should support the %s position', (position, vertical, horizontal, x, y, rotation) => {
      const wrapper = mountRibbon({ position })
      const { style } = wrapper.element
      expect(parseFloat(style[vertical])).toBe(0)
      expect(parseFloat(style[horizontal])).toBe(0)
      expect(style[vertical === 'top' ? 'bottom' : 'top']).toBe('')
      expect(style[horizontal === 'left' ? 'right' : 'left']).toBe('')
      expect(style.transform).toBe(`translate(${x}px, ${y}px) rotate(${rotation}deg)`)
    })
    it.each([
      ['top-left', -180, 40, -45],
      ['top-right', 180, 40, 45],
      ['bottom-right', 180, -40, -45],
      ['bottom-left', -180, -40, 45]
    ])('should support a custom origin at %s', (position, x, y, rotation) => {
      const wrapper = mountRibbon({
        position,
        origin: [70, 60],
        size: 40
      })
      expect(wrapper.element.style.transform).toBe(`translate(${x}px, ${y}px) rotate(${rotation}deg)`)
    })
    it('should create independent default origins', () => {
      const first = mountRibbon()
      const second = mountRibbon()
      expect(first.props('origin')).toEqual([50, 50])
      expect(second.props('origin')).toEqual([50, 50])
      expect(first.props('origin')).not.toBe(second.props('origin'))
    })
  })

  describe('colors', () => {
    it('should use default Quasar colors', () => {
      const wrapper = mountRibbon()
      expect(wrapper.classes()).toContain('bg-primary')
      expect(wrapper.classes()).toContain('text-white')
    })
    it('should support native Quasar colors', () => {
      const wrapper = mountRibbon({
        color: 'red-5',
        textColor: 'grey-9'
      })
      expect(wrapper.classes()).toContain('bg-red-5')
      expect(wrapper.classes()).toContain('text-grey-9')
    })
    it('should support custom background colors', () => {
      const wrapper = mountRibbon({ color: '#FF5733' })
      expect(wrapper.classes()).toContain('bg-qe-color')
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('#ff5733')
    })
    it('should support custom text colors', () => {
      const wrapper = mountRibbon({ textColor: '#ABC' })
      expect(wrapper.classes()).toContain('text-qe-text-color')
      expect(wrapper.element.style.getPropertyValue('--qe-text-color')).toBe('#aabbcc')
    })
    it('should support custom background and text colors', () => {
      const wrapper = mountRibbon({
        color: '#FF5733',
        textColor: '#ABC'
      })
      expect(wrapper.classes()).toContain('bg-qe-color')
      expect(wrapper.classes()).toContain('text-qe-text-color')
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('#ff5733')
      expect(wrapper.element.style.getPropertyValue('--qe-text-color')).toBe('#aabbcc')
    })
    it('should support CSS named colors', () => {
      const wrapper = mountRibbon({ color: 'coral' })
      expect(wrapper.classes()).toContain('bg-qe-color')
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('#ff7f50')
    })
    it('should support dynamic CSS variable colors', () => {
      const wrapper = mountRibbon({ color: 'dark-page' })
      expect(wrapper.classes()).toContain('bg-qe-color')
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('var(--q-dark-page)')
    })
    it('should ignore invalid colors', () => {
      const wrapper = mountRibbon({
        color: 'invalid-color',
        textColor: 'invalid-color'
      })
      expect(wrapper.classes()).toEqual(['qe-ribbon'])
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('')
      expect(wrapper.element.style.getPropertyValue('--qe-text-color')).toBe('')
    })
  })

  describe('reactivity', () => {
    it('should react to text changes', async () => {
      const wrapper = mountRibbon({ text: 'PREVIEW' })
      await wrapper.setProps({ text: 'BETA' })
      expect(wrapper.text()).toBe('BETA')
    })
    it('should react to size changes', async () => {
      const wrapper = mountRibbon()
      await wrapper.setProps({ size: 40 })
      const { style } = wrapper.element
      expect(style.height).toBe('40px')
      expect(style.fontSize).toBe('32px')
      expect(style.transform).toBe('translate(-200px, 30px) rotate(-45deg)')
    })
    it('should react to letter spacing changes', async () => {
      const wrapper = mountRibbon()
      await wrapper.setProps({ letterSpacing: 5 })
      expect(wrapper.element.style.letterSpacing).toBe('5px')
    })
    it('should react to origin changes', async () => {
      const wrapper = mountRibbon()
      await wrapper.setProps({ origin: [70, 60] })
      expect(wrapper.element.style.transform).toBe('translate(-180px, 44px) rotate(-45deg)')
    })
    it('should react to position changes', async () => {
      const wrapper = mountRibbon({ position: 'top-left' })
      await wrapper.setProps({ position: 'bottom-right' })
      const { style } = wrapper.element
      expect(style.top).toBe('')
      expect(style.left).toBe('')
      expect(parseFloat(style.bottom)).toBe(0)
      expect(parseFloat(style.right)).toBe(0)
      expect(style.transform).toBe('translate(200px, -34px) rotate(-45deg)')
    })
    it('should react to custom color changes', async () => {
      const wrapper = mountRibbon({ color: '#FF0000' })
      await wrapper.setProps({ color: '#00FF00' })
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('#00ff00')
    })
    it('should switch from a native color to a custom color', async () => {
      const wrapper = mountRibbon({ color: 'primary' })
      await wrapper.setProps({ color: '#FF5733' })
      expect(wrapper.classes()).not.toContain('bg-primary')
      expect(wrapper.classes()).toContain('bg-qe-color')
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('#ff5733')
    })
    it('should switch from a custom color to a native color', async () => {
      const wrapper = mountRibbon({ color: '#FF5733' })
      await wrapper.setProps({ color: 'primary' })
      expect(wrapper.classes()).not.toContain('bg-qe-color')
      expect(wrapper.classes()).toContain('bg-primary')
      expect(wrapper.element.style.getPropertyValue('--qe-color')).toBe('')
    })
    it('should react to text color changes', async () => {
      const wrapper = mountRibbon({ textColor: 'white' })
      await wrapper.setProps({ textColor: '#ABC' })
      expect(wrapper.classes()).not.toContain('text-white')
      expect(wrapper.classes()).toContain('text-qe-text-color')
      expect(wrapper.element.style.getPropertyValue('--qe-text-color')).toBe('#aabbcc')
    })
    it('should remove custom text color bindings', async () => {
      const wrapper = mountRibbon({ textColor: '#ABC' })
      await wrapper.setProps({ textColor: 'white' })
      expect(wrapper.classes()).not.toContain('text-qe-text-color')
      expect(wrapper.classes()).toContain('text-white')
      expect(wrapper.element.style.getPropertyValue('--qe-text-color')).toBe('')
    })
  })

  describe('validation', () => {
    it.each([
      'top-left',
      'top-right',
      'bottom-right',
      'bottom-left'
    ])('should accept position %s', value => {
      expect(QeRibbon.props.position.validator(value)).toBe(true)
    })
    it.each([
      'center',
      'top',
      'left',
      '',
      'invalid'
    ])('should reject position %s', value => {
      expect(QeRibbon.props.position.validator(value)).toBe(false)
    })
    it.each([
      9,
      16,
      32,
      40,
      64
    ])('should accept size %s', value => {
      expect(QeRibbon.props.size.validator(value)).toBe(true)
    })
    it.each([
      -1,
      0,
      8,
      NaN,
      Infinity,
      -Infinity,
      '32',
      null,
      undefined
    ])('should reject size %s', value => {
      expect(QeRibbon.props.size.validator(value)).toBe(false)
    })
    it.each([
      [[50, 50]],
      [[0, 0]],
      [[70, 60]],
      [[12.5, 24.5]]
    ])('should accept origin %j', value => {
      expect(QeRibbon.props.origin.validator(value)).toBe(true)
    })
    it.each([
      [[]],
      [[50]],
      [[50, 50, 50]],
      [['50', 50]],
      [[NaN, 50]],
      [[Infinity, 50]],
      [[50, -Infinity]],
      [null],
      [undefined],
      ['50,50'],
      [{}]
    ])('should reject origin %j', value => {
      expect(QeRibbon.props.origin.validator(value)).toBe(false)
    })
  })
})
