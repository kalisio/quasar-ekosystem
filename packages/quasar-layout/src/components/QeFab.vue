<template>
  <qe-sticky
    class="qe-fab"
    :sticky="fab"
    :path="`page.fabs.${fab.id}`"
    :clip="false"
  >
    <component
      :is="fab.component"
      v-bind="fab.props"
    />
  </qe-sticky>
</template>

<script setup>
import QeSticky from './QeSticky.vue'

// Props
defineProps({
  fab: {
    type: Object,
    required: true
  }
})
</script>
