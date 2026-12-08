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
      >
        <template
          v-for="{ name, components } in resolveSlots(field)"
          #[name]
        >
          <component
            :is="injected.component"
            v-for="(injected, index) in components"
            :key="index"
            v-bind="injected.props"
          />
        </template>
      </component>
    </div>
  </div>
</template>

<script setup>
import { assert, ensure, is } from '@kalisio/common-core/predicates'
import { ComponentRegistry } from '../models/component-registry.js'

// Renders fields through the field contract, for every presentation of QeForm. Private to QeForm, which is the only
// component that imports it.
const props = defineProps({
  // The useForm() instance of QeForm, so that the fields share its state
  form: {
    type: Object,
    required: true
  },
  // Components of the fields and of their slots, by the names used in the schema
  registry: {
    type: ComponentRegistry,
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

// Components injected into the slots of a field, by slot name and in their declaration order. Resolved during
// rendering, so that they follow the schema patches.
function resolveSlots (field) {
  assert.that(field.slots, value => value === undefined || is.plainObject(value), `Invalid slots for the field '${field.path}'`)
  const slots = []
  for (const [name, value] of Object.entries(field.slots ?? {})) {
    const descriptors = is.array(value) ? value : is.nil(value) ? [] : [value]
    // A slot without components is not provided, so that the field component keeps its own content for it
    if (descriptors.length > 0) slots.push({ name, components: descriptors.map(descriptor => resolveInjected(field, name, descriptor)) })
  }
  return slots
}

function resolveInjected (field, slotName, descriptor) {
  const location = `the '${slotName}' slot of the field '${field.path}'`
  assert.that(descriptor, value => is.plainObject(value) && is.nonEmptyString(value.component) && (value.props === undefined || is.plainObject(value.props)), `Invalid component descriptor in ${location}`)
  const component = props.registry.get(descriptor.component)
  // Active in production, like the resolution of the field components
  ensure.that(component, is.defined, `No component '${descriptor.component}' in the '${props.registry.name}' registry for ${location}`)
  return { component, props: descriptor.props }
}
</script>