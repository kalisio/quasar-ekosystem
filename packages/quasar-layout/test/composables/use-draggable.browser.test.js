import { createApp, h, isReadonly } from 'vue'
import { useDraggable } from '../../src/composables/use-draggable.js'

describe('useDraggable', () => {
  let app, host, element, draggable, getPosition, onMove, capturedPointer

  function dispatch (type, options = {}) {
    element.dispatchEvent(new globalThis.PointerEvent(type, {
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      clientX: 100,
      clientY: 100,
      ...options
    }))
  }

  function pointerDown (options) {
    dispatch('pointerdown', options)
  }

  function pointerMove (options) {
    dispatch('pointermove', options)
  }

  function pointerUp (options) {
    dispatch('pointerup', options)
  }

  beforeEach(() => {
    host = document.createElement('div')
    document.body.appendChild(host)
    capturedPointer = null
    getPosition = vi.fn(() => ({ x: 20, y: 30 }))
    onMove = vi.fn()
    app = createApp({
      setup () {
        draggable = useDraggable(getPosition, onMove)
        return () => h('div')
      }
    })
    app.mount(host)
    element = host.firstElementChild
    vi.spyOn(element, 'setPointerCapture').mockImplementation(pointerId => {
      capturedPointer = pointerId
    })
    vi.spyOn(element, 'hasPointerCapture').mockImplementation(pointerId => {
      return capturedPointer === pointerId
    })
    vi.spyOn(element, 'releasePointerCapture').mockImplementation(pointerId => {
      if (capturedPointer === pointerId) capturedPointer = null
    })
    Object.entries(draggable.handlers).forEach(([event, handler]) => {
      element.addEventListener(event, handler)
    })
  })

  afterEach(() => {
    if (app) app.unmount()
    host.remove()
    vi.restoreAllMocks()
  })

  describe('initialization', () => {
    it('initializes without dragging', () => {
      expect(draggable.dragging.value).toBe(false)
    })
    it('exposes readonly dragging state', () => {
      expect(isReadonly(draggable.dragging)).toBe(true)
    })
  })

  describe('pointer down', () => {
    it('captures the primary pointer', () => {
      pointerDown()
      expect(element.setPointerCapture).toHaveBeenCalledWith(1)
      expect(getPosition).toHaveBeenCalledTimes(1)
      expect(draggable.dragging.value).toBe(false)
    })
    it('ignores non-primary pointers', () => {
      pointerDown({ isPrimary: false })
      expect(element.setPointerCapture).not.toHaveBeenCalled()
      expect(getPosition).not.toHaveBeenCalled()
    })
    it('ignores non-primary mouse buttons', () => {
      pointerDown({ button: 2 })
      expect(element.setPointerCapture).not.toHaveBeenCalled()
      expect(getPosition).not.toHaveBeenCalled()
    })
    it('ignores additional pointer downs during an interaction', () => {
      pointerDown()
      pointerDown({ pointerId: 2 })
      expect(element.setPointerCapture).toHaveBeenCalledTimes(1)
      expect(getPosition).toHaveBeenCalledTimes(1)
    })
  })

  describe('pointer move', () => {
    it('ignores movements without an active interaction', () => {
      pointerMove({ clientX: 150, clientY: 150 })
      expect(onMove).not.toHaveBeenCalled()
      expect(draggable.dragging.value).toBe(false)
    })
    it('ignores movements below the threshold', () => {
      pointerDown()
      pointerMove({ clientX: 102, clientY: 102 })
      expect(onMove).not.toHaveBeenCalled()
      expect(draggable.dragging.value).toBe(false)
    })
    it('starts dragging at the threshold', () => {
      pointerDown()
      pointerMove({ clientX: 104 })
      expect(draggable.dragging.value).toBe(true)
      expect(onMove).toHaveBeenCalledWith({ x: 24, y: 30 })
    })
    it('computes movement relative to the initial position', () => {
      pointerDown()
      pointerMove({ clientX: 150, clientY: 170 })
      expect(onMove).toHaveBeenLastCalledWith({ x: 70, y: 100 })
      pointerMove({ clientX: 160, clientY: 180 })
      expect(onMove).toHaveBeenLastCalledWith({ x: 80, y: 110 })
    })
    it('supports negative movements', () => {
      pointerDown()
      pointerMove({ clientX: 50, clientY: 60 })
      expect(onMove).toHaveBeenCalledWith({ x: -30, y: -10 })
    })
    it('continues dragging below the threshold once started', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      pointerMove({ clientX: 101 })
      expect(draggable.dragging.value).toBe(true)
      expect(onMove).toHaveBeenLastCalledWith({ x: 21, y: 30 })
    })
    it('ignores movements from another pointer', () => {
      pointerDown()
      pointerMove({ pointerId: 2, clientX: 150 })
      expect(onMove).not.toHaveBeenCalled()
      expect(draggable.dragging.value).toBe(false)
    })
    it('supports touch pointers', () => {
      pointerDown({ pointerType: 'touch' })
      pointerMove({ pointerType: 'touch', clientX: 150 })
      expect(draggable.dragging.value).toBe(true)
      expect(onMove).toHaveBeenCalledWith({ x: 70, y: 30 })
    })
    it('supports pen pointers', () => {
      pointerDown({ pointerType: 'pen' })
      pointerMove({ pointerType: 'pen', clientY: 150 })
      expect(draggable.dragging.value).toBe(true)
      expect(onMove).toHaveBeenCalledWith({ x: 20, y: 80 })
    })
  })

  describe('pointer end', () => {
    it('ends dragging on pointer up', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      pointerUp()
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).toHaveBeenCalledWith(1)
    })
    it('releases the pointer without dragging', () => {
      pointerDown()
      pointerUp()
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).toHaveBeenCalledWith(1)
      expect(onMove).not.toHaveBeenCalled()
    })
    it('ignores pointer up from another pointer', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      pointerUp({ pointerId: 2 })
      expect(draggable.dragging.value).toBe(true)
      expect(element.releasePointerCapture).not.toHaveBeenCalled()
    })
    it('ends dragging on pointer cancel', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      dispatch('pointercancel')
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).toHaveBeenCalledWith(1)
    })
    it('ends dragging when pointer capture is lost', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      capturedPointer = null
      dispatch('lostpointercapture')
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).not.toHaveBeenCalled()
    })
    it('ignores pointer end without an active interaction', () => {
      pointerUp()
      expect(element.releasePointerCapture).not.toHaveBeenCalled()
      expect(draggable.dragging.value).toBe(false)
    })
    it('ignores movements after dragging ends', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      pointerUp()
      onMove.mockClear()
      pointerMove({ clientX: 200 })
      expect(onMove).not.toHaveBeenCalled()
    })
    it('supports consecutive drag interactions', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      pointerUp()
      getPosition.mockReturnValue({ x: 70, y: 30 })
      pointerDown()
      pointerMove({ clientX: 120 })
      expect(onMove).toHaveBeenLastCalledWith({ x: 90, y: 30 })
    })
  })

  describe('lifecycle', () => {
    it('releases pointer capture when the browser loses focus', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      globalThis.dispatchEvent(new globalThis.Event('blur'))
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).toHaveBeenCalledWith(1)
    })
    it('stops dragging programmatically', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      draggable.stop()
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).toHaveBeenCalledWith(1)
    })
    it('supports stopping without an active interaction', () => {
      draggable.stop()
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).not.toHaveBeenCalled()
    })
    it('supports repeated stops', () => {
      pointerDown()
      draggable.stop()
      draggable.stop()
      expect(element.releasePointerCapture).toHaveBeenCalledTimes(1)
    })
    it('releases pointer capture on component unmount', () => {
      pointerDown()
      pointerMove({ clientX: 150 })
      app.unmount()
      app = null
      expect(draggable.dragging.value).toBe(false)
      expect(element.releasePointerCapture).toHaveBeenCalledWith(1)
    })
  })
})
