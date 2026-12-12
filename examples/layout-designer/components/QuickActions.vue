<template>
  <div class="designer-quick-actions">
    <q-fab
      color="primary"
      direction="left"
      icon="bolt"
      active-icon="close"
      type="button"
      label="Quick actions"
      label-class="designer-fab-label"
    >
      <q-fab-action
        color="primary"
        icon="dark_mode"
        type="button"
        label="Toggle dark mode"
        label-class="designer-fab-label"
        @click="$q.dark.toggle()"
      />
      <q-fab-action
        color="primary"
        icon="menu"
        type="button"
        label="Toggle workspace elements"
        label-class="designer-fab-label"
        :disable="!layout.state.drawers.left"
        @click="layout.toggle('drawers.left')"
      />
    </q-fab>
  </div>
</template>

<script setup>
import { QFab, QFabAction } from 'quasar'
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
</script>
