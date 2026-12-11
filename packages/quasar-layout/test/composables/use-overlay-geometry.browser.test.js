import { createApp, h, ref, provide, nextTick } from 'vue'
import { useWorkspace, WORKSPACE_KEY } from '../../src/composables/use-workspace.js'
import { useOverlayGeometry } from '../../src/composables/use-overlay-geometry.js'

describe('useOverlayGeometry', () => {
  let app, host, workspace, content, element, handle
  let presentation, enabled, resizeOptions, visible, width, height
  let overlay, rendered, elementKey, resizeHandles

  function getGeometry () {
    const rect = element.value.getBoundingClientRect()
    const bounds = content.value.getBoundingClientRect()
    return {
      x: rect.left - bounds.left,
      y: rect.top - bounds.top,
      width: rect.width,
      height: rect.height
    }
  }

  function setupHandle (target, handlers) {
    let capturedPointer = null
    vi.spyOn(target, 'setPointerCapture').mockImplementation(pointerId => {
      capturedPointer = pointerId
    })
    vi.spyOn(target, 'hasPointerCapture').mockImplementation(pointerId => {
      return capturedPointer === pointerId
    })
    vi.spyOn(target, 'releasePointerCapture').mockImplementation(pointerId => {
      if (capturedPointer === pointerId) capturedPointer = null
    })
    Object.entries(handlers).forEach(([event, handler]) => {
      target.addEventListener(event, handler)
    })
  }

  function dispatch (type, options = {}, target = handle) {
    target.dispatchEvent(new globalThis.PointerEvent(type, {
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      clientX: 100,
      clientY: 100,
      ...options
    }))
  }

  function dispatchResize (direction, type, options = {}) {
    dispatch(type, options, resizeHandles[direction])
  }

  async function drag (dx, dy) {
    dispatch('pointerdown')
    dispatch('pointermove', {
      clientX: 100 + dx,
      clientY: 100 + dy
    })
    await nextTick()
    dispatch('pointerup')
    await nextTick()
  }

  async function resize (direction, dx, dy) {
    dispatchResize(direction, 'pointerdown')
    dispatchResize(direction, 'pointermove', {
      clientX: 100 + dx,
      clientY: 100 + dy
    })
    await nextTick()
    dispatchResize(direction, 'pointerup')
    await nextTick()
  }

  async function enableResize (options = {}) {
    resizeOptions.value = options
    await nextTick()
  }

  function resizeWorkspace (width, height) {
    workspace.value.style.width = `${width}px`
    workspace.value.style.height = `${height}px`
  }

  beforeEach(async () => {
    host = document.createElement('div')
    document.body.appendChild(host)
    workspace = ref(null)
    content = ref(null)
    element = ref(null)
    presentation = ref({})
    enabled = ref(true)
    resizeOptions = ref(null)
    visible = ref(true)
    rendered = ref(true)
    elementKey = ref(0)
    width = ref('100px')
    height = ref('80px')
    resizeHandles = {}

    const Overlay = {
      setup () {
        overlay = useOverlayGeometry(element, presentation, enabled, { resizeOptions })
        return () => rendered.value
          ? h('div', {
            key: elementKey.value,
            ref: element,
            style: {
              position: 'absolute',
              boxSizing: 'border-box',
              right: '20px',
              bottom: '20px',
              width: width.value,
              height: height.value,
              maxWidth: '100%',
              maxHeight: '100%',
              display: visible.value ? 'block' : 'none',
              ...overlay.geometryStyle.value
            }
          }, [
            h('div', { class: 'drag-handle' }),
            ...Object.keys(overlay.resizeHandlers).map(direction => {
              return h('div', {
                'data-direction': direction
              })
            })
          ])
          : null
      }
    }

    app = createApp({
      setup () {
        provide(WORKSPACE_KEY, useWorkspace(workspace, content, () => []))
        return () => h('div', {
          ref: workspace,
          style: {
            position: 'relative',
            width: '400px',
            height: '300px',
            overflow: 'hidden'
          }
        }, [
          h('div', {
            ref: content,
            style: {
              position: 'absolute',
              inset: '0'
            }
          }),
          h(Overlay)
        ])
      }
    })

    app.mount(host)
    await nextTick()
    await new Promise(resolve => globalThis.requestAnimationFrame(resolve))
    handle = element.value.querySelector('.drag-handle')
    setupHandle(handle, overlay.handlers)
    Object.entries(overlay.resizeHandlers).forEach(([direction, handlers]) => {
      const target = element.value.querySelector(`[data-direction="${direction}"]`)
      resizeHandles[direction] = target
      setupHandle(target, handlers)
    })
  })

  afterEach(() => {
    app.unmount()
    host.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe('initial geometry', () => {
    it('preserves initial CSS positioning', () => {
      expect(overlay.geometryStyle.value).toEqual({})
      expect(overlay.effectiveGeometry.value).toBeNull()
      expect(getGeometry()).toEqual({
        x: 280, y: 200, width: 100, height: 80
      })
    })
    it('preserves initial positioning below the drag threshold', async () => {
      await drag(1, 1)
      expect(overlay.geometryStyle.value).toEqual({})
      expect(overlay.effectiveGeometry.value).toBeNull()
      expect(getGeometry()).toEqual({
        x: 280, y: 200, width: 100, height: 80
      })
    })
  })

  describe('movement', () => {
    it('moves an overlay relative to its initial position', async () => {
      await drag(-50, -40)
      expect(getGeometry()).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
    it('constrains movement to the top left corner', async () => {
      await drag(-1000, -1000)
      expect(getGeometry()).toEqual({
        x: 0, y: 0, width: 100, height: 80
      })
    })
    it('constrains movement to the bottom right corner', async () => {
      await drag(1000, 1000)
      expect(getGeometry()).toEqual({
        x: 300, y: 220, width: 100, height: 80
      })
    })
    it('supports consecutive movements', async () => {
      await drag(-50, -40)
      await drag(-30, -20)
      expect(getGeometry()).toEqual({
        x: 200, y: 140, width: 100, height: 80
      })
    })
    it('does not override configured dimensions', async () => {
      await drag(-50, -40)
      expect(overlay.geometryStyle.value).not.toHaveProperty('width')
      expect(overlay.geometryStyle.value).not.toHaveProperty('height')
    })
    it('exposes effective geometry after movement', async () => {
      await drag(-50, -40)
      expect(overlay.effectiveGeometry.value).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
  })

  describe('workspace resizing', () => {
    it('constrains geometry when the workspace shrinks', async () => {
      await drag(-50, -40)
      resizeWorkspace(200, 150)
      await expect.poll(getGeometry).toEqual({
        x: 100, y: 70, width: 100, height: 80
      })
    })
    it('restores geometry when the workspace expands', async () => {
      await drag(-50, -40)
      resizeWorkspace(200, 150)
      await expect.poll(getGeometry).toEqual({
        x: 100, y: 70, width: 100, height: 80
      })
      resizeWorkspace(400, 300)
      await expect.poll(getGeometry).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
    it('handles a workspace smaller than the overlay', async () => {
      await drag(-50, -40)
      resizeWorkspace(50, 40)
      await expect.poll(getGeometry).toEqual({
        x: 0, y: 0, width: 50, height: 40
      })
    })
    it('restores dimensions after a workspace expands', async () => {
      await drag(-50, -40)
      resizeWorkspace(50, 40)
      await expect.poll(getGeometry).toEqual({
        x: 0, y: 0, width: 50, height: 40
      })
      resizeWorkspace(400, 300)
      await expect.poll(getGeometry).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
    it('preserves percentage dimensions after movement', async () => {
      width.value = '40%'
      await nextTick()
      await drag(-70, -40)
      expect(getGeometry()).toEqual({
        x: 150, y: 160, width: 160, height: 80
      })
      resizeWorkspace(200, 300)
      await expect.poll(getGeometry).toEqual({
        x: 120, y: 160, width: 80, height: 80
      })
      resizeWorkspace(400, 300)
      await expect.poll(getGeometry).toEqual({
        x: 150, y: 160, width: 160, height: 80
      })
    })
  })

  describe('overlay resizing', () => {
    it('constrains position when the overlay grows', async () => {
      await drag(-50, -40)
      width.value = '300px'
      height.value = '200px'
      await expect.poll(getGeometry).toEqual({
        x: 100, y: 100, width: 300, height: 200
      })
    })
    it('restores position when the overlay shrinks', async () => {
      await drag(-50, -40)
      width.value = '300px'
      height.value = '200px'
      await expect.poll(getGeometry).toEqual({
        x: 100, y: 100, width: 300, height: 200
      })
      width.value = '100px'
      height.value = '80px'
      await expect.poll(getGeometry).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
  })

  describe('visibility', () => {
    it('preserves geometry when the overlay is hidden', async () => {
      await drag(-50, -40)
      visible.value = false
      await nextTick()
      expect(overlay.effectiveGeometry.value).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
    it('restores geometry when the overlay is shown again', async () => {
      await drag(-50, -40)
      visible.value = false
      await nextTick()
      visible.value = true
      await nextTick()
      expect(getGeometry()).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
    it('ignores resize notifications while hidden', async () => {
      await drag(-50, -40)
      const getClientRects = vi.spyOn(element.value, 'getClientRects')
      width.value = '120px'
      await expect.poll(() => overlay.effectiveGeometry.value.width).toBe(120)
      getClientRects.mockClear()
      visible.value = false
      await nextTick()
      await expect.poll(() => getClientRects.mock.calls.length).toBeGreaterThan(0)
      expect(overlay.effectiveGeometry.value).toEqual({
        x: 230, y: 160, width: 120, height: 80
      })
    })
  })

  describe('presentation', () => {
    it('resets geometry when presentation changes', async () => {
      await drag(-50, -40)
      presentation.value = { type: 'floating' }
      await nextTick()
      expect(overlay.geometryStyle.value).toEqual({})
      expect(overlay.effectiveGeometry.value).toBeNull()
      expect(getGeometry()).toEqual({
        x: 280, y: 200, width: 100, height: 80
      })
    })
    it('stops dragging when presentation changes', async () => {
      dispatch('pointerdown')
      dispatch('pointermove', { clientX: 50 })
      expect(overlay.dragging.value).toBe(true)
      presentation.value = { type: 'floating' }
      await nextTick()
      expect(overlay.dragging.value).toBe(false)
      expect(handle.releasePointerCapture).toHaveBeenCalledWith(1)
      expect(overlay.effectiveGeometry.value).toBeNull()
    })
    it('stops dragging when disabled', async () => {
      dispatch('pointerdown')
      dispatch('pointermove', { clientX: 50 })
      expect(overlay.dragging.value).toBe(true)
      enabled.value = false
      await nextTick()
      expect(overlay.dragging.value).toBe(false)
      expect(handle.releasePointerCapture).toHaveBeenCalledWith(1)
    })
    it('supports dragging after being enabled again', async () => {
      enabled.value = false
      await nextTick()
      enabled.value = true
      await nextTick()
      await drag(-50, -40)
      expect(getGeometry()).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
  })

  describe('lifecycle', () => {
    it('disconnects the observer when the element is removed', async () => {
      const disconnect = vi.spyOn(globalThis.ResizeObserver.prototype, 'disconnect')
      rendered.value = false
      await nextTick()
      expect(element.value).toBeNull()
      expect(disconnect).toHaveBeenCalledTimes(1)
    })
    it('observes replacement elements', async () => {
      await drag(-50, -40)
      const previous = element.value
      const disconnect = vi.spyOn(globalThis.ResizeObserver.prototype, 'disconnect')
      elementKey.value++
      await nextTick()
      expect(element.value).not.toBe(previous)
      expect(disconnect).toHaveBeenCalledTimes(1)
      width.value = '300px'
      height.value = '200px'
      await expect.poll(getGeometry).toEqual({
        x: 100, y: 100, width: 300, height: 200
      })
      width.value = '100px'
      height.value = '80px'
      await expect.poll(getGeometry).toEqual({
        x: 230, y: 160, width: 100, height: 80
      })
    })
    it('measures replacement elements without ResizeObserver', async () => {
      await drag(-50, -40)
      vi.stubGlobal('ResizeObserver', undefined)
      width.value = '300px'
      height.value = '200px'
      elementKey.value++
      await nextTick()
      expect(overlay.effectiveGeometry.value).toEqual({
        x: 100, y: 100, width: 300, height: 200
      })
      expect(getGeometry()).toEqual({
        x: 100, y: 100, width: 300, height: 200
      })
    })
  })

  describe('interactive resizing', () => {
    it('ignores resize interactions when disabled', async () => {
      await resize('top-left', -50, -40)
      expect(overlay.resizing.value).toBe(false)
      expect(overlay.effectiveGeometry.value).toBeNull()
      expect(overlay.geometryStyle.value).toEqual({})
      expect(resizeHandles['top-left'].setPointerCapture).not.toHaveBeenCalled()
    })
    it('preserves percentage height when resizing horizontally', async () => {
      await enableResize()
      width.value = '40%'
      height.value = '40%'
      await nextTick()
      await resize('right', -40, 0)
      expect(overlay.geometryStyle.value.width).toBe('120px')
      expect(overlay.geometryStyle.value).not.toHaveProperty('height')
      expect(getGeometry()).toEqual({
        x: 220, y: 160, width: 120, height: 120
      })
      resizeWorkspace(500, 400)
      await expect.poll(getGeometry).toEqual({
        x: 220, y: 160, width: 120, height: 160
      })
    })
    it('preserves percentage width when resizing vertically', async () => {
      await enableResize()
      width.value = '40%'
      height.value = '40%'
      await nextTick()
      await resize('bottom', 0, -40)
      expect(overlay.geometryStyle.value.height).toBe('80px')
      expect(overlay.geometryStyle.value).not.toHaveProperty('width')
      expect(getGeometry()).toEqual({
        x: 220, y: 160, width: 160, height: 80
      })
      resizeWorkspace(500, 400)
      await expect.poll(getGeometry).toEqual({
        x: 220, y: 160, width: 200, height: 80
      })
    })
    it('overrides both dimensions when resizing a corner', async () => {
      await enableResize()
      await resize('top-left', -50, -40)
      expect(overlay.geometryStyle.value.width).toBe('150px')
      expect(overlay.geometryStyle.value.height).toBe('120px')
      expect(getGeometry()).toEqual({
        x: 230, y: 160, width: 150, height: 120
      })
      expect(overlay.effectiveGeometry.value).toEqual(getGeometry())
    })
    it('preserves opposite edges when enforcing minimum dimensions', async () => {
      await enableResize({
        minWidth: 60,
        minHeight: 50
      })
      await resize('top-left', 90, 70)
      expect(getGeometry()).toEqual({
        x: 320, y: 230, width: 60, height: 50
      })
    })
    it('constrains resizing to the workspace bounds', async () => {
      await enableResize()
      await resize('bottom-right', 1000, 1000)
      expect(getGeometry()).toEqual({
        x: 280, y: 200, width: 120, height: 100
      })
    })
    it('preserves previously overridden dimensions when resizing another axis', async () => {
      await enableResize()
      await resize('left', -50, 0)
      expect(overlay.geometryStyle.value.width).toBe('150px')
      expect(overlay.geometryStyle.value).not.toHaveProperty('height')
      await resize('top', 0, -40)
      expect(overlay.geometryStyle.value.width).toBe('150px')
      expect(overlay.geometryStyle.value.height).toBe('120px')
      expect(getGeometry()).toEqual({
        x: 230, y: 160, width: 150, height: 120
      })
    })
    it('restores resized geometry when the workspace expands again', async () => {
      await enableResize()
      await resize('top-left', -50, -40)
      resizeWorkspace(200, 150)
      await expect.poll(getGeometry).toEqual({
        x: 50, y: 30, width: 150, height: 120
      })
      resizeWorkspace(50, 40)
      await expect.poll(getGeometry).toEqual({
        x: 0, y: 0, width: 50, height: 40
      })
      resizeWorkspace(400, 300)
      await expect.poll(getGeometry).toEqual({
        x: 230, y: 160, width: 150, height: 120
      })
    })
  })

  describe('combined interactions', () => {
    it('preserves resized dimensions when dragging', async () => {
      await enableResize()
      await resize('top-left', -50, -40)
      await drag(-50, -40)
      expect(getGeometry()).toEqual({
        x: 180, y: 120, width: 150, height: 120
      })
      expect(overlay.geometryStyle.value.width).toBe('150px')
      expect(overlay.geometryStyle.value.height).toBe('120px')
    })
    it('resizes relative to a previously dragged position', async () => {
      await enableResize()
      await drag(-50, -40)
      await resize('right', 40, 0)
      expect(getGeometry()).toEqual({
        x: 230, y: 160, width: 140, height: 80
      })
    })
    it('stops a pending drag when starting a resize', async () => {
      await enableResize()
      dispatch('pointerdown')
      expect(handle.hasPointerCapture(1)).toBe(true)
      expect(overlay.dragging.value).toBe(false)
      dispatchResize('left', 'pointerdown')
      expect(handle.hasPointerCapture(1)).toBe(false)
      expect(resizeHandles.left.hasPointerCapture(1)).toBe(true)
      dispatch('pointermove', { clientX: 50 })
      expect(overlay.dragging.value).toBe(false)
      expect(overlay.effectiveGeometry.value).toBeNull()
      dispatchResize('left', 'pointerup')
    })
    it('stops a pending resize when starting a drag', async () => {
      await enableResize()
      dispatchResize('left', 'pointerdown')
      expect(resizeHandles.left.hasPointerCapture(1)).toBe(true)
      expect(overlay.resizing.value).toBe(false)
      dispatch('pointerdown')
      expect(resizeHandles.left.hasPointerCapture(1)).toBe(false)
      expect(handle.hasPointerCapture(1)).toBe(true)
      dispatchResize('left', 'pointermove', { clientX: 50 })
      expect(overlay.resizing.value).toBe(false)
      expect(overlay.effectiveGeometry.value).toBeNull()
      dispatch('pointerup')
    })
    it('stops active dragging when starting a resize', async () => {
      await enableResize()
      dispatch('pointerdown')
      dispatch('pointermove', { clientX: 50, clientY: 60 })
      await nextTick()
      expect(overlay.dragging.value).toBe(true)
      dispatchResize('left', 'pointerdown')
      expect(overlay.dragging.value).toBe(false)
      expect(handle.releasePointerCapture).toHaveBeenCalledWith(1)
      dispatchResize('left', 'pointermove', { clientX: 50 })
      await nextTick()
      expect(overlay.resizing.value).toBe(true)
      expect(getGeometry()).toEqual({
        x: 180, y: 160, width: 150, height: 80
      })
      dispatchResize('left', 'pointerup')
      expect(overlay.resizing.value).toBe(false)
    })
    it('stops active resizing when starting a drag', async () => {
      await enableResize()
      dispatchResize('top-left', 'pointerdown')
      dispatchResize('top-left', 'pointermove', {
        clientX: 50,
        clientY: 60
      })
      await nextTick()
      expect(overlay.resizing.value).toBe(true)
      dispatch('pointerdown')
      expect(overlay.resizing.value).toBe(false)
      expect(resizeHandles['top-left'].releasePointerCapture)
        .toHaveBeenCalledWith(1)
      dispatch('pointermove', { clientX: 50, clientY: 60 })
      await nextTick()
      expect(overlay.dragging.value).toBe(true)
      expect(getGeometry()).toEqual({
        x: 180, y: 120, width: 150, height: 120
      })
      dispatch('pointerup')
      expect(overlay.dragging.value).toBe(false)
    })
    it('does not interrupt dragging when resizing is disabled', () => {
      dispatch('pointerdown')
      dispatch('pointermove', { clientX: 50 })
      expect(overlay.dragging.value).toBe(true)
      dispatchResize('left', 'pointerdown')
      expect(overlay.dragging.value).toBe(true)
      expect(handle.hasPointerCapture(1)).toBe(true)
      expect(resizeHandles.left.setPointerCapture).not.toHaveBeenCalled()
      dispatch('pointerup')
    })
    it('does not interrupt resizing when dragging is disabled', async () => {
      await enableResize()
      enabled.value = false
      await nextTick()
      dispatchResize('left', 'pointerdown')
      dispatchResize('left', 'pointermove', { clientX: 50 })
      expect(overlay.resizing.value).toBe(true)
      dispatch('pointerdown')
      expect(overlay.resizing.value).toBe(true)
      expect(resizeHandles.left.hasPointerCapture(1)).toBe(true)
      expect(handle.setPointerCapture).not.toHaveBeenCalled()
      dispatchResize('left', 'pointerup')
    })
    it('does not interrupt an interaction for an invalid pointer', async () => {
      await enableResize()
      dispatch('pointerdown')
      dispatch('pointermove', { clientX: 50 })
      expect(overlay.dragging.value).toBe(true)
      dispatchResize('left', 'pointerdown', { isPrimary: false })
      expect(overlay.dragging.value).toBe(true)
      dispatchResize('left', 'pointerdown', { button: 2 })
      expect(overlay.dragging.value).toBe(true)
      expect(resizeHandles.left.setPointerCapture).not.toHaveBeenCalled()
      expect(handle.hasPointerCapture(1)).toBe(true)
      dispatch('pointerup')
    })
  })

  describe('resize lifecycle', () => {
    it('resets resized geometry when presentation changes', async () => {
      await enableResize()
      dispatchResize('top-left', 'pointerdown')
      dispatchResize('top-left', 'pointermove', {
        clientX: 50,
        clientY: 60
      })
      await nextTick()
      expect(overlay.resizing.value).toBe(true)
      presentation.value = { type: 'floating' }
      await nextTick()
      expect(overlay.resizing.value).toBe(false)
      expect(resizeHandles['top-left'].releasePointerCapture)
        .toHaveBeenCalledWith(1)
      expect(overlay.effectiveGeometry.value).toBeNull()
      expect(overlay.geometryStyle.value).toEqual({})
      expect(getGeometry()).toEqual({
        x: 280, y: 200, width: 100, height: 80
      })
    })
    it('stops resizing when disabled', async () => {
      await enableResize()
      dispatchResize('left', 'pointerdown')
      dispatchResize('left', 'pointermove', { clientX: 50 })
      await nextTick()
      expect(overlay.resizing.value).toBe(true)
      resizeOptions.value = null
      await nextTick()
      expect(overlay.resizing.value).toBe(false)
      expect(resizeHandles.left.releasePointerCapture)
        .toHaveBeenCalledWith(1)
      expect(getGeometry()).toEqual({
        x: 230, y: 200, width: 150, height: 80
      })
    })
    it('supports resizing after being enabled again', async () => {
      await enableResize()
      await resize('left', -50, 0)
      resizeOptions.value = null
      await nextTick()
      await enableResize()
      await resize('top', 0, -40)
      expect(getGeometry()).toEqual({
        x: 230, y: 160, width: 150, height: 120
      })
    })
    it('stops resizing when the element is removed', async () => {
      await enableResize()
      dispatchResize('left', 'pointerdown')
      dispatchResize('left', 'pointermove', { clientX: 50 })
      expect(overlay.resizing.value).toBe(true)
      rendered.value = false
      await nextTick()
      expect(element.value).toBeNull()
      expect(overlay.resizing.value).toBe(false)
      expect(resizeHandles.left.releasePointerCapture)
        .toHaveBeenCalledWith(1)
    })
  })
})
