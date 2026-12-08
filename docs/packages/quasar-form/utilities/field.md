---
title: field
description: Adapt an existing Vue component to the Quasar field contract.
---

# field

The `field` namespace is exported by `@kalisio/quasar-form`. Its [`adapt(component)`](../API/utilities/field.md) method wraps a Vue component in a Quasar `QField`.

```js
import { QToggle } from 'quasar'
import { field } from '@kalisio/quasar-form'

app.component('QToggleField', field.adapt(QToggle))
```
