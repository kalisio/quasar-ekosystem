import { ref, readonly, onBeforeUnmount } from 'vue'
import { is } from '@kalisio/common-core/predicates'

// onEnd runs once an actual drag ends, whether released, cancelled or interrupted
export function useDraggable (getPosition, onMove, onEnd) {
  const dragging = ref(false)
  let interaction = null

  function onPointerDown (event) {
    if (!event.isPrimary || event.button !== 0 || interaction) return
    const position = getPosition()
    const target = event.currentTarget
    target.setPointerCapture(event.pointerId)
    interaction = {
      target,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: position.x,
      y: position.y
    }
    globalThis.addEventListener('blur', stop)
  }

  function onPointerMove (event) {
    if (!interaction || event.pointerId !== interaction.pointerId) return
    const dx = event.clientX - interaction.startX
    const dy = event.clientY - interaction.startY
    if (!dragging.value && Math.hypot(dx, dy) < 4) return
    dragging.value = true
    onMove({
      x: interaction.x + dx,
      y: interaction.y + dy
    })
  }

  function stop () {
    if (!interaction) return
    const moved = dragging.value
    const { target, pointerId } = interaction
    interaction = null
    dragging.value = false
    globalThis.removeEventListener('blur', stop)
    if (target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId)
    }
    if (moved && is.function(onEnd)) onEnd()
  }

  function onPointerEnd (event) {
    if (interaction?.pointerId === event.pointerId) stop()
  }

  onBeforeUnmount(stop)

  return {
    dragging: readonly(dragging),
    stop,
    handlers: {
      pointerdown: onPointerDown,
      pointermove: onPointerMove,
      pointerup: onPointerEnd,
      pointercancel: onPointerEnd,
      lostpointercapture: onPointerEnd
    }
  }
}
