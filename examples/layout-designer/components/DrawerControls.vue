<template>
  <nav class="drawer-controls" aria-labelledby="elements-title">
    <div class="drawer-heading">
      <h2 id="elements-title">Workspace elements</h2>
      <q-btn flat dense no-caps label="Close" @click="layout.hide('drawers.left')" />
    </div>
    <div class="q-pa-sm">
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
import { computed } from 'vue'
import { QBtn, QToggle } from 'quasar'
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
const labels = {
  toolbox: 'Toolbox pane',
  notes: 'Notes window',
  activity: 'Tabbed window',
  'drag-note': 'Draggable sticky',
  pin: 'Bottom-left sticky',
  marker: 'Workspace marker'
}
const elements = computed(() => ['windows', 'stickies'].flatMap(group =>
  layout.state.page[group].map(({ id, visible }) => ({
    path: `page.${group}.${id}`,
    label: labels[id],
    visible
  }))
))

function setAllVisible (visible) {
  for (const { path, visible: current } of elements.value) {
    if (current === visible) continue
    if (visible) layout.show(path)
    else layout.hide(path)
  }
}
</script>
