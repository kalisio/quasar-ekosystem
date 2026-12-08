---
title: useField
description: Derive error display state from an errors prop.
---

# useField

## Usage

### Signature

```js
useField(props)
```

### Description

Derives error state in a component that declares an `errors` prop. [QeForm](../components/qe-form.md#field-contract) supplies Quasar's `error` and `errorMessage` bindings to its fields. A component using `useField` takes its error array from its caller.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `props` | object | yes | Component props. |
| `props.errors` | object[] | no | Validation errors with optional messages. |

### Returns

| Name | Type | Description |
| --- | --- | --- |
| `hasError` | `ComputedRef<boolean>` | Whether at least one error exists. |
| `errorMessage` | `ComputedRef<string>` | First error message, or an empty string. |

### Examples

```vue
<script setup>
import { QInput } from 'quasar'
import { useField } from '@kalisio/quasar-form'

const props = defineProps(['errors'])
const value = defineModel()
const { hasError, errorMessage } = useField(props)
</script>

<template>
  <QInput v-model="value" :error="hasError" :error-message="errorMessage" />
</template>
```
