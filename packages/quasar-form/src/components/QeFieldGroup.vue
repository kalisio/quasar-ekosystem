<template>
  <div class="qe-form__fields row q-col-gutter-md">
    <div
      v-for="field in fields"
      :key="field.path"
      :class="field.class ?? 'col-12'"
    >
      <component
        :is="resolveField(field)"
        v-bind="resolveComponentProps({ ...props.fieldProps, ...field.props })"
        :model-value="form.getValue(field.path)"
        :error="form.getErrors(field.path).length > 0"
        :error-message="resolveErrorMessage(field)"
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
            v-bind="resolveComponentProps(injected.props)"
          />
        </template>
      </component>
    </div>
  </div>
</template>

<script setup>
import { resolveComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { assert, ensure, is } from '@kalisio/common-core/predicates'

// Props
const props = defineProps({
  // The useForm() instance of QeForm, so that the fields share its state
  form: {
    type: Object,
    required: true
  },
  fields: {
    type: Array,
    required: true
  },
  fieldProps: {
    type: Object,
    default: undefined
  }
})

// Emits
const emit = defineEmits(['loading'])

const { t, tie = t } = useI18n({ useScope: 'global' })

// Functions
function resolveErrorMessage (field) {
  const error = props.form.getErrors(field.path)[0]
  if (!error) return
  const message = field.messages?.[error.keyword]
  return message === undefined ? error.message : tie(message, error.params)
}
function resolveComponentProps (props) {
  return Object.fromEntries(Object.entries(props ?? {}).map(([key, value]) => {
    const translated = ['label', 'hint', 'placeholder'].includes(key) && is.nonEmptyString(value)
      ? tie(value)
      : resolvePropValue(value)
    return [key, translated]
  }))
}
function isTranslationDescriptor (value) {
  return is.plainObject(value) &&
    Object.hasOwn(value, '$t') && is.nonEmptyString(value.$t) &&
    (!Object.hasOwn(value, 'params') || is.plainObject(value.params)) &&
    Object.keys(value).every(key => key === '$t' || key === 'params')
}
function resolvePropValue (value) {
  if (isTranslationDescriptor(value)) {
    return value.params === undefined ? tie(value.$t) : tie(value.$t, { ...value.params })
  }
  let resolved
  if (is.array(value)) resolved = value.map(resolvePropValue)
  else if (is.plainObject(value)) {
    resolved = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolvePropValue(item)]))
  } else return value
  // Keep the original value when there are no translation descriptors below it.
  return Object.keys(resolved).every(key => Object.is(resolved[key], value[key])) ? value : resolved
}
function resolve (name, location) {
  const component = resolveComponent(name)
  ensure.that(component, value => !is.string(value), `No component '${name}' registered for ${location}`)
  return component
}
function resolveField (field) {
  return resolve(field.component, `the field '${field.path}'`)
}
// Components injected into the slots of a field, by slot name and in their declaration order. Resolved during
// rendering, so that they follow the schema patches.
function resolveSlots (field) {
  assert.that(field.slots, value => value === undefined || is.plainObject(value), `Invalid slots for the field '${field.path}'`)
  const slots = []
  for (const [name, value] of Object.entries(field.slots ?? {})) {
    if (is.nil(value)) continue
    const descriptors = is.array(value) ? value : [value]
    // A slot without components is not provided, so that the field component keeps its own content for it
    if (descriptors.length > 0) slots.push({ name, components: descriptors.map(descriptor => resolveInjected(field, name, descriptor)) })
  }
  return slots
}
function resolveInjected (field, slotName, descriptor) {
  const location = `the '${slotName}' slot of the field '${field.path}'`
  assert.that(descriptor, value => is.plainObject(value) && is.nonEmptyString(value.component) && (value.props === undefined || is.plainObject(value.props)), `Invalid component descriptor in ${location}`)
  return { component: resolve(descriptor.component, location), props: descriptor.props }
}
</script>
