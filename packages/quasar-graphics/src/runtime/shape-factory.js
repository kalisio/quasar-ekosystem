import { ShapeFactory } from '@kalisio/common-graphics'

export const shapeFactoryKey = Symbol('shapeFactory')

let defaultShapeFactory

export function getDefaultShapeFactory () {
  defaultShapeFactory ??= new ShapeFactory()
  return defaultShapeFactory
}
