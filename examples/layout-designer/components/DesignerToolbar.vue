<template>
  <q-toolbar class="designer-toolbar">
    <h1>Layout Designer</h1>
    <div class="designer-actions">
      <q-btn
        flat dense no-caps label="Elements"
        :aria-pressed="layout.state.drawers.left.visible"
        @click="layout.toggle('drawers.left')"
      />
      <q-btn
        flat dense no-caps label="Inspector"
        :aria-pressed="layout.state.drawers.right.visible"
        @click="layout.toggle('drawers.right')"
      />
      <q-btn
        flat dense no-caps
        :label="$q.dark.isActive ? 'Light' : 'Dark'"
        @click="$q.dark.toggle()"
      />
      <q-btn
        flat dense no-caps
        :label="screen.fullscreen ? 'Exit fullscreen' : 'Fullscreen'"
        @click="toggleFullscreen"
      />
      <q-btn flat dense no-caps label="Reset" @click="layout.configure(initialLayout)" />
      <span v-if="fullscreenError" role="status">Fullscreen unavailable</span>
    </div>
  </q-toolbar>
</template>

<script setup>
import { ref } from 'vue'
import { QToolbar, QBtn } from 'quasar'
import { getLayout, getScreen } from '@kalisio/quasar-layout'
import { initialLayout } from '../layout.js'

const layout = getLayout()
const screen = getScreen()
const fullscreenError = ref(false)

async function toggleFullscreen () {
  fullscreenError.value = !(await screen.toggleFullscreen())
}
</script>
