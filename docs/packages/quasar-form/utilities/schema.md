---
title: Form schema utilities
description: Discover fields, organize groups and prepare data for validation.
---

# Form schema utilities

The `schema` namespace is exported by `@kalisio/quasar-form`. Its methods operate on [enriched form schemas](../schema.md), field descriptors, validation errors or data.

| Method | Behavior |
| --- | --- |
| `schema.getFields(source)` | Walks named properties depth first and returns field descriptors with data-relative JSON Pointer paths and `props` defaulting to `{}`. A property with its own field stops discovery below it. |
| `schema.getGroups(source, fields)` | Returns `{ groups, ungrouped }`. Each resulting group contains field descriptors from the supplied array, in the order of its listed pointers. Each field is assigned at most once and empty groups are omitted. |
| `schema.getFieldErrors(errors, fieldPath)` | Filters errors at or below a field path. For a `required` error, it appends `params.missingProperty` to the error’s `instancePath` for matching. Ancestor errors remain available in the form’s full error list. |
| `schema.omitMetadata(source)` | Clones the schema and strips root `groups` and `field` metadata along named `properties`. |
| `schema.projectValues(source, paths)` | Copies the values at the given paths into an object. Missing properties stay absent, while explicit `null` and `undefined` values are preserved. When an intermediate value is anything other than a plain object, it is copied as is so validation can report the original value or type. |

```js
import { schema } from '@kalisio/quasar-form'
import profileSchema from './profile.json'

const fields = schema.getFields(profileSchema)
const { groups, ungrouped } = schema.getGroups(profileSchema, fields)
const validationSchema = schema.omitMetadata(profileSchema)
```
