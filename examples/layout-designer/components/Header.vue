<template>
  <q-toolbar class="designer-toolbar">
    <div class="designer-title">
      <q-btn
        flat dense round icon="menu" aria-label="Elements"
        :disable="!layout.state.drawers.left"
        :aria-pressed="layout.state.drawers.left?.visible ?? false"
        @click="layout.toggle('drawers.left')"
      />
      <h1>Layout Designer</h1>
    </div>
    <div class="designer-actions">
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
    <q-btn
      class="q-ml-auto"
      flat dense round icon="menu" aria-label="State Editor"
      :disable="!layout.state.drawers.right"
      :aria-pressed="layout.state.drawers.right?.visible ?? false"
      @click="layout.toggle('drawers.right')"
    />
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

async function resetLayout () {
  await layout.configure(initialLayout)
  $q.notify({ type: 'positive', icon: false, message: 'Layout reset.' })
}

async function toggleFullscreen () {
  fullscreenError.value = !(await screen.toggleFullscreen())
}
</script>
