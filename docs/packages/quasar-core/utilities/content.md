---
title: content
---

# content

Use `content` from `@kalisio/quasar-core` to connect component descriptors to application data. Bind a fresh copy if the original configuration must remain reusable.

`HANDLERS` lists the paths processed as handlers (`handler`, `visible`, `hidden`, `disabled` and `on.listener`). `RESERVED_BINDINGS` lists properties skipped by ordinary property binding (`content`, `visible`, `hidden` and `route`). Both arrays are named exports.

## registerResolver

Appends a shared resolver. Resolvers run in registration order and there is no unregister method.

### Signature

```js
content.registerResolver(resolver)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `resolver` | `function` | Yes | — | Receives the original expression, context and arguments. Return `undefined` to continue lookup. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.registerResolver(value => value === ':app' ? 'Atlas' : undefined)
```

## resolve

Passes literals through. Custom resolvers run first, followed by numeric argument lookup or a context path lookup.

### Signature

```js
content.resolve(value, context, args = [])
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `unknown` | Yes | — | Literal or expression starting with `:`. |
| `context` | `object` | Yes | — | Data and methods available to bindings. |
| `args` | `array` | No | `[]` | Positional arguments for numeric references. |

### Returns

| Type | Description |
| --- | --- |
| `unknown` | Resolved value or `undefined` for a missing reference. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.resolve(':user.name', { user: { name: 'Ada' } })
```

## bindParams

Resolves nested arrays and object values recursively.

### Signature

```js
content.bindParams(params, context, args)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `params` | `unknown` | Yes | — | Parameters for the handler. |
| `context` | `object` | Yes | — | Data and methods available to bindings. |
| `args` | `array` | Yes | — | Positional arguments for numeric references. |

### Returns

| Type | Description |
| --- | --- |
| `unknown` | Rebuilt parameters with resolved values. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.bindParams([':id', ':0'], { id: 2 }, ['save'])
```

## generateHandler

Looks up the target at call time. Functions receive the original arguments or explicitly bound parameters. Other targets supply their value directly. Negation acts immediately on the result.

### Signature

```js
content.generateHandler(context, name, params)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `context` | `object` | Yes | — | Data and methods available to bindings. |
| `name` | `string` | Yes | — | Context path. Prefix with `!` to negate the result. |
| `params` | `array` | No | — | Parameters for the handler. |

### Returns

| Type | Description |
| --- | --- |
| `function` | Callable wrapper. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.generateHandler({ active: true }, '!active')()
```

## bindHandler

Replaces a handler name or `{ name, params }` descriptor in place. Arrays run synchronously until a falsy result stops the chain.

### Signature

```js
content.bindHandler(component, path, context)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `component` | `object` | Yes | — | Mutable component descriptor. |
| `path` | `string` | Yes | — | Handler path in the descriptor. |
| `context` | `object` | Yes | — | Data and methods available to bindings. |

### Returns

| Type | Description |
| --- | --- |
| `unknown` | Value at the path after binding. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.bindHandler({ visible: 'active' }, 'visible', { active: true })
```

## bindProperties

Resolves strings recursively outside reserved and omitted keys. Mutates object properties and maps arrays.

### Signature

```js
content.bindProperties(item, context, omit = [])
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `item` | `object or array` | Yes | — | Properties to bind. |
| `context` | `object` | Yes | — | Data and methods available to bindings. |
| `omit` | `string[]` | No | `[]` | Additional property names to skip. |

### Returns

| Type | Description |
| --- | --- |
| `object or array` | Bound properties. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.bindProperties({ label: ':title' }, { title: 'Map' })
```

## bind

Binds handler paths before ordinary properties and recurses into nested `content`. Omissions apply only to property binding.

### Signature

```js
content.bind(data, context, omit = [])
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `data` | `array` | Yes | — | Component descriptors. |
| `context` | `object` | Yes | — | Data and methods available to bindings. |
| `omit` | `string[]` | No | `[]` | Additional property names to skip. |

### Returns

| Type | Description |
| --- | --- |
| `array` | Original collection with modified descriptors. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.bind([{ label: ':name', handler: 'save' }], { name: 'Save', save: () => true })
```

## filter

Applies a Sift query after replacing nested content with filtered results. For an object, the query also applies to the object itself.

### Signature

```js
content.filter(data, filter)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `data` | `array or object` | Yes | — | Component descriptors. |
| `filter` | `object` | Yes | — | Sift query. |

### Returns

| Type | Description |
| --- | --- |
| `array, object or undefined` | Matching entries, a matching object or `undefined` for a rejected object. |

### Examples

```js
import { content } from '@kalisio/quasar-core'

content.filter([{ id: 'save' }, { id: 'cancel' }], { id: 'save' })
```
