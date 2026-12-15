import { filterStyle, getPresentationBindings, isPresentationClass, isPresentationStyle } from '../../src/utilities/presentation.js'

describe('presentation bindings', () => {
  it('preserves component props and classes while filtering inline geometry', () => {
    const presentation = { width: 240, class: ['card'], style: { width: '10px', color: 'red' } }
    expect(getPresentationBindings(presentation)).toEqual({
      width: 240, class: ['card'], style: { color: 'red' }
    })
    expect(presentation.style.width).toBe('10px')
  })

  it('reserves only the drawer prefix among custom properties', () => {
    expect(filterStyle([
      '--q-drawer-width: 1px; --qe-window-dock-width: 2px',
      { WebkitTransform: 'none', marginInlineStart: '4px', '--Q-drawer-width': '5px' }
    ])).toEqual({ '--qe-window-dock-width': '2px', '--Q-drawer-width': '5px' })
  })

  it('distinguishes nested class conditions from CSS fallback lists', () => {
    const shared = [true, { active: 1 }]
    const binding = [{ first: shared, second: shared }]
    expect(isPresentationClass(binding)).toBe(true)
    expect(isPresentationStyle(binding)).toBe(false)
    shared.push(binding)
    expect(isPresentationClass(binding)).toBe(false)
  })

  it('accepts finite numbers only inside conditions and CSS values', () => {
    for (const validate of [isPresentationClass, isPresentationStyle]) {
      expect(validate([1])).toBe(false)
      expect(validate({ value: [0, 'auto'] })).toBe(true)
      expect(validate({ value: [NaN] })).toBe(false)
      expect(validate({ value: Infinity })).toBe(false)
    }
  })
})
