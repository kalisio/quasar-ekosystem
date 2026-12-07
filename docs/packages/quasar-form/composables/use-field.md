---
title: useField()
description: Implement the field contract and derive error display state.
---

# useField()

## Field contract

[QeForm](../components/qe-form.md) supplies these bindings to each field component alongside the bindings in `field.props`.

| Prop | Value |
| --- | --- |
| `modelValue` | Current value at the field’s path. |
| `values` | Read-only reactive values for the entire form. |
| `errors` | Read-only validation errors at or below the field’s path, including required errors associated with the missing property. |

| Event | Behavior |
| --- | --- |
| `update:modelValue` | Sends a new value through the form’s queued `setValue()` operation. |
| `update:loading` | Optionally reports a Boolean loading state. QeForm clears that field’s loading state when its component unmounts. |

Implement this contract in a custom component, or use [fieldAdapter()](../utilities/field-adapter.md) to wrap an existing component.

## Error display

`useField(props)` reads reactive `props.errors` and returns two computed refs.

| Ref | Value |
| --- | --- |
| `hasError` | Whether the field has at least one error. |
| `errorMessage` | Message from the first error, or an empty string. |

```vue
<script setup>
import { QInput } from 'quasar'
import { useField } from '@kalisio/quasar-form'

const props = defineProps(['modelValue', 'values', 'errors'])
const emit = defineEmits(['update:modelValue'])
const { hasError, errorMessage } = useField(props)
</script>

<template>
  <QInput
    :model-value="props.modelValue"
    :error="hasError"
    :error-message="errorMessage"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
```
