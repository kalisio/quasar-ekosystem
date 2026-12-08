---
title: QeForm
description: Render a schema-driven form and manage its validation lifecycle.
---

# QeForm

Import `QeForm` from `@kalisio/quasar-form` and pass an [enriched schema](../schema.md). Register the components named by the schema with `app.component()`. QeForm renders a container for the fields. The parent provides actions such as validation and submission.

## Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `schema` | Object | Required | Enriched JSON Schema. |
| `values` | Object | `undefined` | Starting values. The form edits its own copy and never modifies this object. |
| `fields` | Array | `undefined` | JSON Pointers for [field selection](../schema.md#field-selection). |
| `handlers` | Object | `undefined` | [Change handlers](../composables/use-form.md#change-handlers), keyed by JSON Pointer. |
| `layout` | string | `'flat'` | Group presentation. |

The form reads `schema`, `values`, `fields` and `handlers` during setup and fills missing values from schema defaults. Use the exposed methods to change values or patch the current schema. To initialize a different form from new props, remount QeForm.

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

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | any | New field value. |
| `update:loading` | boolean | Optional field loading state. |

Value updates are queued through `setValue()`. QeForm clears a field's loading state when its component unmounts. Quasar components such as `QInput` and `QSelect` already implement this contract. For controls such as `QToggle`, see [field.adapt()](../utilities/field.md#adapt).

## Exposed state and methods

Access the following members on a QeForm template ref. Vue unwraps the exposed refs on the component instance. The exposed `values` property is the read-only reactive model created from a copy of the `values` prop and the schema defaults. It is edited by the form, unlike the prop, which is only read during setup. Read it to inspect current data and use `setValue()` to update it.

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

After an invalid result, a value change or a patch that changes the effective validation schema clears the old results and triggers revalidation. Automatic revalidation continues while the form is invalid. A valid result or a reset ends that cycle. Unmounting cancels the component request and invalidates any running validation. Resetting or unmounting can stop a pending validation for submission. A submission action that has already started continues. [useSubmit](../composables/use-submit.md)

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
