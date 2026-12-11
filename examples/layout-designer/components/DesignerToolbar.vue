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
      <q-btn flat dense no-caps label="Save layout" :disable="persisting" @click="persist('save')" />
      <q-btn flat dense no-caps label="Restore layout" :disable="persisting || !hasSavedLayout" @click="persist('restore')" />
      <q-btn flat dense no-caps label="Reset layout" :disable="persisting" @click="resetLayout" />
      <span v-if="fullscreenError" role="status">Fullscreen unavailable</span>
    </div>
  </q-toolbar>
</template>

<script setup>
import { ref } from 'vue'
import { QToolbar, QBtn, useQuasar } from 'quasar'
import { getLayout, getScreen } from '@kalisio/quasar-layout'
import { initialLayout } from '../layout.js'
import { hasSavedLayout, restoreLayout, saveLayout } from '../persistence.js'

const layout = getLayout()
const screen = getScreen()
const $q = useQuasar()
const fullscreenError = ref(false)
const persisting = ref(false)

async function persist (operation) {
  persisting.value = true
  try {
    if (operation === 'save') {
      await saveLayout()
      $q.notify({ type: 'positive', icon: false, message: 'Layout saved' })
    } else if (await restoreLayout()) {
      $q.notify({ type: 'positive', icon: false, message: 'Layout restored' })
    }
  } catch (error) {
    $q.notify({ type: 'negative', icon: false, message: `Could not ${operation} layout. ${error.message ?? error}` })
  } finally {
    persisting.value = false
  }
}

function resetLayout () {
  layout.configure(initialLayout)
  $q.notify({ type: 'positive', icon: false, message: 'Layout reset.' })
}

async function toggleFullscreen () {
  fullscreenError.value = !(await screen.toggleFullscreen())
}
</script>
