<template>
  <QSelect
    :model-value="modelValue"
    :options="options"
    :error="errors.length > 0"
    :error-message="errors[0]"
    emit-value
    map-options
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #option="scope">
      <QItem v-bind="scope.itemProps">
        <QItemSection>
          <div class="qe-color-scale-select-item">
            <span>{{ scope.opt.label }}</span>
            <QeColorScale
              :scale="scope.opt.scale"
              :options="scope.opt.options"
            />
          </div>
        </QItemSection>
      </QItem>
    </template>
    <template #selected-item="scope">
      <div
        v-if="scope.opt?.scale"
        class="qe-color-scale-select-item"
      >
        <span>{{ scope.opt.label }}</span>
        <QeColorScale
          :scale="scope.opt.scale"
          :options="scope.opt.options"
        />
      </div>
    </template>
  </QSelect>
</template>

<script setup>
import { QSelect, QItem, QItemSection } from 'quasar'
import QeColorScale from './QeColorScale.vue'

// Props
defineProps({
  modelValue: {
    type: String,
    default: undefined
  },
  options: {
    type: Array,
    required: true
  },
  errors: {
    type: Array,
    default: () => []
  }
})

// Emits
const emit = defineEmits(['update:modelValue'])
</script>

<style scoped>
.qe-color-scale-select-item {
  display: grid;
  grid-template-columns: minmax(0, 30%) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
}
</style>