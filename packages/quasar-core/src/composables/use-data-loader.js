import { onMounted, ref, shallowRef, toValue, watch } from 'vue'
import { assert, ensure, is } from '@kalisio/common-core/predicates'

export function useDataLoader (source, { loader, validate } = {}) {
  assert.that(loader, is.function, 'loader must be a function')
  if (validate !== undefined) assert.that(validate, is.function, 'validate must be a function')

  const data = shallowRef(null)
  const loading = ref(true)
  const error = shallowRef(null)
  const empty = ref(false)

  async function load (input, previous, onCleanup) {
    const controller = new AbortController()
    const { signal } = controller
    onCleanup(() => controller.abort())
    loading.value = true
    data.value = null
    error.value = null
    empty.value = false
    try {
      if (is.nil(input) || input === '') {
        empty.value = true
        return
      }
      const result = await loader(input, { request: { signal } })
      // A custom loader may finish even after its source has changed.
      if (signal.aborted) return
      if (is.empty(result)) {
        empty.value = true
        return
      }
      if (validate) ensure.that(result, validate, 'Invalid data')
      data.value = result
    } catch (cause) {
      if (signal.aborted) return
      if (cause instanceof Error) error.value = cause
      else error.value = new Error('Failed to load data', { cause })
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  onMounted(() => watch(() => toValue(source), load, { immediate: true }))
  return { data, loading, error, empty }
}
