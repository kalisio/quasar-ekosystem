---
title: QePasswordField
description: Mask password input and offer optional password generation.
---

# QePasswordField

Import `QePasswordField` from `@kalisio/quasar-form`. It starts masked and provides a button to show or hide the current value. The parent owns the value through `v-model` (`modelValue` and `update:modelValue`). Typing or generating a password updates that model.

## Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `generate` | Boolean | `false` | Shows a button that generates and replaces the password when activated. The button is disabled when the input is disabled or readonly. |
| `passwordOptions` | Object | `undefined` | Options passed directly to [common-core's `random.password()`](https://kalisio.github.io/common-ekosystem/packages/common-core/utilities/random.html). Common-core supplies the defaults. |

Use standard `QInput` props, events and slots. The visibility button switches `type` between `password` and `text`. The field stays single-line because Quasar's `autogrow` mode renders a textarea. A consumer-provided `append` slot renders before the password action buttons. A readonly password can still be shown or hidden. A disabled input also disables the visibility button.

## Localization

Install Vue I18n in composition mode in the application. Provide these keys in the application's locale messages to translate the tooltips and accessible button names. Their default messages are in English.

| Key | Default message |
| --- | --- |
| `QePasswordField.showPassword` | Show password |
| `QePasswordField.hidePassword` | Hide password |
| `QePasswordField.generatePassword` | Generate password |

## Standalone

```vue
<script setup>
import { ref } from 'vue'
import { QePasswordField } from '@kalisio/quasar-form'

const password = ref('')
</script>

<template>
  <QePasswordField
    v-model="password"
    label="Password"
    autocomplete="new-password"
    outlined
    generate
    :password-options="{ length: 24 }"
  />
</template>
```

## In a form schema

Register the component with the application and use its registered name in the field definition.

```js
import { QePasswordField } from '@kalisio/quasar-form'

app.component('QePasswordField', QePasswordField)
```

Pass the following schema to `QeForm` through its `schema` prop.

```json
{
  "type": "object",
  "properties": {
    "password": {
      "type": "string",
      "field": {
        "component": "QePasswordField",
        "props": {
          "label": "Password",
          "autocomplete": "new-password",
          "generate": true,
          "passwordOptions": { "length": 24 }
        }
      }
    }
  }
}
```
