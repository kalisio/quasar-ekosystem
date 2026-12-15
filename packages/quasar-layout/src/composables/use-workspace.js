import { shallowRef, computed, readonly, watch } from 'vue'
import { is } from '@kalisio/common-core/predicates'

export const WORKSPACE_KEY = Symbol('workspace')

function updateBounds (element, bounds) {
  const { width, height } = element
    ? element.getBoundingClientRect()
    : { width: 0, height: 0 }
  if (width !== bounds.value.width || height !== bounds.value.height) {
    bounds.value = { width, height }
  }
}

function toCssSize (size) {
  return is.number(size) ? `${size}px` : size
}

function constrainTracks (first, last) {
  return [
    `min(${first}, calc(80% - min(${last}, 40%)))`,
    'minmax(0, 1fr)',
    `min(${last}, calc(80% - min(${first}, 40%)))`
  ].join(' ')
}

export function useWorkspace (workspace, content, getPanes) {
  const workspaceBounds = shallowRef({ width: 0, height: 0 })
  const contentBounds = shallowRef({ width: 0, height: 0 })

  const gridStyle = computed(() => {
    const panes = getPanes()
    const left = panes.find(pane => (pane.placement ?? 'left') === 'left')
    const right = panes.find(pane => pane.placement === 'right')
    const top = panes.find(pane => pane.placement === 'top')
    const bottom = panes.find(pane => pane.placement === 'bottom')
    return {
      gridTemplateColumns: constrainTracks(
        toCssSize(left ? left.width ?? 300 : 0),
        toCssSize(right ? right.width ?? 300 : 0)
      ),
      gridTemplateRows: constrainTracks(
        toCssSize(top ? top.height ?? 200 : 0),
        toCssSize(bottom ? bottom.height ?? 200 : 0)
      )
    }
  })

  watch([workspace, content], ([workspaceElement, contentElement], previous, onCleanup) => {
    function update () {
      updateBounds(workspaceElement, workspaceBounds)
      updateBounds(contentElement, contentBounds)
    }
    update()
    if (!is.function(globalThis.ResizeObserver)) return
    if (!workspaceElement && !contentElement) return
    const observer = new globalThis.ResizeObserver(update)
    if (workspaceElement) observer.observe(workspaceElement, { box: 'border-box' })
    if (contentElement) observer.observe(contentElement, { box: 'border-box' })
    onCleanup(() => observer.disconnect())
  }, { immediate: true, flush: 'post' })

  return {
    content: readonly(content),
    workspaceBounds: readonly(workspaceBounds),
    contentBounds: readonly(contentBounds),
    gridStyle
  }
}
