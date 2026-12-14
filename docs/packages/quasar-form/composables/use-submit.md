---
title: useSubmit
description: Submit the values validated by a form, with optional preparation and processing hooks.
---

# useSubmit

Validates a form, then submits the validated values. The form is a [useForm](./use-form.md) instance, a [QeForm](../components/qe-form.md) instance, or a ref to either instance. The ref is read when the submission starts, so the composable can be created before QeForm is mounted.

Concurrent calls to `submit()` share the same promise. The call validates the form first. If validation returns an invalid result or no result, the promise resolves to `undefined`. Validation, hook, and action failures reject the promise.

The hooks and action may be synchronous or asynchronous. Each step waits for the previous one. On success, `before()` can transform the [validated values](../model.md#validation) into a payload. Otherwise, the validated values become the payload. `action()` receives that payload, and `after()` receives the action result. The promise resolves to the action result after all hooks finish. A transformed payload skips further validation.

Resetting or unmounting QeForm can cancel pending validation. Once `useSubmit()` receives a valid result, the hooks and action run independently of subsequent form changes.

## Signature

```js
useSubmit(form, options)
```

## Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `form` | object or ref | Yes | — | Form instance or ref to a form instance. |
| `options.before` | function | No | — | Receives the validated values and returns the payload. |
| `options.action` | function | Yes | — | Receives the payload and performs the submission. |
| `options.after` | function | No | — | Receives the result of the action after a successful submission. |

## Returns

| Type | Description |
| --- | --- |
| `() => Promise<unknown>` | `submit()` starts a submission, or returns the running one. Resolves to the result of the action, or `undefined` when nothing is submitted. |
| `Readonly<Ref<boolean>>` | `submitting` indicates whether a submission is running. |

## Throws

Development assertions throw `AssertionError` when `form` is neither a form instance nor a ref, when `options` is not a plain object, when `action` is not a function, or when `before` or `after` is defined but is not a function. In development, `submit()` rejects with an `AssertionError` when the ref holds no form.

## Examples

Save the [form schema example](../schema.md) as `profile-schema.json` and register its named field components. This example uses a local action so it can run without a backend.

```vue
<script setup>
import { ref } from 'vue'
import { QeForm, useSubmit } from '@kalisio/quasar-form'
import schema from './profile-schema.json'

const form = ref()
const { submit, submitting } = useSubmit(form, {
  before: values => ({ ...values, source: 'profile-form' }),
  action: payload => ({ id: 1, ...payload }),
  after: profile => console.log(`Profile ${profile.id} saved`)
})
</script>

<template>
  <QeForm ref="form" :schema="schema" />
  <button type="button" :disabled="submitting" @click="submit()">Save</button>
</template>
```

With a field selection, the payload passed to `action()` without a `before()` hook contains only the selected values. [Field selection](../schema.md#field-selection)

```js
import { useForm, useSubmit } from '@kalisio/quasar-form'
import schema from './profile-schema.json'
const form = useForm(schema, { personal: { firstName: 'Ada' } }, { fields: ['/personal'] })
const { submit } = useSubmit(form, { action: values => values })
console.log(await submit()) // { personal: { firstName: 'Ada' } }
```
