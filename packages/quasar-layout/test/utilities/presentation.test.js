import { filterStyle, getPresentationBindings } from '../../src/utilities/presentation.js'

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
})
