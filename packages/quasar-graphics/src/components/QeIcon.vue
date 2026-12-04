<template>
  <QIcon
    v-bind="palette.bind(color)"
    class="qe-icon"
  >
    <slot />
    <span
      v-if="overlay"
      class="qe-icon-overlay"
      :style="{ transform: overlayTransform }"
    >
      <QIcon v-bind="computedOverlay" />
    </span>
  </QIcon>
</template>

<script setup>
import { computed } from 'vue'
import { QIcon } from 'quasar'
import { palette } from '../utilities/palette.js'

// props
const props = defineProps({
  color: {
    type: String,
    default: undefined
  },
  overlay: {
    type: Object,
    default: undefined
  }
})

// computed
const computedOverlay = computed(() => {
  if (!props.overlay) return
  const { color, rotation, ...icon } = props.overlay
  return {
    ...icon,
    ...palette.bind(color)
  }
})
const overlayTransform = computed(() => {
  return `rotate(${props.overlay?.rotation ?? 0}deg)`
})
</script>

<style scoped>
.qe-icon {
  position: relative;
}

.qe-icon-overlay {
  position: absolute;
}
</style>