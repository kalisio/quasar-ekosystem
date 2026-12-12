---
title: KModal
---

# KModal

Shows a persistent [QDialog](https://quasar.dev/vue-components/dialog/) containing a card. Its minimum width depends on the screen breakpoint and width policy.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `Boolean` | No | `false` | Visibility state. |
| `title` | `String` | No | `''` | Translated dialog heading. |
| `toolbar` | `Array` | No | `null` | Header action descriptors. |
| `buttons` | `Array` | No | `null` | Footer action descriptors. |
| `widthPolicy` | `String` | No | `'medium'` | Responsive width preset, one of `narrow`, `medium` or `wide`. |
| `maximized` | `Boolean` | No | `false` | Fill the screen. |
| `scrollable` | `Boolean` | No | `true` | Wrap the body in a scroll area. |
| `backgroundColor` | `String` | No | `'white'` | Card background color. |
| `textColor` | `String` | No | `'black'` | Foreground color. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `boolean` | Show or hide requested. |

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `default` | — | Dialog body. |

## Methods

### show

Show the modal and emit `update:modelValue`.

#### Signature

```js
show()
```

### open

Show the modal and emit `update:modelValue`.

#### Signature

```js
open()
```

### hide

Hide the modal and emit `update:modelValue`.

#### Signature

```js
hide()
```

### close

Hide the modal and emit `update:modelValue`.

#### Signature

```js
close()
```

## Examples

The [core plugin](../plugin.md#examples) registers `KModal` globally.

```vue
<template>
  <KModal :model-value="true" title="Report">Report details</KModal>
</template>
```
