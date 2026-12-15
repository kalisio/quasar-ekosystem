---
title: QeWindowDock
---

# QeWindowDock

`QeWindowDock` lists visible, minimized windows. Select a window in the dock to restore it. Initialize [the layout](../runtime/layout.md) before mounting the dock. Register it by name and host it in a [FAB](../configuration.md#fab-presentation) through `page.fabs`. Mounting it anywhere else fails with an assertion.

The dock uses Quasar's [QFab and QFabAction](https://quasar.dev/vue-components/floating-action-button/). Click the trigger or activate it with Enter or Space, then use Tab to reach the actions. The list opens in the direction that the hosting FAB provides from its [orientation](../configuration.md#fab-presentation) and scrolls within the workspace content area. It uses Quasar's action animations and honors reduced-motion preferences. Selecting a window restores it and closes the list. Escape closes the list and returns focus to the trigger. Clicking outside also closes it. The actions share the FAB's stacking level, the trigger stays in place, and the open state stays local to the dock.

In the vertical orientation, each action sizes to its label. The actions align to the left edge, the center or the right edge of the trigger, as the FAB provides, and the dock recalculates the available width after resizing or moving. Labels stay on one line and truncate only when they exceed the available width or an explicit cap. A tooltip then shows the full label.

In the horizontal orientation, each action shows the window icon, or the initials of its title when the window has none, and the title becomes a tooltip. The row scrolls when it exceeds the space beside the trigger.

When no window is minimized, the dock renders nothing and its FAB frame hides, including its drag handle. Its position and stacking level are preserved when it reappears. Pass `hideIfEmpty: false` in the FAB's component props to keep the trigger visible. The dock's labels can be [translated](../index.md#translating-labels).

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `hideIfEmpty` | `Boolean` | No | `true` | Hides the dock when no windows are minimized. Set to `false` to show the “No minimized windows” message. |
| `direction` | `String` | No | `'up'` | Opening direction, provided by the hosting FAB. |
| `verticalActionsAlign` | `String` | No | `'center'` | Alignment of vertical actions, provided by the hosting FAB. |
| `width` | `Number or string` | No | Natural sizing | Caps the action strip. Use positive finite numbers in CSS pixels or nonempty CSS strings. Strings accept browser-resolved widths such as `'15rem'`, `'30%'`, or `'clamp(180px, 30%, 300px)'`. Percentages resolve against the workspace content width, or the screen width outside a workspace. |

## CSS variables

See the [dock defaults](../styling.md#css-custom-properties).

## Examples

```js
import { createApp } from 'vue'
import { Quasar } from 'quasar'
import { createI18n } from 'vue-i18n'
import { QeLayout, QeWindowDock, setupLayout } from '@kalisio/quasar-layout'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'

const app = createApp(QeLayout).use(Quasar).use(createI18n({ legacy: false, locale: 'en' }))
app.component('QeWindowDock', QeWindowDock)
await setupLayout({
  page: {
    windows: [{
      id: 'notes',
      minimized: true,
      presentation: { minimizable: true },
      widgets: [{ id: 'editor', component: 'textarea' }]
    }],
    fabs: [{
      id: 'dock',
      component: 'QeWindowDock',
      props: { hideIfEmpty: false, width: 'clamp(180px, 30%, 300px)' },
      presentation: { position: 'bottom', alwaysOnTop: true }
    }]
  }
})
app.mount('#app')
```
