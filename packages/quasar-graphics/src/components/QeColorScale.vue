<template>
  <div class="qe-color-scale">
    <QResizeObserver :debounce="200" @resize="onResize" />
    <div v-html="content" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { QResizeObserver } from 'quasar'
import { ColorScale } from '@kalisio/common-graphics'

// Props
const props = defineProps({
  scale: {
    type: ColorScale,
    required: true
  },
  options: {
    type: Object,
    default: () => ({})
  }
})

// Data
const width = ref(undefined)

// Computed
const content = computed(() => {
  const options = { ...props.options }
  if (options.orientation !== 'vertical') {
    options.width ??= width.value ?? 200
  }
  return props.scale.toSVG(options)
})

// Functions
function onResize (size) {
  if (size.width > 0) width.value = size.width
}
</script>

<style scoped>
.qe-color-scale {
  width: 100%;
  min-width: 0;
}

.qe-color-scale :deep(svg) {
  display: block;
}
</style>