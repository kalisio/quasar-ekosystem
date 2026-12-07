<template>
  <div class="qe-form__fields row q-col-gutter-md">
    <div
      v-for="field in fields"
      :key="field.path"
      :class="field.class ?? 'col-12'"
    >
      <component
        :is="resolveField(field)"
        v-bind="field.props"
        :model-value="form.getValue(field.path)"
        :values="form.values"
        :errors="form.getErrors(field.path)"
        @update:model-value="form.setValue(field.path, $event)"
        @update:loading="emit('loading', field.path, $event)"
        @vue:before-unmount="emit('loading', field.path, false)"
      />
    </div>
  </div>
</template>

<script setup>
import { ensure, is } from '@kalisio/common-core/predicates'
import { FieldRegistry } from '../models/field-registry.js'

// Renders fields through the field contract, for every presentation of QeForm. Private to QeForm, which is the only
// component that imports it.
const props = defineProps({
  // The useForm() instance of QeForm, so that the fields share its state
  form: {
    type: Object,
    required: true
  },
  // Components of the fields, by the names used in the schema
  registry: {
    type: FieldRegistry,
    required: true
  },
  fields: {
    type: Array,
    required: true
  }
})

// Loading state reported by a field, with its path
const emit = defineEmits(['loading'])

function resolveField (field) {
  const component = props.registry.get(field.component)
  // Active in production, since a field without component cannot be edited
  ensure.that(component, is.defined, `No component '${field.component}' in the '${props.registry.name}' registry for the field '${field.path}'`)
  return component
}
</script>