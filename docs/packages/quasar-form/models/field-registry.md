---
title: FieldRegistry
description: Register the Vue components named by form fields.
---

# FieldRegistry

Create a `FieldRegistry` and pass it to [QeForm](../components/qe-form.md). Each form resolves `field.component` against its supplied registry. A missing entry causes a rendering error that identifies the registry, component name and field path.

| Method | Behavior |
| --- | --- |
| `new FieldRegistry(name?)` | Creates a registry. Its diagnostic name defaults to `fields`. |
| `register(key, component, adapter?)` | Registers a component under a non-empty string key and throws if the key already exists. If supplied, the adapter is applied once before storage. |
| `replace(key, component, adapter?)` | Replaces the component for an existing key, with the same optional adaptation. |
| `get(key)` | Looks up the stored component and returns `undefined` for an unknown key. |

Register Vue component objects or functional components. For lazy loading, wrap the loader with Vue’s `defineAsyncComponent()`. Register a component that implements the [field contract](../composables/use-field.md) directly, or provide an adapter created with [fieldAdapter()](../utilities/field-adapter.md).

```js
import { defineAsyncComponent } from 'vue'
import { FieldRegistry } from '@kalisio/quasar-form'

const registry = new FieldRegistry('profile')
registry.register('ProfileField', defineAsyncComponent(() => import('./ProfileField.vue')))
```

The registry and its stored components are kept outside Vue’s reactivity. Populate the registry before rendering the form.
