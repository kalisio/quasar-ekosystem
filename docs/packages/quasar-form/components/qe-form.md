---
title: QeForm
description: Render a schema-driven form and manage its validation lifecycle.
---

# QeForm

Import `QeForm` from `@kalisio/quasar-form` and pass an [enriched schema](../schema.md). QeForm renders the registered fields and their validation feedback. The parent provides actions such as validation and submission. See [field definitions](../schema.md#field-definitions) for component registration.

The form reads `schema`, `values`, `fields` and `handlers` during setup and fills missing values from schema defaults. Use the exposed methods to change values or patch the current schema. To initialize a different form from new props, remount QeForm.

See the [field contract](../schema.md#field-contract) for control bindings and the [validation lifecycle](../model.md#automatic-revalidation-in-qeform) for automatic revalidation and cancellation.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `schema` | `object` | Yes | — | Enriched JSON Schema. |
| `values` | `object` | No | `undefined` | Starting values. The form edits its own copy and never modifies this object. |
| `fields` | `array` | No | `undefined` | JSON Pointers for [field selection](../schema.md#field-selection). |
| `fieldProps` | `object` | No | `undefined` | [Shared props](../schema.md#shared-field-props) for grouped and ungrouped fields in every layout. |
| `handlers` | `object` | No | `undefined` | [Change handlers](../model.md#change-handlers), keyed by JSON Pointer. |
| `layout` | `string` | No | `'flat'` | [Group presentation](../schema.md#group-layouts) using `flat`, `collapsible` or `tabs`. |

## Properties

Vue unwraps the exposed refs on the component instance. Use the template ref to read these properties and call the methods below.

| Name | Type | Readonly | Description |
| --- | --- | --- | --- |
| `values` | `object` | Yes | Read-only reactive model. |
| `errors` | `object[]` | Yes | Read-only array of current validation errors. |
| `valid` | `boolean \| undefined` | Yes | `undefined` before validation or after invalidation, otherwise a Boolean. |
| `validating` | `boolean` | Yes | Whether the model validator is running. |
| `loading` | `boolean` | Yes | Whether a form operation is queued or running, or a mounted field is reporting loading. |

## Methods


### getValue

Reads the current model. An empty path selects the root.

#### Signature

```js
form.value.getValue(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string \| string[]` | Yes | — | JSON Pointer, dot path or path segments. |

#### Returns

| Type | Description |
| --- | --- |
| `any` | Current value or `undefined` for a missing path. |

### setValue

Queues a write and runs the affected [change handlers](../model.md#change-handlers).

#### Signature

```js
form.value.setValue(valuePath, value)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `valuePath` | `string \| string[]` | Yes | — | Non-root value path. |
| `value` | `any` | Yes | — | New value, including `undefined`. |

#### Returns

| Type | Description |
| --- | --- |
| `Promise<void>` | Resolves when the change cascade finishes. |

#### Throws

Rejects for invalid writes or failed handlers. Applied changes are retained.

### getSchema

Looks up a node in the enriched schema.

#### Signature

```js
form.value.getSchema(schemaPath)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `schemaPath` | `string` | Yes | — | Data-relative JSON Pointer. Use an empty string for the root. |

#### Returns

| Type | Description |
| --- | --- |
| `Readonly<object> \| boolean` | Live read-only object or a boolean subschema. |

#### Throws

Throws `RangeError` for an unknown path.

### patchSchema

Queues a [schema patch](../model.md#dynamic-schema) without changing the model values.

#### Signature

```js
form.value.patchSchema(schemaPath, patch)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `schemaPath` | `string` | Yes | — | Data-relative JSON Pointer. Use an empty string for the root. |
| `patch` | `object` | Yes | — | Replacement validation keywords and merged field metadata. |

#### Returns

| Type | Description |
| --- | --- |
| `Promise<void>` | Resolves when the patch has been applied. |

#### Throws

Rejects for invalid targets, unsupported structural edits or compilation errors.

### validate

Waits for the operation queue and retries stale checks. Concurrent callers share the pending promise. Field-reported loading alone does not delay validation.

#### Signature

```js
form.value.validate()
```

#### Returns

| Type | Description |
| --- | --- |
| `Promise<object \| undefined>` | The [validation result](../model.md#validation) or `undefined` after reset or unmount. |

#### Throws

A current validator failure rejects the promise. Invalid data resolves with `valid: false`.

### reset

Cancels pending validation and queues restoration of the initial schema, values and validation state.

#### Signature

```js
form.value.reset()
```

#### Returns

| Type | Description |
| --- | --- |
| `Promise<void>` | Resolves after earlier operations and the reset finish. |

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

Apply the same appearance to all fields in the preceding example.

```html
<QeForm ref="form" :schema="schema" :values="values" :field-props="{ outlined: true, dense: true, hideBottomSpace: true }" />
```
