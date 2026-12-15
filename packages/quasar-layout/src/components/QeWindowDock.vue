<template>
  <!-- Render nothing when hidden so that the hosting FAB frame hides as well. -->
  <fieldset
    v-if="!hidden"
    class="qe-window-dock"
    :aria-label="t('QeWindowDock.minimizedWindows', 'Minimized windows')"
  >
    <span v-if="is.string(width) && availableWidth > 0" class="qe-window-dock-measure" aria-hidden="true">
      <span :style="{ display: 'block', width: `${availableWidth}px` }">
        <span ref="measurement" class="qe-window-dock-measure-target" :style="{ width }" />
      </span>
    </span>
    <q-fab
      ref="fab"
      v-model="open"
      class="qe-window-dock-fab"
      type="button"
      hide-icon
      padding="0px"
      label-class="qe-window-dock-trigger-label"
      :direction="direction"
      :stagger="0"
      :style="actionBounds"
      @keydown.esc="dismissOnEscape"
    >
      <template #label>
        <span class="qe-window-dock-trigger-name">{{ t('QeWindowDock.minimizedWindowCount', { count: windows.length }, 'Minimized windows ({count})') }}</span>
        <svg class="qe-window-dock-trigger-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4.5 3H8.5A1.5 1.5 0 0 1 10 4.5V8.5A1.5 1.5 0 0 1 8.5 10H4.5A1.5 1.5 0 0 1 3 8.5V4.5A1.5 1.5 0 0 1 4.5 3ZM15.5 3H19.5A1.5 1.5 0 0 1 21 4.5V8.5A1.5 1.5 0 0 1 19.5 10H15.5A1.5 1.5 0 0 1 14 8.5V4.5A1.5 1.5 0 0 1 15.5 3ZM4.5 14H8.5A1.5 1.5 0 0 1 10 15.5V19.5A1.5 1.5 0 0 1 8.5 21H4.5A1.5 1.5 0 0 1 3 19.5V15.5A1.5 1.5 0 0 1 4.5 14ZM15.5 14H19.5A1.5 1.5 0 0 1 21 15.5V19.5A1.5 1.5 0 0 1 19.5 21H15.5A1.5 1.5 0 0 1 14 19.5V15.5A1.5 1.5 0 0 1 15.5 14Z" />
        </svg>
      </template>
      <!-- QFab has no badge slot, its tooltip slot renders inside the trigger. -->
      <template #tooltip>
        <q-badge floating class="qe-window-dock-badge" :label="windows.length" aria-hidden="true" />
      </template>
      <q-fab-action
        v-for="window in windows"
        :key="window.id"
        class="qe-window-dock-button qe-window-dock-action"
        type="button"
        padding="4px 8px"
        label-class="qe-window-dock-label"
        :icon="window.icon"
        :label="actionLabel(window)"
        :aria-label="t('QeWindowDock.restoreWindow', { label: windowTitle(window) }, 'Restore {label}')"
        @click="restoreWindow(window.id)"
      >
        <!-- Horizontal actions show only an icon or initials -->
        <qe-overflow-tooltip v-if="open" selector=".qe-window-dock-label" :always="horizontal">
          {{ windowTitle(window) }}
        </qe-overflow-tooltip>
      </q-fab-action>
      <span v-if="is.emptyArray(windows)" class="qe-window-dock-empty">{{ t('QeWindowDock.empty', 'No minimized windows') }}</span>
    </q-fab>
  </fieldset>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { assert, is } from '@kalisio/common-core/predicates'
