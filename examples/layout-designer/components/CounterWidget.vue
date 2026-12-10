<template>
  <section class="counter-widget">
    <h2>{{ label }}</h2>
    <p>{{ description }}</p>
    <q-btn
      outline dense no-caps
      :label="`Count: ${count}`"
      :aria-label="`Increment ${label} counter, currently ${count}`"
      @click="count++"
    />
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { QBtn } from 'quasar'

defineProps({
  label: { type: String, required: true },
  description: { type: String, required: true }
})

const count = ref(0)
</script>
