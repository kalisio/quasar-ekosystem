import { ref, isProxy, nextTick, h } from 'vue'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { Quasar, QResizeObserver } from 'quasar'
import { ColorScale } from '@kalisio/common-graphics'
import { QeColorScale } from '../../src/index.js'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
})

function mountScale (props = {}) {
  return mount(QeColorScale, {
    props: {
      scale: new ColorScale(),
      ...props
    },
    global: {
      plugins: [Quasar],
      stubs: {
        QResizeObserver: true
      }
    }
  })
}

async function resize (wrapper, width, height = 100) {
  wrapper.getComponent(QResizeObserver).vm.$emit('resize', { width, height })
  await nextTick()
}

describe('QeColorScale', () => {
  describe('rendering', () => {
    it('should render an SVG color scale', () => {
      const wrapper = mountScale()
      expect(wrapper.find('svg').exists()).toBe(true)
      expect(wrapper.find('linearGradient').exists()).toBe(true)
    })
    it('should render a continuous color scale', () => {
      const scale = new ColorScale({ colors: 'Spectral' })
      const wrapper = mountScale({ scale })
      expect(wrapper.find('linearGradient').exists()).toBe(true)
      expect(wrapper.findAll('svg rect')).toHaveLength(1)
    })
    it('should render a discrete color scale', () => {
      const scale = new ColorScale({ colors: 'Spectral', classes: 5 })
      const wrapper = mountScale({ scale })
      expect(wrapper.find('linearGradient').exists()).toBe(false)
      expect(wrapper.findAll('svg rect')).toHaveLength(5)
    })
    it('should render the default dimensions', () => {
      const wrapper = mountScale()
      const svg = wrapper.get('svg')
      expect(svg.attributes('width')).toBe('200')
      expect(svg.attributes('height')).toBe('20')
    })
    it('should respect explicit dimensions', () => {
      const wrapper = mountScale({
        options: { width: 300, height: 16 }
      })
      const svg = wrapper.get('svg')
      expect(svg.attributes('width')).toBe('300')
      expect(svg.attributes('height')).toBe('16')
    })
    it('should forward rendering options to the color scale', () => {
      const toSVG = vi.spyOn(ColorScale.prototype, 'toSVG')
      const options = {
        width: 20,
        height: 300,
        orientation: 'vertical',
        reverse: true,
        samples: 32,
        id: 'test-gradient'
      }
      mountScale({ options })
      expect(toSVG).toHaveBeenLastCalledWith(options)
    })
    it('should render a label', () => {
      const wrapper = mountScale({
        options: {
          label: { text: 'Temperature (°C)' }
        }
      })
      expect(wrapper.get('svg text').text()).toBe('Temperature (°C)')
    })
    it('should render ticks', () => {
      const scale = new ColorScale({ domain: [0, 100] })
      const wrapper = mountScale({
        scale,
        options: {
          ticks: { values: [0, 50, 100] }
        }
      })
      const ticks = wrapper.findAll('svg text').map(tick => tick.text())
      expect(ticks).toEqual(['0', '50', '100'])
    })
    it('should render formatted ticks', () => {
      const scale = new ColorScale({ domain: [0, 100] })
      const wrapper = mountScale({
        scale,
        options: {
          ticks: {
            values: [0, 50, 100],
            format: value => `${value} °C`
          }
        }
      })
      const ticks = wrapper.findAll('svg text').map(tick => tick.text())
      expect(ticks).toEqual(['0 °C', '50 °C', '100 °C'])
    })
    it('should render label content as text', () => {
      const text = '<script>alert("test")</script> & text'
      const wrapper = mountScale({
        options: {
          label: { text }
        }
      })
      expect(wrapper.get('svg text').text()).toBe(text)
      expect(wrapper.find('script').exists()).toBe(false)
    })
  })

  describe('responsive rendering', () => {
    it('should configure the resize observer debounce', () => {
      const wrapper = mountScale()
      expect(wrapper.getComponent(QResizeObserver).props('debounce')).toBe(200)
    })
    it('should adapt to the available width', async () => {
      const wrapper = mountScale()
      await resize(wrapper, 400)
      expect(wrapper.get('svg').attributes('width')).toBe('400')
    })
    it('should adapt to a smaller available width', async () => {
      const wrapper = mountScale()
      await resize(wrapper, 400)
      await resize(wrapper, 150)
      expect(wrapper.get('svg').attributes('width')).toBe('150')
    })
    it('should ignore a zero width', async () => {
      const wrapper = mountScale()
      await resize(wrapper, 400)
      await resize(wrapper, 0)
      expect(wrapper.get('svg').attributes('width')).toBe('400')
    })
    it('should ignore a negative width', async () => {
      const wrapper = mountScale()
      await resize(wrapper, -100)
      expect(wrapper.get('svg').attributes('width')).toBe('200')
    })
    it('should not render again when the width is unchanged', async () => {
      const wrapper = mountScale()
      await resize(wrapper, 400)
      const toSVG = vi.spyOn(ColorScale.prototype, 'toSVG')
      await resize(wrapper, 400)
      expect(toSVG).not.toHaveBeenCalled()
    })
    it('should not render again when only the height changes', async () => {
      const wrapper = mountScale()
      await resize(wrapper, 400, 100)
      const toSVG = vi.spyOn(ColorScale.prototype, 'toSVG')
      await resize(wrapper, 400, 200)
      expect(toSVG).not.toHaveBeenCalled()
    })
    it('should not override an explicit width', async () => {
      const wrapper = mountScale({
        options: { width: 300 }
      })
      const toSVG = vi.spyOn(ColorScale.prototype, 'toSVG')
      await resize(wrapper, 500)
      expect(wrapper.get('svg').attributes('width')).toBe('300')
      expect(toSVG).not.toHaveBeenCalled()
    })
    it('should not resize a vertical color scale', async () => {
      const wrapper = mountScale({
        options: {
          orientation: 'vertical',
          width: 20,
          height: 300
        }
      })
      const toSVG = vi.spyOn(ColorScale.prototype, 'toSVG')
      await resize(wrapper, 500)
      const svg = wrapper.get('svg')
      expect(svg.attributes('width')).toBe('20')
      expect(svg.attributes('height')).toBe('300')
      expect(toSVG).not.toHaveBeenCalled()
    })
    it('should use the latest available width when switching to responsive rendering', async () => {
      const wrapper = mountScale({
        options: { width: 300 }
      })
      await resize(wrapper, 500)
      await wrapper.setProps({ options: {} })
      expect(wrapper.get('svg').attributes('width')).toBe('500')
    })
    it('should use the latest available width when switching to horizontal rendering', async () => {
      const wrapper = mountScale({
        options: {
          orientation: 'vertical',
          width: 20,
          height: 300
        }
      })
      await resize(wrapper, 500)
      await wrapper.setProps({
        options: { orientation: 'horizontal' }
      })
      expect(wrapper.get('svg').attributes('width')).toBe('500')
    })
    it('should not mutate rendering options', async () => {
      const options = Object.freeze({ height: 16 })
      const wrapper = mountScale({ options })
      await resize(wrapper, 400)
      expect(options).toEqual({ height: 16 })
      expect(wrapper.get('svg').attributes('width')).toBe('400')
    })
  })

  describe('reactivity', () => {
    it('should react to rendering option changes', async () => {
      const wrapper = mountScale()
      await wrapper.setProps({
        options: { width: 300, height: 30 }
      })
      const svg = wrapper.get('svg')
      expect(svg.attributes('width')).toBe('300')
      expect(svg.attributes('height')).toBe('30')
    })
    it('should react to color scale changes', async () => {
      const wrapper = mountScale({
        scale: new ColorScale({ colors: ['red', 'blue'] })
      })
      expect(wrapper.get('stop').attributes('stop-color')).toBe('#ff0000')
      await wrapper.setProps({
        scale: new ColorScale({ colors: ['green', 'yellow'] })
      })
      expect(wrapper.get('stop').attributes('stop-color')).toBe('#008000')
    })
    it('should react to changes between continuous and discrete scales', async () => {
      const wrapper = mountScale()
      expect(wrapper.find('linearGradient').exists()).toBe(true)
      await wrapper.setProps({
        scale: new ColorScale({ classes: 4 })
      })
      expect(wrapper.find('linearGradient').exists()).toBe(false)
      expect(wrapper.findAll('svg rect')).toHaveLength(4)
    })
    it('should react to label changes', async () => {
      const wrapper = mountScale({
        options: { label: { text: 'Temperature' } }
      })
      await wrapper.setProps({
        options: { label: { text: 'Concentration' } }
      })
      expect(wrapper.get('svg text').text()).toBe('Concentration')
    })
    it('should preserve ColorScale instances in reactive state', () => {
      const scale = new ColorScale()
      const state = ref(scale)
      expect(isProxy(state.value)).toBe(false)
      expect(state.value).toBe(scale)
      expect(state.value.toSVG()).toContain('<svg')
    })
    it('should react to a ColorScale instance replaced in reactive state', async () => {
      const scale = ref(new ColorScale({ colors: ['red', 'blue'] }))
      const wrapper = mount({
        setup () {
          return () => h(QeColorScale, { scale: scale.value })
        }
      }, {
        global: {
          plugins: [Quasar],
          stubs: {
            QResizeObserver: true
          }
        }
      })
      expect(wrapper.get('stop').attributes('stop-color')).toBe('#ff0000')
      scale.value = new ColorScale({ colors: ['green', 'yellow'] })
      await nextTick()
      expect(wrapper.get('stop').attributes('stop-color')).toBe('#008000')
    })
  })
})
