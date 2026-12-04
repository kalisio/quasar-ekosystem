import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { Quasar, QTooltip } from 'quasar'
import { ShapeFactory } from '@kalisio/common-graphics'
import { QeShape, shapeFactoryKey } from '../../src/index.js'
import { getDefaultShapeFactory } from '../../src/runtime/shape-factory.js'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
})

function mountShape (props = {}, factory) {
  return mount(QeShape, {
    props: {
      options: {
        shape: 'circle',
        radius: 16,
        color: '#ff0000'
      },
      ...props
    },
    global: {
      plugins: [Quasar],
      provide: factory ? { [shapeFactoryKey]: factory } : {}
    }
  })
}

describe('QeShape', () => {
  describe('rendering', () => {
    it('should render an SVG shape', () => {
      const wrapper = mountShape()
      expect(wrapper.find('svg').exists()).toBe(true)
      expect(wrapper.find('svg circle').exists()).toBe(true)
    })
    it('should respect shape dimensions', () => {
      const wrapper = mountShape()
      const svg = wrapper.get('svg')
      expect(svg.attributes('width')).toBe('32')
      expect(svg.attributes('height')).toBe('32')
    })
    it('should respect shape color', () => {
      const wrapper = mountShape()
      expect(wrapper.get('circle').attributes('fill')).toBe('#ff0000')
    })
    it('should render a shape with a stroke', () => {
      const wrapper = mountShape({
        options: {
          shape: 'circle',
          radius: 16,
          color: '#ff0000',
          stroke: {
            color: '#000000',
            width: 2
          }
        }
      })
      const circle = wrapper.get('circle')
      expect(circle.attributes('stroke')).toBe('#000000')
      expect(circle.attributes('stroke-width')).toBe('2')
    })
    it('should render a shape with text', () => {
      const wrapper = mountShape({
        options: {
          shape: 'circle',
          radius: 16,
          text: {
            label: '42',
            color: '#ffffff'
          }
        }
      })
      const text = wrapper.get('svg text')
      expect(text.text()).toBe('42')
      expect(text.attributes('fill')).toBe('#ffffff')
    })
    it('should not render an empty SVG container', () => {
      const factory = new ShapeFactory()
      vi.spyOn(factory, 'build').mockReturnValueOnce({
        toSVG: () => ''
      })
      const wrapper = mountShape({}, factory)
      expect(wrapper.find('svg').exists()).toBe(false)
      expect(wrapper.element.children).toHaveLength(0)
    })
  })

  describe('tooltip', () => {
    it('should not render a tooltip by default', () => {
      const wrapper = mountShape()
      expect(wrapper.findComponent(QTooltip).exists()).toBe(false)
    })
    it('should render a tooltip when provided', () => {
      const wrapper = mountShape({ tooltip: 'Station' })
      expect(wrapper.findComponent(QTooltip).exists()).toBe(true)
    })
    it('should render the tooltip text', () => {
      const wrapper = mount(QeShape, {
        props: {
          options: { shape: 'circle', radius: 16 },
          tooltip: 'Station'
        },
        global: {
          plugins: [Quasar],
          stubs: {
            QTooltip: {
              template: '<div><slot /></div>'
            }
          }
        }
      })
      expect(wrapper.text()).toBe('Station')
    })
    it('should react to tooltip changes', async () => {
      const wrapper = mountShape()
      await wrapper.setProps({ tooltip: 'Station' })
      expect(wrapper.findComponent(QTooltip).exists()).toBe(true)
      await wrapper.setProps({ tooltip: undefined })
      expect(wrapper.findComponent(QTooltip).exists()).toBe(false)
    })
  })

  describe('reactivity', () => {
    it('should react to shape color changes', async () => {
      const wrapper = mountShape()
      await wrapper.setProps({
        options: {
          shape: 'circle',
          radius: 16,
          color: '#0000ff'
        }
      })
      expect(wrapper.get('circle').attributes('fill')).toBe('#0000ff')
    })
    it('should react to shape size changes', async () => {
      const wrapper = mountShape()
      await wrapper.setProps({
        options: {
          shape: 'circle',
          radius: 32
        }
      })
      const svg = wrapper.get('svg')
      expect(svg.attributes('width')).toBe('64')
      expect(svg.attributes('height')).toBe('64')
    })
    it('should react to shape type changes', async () => {
      const wrapper = mountShape()
      await wrapper.setProps({
        options: {
          shape: 'rect',
          width: 32,
          height: 24
        }
      })
      expect(wrapper.find('svg rect').exists()).toBe(true)
      expect(wrapper.find('svg circle').exists()).toBe(false)
    })
    it('should not mutate shape options', () => {
      const options = Object.freeze({
        shape: 'circle',
        radius: 16,
        color: '#ff0000',
        stroke: Object.freeze({
          color: '#000000',
          width: 2
        })
      })
      mountShape({ options })
      expect(options).toEqual({
        shape: 'circle',
        radius: 16,
        color: '#ff0000',
        stroke: {
          color: '#000000',
          width: 2
        }
      })
    })
  })

  describe('shape factory', () => {
    it('should use the default shape factory', () => {
      const factory = getDefaultShapeFactory()
      const build = vi.spyOn(factory, 'build')
      const options = { shape: 'circle', radius: 16 }
      mountShape({ options })
      expect(build).toHaveBeenCalledExactlyOnceWith(options)
    })
    it('should share the default shape factory between components', () => {
      const factory = getDefaultShapeFactory()
      const build = vi.spyOn(factory, 'build')
      mountShape()
      mountShape()
      expect(build).toHaveBeenCalledTimes(2)
    })
    it('should use an injected shape factory', () => {
      const factory = new ShapeFactory()
      const build = vi.spyOn(factory, 'build')
      const defaultBuild = vi.spyOn(getDefaultShapeFactory(), 'build')
      const options = { shape: 'circle', radius: 16 }
      mountShape({ options }, factory)
      expect(build).toHaveBeenCalledExactlyOnceWith(options)
      expect(defaultBuild).not.toHaveBeenCalled()
    })
    it('should share an injected shape factory between components', () => {
      const factory = new ShapeFactory()
      const build = vi.spyOn(factory, 'build')
      mountShape({}, factory)
      mountShape({}, factory)
      expect(build).toHaveBeenCalledTimes(2)
    })
    it('should render custom shapes registered in the injected factory', () => {
      const factory = new ShapeFactory()
      factory.register('custom-shape', () => ({
        width: 20,
        height: 20,
        margin: 0,
        shape: '<path d="M0 0 L100 100" />'
      }))
      const wrapper = mountShape({
        options: { shape: 'custom-shape' }
      }, factory)
      expect(wrapper.find('svg path').exists()).toBe(true)
      expect(wrapper.get('path').attributes('d')).toBe('M0 0 L100 100')
    })
  })
})
