---
title: Form schema
description: Declare form fields, nested values, defaults and groups in JSON Schema.
---

# Form schema

Use JSON Schema keywords such as `type`, `required`, `enum` and `default` to describe the data. Add `field` on a named property to render it and `groups` at the root to arrange fields into sections. The form removes these UI keywords from the validation schema.

```json
{
  "type": "object",
  "properties": {
    "personal": {
      "type": "object",
      "default": {},
      "required": ["firstName"],
      "properties": {
        "firstName": {
          "type": "string",
          "minLength": 2,
          "field": {
            "component": "QInput",
            "class": "col-12 col-sm-6",
            "props": { "label": "First name", "outlined": true }
          }
        }
      }
    },
    "newsletter": {
      "type": "boolean",
      "default": false,
      "field": {
        "component": "QToggleField",
        "props": { "label": "Subscribe to the newsletter" }
      }
    }
  },
  "groups": [
    {
      "label": "Personal information",
      "icon": "person",
      "fields": ["/personal/firstName"]
    }
  ]
}
```

Register `QInput` and [adapt and register `QToggle`](./utilities/field.md#examples) as `QToggleField` before using this schema.

## Field definitions

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `component` | string | Yes | — | Registered Vue component name. |
| `props` | object | No | `{}` | Component bindings. |
| `class` | Vue class binding | No | `col-12` | Wrapper classes. |
| `slots` | object | No | — | Component descriptors keyed by slot name. |
| `messages` | object | No | — | Custom validation messages keyed by JSON Schema keyword. |

The form derives the field path from the property location. QeForm supplies values and validation feedback through the [field contract](#field-contract). Register components by name with `app.component()`. Vue resolves both PascalCase and kebab-case names.

Each slot takes a descriptor with `component` and optional `props`, or an array of descriptors rendered in order. A slot with `null` or `[]` falls back to the field component's own content. Slot descriptors follow [schema patches](./model.md#dynamic-schema).

```js
const emailField = {
  component: 'QInput',
  props: { label: 'PROFILE.EMAIL' },
  slots: {
    prepend: { component: 'QIcon', props: { name: 'mail' } },
    append: { component: 'QBadge', props: { label: 'PROFILE.PRIVATE' } }
  }
}
```

### Internationalization

Group labels and the top-level `label`, `hint`, and `placeholder` props of fields and slot components accept translation keys and literal text. The form translates non-empty strings when it renders, using the global Vue I18n Composer's `t()`. A string that is not a translation key is rendered as is. It follows the Composer's locale and fallback settings and preserves the values stored in the schema. Each component in a slot array gets its own translated props, including after a schema patch.

Use a translation descriptor to localize any prop value, including values nested in objects or arrays. A descriptor is a plain object with a non-empty `$t` string and an optional `params` plain object. These are the only descriptor keys. Each key in `params` supplies a named interpolation value, such as `count` for `{count}`. A numeric `count` also selects the Vue I18n plural form. The form resolves descriptors during rendering, so locale changes update the displayed text without changing the schema, model values, or validation state.

```json
{
  "options": [
    { "label": { "$t": "profile.countries.DE" }, "value": "DE" }
  ],
  "hint": { "$t": "profile.countriesAvailable", "params": { "count": 1 } }
}
```

The same syntax works for adapted controls such as `controlProps.label` and slot props such as `tooltip`. Objects that do not match the descriptor shape are still traversed for nested descriptors. Other nested strings pass through unchanged.

### Validation messages

The form displays the first Ajv error for each field. It looks up that error's keyword in `field.messages`, so a missing required property can display a different message from a value that fails `minLength` or `format`. When the field has no entry for the keyword, it displays Ajv's original localized message. The validation result keeps the original errors.

```js
const passwordField = {
  component: 'QInput',
  props: { label: 'PROFILE.PASSWORD' },
  messages: {
    required: 'Please enter your password',
    minLength: 'PROFILE.PASSWORD_TOO_SHORT'
  }
}
```

Messages can be literal text or translation keys. The form translates them with the global Vue I18n Composer's `t()`, which renders a string that is not a translation key as is. The Composer resolves translation keys using its locale and fallback settings. Ajv's error parameters are passed as named interpolation values. For example, the translation for `PROFILE.PASSWORD_TOO_SHORT` can be `The password must contain at least {limit} characters`.

Use [`patchSchema()`](./model.md#dynamic-schema) to add or update entries. Patches merge the supplied entries into the field's current messages, so a displayed error can use the updated message immediately. `reset()` restores the original message definitions.

## Nested properties and defaults

Field discovery follows named `properties` depth first, in JavaScript property enumeration order. When a property declares a field, that component edits the entire value at the property and discovery stops there.

Field paths are JSON Pointers relative to the data. Use `/personal/firstName` for the nested field above. Escape `~` as `~0` and `/` as `~1` within a property name.

The form initializes its model from a copy of the supplied values with defaults from the full schema. Supplied values take precedence, including explicit `null` values inside the model. Nested defaults can populate a missing parent object. If neither values nor defaults supply data, the model starts as `{}`. Reset restores this initial model.

## Field selection

Pass `fields` to [QeForm](./components/qe-form.md) or to the [useForm()](./composables/use-form.md) options. Supply an array of JSON Pointer strings. Each pointer must match a declared field or contain at least one declared field below it. For example, `['/personal']` selects all discovered fields below `personal`, while `['/personal/firstName']` selects a single field. The selection preserves schema and group order. Repeated or overlapping pointers select each field once.

Omitting `fields` renders all declared fields and validates the full data model against the schema, including properties without fields. With an explicit selection, the form projects the validation schema and validation data to the selected field paths. An empty array selects no fields and validates an empty object against the projected schema. Projection uses common-core’s `schema.pick()`, which adjusts affected `required` lists and may reject schemas it cannot project. The form still holds the full model, including initial values and defaults outside the selection.

## Groups

Declare groups in the root `groups` array. Each group lists exact field pointers in `fields`, in display order. `label` names the section and `icon` is used in collapsible headers and tabs.

Fields are assigned to the first group that references them. References to unknown or unselected fields are skipped and groups with no remaining fields are omitted. QeForm renders ungrouped fields first in schema order, followed by the groups in declaration order.

## Field contract

QeForm passes the following bindings to the registered field component alongside its [schema props and slots](#field-definitions).

| Name | Type | Description |
| --- | --- | --- |
| `modelValue` | any | Current value at the field path. |
| `error` | boolean | Whether the field has validation errors. |
| `errorMessage` | string or undefined | Message from the first error. |

| Name | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | any | New field value. |
| `update:loading` | boolean | Optional field loading state. |

Value updates are queued through `setValue()`. QeForm clears a field's loading state when its component unmounts. Quasar components such as `QInput` and `QSelect` already implement this contract. For controls such as `QToggle`, see [field.adapt()](./utilities/field.md#adapt).

## Shared field props

Pass `fieldProps` to set defaults for each field component. QeForm shallowly merges them with each field's schema `props` and then resolves [translations](#internationalization). Field-specific values take precedence, including `false`. A field-specific object replaces the shared object for that prop.

Shared props update reactively and leave the schema and field descriptors intact. Slot components get their props from their own descriptors. If a field uses a different Quasar appearance, explicitly set the shared appearance flag to `false` on that field and enable the desired flag.

## Group layouts

Ungrouped fields are always visible above the groups.

- `flat` renders each group as a section with an optional label.
- `collapsible` renders initially open expansion sections with labels and icons.
- `tabs` renders labeled tabs with icons and initially selects the first group. Visited panels stay mounted while the tab layout is active.

Collapsible sections and tabs indicate when a group has errors. Validation includes selected fields in every group, even when their controls are hidden or have yet to mount.
