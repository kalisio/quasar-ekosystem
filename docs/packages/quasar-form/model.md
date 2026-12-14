---
title: Form model
description: Validation, change handlers, dynamic schemas and queued operations.
---

# Form model

[QeForm](./components/qe-form.md) uses [useForm](./composables/use-form.md) to coordinate edits, schema changes and validation. Both work on a private copy of the [form schema](./schema.md) and initial values.

## Validation

The initial state is `valid.value === undefined`, with an empty error list and `validating.value === false`. Call `validate()` to validate a copy of the current values against the effective schema. With field selection, validation uses only the projected values. A current result has the shape `{ valid, errors, values }`, with structured Ajv errors. `values` holds the data the validator received: the complete values, or only the projected values with field selection. It is a plain copy, independent of the reactive model, so later changes to the form leave it unchanged. A superseded validation resolves to `undefined`, whether its validator resolves or rejects. A validator rejection rejects `validate()` only while the validation is current. The `validating` ref tracks the validator itself. While waiting for the queue, check `loading`.

A value change or a patch that changes the effective schema clears validation state. With standalone `useForm()`, call `validate()` again when needed. The [QeForm validation lifecycle](#automatic-revalidation-in-qeform) adds automatic revalidation after an invalid result.

## Automatic revalidation in QeForm

The first validation starts when the parent calls `validate()`. Requests made while it is pending share the same promise. QeForm waits for queued form operations and retries when a change makes a validation obsolete, whether its validator resolves or rejects. It waits on the operation queue independently of field-reported loading.

After an invalid result, a value change or a patch that changes the effective validation schema clears the old results and triggers revalidation. Automatic revalidation continues while the form is invalid. A valid result or a reset ends that cycle. Unmounting cancels the component request and invalidates any running validation. Resetting or unmounting can stop a pending validation for submission. See [useSubmit](./composables/use-submit.md) for the submission lifecycle.

## Change handlers

A write can trigger a handler whose path is the same as, an ancestor of, or a descendant of the written path. Handlers run in declaration order for a given write. They can observe the entire model, including paths outside the field selection. Each receives the following context.

| Context member | Value |
| --- | --- |
| `path` | The handler’s registered JSON Pointer. |
| `value` | Current value at that pointer when the handler runs. |
| `previousValue` | Snapshot from before the first change that queued that handler. |
| `values` | Read-only form values. |
| `getValue(path)`, `getSchema(path)` | Read the current model or enriched schema. |
| `setValue(path, value)`, `patchSchema(path, patch)` | Apply changes within the running cascade. |

Await each context write or patch before starting the next one or returning. A nested write runs its dependent handlers before the context call resolves. A pending notification is skipped if both its value and property presence match the snapshot by the time the handler runs. Context writes are allowed only while the handler is active, with one pending call per handler. Use the context methods inside handlers. Awaiting the form’s external `setValue()`, `patchSchema()`, `reset()` or `validate()` there would wait on the current cascade itself.

### Asynchronous dependent fields

The form sandbox defines `/location/country` and `/location/city` as string fields rendered by registered `QSelect` components. Country options supply country codes, and the city field starts disabled with an empty option list. The sandbox’s service simulates loading city names for the selected country.

```js
import { fetchCities } from '../services/cities.js'

export const handlers = {
  async '/location/country' ({ value, setValue, patchSchema }) {
    await setValue('/location/city', undefined)
    await patchSchema('/location/city', {
      field: {
        props: { options: [], disable: true, loading: true, hint: 'Loading the cities…' }
      }
    })

    const cities = await fetchCities(value)
    await patchSchema('/location/city', {
      enum: cities,
      field: {
        props: {
          options: cities,
          disable: false,
          loading: false,
          hint: `${cities.length} cities available`
        }
      }
    })
  }
}
```

Pass `handlers` to QeForm with `:handlers="handlers"`, or supply it in the options to `useForm()`. The handler clears the old city, updates the city input during the request, then sets both its options and the values accepted by validation. Handlers run on value changes, so a prefilled country alone leaves the city field in its initial schema state.

## Dynamic schema

Use `getSchema('')` to read the enriched root schema and `getSchema('/location/city')` to read the city subschema. Schema APIs take data-relative JSON Pointers and traverse named properties. Object nodes stay live as patches are applied and reset.

`patchSchema(path, patch)` accepts a plain object. Each supplied validation keyword replaces that keyword’s value. A `field` patch recursively merges metadata and props, replacing arrays. The target must already declare a field to accept a `field` patch. The resulting field must retain its path, a string component name and plain-object props.

The patch can target the root, a parent object or a field’s subschema. Patches reject unknown paths and boolean targets, changes to `properties`, `groups` or `__proto__` at the target, and attempts to remove a validation keyword by setting it to `undefined`. Field and group membership are established when the form is created.

The form prepares the candidate schema before applying the patch. If the effective validation schema changes, the form compiles the new validator and invalidates previous results. If compilation fails, the patch is rejected before publication. UI-only patches and other changes that leave the effective schema equal keep the current validator and results. Schema patches leave values unchanged and run without applying defaults or invoking change handlers.

## Serialization and reset

External calls to `setValue()`, `patchSchema()` and `reset()` run one at a time in arrival order. Loading stays active until the last queued operation finishes. Each external write owns its cascade, including any asynchronous handler work and context changes. Validation waits for the queue to settle and discards results superseded by newer validation or form operations.

If a cascade attempts to re-enter an active handler for a changed value, the operation rejects with a circular-handler error that lists the path chain. Handler failures and failed context changes reject the operation, including when a handler catches a context change’s rejection. Applied changes remain in the model and schema, and later queued operations still run.

A reset submitted during a cascade waits for that cascade to finish. Await `reset()` to restore the values captured at setup, including defaults, and the original enriched schema, effective schema and validator. Reset clears validation, removes metadata and keywords added by patches, and runs without calling change handlers.
