---
title: v-hover
---

# v-hover

Binds mouse listeners when the element mounts and removes them on unmount. Replacing the binding later leaves the original handlers attached. Install the [core plugin](../plugin.md#examples) before using this directive.

## Usage

```html
<div v-hover="{ enter, over, leave }" />
```

## Value

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `enter` | `function` | No | `() => {}` | Handler called when the mouse enters the element (`mouseenter`) |
| `over` | `function` | No | `() => {}` | Handler called when the mouse moves over the element (`mouseover`) |
| `leave` | `function` | No | `() => {}` | Handler called when the mouse leaves the element (`mouseleave`) |

## Examples

```html
<div v-hover="{ enter: () => console.log('Entered') }">Details</div>
```
