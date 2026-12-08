---
title: schema
description: Discover fields, organize groups and prepare data for validation.
---

# schema

The `schema` namespace from `@kalisio/quasar-form` works with [enriched form schemas](../schema.md).

## getFields

### Signature

```js
schema.getFields(source)
```

### Description

Walks named properties depth first. A field at a property stops discovery below it. Each descriptor gets a data-relative JSON Pointer and defaults its `props` to `{}`.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `source` | object | yes | Enriched form schema. |

### Returns

| Type | Description |
| --- | --- |
| object[] | Field descriptors in discovery order. |

## getGroups

### Signature

```js
schema.getGroups(source, fields)
```

### Description

Assigns each field to the first group that lists its path. Unknown paths and empty groups are skipped.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `source` | object | yes | Enriched form schema. |
| `fields` | object[] | yes | Field descriptors from `getFields()`. |

### Returns

| Type | Description |
| --- | --- |
| object | `{ groups, ungrouped }` with field descriptors in each group. |

## getFieldErrors

### Signature

```js
schema.getFieldErrors(errors, fieldPath)
```

### Description

Matches errors at or below the field path. For a required error, matching appends `params.missingProperty` to the error’s `instancePath`.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `errors` | object[] | yes | Ajv validation errors. |
| `fieldPath` | string | yes | Field JSON Pointer. |

### Returns

| Type | Description |
| --- | --- |
| object[] | Matching errors. |

## omitMetadata

### Signature

```js
schema.omitMetadata(source)
```

### Description

Clones the schema, removing root `groups` and `field` metadata along named properties.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `source` | object | yes | Enriched form schema. |

### Returns

| Type | Description |
| --- | --- |
| object | Schema with UI metadata removed. |

## projectValues

### Signature

```js
schema.projectValues(source, paths)
```

### Description

Copies values along each requested path. Missing properties stay absent and explicit null or undefined values are preserved. An intermediate value other than a plain object is copied as is so validation can report it.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `source` | object | yes | Source values. |
| `paths` | string[] | yes | Paths to copy. |

### Returns

| Type | Description |
| --- | --- |
| object | Projected values. |

## Examples

With the [form schema example](../schema.md) saved as `profile-schema.json`:

```js
import { schema } from '@kalisio/quasar-form'
import profileSchema from './profile-schema.json'

const fields = schema.getFields(profileSchema)
const { groups, ungrouped } = schema.getGroups(profileSchema, fields)
const validationSchema = schema.omitMetadata(profileSchema)
```
