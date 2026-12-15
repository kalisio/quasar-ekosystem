import { shallowRef, computed, inject, watch } from 'vue'
import { is } from '@kalisio/common-core/predicates'
import { geometry } from '../utilities/geometry.js'
import { getPresentationProfile, setRequestedGeometry } from '../runtime/layout.js'
import { WORKSPACE_KEY } from './use-workspace.js'
import { useDraggable } from './use-draggable.js'
import { useResizable } from './use-resizable.js'

export function useFloatingFrame (element, presentation, enabled, {
  resizeOptions = shallowRef(null),
  maximized = shallowRef(false),
  layoutElement,
  path
} = {}) {
  const { content, contentBounds } = inject(WORKSPACE_KEY)
  const profile = computed(() => layoutElement ? getPresentationProfile(layoutElement.value) : null)
  // Without a layout element the geometry stays local
  const localGeometry = shallowRef(null)
  const savedGeometry = computed(() => {
    if (!layoutElement) return localGeometry.value
    const requested = layoutElement.value.requestedGeometry
    // Sheets save a size without a position
    return requested && is.defined(requested.x) && (requested.profile ?? null) === profile.value ? requested : null
  })
  // Geometry of the gesture in progress, written to the layout once the gesture ends so that a move or a resize
  // changes the layout state, and saves it, only once
  const draftGeometry = shallowRef(null)
  const requestedGeometry = computed(() => draftGeometry.value ?? savedGeometry.value)
  const measuredSize = shallowRef({ width: 0, height: 0 })

  function store (geometry, options) {
    if (layoutElement) setRequestedGeometry(path.value, geometry && { ...geometry, profile: profile.value }, options)
    else localGeometry.value = geometry
  }

  function request (geometry, { live = false } = {}) {
    if (live) draftGeometry.value = geometry
    else store(geometry)
  }

  function commit () {
    const geometry = draftGeometry.value
    if (is.nil(geometry)) return
    draftGeometry.value = null
    store(geometry)
  }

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

  function updatePosition (position, options) {
    const requested = {
      ...requestedGeometry.value,
      ...position
    }
    const { x, y } = constrain(requested)
    request({ ...requested, x, y }, options)
  }

  function moveBy (dx, dy) {
    const { x, y } = getGeometry()
    updatePosition({ x: x + dx, y: y + dy })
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
    request(requested, { live: true })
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
    if (is.defined(requestedGeometry.value.width)) {
      style.width = `${width}px`
    }
    if (is.defined(requestedGeometry.value.height)) {
      style.height = `${height}px`
    }
    return style
  })

  const {
    dragging,
    handlers: dragHandlers,
    stop: stopDragging
  } = useDraggable(getGeometry, position => updatePosition(position, { live: true }), commit)

  const {
    resizing,
    handlers: dimensionHandlers,
    stop: stopResizing
  } = useResizable(getGeometry, updateDimensions, commit)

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
        () => is.defined(resizeOptions.value),
        stopDragging
      )
    ])
  )

  function stop () {
    stopDragging()
    stopResizing()
  }

  watch([element, maximized], ([target, isMaximized], previous, onCleanup) => {
    stop()
    if (!target || isMaximized) return
    function update () {
      if (!target.getClientRects().length) return
      updateSize(target.getBoundingClientRect())
    }
    update()
    if (!is.function(globalThis.ResizeObserver)) return
    const observer = new globalThis.ResizeObserver(update)
    observer.observe(target, { box: 'border-box' })
    onCleanup(() => observer.disconnect())
  }, {
    immediate: true,
    flush: 'post'
  })

  watch([presentation, () => layoutElement?.value, profile], ([, owner], [, previousOwner, previousProfile]) => {
    stop()
    // Reset geometry from the departing profile. A replacement element may carry a saved request.
    // A profile change alone is not a change to save.
    if (!layoutElement || (owner === previousOwner && owner.requestedGeometry &&
      (owner.requestedGeometry.profile ?? null) === previousProfile)) {
      store(null, { save: false })
    }
  })

  watch(enabled, value => {
    if (!value) stopDragging()
  }, { flush: 'sync' })

  watch(resizeOptions, value => {
    if (is.nil(value)) stopResizing()
  }, { flush: 'sync' })

  return {
    dragging,
    resizing,
    handlers,
    resizeHandlers,
    moveBy,
    effectiveGeometry,
    geometryStyle
  }
}
