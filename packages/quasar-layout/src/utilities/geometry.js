import { assert, is } from '@kalisio/common-core/predicates'
import { math } from '@kalisio/common-core/utilities'

const DIRECTIONS = [
  'top',
  'top-right',
  'right',
  'bottom-right',
  'bottom',
  'bottom-left',
  'left',
  'top-left'
]

function constrain (rect, bounds) {
  assert.that(rect, is.plainObject, 'Geometry must be a plain object')
  assert.that(bounds, is.plainObject, 'Bounds must be a plain object')
  const width = math.clamp(rect.width, 0, bounds.width)
  const height = math.clamp(rect.height, 0, bounds.height)
  return {
    x: math.clamp(rect.x, 0, bounds.width - width),
    y: math.clamp(rect.y, 0, bounds.height - height),
    width,
    height
  }
}

function constrainResizeAxis (position, size, limit, minSize, fromStart, fromEnd) {
  if (fromStart) {
    const end = math.clamp(position + size, 0, limit)
    const length = math.clamp(size, Math.min(minSize, end), end)
    return [end - length, length]
  }
  if (fromEnd) {
    const start = math.clamp(position, 0, limit)
    const available = limit - start
    const length = math.clamp(size, Math.min(minSize, available), available)
    return [start, length]
  }
  const length = math.clamp(size, 0, limit)
  return [math.clamp(position, 0, limit - length), length]
}

function constrainResize (rect, bounds, direction, options = {}) {
  assert.that(rect, is.plainObject, 'Geometry must be a plain object')
  assert.that(bounds, is.plainObject, 'Bounds must be a plain object')
  assert.that(options, is.plainObject, 'Resize options must be a plain object')
  assert.that(direction, value => DIRECTIONS.includes(value), 'Invalid resize direction')
  const { minWidth = 0, minHeight = 0 } = options
  assert.that(minWidth, value => Number.isFinite(value) && value >= 0, 'Invalid minimum width')
  assert.that(minHeight, value => Number.isFinite(value) && value >= 0, 'Invalid minimum height')
  const [x, width] = constrainResizeAxis(
    rect.x,
    rect.width,
    bounds.width,
    minWidth,
    direction.includes('left'),
    direction.includes('right')
  )
  const [y, height] = constrainResizeAxis(
    rect.y,
    rect.height,
    bounds.height,
    minHeight,
    direction.includes('top'),
    direction.includes('bottom')
  )
  return { x, y, width, height }
}

export const geometry = {
  constrain,
  constrainResize
}
