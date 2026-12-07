---
title: Form schema utilities
description: Discover fields, organize groups and prepare data for validation.
---

# Form schema utilities

The functions in `form-schema.js` are named exports of `@kalisio/quasar-form`. They operate on [enriched form schemas](../schema.md), field descriptors, validation errors or data.

| Function | Behavior |
| --- | --- |
| `getFields(source)` | Walks named properties depth first and returns field descriptors with data-relative JSON Pointer paths and `props` defaulting to `{}`. A property with its own field stops discovery below it. |
| `getGroups(source, fields)` | Returns `{ groups, ungrouped }`. Each resulting group contains field descriptors from the supplied array, in the order of its listed pointers. Each field is assigned at most once and empty groups are omitted. |
| `getFieldErrors(errors, fieldPath)` | Filters errors at or below a field path. For a `required` error, it appends `params.missingProperty` to the error’s `instancePath` for matching. Ancestor errors remain available in the form’s full error list. |
| `omitMetadata(source)` | Clones the schema and strips root `groups` and `field` metadata along named `properties`. |
| `projectValues(source, paths)` | Copies the values at the given paths into an object. Missing properties stay absent, while explicit `null` and `undefined` values are preserved. When an intermediate value is anything other than a plain object, it is copied as is so validation can report the original value or type. |

```js
import { getFields, getGroups, omitMetadata } from '@kalisio/quasar-form'
import schema from './profile.json'

const fields = getFields(schema)
const { groups, ungrouped } = getGroups(schema, fields)
const validationSchema = omitMetadata(schema)
```
