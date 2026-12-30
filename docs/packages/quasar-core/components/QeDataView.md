---
title: QeDataView
---

# QeDataView

Displays one slot at a time, in priority order. Supply the state from
[useDataLoader](../composables/use-data-loader.md) or any other source.
Only the active slot is mounted. A chart or map in the default slot is unmounted
when a new load starts. Translate the labels through props or replace the slots.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loading` | Boolean | No | false | Show the spinner and mark the container busy. |
| `error` | Error or Boolean | No | null | Show an alert for an error or true. |
| `empty` | Boolean | No | false | Show the empty message. |
| `loadingLabel` | String | No | Loading… | Loading status text. |
| `errorLabel` | String | No | Unable to load data. | Public message. The underlying error stays hidden by default. |
| `emptyLabel` | String | No | No data available. | Empty status text. |

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `loading` | — | Replaces the spinner and label. |
| `error` | `{ error }` | Replaces the alert content. Receives the error prop. |
| `empty` | — | Replaces the empty message. |
| `default` | — | Content when all three flags are falsy. |

## Examples

```vue
<template>
  <QeDataView :empty="items.length === 0">
    <template #empty>No matching records.</template>
    <p>{{ items.length }} records</p>
  </QeDataView>
</template>

<script setup>
import { QeDataView } from '@kalisio/quasar-core'

defineProps({ items: { type: Array, required: true } })
</script>
```
