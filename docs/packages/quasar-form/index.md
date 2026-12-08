---
title: quasar-form
description: Build validated Quasar forms from enriched JSON Schema.
---

# quasar-form

_Build validated Quasar forms from enriched JSON Schema._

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

## Getting started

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

From the repository root, run `pnpm --filter form-sandbox dev` to try the profile form with adapted Quasar inputs, collapsible groups and asynchronous city options.

## Form architecture

| Part | Responsibility |
| --- | --- |
| [Enriched JSON Schema](./schema.md) | Defines values, defaults and validation constraints, plus field and group metadata for rendering. |
| [QeForm](./components/qe-form.md) | Renders fields and groups, connects field events to the model and manages automatic revalidation after an invalid result. |
| [useForm()](./composables/use-form.md) | Owns the form state, validation, schema patches and change cascades. It can also be used independently of QeForm. |
| [field.adapt()](./utilities/field.md) | Connects an existing Vue component to the form’s field contract. |
| [Field contract and useField()](./composables/use-field.md) | Defines how field components receive values and errors, emit updates and derive error display state. |
| [Form schema utilities](./utilities/schema.md) | Discover and group fields, strip UI metadata, match errors and project values. |
