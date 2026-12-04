/* global WheelEvent, DOMMatrix, getComputedStyle, DragEvent */
import { ref, isProxy } from 'vue'
import { userEvent, cdp } from 'vitest/browser'
import { PanZoom } from '../../src/models/pan-zoom.js'

let viewport
let element
let controller
let user

function createFixture () {
  viewport = document.createElement('div')
  element = document.createElement('div')
  Object.assign(viewport.style, {
    position: 'fixed',
    top: '20px',
    left: '20px',
    width: '300px',
    height: '200px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  })
  Object.assign(element.style, {
    width: '200px',
    height: '100px',
    flexShrink: '0',
    backgroundColor: 'lightgrey'
  })
  viewport.appendChild(element)
  document.body.appendChild(viewport)
}

function createController (options = {}) {
  controller = new PanZoom(element, options)
  return controller
}

function wheel (deltaY, options = {}) {
  const rect = viewport.getBoundingClientRect()
  const event = new WheelEvent('wheel', {
    deltaY,
    clientX: rect.left + rect.width / 2,
    clientY: rect.top + rect.height / 2,
    bubbles: true,
    cancelable: true,
    ...options
  })
  viewport.dispatchEvent(event)
  return event
}

// CDP coordinates are relative to the main browser viewport.
function browserPoint (x, y) {
  const rect = viewport.getBoundingClientRect()
  const frame = window.frameElement
  const offset = frame?.getBoundingClientRect()
  if (window.parent !== window && !frame) {
    throw new Error('Cannot resolve the test iframe coordinates')
  }
  return {
    x: rect.left + x + (offset?.left ?? 0) + (frame?.clientLeft ?? 0),
    y: rect.top + y + (offset?.top ?? 0) + (frame?.clientTop ?? 0)
  }
}

beforeEach(() => {
  user = userEvent.setup()
  createFixture()
})

afterEach(async () => {
  try {
    await user.cleanup()
  } finally {
    controller?.destroy()
    controller = undefined
    viewport.remove()
    vi.restoreAllMocks()
  }
})

describe('PanZoom', () => {
  describe('initialization', () => {
    it('should initialize with the identity transform', () => {
      createController()
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 1 })
    })
    it('should use the parent element as viewport by default', () => {
      createController()
      expect(viewport.style.overflow).toBe('hidden')
      expect(viewport.style.touchAction).toBe('none')
      expect(viewport.style.userSelect).toBe('none')
    })
    it('should support an explicit viewport', () => {
      createController({ viewport })
      expect(viewport.style.overflow).toBe('hidden')
    })
    it('should initialize the element transform', () => {
      createController()
      const matrix = new DOMMatrix(getComputedStyle(element).transform)
      expect(matrix.isIdentity).toBe(true)
    })
    it('should reject an invalid element', () => {
      expect(() => new PanZoom(null)).toThrow()
    })
    it('should reject a viewport that does not contain the element', () => {
      const invalidViewport = document.createElement('div')
      expect(() => new PanZoom(element, { viewport: invalidViewport })).toThrow()
    })
    it.each([0.5, NaN, Infinity, -Infinity])('should reject an invalid maximum scale of %s', maxScale => {
      expect(() => new PanZoom(element, { maxScale })).toThrow()
    })
    it('should reject an invalid change callback', () => {
      expect(() => new PanZoom(element, { onChange: true })).toThrow()
    })
  })

  describe('transform', () => {
    it('should update the scale', () => {
      createController()
      controller.setTransform({ scale: 2 })
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 2 })
    })
    it('should apply the transform to the element', () => {
      createController()
      controller.setTransform({ x: 30, y: 20, scale: 3 })
      const matrix = new DOMMatrix(getComputedStyle(element).transform)
      expect(matrix.a).toBeCloseTo(3)
      expect(matrix.d).toBeCloseTo(3)
      expect(matrix.e).toBeCloseTo(30)
      expect(matrix.f).toBeCloseTo(20)
    })
    it('should preserve unspecified transform properties', () => {
      createController()
      controller.setTransform({ scale: 3, x: 30, y: 20 })
      controller.setTransform({ x: 40 })
      expect(controller.getTransform()).toEqual({ scale: 3, x: 40, y: 20 })
    })
    it('should return a copy of the current transform', () => {
      createController()
      const transform = controller.getTransform()
      transform.scale = 5
      transform.x = 100
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 1 })
    })
    it('should clamp the scale to one', () => {
      createController()
      controller.setTransform({ scale: 0.5 })
      expect(controller.getTransform().scale).toBe(1)
    })
    it('should clamp the scale to the default maximum', () => {
      createController()
      controller.setTransform({ scale: 100 })
      expect(controller.getTransform().scale).toBe(8)
    })
    it('should respect a custom maximum scale', () => {
      createController({ maxScale: 4 })
      controller.setTransform({ scale: 10 })
      expect(controller.getTransform().scale).toBe(4)
    })
    it.each([0, -1, NaN, Infinity, -Infinity])('should reject an invalid scale of %s', scale => {
      createController()
      expect(() => controller.setTransform({ scale })).toThrow()
    })
    it.each([NaN, Infinity, -Infinity])('should reject a non-finite translation of %s', value => {
      createController()
      expect(() => controller.setTransform({ x: value })).toThrow()
      expect(() => controller.setTransform({ y: value })).toThrow()
    })
    it('should reset the transform', () => {
      createController()
      controller.setTransform({ x: 30, y: 20, scale: 3 })
      controller.reset()
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 1 })
    })
  })

  describe('constraints', () => {
    it('should center an initially non-centered element when resetting', () => {
      viewport.style.justifyContent = 'flex-start'
      viewport.style.alignItems = 'flex-start'
      createController()
      controller.setTransform({ scale: 3 })
      controller.reset()
      expect(controller.getTransform()).toEqual({ x: 50, y: 50, scale: 1 })
    })
    it('should prevent translation when the element is smaller than the viewport', () => {
      createController()
      controller.setTransform({ x: 100, y: 100 })
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 1 })
    })
    it('should allow horizontal translation when the element exceeds the viewport width', () => {
      createController()
      controller.setTransform({ x: 30, y: 0, scale: 2 })
      expect(controller.getTransform().x).toBeCloseTo(30)
    })
    it('should constrain horizontal translation at the right edge', () => {
      createController()
      controller.setTransform({ x: 1000, scale: 2 })
      expect(controller.getTransform().x).toBeCloseTo(50)
    })
    it('should constrain horizontal translation at the left edge', () => {
      createController()
      controller.setTransform({ x: -1000, scale: 2 })
      expect(controller.getTransform().x).toBeCloseTo(-50)
    })
    it('should prevent vertical translation when the element fits the viewport height', () => {
      createController()
      controller.setTransform({ y: 100, scale: 2 })
      expect(controller.getTransform().y).toBeCloseTo(0)
    })
    it('should constrain vertical translation at the bottom edge', () => {
      createController()
      controller.setTransform({ y: 1000, scale: 3 })
      expect(controller.getTransform().y).toBeCloseTo(50)
    })
    it('should constrain vertical translation at the top edge', () => {
      createController()
      controller.setTransform({ y: -1000, scale: 3 })
      expect(controller.getTransform().y).toBeCloseTo(-50)
    })
    it('should keep the viewport covered by a larger element', () => {
      createController()
      controller.setTransform({ x: 1000, y: -1000, scale: 3 })
      const viewportRect = viewport.getBoundingClientRect()
      const elementRect = element.getBoundingClientRect()
      expect(elementRect.left).toBeLessThanOrEqual(viewportRect.left)
      expect(elementRect.right).toBeGreaterThanOrEqual(viewportRect.right)
      expect(elementRect.top).toBeLessThanOrEqual(viewportRect.top)
      expect(elementRect.bottom).toBeGreaterThanOrEqual(viewportRect.bottom)
    })
    it('should center an initially uncentered element', () => {
      viewport.style.justifyContent = 'flex-start'
      createController()
      controller.reset()
      expect(controller.getTransform().x).toBeCloseTo(50)
    })
    it('should constrain the transform when zooming out', () => {
      createController()
      controller.setTransform({ x: 100, y: 40, scale: 3 })
      controller.setTransform({ scale: 1 })
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 1 })
    })
  })

  describe('change notifications', () => {
    it('should notify when the transform changes', () => {
      const onChange = vi.fn()
      createController({ onChange })
      controller.setTransform({ scale: 2 })
      expect(onChange).toHaveBeenCalledExactlyOnceWith({ x: 0, y: 0, scale: 2 })
    })
    it('should not notify when the transform is unchanged', () => {
      const onChange = vi.fn()
      createController({ onChange })
      controller.setTransform({ scale: 1 })
      expect(onChange).not.toHaveBeenCalled()
    })
    it('should not notify when a translation is fully constrained', () => {
      const onChange = vi.fn()
      createController({ onChange })
      controller.setTransform({ x: 100, y: 100 })
      expect(onChange).not.toHaveBeenCalled()
    })
    it('should notify when resetting a transformed element', () => {
      const onChange = vi.fn()
      createController({ onChange })
      controller.setTransform({ scale: 2 })
      onChange.mockClear()
      controller.reset()
      expect(onChange).toHaveBeenCalledExactlyOnceWith({ x: 0, y: 0, scale: 1 })
    })
    it('should not expose the internal transform through the callback', () => {
      createController({
        onChange: transform => {
          transform.scale = 100
          transform.x = 100
        }
      })
      controller.setTransform({ scale: 2 })
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 2 })
    })
  })

  describe('wheel interactions', () => {
    it('should zoom in when scrolling up', () => {
      createController()
      const event = wheel(-100)
      expect(controller.getTransform().scale).toBeGreaterThan(1)
      expect(event.defaultPrevented).toBe(true)
    })
    it('should zoom out when scrolling down', () => {
      createController()
      controller.setTransform({ scale: 3 })
      const event = wheel(100)
      expect(controller.getTransform().scale).toBeLessThan(3)
      expect(event.defaultPrevented).toBe(true)
    })
    it('should preserve page scrolling at the minimum scale', () => {
      createController()
      const event = wheel(100)
      expect(controller.getTransform().scale).toBe(1)
      expect(event.defaultPrevented).toBe(false)
    })
    it('should preserve page scrolling at the maximum scale', () => {
      createController({ maxScale: 4 })
      controller.setTransform({ scale: 4 })
      const event = wheel(-100)
      expect(controller.getTransform().scale).toBe(4)
      expect(event.defaultPrevented).toBe(false)
    })
    it.each([[1, 100], [4, -100]])('should suppress trackpad zoom at scale %s', (scale, delta) => {
      const onChange = vi.fn()
      createController({ maxScale: 4, onChange })
      controller.setTransform({ scale })
      onChange.mockClear()
      expect(wheel(delta, { ctrlKey: true }).defaultPrevented).toBe(true)
      expect(controller.getTransform().scale).toBe(scale)
      expect(onChange).not.toHaveBeenCalled()
    })
    it('should ignore a zero wheel delta', () => {
      const onChange = vi.fn()
      createController({ onChange })
      const event = wheel(0)
      expect(event.defaultPrevented).toBe(false)
      expect(onChange).not.toHaveBeenCalled()
    })
    it('should normalize line-based wheel events', () => {
      createController()
      wheel(-1, { deltaMode: 1 })
      expect(controller.getTransform().scale).toBeCloseTo(Math.exp(16 * 0.002))
    })
    it('should normalize page-based wheel events', () => {
      createController()
      wheel(-1, { deltaMode: 2 })
      expect(controller.getTransform().scale).toBeCloseTo(Math.exp(200 * 0.002))
    })
    it('should limit excessive wheel deltas', () => {
      createController({ maxScale: 100 })
      wheel(-100000)
      expect(controller.getTransform().scale).toBeCloseTo(Math.exp(2))
    })
    it('should zoom around the pointer', () => {
      createController()
      controller.setTransform({ scale: 2 })
      const rect = viewport.getBoundingClientRect()
      wheel(-100, {
        clientX: rect.left + rect.width / 2 + 20,
        clientY: rect.top + rect.height / 2
      })
      const factor = Math.exp(0.2)
      const transform = controller.getTransform()
      expect(transform.scale).toBeCloseTo(2 * factor)
      expect(transform.x).toBeCloseTo(20 * (1 - factor))
      expect(transform.y).toBeCloseTo(0)
    })
    it('should respond to a native wheel interaction', async () => {
      createController()
      await cdp().send('Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        ...browserPoint(150, 100),
        deltaX: 0,
        deltaY: -100
      })
      await expect.poll(() => controller.getTransform().scale).toBeGreaterThan(1)
    })
  })

  describe('pointer interactions', () => {
    it('should preserve clicks on child elements', async () => {
      const button = document.createElement('button')
      const onClick = vi.fn()
      button.textContent = 'Click me'
      button.addEventListener('click', onClick)
      element.appendChild(button)
      createController()
      await user.click(button)
      expect(onClick).toHaveBeenCalledTimes(1)
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 1 })
    })
    it('should not capture the pointer on pointer down', async () => {
      createController()
      let pointerId
      viewport.addEventListener('pointerdown', event => {
        pointerId = event.pointerId
      }, { once: true })
      await user.pointer({ target: element, keys: '[MouseLeft>]' })
      expect(pointerId).toBeDefined()
      expect(viewport.hasPointerCapture(pointerId)).toBe(false)
      await user.pointer('[/MouseLeft]')
    })
    it('should ignore movements below the drag threshold', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      await user.pointer([
        { target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseLeft>]' },
        { target: viewport, coords: { x: 152, y: 101 } },
        { keys: '[/MouseLeft]' }
      ])
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 3 })
    })
    it('should pan when the pointer exceeds the drag threshold', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      await user.pointer([
        { target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseLeft>]' },
        { target: viewport, coords: { x: 180, y: 120 } },
        { keys: '[/MouseLeft]' }
      ])
      expect(controller.getTransform().x).toBeCloseTo(30)
      expect(controller.getTransform().y).toBeCloseTo(20)
    })
    it('should capture the pointer during a drag', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      let pointerId
      viewport.addEventListener('pointerdown', event => {
        pointerId = event.pointerId
      }, { once: true })
      await user.pointer({ target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseLeft>]' })
      await user.pointer({ target: viewport, coords: { x: 180, y: 120 } })
      expect(pointerId).toBeDefined()
      expect(viewport.hasPointerCapture(pointerId)).toBe(true)
      await user.pointer('[/MouseLeft]')
      expect(viewport.hasPointerCapture(pointerId)).toBe(false)
    })
    it('should constrain dragging at the viewport boundaries', async () => {
      createController()
      controller.setTransform({ scale: 2 })
      await user.pointer([
        { target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseLeft>]' },
        { target: viewport, coords: { x: 280, y: 180 } },
        { keys: '[/MouseLeft]' }
      ])
      expect(controller.getTransform().x).toBeCloseTo(50)
      expect(controller.getTransform().y).toBeCloseTo(0)
    })
    it('should stop panning when the pointer is released', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      await user.pointer([
        { target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseLeft>]' },
        { target: viewport, coords: { x: 180, y: 120 } },
        { keys: '[/MouseLeft]' }
      ])
      const transform = controller.getTransform()
      await user.pointer({ target: viewport, coords: { x: 200, y: 140 } })
      expect(controller.getTransform()).toEqual(transform)
    })
    it('should ignore right mouse button interactions', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      viewport.addEventListener('contextmenu', event => event.preventDefault())
      await user.pointer([
        { target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseRight>]' },
        { target: viewport, coords: { x: 180, y: 120 } },
        { keys: '[/MouseRight]' }
      ])
      expect(controller.getTransform()).toEqual({ x: 0, y: 0, scale: 3 })
    })
    it('should prevent native dragging', () => {
      createController()
      const event = new DragEvent('dragstart', {
        bubbles: true,
        cancelable: true
      })
      element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
    })
  })

  describe('touch interactions', () => {
    it('should zoom with a two-finger pinch', async () => {
      createController()
      const session = cdp()
      try {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [
            { ...browserPoint(110, 100), id: 1 },
            { ...browserPoint(190, 100), id: 2 }
          ]
        })
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [
            { ...browserPoint(70, 100), id: 1 },
            { ...browserPoint(230, 100), id: 2 }
          ]
        })
        await expect.poll(() => controller.getTransform().scale).toBeCloseTo(2)
      } finally {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: []
        })
      }
    })
    it('should pan with a single touch pointer', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      const session = cdp()
      try {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [
            { ...browserPoint(150, 100), id: 1 }
          ]
        })
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [
            { ...browserPoint(180, 120), id: 1 }
          ]
        })
        await expect.poll(() => controller.getTransform().x).toBeCloseTo(30)
        expect(controller.getTransform().y).toBeCloseTo(20)
      } finally {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: []
        })
      }
    })
  })

  describe('resize', () => {
    it('should constrain the transform when the viewport becomes larger', async () => {
      createController()
      controller.setTransform({ x: 100, y: 40, scale: 3 })
      viewport.style.width = '500px'
      viewport.style.height = '300px'
      await expect.poll(() => controller.getTransform().x).toBeCloseTo(50)
      expect(controller.getTransform().y).toBeCloseTo(0)
      expect(controller.getTransform().scale).toBe(3)
    })
    it('should constrain the transform when the element becomes smaller', async () => {
      createController()
      controller.setTransform({ x: 100, y: 40, scale: 3 })
      element.style.width = '100px'
      element.style.height = '50px'
      await expect.poll(() => controller.getTransform().x).toBeCloseTo(0)
      expect(controller.getTransform().y).toBeCloseTo(0)
      expect(controller.getTransform().scale).toBe(3)
    })
    it('should handle a hidden viewport', () => {
      viewport.style.display = 'none'
      createController()
      controller.setTransform({ scale: 2 })
      expect(controller.getTransform().scale).toBe(2)
    })
    it('should constrain the transform when a hidden viewport becomes visible', async () => {
      viewport.style.display = 'none'
      createController()
      controller.setTransform({ x: 100, y: 100, scale: 1 })
      viewport.style.display = 'flex'
      await expect.poll(() => controller.getTransform()).toEqual({ x: 0, y: 0, scale: 1 })
    })
  })

  describe('reactivity', () => {
    it('should prevent Vue from wrapping the instance in a proxy', () => {
      createController()
      const state = ref(controller)
      expect(isProxy(state.value)).toBe(false)
      expect(state.value).toBe(controller)
    })
    it('should remain mutable when stored in reactive state', () => {
      createController()
      const state = ref(controller)
      state.value.setTransform({ scale: 3 })
      expect(state.value.getTransform().scale).toBe(3)
    })
  })

  describe('destruction', () => {
    it('should restore the original viewport styles', () => {
      viewport.style.overflow = 'auto'
      viewport.style.touchAction = 'pan-y'
      viewport.style.userSelect = 'text'
      createController()
      controller.destroy()
      expect(viewport.style.overflow).toBe('auto')
      expect(viewport.style.touchAction).toBe('pan-y')
      expect(viewport.style.userSelect).toBe('text')
    })
    it('should restore the original element styles', () => {
      element.style.transform = 'rotate(15deg)'
      element.style.transformOrigin = 'left top'
      createController()
      controller.destroy()
      expect(element.style.transform).toBe('rotate(15deg)')
      expect(element.style.transformOrigin).toBe('left top')
    })
    it('should stop handling wheel events after destruction', () => {
      createController()
      controller.destroy()
      const event = wheel(-100)
      expect(controller.getTransform().scale).toBe(1)
      expect(event.defaultPrevented).toBe(false)
    })
    it('should stop handling pointer events after destruction', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      controller.destroy()
      const transform = controller.getTransform()
      await user.pointer([
        { target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseLeft>]' },
        { target: viewport, coords: { x: 180, y: 120 } },
        { keys: '[/MouseLeft]' }
      ])
      expect(controller.getTransform()).toEqual(transform)
    })
    it('should release captured pointers when destroyed', async () => {
      createController()
      controller.setTransform({ scale: 3 })
      let pointerId
      viewport.addEventListener('pointerdown', event => {
        pointerId = event.pointerId
      }, { once: true })
      await user.pointer({ target: viewport, coords: { x: 150, y: 100 }, keys: '[MouseLeft>]' })
      await user.pointer({ target: viewport, coords: { x: 180, y: 120 } })
      expect(viewport.hasPointerCapture(pointerId)).toBe(true)
      controller.destroy()
      expect(viewport.hasPointerCapture(pointerId)).toBe(false)
      await user.pointer('[/MouseLeft]')
    })
    it('should ignore transform updates after destruction', () => {
      createController()
      controller.destroy()
      controller.setTransform({ scale: 3 })
      expect(controller.getTransform().scale).toBe(1)
      expect(element.style.transform).toBe('')
    })
    it('should ignore reset after destruction', () => {
      createController()
      controller.setTransform({ scale: 3 })
      controller.destroy()
      controller.reset()
      expect(controller.getTransform().scale).toBe(3)
      expect(element.style.transform).toBe('')
    })
    it('should support multiple destroy calls', () => {
      createController()
      controller.destroy()
      expect(() => controller.destroy()).not.toThrow()
    })
  })
})
