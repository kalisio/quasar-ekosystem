---
title: KTab
---

# KTab

Uses content keys as [tab](https://quasar.dev/vue-components/tabs/) names. Supply an initial mode to render the tabs. Each panel uses [KContent](./KContent.md). The declared `context` prop is not forwarded to the panel.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `content` | `Object` | No | `null` | Component descriptors or collections keyed by mode. |
| `mode` | `String` | No | `undefined` | Active collection key. |
| `filter` | `Object` | No | `undefined` | Sift query for filtering descriptors. |
| `context` | `Object` | No | `null` | Reserved, currently unused. |
| `labels` | `Array` | No | `null` | Translation keys in tab order. |
| `noCaps` | `Boolean` | No | `true` | Preserve label case. |
| `dense` | `Boolean` | No | `false` | Use compact spacing. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `tab-changed` | `string` | Selected tab name. |
| `triggered` | `unknown` | First argument from the child action. |

## Examples

The [core plugin](../plugin.md#examples) registers `KTab` globally.

```vue
<template>
  <KTab mode="tools" :content="{ tools: [{ component: 'KLabel', text: 'Tools' }], help: [] }" />
</template>
```
