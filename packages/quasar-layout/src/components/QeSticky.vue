<template>
  <div
    ref="element"
    v-show="sticky.visible"
    class="qe-sticky"
    :class="[{ 'qe-sticky--unclipped': !clip }, presentation.class]"
    :style="[filterStyle(presentation.style), stickyStyle, geometryStyle]"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointerdown.capture="onPointerDown"
    @focusin="layout.focus(path)"
    @pointerup.capture="onPointerRelease"
    @pointercancel.capture="onPointerCancel"
    @lostpointercapture.capture="onLostPointerCapture"
  >
    <!-- Drag handle -->
    <button
      v-if="draggable"
      ref="handle"
      type="button"
      :aria-label="t('QeSticky.move', 'Move sticky')"
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
      class="qe-drag-handle"
      :class="{ 'qe-dragging': dragging, 'qe-drag-handle--hidden': !handleVisible && !dragging }"
      @keydown="onHandleKeyDown"
      v-on="handlers"
    />
    <!-- Content -->
    <slot>
      <component
        :is="sticky.component"
        v-bind="sticky.props"
      />
    </slot>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { has } from '@kalisio/common-core/predicates'
import { useI18n } from 'vue-i18n'
import { filterStyle } from '../utilities/presentation.js'
import { getLayout } from '../runtime/layout.js'
import { useFloatingFrame } from '../composables/use-floating-frame.js'
import { useStickyDragHandle } from '../composables/use-sticky-drag-handle.js'

// Data
const { t } = useI18n({ useScope: 'global' })
const layout = getLayout()
const element = ref(null)
const handle = ref(null)

// Props
const props = defineProps({
  sticky: {
    type: Object,
    required: true
  },
  path: {
    type: String,
    default: null
  },
  clip: {
    type: Boolean,
    default: true
  }
})

// Computed
const presentation = computed(() => layout.getPresentation(props.sticky))
const path = computed(() => props.path ?? `page.stickies.${props.sticky.id}`)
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
const { dragging, handlers, geometryStyle, moveBy } = useFloatingFrame(element, presentation, draggable, {
  layoutElement: computed(() => props.sticky),
  path
})
const {
  visible: handleVisible,
  onPointerEnter,
  onPointerLeave,
  onPointerDown: pressHandle,
  onPointerRelease,
  onPointerCancel,
  onLostPointerCapture
} = useStickyDragHandle(presentation, draggable)
const movement = {
  ArrowLeft: [-10, 0],
  ArrowRight: [10, 0],
  ArrowUp: [0, -10],
  ArrowDown: [0, 10]
}

function onPointerDown (event) {
  layout.focus(path.value)
  pressHandle(event, event.target === handle.value)
}

function onHandleKeyDown (event) {
  if (!has.key(movement, event.key)) return
  event.preventDefault()
  layout.focus(path.value)
  moveBy(...movement[event.key])
}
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

/* Let hosted popups such as FAB actions extend past the sticky box. */
.qe-sticky--unclipped {
  overflow: visible;
}

.qe-sticky > .qe-drag-handle {
  margin-bottom: 4px;
}
</style>
