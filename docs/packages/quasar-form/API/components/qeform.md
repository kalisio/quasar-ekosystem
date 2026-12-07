---
title: QeForm
description: Render and validate a reactive form from JSON Schema and registered Vue field components.
---

# QeForm

`QeForm` renders fields declared in a JSON Schema. Install the quasar-form Vue plugin to register `QeForm` and register the field components named by your schema in the Vue app.

```vue
<script setup>
import { useTemplateRef } from 'vue'

const form = useTemplateRef('form')
const schema = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      minLength: 3,
      field: { component: 'TextInput', props: { label: 'Name' } }
    },
    email: {
      type: 'string',
      format: 'email',
      field: { component: 'TextInput', class: 'col-12 col-sm-6', props: { label: 'Email' } }
    }
  },
  required: ['name', 'email'],
  groups: [{ label: 'Contact', fields: ['/email'] }]
}
</script>

<template>
  <QeForm ref="form" :schema="schema" :initial-values="{ name: 'Ada' }" />
  <QBtn label="Validate" @click="form.validate()" />
</template>
```

## Props

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `schema` | `object` | Required | JSON Schema object with optional field and group metadata. |
| `initialValues` | `object` | `undefined` | Initial model. Missing values are filled from defaults in the complete schema. Explicit values such as `null`, `false`, `0`, and `''` are preserved. |
| `fields` | `string[]` | `undefined` | JSON Pointers selecting fields or their parent properties. Omit to render every declared field and validate the complete schema. An empty array renders no fields and validates a projected empty model. |
| `handlers` | `object` | `undefined` | Synchronous or asynchronous change handlers keyed by JSON Pointer. |

Props are read at setup. The form copies the schema and the initialized model. Use the exposed methods to change values or patch the schema, and remount the form to supply new initialization props or a new selection. Initialization runs neither validation nor change handlers. A selection controls rendering and the validation snapshot. The model still includes all initialized values. See [useForm](../composables/use-form.md) for default values, projection, and handler details.

## Schema-driven rendering

Declare a `field` on a property schema and set its `component` to a Vue component name. An unresolved name throws an error that identifies the field path. Field discovery follows named `properties` in schema order and stops below a property with its own field. The component for that property edits the entire value at its path.

The root `groups` array defines group order. A group's `fields` array lists exact JSON Pointers in display order. The first group to list a selected field claims it. Empty groups are omitted, and ungrouped fields are rendered first in schema order. Groups with a `label` render as sections with a title. Each group has a Quasar row and column gutters. A field's wrapper uses `field.class`, which defaults to `col-12`.

## Field component contract

The form forwards `field.props` and supplies these bindings.

| Prop or event | Description |
|------|-------------|
| `modelValue` | Current value at the field's path. Object and array values are read-only. |
| `values` | Complete reactive, read-only form model for fields that depend on other values. |
| `errors` | Read-only array of structured validation errors at or below the field path. Required errors are matched to the missing property. Ancestor errors remain available through the form's `errors` property. |
| `update:modelValue` | Standard Vue `v-model` update. Emit a new value to queue a model write. |
| `update:loading` | Optional Boolean event indicating that the field has asynchronous work in progress. |

## Exposed API

Read these properties from the component's template ref.

| Name | Description |
|------|-------------|
| `values` | Complete, deeply read-only reactive model. |
| `errors` | Read-only array of errors from the latest applicable validation. |
| `valid` | `undefined` until the current model has a validation result, then `true` or `false`. |
| `validating` | Whether validation is running. Waiting for the operation queue does not set this flag. |
| `loading` | Whether form operations are queued or running, or any mounted field reports loading. |

| Method | Description |
|------|-------------|
| `getValue(path)` | Reads from the full model. A missing value returns `undefined`. Use a JSON Pointer, a supported object path such as `contact.email`, or an array of path segments. |
| `setValue(path, value)` | Queues a write and returns a promise that settles after its handler cascade. |
| `getSchema(path = '')` | Returns the current read-only schema at a data path, or `undefined` for a missing path. The default empty path reads the root. |
| `patchSchema(path, patch)` | Synchronously merges a plain object into an existing property schema. Use the empty path to patch the root. Nested objects merge and arrays are replaced. |
| `validate()` | Returns a shared promise resolving to `{ valid, errors }` for the current model, or `undefined` if reset or unmount interrupts the request. |
| `reset()` | Queues restoration of the initialized values and schema and returns a promise that settles after restoration. |

Patches update field props, wrapper classes, component names, group labels, and validation constraints. Replacing a component preserves the model value at its path. Field paths and rendered group membership and order are fixed at setup. A patch that fails validation schema compilation leaves the previous schema in place. Defaults in a patch do not refill the model.

## Validation and revalidation

Call `await form.validate()` explicitly to start validation. The form waits for queued writes, their asynchronous cascades, and resets before taking a validation snapshot. Concurrent requests share a promise. If a change makes a result obsolete, the request waits for the queue to settle and retries against the latest snapshot.

After a failed result, effective model changes and changes to the effective validation schema trigger interactive revalidation. It continues until the form becomes valid or is reset. Field and group metadata patches, structurally equal writes, and patches that leave the effective validation schema unchanged preserve the validation state. After a successful validation, an effective change clears the result and the form waits for another explicit request.

## Loading

`loading` combines the operation queue with loading reported by each mounted field. For example, when two fields report loading, finishing one leaves the form loading until the other finishes. Replacement and unmount clear the departing field's contribution. Validation waits for the operation queue. A field's loading event is independent of validation and does not delay a snapshot.

## Reset and unmount

Reset immediately ends any validation request that was active or waiting and clears interactive revalidation. Restoration runs in queue order after any outstanding handler cascade. It restores the original schema, restores initialized values, removes later additions, and clears errors and validity without calling change handlers. Calling `validate()` immediately after `reset()` starts a new request that waits for the reset to finish. A late result from an interrupted validation cannot overwrite the restored state or a newer result.

Unmount also ends the current validation request and cleans up its queue wait. Handler cascades already started still settle their operation promises.

## Asynchronous errors

A handler failure rejects the corresponding `setValue()` promise. For writes initiated by a field's `update:modelValue` event, Vue reports the rejection through its component error handling. Writes applied before a failure remain in the model. The queue stays usable and pending validation can run against the resulting values once the queue settles.

Unexpected validator failures reject explicit requests and reach Vue's error handling during interactive revalidation. An invalid model produces a normal validation result with `valid: false`. Schema patch errors are synchronous. Inside a handler, use and await the context's `setValue()`. Awaiting the form's own `setValue()`, `reset()`, or `validate()` from that handler can deadlock the queue. See [useForm](../composables/use-form.md).

## Known limitations

- Layout supports rows and labeled groups. Collapsible groups, tabs, wizard steps, and submission are outside the current API.
- Each field component must implement the QeForm bindings. The legacy KForm fields use a different contract.
- Reset and unmount discard obsolete validation results. They cannot cancel work already executing inside a handler or validator.
