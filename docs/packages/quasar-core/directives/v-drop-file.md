---
title: v-drop-file
---

# v-drop-file

Turns an element into a drop zone for files. While files are dragged over it, an overlay tells whether they will be accepted. On drop, the accepted files are handed to `onDrop`, one group at a time and in order, and everything that goes wrong is reported to `onReject`: the files refused by a limit as well as the failures of `onDrop`, such as a file that cannot be read.

The directive does not read files, shows no notification and holds no translation. The component reads the files in `onDrop`, decides how to report a rejection and supplies the overlay texts, which default to English.

## Usage

Import the directive where it is used. In `<script setup>`, the `vDropFile` variable is available as `v-drop-file` in the template.

```html
<script setup>
import { useI18n } from 'vue-i18n'
import { Notify } from 'quasar'
import { json } from '@kalisio/common-core/io/json'
import { vDropFile } from '@kalisio/quasar-core'

const { t } = useI18n()

// The other messages keep their English defaults
const messages = {
  drop: count => t('Importer.drop', count),
  unsupported: count => t('Importer.unsupported', count)
}

// A failure here, e.g. invalid JSON, is reported to onReject and the next files are still handed over
async function load ([file]) {
  const content = await json.read(file)
  // ...
}

function warn ({ reason, files, limit, error }) {
  const message = reason === 'error' ? error.message : t(`Importer.${reason}`, { count: files.length, limit })
  Notify.create({ type: 'negative', message })
}
</script>

<template>
  <div v-drop-file="{ accept: '.json, .geojson', maxFileSize: 1e7, onDrop: load, onReject: warn, messages }" />
</template>
```

To use it across the application, register it once with `app.directive('drop-file', vDropFile)`.

## Value

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `onDrop` | `function` | Yes | — | Called with each [group](#groups) of accepted `File` objects and awaited before the next one. |
| `onReject` | `function` | No | — | Called with each [rejection](#rejections). |
| `accept` | `string \| string[]` | No | — | Accepted files, with the syntax of the `accept` attribute of file inputs. All files are accepted when omitted. |
| `group` | `function` | No | One group per file | Splits the accepted files into the [groups](#groups) handed to `onDrop`. |
| `maxFiles` | `number` | No | — | Maximum number of files in one drop. |
| `maxFileSize` | `number` | No | — | Maximum size of a file, in bytes. |
| `maxTotalSize` | `number` | No | — | Maximum combined size of the supported files, in bytes. |
| `messages` | `object` | No | English texts | Overlay [messages](#messages), merged with the defaults. |
| `fontSize` | `string` | No | `'2rem'` | Font size of the overlay text. |
| `enabled` | `boolean` | No | `true` | When `false`, drags and drops are left to the other handlers. |

The options are read again whenever the binding value changes. Limits must be positive integers.

## Accepted files

`accept` takes a comma-separated string or an array of patterns, compared without regard to case:

- an extension, such as `.geojson`, matched against the end of the file name;
- a MIME type, such as `application/json`;
- a MIME wildcard, such as `image/*`.

Browsers often report no type, or different ones, for formats such as GeoJSON, KML, GPX or shapefiles: prefer extensions for them.

## Groups

Some files are only meaningful together, such as the parts of a shapefile. `group(files)` receives the accepted files and returns them as an array of non-empty arrays, possibly asynchronously. Each group is handed to `onDrop` at once. Without `group`, each file forms its own group, so `onDrop` always receives an array.

## Rejections

`onReject` receives `{ reason, files }` with the files concerned, plus the `limit` they broke or the `error` raised.

| `reason` | Also | Effect |
| --- | --- | --- |
| `count` | `limit`: `maxFiles` | Nothing is dropped. |
| `type` | `limit`: the `accept` patterns | The unsupported files are skipped. |
| `totalSize` | `limit`: `maxTotalSize` | Nothing is dropped. |
| `size` | `limit`: `maxFileSize` | The files that are too large are skipped. |
| `group` | — | The files that `group` left out are skipped. |
| `error` | `error` | `group` failed and nothing is dropped, or `onDrop` failed for this group and the next groups are still handed over. |

The checks run in this order, and the sizes only concern the supported files. A drop can therefore report several rejections. Without `onReject`, errors are logged.

## Messages

Each message is a string or a function returning one. The overlay border takes the Quasar `positive`, `warning` or `negative` color.

| Key | Argument | Shown when | Color |
| --- | --- | --- | --- |
| `drop` | number of files | every file may be accepted | `positive` |
| `partial` | number of unsupported files | some files are unsupported | `warning` |
| `unsupported` | number of files | no file is supported | `negative` |
| `tooMany` | `maxFiles` | there are more files than `maxFiles` | `negative` |

While dragging, browsers give no file name and may give no type. A file is therefore only reported as unsupported when its type is known and matches no MIME pattern, and when `accept` contains no extension. The other checks happen on drop.

## Layout

The overlay covers the element. A statically positioned element is made relative while the directive is mounted, and an element already positioned keeps its positioning.
