<template>
  <aside class="state-inspector" aria-labelledby="inspector-title">
    <div class="drawer-heading">
      <h2 id="inspector-title">State Inspector</h2>
      <q-btn flat dense no-caps label="Copy JSON" @click="copyState" />
      <q-btn flat dense no-caps label="Close" @click="layout.hide('drawers.right')" />
    </div>
    <div v-if="copyStatus" class="inspector-status" role="status">{{ copyStatus }}</div>
    <pre tabindex="0" aria-label="Layout state JSON">{{ json }}</pre>
  </aside>
</template>

<script setup>
import { computed, ref } from 'vue'
import { QBtn } from 'quasar'
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
const json = computed(() => JSON.stringify(layout.state, null, 2))
const copyStatus = ref('')

async function copyState () {
  try {
    await navigator.clipboard.writeText(json.value)
    copyStatus.value = 'Copied to clipboard.'
  } catch {
    copyStatus.value = 'Unable to copy. You can select the JSON directly.'
  }
}
</script>
