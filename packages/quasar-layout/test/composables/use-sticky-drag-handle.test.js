import { createApp, h, ref } from 'vue'
import { useStickyDragHandle } from '../../src/composables/use-sticky-drag-handle.js'

describe('useStickyDragHandle', () => {
  let app, handle, presentation, enabled

  function pointer (type, options = {}) {
    return new globalThis.PointerEvent(type, {
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      ...options
    })
  }

  function dispatch (type, options) {
    globalThis.dispatchEvent(pointer(type, options))
  }

  beforeEach(() => {
    presentation = ref({})
    enabled = ref(true)
    app = createApp({
      setup () {
        handle = useStickyDragHandle(presentation, enabled)
        return () => h('div')
      }
    })
    app.mount(document.createElement('div'))
    vi.useFakeTimers()
  })

  afterEach(() => {
    app?.unmount()
    app = null
    vi.useRealTimers()
  })

  it('keeps the handle visible in explicit always mode', () => {
    presentation.value = { dragHandle: 'always' }
    expect(handle.visible.value).toBe(true)
    handle.onPointerDown(pointer('pointerdown'), false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([undefined, 'hover', 'auto'])('delays hover reveal and cancels it on leave in %s mode', dragHandle => {
    presentation.value = { dragHandle }
    handle.onPointerEnter(pointer('pointerenter', { pointerType: 'touch' }))
    expect(vi.getTimerCount()).toBe(0)
    handle.onPointerEnter(pointer('pointerenter'))
    vi.advanceTimersByTime(599)
    expect(handle.visible.value).toBe(false)
    handle.onPointerLeave(pointer('pointerleave'))
    expect(vi.getTimerCount()).toBe(0)
    handle.onPointerEnter(pointer('pointerenter'))
    vi.advanceTimersByTime(600)
    expect(handle.visible.value).toBe(true)
    handle.onPointerLeave(pointer('pointerleave'))
    expect(handle.visible.value).toBe(false)
  })

  it('does not restart a pending hover when the pointer leaves before release', () => {
    handle.onPointerEnter(pointer('pointerenter'))
    vi.advanceTimersByTime(599)
    handle.onPointerDown(pointer('pointerdown', { buttons: 1 }), false)
    handle.onPointerLeave(pointer('pointerleave', { buttons: 1 }))
    handle.onPointerRelease(pointer('pointerup'))
    vi.advanceTimersByTime(600)
    expect(handle.visible.value).toBe(false)
  })

  it.each([
    ['long-press', 'mouse'],
    ['long-press', 'touch'],
    [undefined, 'touch'],
    ['auto', 'touch']
  ])('reveals after a %s with %s and briefly lingers on release', (dragHandle, pointerType) => {
    presentation.value = { dragHandle }
    const options = { pointerType }
    handle.onPointerDown(pointer('pointerdown', options), false)
    vi.advanceTimersByTime(599)
    expect(handle.visible.value).toBe(false)
    vi.advanceTimersByTime(1)
    expect(handle.visible.value).toBe(true)
    dispatch('pointerup', options)
    expect(handle.visible.value).toBe(true)
    vi.advanceTimersByTime(1500)
    expect(handle.visible.value).toBe(false)
  })

  it.each([
    ['pointerup', {}],
    ['pointermove', { clientX: 9 }],
    ['pointercancel', {}]
  ])('cancels a pending long press on %s', (type, options) => {
    presentation.value = { dragHandle: 'auto' }
    handle.onPointerDown(pointer('pointerdown', { pointerType: 'touch' }), false)
    dispatch(type, { pointerType: 'touch', ...options })
    expect(vi.getTimerCount()).toBe(0)
    expect(handle.visible.value).toBe(false)
  })

  it('keeps the grip revealed through a second press and handles lost capture', () => {
    presentation.value = { dragHandle: 'auto' }
    const options = { pointerType: 'touch' }
    handle.onPointerDown(pointer('pointerdown', options), false)
    vi.advanceTimersByTime(600)
    dispatch('pointerup', options)
    handle.onPointerDown(pointer('pointerdown', options), true)
    handle.onPointerLeave(pointer('pointerleave', options))
    dispatch('pointermove', { ...options, clientX: 30 })
    vi.advanceTimersByTime(2000)
    expect(handle.visible.value).toBe(true)
    handle.onLostPointerCapture(pointer('lostpointercapture', options))
    expect(handle.visible.value).toBe(false)
  })

  it.each(['blur', 'disable', 'replace', 'unmount'])('cleans up active timers on %s', interruption => {
    presentation.value = { dragHandle: 'auto' }
    handle.onPointerEnter(pointer('pointerenter'))
    handle.onPointerDown(pointer('pointerdown', { pointerType: 'touch' }), false)
    expect(vi.getTimerCount()).toBe(1)

    if (interruption === 'blur') globalThis.dispatchEvent(new globalThis.Event('blur'))
    if (interruption === 'disable') enabled.value = false
    if (interruption === 'replace') presentation.value = { dragHandle: 'auto' }
    if (interruption === 'unmount') {
      app.unmount()
      app = null
    }

    expect(vi.getTimerCount()).toBe(0)
    expect(handle.visible.value).toBe(false)
  })
})
