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
        "component": "QToggle",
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

## Field definitions

| Key | Behavior |
| --- | --- |
| `component` | Required string matching a key in the [FieldRegistry](./models/field-registry.md). |
| `props` | Bindings passed to the field component. Defaults to `{}`. QeForm supplies the model, values and errors through the [field contract](./composables/use-field.md). |
| `class` | Vue class binding for the field wrapper. Defaults to `col-12`. Use Quasar grid classes such as `col-12 col-sm-6` for a full-width field on extra-small screens and a half-width field from the small breakpoint. |
| `path` | Added by the form from the property’s location. Any path supplied in the field definition is replaced. |

## Nested properties and defaults

Field discovery follows named `properties` depth first, in JavaScript property enumeration order. When a property declares a field, that component edits the entire value at the property and discovery stops there.

Field paths are JSON Pointers relative to the data. Use `/personal/firstName` for the nested field above. Escape `~` as `~0` and `/` as `~1` within a property name.

The form initializes its model from a copy of the supplied values with defaults from the full schema. Supplied values take precedence, including explicit `null` values inside the model. Nested defaults can populate a missing parent object. If neither values nor defaults supply data, the model starts as `{}`. Reset restores this initial model.

## Field selection

Pass `fields` to [QeForm](./components/qe-form.md) or to the [useForm()](./composables/use-form.md) options. Each JSON Pointer must match a declared field or contain at least one declared field below it. For example, `['/personal']` selects all discovered fields below `personal`, while `['/personal/firstName']` selects a single field. The selection preserves schema and group order. Repeated or overlapping pointers select each field once.

Omitting `fields` renders all declared fields and validates the full data model against the schema, including properties without fields. With an explicit selection, the form projects the validation schema and validation data to the selected field paths. An empty array selects no fields and validates an empty object against the projected schema. Projection uses common-core’s `schema.pick()`, which adjusts affected `required` lists and may reject schemas it cannot project. The form still holds the full model, including initial values and defaults outside the selection.

## Groups

Declare groups in the root `groups` array. Each group lists exact field pointers in `fields`, in display order. `label` names the section and `icon` is used in the collapsible header.

Fields are assigned to the first group that references them. References to unknown or unselected fields are skipped and groups with no remaining fields are omitted. QeForm renders ungrouped fields first in schema order, followed by the groups in declaration order.
