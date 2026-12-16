---
title: v-safe-html
---

# v-safe-html

Sanitizes a string or the `html` field of an object and replaces the element’s contents on mount and update.

## Usage

Import the directive where it is used. In `<script setup>`, the `vSafeHtml` variable is available as `v-safe-html` in the template.

```html
<script setup>
import { vSafeHtml } from '@kalisio/quasar-core'
</script>

<template>
  <div v-safe-html="{ html, config }" />
</template>
```

To use it across the application, register it once with `app.directive('safe-html', vSafeHtml)`.

## Value

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `html` | `string` | Yes | — | The HTML string to sanitize and render |
| `config` | `string \| object` | No | `'basicFormatting'` | Named profile or custom `sanitize-html` options. |

## Examples

```html
<div v-safe-html="{ html: content, config: { allowedTags: ['b', 'i'] } }" />
```
