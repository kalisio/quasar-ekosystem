---
title: quasar-form
description: Build validated Quasar forms from enriched JSON Schema.
---

# quasar-form

_Build validated Quasar forms from enriched JSON Schema._

## Overview

`@kalisio/quasar-form` builds forms from [JSON Schema with field and group metadata](./schema.md).

- [QeForm](./components/qe-form.md) renders fields and groups and manages revalidation.
- [QePasswordField](./components/qe-password-field.md) adds password visibility and optional generation to Quasar inputs.
- [useForm](./composables/use-form.md) manages the reactive model, validation, change handlers and schema patches.
- [useSubmit](./composables/use-submit.md) submits the values validated by a form.
- [field](./utilities/field.md) adapts Vue controls to the Quasar field contract.
- [schema](./utilities/schema.md) discovers and groups fields and prepares schemas and values for validation.

## Installation

The package requires Node.js 24 or later. Install it in a Vue application configured with Quasar.

::: code-group

```bash [pnpm]
pnpm add @kalisio/quasar-form
```

```bash [npm]
npm install @kalisio/quasar-form
```

```bash [yarn]
yarn add @kalisio/quasar-form
```

:::

## Usage

Import `QeForm` in the component that renders the form. Register each field component by the name used in the schema. This example registers Quasar’s `QInput`, which already implements the field contract.

```js
import { QInput } from 'quasar'

app.component('QInput', QInput)
```

```vue
<script setup>
import { ref } from 'vue'
import { QeForm } from '@kalisio/quasar-form'

const schema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: {
      type: 'string',
      minLength: 2,
      field: {
        component: 'QInput',
        props: { label: 'Name', outlined: true }
      }
    }
  }
}

const form = ref()
</script>

<template>
  <QeForm ref="form" :schema="schema" />
  <button type="button" @click="form.validate()">Validate</button>
  <button type="button" @click="form.reset()">Reset</button>
</template>
```

From the repository root, run `pnpm --filter form-sandbox dev` to try the profile form with adapted Quasar inputs, collapsible groups, asynchronous city options and saving with `useSubmit()`.
