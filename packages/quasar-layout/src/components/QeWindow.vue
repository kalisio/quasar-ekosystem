<template>
  <div
    ref="element"
    v-show="displayed"
    class="qe-window"
    :class="[presentation.class, `qe-window--${type}`, placement && `qe-window--placement-${placement}`, { 'qe-window--focused': focused }]"
    :style="[filterStyle(presentation.style), windowStyle, frameStyle]"
    @pointerdown.capture="layout.focus(path)"
    @focusin="layout.focus(path)"
  >
    <div
      v-if="sheetResizable"
      class="qe-sheet-handle"
      :class="[`qe-sheet-handle--${sheetEdge}`, { 'qe-resizing': sheetResizing }]"
      role="separator"
      :aria-orientation="type === 'bottom-sheet' ? 'horizontal' : 'vertical'"
      tabindex="0"
      :aria-label="t('QeWindow.resizeWindow', { label }, 'Resize {label}')"
      v-on="sheetHandlers"
      @keydown="onSheetKeyDown"
    />
    <div class="qe-window-titlebar">
      <div
        class="qe-window-title-area"
        :class="{ 'qe-window-draggable': draggable, 'qe-dragging': dragging }"
        v-on="draggable ? handlers : {}"
      >
        <div class="qe-window-title">
          <q-icon v-if="window.icon" class="qe-window-icon" :name="window.icon" size="16px" />
          <span class="qe-window-label">{{ label }}<qe-overflow-tooltip>{{ label }}</qe-overflow-tooltip></span>
        </div>
        <span v-if="draggable" class="qe-window-grip" aria-hidden="true" />
      </div>
      <div v-if="!sheetResizable && (minimizable || maximizable || closable)" class="qe-window-controls">
        <q-btn
          v-if="minimizable"
          class="qe-window-control qe-window-control--minimize"
          flat
          dense
          round
          :aria-label="t('QeWindow.minimizeWindow', { label }, 'Minimize {label}')"
          @click="layout.minimize(path)"
        >
          <svg class="qe-window-control-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10" />
          </svg>
          <q-tooltip>{{ t('QeWindow.minimize', 'Minimize') }}</q-tooltip>
        </q-btn>
        <q-btn
          v-if="maximizable"
          class="qe-window-control qe-window-control--maximize"
          flat
          dense
          round
          :aria-label="maximizeLabel"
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
          :aria-label="t('QeWindow.closeWindow', { label }, 'Close {label}')"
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
        v-if="showNavigation"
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
          <!-- Vertical tabs and tabs without a label show only an icon or initials -->
          <qe-overflow-tooltip selector=".q-tab__label" :always="verticalTabs || widget.tab?.label === ''">
            {{ verticalTabs ? widgetLabel(widget) : widget.tab?.['aria-label'] ?? (widget.tab?.label || (widget.label ?? widget.id)) }}
          </qe-overflow-tooltip>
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
import { is } from '@kalisio/common-core/predicates'
import { string } from '@kalisio/common-core/utilities'
import { ref, computed } from 'vue'
import { QBtn, QIcon, QTabs, QTab, QTabPanels, QTooltip } from 'quasar'
import { useI18n } from 'vue-i18n'
import { filterStyle } from '../utilities/presentation.js'
import { getLayout } from '../runtime/layout.js'
import { provideBreakpoint } from '../runtime/breakpoint.js'
import { useBreakpoint } from '../composables/use-breakpoint.js'
import { useFloatingFrame } from '../composables/use-floating-frame.js'
import { useSheetFrame } from '../composables/use-sheet-frame.js'
import QeWindowPanel from './QeWindowPanel.vue'
import QeOverflowTooltip from './QeOverflowTooltip.vue'

