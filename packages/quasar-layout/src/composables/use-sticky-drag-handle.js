import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { is } from '@kalisio/common-core/predicates'

const revealDelay = 600
const releaseDelay = 1500
const pressTolerance = 8

export function useStickyDragHandle (presentation, enabled) {
  const mode = computed(() => {
    const { dragHandle } = presentation.value
    return is.oneOf(dragHandle, ['always', 'hover', 'long-press']) ? dragHandle : 'auto'
  })
  const hovered = ref(false)
  const pressed = ref(false)
  const holdingHandle = ref(false)
  const visible = computed(() => mode.value === 'always' || hovered.value || pressed.value || holdingHandle.value)
  let hoverPointer
  let hoverTimer
  let press
  let pressTimer

  function clearHover () {
    clearTimeout(hoverTimer)
    hoverPointer = undefined
    hovered.value = false
  }

  function clearPress () {
    clearTimeout(pressTimer)
    press?.listeners.abort()
    press = undefined
    pressed.value = false
    holdingHandle.value = false
  }

  function reset () {
    clearHover()
    clearPress()
  }

  function startHover () {
    clearTimeout(hoverTimer)
    hoverTimer = setTimeout(() => { hovered.value = true }, revealDelay)
  }

  function onPointerEnter (event) {
    if (!enabled.value || !event.isPrimary || event.pointerType === 'touch' ||
      (mode.value !== 'hover' && mode.value !== 'auto')) return
    clearHover()
    hoverPointer = event.pointerId
    if (event.buttons === 0) startHover()
  }

  function onPointerLeave (event) {
    if (event.pointerId === hoverPointer) clearHover()
    if (event.pointerId === press?.id && !holdingHandle.value) clearPress()
    if (!press && pressed.value && event.pointerType !== 'touch') clearPress()
  }

  function onPointerMove (event) {
    if (event.pointerId !== press?.id || holdingHandle.value) return
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > pressTolerance) clearPress()
  }

  function onPointerUp (event) {
    if (event.pointerId !== press?.id) return
    const linger = pressed.value && !holdingHandle.value
    clearPress()
    // Touch needs time for a second, deliberate press on the revealed grip.
    if (linger) {
      pressed.value = true
      pressTimer = setTimeout(clearPress, releaseDelay)
    }
  }

  function onPointerCancel (event) {
    if (event.pointerId === hoverPointer) clearHover()
    if (event.pointerId === press?.id) clearPress()
  }

  function onLostPointerCapture (event) {
    if (event.pointerId === press?.id) onPointerCancel(event)
  }

  function onPointerDown (event, onHandle) {
    if (!enabled.value || mode.value === 'always' || !event.isPrimary || event.button !== 0 || press) return
    // A press on hosted content interrupts a pending hover without hiding a revealed grip.
    if (!onHandle && event.pointerId === hoverPointer && !hovered.value) clearTimeout(hoverTimer)
    if (mode.value === 'auto' && event.pointerType === 'touch') clearHover()
    clearPress()
    if (!onHandle && mode.value !== 'long-press' &&
      (mode.value !== 'auto' || event.pointerType !== 'touch')) return

    const listeners = new AbortController()
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, listeners }
    const options = { capture: true, signal: listeners.signal }
    globalThis.addEventListener('pointermove', onPointerMove, options)
    globalThis.addEventListener('pointerup', onPointerUp, options)
    globalThis.addEventListener('pointercancel', onPointerCancel, options)

    if (onHandle) holdingHandle.value = true
    else pressTimer = setTimeout(() => { pressed.value = true }, revealDelay)
  }

  function onPointerRelease (event) {
    if (event.pointerId === hoverPointer && !hovered.value && event.buttons === 0) startHover()
  }

  watch([presentation, enabled, mode], ([, active], previous, onCleanup) => {
    reset()
    if (active && mode.value !== 'always') {
      globalThis.addEventListener?.('blur', reset)
      onCleanup(() => globalThis.removeEventListener?.('blur', reset))
    }
  }, { immediate: true, flush: 'sync' })
  onBeforeUnmount(reset)

  return { visible, onPointerEnter, onPointerLeave, onPointerDown, onPointerRelease, onPointerCancel, onLostPointerCapture }
}
