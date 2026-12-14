---
title: quasar-form
description: Build validated Quasar forms from enriched JSON Schema.
---

# quasar-form

_Build validated Quasar forms from enriched JSON Schema._

## Overview

`@kalisio/quasar-form` builds forms from [JSON Schema with field and group metadata](./schema.md).

- Components for [rendering schema-driven forms](./components/qe-form.md) and [entering or generating passwords](./components/qe-password-field.md)
- Composables for [managing form state](./composables/use-form.md) and [submitting validated values](./composables/use-submit.md)
- Utilities for [adapting controls](./utilities/field.md) and [processing form schemas](./utilities/schema.md)

Try the [form sandbox](../../playground/form-sandbox.md) to explore the form renderer.

### Fields and validation

The [field contract](./schema.md#field-contract) connects each control to its value and validation feedback. Configure [shared field props](./schema.md#shared-field-props) and [group layouts](./schema.md#group-layouts) independently of the validation rules.

The [form model](./model.md) coordinates queued edits, dependent fields, schema patches and resets. A standalone model validates on request. After a failed check, QeForm also revalidates when a change invalidates that result. [useSubmit](./composables/use-submit.md) submits the validated snapshot.

## Installation

The package requires Node.js 24 or later. Install it in a Vue application configured with Quasar and Vue I18n in composition mode. The manifest also declares `@kalisio/common-core` and `@kalisio/quasar-core` as peers.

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

### Imports

```js
import { QeForm, QePasswordField, useForm, useSubmit, field, schema } from '@kalisio/quasar-form'
```

### Examples

Import `QeForm` in the component that renders the form. Register each field component by the name used in the schema. This example registers Quasar’s `QInput`, which already implements the field contract.

```js
import { QInput } from 'quasar'

app.component('QInput', QInput)
```

```vue
<script setup>
import { ref } from 'vue'
import { QeForm } from '@kalisio/quasar-form'

const profileSchema = {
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
  <QeForm ref="form" :schema="profileSchema" />
  <button type="button" @click="form.validate()">Validate</button>
  <button type="button" @click="form.reset()">Reset</button>
</template>
```

From the repository root, run `pnpm --filter form-sandbox dev` to try the profile form with adapted Quasar inputs, collapsible groups, asynchronous city options and saving with `useSubmit()`.
