---
title: QePasswordField
description: Mask password input and offer optional password generation.
---

# QePasswordField

Import `QePasswordField` from `@kalisio/quasar-form`. It starts masked and provides a button to show or hide the current value.

Install Vue I18n in composition mode in the application. Provide these keys in the application's locale messages to translate the tooltips and accessible button names. Their default messages are in English.

| Key | Default message |
| --- | --- |
| `QePasswordField.showPassword` | Show password |
| `QePasswordField.hidePassword` | Hide password |
| `QePasswordField.generatePassword` | Generate password |

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| number \| null` | No | `undefined` | Input value passed to QInput. Bind with `v-model`. |
| `disable` | `boolean` | No | `false` | Disables the input and both password buttons. |
| `readonly` | `boolean` | No | `false` | Prevents editing and generation. The visibility button remains available. |
| `generate` | `boolean` | No | `false` | Shows a button that generates and replaces the password when activated. The button is disabled when the input is disabled or readonly. |
| `passwordOptions` | `object` | No | `undefined` | Options passed directly to [common-core's `random.password()`](https://kalisio.github.io/common-ekosystem/packages/common-core/utilities/random.html#password). Common-core supplies the defaults. |

Additional attributes pass through to [QInput](https://quasar.dev/vue-components/input/). The component controls `type` and keeps `autogrow` disabled.

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `string \| number \| null` | Value emitted by QInput, or the generated password string. |

Other QInput listeners pass through to the input.

## Slots

QInput slots and their slot props are forwarded.

| Name | Scope | Description |
| --- | --- | --- |
| `append` | QInput slot scope | Appears before the visibility and generation buttons. |

## Examples

### Standalone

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

### In a form schema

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
