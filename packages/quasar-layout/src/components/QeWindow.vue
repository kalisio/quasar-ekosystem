<template>
  <div
    ref="element"
    v-show="displayed"
    class="qe-window"
    :class="presentation.class"
    :style="[visualStyle(presentation.style), windowStyle, maximized ? null : geometryStyle]"
    @pointerdown.capture="layout.focus(path)"
  >
    <div class="qe-window-titlebar">
      <div
        class="qe-window-title-area"
        :class="{ 'qe-window-draggable': draggable, 'qe-dragging': dragging }"
        v-on="draggable ? handlers : {}"
      >
        <div class="qe-window-title">
          <q-icon v-if="window.icon" class="qe-window-icon" :name="window.icon" size="16px" />
          <span class="qe-window-label">{{ label }}<q-tooltip>{{ label }}</q-tooltip></span>
        </div>
        <span v-if="draggable" class="qe-window-grip" aria-hidden="true" />
      </div>
      <q-btn-dropdown
        v-if="showNavigation && menuNavigation"
        class="qe-window-widget-menu"
        flat
        dense
        no-caps
        auto-close
        dropdown-icon="M7 10l5 5 5-5z"
        :content-style="{ maxWidth: 'min(24rem, calc(100vw - 24px))' }"
        :toggle-aria-label="`Select widget: ${currentWidget.label ?? currentWidget.id}`"
      >
        <template #label>
          <span class="ellipsis">{{ currentWidget.label ?? currentWidget.id }}</span>
        </template>
        <template #toggle>
          <q-tooltip>{{ currentWidget.label ?? currentWidget.id }}</q-tooltip>
        </template>
        <q-list dense role="group" aria-label="Widgets">
          <q-item
            v-for="widget in window.widgets"
            :key="widget.id"
            clickable
            role="button"
            :active="widget.id === window.current"
            :aria-pressed="widget.id === window.current"
            @click="setCurrent(widget.id)"
          >
            <q-item-section v-if="widget.icon" avatar>
              <q-icon :name="widget.icon" />
            </q-item-section>
            <q-item-section>
              <span class="block ellipsis qe-window-widget-option-label">{{ widget.label ?? widget.id }}</span>
              <q-tooltip>{{ widget.label ?? widget.id }}</q-tooltip>
            </q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>
      <div v-if="minimizable || maximizable || closable" class="qe-window-controls">
        <q-btn
          v-if="minimizable"
          class="qe-window-control qe-window-control--minimize"
          flat
          dense
          round
          :aria-label="`Minimize ${label}`"
          @click="layout.minimize(path)"
        >
          <svg class="qe-window-control-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10" />
          </svg>
          <q-tooltip>Minimize</q-tooltip>
        </q-btn>
        <q-btn
          v-if="maximizable"
          class="qe-window-control qe-window-control--maximize"
          flat
          dense
          round
          :aria-label="`${maximizeAction} ${label}`"
          @click="maximized ? layout.restore(path) : layout.maximize(path)"
        >
          <svg class="qe-window-control-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path v-if="maximized" d="M6 6V3h7v7h-3 M3 6h7v7H3z" />
            <path v-else d="M3 3h10v10H3z" />
          </svg>
          <q-tooltip>{{ maximizeAction }}</q-tooltip>
        </q-btn>
        <q-btn
          v-if="closable"
          class="qe-window-control qe-window-control--close"
          flat
          dense
          round
          :aria-label="`Close ${label}`"
          @click="layout.hide(path)"
        >
          <svg class="qe-window-control-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </q-btn>
      </div>
    </div>
    <div ref="body" class="qe-window-body" :class="{ 'qe-window-body--vertical': verticalTabs }">
      <q-tabs
        v-if="showNavigation && !menuNavigation"
        v-bind="navigation.props"
        class="qe-window-tabs"
        :vertical="verticalTabs"
        :model-value="window.current"
        @update:model-value="setCurrent"
      >
        <q-tab
          v-for="widget in window.widgets"
          :key="widget.id"
          class="qe-window-tab"
          :label="widget.label ?? widget.id"
          :icon="widget.icon"
          :aria-label="widget.tab?.['aria-label'] ?? (widget.tab?.label === '' ? widget.label ?? widget.id : undefined)"
          v-bind="verticalTabs ? { ...widget.tab, ...verticalTabProps(widget) } : widget.tab"
          :name="widget.id"
        >
          <q-tooltip>
            {{ verticalTabs ? widgetLabel(widget) : widget.tab?.['aria-label'] ?? (widget.tab?.label || (widget.label ?? widget.id)) }}
          </q-tooltip>
        </q-tab>
      </q-tabs>
      <q-tab-panels
        keep-alive
        class="qe-window-panels"
        :model-value="window.current"
      >
        <qe-window-panel
          v-for="widget in window.widgets"
          :key="widget.id"
          :name="widget.id"
          class="qe-window-widget qe-window-panel"
        >
          <component
            :is="widget.component"
            v-bind="widget.props"
          />
        </qe-window-panel>
      </q-tab-panels>
    </div>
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
import { string } from '@kalisio/common-core/utilities'
import { ref, computed } from 'vue'
import { QBtn, QBtnDropdown, QIcon, QItem, QItemSection, QList, QTabs, QTab, QTabPanels, QTooltip } from 'quasar'
import { visualStyle } from '../utilities/presentation-style.js'
import { getLayout } from '../runtime/layout.js'
import { provideBreakpoint } from '../runtime/breakpoint.js'
import { useBreakpoint } from '../composables/use-breakpoint.js'
import { useOverlayGeometry } from '../composables/use-overlay-geometry.js'
import QeWindowPanel from './QeWindowPanel.vue'

