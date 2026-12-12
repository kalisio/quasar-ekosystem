---
title: KAction
---

# KAction

Runs an action using a Quasar button, item or floating action. Install Vue Router and initialize translations. The source imports a missing `KIcon.vue`. Activation toggles first, opens any URL and awaits the handler. A rejection reverses the toggle and propagates the error. On success, routing and dialog opening precede `triggered` without waiting for navigation or user confirmation.

## Props

See [actionProps](../utilities/actions.md#options) for all props and defaults.

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `triggered` | `context, toggled` | Activation reached the end of the handler. |
| `toggled` | `context, toggled` | State changed through toggle(). |
| `dialog-confirmed` | `context, result` | Dialog confirmed. |
| `dialog-canceled` | `context, result` | Dialog canceled. |

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `default` | — | Additional button, item or tab content. |

## Methods

### toggle

Invert the exposed `isToggled` state and emit `toggled`.

#### Signature

```js
toggle()
```

### onClicked

Run the activation sequence.

#### Signature

```js
onClicked(event)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `event` | `MouseEvent` | Yes | — | Activation event. |

#### Returns

| Type | Description |
| --- | --- |
| `Promise<void>` | Resolves after activation or rejects on handler failure. |

## Examples

The [core plugin](../plugin.md#examples) registers `KAction` globally.

```vue
<template>
  <KAction id="save" label="Save" :handler="() => console.log('Saved')" />
</template>
```
