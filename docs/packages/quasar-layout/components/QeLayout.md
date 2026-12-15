---
title: QeLayout
---

# QeLayout

Renders [QLayout](https://quasar.dev/layout/layout/) from the shared [layout runtime](../runtime/layout.md). Initialize it and install Vue I18n before mounting. Supply content through the [configuration](../configuration.md). Drawer visibility changes update the runtime. Hiding the page removes its hosted component while windows, stickies and FABs remain available.

The workspace reserves space for panes. Floating windows, sheets, stickies and FABs use the remaining content area. Page content and widget panels provide [container breakpoints](../composables/use-breakpoint.md) to descendants.

## CSS variables

See the [workspace defaults](../styling.md#css-custom-properties).

## Examples

```js
import { createApp, h } from 'vue'
import { Quasar } from 'quasar'
import { createI18n } from 'vue-i18n'
import { QeLayout, setupLayout } from '@kalisio/quasar-layout'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'

const app = createApp(QeLayout)
app.use(Quasar)
app.use(createI18n({ legacy: false, locale: 'en' }))
app.component('WorkspacePage', { render: () => h('main', 'My workspace') })
await setupLayout({ page: { component: 'WorkspacePage', presentation: { padding: true } } })
app.mount('#app')
```
