<template>
  <q-tab-panel ref="panel">
    <slot />
  </q-tab-panel>
</template>

<script setup>
import { ref } from 'vue'
import { QTabPanel } from 'quasar'
import { useBreakpoint } from '../composables/use-breakpoint.js'
import { provideBreakpoint } from '../runtime/breakpoint.js'

const panel = ref(null)
provideBreakpoint(useBreakpoint(() => panel.value?.$el))
</script>
