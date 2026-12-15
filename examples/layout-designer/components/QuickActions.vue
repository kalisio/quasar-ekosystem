<template>
  <div class="designer-quick-actions">
    <q-fab
      color="primary"
      icon="bolt"
      active-icon="close"
      type="button"
      label="Quick actions"
      hide-label
      :direction="direction"
      :vertical-actions-align="verticalActionsAlign"
    >
      <q-fab-action
        color="primary"
        icon="dark_mode"
        type="button"
        label="Toggle dark mode"
        :hide-label="horizontal"
        @click="$q.dark.toggle()"
      >
        <q-tooltip v-if="horizontal">Toggle dark mode</q-tooltip>
      </q-fab-action>
      <q-fab-action
        color="primary"
        icon="menu"
        type="button"
        label="Toggle workspace elements"
        :hide-label="horizontal"
        :disable="!layout.state.drawers.left"
        @click="layout.toggle('drawers.left')"
      >
        <q-tooltip v-if="horizontal">Toggle workspace elements</q-tooltip>
      </q-fab-action>
    </q-fab>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { QFab, QFabAction, QTooltip } from 'quasar'
import { is } from '@kalisio/common-core/predicates'
import { getLayout } from '@kalisio/quasar-layout'

// Data
const layout = getLayout()

// Props
// The hosting QeFab provides both from its orientation and its position in the workspace.
const props = defineProps({
  direction: {
    type: String,
    default: 'left'
  },
  verticalActionsAlign: {
    type: String,
    default: 'center'
  }
})

// Computed
// Horizontal actions only show their icon, the label becomes a tooltip.
const horizontal = computed(() => is.oneOf(props.direction, ['left', 'right']))
</script>
