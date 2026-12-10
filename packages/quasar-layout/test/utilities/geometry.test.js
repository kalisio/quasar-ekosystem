import { geometry } from '../../src/utilities/geometry.js'

describe('geometry.constrain', () => {
  describe('constrain', () => {
    it('preserves a rectangle within bounds', () => {
      expect(geometry.constrain(
        { x: 20, y: 30, width: 100, height: 150 },
        { width: 500, height: 400 }
      )).toEqual({ x: 20, y: 30, width: 100, height: 150 })
    })
    it('constrains negative coordinates', () => {
      expect(geometry.constrain(
        { x: -20, y: -30, width: 100, height: 150 },
        { width: 500, height: 400 }
      )).toEqual({ x: 0, y: 0, width: 100, height: 150 })
    })
    it('constrains coordinates exceeding bounds', () => {
      expect(geometry.constrain(
        { x: 450, y: 350, width: 100, height: 150 },
        { width: 500, height: 400 }
      )).toEqual({ x: 400, y: 250, width: 100, height: 150 })
    })
    it('constrains dimensions exceeding bounds', () => {
      expect(geometry.constrain(
        { x: 20, y: 30, width: 600, height: 500 },
        { width: 500, height: 400 }
      )).toEqual({ x: 0, y: 0, width: 500, height: 400 })
    })
    it('constrains negative dimensions', () => {
      expect(geometry.constrain(
        { x: 20, y: 30, width: -100, height: -150 },
        { width: 500, height: 400 }
      )).toEqual({ x: 20, y: 30, width: 0, height: 0 })
    })
    it('handles empty bounds', () => {
      expect(geometry.constrain(
        { x: 20, y: 30, width: 100, height: 150 },
        { width: 0, height: 0 }
      )).toEqual({ x: 0, y: 0, width: 0, height: 0 })
    })
    it('handles fractional coordinates and dimensions', () => {
      expect(geometry.constrain(
        { x: 450.5, y: 350.5, width: 100.5, height: 150.5 },
        { width: 500, height: 400 }
      )).toEqual({ x: 399.5, y: 249.5, width: 100.5, height: 150.5 })
    })
    it('does not mutate its arguments', () => {
      const rect = Object.freeze({ x: 450, y: 350, width: 100, height: 150 })
      const bounds = Object.freeze({ width: 500, height: 400 })
      const result = geometry.constrain(rect, bounds)
      expect(result).not.toBe(rect)
      expect(result).toEqual({ x: 400, y: 250, width: 100, height: 150 })
    })
    it('rejects invalid rectangles', () => {
      expect(() => geometry.constrain(null, { width: 500, height: 400 })).toThrow()
    })
    it('rejects invalid bounds', () => {
      expect(() => geometry.constrain({ x: 0, y: 0, width: 100, height: 100 }, null)).toThrow()
    })
    it('rejects invalid coordinates', () => {
      expect(() => geometry.constrain(
        { x: NaN, y: 0, width: 100, height: 100 },
        { width: 500, height: 400 }
      )).toThrow()
    })
    it('rejects negative bounds', () => {
      expect(() => geometry.constrain(
        { x: 0, y: 0, width: 100, height: 100 },
        { width: -500, height: 400 }
      )).toThrow()
    })
  })
})

