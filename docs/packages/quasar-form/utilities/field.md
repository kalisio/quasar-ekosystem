---
title: field
description: Turn a control without the Quasar field contract into a field based on QField.
---

# field

Adapt Vue controls to the [QeForm field contract](../schema.md#field-contract).

The `field` namespace is exported from `@kalisio/quasar-form`.

## adapt

Returns a field component that renders `component` in the `control` slot of a [QField](https://quasar.dev/vue-components/field/), so that a control without the Quasar field contract, such as `QToggle` or `QSlider`, has the label, the hint, the validation errors, the loading state and the styling of the other fields. Quasar fields such as `QInput`, `QSelect` and `QFile` already follow the field contract and are used without adaptation.

- The attributes of the field, such as `label`, `stackLabel`, `hint`, `error`, `errorMessage`, `loading`, `outlined` or `clearable`, configure the `QField`, which is rendered as a `div`.
- `controlProps` configures the component. The adapter supplies the model value, disabled and readonly states, and update listeners.
- The component receives the model value, and its updates are emitted by the field. Clearing a clearable field emits `null`.
- `disable` and `readonly` apply to the `QField` and to the component. The updates of the component are ignored while the field is disabled or readonly, including for components that have no readonly state.
- The `update:loading` events of the component are emitted by the field.
- The native slots of `QField`, such as `before`, `prepend`, `append`, `after` or `hint`, are forwarded. The `control` slot is reserved for the component.

The component may be asynchronous, as created by `defineAsyncComponent()`. Each call returns a new component, to register in the application with `app.component()`.

### Signature

```js
field.adapt(component)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `component` | `object` \| `function` | Yes | — | The Vue component to render in the field |

### Returns

| Type | Description |
| --- | --- |
| Vue component | A QField wrapper for the supplied control. |

The returned component supports these props and events.

| Name | Kind | Description |
|------|------|-------------|
| `modelValue` | prop | Value of the field and of the component |
| `controlProps` | prop | Props passed to the control. |
| `disable` | prop | Disables the field and the component |
| `readonly` | prop | Makes the field and the component readonly |
| `update:modelValue` | event | Emitted when the component or the clearing of the field changes the value |
| `update:loading` | event | Emitted when the component reports its loading state |

### Throws

Development assertions reject an invalid component when adapting it and a reserved `control` slot when rendering the adapted field.

### Examples

```js
import { QSlider, QToggle } from 'quasar'
import { field } from '@kalisio/quasar-form'

app.component('QToggleField', field.adapt(QToggle))
app.component('QSliderField', field.adapt(QSlider))
```

Use the registered slider in a schema. This example assumes the app also registers an `InfoButton` component for the append slot.

```js
const schema = {
  type: 'object',
  properties: {
    frequency: {
      type: 'integer',
      minimum: 1,
      maximum: 7,
      field: {
        component: 'QSliderField',
        props: {
          label: 'Newsletters per week',
          stackLabel: true,
          outlined: true,
          controlProps: { min: 1, max: 7, markers: true }
        },
        slots: {
          append: { component: 'InfoButton', props: { tooltip: 'Available once subscribed to the newsletter' } }
        }
      }
    }
  }
}
```
