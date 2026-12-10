import { shallowRef, computed, inject, watch } from 'vue'
import { geometry } from '../utilities/geometry.js'
import { WORKSPACE_KEY } from './use-workspace.js'
import { useDraggable } from './use-draggable.js'
import { useResizable } from './use-resizable.js'

export function useOverlayGeometry (element, presentation, enabled, resizeOptions = shallowRef(null)) {
  const { content, contentBounds } = inject(WORKSPACE_KEY)
  const requestedGeometry = shallowRef(null)
  const measuredSize = shallowRef({ width: 0, height: 0 })

  function updateSize (rect) {
    const { width, height } = rect
    if (measuredSize.value.width !== width || measuredSize.value.height !== height) {
      measuredSize.value = { width, height }
    }
  }

  function getGeometry () {
    const rect = element.value.getBoundingClientRect()
    const bounds = content.value.getBoundingClientRect()
    updateSize(rect)
    return {
      x: rect.left - bounds.left,
      y: rect.top - bounds.top,
      width: rect.width,
      height: rect.height
    }
  }

  function constrain (rect) {
    return geometry.constrain({
      ...measuredSize.value,
      ...rect
    }, contentBounds.value)
  }

  function updatePosition (position) {
    const requested = {
      ...requestedGeometry.value,
      ...position
    }
    const { x, y } = constrain(requested)
    requestedGeometry.value = { ...requested, x, y }
  }

  function updateDimensions (rect, direction) {
    const { x, y, width, height } = geometry.constrainResize(
      rect,
      contentBounds.value,
      direction,
      resizeOptions.value
    )
    const requested = {
      ...requestedGeometry.value,
      x,
      y
    }
    if (direction.includes('left') || direction.includes('right')) {
      requested.width = width
    }
    if (direction.includes('top') || direction.includes('bottom')) {
      requested.height = height
    }
    requestedGeometry.value = requested
  }

  const effectiveGeometry = computed(() => {
    return requestedGeometry.value
      ? constrain(requestedGeometry.value)
      : null
  })

  const geometryStyle = computed(() => {
    if (!effectiveGeometry.value) return {}
    const { x, y, width, height } = effectiveGeometry.value
    const style = {
      left: `${x}px`,
      top: `${y}px`,
      right: 'auto',
      bottom: 'auto',
      margin: 0
    }
    if (requestedGeometry.value.width !== undefined) {
      style.width = `${width}px`
    }
    if (requestedGeometry.value.height !== undefined) {
      style.height = `${height}px`
    }
    return style
  })

  const {
    dragging,
    handlers: dragHandlers,
    stop: stopDragging
  } = useDraggable(getGeometry, updatePosition)

  const {
    resizing,
    handlers: dimensionHandlers,
    stop: stopResizing
  } = useResizable(getGeometry, updateDimensions)

  function guardHandlers (handlers, isEnabled, stopOther) {
    return {
      ...handlers,
      pointerdown: event => {
        if (!isEnabled() || !event.isPrimary || event.button !== 0) return
        stopOther()
        handlers.pointerdown(event)
      }
    }
  }

  const handlers = guardHandlers(
    dragHandlers,
    () => enabled.value,
    stopResizing
  )

  const resizeHandlers = Object.fromEntries(
    Object.entries(dimensionHandlers).map(([direction, handlers]) => [
      direction,
      guardHandlers(
        handlers,
        () => resizeOptions.value !== null,
        stopDragging
      )
    ])
  )

  function stop () {
    stopDragging()
    stopResizing()
  }

  watch(element, (target, previous, onCleanup) => {
    stop()
    if (!target) return
    function update () {
      if (!target.getClientRects().length) return
      updateSize(target.getBoundingClientRect())
    }
    update()
    if (typeof globalThis.ResizeObserver === 'undefined') return
    const observer = new globalThis.ResizeObserver(update)
    observer.observe(target, { box: 'border-box' })
    onCleanup(() => observer.disconnect())
  }, {
    immediate: true,
    flush: 'post'
  })

  watch(presentation, () => {
    stop()
    requestedGeometry.value = null
  })

  watch(enabled, value => {
    if (!value) stopDragging()
  })

  watch(resizeOptions, value => {
    if (value === null) stopResizing()
  })

  return {
    dragging,
    resizing,
    handlers,
    resizeHandlers,
    effectiveGeometry,
    geometryStyle
  }
}
