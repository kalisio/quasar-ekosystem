import { ref, effectScope, nextTick, isReadonly } from 'vue'
import { useWorkspace } from '../../src/composables/use-workspace.js'

describe('useWorkspace', () => {
  let scope, host, workspace, content, panes

  function createElement (width, height) {
    const element = document.createElement('div')
    element.style.width = `${width}px`
    element.style.height = `${height}px`
    host.appendChild(element)
    return element
  }

  function setup () {
    return scope.run(() => {
      return useWorkspace(workspace, content, () => panes.value)
    })
  }

  beforeEach(() => {
    scope = effectScope()
    host = document.createElement('div')
    document.body.appendChild(host)
    workspace = ref(null)
    content = ref(null)
    panes = ref([])
  })

  afterEach(() => {
    scope.stop()
    host.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe('bounds', () => {
    it('initializes empty bounds', () => {
      const { workspaceBounds, contentBounds } = setup()
      expect(workspaceBounds.value).toEqual({ width: 0, height: 0 })
      expect(contentBounds.value).toEqual({ width: 0, height: 0 })
    })
    it('exposes readonly bounds', () => {
      const { workspaceBounds, contentBounds } = setup()
      expect(isReadonly(workspaceBounds)).toBe(true)
      expect(isReadonly(contentBounds)).toBe(true)
    })
    it('measures existing elements', () => {
      workspace.value = createElement(800, 600)
      content.value = createElement(500, 400)
      const { workspaceBounds, contentBounds } = setup()
      expect(workspaceBounds.value).toEqual({ width: 800, height: 600 })
      expect(contentBounds.value).toEqual({ width: 500, height: 400 })
    })
    it('measures elements assigned after initialization', async () => {
      const { workspaceBounds, contentBounds } = setup()
      workspace.value = createElement(800, 600)
      content.value = createElement(500, 400)
      await nextTick()
      expect(workspaceBounds.value).toEqual({ width: 800, height: 600 })
      expect(contentBounds.value).toEqual({ width: 500, height: 400 })
    })
    it('observes workspace resizing', async () => {
      workspace.value = createElement(800, 600)
      const { workspaceBounds } = setup()
      workspace.value.style.width = '1000px'
      workspace.value.style.height = '700px'
      await expect.poll(() => workspaceBounds.value)
        .toEqual({ width: 1000, height: 700 })
    })
    it('observes content resizing', async () => {
      content.value = createElement(500, 400)
      const { contentBounds } = setup()
      content.value.style.width = '300px'
      content.value.style.height = '200px'
      await expect.poll(() => contentBounds.value)
        .toEqual({ width: 300, height: 200 })
    })
    it('observes replacement elements', async () => {
      workspace.value = createElement(800, 600)
      const { workspaceBounds } = setup()
      const previous = workspace.value
      workspace.value = createElement(400, 300)
      await nextTick()
      expect(workspaceBounds.value).toEqual({ width: 400, height: 300 })
      previous.style.width = '1200px'
      workspace.value.style.width = '450px'
      await expect.poll(() => workspaceBounds.value)
        .toEqual({ width: 450, height: 300 })
    })
    it('resets bounds when elements are removed', async () => {
      workspace.value = createElement(800, 600)
      content.value = createElement(500, 400)
      const { workspaceBounds, contentBounds } = setup()
      workspace.value = null
      content.value = null
      await nextTick()
      expect(workspaceBounds.value).toEqual({ width: 0, height: 0 })
      expect(contentBounds.value).toEqual({ width: 0, height: 0 })
    })
    it('disconnects the observer when elements change', async () => {
      const disconnect = vi.spyOn(globalThis.ResizeObserver.prototype, 'disconnect')
      workspace.value = createElement(800, 600)
      setup()
      workspace.value = createElement(400, 300)
      await nextTick()
      expect(disconnect).toHaveBeenCalledTimes(1)
    })
    it('disconnects the observer when the scope stops', () => {
      const disconnect = vi.spyOn(globalThis.ResizeObserver.prototype, 'disconnect')
      workspace.value = createElement(800, 600)
      setup()
      scope.stop()
      expect(disconnect).toHaveBeenCalledTimes(1)
    })
    it('measures elements without ResizeObserver', () => {
      vi.stubGlobal('ResizeObserver', undefined)
      workspace.value = createElement(800, 600)
      content.value = createElement(500, 400)
      const { workspaceBounds, contentBounds } = setup()
      expect(workspaceBounds.value).toEqual({ width: 800, height: 600 })
      expect(contentBounds.value).toEqual({ width: 500, height: 400 })
    })
  })

  describe('grid', () => {
    function setupGrid () {
      workspace.value = createElement(800, 600)
      workspace.value.style.display = 'grid'
      content.value = document.createElement('div')
      content.value.style.gridArea = '2 / 2'
      workspace.value.appendChild(content.value)
      return setup()
    }

    function applyGridStyle (gridStyle) {
      Object.assign(workspace.value.style, gridStyle.value)
    }

    it('allocates all available space without panes', () => {
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      const { width, height } = content.value.getBoundingClientRect()
      expect(width).toBe(800)
      expect(height).toBe(600)
    })
    it('allocates space for a left pane', () => {
      panes.value = [{ placement: 'left', width: 300 }]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBe(500)
    })
    it('allocates space for a right pane', () => {
      panes.value = [{ placement: 'right', width: 200 }]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBe(600)
    })
    it('allocates space for top and bottom panes', () => {
      panes.value = [
        { placement: 'top', height: 100 },
        { placement: 'bottom', height: 150 }
      ]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().height).toBe(350)
    })
    it('uses default pane dimensions', () => {
      panes.value = [
        {},
        { placement: 'top' }
      ]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      const { width, height } = content.value.getBoundingClientRect()
      expect(width).toBe(500)
      expect(height).toBe(400)
    })
    it('uses the default right pane width', () => {
      panes.value = [{ placement: 'right' }]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      const bounds = content.value.getBoundingClientRect()
      expect(bounds.width).toBe(500)
      expect(bounds.height).toBe(600)
      expect(bounds.left).toBe(workspace.value.getBoundingClientRect().left)
    })
    it('uses the default bottom pane height', () => {
      panes.value = [{ placement: 'bottom' }]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      const bounds = content.value.getBoundingClientRect()
      expect(bounds.width).toBe(800)
      expect(bounds.height).toBe(400)
      expect(bounds.top).toBe(workspace.value.getBoundingClientRect().top)
    })
    it('supports percentage dimensions', () => {
      panes.value = [{ placement: 'left', width: '25%' }]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBe(600)
    })
    it('constrains horizontal panes', () => {
      panes.value = [
        { placement: 'left', width: 400 },
        { placement: 'right', width: 500 }
      ]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBeCloseTo(160)
    })
    it('constrains vertical panes', () => {
      panes.value = [
        { placement: 'top', height: 400 },
        { placement: 'bottom', height: 500 }
      ]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().height).toBeCloseTo(120)
    })
    it('reacts to pane changes', () => {
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBe(800)
      panes.value = [{ placement: 'left', width: 300 }]
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBe(500)
      panes.value = []
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBe(800)
    })
    it('restores pane dimensions when available space increases', () => {
      panes.value = [
        { placement: 'left', width: 400 },
        { placement: 'right', width: 500 }
      ]
      const { gridStyle } = setupGrid()
      applyGridStyle(gridStyle)
      expect(content.value.getBoundingClientRect().width).toBeCloseTo(160)
      workspace.value.style.width = '1200px'
      expect(content.value.getBoundingClientRect().width).toBeCloseTo(300)
    })
  })
})