import { string } from '@kalisio/common-core/utilities'
import { QBadge, QFab, QFabAction, useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import '../styles/style.css'
import { getLayout } from '../runtime/layout.js'
import { getFab } from '../runtime/fab.js'
import QeOverflowTooltip from './QeOverflowTooltip.vue'
import { WORKSPACE_KEY } from '../composables/use-workspace.js'

// Data
const { t } = useI18n({ useScope: 'global' })
const $q = useQuasar()
const layout = getLayout()
const workspace = inject(WORKSPACE_KEY, null)
const host = getFab()
assert.that(host, is.defined, 'QeWindowDock must be hosted in a QeFab')
const fab = ref(null)
const open = ref(false)
const actionBounds = ref({})
const measurement = ref(null)
const measuredWidth = ref(240)

// Props
const props = defineProps({
  width: {
    type: [Number, String],
    validator: value => is.nonEmptyString(value) || is.positive(value)
  },
  hideIfEmpty: {
    type: Boolean,
    default: true
  },
  // Provided by the hosting QeFab from its orientation and its position in the workspace.
  direction: {
    type: String,
    default: 'up',
    validator: value => is.oneOf(value, ['up', 'down', 'left', 'right'])
  },
  verticalActionsAlign: {
    type: String,
    default: 'center',
    validator: value => is.oneOf(value, ['left', 'center', 'right'])
  }
})

// Computed
const windows = computed(() => {
  return layout.state.page.windows.filter(window => {
    return window.visible && window.minimized
  })
})
const hidden = computed(() => {
  return props.hideIfEmpty && is.emptyArray(windows.value)
})
const availableWidth = computed(previous => {
  const width = workspace?.contentBounds.value.width ?? $q.screen.width
  return width > 0 ? width : previous ?? 0
})
const nominalWidth = computed(() => is.string(props.width) ? measuredWidth.value : props.width ?? 240)
const horizontal = computed(() => is.oneOf(props.direction, ['left', 'right']))

// Watch
watch(hidden, isHidden => {
  if (isHidden) open.value = false
})
watch([nominalWidth, () => workspace?.contentBounds.value, () => props.direction, () => props.verticalActionsAlign],
  positionActions, { flush: 'post' })
watch(open, (isOpen, previous, onCleanup) => {
  if (!isOpen) return
  positionActions()

  function dismissOutside (event) {
    if (!fab.value?.$el.contains(event.target)) open.value = false
  }

  function repositionOnScroll (event) {
    if (!fab.value?.$el.contains(event.target)) positionActions()
  }

  const listeners = new AbortController()
  const options = { capture: true, signal: listeners.signal }
  document.addEventListener('pointerdown', dismissOutside, options)
  document.addEventListener('focusin', dismissOutside, options)
  globalThis.addEventListener('resize', positionActions, options)
  globalThis.addEventListener('scroll', repositionOnScroll, options)
  const observer = is.function(globalThis.ResizeObserver) ? new globalThis.ResizeObserver(positionActions) : null
  if (fab.value) observer?.observe(fab.value.$el)
  // Follow the FAB frame when its position changes while the actions are open.
  const frame = host.element.value
  const positionObserver = frame && is.function(globalThis.MutationObserver)
    ? new globalThis.MutationObserver(positionActions)
    : null
  positionObserver?.observe(frame, { attributes: true, attributeFilter: ['style'] })
  onCleanup(() => {
    listeners.abort()
    observer?.disconnect()
    positionObserver?.disconnect()
  })
}, { flush: 'post' })
watch(measurement, (element, previous, onCleanup) => {
  if (!element) return
  const update = width => {
    if (measurement.value === element && width > 0) measuredWidth.value = width
  }
  if (!is.function(globalThis.ResizeObserver)) {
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

// Functions
function positionActions () {
  const element = fab.value?.$el
  if (!open.value || !element) return
  const anchor = element.getBoundingClientRect()
  // Open beyond the whole FAB frame so that the actions never cover its drag handle.
  const dock = host.element.value?.getBoundingClientRect() ?? anchor
  const bounds = workspace?.content.value?.getBoundingClientRect()
  const viewport = document.documentElement
  const left = Math.max(bounds?.left ?? 0, 0)
  const right = Math.min(bounds?.right ?? viewport.clientWidth, viewport.clientWidth)
  const top = Math.max(bounds?.top ?? 0, 0)
  const bottom = Math.min(bounds?.bottom ?? viewport.clientHeight, viewport.clientHeight)
  if (!anchor.width || !anchor.height || anchor.right <= left || anchor.left >= right ||
    anchor.bottom <= top || anchor.top >= bottom || right <= left || bottom <= top) {
    open.value = false
    return
  }

  const gap = 12
  if (horizontal.value) {
    const rightward = props.direction === 'right'
    const edge = rightward ? Math.max(anchor.right + gap, dock.right) : Math.min(anchor.left - gap, dock.left)
    actionBounds.value = {
      '--qe-dock-actions-max-width': `${Math.max(0, rightward ? right - edge : edge - left)}px`,
      '--qe-dock-actions-gap': `${rightward ? edge - anchor.left : anchor.right - edge}px`
    }
    return
  }
  const upward = props.direction !== 'down'
  const align = props.verticalActionsAlign
  const upperEdge = Math.min(anchor.top - gap, dock.top)
  const lowerEdge = Math.max(anchor.bottom + gap, dock.bottom)
  const above = Math.max(0, upperEdge - top)
  const below = Math.max(0, bottom - lowerEdge)
  const start = Math.max(anchor.left, left)
  const end = Math.min(anchor.right, right)
  const middle = anchor.left + anchor.width / 2
  const available = {
    left: right - start,
    center: 2 * Math.max(0, Math.min(middle - left, right - middle)),
    right: end - left
  }[align]
  const maxWidth = is.nil(props.width) ? available : Math.min(nominalWidth.value, available)
  actionBounds.value = {
    '--qe-dock-actions-max-width': `${maxWidth}px`,
    '--qe-dock-actions-left': { left: `${start - anchor.left}px`, center: '50%', right: 'auto' }[align],
    '--qe-dock-actions-right': align === 'right' ? `${anchor.right - end}px` : 'auto',
    '--qe-dock-actions-shift': align === 'center' ? '-50%' : '0',
    '--qe-dock-actions-align': { left: 'flex-start', center: 'center', right: 'flex-end' }[align],
    '--qe-dock-actions-gap': `${upward ? anchor.bottom - upperEdge : lowerEdge - anchor.top}px`,
    '--qe-dock-actions-height': `${upward ? above : below}px`
  }
}

function windowTitle (window) {
  return window.label ?? window.id
}

// Horizontal actions show the window icon, or the title initials, with the title as tooltip.
function actionLabel (window) {
  if (!horizontal.value) return windowTitle(window)
  return window.icon ? undefined : string.initials(String(windowTitle(window)), { max: 2 }) || string.initials(window.id, { max: 2 })
}

function dismissOnEscape (event) {
  if (!open.value) return
  event.preventDefault()
  event.stopPropagation()
  open.value = false
  fab.value.$el.querySelector('button').focus({ preventScroll: true })
}

function restoreWindow (id) {
  layout.restore(`page.windows.${id}`)
}
</script>

<style scoped>
.qe-window-dock {
  display: flex;
  box-sizing: border-box;
  width: max-content;
  min-width: 0;
  margin: 0;
  border: 0;
  padding: 6px;
}

.qe-window-dock-fab,
.qe-window-dock-fab :deep(> .q-btn) {
  width: 48px;
  height: 48px;
}

.qe-window-dock-fab :deep(> .q-btn) {
  min-height: 48px;
  border-radius: 10px;
  background: var(--qe-window-dock-trigger-background, #26394d);
  color: var(--qe-window-dock-trigger-color, white);
}

.qe-window-dock-fab :deep(.qe-window-dock-trigger-label) {
  padding: 0;
}

.qe-window-dock-trigger-name {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.qe-window-dock-trigger-icon {
  display: block;
  width: 28px;
  height: 28px;
  fill: currentColor;
}

.qe-window-dock-badge {
  min-width: 20px;
  min-height: 20px;
  aspect-ratio: 1;
  justify-content: center;
  padding: 2px 3px;
  border-radius: 50%;
  background: var(--qe-window-dock-badge-background, var(--q-primary));
  color: var(--qe-window-dock-badge-color, white);
}

/* QFab animates the direct action children. Constrain its own action strip. */
.qe-window-dock-fab :deep(.q-fab__actions) {
  width: max-content;
  max-width: var(--qe-dock-actions-max-width, 0);
  margin: 0;
  gap: 8px;
  justify-content: flex-start;
  overflow: hidden;
  overscroll-behavior: contain;
}

.qe-window-dock-fab :deep(.q-fab__actions--up),
.qe-window-dock-fab :deep(.q-fab__actions--down) {
  left: var(--qe-dock-actions-left, 0);
  right: var(--qe-dock-actions-right, auto);
  translate: var(--qe-dock-actions-shift, 0) 0;
  max-height: var(--qe-dock-actions-height, 0);
  align-items: var(--qe-dock-actions-align, flex-start);
}

.qe-window-dock-fab :deep(.q-fab__actions--up) {
  bottom: var(--qe-dock-actions-gap, 100%);
}

.qe-window-dock-fab :deep(.q-fab__actions--down) {
  top: var(--qe-dock-actions-gap, 100%);
}

.qe-window-dock-fab :deep(.q-fab__actions--left) {
  right: var(--qe-dock-actions-gap, 100%);
}

.qe-window-dock-fab :deep(.q-fab__actions--right) {
  left: var(--qe-dock-actions-gap, 100%);
}

.qe-window-dock-fab :deep(.q-fab__actions--left.q-fab__actions--opened),
.qe-window-dock-fab :deep(.q-fab__actions--right.q-fab__actions--opened) {
  overflow: auto hidden;
}

.qe-window-dock-fab :deep(.q-fab__actions--opened) {
  overflow: hidden auto;
  background: var(--qe-window-dock-background, transparent);
  border: var(--qe-window-dock-border, none);
  border-radius: var(--qe-window-dock-radius, 0);
  box-shadow: var(--qe-window-dock-shadow, none);
}

.qe-window-dock-fab :deep(.qe-window-dock-action.q-btn) {
  width: max-content;
  margin: 0;
  border: var(--qe-window-dock-button-border, none);
  background: var(--qe-window-dock-button-background, var(--qe-window-dock-trigger-background, #26394d));
  color: var(--qe-window-dock-button-color, var(--qe-window-dock-color, var(--qe-window-dock-trigger-color, white)));
  touch-action: manipulation;
}

@media (prefers-reduced-motion: reduce) {
  .qe-window-dock-fab :deep(.q-fab__actions > *) {
    transition: none;
  }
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
  min-width: 0;
  max-width: 100%;
  padding-inline: 8px;
}

.qe-window-dock-button :deep(.q-btn__content) {
  flex-wrap: nowrap;
  justify-content: flex-start;
  min-width: 0;
}

.qe-window-dock-button :deep(.q-icon) {
  flex-shrink: 0;
}

.qe-window-dock-fab :deep(.qe-window-dock-label),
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
