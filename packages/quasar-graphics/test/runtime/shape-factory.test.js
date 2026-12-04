import { ShapeFactory } from '@kalisio/common-graphics'
import { shapeFactoryKey, getDefaultShapeFactory } from '../../src/runtime/shape-factory.js'

describe('shape factory', () => {
  it('should expose a symbol as injection key', () => {
    expect(typeof shapeFactoryKey).toBe('symbol')
  })
  it('should return a ShapeFactory instance', () => {
    expect(getDefaultShapeFactory()).toBeInstanceOf(ShapeFactory)
  })
  it('should return the same default instance', () => {
    expect(getDefaultShapeFactory()).toBe(getDefaultShapeFactory())
  })
})
