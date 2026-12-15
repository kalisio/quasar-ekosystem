import { ref, readonly, onBeforeUnmount } from 'vue'
import { is } from '@kalisio/common-core/predicates'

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

// onEnd receives the pointer event that ends an actual resize, so callers can tell a release from a cancellation
export function useResizable (getGeometry, onResize, onEnd) {
  const resizing = ref(false)
  let interaction = null

  function onPointerDown (event, direction) {
    if (!event.isPrimary || event.button !== 0 || interaction) return
    const { x, y, width, height } = getGeometry()
    const target = event.currentTarget
    target.setPointerCapture(event.pointerId)
    interaction = {
      target,
      pointerId: event.pointerId,
      direction,
      startX: event.clientX,
      startY: event.clientY,
      x,
      y,
      width,
      height
    }
  }

  function onPointerMove (event) {
    if (!interaction || interaction.pointerId !== event.pointerId) return
    const dx = event.clientX - interaction.startX
    const dy = event.clientY - interaction.startY
    if (!resizing.value && Math.hypot(dx, dy) < 4) return
    resizing.value = true
    const { direction, x, y, width, height } = interaction
    const rect = { x, y, width, height }
    if (direction.includes('left')) {
      const offset = Math.min(dx, width)
      rect.x += offset
      rect.width -= offset
    } else if (direction.includes('right')) {
      rect.width = Math.max(0, width + dx)
    }
    if (direction.includes('top')) {
      const offset = Math.min(dy, height)
      rect.y += offset
      rect.height -= offset
    } else if (direction.includes('bottom')) {
      rect.height = Math.max(0, height + dy)
    }
    onResize(rect, direction)
  }

  function stop () {
    if (!interaction) return
    const { target, pointerId } = interaction
    interaction = null
    resizing.value = false
    if (target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId)
    }
  }

  function onPointerEnd (event) {
    if (!interaction || interaction.pointerId !== event.pointerId) return
    const resized = resizing.value
    stop()
    if (resized && is.function(onEnd)) onEnd(event)
  }

  const handlers = Object.fromEntries(
    DIRECTIONS.map(direction => [
      direction,
      {
        pointerdown: event => onPointerDown(event, direction),
        pointermove: onPointerMove,
        pointerup: onPointerEnd,
        pointercancel: onPointerEnd,
        lostpointercapture: onPointerEnd
      }
    ])
  )

  onBeforeUnmount(stop)

  return {
    resizing: readonly(resizing),
    stop,
    handlers
  }
}
