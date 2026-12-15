<template>
  <aside class="state-editor" aria-label="State Editor">
    <div class="drawer-heading justify-between" role="group" aria-label="State Editor actions">
      <q-btn flat dense round icon="check" aria-label="Apply" :disable="!hasChanges" @click="apply">
        <q-tooltip>Apply</q-tooltip>
      </q-btn>
      <q-btn flat dense round icon="undo" aria-label="Reset" :disable="!hasChanges" @click="reset">
        <q-tooltip>Reset</q-tooltip>
      </q-btn>
      <q-btn flat dense round icon="content_copy" aria-label="Copy JSON" @click="copyState">
        <q-tooltip>Copy JSON</q-tooltip>
      </q-btn>
    </div>
    <div v-if="error" class="state-editor-status text-negative" role="alert">{{ error }}</div>
    <div v-if="copyStatus" class="state-editor-status" role="status">{{ copyStatus }}</div>
    <q-input
      :model-value="json"
      class="state-editor-input q-ma-sm"
      type="textarea"
      outlined
      rows="1"
      wrap="off"
      spellcheck="false"
      aria-label="Layout state JSON"
      @update:model-value="edit"
    />
  </aside>
</template>

<script setup>
import { computed, ref } from 'vue'
import { QBtn, QInput, QTooltip } from 'quasar'
import { is } from '@kalisio/common-core/predicates'
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
// The drawer stays mounted when closed, so only serialize the state while it is open
const open = computed(() => layout.state.drawers.right?.visible === true)
const runtimeJson = computed(() => open.value ? JSON.stringify(layout.state, null, 2) : '')
const draft = ref(null)
const hasChanges = computed(() => is.defined(draft.value))
const json = computed(() => draft.value ?? runtimeJson.value)
const error = ref('')
const copyStatus = ref('')

function edit (value) {
  draft.value = value === runtimeJson.value ? null : value
  error.value = ''
  copyStatus.value = ''
}

function reset () {
  draft.value = null
  error.value = ''
  copyStatus.value = ''
}

async function apply () {
  let configuration
  try {
    configuration = JSON.parse(draft.value)
  } catch (cause) {
    error.value = `Invalid JSON. ${cause.message}`
    return
  }

  try {
    await layout.configure(configuration)
    reset()
  } catch (cause) {
    error.value = `Could not apply layout. ${cause.message}`
  }
}

async function copyState () {
  try {
    await navigator.clipboard.writeText(json.value)
    copyStatus.value = 'Copied to clipboard.'
  } catch {
    copyStatus.value = 'Unable to copy. You can select the JSON directly.'
  }
}
</script>
