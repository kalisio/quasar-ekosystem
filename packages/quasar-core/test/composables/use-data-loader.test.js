import { createApp, createSSRApp, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { json } from '@kalisio/common-core/io/json'
import { useDataLoader } from '../../src/composables/use-data-loader.js'

describe('useDataLoader', () => {
  let app

  function mount (source, options) {
    let state
    app = createApp({
      setup () {
        state = useDataLoader(source, options)
        return () => null
      }
    })
    app.mount(document.createElement('div'))
    return state
  }

  afterEach(() => {
    app?.unmount()
    app = null
  })

  it('does not request data on the server', async () => {
    const loader = vi.fn()
    await renderToString(createSSRApp({
      setup () {
        useDataLoader('url', { loader })
        return () => null
      }
    }))
    expect(loader).not.toHaveBeenCalled()
  })

  it('accepts a common-core reader and keeps zero', async () => {
    const state = mount(new Blob(['0']), { loader: json.read, validate: Number.isFinite })
    expect(state.loading.value).toBe(true)
    await vi.waitFor(() => expect(state.loading.value).toBe(false))
    expect(state.data.value).toBe(0)
    expect(state.error.value).toBeNull()
    expect(state.empty.value).toBe(false)
  })

  it('skips missing sources and empty results before validation', async () => {
    const source = ref(null)
    const loader = vi.fn(() => [])
    const validate = vi.fn()
    const state = mount(() => source.value, { loader, validate })
    expect(state.empty.value).toBe(true)
    expect(loader).not.toHaveBeenCalled()
    source.value = 'list'
    await nextTick()
    expect(loader).toHaveBeenCalledOnce()
    expect(validate).not.toHaveBeenCalled()
    expect(state.empty.value).toBe(true)
  })

  it('resets errors when the source changes', async () => {
    const source = ref('failed')
    const failure = new Error('offline')
    const loader = vi.fn().mockRejectedValueOnce(failure).mockResolvedValueOnce(-1).mockResolvedValueOnce(1)
    const state = mount(source, { loader, validate: value => value > 0 })
    await nextTick()
    expect(state.error.value).toBe(failure)
    source.value = 'invalid'
    await nextTick()
    expect(state.error.value).toBeInstanceOf(TypeError)
    source.value = 'valid'
    await nextTick()
    expect(state.error.value).toBeNull()
    expect(state.data.value).toBe(1)
  })

  it('wraps non-Error failures', async () => {
    const state = mount('source', { loader: vi.fn().mockRejectedValue('failed') })
    await nextTick()
    expect(state.error.value.cause).toBe('failed')
  })

  it('aborts on replacement and unmount and ignores late completions', async () => {
    const source = ref('first')
    const requests = []
    const state = mount(source, {
      loader (input, { request }) {
        const pending = Promise.withResolvers()
        requests.push({ ...pending, signal: request.signal })
        return pending.promise
      }
    })
    source.value = 'second'
    await nextTick()
    expect(requests[0].signal.aborted).toBe(true)
    requests[0].resolve('obsolete')
    await nextTick()
    expect(state.data.value).toBeNull()
    expect(state.loading.value).toBe(true)
    app.unmount()
    app = null
    expect(requests[1].signal.aborted).toBe(true)
    requests[1].reject(new Error('aborted'))
    await nextTick()
    expect(state.error.value).toBeNull()
  })
})
