import { isReadonly, watch } from 'vue'
import { getTheme } from '../../src/runtime/index.js'

describe('Theme', () => {
  const theme = getTheme()
  let style

  beforeEach(() => {
    style = globalThis.document.body.style
  })

  afterEach(() => {
    theme.reset()
    style.removeProperty('--app-radius')
    style.removeProperty('--q-primary')
    vi.unstubAllGlobals()
  })

  it('exposes a stable instance with reactive, read-only state', () => {
    const changes = []
    const stop = watch(() => theme.state, state => changes.push(state), { flush: 'sync' })
    try {
      expect(getTheme()).toBe(theme)
      expect(isReadonly(theme)).toBe(true)
      expect(theme.state).toBeNull()
      const configuration = { '--qe-window-radius': '5px', '--app-opacity': 0.5 }
      theme.apply(configuration)
      configuration['--qe-window-radius'] = '8px'
      expect(isReadonly(theme.state)).toBe(true)
      expect(theme.state['--qe-window-radius']).toBe('5px')
      expect(style.getPropertyValue('--app-opacity')).toBe('0.5')
      theme.reset()
      expect(changes).toEqual([{ '--qe-window-radius': '5px', '--app-opacity': 0.5 }, null])
      expect(style.getPropertyValue('--app-opacity')).toBe('')
    } finally {
      stop()
    }
  })

  it('replaces its properties and restores pre-existing values with their priority', () => {
    style.setProperty('--app-radius', '2px', 'important')
    style.setProperty('--q-primary', '#123456', 'important')
    theme.apply({ '--app-radius': '5px', '--qe-window-radius': '7px', '--q-primary': '#abcdef' })
    expect(style.getPropertyValue('--q-primary')).toBe('#abcdef')
    expect(globalThis.document.documentElement.style.getPropertyValue('--q-primary')).toBe('')
    expect(style.getPropertyValue('--app-radius')).toBe('5px')
    theme.apply({ '--app-radius': '9px', '--kdk-example': 'var(--q-primary)' })
    expect(style.getPropertyValue('--qe-window-radius')).toBe('')
    expect(style.getPropertyValue('--q-primary')).toBe('#123456')
    expect(style.getPropertyPriority('--q-primary')).toBe('important')
    expect(style.getPropertyValue('--app-radius')).toBe('9px')
    theme.apply({ '--kdk-example': 'var(--q-primary)' })
    expect(style.getPropertyValue('--app-radius')).toBe('2px')
    expect(style.getPropertyPriority('--app-radius')).toBe('important')
    theme.apply({})
    expect(theme.state).toBeNull()
    theme.reset()
    expect(style.getPropertyValue('--kdk-example')).toBe('')
    expect(style.getPropertyValue('--q-primary')).toBe('#123456')
  })

  it.each([
    null,
    { color: 'red' },
    { '--qe-window-radius': Infinity },
    { '--qe-window-radius': ' ' }
  ])('rejects invalid configurations before updating state or CSS (%#)', configuration => {
    theme.apply({ '--qe-window-radius': '5px' })
    expect(() => theme.apply(configuration)).toThrow()
    expect(theme.state).toEqual({ '--qe-window-radius': '5px' })
    expect(style.getPropertyValue('--qe-window-radius')).toBe('5px')
  })

  it('allows accessing the runtime without a document', () => {
    vi.stubGlobal('document', undefined)
    expect(getTheme().state).toBeNull()
    expect(() => theme.apply({ '--qe-window-radius': '5px' })).toThrow('requires a document')
    theme.apply({})
    expect(theme.state).toBeNull()
  })
})
