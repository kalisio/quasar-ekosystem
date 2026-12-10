import { createApp, h, isReadonly } from 'vue'
import { useResizable } from '../../src/composables/use-resizable.js'

describe('useResizable', () => {
  let app, host, resizable, getGeometry, onResize
  let handles, captures

  const directions = [
    'top',
    'top-right',
    'right',
    'bottom-right',
    'bottom',
    'bottom-left',
    'left',
    'top-left'
  ]

  const initialGeometry = {
    x: 100,
    y: 100,
    width: 200,
    height: 150
  }

  function dispatch (direction, type, options = {}) {
    handles[direction].dispatchEvent(new globalThis.PointerEvent(type, {
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      bubbles: true,
      clientX: 100,
      clientY: 100,
      ...options
    }))
  }

  function press (direction, options = {}) {
    dispatch(direction, 'pointerdown', options)
  }

  function move (direction, dx, dy, options = {}) {
    dispatch(direction, 'pointermove', {
      clientX: 100 + dx,
      clientY: 100 + dy,
      ...options
    })
  }

  function release (direction, options = {}) {
    dispatch(direction, 'pointerup', options)
  }

  function resize (direction, dx, dy) {
    press(direction)
    move(direction, dx, dy)
    release(direction)
  }

  beforeEach(() => {
    host = document.createElement('div')
    document.body.appendChild(host)
    handles = {}
    captures = {}
    getGeometry = vi.fn(() => ({ ...initialGeometry }))
    onResize = vi.fn()

    app = createApp({
      setup () {
        resizable = useResizable(getGeometry, onResize)
        return () => h('div', directions.map(direction => {
          return h('div', {
            'data-direction': direction
          })
        }))
      }
    })

    app.mount(host)

    directions.forEach(direction => {
      const handle = host.querySelector(`[data-direction="${direction}"]`)
      const captured = new Set()
      handles[direction] = handle
      captures[direction] = captured
      vi.spyOn(handle, 'setPointerCapture').mockImplementation(pointerId => {
        captured.add(pointerId)
      })
      vi.spyOn(handle, 'hasPointerCapture').mockImplementation(pointerId => {
        return captured.has(pointerId)
      })
      vi.spyOn(handle, 'releasePointerCapture').mockImplementation(pointerId => {
        captured.delete(pointerId)
      })
      Object.entries(resizable.handlers[direction]).forEach(([event, handler]) => {
        handle.addEventListener(event, handler)
      })
    })
  })

  afterEach(() => {
    if (app) {
      app.unmount()
      app = null
    }
    host.remove()
    vi.restoreAllMocks()
  })

  describe('initialization', () => {
    it('initializes without an active interaction', () => {
      expect(resizable.resizing.value).toBe(false)
      expect(getGeometry).not.toHaveBeenCalled()
      expect(onResize).not.toHaveBeenCalled()
    })
    it('exposes readonly resizing state', () => {
      expect(isReadonly(resizable.resizing)).toBe(true)
    })
    it('exposes handlers for all eight directions', () => {
      expect(Object.keys(resizable.handlers)).toEqual(directions)
      directions.forEach(direction => {
        expect(Object.keys(resizable.handlers[direction])).toEqual([
          'pointerdown',
          'pointermove',
          'pointerup',
          'pointercancel',
          'lostpointercapture'
        ])
      })
    })
  })

  describe('directions', () => {
    it.each([
      ['top', 100, 120, 200, 130],
      ['top-right', 100, 120, 230, 130],
      ['right', 100, 100, 230, 150],
      ['bottom-right', 100, 100, 230, 170],
      ['bottom', 100, 100, 200, 170],
      ['bottom-left', 130, 100, 170, 170],
      ['left', 130, 100, 170, 150],
      ['top-left', 130, 120, 170, 130]
    ])('resizes towards %s', (direction, x, y, width, height) => {
      resize(direction, 30, 20)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x, y, width, height
      }, direction)
    })
    it.each([
      ['top-left', 70, 80, 230, 170],
      ['top-right', 100, 80, 170, 170],
      ['bottom-left', 70, 100, 230, 130],
      ['bottom-right', 100, 100, 170, 130]
    ])('supports negative pointer displacement towards %s', (direction, x, y, width, height) => {
      resize(direction, -30, -20)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x, y, width, height
      }, direction)
    })
  })

  describe('geometry constraints', () => {
    it('prevents negative width when resizing from the right', () => {
      resize('right', -500, 0)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 100, y: 100, width: 0, height: 150
      }, 'right')
    })
    it('prevents negative width when resizing from the left', () => {
      resize('left', 500, 0)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 300, y: 100, width: 0, height: 150
      }, 'left')
    })
    it('prevents negative height when resizing from the bottom', () => {
      resize('bottom', 0, -500)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 100, y: 100, width: 200, height: 0
      }, 'bottom')
    })
    it('prevents negative height when resizing from the top', () => {
      resize('top', 0, 500)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 100, y: 250, width: 200, height: 0
      }, 'top')
    })
    it('prevents both dimensions from becoming negative', () => {
      resize('top-left', 500, 500)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 300, y: 250, width: 0, height: 0
      }, 'top-left')
    })
    it('restores dimensions when moving back after reaching zero', () => {
      press('top-left')
      move('top-left', 500, 500)
      expect(onResize).toHaveBeenLastCalledWith({
        x: 300, y: 250, width: 0, height: 0
      }, 'top-left')
      move('top-left', 30, 20)
      expect(onResize).toHaveBeenLastCalledWith({
        x: 130, y: 120, width: 170, height: 130
      }, 'top-left')
      release('top-left')
    })
  })

  describe('geometry snapshot', () => {
    it('uses the initial geometry throughout the interaction', () => {
      press('bottom-right')
      move('bottom-right', 30, 20)
      expect(onResize).toHaveBeenLastCalledWith({
        x: 100, y: 100, width: 230, height: 170
      }, 'bottom-right')
      move('bottom-right', 60, 40)
      expect(onResize).toHaveBeenLastCalledWith({
        x: 100, y: 100, width: 260, height: 190
      }, 'bottom-right')
      expect(getGeometry).toHaveBeenCalledTimes(1)
      release('bottom-right')
    })
    it('reads the geometry again for each new interaction', () => {
      resize('bottom-right', 30, 20)
      getGeometry.mockReturnValue({
        x: 100, y: 100, width: 230, height: 170
      })
      resize('bottom-right', 30, 20)
      expect(getGeometry).toHaveBeenCalledTimes(2)
      expect(onResize).toHaveBeenLastCalledWith({
        x: 100, y: 100, width: 260, height: 190
      }, 'bottom-right')
    })
    it('does not mutate the supplied geometry', () => {
      const geometry = Object.freeze({ ...initialGeometry })
      getGeometry.mockReturnValue(geometry)
      resize('top-left', 30, 20)
      expect(geometry).toEqual(initialGeometry)
    })
  })

  describe('resize threshold', () => {
    it('does not resize when the pointer is pressed', () => {
      press('right')
      expect(resizable.resizing.value).toBe(false)
      expect(onResize).not.toHaveBeenCalled()
      expect(getGeometry).toHaveBeenCalledTimes(1)
      release('right')
    })
    it('ignores displacement below the threshold', () => {
      press('bottom-right')
      move('bottom-right', 2, 2)
      expect(resizable.resizing.value).toBe(false)
      expect(onResize).not.toHaveBeenCalled()
      release('bottom-right')
    })
    it('starts resizing when the threshold is reached', () => {
      press('right')
      move('right', 4, 0)
      expect(resizable.resizing.value).toBe(true)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 100, y: 100, width: 204, height: 150
      }, 'right')
      release('right')
    })
    it('continues resizing when displacement returns below the threshold', () => {
      press('bottom-right')
      move('bottom-right', 30, 20)
      expect(resizable.resizing.value).toBe(true)
      move('bottom-right', 1, 1)
      expect(resizable.resizing.value).toBe(true)
      expect(onResize).toHaveBeenLastCalledWith({
        x: 100, y: 100, width: 201, height: 151
      }, 'bottom-right')
      release('bottom-right')
    })
    it('restores initial geometry when the pointer returns to its origin', () => {
      press('top-left')
      move('top-left', 30, 20)
      move('top-left', 0, 0)
      expect(onResize).toHaveBeenLastCalledWith(initialGeometry, 'top-left')
      expect(resizable.resizing.value).toBe(true)
      release('top-left')
    })
  })

  describe('pointer handling', () => {
    it('ignores non-primary pointers', () => {
      press('right', { isPrimary: false })
      move('right', 30, 0)
      expect(getGeometry).not.toHaveBeenCalled()
      expect(onResize).not.toHaveBeenCalled()
      expect(handles.right.setPointerCapture).not.toHaveBeenCalled()
      expect(resizable.resizing.value).toBe(false)
    })
    it('ignores non-left mouse buttons', () => {
      press('right', { button: 2 })
      move('right', 30, 0)
      expect(getGeometry).not.toHaveBeenCalled()
      expect(onResize).not.toHaveBeenCalled()
      expect(handles.right.setPointerCapture).not.toHaveBeenCalled()
    })
    it('ignores pointer movement without an active interaction', () => {
      move('right', 30, 0)
      expect(onResize).not.toHaveBeenCalled()
      expect(resizable.resizing.value).toBe(false)
    })
    it('ignores pointer end without an active interaction', () => {
      release('right')
      expect(handles.right.releasePointerCapture).not.toHaveBeenCalled()
      expect(resizable.resizing.value).toBe(false)
    })
    it('ignores additional pointer down events during an interaction', () => {
      press('right')
      press('left', { pointerId: 2 })
      expect(getGeometry).toHaveBeenCalledTimes(1)
      expect(handles.left.setPointerCapture).not.toHaveBeenCalled()
      move('right', 30, 0)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 100, y: 100, width: 230, height: 150
      }, 'right')
      release('right')
    })
    it('ignores movement from another pointer', () => {
      press('right')
      move('right', 30, 0, { pointerId: 2 })
      expect(onResize).not.toHaveBeenCalled()
      expect(resizable.resizing.value).toBe(false)
      release('right')
    })
    it('ignores pointer end from another pointer', () => {
      press('right')
      move('right', 30, 0)
      release('right', { pointerId: 2 })
      expect(resizable.resizing.value).toBe(true)
      expect(handles.right.hasPointerCapture(1)).toBe(true)
      expect(handles.right.releasePointerCapture).not.toHaveBeenCalled()
      release('right')
      expect(resizable.resizing.value).toBe(false)
    })
    it.each(['mouse', 'touch', 'pen'])('supports %s pointers', pointerType => {
      press('bottom-right', { pointerType })
      move('bottom-right', 30, 20, { pointerType })
      expect(resizable.resizing.value).toBe(true)
      expect(onResize).toHaveBeenCalledExactlyOnceWith({
        x: 100, y: 100, width: 230, height: 170
      }, 'bottom-right')
      release('bottom-right', { pointerType })
      expect(resizable.resizing.value).toBe(false)
    })
  })

  describe('pointer capture', () => {
    it('captures the pointer immediately on pointer down', () => {
      press('right')
      expect(handles.right.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1)
      expect(handles.right.hasPointerCapture(1)).toBe(true)
      expect(resizable.resizing.value).toBe(false)
      release('right')
    })
    it.each(['pointerup', 'pointercancel'])('releases pointer capture on %s', type => {
      press('right')
      move('right', 30, 0)
      expect(resizable.resizing.value).toBe(true)
      dispatch('right', type)
      expect(resizable.resizing.value).toBe(false)
      expect(handles.right.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1)
      expect(handles.right.hasPointerCapture(1)).toBe(false)
    })
    it('stops resizing when pointer capture is lost', () => {
      press('right')
      move('right', 30, 0)
      captures.right.delete(1)
      dispatch('right', 'lostpointercapture')
      expect(resizable.resizing.value).toBe(false)
      expect(handles.right.releasePointerCapture).not.toHaveBeenCalled()
      onResize.mockClear()
      move('right', 60, 0)
      expect(onResize).not.toHaveBeenCalled()
    })
    it('releases pointer capture without reaching the resize threshold', () => {
      press('right')
      move('right', 1, 0)
      release('right')
      expect(resizable.resizing.value).toBe(false)
      expect(handles.right.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1)
      expect(onResize).not.toHaveBeenCalled()
    })
    it('ignores movement after pointer release', () => {
      resize('right', 30, 0)
      onResize.mockClear()
      move('right', 60, 0)
      expect(onResize).not.toHaveBeenCalled()
      expect(resizable.resizing.value).toBe(false)
    })
  })

  describe('lifecycle', () => {
    it('stops an active resize interaction', () => {
      press('bottom-right')
      move('bottom-right', 30, 20)
      expect(resizable.resizing.value).toBe(true)
      resizable.stop()
      expect(resizable.resizing.value).toBe(false)
      expect(handles['bottom-right'].releasePointerCapture)
        .toHaveBeenCalledExactlyOnceWith(1)
      onResize.mockClear()
      move('bottom-right', 60, 40)
      expect(onResize).not.toHaveBeenCalled()
    })
    it('stops an interaction before the resize threshold is reached', () => {
      press('right')
      resizable.stop()
      expect(resizable.resizing.value).toBe(false)
      expect(handles.right.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1)
      expect(onResize).not.toHaveBeenCalled()
    })
    it('supports stopping without an active interaction', () => {
      resizable.stop()
      expect(resizable.resizing.value).toBe(false)
      directions.forEach(direction => {
        expect(handles[direction].releasePointerCapture).not.toHaveBeenCalled()
      })
    })
    it('supports consecutive stop calls', () => {
      press('right')
      move('right', 30, 0)
      resizable.stop()
      resizable.stop()
      expect(handles.right.releasePointerCapture).toHaveBeenCalledTimes(1)
      expect(resizable.resizing.value).toBe(false)
    })
    it('supports resizing in another direction after stopping', () => {
      press('right')
      move('right', 30, 0)
      resizable.stop()
      resize('top', 0, 20)
      expect(onResize).toHaveBeenLastCalledWith({
        x: 100, y: 120, width: 200, height: 130
      }, 'top')
      expect(handles.top.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1)
      expect(handles.top.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1)
    })
    it('stops an active interaction when unmounted', () => {
      press('right')
      move('right', 30, 0)
      app.unmount()
      app = null
      expect(resizable.resizing.value).toBe(false)
      expect(handles.right.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1)
      expect(handles.right.hasPointerCapture(1)).toBe(false)
    })
  })
})
