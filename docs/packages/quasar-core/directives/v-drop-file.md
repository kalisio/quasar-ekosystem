---
title: v-drop-file
---

# v-drop-file

Displays a drag overlay on a relatively positioned host. Configure Vue I18n and Quasar Notify for feedback. The directive awaits each accepted file callback in sequence. A rejection interrupts processing. Install the [core plugin](../plugin.md#examples) before using this directive.

The overlay uses the drag item count and reported MIME types for feedback. On drop, MIME filtering runs before the combined size check. An oversized batch stops processing. An oversized individual file is skipped with a notification. Replace the binding object to update options. The overlay font size is set at mount.

## Usage

```html
<div v-drop-file="options" />
```

## Value

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `dropCallback` | `function` | Yes | — | Called with each accepted `File` object after drop. |
| `mimeTypes` | `string[]` | No | `undefined` | List of accepted MIME types. If omitted, all file types are accepted. |
| `maxFiles` | `number` | No | `undefined` | Item count limit checked on drag entry. |
| `maxFileSize` | `number` | No | `undefined` | Maximum size in bytes for a single file. |
| `maxTotalSize` | `number` | No | `undefined` | Combined byte limit checked only for multiple MIME-matched files. |
| `fontSize` | `string` | No | `'2rem'` | Font size of the overlay message. |
| `enabled` | `boolean` | No | `true` | Enable drag entry feedback and acceptance checks. |

## Examples

```html
<div v-drop-file="{ dropCallback: file => console.log(file.name), mimeTypes: ['image/png'] }">Drop PNG files here</div>
```
