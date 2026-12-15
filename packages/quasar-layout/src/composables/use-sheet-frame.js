import { computed, inject, shallowRef, watch } from 'vue'
import { has, is } from '@kalisio/common-core/predicates'
import { math } from '@kalisio/common-core/utilities'
import { getPresentationProfile, setRequestedGeometry } from '../runtime/layout.js'
import { WORKSPACE_KEY } from './use-workspace.js'
import { useResizable } from './use-resizable.js'

const KEY_STEP = 10
// Keys that grow (1) or shrink (-1) a sheet resized from each edge
const KEY_DIRECTIONS = {
  top: { ArrowUp: 1, ArrowDown: -1 },
  left: { ArrowLeft: 1, ArrowRight: -1 },
  right: { ArrowRight: 1, ArrowLeft: -1 }
}

// Resizes a sheet from its free edge, the top edge of a bottom sheet or the inner edge of a side sheet.
// A sheet saves only its size, which tells its request from the position saved by a floating window.
export function useSheetFrame (element, { edge, enabled, minimum, dismissible, dismiss, layoutElement, path }) {
  const { contentBounds } = inject(WORKSPACE_KEY)
  const profile = computed(() => getPresentationProfile(layoutElement.value))
  const dimension = computed(() => edge.value === 'top' ? 'height' : 'width')
  const savedSize = computed(() => {
    const requested = layoutElement.value.requestedGeometry
    if (!requested || is.defined(requested.x) || (requested.profile ?? null) !== profile.value) return null
    return requested[dimension.value] ?? null
  })
  // Size during a resize, written to the layout once the resize ends
  const draftSize = shallowRef(null)
  const requestedSize = computed(() => draftSize.value ?? savedSize.value)

  function clamp (size, lower = minimum.value) {
    const upper = contentBounds.value[dimension.value]
    // The content area may not be measured yet, or be smaller than the minimum size
    if (!upper) return Math.max(size, lower)
    return math.clamp(size, Math.min(lower, upper), upper)
  }

  function request (size) {
    setRequestedGeometry(path.value, { [dimension.value]: size, profile: profile.value })
  }

  function getGeometry () {
    const { width, height } = element.value.getBoundingClientRect()
    return { x: 0, y: 0, width, height }
  }

  function resize (rect) {
    // A dismissible sheet follows the pointer below its minimum size
    draftSize.value = clamp(rect[dimension.value], dismissible.value ? 0 : minimum.value)
  }

  function end (event) {
    const size = draftSize.value
    draftSize.value = null
    if (size >= clamp(minimum.value)) {
      request(size)
    } else if (event?.type === 'pointerup' && dismissible.value) {
      // The saved size stays for when the sheet comes back
      dismiss()
    } else {
      request(clamp(minimum.value))
    }
  }

  const { resizing, handlers, stop } = useResizable(getGeometry, resize, end)

  const edgeHandlers = computed(() => {
    const events = handlers[edge.value]
    return {
      ...events,
      pointerdown: event => {
        if (enabled.value) events.pointerdown(event)
      }
    }
  })

  function onKeyDown (event) {
    const directions = KEY_DIRECTIONS[edge.value]
    if (!enabled.value || !has.key(directions, event.key)) return
    event.preventDefault()
    const size = element.value.getBoundingClientRect()[dimension.value]
    request(clamp(size + directions[event.key] * KEY_STEP))
  }

  const sizeStyle = computed(() => {
    if (is.nil(requestedSize.value)) return null
    const lower = resizing.value && dismissible.value ? 0 : minimum.value
    return { [dimension.value]: `${clamp(requestedSize.value, lower)}px` }
  })

  watch(enabled, value => {
    if (!value) stop()
  }, { flush: 'sync' })

  return {
    resizing,
    handlers: edgeHandlers,
    onKeyDown,
    sizeStyle
  }
}