describe('geometry.constrainResize', () => {
  const bounds = {
    width: 800,
    height: 600
  }

  const options = {
    minWidth: 100,
    minHeight: 80
  }

  describe('workspace constraints', () => {
    it.each([
      ['top', 100, -50, 200, 300, 100, 0, 200, 250],
      ['top-right', 100, -50, 1000, 300, 100, 0, 700, 250],
      ['right', 100, 100, 1000, 150, 100, 100, 700, 150],
      ['bottom-right', 100, 100, 1000, 1000, 100, 100, 700, 500],
      ['bottom', 100, 100, 200, 1000, 100, 100, 200, 500],
      ['bottom-left', -50, 100, 350, 1000, 0, 100, 300, 500],
      ['left', -50, 100, 350, 150, 0, 100, 300, 150],
      ['top-left', -50, -50, 350, 300, 0, 0, 300, 250]
    ])('constrains resizing towards %s', (direction, x, y, width, height, expectedX, expectedY, expectedWidth, expectedHeight) => {
      expect(geometry.constrainResize({
        x, y, width, height
      }, bounds, direction)).toEqual({
        x: expectedX,
        y: expectedY,
        width: expectedWidth,
        height: expectedHeight
      })
    })
    it('preserves geometry within bounds', () => {
      const rect = { x: 100, y: 100, width: 200, height: 150 }
      expect(geometry.constrainResize(rect, bounds, 'bottom-right')).toEqual(rect)
    })
    it('handles empty bounds', () => {
      expect(geometry.constrainResize({
        x: 100, y: 100, width: 200, height: 150
      }, {
        width: 0, height: 0
      }, 'top-left', options)).toEqual({
        x: 0, y: 0, width: 0, height: 0
      })
    })
    it('constrains the fixed end when it exceeds the bounds', () => {
      expect(geometry.constrainResize({
        x: 100, y: 100, width: 200, height: 150
      }, {
        width: 250, height: 200
      }, 'top-left')).toEqual({
        x: 50, y: 50, width: 200, height: 150
      })
    })
    it('constrains the fixed start when it exceeds the bounds', () => {
      expect(geometry.constrainResize({
        x: 100, y: 100, width: 200, height: 150
      }, {
        width: 80, height: 60
      }, 'bottom-right')).toEqual({
        x: 80, y: 60, width: 0, height: 0
      })
    })
  })

  describe('minimum dimensions', () => {
    it('preserves the left edge when enforcing minimum width', () => {
      expect(geometry.constrainResize({
        x: 100, y: 100, width: 10, height: 150
      }, bounds, 'right', options)).toEqual({
        x: 100, y: 100, width: 100, height: 150
      })
    })
    it('preserves the right edge when enforcing minimum width', () => {
      expect(geometry.constrainResize({
        x: 290, y: 100, width: 10, height: 150
      }, bounds, 'left', options)).toEqual({
        x: 200, y: 100, width: 100, height: 150
      })
    })
    it('preserves the top edge when enforcing minimum height', () => {
      expect(geometry.constrainResize({
        x: 100, y: 100, width: 200, height: 10
      }, bounds, 'bottom', options)).toEqual({
        x: 100, y: 100, width: 200, height: 80
      })
    })
    it('preserves the bottom edge when enforcing minimum height', () => {
      expect(geometry.constrainResize({
        x: 100, y: 240, width: 200, height: 10
      }, bounds, 'top', options)).toEqual({
        x: 100, y: 170, width: 200, height: 80
      })
    })
    it('enforces both minimum dimensions when resizing a corner', () => {
      expect(geometry.constrainResize({
        x: 290, y: 240, width: 10, height: 10
      }, bounds, 'top-left', options)).toEqual({
        x: 200, y: 170, width: 100, height: 80
      })
    })
    it('allows zero dimensions without configured minimums', () => {
      expect(geometry.constrainResize({
        x: 300, y: 250, width: 0, height: 0
      }, bounds, 'top-left')).toEqual({
        x: 300, y: 250, width: 0, height: 0
      })
    })
  })

  describe('insufficient available space', () => {
    it('prioritizes available space when resizing from the right', () => {
      expect(geometry.constrainResize({
        x: 760, y: 100, width: 20, height: 150
      }, bounds, 'right', options)).toEqual({
        x: 760, y: 100, width: 40, height: 150
      })
    })
    it('prioritizes available space when resizing from the left', () => {
      expect(geometry.constrainResize({
        x: 20, y: 100, width: 20, height: 150
      }, bounds, 'left', options)).toEqual({
        x: 0, y: 100, width: 40, height: 150
      })
    })
    it('prioritizes available space when resizing from the bottom', () => {
      expect(geometry.constrainResize({
        x: 100, y: 570, width: 200, height: 10
      }, bounds, 'bottom', options)).toEqual({
        x: 100, y: 570, width: 200, height: 30
      })
    })
    it('prioritizes available space when resizing from the top', () => {
      expect(geometry.constrainResize({
        x: 100, y: 20, width: 200, height: 10
      }, bounds, 'top', options)).toEqual({
        x: 100, y: 0, width: 200, height: 30
      })
    })
    it('handles bounds smaller than both minimum dimensions', () => {
      expect(geometry.constrainResize({
        x: 0, y: 0, width: 10, height: 10
      }, {
        width: 50, height: 40
      }, 'bottom-right', options)).toEqual({
        x: 0, y: 0, width: 50, height: 40
      })
    })
  })

  describe('unchanged axis', () => {
    it('does not enforce minimum height during horizontal resizing', () => {
      expect(geometry.constrainResize({
        x: 100, y: 100, width: 200, height: 30
      }, bounds, 'right', options)).toEqual({
        x: 100, y: 100, width: 200, height: 30
      })
    })
    it('does not enforce minimum width during vertical resizing', () => {
      expect(geometry.constrainResize({
        x: 100, y: 100, width: 30, height: 150
      }, bounds, 'bottom', options)).toEqual({
        x: 100, y: 100, width: 30, height: 150
      })
    })
    it('constrains the unchanged vertical axis to the bounds', () => {
      expect(geometry.constrainResize({
        x: 100, y: 500, width: 200, height: 200
      }, bounds, 'right')).toEqual({
        x: 100, y: 400, width: 200, height: 200
      })
    })
    it('constrains the unchanged horizontal axis to the bounds', () => {
      expect(geometry.constrainResize({
        x: 700, y: 100, width: 200, height: 150
      }, bounds, 'bottom')).toEqual({
        x: 600, y: 100, width: 200, height: 150
      })
    })
  })

  describe('geometry properties', () => {
    it('preserves fractional dimensions and positions', () => {
      expect(geometry.constrainResize({
        x: -10.5, y: 20.25, width: 100.75, height: 80.5
      }, bounds, 'left')).toEqual({
        x: 0, y: 20.25, width: 90.25, height: 80.5
      })
    })
    it('does not mutate the supplied arguments', () => {
      const rect = Object.freeze({
        x: -50, y: -50, width: 350, height: 300
      })
      const limits = Object.freeze({ ...bounds })
      const minimums = Object.freeze({ ...options })
      const result = geometry.constrainResize(rect, limits, 'top-left', minimums)
      expect(result).not.toBe(rect)
      expect(rect).toEqual({
        x: -50, y: -50, width: 350, height: 300
      })
      expect(limits).toEqual(bounds)
      expect(minimums).toEqual(options)
    })
  })

  describe('validation', () => {
    const rect = {
      x: 100, y: 100, width: 200, height: 150
    }

    it('rejects invalid geometry', () => {
      expect(() => geometry.constrainResize(null, bounds, 'right')).toThrow()
    })
    it('rejects invalid bounds', () => {
      expect(() => geometry.constrainResize(rect, null, 'right')).toThrow()
    })
    it('rejects invalid options', () => {
      expect(() => geometry.constrainResize(rect, bounds, 'right', null)).toThrow()
    })
    it('rejects invalid directions', () => {
      expect(() => geometry.constrainResize(rect, bounds, 'center')).toThrow()
    })
    it('rejects negative minimum width', () => {
      expect(() => geometry.constrainResize(rect, bounds, 'right', {
        minWidth: -10
      })).toThrow()
    })
    it('rejects negative minimum height', () => {
      expect(() => geometry.constrainResize(rect, bounds, 'bottom', {
        minHeight: -10
      })).toThrow()
    })
    it('rejects non-finite minimum width', () => {
      expect(() => geometry.constrainResize(rect, bounds, 'right', {
        minWidth: Infinity
      })).toThrow()
    })
    it('rejects non-finite minimum height', () => {
      expect(() => geometry.constrainResize(rect, bounds, 'bottom', {
        minHeight: NaN
      })).toThrow()
    })
    it('rejects negative bounds dimensions', () => {
      expect(() => geometry.constrainResize(rect, {
        width: -100, height: 600
      }, 'right')).toThrow()
    })
  })
})
