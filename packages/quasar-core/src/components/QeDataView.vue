<template>
  <div :aria-busy="loading">
    <div v-if="loading" role="status">
      <slot name="loading">
        <q-spinner aria-hidden="true" />
        {{ loadingLabel }}
      </slot>
    </div>
    <div v-else-if="error" role="alert">
      <slot name="error" :error="error">{{ errorLabel }}</slot>
    </div>
    <div v-else-if="empty" role="status">
      <slot name="empty">{{ emptyLabel }}</slot>
    </div>
    <slot v-else />
  </div>
</template>

<script setup>
import { QSpinner } from 'quasar'

defineProps({
  loading: Boolean,
  error: { type: [Error, Boolean], default: null },
  empty: Boolean,
  loadingLabel: { type: String, default: 'Loading…' },
  errorLabel: { type: String, default: 'Unable to load data.' },
  emptyLabel: { type: String, default: 'No data available.' }
})
</script>
