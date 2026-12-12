---
title: useRequest
---

# useRequest

Create a request during Vue component setup. All calls share a cancellation signal. Vue aborts the request before unmount unless it has already been aborted. The getters read the current state without Vue reactivity. Create a new request to use a fresh signal.

## Signature

```js
useRequest(url, options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `url` | `string` or `URL` | Yes | — | HTTP, HTTPS, blob or data URL. Relative strings require a document or location base. |
| `options` | `object` | No | `{}` | Common-core request defaults including fetch options, `signal`, `timeout`, `retries` (default `3`), `retryDelay`, `maxRetryAfter` and `shouldRetry`. |

## Returns

| Type | Description |
| --- | --- |
| `object` | Request with the following methods and getters. |
| `fetch(fetchOptions?)` | Applies per-call options and returns a `Promise<Response \| undefined>`. Check `response.ok` for HTTP failures. |
| `abort(reason?)` | Aborts the shared signal with an optional reason. |
| `boolean` | `aborted` indicates whether the shared signal has fired. |
| `AbortSignal` | `signal` exposes the shared signal. |

## Throws

Invalid URLs or request defaults can throw during setup. If fetching fails while the shared signal is aborted, the promise resolves to `undefined`. Other failures reject, including cancellation through a separate per-call signal alone.

## Examples

```vue
<script setup>
import { useRequest } from '@kalisio/quasar-core'

const profile = useRequest('/api/profile', { retries: 0 })
async function load () {
  const response = await profile.fetch()
  if (response?.ok) console.log(await response.json())
}
</script>

<template>
  <button @click="load">Load profile</button>
</template>
```
