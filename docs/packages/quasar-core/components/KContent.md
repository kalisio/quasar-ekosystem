---
title: KContent
---

# KContent

Renders descriptors from an array or a mode selected from an object. Specify a registered `component` explicitly because the fallback name is `action/KAction`. Rendering adds metadata to each descriptor. A false `visible` or truthy `hidden` suppresses it. Both accept callbacks receiving the context or [bindings](../utilities/content.md). Use `on: { event, listener }` to subscribe to a child event.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `content` | `Object or Array` | No | `null` | Component descriptors or collections keyed by mode. |
| `mode` | `String` | No | `undefined` | Active collection key. |
| `filter` | `Object` | No | `undefined` | Sift query for filtering descriptors. |
| `context` | `Object` | No | `null` | Application data passed to actions. |
| `actionRenderer` | `String` | No | `'button'` | Default action renderer, one of `button`, `form-button`, `item` or `tab`. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `triggered` | `unknown` | First argument from the child action. |

## Examples

The [core plugin](../plugin.md#examples) registers `KContent` globally.

```vue
<template>
  <KContent :content="[{ component: 'KLabel', text: 'Tools' }]" />
</template>
```
