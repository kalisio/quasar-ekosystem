import { defineComponent, h } from 'vue'
import { assert, is } from '@kalisio/common-core/predicates'

// Returns an adapter, for ComponentRegistry, that turns a component into a field. The field consumes errors and values,
// forwards the model, the loading state, its attributes and its slots, and passes the props computed by the optional
// props function, which receives the model value, the errors and the form values.
export function fieldAdapter (options = {}) {
  assert.that(options, is.plainObject, 'options must be a plain object')
  const { props: mapProps } = options
  assert.that(mapProps, value => value === undefined || is.function(value), 'props must be a function')
  return component => defineComponent({
    name: 'FieldAdapter',
    // Forwarded explicitly, so that they reach the adapted component once and give way to the mapped props
    inheritAttrs: false,
    props: {
      modelValue: { type: null, default: undefined },
      errors: { type: Array, default: () => [] },
      values: { type: Object, default: undefined }
    },
    emits: ['update:modelValue', 'update:loading'],
    setup (props, { attrs, slots, emit }) {
      // Mapped during rendering, so that they follow the model, the errors and the values
      return () => h(component, {
        ...attrs,
        ...mapProps?.({ modelValue: props.modelValue, errors: props.errors, values: props.values }),
        // Last, so that neither the attributes nor the mapped props can override the field contract
        modelValue: props.modelValue,
        'onUpdate:modelValue': value => emit('update:modelValue', value),
        'onUpdate:loading': value => emit('update:loading', value)
      }, slots)
    }
  })
}
