<template>
  <q-tooltip ref="tooltip" :model-value="shown" @update:model-value="toggle">
    <slot />
  </q-tooltip>
</template>

<script setup>
import { ref } from 'vue'
import { is } from '@kalisio/common-core/predicates'
import { QTooltip } from 'quasar'

// Data
const tooltip = ref(null)
const shown = ref(false)

// Props
const props = defineProps({
  // Show the tooltip only when the anchor truncates its text
  overflow: {
    type: Boolean,
    default: false
  },
  // Element of the anchor whose overflow is checked, the anchor itself by default
  selector: {
    type: String,
    default: null
  }
})

// Functions
function isTruncated () {
  // Like the tooltip, the anchor is the parent element
  const anchor = tooltip.value.$el.parentElement
  const element = is.nil(props.selector) ? anchor : anchor.querySelector(props.selector)
  return is.defined(element) && element.scrollWidth > element.clientWidth
}

// The tooltip asks to show when the pointer enters its anchor, and only shows once allowed
function toggle (value) {
  shown.value = value && (!props.overflow || isTruncated())
}
</script>
