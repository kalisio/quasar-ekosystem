<template>
  <nav class="drawer-controls" aria-label="Workspace elements">
    <div class="q-pa-sm">
      <q-select
        v-model="selectedTheme"
        class="q-mb-sm"
        :options="themeOptions"
        label="Theme"
        dense outlined
        @update:model-value="applyTheme"
      />
      <q-btn flat dense no-caps label="Show all" @click="setAllVisible(true)" />
      <q-btn flat dense no-caps label="Hide all" @click="setAllVisible(false)" />
      <q-toggle
        v-for="{ path, label, visible } in elements"
        :key="path"
        class="block"
        :model-value="visible"
        :label="label"
        @update:model-value="layout.toggle(path)"
      />
    </div>
  </nav>
</template>

<script setup>
import { computed, ref } from 'vue'
import { QBtn, QSelect, QToggle } from 'quasar'
import { getLayout, getTheme } from '@kalisio/quasar-layout'

const layout = getLayout()
const theme = getTheme()
const themedSurfaces = {
  '--qe-page-content-background': 'color-mix(in srgb, var(--q-primary) 8%, transparent)',
  '--qe-window-titlebar-background': 'color-mix(in srgb, var(--q-primary) 14%, white)',
  '--qe-window-titlebar-color': '#17212b',
  '--qe-window-titlebar-border': '1px solid color-mix(in srgb, var(--q-primary) 32%, transparent)',
  '--qe-window-shadow': '0 4px 14px rgb(0 0 0 / 22%)',
  '--qe-pane-radius': '0',
  '--qe-pane-shadow': 'none',
  '--qe-window-dock-trigger-background': 'var(--q-primary)',
  '--qe-window-dock-badge-background': 'color-mix(in srgb, var(--q-primary) 64%, black)'
}
const themes = {
  Ocean: {
    ...themedSurfaces,
    '--q-primary': '#006f88',
    '--q-dark': '#172c35',
    '--qe-window-radius': '12px',
    '--qe-bottom-sheet-radius': '12px 12px 0 0',
    '--qe-side-sheet-radius': '12px 0 0 12px'
  },
  Orchard: {
    ...themedSurfaces,
    '--q-primary': '#557328',
    '--q-dark': '#252f1e',
    '--qe-window-radius': '8px',
    '--qe-bottom-sheet-radius': '8px 8px 0 0',
    '--qe-side-sheet-radius': '8px 0 0 8px'
  }
}
const themeOptions = ['Default', ...Object.keys(themes)]
const selectedTheme = ref('Default')
const labels = {
  'window-dock': 'Window dock',
  'quick-actions': 'Quick actions',
  'drag-note': 'Draggable sticky',
  pin: 'Bottom-left sticky',
  marker: 'Workspace marker'
}
const elements = computed(() => ['windows', 'stickies', 'fabs'].flatMap(group =>
  layout.state.page[group].map(({ id, label, visible, minimized }) => ({
    path: `page.${group}.${id}`,
    label: label ?? labels[id] ?? id,
    visible: visible && !minimized
  }))
))

function applyTheme (name) {
  if (name === 'Default') theme.reset()
  else theme.apply(themes[name])
}

function setAllVisible (visible) {
  for (const { path } of elements.value) {
    if (visible) layout.show(path)
    else layout.hide(path)
  }
}
</script>
