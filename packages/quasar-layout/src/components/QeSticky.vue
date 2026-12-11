<template>
  <div
    ref="element"
    v-show="sticky.visible"
    class="qe-sticky"
    :class="presentation.class"
    :style="[visualStyle(presentation.style), stickyStyle, geometryStyle]"
    @pointerdown.capture="layout.focus(path)"
  >
    <!-- Drag handle -->
    <div
      v-if="draggable"
      class="qe-drag-handle"
      :class="{ 'qe-dragging': dragging }"
      v-on="handlers"
    />
    <!-- Content -->
    <component
      :is="sticky.component"
      v-bind="sticky.props"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { visualStyle } from '../utilities/presentation-style.js'
import { getLayout } from '../runtime/layout.js'
import { useOverlayGeometry } from '../composables/use-overlay-geometry.js'

// Data
const layout = getLayout()
const element = ref(null)

// Props
const props = defineProps({
  sticky: {
    type: Object,
    required: true
  }
})

// Computed
const presentation = computed(() => layout.getPresentation(props.sticky))
const path = computed(() => `page.stickies.${props.sticky.id}`)
const draggable = computed(() => {
  return props.sticky.visible && presentation.value.draggable === true
})
const stickyStyle = computed(() => {
  const {
    position = 'bottom-right',
    offset = [0, 0],
    expand = false
  } = presentation.value
  const x = `clamp(0px, ${offset[0]}px, 50%)`
  const y = `clamp(0px, ${offset[1]}px, 50%)`
  const maxWidth = `calc(100% - ${x} - ${x})`
  const maxHeight = `calc(100% - ${y} - ${y})`
  const style = {
    width: 'max-content',
    height: 'max-content',
    maxWidth,
    maxHeight
  }
  // Horizontal positioning
  if (position.includes('left')) {
    style.left = x
  } else if (position.includes('right')) {
    style.right = x
  } else {
    style.left = x
    style.right = x
    style.marginInline = 'auto'
    if (expand) style.width = maxWidth
  }
  // Vertical positioning
  if (position.includes('top')) {
    style.top = y
  } else if (position.includes('bottom')) {
    style.bottom = y
  } else {
    style.top = y
    style.bottom = y
    style.marginBlock = 'auto'
    if (expand) style.height = maxHeight
  }
  return style
})
const { dragging, handlers, geometryStyle } = useOverlayGeometry(element, presentation, draggable, {
  overlay: computed(() => props.sticky),
  path
})
</script>

<style scoped>
.qe-sticky {
  position: absolute;
  grid-area: content;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

:global(.qe-sticky:has(> .qe-window-dock:not(.qe-window-dock--hidden))) {
  display: flex;
  flex-direction: column;
}
</style>
