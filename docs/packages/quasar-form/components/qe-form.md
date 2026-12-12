---
title: QeForm
description: Render a schema-driven form and manage its validation lifecycle.
---

# QeForm

Import `QeForm` from `@kalisio/quasar-form` and pass an [enriched schema](../schema.md). QeForm renders the registered fields and their validation feedback. The parent provides actions such as validation and submission. See [field definitions](../schema.md#field-definitions) for component registration.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `schema` | `object` | Yes | — | Enriched JSON Schema. |
| `values` | `object` | No | `undefined` | Starting values. The form edits its own copy and never modifies this object. |
| `fields` | `array` | No | `undefined` | JSON Pointers for [field selection](../schema.md#field-selection). |
| `fieldProps` | `object` | No | `undefined` | Shared props for grouped and ungrouped fields in every layout. |
| `handlers` | `object` | No | `undefined` | [Change handlers](../composables/use-form.md#change-handlers), keyed by JSON Pointer. |
| `layout` | string | No | `'flat'` | Group presentation. |

The form reads `schema`, `values`, `fields` and `handlers` during setup and fills missing values from schema defaults. Use the exposed methods to change values or patch the current schema. To initialize a different form from new props, remount QeForm.

## Shared field props

Pass `fieldProps` to set defaults for each field component. QeForm shallowly merges them with each field's schema `props` and then resolves [translations](../schema.md#internationalization). Field-specific values take precedence, including `false`. A field-specific object replaces the shared object for that prop.

Shared props update reactively and leave the schema and field descriptors intact. Slot components get their props from their own descriptors. If a field uses a different Quasar appearance, explicitly set the shared appearance flag to `false` on that field and enable the desired flag.

```html
<QeForm :schema="schema" :values="values" :field-props="{ outlined: true, dense: true, hideBottomSpace: true }" />
```

## Layout

Ungrouped fields are always visible above the groups.

- `flat` renders each group as a section with an optional label.
- `collapsible` renders initially open expansion sections with labels and icons.
- `tabs` renders labeled tabs with icons and initially selects the first group. Visited panels stay mounted while the tab layout is active.

Collapsible sections and tabs indicate when a group has errors. Validation includes selected fields in every group, even when their controls are hidden or have yet to mount.

## Field contract

QeForm passes the following bindings to the registered field component alongside its [schema props and slots](../schema.md#field-definitions).

| Name | Type | Description |
| --- | --- | --- |
| `modelValue` | any | Current value at the field path. |
| `error` | boolean | Whether the field has validation errors. |
| `errorMessage` | string or undefined | Message from the first error. |

| Name | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | any | New field value. |
| `update:loading` | boolean | Optional field loading state. |

Value updates are queued through `setValue()`. QeForm clears a field's loading state when its component unmounts. Quasar components such as `QInput` and `QSelect` already implement this contract. For controls such as `QToggle`, see [field.adapt()](../utilities/field.md#adapt).

## Exposed state and methods

Access these members on a QeForm template ref. Vue unwraps exposed refs on the component instance. The data and schema methods accept the same paths and parameters as [useForm](../composables/use-form.md#returns).

| Name | Description |
| --- | --- |
| `values` | Read-only reactive model. |
| `errors` | Read-only array of current validation errors. |
| `valid` | `undefined` before validation or after invalidation, otherwise a Boolean. |
| `validating` | Whether the model validator is running. |
| `loading` | Whether a form operation is queued or running, or a mounted field is reporting loading. |
| `getValue(path)` | Reads the current value at a path. |
| `setValue(path, value)` | Queues a write and resolves when its change cascade finishes. |
| `getSchema(path)` | Reads a live, read-only node of the enriched schema. |
| `patchSchema(path, patch)` | Queues a [schema patch](../composables/use-form.md#dynamic-schema). |
| `validate()` | Resolves with the current [validation result](../composables/use-form.md#validation), including the validated `values`, or `undefined` if cancelled by reset or unmount. |
| `reset()` | Cancels the component’s validation request and queues restoration of the initial schema, values and validation state. |

## Validation and revalidation

The first validation starts when the parent calls `validate()`. Requests made while it is pending share the same promise. QeForm waits for queued form operations and retries when a change makes a validation obsolete, whether its validator resolves or rejects. It waits on the operation queue independently of field-reported loading.

After an invalid result, a value change or a patch that changes the effective validation schema clears the old results and triggers revalidation. Automatic revalidation continues while the form is invalid. A valid result or a reset ends that cycle. Unmounting cancels the component request and invalidates any running validation. Resetting or unmounting can stop a pending validation for submission. See [useSubmit](../composables/use-submit.md) for the submission lifecycle.

## Examples

Save the [form schema example](../schema.md) as `profile-schema.json` and register its named field components. Seed a field and read the validated values from the validation result.

```vue
<script setup>
import { ref } from 'vue'
import { QeForm } from '@kalisio/quasar-form'
import schema from './profile-schema.json'

const form = ref()
const values = { personal: { firstName: 'Ada' } }

async function submit () {
  const result = await form.value.validate()
  if (result?.valid) console.log(result.values.personal.firstName)
}
</script>

<template>
  <QeForm ref="form" :schema="schema" :values="values" layout="tabs" />
  <button type="button" @click="submit">Submit</button>
</template>
```
