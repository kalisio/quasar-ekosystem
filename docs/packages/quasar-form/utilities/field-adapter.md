---
title: fieldAdapter()
description: Use existing Vue and Quasar components as form fields.
---

# fieldAdapter()

`fieldAdapter(options?)` creates an adapter for [FieldRegistry](../models/field-registry.md). The wrapped component uses Vue’s `modelValue` and `update:modelValue` convention. The adapter forwards those bindings, optional `update:loading` events, attributes and slots.

The wrapper consumes `errors` and `values`. Supply `options.props({ modelValue, errors, values })` to convert them into props understood by the wrapped component. The function runs during rendering. Mapped props take precedence over forwarded attributes, and the adapter’s model and update bindings take precedence over both.

## Adapt Quasar inputs

In the form sandbox, `QInput` and `QSelect` share a mapping that displays the first error. `QToggle` uses the forwarding behavior alone.

```js
import { QInput, QSelect, QToggle } from 'quasar'
import { FieldRegistry, fieldAdapter } from '@kalisio/quasar-form'

const quasarField = fieldAdapter({
  props: ({ errors }) => ({
    error: errors.length > 0,
    errorMessage: errors[0]?.keyword === 'required'
      ? 'This field is required'
      : errors[0]?.message
  })
})

const registry = new FieldRegistry()
registry.register('QInput', QInput, quasarField)
registry.register('QSelect', QSelect, quasarField)
registry.register('QToggle', QToggle, fieldAdapter())
```
