import { defineComponent, h } from 'vue'
import { QField } from 'quasar'
import { assert, is } from '@kalisio/common-core/predicates'

// Turns a component without the Quasar field contract, such as QToggle or QSlider, into a field: a QField that renders
// the component in its control slot. The attributes of the field, such as label, hint, error, errorMessage, loading or
// outlined, configure the QField, and controlProps configure the component, which receives the model value and the
// disabled and readonly states of the field. The native slots of QField are forwarded, except the control slot.
function adapt (component) {
  assert.that(component, value => is.plainObject(value) || is.function(value), 'component must be a Vue component')
  return defineComponent({
    name: 'FieldAdapter',
    inheritAttrs: false,
    props: {
      modelValue: { type: null, default: undefined },
      controlProps: { type: Object, default: undefined },
      disable: { type: Boolean, default: false },
      readonly: { type: Boolean, default: false }
    },
    emits: ['update:modelValue', 'update:loading'],
    setup (props, { attrs, slots, emit }) {
      // Ignored while the field cannot be edited, for the components that have no readonly state
      function update (value) {
        if (!props.disable && !props.readonly) emit('update:modelValue', value)
      }

      function renderControl () {
        return h(component, {
          ...props.controlProps,
          modelValue: props.modelValue,
          // Omitted when false, so that the components without a disabled state receive no attribute. Vue omits the
          // readonly boolean attribute itself.
          disable: props.disable || undefined,
          readonly: props.readonly,
          'onUpdate:modelValue': update,
          'onUpdate:loading': value => emit('update:loading', value)
        })
      }

      return () => {
        assert.that(slots.control, value => value === undefined, 'The control slot of an adapted field is reserved for its component')
        // Rendered as a div rather than a label, which would forward its clicks to a button injected into the field
        return h(QField, {
          tag: 'div',
          ...attrs,
          modelValue: props.modelValue,
          disable: props.disable,
          readonly: props.readonly,
          // Emitted when a clearable field is cleared
          'onUpdate:modelValue': update
        }, { ...slots, control: renderControl })
      }
    }
  })
}

export const field = {
  adapt
}
