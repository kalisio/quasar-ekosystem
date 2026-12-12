---
title: v-safe-html
---

# v-safe-html

Sanitizes a string or the `html` field of an object and replaces the element’s contents on mount and update. Install the [core plugin](../plugin.md#examples) before using this directive.

## Usage

```html
<div v-safe-html="{ html, config }" />
```

## Value

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `html` | `string` | Yes | — | The HTML string to sanitize and render |
| `config` | `string \| object` | No | `'basicFormatting'` | Named profile or custom `sanitize-html` options. |

## Examples

```html
<div v-safe-html="{ html: content, config: { allowedTags: ['b', 'i'] } }" />
```
