<template>
  <fieldset
    v-show="!hidden"
    class="qe-window-dock"
    :style="{ '--qe-window-dock-width': `${nominalWidth}px` }"
    :class="{
      'qe-window-dock--hidden': hidden,
      'qe-window-dock--vertical': !collapsible && vertical,
      'qe-window-dock--collapsible': collapsible
    }"
    aria-label="Minimized windows"
  >
    <span v-if="typeof width === 'string' && !hidden && availableWidth > 0" class="qe-window-dock-measure" aria-hidden="true">
      <span :style="{ display: 'block', width: `${availableWidth}px` }">
        <span ref="measurement" class="qe-window-dock-measure-target" :style="{ width }" />
      </span>
    </span>
    <q-fab
      v-if="collapsible"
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
        <span class="qe-window-dock-trigger-name">Minimized windows ({{ windows.length }})</span>
        <svg class="qe-window-dock-trigger-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4.5 3H8.5A1.5 1.5 0 0 1 10 4.5V8.5A1.5 1.5 0 0 1 8.5 10H4.5A1.5 1.5 0 0 1 3 8.5V4.5A1.5 1.5 0 0 1 4.5 3ZM15.5 3H19.5A1.5 1.5 0 0 1 21 4.5V8.5A1.5 1.5 0 0 1 19.5 10H15.5A1.5 1.5 0 0 1 14 8.5V4.5A1.5 1.5 0 0 1 15.5 3ZM4.5 14H8.5A1.5 1.5 0 0 1 10 15.5V19.5A1.5 1.5 0 0 1 8.5 21H4.5A1.5 1.5 0 0 1 3 19.5V15.5A1.5 1.5 0 0 1 4.5 14ZM15.5 14H19.5A1.5 1.5 0 0 1 21 15.5V19.5A1.5 1.5 0 0 1 19.5 21H15.5A1.5 1.5 0 0 1 14 19.5V15.5A1.5 1.5 0 0 1 15.5 14Z" />
        </svg>
      </template>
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
        :label="window.label ?? window.id"
        :aria-label="`Restore ${window.label ?? window.id}`"
        @click="restoreWindow(window.id)"
      >
        <q-tooltip v-if="open">{{ window.label ?? window.id }}</q-tooltip>
      </q-fab-action>
      <span v-if="!hideIfEmpty && !windows.length" class="qe-window-dock-empty">No minimized windows</span>
    </q-fab>
    <template v-else>
      <q-btn
        v-for="window in windows"
        :key="window.id"
        class="qe-window-dock-button"
        outline
        dense
        no-caps
        :icon="window.icon"
        :aria-label="`Restore ${window.label ?? window.id}`"
        @click="restoreWindow(window.id)"
      >
        <span class="qe-window-dock-label">{{ window.label ?? window.id }}</span>
        <q-tooltip>{{ window.label ?? window.id }}</q-tooltip>
      </q-btn>
      <span v-if="!hideIfEmpty && !windows.length" class="qe-window-dock-empty">No minimized windows</span>
    </template>
  </fieldset>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { QBadge, QBtn, QFab, QFabAction, QTooltip, useQuasar } from 'quasar'
import '../styles/style.css'
import { getLayout } from '../runtime/layout.js'
import { WORKSPACE_KEY } from '../composables/use-workspace.js'

// Data
const $q = useQuasar()
const layout = getLayout()
const workspace = inject(WORKSPACE_KEY, null)

// Props
const props = defineProps({
  mode: {
    type: String,
    default: 'collapsible',
    validator: value => ['expanded', 'collapsible'].includes(value)
  },
  width: {
    type: [Number, String],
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
const collapsible = computed(() => props.mode === 'collapsible')
const fab = ref(null)
const open = ref(false)
const direction = ref('up')
const actionBounds = ref({})
const measurement = ref(null)
const measuredWidth = ref(240)
const nominalWidth = computed(() => typeof props.width === 'string' ? measuredWidth.value : props.width ?? 240)
const vertical = computed(() => {
  const count = windows.value.length
  if (count === 0 || availableWidth.value === 0) return false
  const requiredWidth = count * nominalWidth.value + (count - 1) * 4 + 8
  return requiredWidth > availableWidth.value
})

function positionActions () {
  const element = fab.value?.$el
  if (!open.value || !element) return
  const anchor = element.getBoundingClientRect()
  const dock = element.closest('.qe-sticky')?.getBoundingClientRect() ?? anchor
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
  const upperEdge = Math.min(anchor.top - gap, dock.top)
  const lowerEdge = Math.max(anchor.bottom + gap, dock.bottom)
  const above = Math.max(0, upperEdge - top)
  const below = Math.max(0, bottom - lowerEdge)
  const upward = above > below
  const start = Math.max(anchor.left, left)
  const end = Math.min(anchor.right, right)
  const alignRight = end - left > right - start
  const available = alignRight ? end - left : right - start
  const maxWidth = props.width === undefined ? available : Math.min(nominalWidth.value, available)
  direction.value = upward ? 'up' : 'down'
  actionBounds.value = {
    '--qe-dock-actions-max-width': `${maxWidth}px`,
    '--qe-dock-actions-left': alignRight ? 'auto' : `${start - anchor.left}px`,
    '--qe-dock-actions-right': alignRight ? `${anchor.right - end}px` : 'auto',
    '--qe-dock-actions-align': alignRight ? 'flex-end' : 'flex-start',
    '--qe-dock-actions-gap': `${upward ? anchor.bottom - upperEdge : lowerEdge - anchor.top}px`,
    '--qe-dock-actions-height': `${upward ? above : below}px`
  }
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

watch([hidden, collapsible], ([isHidden, isCollapsible]) => {
  if (isHidden || !isCollapsible) open.value = false
})
watch([nominalWidth, () => workspace?.contentBounds.value], positionActions, { flush: 'post' })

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
  const observer = typeof globalThis.ResizeObserver === 'undefined' ? null : new globalThis.ResizeObserver(positionActions)
  if (fab.value) observer?.observe(fab.value.$el)
  const sticky = fab.value?.$el.closest('.qe-sticky')
  const positionObserver = sticky && typeof globalThis.MutationObserver !== 'undefined'
    ? new globalThis.MutationObserver(positionActions)
    : null
  positionObserver?.observe(sticky, { attributes: true, attributeFilter: ['style'] })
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
  margin: 0;
  border: 0;
  padding: 4px;
  overflow: auto;
}

.qe-window-dock--vertical {
  flex-direction: column;
  width: var(--qe-window-dock-width);
}

:global(.qe-sticky:has(> .qe-window-dock.qe-window-dock--collapsible)),
.qe-window-dock--collapsible {
  overflow: visible;
}

.qe-window-dock--collapsible {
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
  left: var(--qe-dock-actions-left, 0);
  right: var(--qe-dock-actions-right, auto);
  width: max-content;
  max-width: var(--qe-dock-actions-max-width, 0);
  max-height: var(--qe-dock-actions-height, 0);
  margin: 0;
  gap: 8px;
  align-items: var(--qe-dock-actions-align, flex-start);
  justify-content: flex-start;
  overflow: hidden;
  overscroll-behavior: contain;
}

.qe-window-dock-fab :deep(.q-fab__actions--up) {
  bottom: var(--qe-dock-actions-gap, 100%);
}

.qe-window-dock-fab :deep(.q-fab__actions--down) {
  top: var(--qe-dock-actions-gap, 100%);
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
