---
title: QeForm
description: Render a form from a JSON Schema, with its fields, groups and layout.
---

# QeForm

Renders a form from a JSON Schema. The form is managed by `useForm()`: `QeForm` renders its fields, validates it on request, and validates it again after a failed validation whenever its values or its validation schema change, until it is valid.

## Props

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `schema` | `object` | | JSON Schema of the values, declaring the fields in `field` objects and their groups in `groups`. Read once, when the form is created. |
| `initialValues` | `object` | | Initial values, completed with the defaults of the schema. Read once. |
| `fields` | `string[]` | | Paths of the fields to render and validate, all the declared fields by default. Read once. |
| `handlers` | `object` | | Change handlers, by the paths of the values they observe. Read once. |
| `layout` | `string` | `'flat'` | Presentation of the groups: `flat` sections, `collapsible` sections initially opened, or `tabs`, with the first group selected initially |

## Exposed

| Name | Description |
|------|-------------|
| `values` | Read-only values of the form |
| `errors` | Complete Ajv errors of the last validation |
| `valid` | `true` or `false` after a validation, `undefined` until the form is validated or once its values or its validation schema have changed |
| `validating` | Whether a validation is running |
| `loading` | Whether a change is running or a field reports a loading state |
| `getValue(path)` | Returns the value at a field path |
| `setValue(path, value)` | Changes a value and runs the change handlers, then resolves |
| `getSchema(path)` | Returns the read-only schema node of a field, `''` for the whole schema |
| `patchSchema(path, patch)` | Updates the schema node of a field, such as its validation keywords or its `field` object, then resolves |
| `validate()` | Validates the form once the running changes have completed, and resolves with `{ valid, errors }`, or `undefined` when a reset or the unmounting of the form cancels it |
| `reset()` | Restores the initial values and the initial schema, and leaves the form unvalidated |

## Fields

A field is declared by the `field` object of a property of the schema:

| Option | Type | Description |
|--------|------|-------------|
| `component` | `string` | Name of the field component, registered in the application with `app.component()` |
| `props` | `object` | Properties of the field component |
| `class` | `string` | Classes of the field container, `col-12` by default |
| `slots` | `object` | Components injected into the slots of the field component, by slot name |

The components are resolved like the components of a template, among those registered in the application: `'q-input'` and `'QInput'` both resolve the component registered as `QInput`. An unregistered component raises an error that names it, with the field or the slot that uses it.

### Field contract

A field component follows the Quasar field contract:

| Name | Kind | Description |
|------|------|-------------|
| `modelValue` | prop | Value of the field |
| `error` | prop | Whether the field has validation errors |
| `errorMessage` | prop | Message of the first validation error of the field |
| `update:modelValue` | event | Changes the value of the field |
| `update:loading` | event | Optional, reports whether the field is loading |

`QInput`, `QSelect` and `QFile` follow this contract. Other controls are adapted with [`field.adapt()`](../utilities/field.md). The complete Ajv errors stay available through the `errors` exposed by `QeForm`.

### Field slots

Each slot of `slots` receives a component descriptor `{ component, props }` or an array of descriptors, rendered in their declaration order. A slot without descriptors is not provided, so that the field component keeps its own content for it. With Quasar fields, the native slots apply: `before`, `prepend`, `append` and `after`, among others.

```js
field: {
  component: 'QInput',
  props: { label: 'Email', outlined: true },
  slots: {
    prepend: { component: 'QIcon', props: { name: 'mail' } },
    append: [
      { component: 'QBadge', props: { label: 'Private' } },
      { component: 'InfoButton', props: { tooltip: 'Only used to send the newsletter' } }
    ]
  }
}
```

The slots follow the schema updates: `patchSchema()` merges the descriptors of a slot, replaces its arrays, and `[]` or `null` removes the components of a slot.

## Groups

The `groups` of the schema gather fields under a `label` and an `icon`:

```js
groups: [
  { label: 'Personal information', icon: 'person', fields: ['/firstName', '/lastName'] },
  { label: 'Location', icon: 'place', fields: ['/country', '/city'] }
]
```

The fields that belong to no group are displayed first, whatever the layout. With the `collapsible` and `tabs` layouts, the groups that contain errors are highlighted, since their fields may be hidden. In the `tabs` layout, the fields of a tab stay mounted once displayed, and the fields of every tab are validated.

## Change handlers

A handler receives a context with the `path`, `value` and `previousValue` of the change, the form `values`, and `getValue()`, `getSchema()`, `setValue()` and `patchSchema()`, which run within the change. A handler may be asynchronous: the form is loading until it completes.

```js
const handlers = {
  async '/location/country' ({ value, setValue, patchSchema }) {
    await setValue('/location/city', undefined)
    const cities = await fetchCities(value)
    await patchSchema('/location/city', { enum: cities, field: { props: { options: cities } } })
  }
}
```

## Examples

```html
<qe-form ref="form" :schema="schema" :handlers="handlers" layout="collapsible" />
```

```js
const result = await form.value.validate()
if (result?.valid) save(form.value.values)
```
