import { mount, enableAutoUnmount } from '@vue/test-utils'
import { Quasar, QSelect, QItem } from 'quasar'
import { ColorScale } from '@kalisio/common-graphics'
import { QeColorScale, QeColorScaleSelect } from '../../src/index.js'

enableAutoUnmount(afterEach)

const options = [
  {
    value: 'greens',
    label: 'Greens (nSv/h)',
    scale: new ColorScale({
      colors: 'Greens',
      classes: [0, 100, 200, 500]
    }),
    options: {
      height: 16,
      ticks: {}
    }
  },
  {
    value: 'blues',
    label: 'Blues (µSv/h)',
    scale: new ColorScale({
      colors: 'Blues',
      classes: [0, 10, 20, 50]
    }),
    options: {
      height: 12,
      reverse: true,
      ticks: {}
    }
  }
]

function mountSelect (props = {}, stubs = {}) {
  return mount(QeColorScaleSelect, {
    props: {
      options,
      ...props
    },
    global: {
      plugins: [Quasar],
      stubs: {
        QResizeObserver: true,
        ...stubs
      }
    }
  })
}

const QSelectOptionsStub = {
  props: ['options'],
  template: `
    <div>
      <slot
        v-for="option in options"
        name="option"
        :opt="option"
        :itemProps="{ clickable: true }"
      />
    </div>
  `
}

