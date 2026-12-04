import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getCssVar } from 'quasar'
import { palette } from '../../src/utilities/index.js'

vi.mock('quasar', () => ({
  getCssVar: vi.fn()
}))

const invalidValues = [
  undefined,
  null,
  '',
  '   ',
  123,
  true,
  false,
  {},
  [],
  'unknown-color',
  'constructor',
  'toString',
  '__proto__'
].map(value => [value])

describe('palette', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  describe('isQuasarColor', () => {
    it.each([
      'primary',
      'secondary',
      'accent',
      'dark',
      'positive',
      'negative',
      'info',
      'warning'
    ])('should recognize brand color %s', value => {
      expect(palette.isQuasarColor(value)).toBe(true)
    })
    it.each([
      'red',
      'red-1',
      'red-14',
      'blue-5',
      'deep-purple-10',
      'light-blue-3',
      'light-green-8',
      'blue-grey-14',
      'black',
      'white',
      'transparent',
      'separator',
      'dark-separator'
    ])('should recognize static Quasar color %s', value => {
      expect(palette.isQuasarColor(value)).toBe(true)
    })
    it.each([
      'coral',
      'rebeccapurple',
      '#ff0000',
      'rgb(255, 0, 0)',
      'hsl(0, 100%, 50%)',
      'dark-page',
      'red-0',
      'red-15',
      'Red'
    ])('should not recognize %s as a native Quasar color', value => {
      expect(palette.isQuasarColor(value)).toBe(false)
    })
    it.each(invalidValues)('should reject invalid value %j', value => {
      expect(palette.isQuasarColor(value)).toBe(false)
    })
    it('should trim color names', () => {
      expect(palette.isQuasarColor(' red-5 ')).toBe(true)
      expect(palette.isQuasarColor(' primary ')).toBe(true)
      expect(palette.isQuasarColor(' dark-page ')).toBe(false)
    })
  })

  describe('resolve', () => {
    it.each([
      ['red', '#f44336'],
      ['pink', '#e91e63'],
      ['purple', '#9c27b0'],
      ['deep-purple', '#673ab7'],
      ['indigo', '#3f51b5'],
      ['blue', '#2196f3'],
      ['light-blue', '#03a9f4'],
      ['cyan', '#00bcd4'],
      ['teal', '#009688'],
      ['green', '#4caf50'],
      ['light-green', '#8bc34a'],
      ['lime', '#cddc39'],
      ['yellow', '#ffeb3b'],
      ['amber', '#ffc107'],
      ['orange', '#ff9800'],
      ['deep-orange', '#ff5722'],
      ['brown', '#795548'],
      ['grey', '#9e9e9e'],
      ['blue-grey', '#607d8b']
    ])('should resolve Quasar base color %s', (value, expected) => {
      expect(palette.resolve(value)).toBe(expected)
    })
    it.each([
      ['red-1', '#ffebee'],
      ['red-6', '#f44336'],
      ['red-14', '#d50000'],
      ['blue-5', '#42a5f5'],
      ['deep-purple-10', '#311b92'],
      ['grey-9', '#424242'],
      ['black', '#000000'],
      ['white', '#ffffff']
    ])('should resolve Quasar color %s', (value, expected) => {
      expect(palette.resolve(value)).toBe(expected)
    })
    it.each([
      ['coral', '#ff7f50'],
      ['rebeccapurple', '#663399'],
      ['navy', '#000080'],
      ['#ABC', '#aabbcc'],
      ['#FF5733', '#ff5733'],
      ['rgb(255, 0, 0)', '#ff0000'],
      ['hsl(120, 100%, 50%)', '#00ff00']
    ])('should resolve CSS color %s', (value, expected) => {
      expect(palette.resolve(value)).toBe(expected)
    })
    it('should prioritize Quasar colors over CSS named colors', () => {
      expect(palette.resolve('red')).toBe('#f44336')
      expect(palette.resolve('#ff0000')).toBe('#ff0000')
      expect(palette.resolve('blue')).toBe('#2196f3')
      expect(palette.resolve('#0000ff')).toBe('#0000ff')
      expect(palette.resolve('green')).toBe('#4caf50')
      expect(palette.resolve('#008000')).toBe('#008000')
    })
    it.each([
      ['transparent', '#00000000'],
      ['separator', '#0000001f'],
      ['dark-separator', '#ffffff47'],
      ['#ff000080', '#ff000080'],
      ['rgba(255, 0, 0, 0.5)', '#ff000080']
    ])('should preserve alpha for %s', (value, expected) => {
      expect(palette.resolve(value)).toBe(expected)
    })
    it.each([
      'primary',
      'secondary',
      'accent',
      'dark',
      'positive',
      'negative',
      'info',
      'warning',
      'dark-page'
    ])('should resolve theme color %s', value => {
      vi.mocked(getCssVar).mockReturnValue('#ABCDEF')
      expect(palette.resolve(value)).toBe('#abcdef')
      expect(getCssVar).toHaveBeenCalledExactlyOnceWith(value)
    })
    it('should normalize theme colors', () => {
      vi.mocked(getCssVar).mockReturnValue('rgb(255, 0, 0)')
      expect(palette.resolve('primary')).toBe('#ff0000')
    })
    it('should not cache theme colors', () => {
      vi.mocked(getCssVar).mockReturnValue('#123456')
      expect(palette.resolve('primary')).toBe('#123456')
      vi.mocked(getCssVar).mockReturnValue('#abcdef')
      expect(palette.resolve('primary')).toBe('#abcdef')
      expect(getCssVar).toHaveBeenCalledTimes(2)
    })
    it.each([
      null,
      undefined,
      '',
      'invalid-color'
    ])('should reject invalid theme value %j', value => {
      vi.mocked(getCssVar).mockReturnValue(value)
      expect(palette.resolve('primary')).toBeUndefined()
    })
    it.each(invalidValues)('should reject invalid value %j', value => {
      expect(palette.resolve(value)).toBeUndefined()
      expect(getCssVar).not.toHaveBeenCalled()
    })
    it('should trim color values', () => {
      vi.mocked(getCssVar).mockReturnValue('#123456')
      expect(palette.resolve(' red-5 ')).toBe('#ef5350')
      expect(palette.resolve(' #ABC ')).toBe('#aabbcc')
      expect(palette.resolve(' coral ')).toBe('#ff7f50')
      expect(palette.resolve(' primary ')).toBe('#123456')
      expect(getCssVar).toHaveBeenCalledExactlyOnceWith('primary')
    })
  })

  describe('bind', () => {
    it.each([
      'primary',
      'secondary',
      'dark',
      'red-5',
      'white',
      'black',
      'transparent',
      'separator',
      'dark-separator'
    ])('should preserve native Quasar color %s', value => {
      expect(palette.bind(value)).toEqual({
        color: value
      })
      expect(getCssVar).not.toHaveBeenCalled()
    })
    it.each([
      ['#FF5733', '#ff5733'],
      ['#ABC', '#aabbcc'],
      ['coral', '#ff7f50'],
      ['rgb(255, 0, 0)', '#ff0000'],
      ['rgba(255, 0, 0, 0.5)', '#ff000080']
    ])('should bind custom color %s', (value, expected) => {
      expect(palette.bind(value)).toEqual({
        color: 'qe-color',
        style: {
          '--qe-color': expected
        }
      })
    })
    it('should preserve dynamic CSS variable colors', () => {
      expect(palette.bind('dark-page')).toEqual({
        color: 'qe-color',
        style: {
          '--qe-color': 'var(--q-dark-page)'
        }
      })
      expect(getCssVar).not.toHaveBeenCalled()
    })
    it('should bind native background and text colors', () => {
      expect(palette.bind('primary', { textColor: 'white' })).toEqual({
        color: 'primary',
        textColor: 'white'
      })
      expect(getCssVar).not.toHaveBeenCalled()
    })
    it('should bind a custom color with a native text color', () => {
      expect(palette.bind('#FF5733', { textColor: 'white' })).toEqual({
        color: 'qe-color',
        textColor: 'white',
        style: {
          '--qe-color': '#ff5733'
        }
      })
    })
    it('should bind a native color with a custom text color', () => {
      expect(palette.bind('primary', { textColor: '#ABC' })).toEqual({
        color: 'primary',
        textColor: 'qe-text-color',
        style: {
          '--qe-text-color': '#aabbcc'
        }
      })
    })
    it('should bind custom background and text colors', () => {
      expect(palette.bind('#FF5733', { textColor: '#FFFFFF' })).toEqual({
        color: 'qe-color',
        textColor: 'qe-text-color',
        style: {
          '--qe-color': '#ff5733',
          '--qe-text-color': '#ffffff'
        }
      })
    })
    it('should bind a dynamic CSS variable as text color', () => {
      expect(palette.bind('white', { textColor: 'dark-page' })).toEqual({
        color: 'white',
        textColor: 'qe-text-color',
        style: {
          '--qe-text-color': 'var(--q-dark-page)'
        }
      })
      expect(getCssVar).not.toHaveBeenCalled()
    })
    it('should bind a text color without a background color', () => {
      expect(palette.bind(undefined, { textColor: '#ABC' })).toEqual({
        textColor: 'qe-text-color',
        style: {
          '--qe-text-color': '#aabbcc'
        }
      })
    })
    it.each(invalidValues)('should ignore invalid color %j', value => {
      expect(palette.bind(value)).toEqual({})
      expect(getCssVar).not.toHaveBeenCalled()
    })
    it.each(invalidValues)('should ignore invalid text color %j', value => {
      expect(palette.bind('primary', { textColor: value })).toEqual({
        color: 'primary'
      })
    })
    it('should preserve a valid text color when the color is invalid', () => {
      expect(palette.bind('unknown-color', { textColor: 'white' })).toEqual({
        textColor: 'white'
      })
    })
    it('should trim native color values', () => {
      expect(palette.bind(' primary ', { textColor: ' white ' })).toEqual({
        color: 'primary',
        textColor: 'white'
      })
    })
    it('should trim custom color values', () => {
      expect(palette.bind(' #ABC ', { textColor: ' coral ' })).toEqual({
        color: 'qe-color',
        textColor: 'qe-text-color',
        style: {
          '--qe-color': '#aabbcc',
          '--qe-text-color': '#ff7f50'
        }
      })
    })
    it('should trim dynamic CSS variable colors', () => {
      expect(palette.bind(' dark-page ')).toEqual({
        color: 'qe-color',
        style: {
          '--qe-color': 'var(--q-dark-page)'
        }
      })
    })
    it('should create independent bindings', () => {
      const first = palette.bind('#ff0000')
      const second = palette.bind('#0000ff')
      expect(first.style).not.toBe(second.style)
      expect(first.style['--qe-color']).toBe('#ff0000')
      expect(second.style['--qe-color']).toBe('#0000ff')
    })
  })
})
