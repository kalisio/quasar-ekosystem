import { createApp, effectScope, h, isReadonly, nextTick, shallowRef } from 'vue'
import { useBreakpoint, getBreakpoint, provideBreakpoint } from '../../src/index.js'

describe('useBreakpoint', () => {
  let scope, element, observers

  beforeEach(() => {
    scope = effectScope()
    element = shallowRef(document.createElement('div'))
    observers = []
    vi.stubGlobal('ResizeObserver', class {
      constructor (onResize) {
        this.observe = vi.fn()
        this.disconnect = vi.fn()
        this.resize = (width, height) => onResize([{ contentRect: { width, height } }])
        observers.push(this)
      }
    })
  })

  afterEach(() => {
    scope.stop()
    vi.unstubAllGlobals()
  })

  it('uses the exact default boundaries and exposes read-only Quasar-style flags', () => {
    const breakpoint = scope.run(() => useBreakpoint(element))
    expect(isReadonly(breakpoint)).toBe(true)
    expect(isReadonly(breakpoint.lt)).toBe(true)
    expect(isReadonly(breakpoint.gt)).toBe(true)
    expect(breakpoint).toMatchObject({ name: 'xs', width: 0, height: 0 })
    const names = ['xs', 'sm', 'md', 'lg', 'xl']
    const cases = [[0, 0], [319, 0], [320, 1], [479, 1], [480, 2], [767, 2], [768, 3], [1023, 3], [1024, 4], [1500, 4]]
    for (const [width, level] of cases) {
      observers[0].resize(width, 120)
      expect(breakpoint).toMatchObject({ width, height: 120, name: names[level] })
      names.forEach((name, index) => {
        expect(breakpoint[name]).toBe(index === level)
        if (index > 0) expect(breakpoint.lt[name]).toBe(level < index)
        if (index < names.length - 1) expect(breakpoint.gt[name]).toBe(level > index)
      })
    }
  })

  it('accepts custom thresholds while retaining unspecified defaults', () => {
    const breakpoint = scope.run(() => useBreakpoint(element.value, { sizes: { sm: 240, md: 400 } }))
    observers[0].resize(239, 5)
    expect(breakpoint.name).toBe('xs')
    observers[0].resize(240, 5)
    expect(breakpoint.name).toBe('sm')
    observers[0].resize(400, 5)
    expect(breakpoint.name).toBe('md')
    observers[0].resize(768, 5)
    expect(breakpoint.name).toBe('lg')
    expect(() => scope.run(() => useBreakpoint(element, { sizes: { sm: 500 } }))).toThrow()
  })

  it('observes replacements and disconnects when the source or scope is removed', async () => {
    const breakpoint = scope.run(() => useBreakpoint(() => element.value))
    expect(observers[0].observe).toHaveBeenCalledWith(element.value)
    observers[0].resize(400, 150)
    element.value = document.createElement('section')
    await nextTick()
    expect(observers[0].disconnect).toHaveBeenCalledOnce()
    expect(observers[1].observe).toHaveBeenCalledWith(element.value)
    observers[0].resize(900, 200)
    expect(breakpoint.width).toBe(0)
    observers[1].resize(600, 100)
    expect(breakpoint.name).toBe('md')
    element.value = null
    await nextTick()
    expect(observers[1].disconnect).toHaveBeenCalledOnce()
    expect(breakpoint.width).toBe(0)
    element.value = document.createElement('div')
    await nextTick()
    scope.stop()
    expect(observers[2].disconnect).toHaveBeenCalledOnce()
  })
})

describe('breakpoint injection', () => {
  it('returns the closest ancestor breakpoint and stays local to the provider tree', () => {
    const values = []
    const outer = { name: 'lg' }
    const inner = { name: 'xs' }
    const Probe = {
      setup () {
        values.push(getBreakpoint())
        return () => null
      }
    }
    const Nested = {
      setup () {
        provideBreakpoint(inner)
        return () => h(Probe)
      }
    }
    const Provider = {
      setup () {
        provideBreakpoint(outer)
        return () => [h(Probe), h(Nested), h(Probe)]
      }
    }
    const app = createApp({ render: () => [h(Probe), h(Provider)] })
    app.mount(document.createElement('div'))
    try {
      expect(values).toEqual([undefined, outer, inner, outer])
    } finally {
      app.unmount()
    }
  })
})
