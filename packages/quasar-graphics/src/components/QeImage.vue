<template>
  <div class="qe-image">
    <div v-if="$slots.actions" class="qe-image__actions">
      <slot
        name="actions"
        :ready="ready"
        :transform="transform"
        :transformed="transformed"
        :setTransform="setTransform"
        :reset="reset"
      />
    </div>
    <div
      ref="viewport"
      class="qe-image__viewport"
      :aria-busy="loading"
    >
      <img
        v-if="src"
        v-show="loaded"
        :key="src"
        ref="image"
        :src="src"
        :alt="alt"
        :draggable="!panZoom"
        class="qe-image__image"
        @load="onLoad"
        @error="onError"
      >
      <slot v-if="loading" name="loading">
        <q-spinner size="32px" />
      </slot>
      <slot v-if="failed" name="error">
        <q-icon name="broken_image" size="32px" />
      </slot>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { QSpinner, QIcon } from 'quasar'
import { usePanZoom } from '../composables/use-pan-zoom.js'

const props = defineProps({
  src: {
    type: String,
    required: true
  },
  alt: {
    type: String,
    required: true
  },
  panZoom: {
    type: Boolean,
    default: false
  },
  panZoomOptions: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['load', 'error', 'transform'])

const viewport = ref(null)
const image = ref(null)
const status = ref('idle')

const loading = computed(() => status.value === 'loading')
const loaded = computed(() => status.value === 'loaded')
const failed = computed(() => status.value === 'error')

// PanZoom options are evaluated once during setup
const {
  ready,
  transform,
  transformed,
  setTransform,
  reset
} = usePanZoom(image, {
  ...props.panZoomOptions,
  viewport,
  enabled: () => props.panZoom && loaded.value
})

function onLoad (event) {
  if (event.currentTarget !== image.value) return
  status.value = 'loaded'
  emit('load', event)
}

function onError (event) {
  if (event.currentTarget !== image.value) return
  status.value = 'error'
  emit('error', event)
}

// Reset the loading state whenever the source changes
watch(() => props.src, src => {
  status.value = src ? 'loading' : 'idle'
}, { immediate: true })

// A cached image may already be complete when its template ref is assigned.
watch(image, element => {
  if (loading.value && element?.complete) {
    status.value = element.naturalWidth > 0 ? 'loaded' : 'error'
  }
}, { flush: 'post' })

// Forward transform changes
watch(transform, value => {
  emit('transform', value)
})
</script>

<style scoped>
.qe-image {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.qe-image__actions {
  flex: none;
}

.qe-image__viewport {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.qe-image__image {
  display: block;
  flex: none;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
}
</style>
