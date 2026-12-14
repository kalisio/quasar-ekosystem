---
title: useForm
description: Manage form values, validation, change handlers and schema patches.
---

# useForm

Creates a form model from an [enriched schema](../schema.md). Import it from `@kalisio/quasar-form` to manage a form directly from Vue. [QeForm](../components/qe-form.md) uses it internally.

The composable creates its own reactive model without requiring a mounted component. Read refs through `.value`. External writes run in order. See [the form model](../model.md) for validation, queued changes and reset behavior.

## Signature

```js
useForm(source, initialValues, options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `source` | object | Yes | — | Enriched form schema. |
| `initialValues` | object | No | — | Starting values. |
| `options` | `object` | No | `{}` | Selection and handler configuration. |
| `options.fields` | string[] | No | — | JSON Pointers for [field selection](../schema.md#field-selection). |
| `options.handlers` | object | No | — | [Change handlers](../model.md#change-handlers) keyed by JSON Pointer. |

## Returns

The returned object exposes the following state and methods. Read `effectiveSchema` through the form object to track replacement after a patch.

| Type | Description |
| --- | --- |
| `Readonly<object>` | `values` — Read-only reactive model, initialized with the supplied values and defaults. |
| `Array<Readonly<object>>` | `fields` — Selected field descriptors in schema order. The descriptors are read-only and reflect field metadata patches. |
| `object[]` | `groups` — Group descriptors with their selected field descriptors. |
| `object[]` | `ungrouped` — Selected field descriptors outside the groups. |
| `Readonly<object>` | `effectiveSchema` — Read-only validation schema with UI metadata stripped and field selection applied. |
| `Readonly<ComputedRef<ErrorObject[]>>` | `errors` — Read-only ref containing the current validation errors. |
| `ComputedRef<boolean \| undefined>` | `valid` — Computed ref holding `undefined` for an unvalidated model, or a Boolean after validation. |
| `ComputedRef<boolean>` | `validating` — Computed ref indicating whether validation is running. |
| `Readonly<Ref<boolean>>` | `loading` — Read-only ref indicating whether an operation is queued or running. |

| Method | Returns | Description |
| --- | --- | --- |
| `getValue(path)` | Value at the path, or `undefined` | Reads the current model. |
| `setValue(valuePath, value)` | `Promise<void>` | Queues a write and resolves when its change cascade finishes. |
| `getSchema(schemaPath)` | Read-only schema object or `boolean` | Reads the enriched schema at a JSON Pointer. An unknown path throws a `RangeError`. |
| `patchSchema(schemaPath, patch)` | `Promise<void>` | Queues a [schema patch](../model.md#dynamic-schema). |
| `validate()` | Promise of a [validation result](../model.md#validation) or `undefined` | Validates after queued operations settle. Resolves to `undefined` if superseded. |
| `getErrors(path)` | Read-only array of Ajv errors | Reads [errors associated with a field](../utilities/schema.md#getfielderrors). |
| `resetValidation()` | `undefined` | Clears validation results and makes running validations obsolete immediately. |
| `reset()` | `Promise<void>` | Queues restoration of the initial values, schema and validation state. |

Value access accepts common-core paths such as `'/personal/firstName'`, `'personal.firstName'` and `['personal', 'firstName']`. An empty path reads the whole model. Writes require a non-root path. An equal write at an existing path leaves it as is. Writing `undefined` sets the property to `undefined`.

## Throws

Development assertions check the schema, initial values, options and field selection. Invalid field definitions and schema compilation errors can prevent creation. See [operation failures](../model.md#serialization-and-reset) for asynchronous changes.

## Examples

Save the [form schema example](../schema.md) as `profile-schema.json` before running this example.

```js
import { useForm } from '@kalisio/quasar-form'
import schema from './profile-schema.json'

const form = useForm(schema, { personal: { firstName: 'Ada' } }, {
  fields: ['/personal/firstName']
})

await form.setValue('/personal/firstName', 'Grace')
const result = await form.validate()
if (result?.valid) {
  console.log(form.getValue('/personal/firstName'))
}
```
