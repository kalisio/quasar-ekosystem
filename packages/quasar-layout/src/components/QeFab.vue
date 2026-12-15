<template>
  <qe-sticky
    ref="frame"
    class="qe-fab"
    :sticky="fab"
    :path="`page.fabs.${fab.id}`"
    :clip="false"
  >
    <!-- Configured props come last so that they can force a direction or an alignment. -->
    <component
      :is="fab.component"
      :direction="placement.direction"
      :vertical-actions-align="placement.align"
      v-bind="fab.props"
    />
  </qe-sticky>
</template>

<script setup>
import { computed, inject, ref, shallowRef, watch } from 'vue'
import { is } from '@kalisio/common-core/predicates'
import { getLayout } from '../runtime/layout.js'
import { provideFab } from '../runtime/fab.js'
import { WORKSPACE_KEY } from '../composables/use-workspace.js'
import QeSticky from './QeSticky.vue'

// Data
const layout = getLayout()
const workspace = inject(WORKSPACE_KEY)
const frame = ref(null)
const element = computed(() => frame.value?.$el ?? null)
// Center of the frame relative to the workspace content, from 0 to 1 on each axis.
const center = shallowRef({ x: 1, y: 1 })
provideFab({ element })

// Props
const props = defineProps({
  fab: {
    type: Object,
    required: true
  }
})

// Computed
const orientation = computed(() => {
  return layout.getPresentation(props.fab).orientation === 'horizontal' ? 'horizontal' : 'vertical'
})
const placement = computed(() => {
  const { x, y } = center.value
  if (orientation.value === 'horizontal') {
    return { direction: x < 0.5 ? 'right' : 'left', align: 'center' }
  }
  let align = 'center'
  if (x < 1 / 3) align = 'left'
  else if (x > 2 / 3) align = 'right'
  return { direction: y < 0.5 ? 'down' : 'up', align }
})

// Watch
watch(element, (target, previous, onCleanup) => {
  if (!target) return
  measure()
  // Dragging and presentation changes move the frame through its inline style.
  const positionObserver = is.function(globalThis.MutationObserver) ? new globalThis.MutationObserver(measure) : null
  positionObserver?.observe(target, { attributes: true, attributeFilter: ['style'] })
  const sizeObserver = is.function(globalThis.ResizeObserver) ? new globalThis.ResizeObserver(measure) : null
  sizeObserver?.observe(target)
  onCleanup(() => {
    positionObserver?.disconnect()
    sizeObserver?.disconnect()
  })
}, { flush: 'post' })
watch(() => workspace.contentBounds.value, measure, { flush: 'post' })

// Functions
function measure () {
  const target = element.value
  const content = workspace.content.value
  if (!target || !content || is.emptyArray([...target.getClientRects()])) return
  const rect = target.getBoundingClientRect()
  const bounds = content.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return
  const x = (rect.left + rect.width / 2 - bounds.left) / bounds.width
  const y = (rect.top + rect.height / 2 - bounds.top) / bounds.height
  if (x !== center.value.x || y !== center.value.y) center.value = { x, y }
}
</script>
