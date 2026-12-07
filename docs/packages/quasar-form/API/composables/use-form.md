---
title: useForm
description: Manage a reactive form model and validate it against a complete or projected JSON Schema.
---

# useForm

`useForm(schema, initialValues?, options?)` takes a JSON Schema object and optional initial values as a plain object. The composable lives in `src/composables/use-form.js`.

## Schema declarations

Add `field` to a property subschema to describe an editable field. The declaration requires a string `component`. The returned field includes the declaration's options, a `props` object that defaults to `{}`, and a `path` derived from the property's position in the data.

Use nested `properties` to declare nested fields. A property with its own `field` represents the entire value at that path. Field discovery stops there. Field discovery follows named `properties` in depth-first JavaScript property order.

Declare groups with the root `groups` array. Each group's `fields` array lists exact field paths in display order. Groups appear in declaration order. The first occurrence of a field claims it, unknown references are skipped, and empty groups are omitted. The remaining fields appear in `ungrouped` in schema order.

Use JSON Pointers in groups and in `options.fields`. Paths are relative to the data, so a field at `properties.contact.properties.email` has the path `/contact/email`. Escape `~` as `~0` and `/` as `~1` inside a property name. The empty string points to the root, and `/` points to a property with an empty name.

```js
const schema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    contact: {
      type: 'object',
      required: ['email'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          field: { component: 'QeTextField', props: { label: 'Email' } }
        },
        'office/code': {
          type: 'string',
          field: { component: 'QeTextField', props: { label: 'Office code' } }
        },
        recordId: { type: 'integer', default: 42 }
      }
    }
  },
  groups: [{ label: 'Contact', fields: ['/contact/email', '/contact/office~1code'] }]
}

const form = useForm(schema, { contact: { email: 'ada@example.com' } }, {
  fields: ['/contact']
})
```

## Model and value access

`values` is the complete, deeply read-only reactive model. Initialization applies defaults from the complete schema, including defaults under non-selected properties and properties with no field. Common-core applies defaults at the root and under named properties, creating missing objects when a descendant has a default. Explicit values such as `null`, `false`, `0`, and `''` are preserved. With no values or defaults, the model starts as `{}`. The form takes independent copies of the schema and initial data.

| API | Behavior |
|---|---|
| `getValue(path)` | Reads from the complete model. A missing property returns `undefined`. An empty path reads the root. |
| `setValue(path, value)` | Queues a write to the complete model and returns a promise that settles after its cascade. The assigned value is copied when the write runs. Root writes reject the promise. |
| `reset()` | Queues restoration of initialized values and returns a promise that settles after the reset. It restores the initial schema, removes later value additions, and clears validation state while preserving the root `values` object. |

Value access follows common-core object paths. For example, `'/contact/email'`, `'contact.email'`, and `['contact', 'email']` refer to the same property. Bracket notation supports array indexes and quoted property names, as in `'items[0].name'` or `"contact['office/code']"`.

## Change handlers

Provide an optional plain object as `options.handlers`. Each key is a canonical JSON Pointer and each value is a synchronous or asynchronous function. Handlers can observe any path in the complete model, including the root (`''`) and paths outside the field selection. Initialization and reset skip change handlers.

```js
const form = useForm(schema, initialValues, {
  handlers: {
    '/contact/email': async ({ value, setValue }) => {
      await setValue('/contact/emailDomain', value?.split('@')[1])
    }
  }
})

await form.setValue('/contact/email', 'ada@example.com')
```

The handler receives `{ path, value, previousValue, values, getValue, setValue }`. The `path` is the handler's declared pointer, `value` is its current value in the read-only model, and `previousValue` is a snapshot from before the earliest change pending for that handler. The `values` and `getValue` members read the complete model.

Structurally equal assignments to existing properties leave the model and validation state unchanged. A missing property differs from one holding `undefined`, even though both read as `undefined`. A write considers handlers at the written path, its ancestors, and its descendants. It skips each handler whose path still has the same value and property presence as its pending snapshot.

Each external write has its own cascade. For each write, overlapping handlers are considered in JavaScript object declaration order. An internal write processes its affected handlers before the calling handler resumes. If it reaches a handler already pending, it uses that handler's earliest pending snapshot and consumes that notification. A pending notification is skipped if the value and property presence revert to the snapshot before dispatch.