// Data
const { t } = useI18n({ useScope: 'global' })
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
const verticalTabs = computed(() => {
  if (!showNavigation.value) return false
  const { orientation } = navigation.value
  return orientation === 'vertical' || (orientation === 'auto' && breakpoint.gt.sm)
})
const path = computed(() => `page.windows.${props.window.id}`)
const label = computed(() => props.window.label ?? props.window.id)
const displayed = computed(() => props.window.visible && !props.window.minimized)
// The active window is the displayed window raised last, whatever the stickies and FABs above it
const focused = computed(() => {
  return displayed.value && layout.state.page.windows
    .filter(window => window.visible && !window.minimized)
    .every(window => window.zIndex <= props.window.zIndex)
})
const closable = computed(() => presentation.value.closable !== false)
const minimizable = computed(() => presentation.value.minimizable === true)
const type = computed(() => presentation.value.type ?? 'floating')
const floating = computed(() => type.value === 'floating')
// Bottom sheets ignore their placement
const placement = computed(() => {
  if (type.value === 'bottom-sheet') return null
  return presentation.value.placement ?? (type.value === 'pane' ? 'left' : 'right')
})
const maximizable = computed(() => floating.value && presentation.value.maximizable !== false)
const maximized = computed(() => floating.value && props.window.maximized)
const maximizeAction = computed(() => maximized.value ? t('QeWindow.restore', 'Restore') : t('QeWindow.maximize', 'Maximize'))
const maximizeLabel = computed(() => {
  return maximized.value
    ? t('QeWindow.restoreWindow', { label: label.value }, 'Restore {label}')
    : t('QeWindow.maximizeWindow', { label: label.value }, 'Maximize {label}')
})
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
const sheet = computed(() => type.value === 'bottom-sheet' || type.value === 'side-sheet')
// The handle of a resizable sheet replaces its minimize and close buttons, as dragging it outward does both
const sheetResizable = computed(() => displayed.value && sheet.value && presentation.value.resizable === true)
// Sheets are resized from their free edge
const sheetEdge = computed(() => {
  if (type.value === 'bottom-sheet') return 'top'
  return placement.value === 'left' ? 'right' : 'left'
})
const sheetMinimum = computed(() => {
  return type.value === 'bottom-sheet'
    ? presentation.value.minHeight ?? 80
    : presentation.value.minWidth ?? 100
})
const windowStyle = computed(() => {
  if (maximized.value) {
    return { ...contentAreaStyle(), inset: 0 }
  }
  const {
    width,
    height
  } = presentation.value
  switch (type.value) {
    case 'pane':
      return {
        gridArea: placement.value
      }
    case 'bottom-sheet':
      return {
        ...contentAreaStyle(),
        bottom: 0,
        left: 0,
        right: 0,
        height: toCssSize(height ?? '50%')
      }
    case 'side-sheet':
      return {
        ...contentAreaStyle(),
        top: 0,
        bottom: 0,
        [placement.value]: 0,
        width: toCssSize(width ?? '40%')
      }
    default:
      return {
        ...contentAreaStyle(),
        top: 0,
        [placement.value]: 0,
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
} = useFloatingFrame(element, presentation, draggable, {
  resizeOptions,
  maximized,
  layoutElement: computed(() => props.window),
  path
})
const {
  resizing: sheetResizing,
  handlers: sheetHandlers,
  onKeyDown: onSheetKeyDown,
  sizeStyle: sheetStyle
} = useSheetFrame(element, {
  edge: sheetEdge,
  enabled: sheetResizable,
  minimum: sheetMinimum,
  // Dragging a sheet below its minimum size minimizes it, or else closes it
  dismissible: computed(() => minimizable.value || closable.value),
  dismiss: () => minimizable.value ? layout.minimize(path.value) : layout.hide(path.value),
  layoutElement: computed(() => props.window),
  path
})
// Floating windows apply their saved geometry, sheets their saved size
const frameStyle = computed(() => {
  if (floating.value) return maximized.value ? null : geometryStyle.value
  return sheet.value ? sheetStyle.value : null
})

// Functions
function widgetLabel (widget) {
  const { label, id } = widget
  if (is.nonEmptyString(label)) return label.trim()
  return is.number(label) ? String(label) : id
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

function contentAreaStyle () {
  return {
    position: 'absolute',
    gridArea: 'content',
    maxWidth: '100%',
    maxHeight: '100%'
  }
}

function toCssSize (size) {
  return is.number(size) ? `${size}px` : size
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

/* A mouse cursor already shows that the title moves the window, so only touch screens show a grip */
.qe-window-grip {
  display: none;
}

/* The grip sits in a strip above the title, like the handle of a sheet, so the title keeps the full width */
@media (pointer: coarse) {
  .qe-window-titlebar:has(.qe-window-grip) {
    container-type: inline-size;
    padding-top: 10px;
  }

  /* The controls center on the whole title bar, grip strip included */
  .qe-window-titlebar:has(.qe-window-grip) .qe-window-controls {
    margin-top: -10px;
  }

  /* The strip belongs to the draggable area */
  .qe-window-draggable::before {
    content: '';
    position: absolute;
    top: -10px;
    left: 0;
    right: 0;
    height: 10px;
  }

  .qe-window-grip {
    display: block;
    position: absolute;
    top: -7px;
    left: min(50cqw, calc(100% - 16px));
    transform: translateX(-50%);
    width: min(32px, 100%);
    height: 4px;
    pointer-events: none;
  }
}

.qe-window-draggable.qe-dragging {
  cursor: grabbing;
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
