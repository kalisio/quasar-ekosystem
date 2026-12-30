import { createApp, h, nextTick, reactive } from 'vue'
import { Quasar } from 'quasar'
import QeDataView from '../../src/components/QeDataView.vue'

describe('QeDataView', () => {
  let app, host

  function mount (props, slots) {
    host = document.createElement('div')
    app = createApp({ render: () => h(QeDataView, { ...props }, slots) })
    app.use(Quasar)
    app.mount(host)
  }

  afterEach(() => app.unmount())

  it('prioritizes loading, error and empty before displaying content', async () => {
    const props = reactive({ loading: true, error: true, empty: true, loadingLabel: 'Chargement' })
    mount(props, { default: () => 'Content' })
    expect(host.querySelector('[aria-busy=true] .q-spinner')).toBeTruthy()
    expect(host.textContent.trim()).toBe('Chargement')
    props.loading = false
    await nextTick()
    expect(host.querySelector('[role=alert]').textContent).toBe('Unable to load data.')
    props.error = false
    await nextTick()
    expect(host.querySelector('[role=status]').textContent).toBe('No data available.')
    props.empty = false
    await nextTick()
    expect(host.textContent).toBe('Content')
  })

  it('supports custom slots and exposes the error', async () => {
    const props = reactive({ loading: true, empty: true, error: new Error('Offline') })
    mount(props, {
      loading: () => 'Wait',
      error: ({ error }) => error.message,
      empty: () => 'Nothing'
    })
    expect(host.textContent).toBe('Wait')
    props.loading = false
    await nextTick()
    expect(host.textContent).toBe('Offline')
    props.error = null
    await nextTick()
    expect(host.textContent).toBe('Nothing')
  })
})
