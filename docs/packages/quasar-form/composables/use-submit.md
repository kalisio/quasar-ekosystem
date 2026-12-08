---
title: useSubmit
description: Submit the values validated by a form, with optional preparation and processing hooks.
---

# useSubmit

## Usage

### Signature

```js
useSubmit(form, options)
```

### Description

Validates a form, then submits the validated values. The form is a [useForm](./use-form.md) instance, a [QeForm](../components/qe-form.md) instance, or a ref to either instance. The ref is read when the submission starts, so the composable can be created before QeForm is mounted.

`submit()` runs the following steps:

1. Sets `submitting` to `true`. From this point, requests share the submission, including requests made by a synchronous watcher of `submitting`.
2. Validates the form with `validate()`, after a microtask.
3. Resolves to `undefined` when validation returns an invalid result or no result. Standalone `useForm()` can return no result when validation becomes obsolete, including when its validator rejects. QeForm retries obsolete results while its request is active.
4. Passes the [validated values](./use-form.md#validation) of the result to `before()`, which returns the payload. Without `before()`, the payload is the validated values.
5. Passes the payload to `action()`.
6. Passes the result of `action()` to `after()`.
7. Clears the running submission and sets `submitting` to `false` before settling the promise. On success, the promise resolves to the result of `action()`.

An error thrown by a synchronous watcher of `submitting`, when it changes to `true` or back to `false`, affects neither the submission nor its outcome, and `submitting` changes nonetheless. The error is reported through common-core’s shared logger, under the `['quasar-form', 'use-submit']` category. A failure of the logger itself never interrupts the submission, since the shared logger ignores its own failures.

Resetting or unmounting QeForm can cancel its pending validation and skip submission. Once validation has returned valid values to `useSubmit()`, the hooks and action run independently of the form lifecycle. An action that has already started continues through reset or unmount.

Each option can be synchronous or asynchronous. The payload never comes from the live form values. A change made to the form during the submission leaves the payload unchanged. A payload that `before()` transforms is not validated again.

A submission requested while another one runs receives the promise of the running one. It is not queued, so the action runs once. Once `submitting` is back to `false`, a request starts a new submission. Errors thrown by the validation, a hook or the action reject `submit()`. The composable shows no notification and does not navigate or reset the form. Handle those in the caller or in `after()`.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `form` | object or ref | yes | Form instance or ref to a form instance. |
| `options.before` | function | no | Receives the validated values and returns the payload. |
| `options.action` | function | yes | Receives the payload and performs the submission. |
| `options.after` | function | no | Receives the result of the action after a successful submission. |

### Returns

| Property | Description |
| --- | --- |
| `submit()` | Starts a submission, or returns the running one. Resolves to the result of the action, or `undefined` when nothing is submitted. |
| `submitting` | Read-only ref indicating whether a submission is running. |

### Throws

An `AssertionError` when `form` is neither a form instance nor a ref, when `options` is not a plain object, when `action` is not a function, or when `before` or `after` is defined but is not a function. `submit()` rejects with an `AssertionError` when the ref holds no form.

### Examples

```vue
<script setup>
import { ref } from 'vue'
import { QeForm, useSubmit } from '@kalisio/quasar-form'
import schema from './profile-schema.json'
import { profiles } from './services.js'

const form = ref()
const { submit, submitting } = useSubmit(form, {
  before: values => ({ ...values, source: 'profile-form' }),
  action: payload => profiles.create(payload),
  after: profile => console.log(`Profile ${profile.id} created`)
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
import { profile, profiles } from './services.js'

const form = useForm(schema, profile, { fields: ['/personal'] })
const { submit } = useSubmit(form, { action: values => profiles.patch(profile.id, values) })
```
