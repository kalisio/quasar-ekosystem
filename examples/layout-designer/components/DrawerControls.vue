<template>
  <nav class="drawer-controls" aria-labelledby="elements-title">
    <div class="drawer-heading">
      <h2 id="elements-title">Workspace elements</h2>
      <q-btn flat dense no-caps label="Close" @click="layout.hide('drawers.left')" />
    </div>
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
const themes = {
  Default: {},
  Ocean: {
    '--q-primary': '#006f88',
    '--q-secondary': '#376997',
    '--qe-window-titlebar-background': '#d6f1f8',
    '--qe-window-titlebar-color': '#123646',
    '--qe-window-radius': '12px'
  },
  Orchard: {
    '--q-primary': '#557328',
    '--q-secondary': '#805e32',
    '--qe-window-titlebar-background': '#e8efd8',
    '--qe-window-titlebar-color': '#293814',
    '--qe-window-radius': '4px'
  }
}
const themeOptions = Object.keys(themes)
const selectedTheme = ref('Default')
const labels = {
  'window-dock': 'Window dock',
  'drag-note': 'Draggable sticky',
  pin: 'Bottom-left sticky',
  marker: 'Workspace marker'
}
const elements = computed(() => ['windows', 'stickies'].flatMap(group =>
  layout.state.page[group].map(({ id, label, visible, minimized }) => ({
    path: `page.${group}.${id}`,
    label: label ?? labels[id] ?? id,
    visible: visible && !minimized
  }))
))

function applyTheme (name) {
  theme.apply(themes[name])
}

function setAllVisible (visible) {
  for (const { path } of elements.value) {
    if (visible) layout.show(path)
    else layout.hide(path)
  }
}
</script>
