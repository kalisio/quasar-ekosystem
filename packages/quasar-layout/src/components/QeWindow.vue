<template>
  <div
    ref="element"
    v-show="window.visible"
    class="qe-window"
    :style="[windowStyle, geometryStyle, { zIndex: window.zIndex }]"
    @pointerdown.capture="layout.focus(`page.windows.${window.id}`)"
  >
    <!-- Drag handle -->
    <div
      v-if="draggable"
      class="qe-drag-handle"
      :class="{ 'qe-dragging': dragging }"
      v-on="handlers"
    />
    <!-- Tabs -->
    <q-tabs
      v-if="window.widgets.length > 1"
      class="qe-window-tabs"
      :model-value="window.current"
      @update:model-value="setCurrent"
    >
      <q-tab
        v-for="widget in window.widgets"
        :key="widget.id"
        :name="widget.id"
        :label="widget.label ?? widget.id"
        :icon="widget.icon"
      />
    </q-tabs>
    <!-- Widgets -->
    <q-tab-panels
      keep-alive
      class="qe-window-panels"
      :model-value="window.current"
    >
      <q-tab-panel
        v-for="widget in window.widgets"
        :key="widget.id"
        :name="widget.id"
        class="qe-window-widget"
      >
        <component
          :is="widget.component"
          v-bind="widget.props"
        />
      </q-tab-panel>
    </q-tab-panels>
    <!-- Resize handles -->
    <template v-if="resizable">
      <div
        v-for="(events, direction) in resizeHandlers"
        :key="direction"
        class="qe-resize-handle"
        :class="`qe-resize-${direction}`"
        v-on="events"
      />
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { QTabs, QTab, QTabPanels, QTabPanel } from 'quasar'
import { getLayout } from '../runtime/layout.js'
import { useOverlayGeometry } from '../composables/use-overlay-geometry.js'

// Data
const layout = getLayout()
const element = ref(null)

// Props
const props = defineProps({
  window: {
    type: Object,
    required: true
  }
})

// Computed
const presentation = computed(() => layout.getPresentation(props.window))
const floating = computed(() => {
  return (presentation.value.type ?? 'floating') === 'floating'
})
const draggable = computed(() => {
  return props.window.visible &&
    floating.value &&
    presentation.value.draggable === true
})
const resizable = computed(() => {
  return props.window.visible &&
    floating.value &&
    presentation.value.resizable === true
})
const resizeOptions = computed(() => {
  if (!resizable.value) return null
  return {
    minWidth: presentation.value.minWidth ?? 100,
    minHeight: presentation.value.minHeight ?? 80
  }
})
const windowStyle = computed(() => {
  const {
    type = 'floating',
    placement,
    width,
    height
  } = presentation.value
  switch (type) {
    case 'pane':
      return {
        gridArea: placement ?? 'left'
      }
    case 'bottom-sheet':
      return {
        ...overlayStyle(),
        bottom: 0,
        left: 0,
        right: 0,
        height: toCssSize(height ?? '50%')
      }
    case 'side-sheet':
      return {
        ...overlayStyle(),
        top: 0,
        bottom: 0,
        [placement ?? 'right']: 0,
        width: toCssSize(width ?? '40%')
      }
    default:
      return {
        ...overlayStyle(),
        top: 0,
        [placement ?? 'right']: 0,
        width: toCssSize(width ?? 400),
        height: toCssSize(height ?? 500)
      }
  }
})
const {
  dragging,
  handlers,
  resizeHandlers,
  geometryStyle
} = useOverlayGeometry(element, presentation, draggable, resizeOptions)

// Functions
function overlayStyle () {
  return {
    position: 'absolute',
    gridArea: 'content',
    maxWidth: '100%',
    maxHeight: '100%'
  }
}

function toCssSize (size) {
  return typeof size === 'number' ? `${size}px` : size
}

function setCurrent (current) {
  layout.setCurrent(props.window.id, current)
}
</script>

<style scoped>
.qe-window {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.qe-window-tabs {
  flex: 0 0 auto;
  min-width: 0;
}

.qe-window-panels {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.qe-window-widget {
  padding: 0;
}
</style>