// Data
const layout = getLayout()
const element = ref(null)
const body = ref(null)
const breakpoint = useBreakpoint(body)
provideBreakpoint(breakpoint)

// Props
const props = defineProps({
  window: {
    type: Object,
    required: true
  }
})

// Computed
const presentation = computed(() => layout.getPresentation(props.window))
const navigation = computed(() => presentation.value.navigation ?? {})
const showNavigation = computed(() => props.window.widgets.length > 1)
const menuNavigation = computed(() => navigation.value.mode === 'menu')
const verticalTabs = computed(() => {
  if (!showNavigation.value || menuNavigation.value) return false
  const { orientation } = navigation.value
  return orientation === 'vertical' || (orientation === 'auto' && breakpoint.gt.sm)
})
const currentWidget = computed(() => props.window.widgets.find(widget => widget.id === props.window.current))
const path = computed(() => `page.windows.${props.window.id}`)
const label = computed(() => props.window.label ?? props.window.id)
const displayed = computed(() => props.window.visible && !props.window.minimized)
const closable = computed(() => presentation.value.closable !== false)
const minimizable = computed(() => presentation.value.minimizable === true)
const floating = computed(() => {
  return (presentation.value.type ?? 'floating') === 'floating'
})
const maximizable = computed(() => floating.value && presentation.value.maximizable !== false)
const maximized = computed(() => floating.value && props.window.maximized)
const maximizeAction = computed(() => maximized.value ? 'Restore' : 'Maximize')
const draggable = computed(() => {
  return displayed.value && !maximized.value &&
    floating.value &&
    presentation.value.draggable === true
})
const resizable = computed(() => {
  return displayed.value && !maximized.value &&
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
  if (maximized.value) {
    return { ...overlayStyle(), inset: 0 }
  }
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
} = useOverlayGeometry(element, presentation, draggable, {
  resizeOptions,
  maximized,
  overlay: computed(() => props.window),
  path
})

// Functions
function widgetLabel (widget) {
  const { label, id } = widget
  if (typeof label === 'string') return label.trim() || id
  return Number.isFinite(label) ? String(label) : id
}

function verticalTabProps (widget) {
  const icon = (widget.tab?.icon ?? widget.icon) || undefined
  const label = widgetLabel(widget)
  return {
    icon,
    label: icon ? undefined : string.initials(label, { max: 2 }) || string.initials(widget.id, { max: 2 }),
    'aria-label': label
  }
}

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

.qe-window-titlebar {
  position: relative;
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  column-gap: 8px;
  padding: 6px 12px 0;
}

.qe-window-title-area {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  min-height: 28px;
}

.qe-window-title {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.qe-window-icon {
  flex-shrink: 0;
}

.qe-window-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qe-window-draggable {
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.qe-window-draggable .qe-window-title {
  max-width: calc(50% - 24px);
  max-width: min(calc(50cqw - 24px), calc(100% - 40px));
}

.qe-window-titlebar:has(.qe-window-grip) {
  container-type: inline-size;
  container-name: qe-window-titlebar;
}

.qe-window-grip {
  position: absolute;
  left: min(50cqw, calc(100% - 16px));
  transform: translateX(-50%);
  width: min(32px, 100%);
  height: 4px;
  pointer-events: none;
}

.qe-window-draggable.qe-dragging {
  cursor: grabbing;
}

@container qe-window-titlebar (max-width: 280px) {
  .qe-window-draggable .qe-window-title {
    max-width: 100%;
  }

  .qe-window-grip {
    display: none;
  }
}

.qe-window-controls {
  display: flex;
  flex-shrink: 0;
  gap: 4px;
}

.qe-window-controls > .qe-window-control {
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;
  padding: 0;
}

.qe-window-control-icon {
  display: block;
  width: 16px;
  height: 16px;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.qe-window-widget-menu {
  min-width: 0;
  max-width: min(40%, max(36px, calc(100% - 144px)));
}

.qe-window-widget-menu :deep(.q-btn__content) {
  min-width: 0;
  flex-wrap: nowrap;
}

.qe-window-widget-menu :deep(.q-icon) {
  flex-shrink: 0;
}

.qe-window-widget-option-label {
  max-width: min(20rem, calc(100vw - 100px));
}

.qe-window-body {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  /* Keep vertical tab scroll arrows out of the title bar in short windows. */
  overflow: clip;
  container-type: inline-size;
}

.qe-window-body--vertical {
  flex-direction: row;
}

.qe-window-tabs {
  flex: 0 0 auto;
  min-width: 0;
}

.qe-window-body--vertical .qe-window-tabs {
  max-width: 40%;
  min-height: 0;
  width: 44px;
}

.qe-window-body--vertical :deep(.q-tab) {
  min-height: 40px;
}

.qe-window-body--vertical :deep(.q-tab__content),
.qe-window-body--vertical :deep(.q-tab__label) {
  min-width: 0;
  max-width: 100%;
}

.qe-window-tabs.q-tabs--horizontal :deep(.q-tab__label) {
  max-width: min(12rem, 55cqw);
}

.qe-window-tabs :deep(.q-tab__label) {
  overflow: hidden;
  text-overflow: ellipsis;
}

.qe-window-tabs :deep(.q-tab__icon) {
  flex-shrink: 0;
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
