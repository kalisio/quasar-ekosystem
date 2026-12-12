---
title: schema
description: Discover fields, organize groups and prepare data for validation.
---

# schema

The `schema` namespace from `@kalisio/quasar-form` works with [enriched form schemas](../schema.md).

## getFields

Discovers fields using the [schema discovery rules](../schema.md#nested-properties-and-defaults). Each descriptor includes the field metadata, its data-relative JSON Pointer in `path`, and `props` defaulting to `{}`.

### Signature

```js
schema.getFields(source)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `source` | object | Yes | — | Enriched form schema. |

### Returns

| Type | Description |
| --- | --- |
| object[] | Field descriptors in discovery order. |

### Examples

With the [form schema example](../schema.md) saved as `profile-schema.json`:

```js
import { schema } from '@kalisio/quasar-form'
import profileSchema from './profile-schema.json'

const fields = schema.getFields(profileSchema)
fields.map(field => field.path) // ['/personal/firstName', '/newsletter']
```

## getGroups

Resolves [group definitions](../schema.md#groups) against the supplied field descriptors.

### Signature

```js
schema.getGroups(source, fields)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `source` | object | Yes | — | Enriched form schema. |
| `fields` | object[] | Yes | — | Field descriptors from `getFields()`. |

### Returns

| Type | Description |
| --- | --- |
| object | `{ groups, ungrouped }` with each group’s `fields` replaced by descriptors in the group’s field order. `ungrouped` contains the remaining descriptors in input order. |

### Examples

```js
const { groups, ungrouped } = schema.getGroups(profileSchema, fields)
groups[0].fields[0].path // '/personal/firstName'
ungrouped[0].path // '/newsletter'
```

## getFieldErrors

Matches errors at or below the field path. For a required error, matching appends `params.missingProperty` to the error’s `instancePath`.

### Signature

```js
schema.getFieldErrors(errors, fieldPath)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `errors` | object[] | Yes | — | Ajv validation errors. |
| `fieldPath` | string | Yes | — | Field JSON Pointer. |

### Returns

| Type | Description |
| --- | --- |
| object[] | Matching errors. |

### Examples

```js
const error = {
  instancePath: '/personal',
  keyword: 'required',
  params: { missingProperty: 'firstName' }
}
schema.getFieldErrors([error], '/personal/firstName') // [error]
```

## omitMetadata

Clones the schema, removing root `groups` and `field` metadata along named properties.

### Signature

```js
schema.omitMetadata(source)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `source` | object | Yes | — | Enriched form schema. |

### Returns

| Type | Description |
| --- | --- |
| object | Schema with UI metadata removed. |

### Examples

```js
const validationSchema = schema.omitMetadata(profileSchema)
validationSchema.properties.personal.properties.firstName // { type: 'string', minLength: 2 }
```

## projectValues

Copies values along each requested path. Missing properties stay absent and explicit null or undefined values are preserved. An intermediate value other than a plain object is copied as is so validation can report it.

### Signature

```js
schema.projectValues(source, paths)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `source` | object | Yes | — | Source values. |
| `paths` | string[] | Yes | — | Paths to copy. |

### Returns

| Type | Description |
| --- | --- |
| object | Projected values. |

### Examples

```js
schema.projectValues(
  { personal: { firstName: 'Ada', lastName: 'Lovelace' }, newsletter: true },
  ['/personal/firstName']
)
// { personal: { firstName: 'Ada' } }
```