describe('QeColorScaleSelect', () => {
  describe('rendering', () => {
    it('should render a QSelect', () => {
      const wrapper = mountSelect()
      expect(wrapper.findComponent(QSelect).exists()).toBe(true)
    })
    it('should forward the available options', () => {
      const wrapper = mountSelect()
      expect(wrapper.getComponent(QSelect).props('options')).toEqual(options)
    })
    it('should support an empty list of options', () => {
      const wrapper = mountSelect({ options: [] })
      expect(wrapper.getComponent(QSelect).props('options')).toEqual([])
      expect(wrapper.findComponent(QeColorScale).exists()).toBe(false)
    })
    it('should not render a color scale without a selection', () => {
      const wrapper = mountSelect()
      expect(wrapper.findComponent(QeColorScale).exists()).toBe(false)
    })
    it('should render the selected option label', () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      expect(wrapper.text()).toContain('Greens (nSv/h)')
    })
    it('should render the selected color scale', () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      expect(wrapper.findComponent(QeColorScale).exists()).toBe(true)
      expect(wrapper.find('svg').exists()).toBe(true)
    })
    it('should forward the selected color scale instance', () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      expect(wrapper.getComponent(QeColorScale).props('scale')).toBe(options[0].scale)
    })
    it('should forward the selected color scale rendering options', () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      expect(wrapper.getComponent(QeColorScale).props('options')).toEqual(options[0].options)
    })
    it('should handle an unknown selected value', () => {
      const wrapper = mountSelect({ modelValue: 'unknown' })
      expect(wrapper.findComponent(QeColorScale).exists()).toBe(false)
    })
  })

  describe('options', () => {
    it('should render a color scale for each option', () => {
      const wrapper = mountSelect({}, { QSelect: QSelectOptionsStub })
      expect(wrapper.findAllComponents(QeColorScale)).toHaveLength(options.length)
    })
    it('should render each option label', () => {
      const wrapper = mountSelect({}, { QSelect: QSelectOptionsStub })
      expect(wrapper.text()).toContain('Greens (nSv/h)')
      expect(wrapper.text()).toContain('Blues (µSv/h)')
    })
    it('should forward each color scale instance', () => {
      const wrapper = mountSelect({}, { QSelect: QSelectOptionsStub })
      const scales = wrapper.findAllComponents(QeColorScale)
      scales.forEach((scale, index) => {
        expect(scale.props('scale')).toBe(options[index].scale)
      })
    })
    it('should forward individual rendering options', () => {
      const wrapper = mountSelect({}, { QSelect: QSelectOptionsStub })
      const scales = wrapper.findAllComponents(QeColorScale)
      scales.forEach((scale, index) => {
        expect(scale.props('options')).toEqual(options[index].options)
      })
    })
    it('should forward option item properties', () => {
      const wrapper = mountSelect({}, { QSelect: QSelectOptionsStub })
      const items = wrapper.findAllComponents(QItem)
      expect(items).toHaveLength(options.length)
      items.forEach(item => {
        expect(item.props('clickable')).toBe(true)
      })
    })
  })

  describe('selection', () => {
    it('should forward the selected value', () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      expect(wrapper.getComponent(QSelect).props('modelValue')).toBe('greens')
    })
    it('should configure QSelect to emit option values', () => {
      const wrapper = mountSelect()
      const select = wrapper.getComponent(QSelect)
      expect(select.props('emitValue')).toBe(true)
      expect(select.props('mapOptions')).toBe(true)
    })
    it('should emit the selected value', () => {
      const wrapper = mountSelect()
      wrapper.getComponent(QSelect).vm.$emit('update:modelValue', 'blues')
      expect(wrapper.emitted('update:modelValue')).toEqual([['blues']])
    })
    it('should emit a null value when cleared', () => {
      const wrapper = mountSelect({ modelValue: 'greens', clearable: true })
      wrapper.getComponent(QSelect).vm.$emit('update:modelValue', null)
      expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
    })
    it('should react to selected value changes', async () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      await wrapper.setProps({ modelValue: 'blues' })
      expect(wrapper.text()).toContain('Blues (µSv/h)')
      expect(wrapper.getComponent(QeColorScale).props('scale')).toBe(options[1].scale)
      expect(wrapper.getComponent(QeColorScale).props('options')).toEqual(options[1].options)
    })
    it('should remove the selected color scale when cleared', async () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      await wrapper.setProps({ modelValue: null })
      expect(wrapper.findComponent(QeColorScale).exists()).toBe(false)
    })
    it('should react to available option changes', async () => {
      const wrapper = mountSelect()
      await wrapper.setProps({ options: [options[1]] })
      expect(wrapper.getComponent(QSelect).props('options')).toEqual([options[1]])
    })
    it('should react to changes in the selected color scale definition', async () => {
      const wrapper = mountSelect({ modelValue: 'greens' })
      const scale = new ColorScale({ colors: 'Spectral' })
      await wrapper.setProps({
        options: [{ ...options[0], scale }, options[1]]
      })
      expect(wrapper.getComponent(QeColorScale).props('scale')).toBe(scale)
    })
  })

  describe('validation', () => {
    it('should not display an error by default', () => {
      const wrapper = mountSelect()
      const select = wrapper.getComponent(QSelect)
      expect(select.props('error')).toBe(false)
      expect(select.props('errorMessage')).toBeUndefined()
    })
    it('should display an error when provided', () => {
      const wrapper = mountSelect({ errors: ['Required field'] })
      const select = wrapper.getComponent(QSelect)
      expect(select.props('error')).toBe(true)
      expect(select.props('errorMessage')).toBe('Required field')
    })
    it('should display the first error', () => {
      const wrapper = mountSelect({
        errors: ['Required field', 'Invalid value']
      })
      expect(wrapper.getComponent(QSelect).props('errorMessage')).toBe('Required field')
    })
    it('should react to validation error changes', async () => {
      const wrapper = mountSelect()
      await wrapper.setProps({ errors: ['Invalid value'] })
      expect(wrapper.getComponent(QSelect).props('error')).toBe(true)
      expect(wrapper.getComponent(QSelect).props('errorMessage')).toBe('Invalid value')
    })
    it('should clear validation errors', async () => {
      const wrapper = mountSelect({ errors: ['Invalid value'] })
      await wrapper.setProps({ errors: [] })
      expect(wrapper.getComponent(QSelect).props('error')).toBe(false)
    })
  })

  describe('attribute forwarding', () => {
    it('should forward the field label', () => {
      const wrapper = mountSelect({ label: 'Color scale' })
      expect(wrapper.getComponent(QSelect).props('label')).toBe('Color scale')
    })
    it.each(['dense', 'outlined', 'filled', 'clearable', 'disable', 'readonly', 'loading'])('should forward the %s property', property => {
      const wrapper = mountSelect({ [property]: true })
      expect(wrapper.getComponent(QSelect).props(property)).toBe(true)
    })
  })
})
