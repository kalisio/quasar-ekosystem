<template>
  <div
    v-show="!hidden"
    class="qe-window-dock"
    :style="{ '--qe-window-dock-width': `${nominalWidth}px` }"
    :class="{
      'qe-window-dock--hidden': hidden,
      'qe-window-dock--vertical': vertical
    }"
    role="group"
    aria-label="Minimized windows"
  >
    <span v-if="typeof width === 'string' && !hidden && availableWidth > 0" class="qe-window-dock-measure" aria-hidden="true">
      <span :style="{ display: 'block', width: `${availableWidth}px` }">
        <span ref="measurement" class="qe-window-dock-measure-target" :style="{ width }" />
      </span>
    </span>
    <q-btn
      v-for="window in windows"
      :key="window.id"
      class="qe-window-dock-button"
      outline
      dense
      no-caps
      :icon="window.icon"
      :aria-label="`Restore ${window.label ?? window.id}`"
      @click="layout.restore(`page.windows.${window.id}`)"
    >
      <span class="qe-window-dock-label">
        {{ window.label ?? window.id }}
      </span>
      <q-tooltip>{{ window.label ?? window.id }}</q-tooltip>
    </q-btn>
    <span v-if="!hideIfEmpty && windows.length === 0" class="qe-window-dock-empty">No minimized windows</span>
  </div>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { QBtn, QTooltip, useQuasar } from 'quasar'
import '../styles/style.css'
import { getLayout } from '../runtime/layout.js'
import { WORKSPACE_KEY } from '../composables/use-workspace.js'

// Data
const $q = useQuasar()
const layout = getLayout()
const workspace = inject(WORKSPACE_KEY, null)

// Props
const props = defineProps({
  width: {
    type: [Number, String],
    default: 240,
    validator: value => typeof value === 'string' ? value.trim().length > 0 : Number.isFinite(value) && value > 0
  },
  hideIfEmpty: {
    type: Boolean,
    default: true
  }
})

// Computed
const windows = computed(() => {
  return layout.state.page.windows.filter(window => {
    return window.visible && window.minimized
  })
})
const hidden = computed(() => {
  return props.hideIfEmpty && windows.value.length === 0
})
const availableWidth = computed(previous => {
  const width = workspace?.contentBounds.value.width ?? $q.screen.width
  return width > 0 ? width : previous ?? 0
})
const measurement = ref(null)
const measuredWidth = ref(240)
const nominalWidth = computed(() => typeof props.width === 'number' ? props.width : measuredWidth.value)
const vertical = computed(() => {
  const count = windows.value.length
  if (count === 0 || availableWidth.value === 0) return false
  const requiredWidth = count * nominalWidth.value + (count - 1) * 4 + 8
  return requiredWidth > availableWidth.value
})

watch(measurement, (element, previous, onCleanup) => {
  if (!element) return
  const update = width => {
    if (measurement.value === element && width > 0) measuredWidth.value = width
  }
  if (typeof globalThis.ResizeObserver === 'undefined') {
    update(element.getBoundingClientRect().width)
    return
  }
  let frame
  const observer = new globalThis.ResizeObserver(([entry]) => {
    const { width } = entry.contentRect
    if (width <= 0) return
    globalThis.cancelAnimationFrame(frame)
    frame = globalThis.requestAnimationFrame(() => update(width))
  })
  observer.observe(element)
  onCleanup(() => {
    observer.disconnect()
    globalThis.cancelAnimationFrame(frame)
  })
}, { flush: 'post' })
</script>

<style scoped>
:global(.qe-sticky:has(> .qe-window-dock--hidden)) {
  display: none;
}

.qe-window-dock {
  display: flex;
  flex-wrap: nowrap;
  box-sizing: border-box;
  width: max-content;
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  max-height: 100%;
  gap: 4px;
  padding: 4px;
  overflow: auto;
}

.qe-window-dock--vertical {
  flex-direction: column;
  width: var(--qe-window-dock-width);
}

.qe-window-dock-measure {
  position: absolute;
  width: 0;
  height: 0;
  overflow: clip;
  visibility: hidden;
  pointer-events: none;
}

.qe-window-dock-measure-target {
  display: block;
  width: 0;
}

.qe-window-dock-button {
  flex: 0 0 auto;
  width: var(--qe-window-dock-width);
  min-width: 0;
  max-width: 100%;
  padding-inline: 8px;
}

.qe-window-dock--vertical .qe-window-dock-button {
  width: 100%;
}

.qe-window-dock-button :deep(.q-btn__content) {
  flex-wrap: nowrap;
  justify-content: flex-start;
  min-width: 0;
}

.qe-window-dock-button :deep(.q-icon) {
  flex-shrink: 0;
}

.qe-window-dock-label,
.qe-window-dock-empty {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qe-window-dock-empty {
  padding-inline: 4px;
}
</style>
