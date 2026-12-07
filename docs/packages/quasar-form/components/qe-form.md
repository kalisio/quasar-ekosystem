---
title: QeForm
description: Render a schema-driven form and manage its validation lifecycle.
---

# QeForm

Import `QeForm` from `@kalisio/quasar-form` and pass an [enriched schema](../schema.md) and a [field registry](../models/field-registry.md). QeForm renders a container for the fields. The parent provides actions such as validation and submission.

| Prop | Type | Default | Behavior |
| --- | --- | --- | --- |
| `registry` | FieldRegistry | Required | Resolves the component names used by fields. |
| `schema` | Object | Required | Enriched JSON Schema. |
| `initialValues` | Object | `undefined` | Starting values, completed with schema defaults. |
| `fields` | Array | `undefined` | JSON Pointers selecting fields or their parent properties. |
| `handlers` | Object | `undefined` | [Change handlers](../composables/use-form.md#change-handlers), keyed by JSON Pointer. |
| `collapsible` | Boolean | `false` | Renders named groups as expandable sections. |

The form reads `schema`, `initialValues`, `fields` and `handlers` during setup. Use the exposed methods to change values or patch the current schema. To initialize a different form from new props, remount QeForm.

## Collapsible groups

Set `collapsible` to render each group as an initially open Quasar `QExpansionItem` with its label and icon. A group header uses `text-negative` when any field in the group has validation errors, including when the group is closed. Ungrouped fields always stay visible. With the default presentation, each group is a plain section with an optional label.

## Exposed state and methods

Access the following members on a QeForm template ref. Vue unwraps the exposed refs on the component instance.

| Member | Behavior |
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
| `validate()` | Resolves with the current validation result, or `undefined` if cancelled by reset or unmount. |
| `reset()` | Cancels the component’s validation request and queues restoration of the initial schema, values and validation state. |

## Validation and revalidation

The first validation starts when the parent calls `validate()`. Requests made while it is pending share the same promise. QeForm waits for queued form operations and retries when a change makes a result obsolete. It waits on the operation queue independently of field-reported loading.

After an invalid result, a value change or a patch that changes the effective validation schema clears the old results and triggers revalidation. Automatic revalidation continues while the form is invalid. A valid result or a reset ends that cycle. Unmounting cancels the component request and invalidates any running validation.
