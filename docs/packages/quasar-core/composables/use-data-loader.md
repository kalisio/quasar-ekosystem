---
title: useDataLoader
---

# useDataLoader

Loads a source after mount and whenever its resolved value changes.
During server rendering the state stays loading and the loader does not run.
Replacing the source or unmounting aborts the current signal. Late results and
errors are ignored even when a loader does not support cancellation.

## Signature

```js
useDataLoader(source, { loader, validate })
```

## Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `source` | Value, ref or getter | Yes | — | Input for the loader. Null, undefined and the empty string skip loading and select the empty state. |
| `options.loader` | Function | Yes | — | Called as `loader(input, { request: { signal } })`. Return a value or a promise, for example with common-core's `json.read`. |
| `options.validate` | Function | No | — | Synchronous predicate applied to nonempty results before exposing them. |

## Returns

Each new load resets the previous result, error and empty flag.

| Name | Type | Description |
| --- | --- | --- |
| `data` | Shallow ref | Original nonempty result, otherwise null. |
| `loading` | Boolean ref | True before mount and while waiting. |
| `error` | Shallow ref | Error or null. |
| `empty` | Boolean ref | True for a missing source or a result matching common-core's `is.empty`. Zero remains a valid result. |

## Errors

A failed predicate sets a TypeError. Loader and validator exceptions appear
in the error ref. Other rejection values are wrapped in an Error with a cause.
A loader must return an empty value to signal absence. For example, JSON
`null` is empty while a blank document fails JSON parsing.

## Examples

Pass the resulting refs to [QeDataView](../components/QeDataView.md).

```vue
<template>
  <QeDataView :loading="loading" :error="error" :empty="empty">
    <p>{{ data.length }} records</p>
  </QeDataView>
</template>

<script setup>
import { json } from '@kalisio/common-core/io/json'
import { QeDataView, useDataLoader } from '@kalisio/quasar-core'

const props = defineProps({ src: { type: String, required: true } })
const { data, loading, error, empty } = useDataLoader(
  () => props.src,
  { loader: json.read, validate: Array.isArray }
)
</script>
```
