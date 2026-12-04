<template>
  <div>
    <div v-if="content" v-html="content" />
    <QTooltip v-if="tooltip">
      {{ tooltip }}
    </QTooltip>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { QTooltip } from 'quasar'
import { shapeFactoryKey, getDefaultShapeFactory } from '../runtime/shape-factory.js'

// Props
const props = defineProps({
  options: {
    type: Object,
    required: true
  },
  tooltip: {
    type: String,
    default: undefined
  }
})

// Dependencies
const shapeFactory = inject(shapeFactoryKey, getDefaultShapeFactory, true)

// Computed
const content = computed(() => {
  return shapeFactory.build(props.options).toSVG()
})
</script>