A cycle occurs when an effective notification would re-enter a handler already active in the cascade, including one suspended at an `await`. The cascade rejects with an error that lists the handler path chain. Cycle detection also runs in production.

## Asynchronous operations

External `form.setValue()` and `form.reset()` run in submission order, one at a time. Writes and resets start in a microtask. Await the returned promise before relying on the resulting model. The read-only `loading` ref is true while external operations are queued or running, including time spent waiting on handlers and their internal writes.

Inside a handler, use its context's `setValue()` to write within the current cascade. It bypasses the external queue and starts the write in a microtask. Await every internal call before starting another or returning. A second call while the first is pending, or a call through an expired handler context, throws synchronously. The cascade still waits for an outstanding internal write if a handler returns early, and an internal write failure rejects the cascade even if the handler catches or ignores it. If the handler also fails, its error takes precedence.

Awaiting `form.setValue()`, `form.reset()`, or `form.validate()` from a handler can deadlock. Those operations wait for the handler's cascade to finish.

Handler exceptions and rejections reject the external operation. Writes already applied remain in the model. Cascades have no transactional rollback or cancellation, and a failed cascade leaves later queued operations eligible to run. A reset submitted during a cascade waits its turn.

## Field selection and effective schema

Omit `options.fields` to expose all declared fields and validate the complete schema and model. An empty array exposes no fields and validates an empty object against the projected schema.

A selection pointer can name a field directly or match all declared fields under a parent. Every pointer must match at least one field. Overlaps and repeated pointers contribute each matching field once. The result remains in schema order regardless of selection order. The `groups` and `ungrouped` results use the selected fields.

The form strips `field` annotations under named `properties` and the root `groups` declaration before validation. Data properties named `field` and `groups` are preserved. With a selection, common-core `schema.pick()` builds `effectiveSchema` from the matched field paths. It retains nesting and updates affected `required` lists. Selecting a parent path such as `/contact` keeps the declared descendant fields and excludes siblings without fields, such as `recordId` in the example. If the parent itself declares a field, selecting it retains its entire subschema. Schema projection follows the restrictions of common-core `schema.pick()` and can reject schemas it cannot safely project.

The complete form model retains `recordId` and any other values outside the selection. Only the validation snapshot is projected. It contains selected properties and their ancestors. Missing properties stay absent, existing `undefined` values are preserved, and malformed intermediate values are carried into validation so the validator can report them. With `additionalProperties: false`, the effective schema checks the projected snapshot.

## Schema patches

`getSchema(path = '')` reads a read-only schema at a data path. `patchSchema(path, patch)` merges an object into the schema at that path. The empty path addresses the root. Effective validation schema changes clear validation state. See [QeForm](../components/qeform.md) for patch semantics and interactive revalidation.

## Validation

Call `await form.validate()` explicitly. The validator is compiled at setup and recompiled when a patch changes the effective validation schema. Validation waits until queued writes, their cascades, and resets have settled, including operations submitted while it waits. It then takes an independent snapshot and resolves to `{ valid, errors }` when the result still applies.

| API | Behavior |
|---|---|
| `valid` | Read-only ref that starts as `undefined` and becomes `true` or `false` after validation completes. |
| `errors` | Read-only ref containing all structured Ajv errors from the latest applicable result. It starts as an empty array. |
| `validating` | Read-only ref that tracks whether the current validation is running. |
| `getErrors(path)` | Returns errors at or below the given path. For a required error, the missing property is appended to the error's instance path for matching. |

Errors at an ancestor, such as an object type error above a nested field, remain available through `errors`. Use a computed value such as `computed(() => form.getErrors('/contact/email'))` to pass reactive field errors to a consumer. See [useField](./use-field.md).

`loading` tracks external operations and their cascades. `validating` tracks the current validation once it starts, including when a previous result remains displayed during revalidation. A validation waiting for the operation queue does not set `validating`. Validity, errors, and validation progress are published together.

An effective write, including a write within a cascade, or a reset clears validation state and invalidates pending results. A newer validation that starts also supersedes earlier calls. A successful validator completion resolves to `undefined` when its result is obsolete, meaning the result no longer applies because of a newer validation, an effective change or reset, or an external operation queued when the result is checked. A synchronous observer can also make a result obsolete during publication by starting a validation or queuing an operation. Unexpected failures, including snapshot creation failures, reject the promise. The latest running validation clears its own progress on completion.
