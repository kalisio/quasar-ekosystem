/* global ResizeObserver */
import { assert, is } from '@kalisio/common-core/predicates'
import { math } from '@kalisio/common-core/utilities'

const DRAG_THRESHOLD = 4
const WHEEL_LINE_HEIGHT = 16
const WHEEL_ZOOM_FACTOR = 0.002
const WHEEL_MAX_DELTA = 1000

export class PanZoom {
  #element
  #viewport
  #maxScale
  #onChange
  #observer
  #controller = new AbortController()
  #pointers = new Map()
  #transform = { x: 0, y: 0, scale: 1 }
  #restoreStyles

  constructor (element, options = {}) {
    assert.that(element, value => is.function(value?.getBoundingClientRect), 'element must be a DOM element')
    assert.that(options, is.plainObject, 'options must be a plain object')
    const { viewport = element.parentElement, maxScale = 8, onChange } = options
    assert.that(viewport, value => value && value !== element && value.contains(element), 'viewport must contain the element')
    assert.that(maxScale, value => is.number(value) && value >= 1, 'maxScale must be greater than or equal to 1')
    assert.that(onChange, value => value === undefined || is.function(value), 'onChange must be a function')
    this.#element = element
    this.#viewport = viewport
    this.#maxScale = maxScale
    this.#onChange = onChange
    // Preserve the original inline styles
    const viewportStyle = {
      overflow: viewport.style.overflow,
      touchAction: viewport.style.touchAction,
      userSelect: viewport.style.userSelect
    }
    const elementStyle = {
      transform: element.style.transform,
      transformOrigin: element.style.transformOrigin
    }
    this.#restoreStyles = () => {
      Object.assign(viewport.style, viewportStyle)
      Object.assign(element.style, elementStyle)
    }
    Object.assign(viewport.style, {
      overflow: 'hidden',
      touchAction: 'none',
      userSelect: 'none'
    })
    Object.assign(element.style, {
      transform: 'translate(0px, 0px) scale(1)',
      transformOrigin: 'center center'
    })
    // Register event listeners
    const { signal } = this.#controller
    viewport.addEventListener('wheel', event => this.#onWheel(event), { signal, passive: false })
    viewport.addEventListener('pointerdown', event => this.#onPointerDown(event), { signal })
    viewport.addEventListener('pointermove', event => this.#onPointerMove(event), { signal })
    viewport.addEventListener('pointerup', event => this.#onPointerEnd(event), { signal })
    viewport.addEventListener('pointercancel', event => this.#onPointerEnd(event), { signal })
    viewport.addEventListener('pointerleave', event => {
      if (!viewport.hasPointerCapture(event.pointerId)) {
        this.#onPointerEnd(event)
      }
    }, { signal })
    viewport.addEventListener('lostpointercapture', event => {
      // Ignore implicit capture transfers from child elements
      if (event.target === viewport) {
        this.#onPointerEnd(event)
      }
    }, { signal })
    viewport.addEventListener('dragstart', event => event.preventDefault(), { signal })
    // Keep the transform within bounds when dimensions change
    this.#observer = new ResizeObserver(() => {
      this.setTransform(this.#transform)
    })
    this.#observer.observe(viewport)
    this.#observer.observe(element)
    // Prevent reactive proxies from interfering with private fields
    Object.freeze(this)
  }

  getTransform () {
    return { ...this.#transform }
  }

  setTransform ({
    x = this.#transform.x,
    y = this.#transform.y,
    scale = this.#transform.scale
  } = {}) {
    if (this.#controller.signal.aborted) return
    assert.that(x, is.number, 'x must be a finite number')
    assert.that(y, is.number, 'y must be a finite number')
    assert.that(scale, is.positive, 'scale must be positive')
    scale = math.clamp(scale, 1, this.#maxScale)
    const position = this.#constrain(x, y, scale)
    x = position.x
    y = position.y
    const previous = this.#transform
    if (previous.x === x && previous.y === y && previous.scale === scale) return
    this.#transform = { x, y, scale }
    this.#element.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    this.#onChange?.(this.getTransform())
  }

  reset () {
    this.setTransform({ x: 0, y: 0, scale: 1 })
  }

  destroy () {
    if (this.#controller.signal.aborted) return
    this.#controller.abort()
    this.#observer.disconnect()
    for (const id of this.#pointers.keys()) {
      if (this.#viewport.hasPointerCapture(id)) {
        this.#viewport.releasePointerCapture(id)
      }
    }
    this.#pointers.clear()
    this.#restoreStyles()
  }

  #constrain (x, y, scale) {
    const viewport = this.#viewport.getBoundingClientRect()
    const element = this.#element.getBoundingClientRect()
    if (!viewport.width || !viewport.height || !element.width || !element.height) {
      return { x, y }
    }
    const current = this.#transform
    const ratio = scale / current.scale
    // Compute the untransformed center of the element
    const centerX = element.left + element.width / 2 - current.x
    const centerY = element.top + element.height / 2 - current.y
    // Compute the translation required to center the element
    const offsetX = viewport.left + viewport.width / 2 - centerX
    const offsetY = viewport.top + viewport.height / 2 - centerY
    // Center smaller elements and constrain larger ones within the viewport
    const limitX = Math.max(0, (element.width * ratio - viewport.width) / 2)
    const limitY = Math.max(0, (element.height * ratio - viewport.height) / 2)
    return {
      x: math.clamp(x, offsetX - limitX, offsetX + limitX),
      y: math.clamp(y, offsetY - limitY, offsetY + limitY)
    }
  }

  #zoom (scale, from, to = from) {
    const current = this.#transform
    scale = math.clamp(scale, 1, this.#maxScale)
    const ratio = scale / current.scale
    const element = this.#element.getBoundingClientRect()
    const centerX = element.left + element.width / 2
    const centerY = element.top + element.height / 2
    this.setTransform({
      x: current.x + to.x - from.x + (from.x - centerX) * (1 - ratio),
      y: current.y + to.y - from.y + (from.y - centerY) * (1 - ratio),
      scale
    })
  }

  #gesture () {
    const [first, second] = this.#pointers.values()
    if (!second) return { x: first.x, y: first.y, distance: 0 }
    return {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
      distance: Math.hypot(second.x - first.x, second.y - first.y)
    }
  }

  #onWheel (event) {
    let delta = event.deltaY
    // Normalize line-based and page-based wheel events
    if (event.deltaMode === 1) delta *= WHEEL_LINE_HEIGHT
    else if (event.deltaMode === 2) delta *= this.#viewport.clientHeight
    const factor = Math.exp(-math.clamp(delta, -WHEEL_MAX_DELTA, WHEEL_MAX_DELTA) * WHEEL_ZOOM_FACTOR)
    const scale = math.clamp(this.#transform.scale * factor, 1, this.#maxScale)
    const unchanged = scale === this.#transform.scale
    // Allow page scrolling at scale limits, but prevent browser zoom
    // caused by trackpad pinch gestures reported as ctrl + wheel
    if (unchanged && !event.ctrlKey) return
    event.preventDefault()
    if (unchanged) return
    this.#zoom(scale, {
      x: event.clientX,
      y: event.clientY
    })
  }

  #onPointerDown (event) {
    if (event.button !== 0 || this.#pointers.size >= 2) return
    this.#pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      dragging: false
    })
    // Start the gesture immediately when two pointers are active
    if (this.#pointers.size === 2) {
      for (const [id, pointer] of this.#pointers) {
        pointer.dragging = true
        this.#viewport.setPointerCapture(id)
      }
    }
  }

  #onPointerMove (event) {
    const pointer = this.#pointers.get(event.pointerId)
    if (!pointer) return
    if (!pointer.dragging) {
      // Preserve clicks until an actual drag starts
      if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < DRAG_THRESHOLD) return
      pointer.dragging = true
      this.#viewport.setPointerCapture(event.pointerId)
    }
    const previous = this.#gesture()
    pointer.x = event.clientX
    pointer.y = event.clientY
    const current = this.#gesture()
    const factor = previous.distance > 0
      ? current.distance / previous.distance
      : 1
    this.#zoom(this.#transform.scale * factor, previous, current)
  }

  #onPointerEnd (event) {
    this.#pointers.delete(event.pointerId)
  }
}
