import { createApp, h, nextTick, reactive } from 'vue'
import { userEvent } from 'vitest/browser'
import { Quasar } from 'quasar'
import 'quasar/dist/quasar.css'
import QeTooltip from '../../src/components/QeTooltip.vue'

describe('QeTooltip', () => {
  let app, host, away

  const ellipsis = { display: 'block', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }
  const longText = 'Release handoff: outstanding decisions and approval owners'

  function mount ({ text, width = '100px', overflow = true, selector = null }) {
    const state = reactive({ width })
    app = createApp({
      setup () {
        return () => h('div', {
          'data-testid': 'anchor',
          style: selector ? { width: '400px' } : { ...ellipsis, width: state.width }
        }, [
          selector ? h('span', { class: 'label', style: { ...ellipsis, width: state.width } }, text) : text,
          h(QeTooltip, { overflow, selector }, () => 'Full text')
        ])
      }
    })
    app.use(Quasar)
    app.mount(host)
    return state
  }

  const anchor = () => host.querySelector('[data-testid="anchor"]')
  const tooltip = () => document.querySelector('.q-tooltip')

  async function expectTooltip (shown) {
    await userEvent.hover(anchor())
    if (shown) {
      await expect.poll(tooltip).not.toBeNull()
      expect(tooltip().textContent).toBe('Full text')
    } else {
      // Leave time for a tooltip to show
      await new Promise(resolve => setTimeout(resolve, 300))
      expect(tooltip()).toBeNull()
    }
    // Unhovering moves to the middle of the body, which may still be over a wide anchor
    await userEvent.hover(away)
    await expect.poll(tooltip).toBeNull()
  }

  beforeEach(() => {
    host = document.createElement('div')
    away = document.createElement('div')
    away.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 20px; height: 20px'
    document.body.append(host, away)
  })

  afterEach(() => {
    app?.unmount()
    app = null
    host.remove()
    away.remove()
  })

  it('shows like a Quasar tooltip by default, even if the text fits', async () => {
    mount({ text: 'Notes', overflow: false })
    await expectTooltip(true)
  })
  it('ignores its selector without overflow', async () => {
    mount({ text: 'Notes', overflow: false, selector: '.missing' })
    await expectTooltip(true)
  })
  it('shows with overflow when its anchor truncates its text', async () => {
    mount({ text: longText })
    await expectTooltip(true)
  })
  it('stays hidden with overflow while the text fits', async () => {
    mount({ text: 'Notes' })
    await expectTooltip(false)
  })
  it.each([
    [longText, true],
    ['Notes', false]
  ])('measures the element given by its selector with %s', async (text, shown) => {
    mount({ text, selector: '.label' })
    await expectTooltip(shown)
  })
  it('stays hidden when its selector matches nothing', async () => {
    mount({ text: longText, selector: '.missing' })
    await expectTooltip(false)
  })
  it('measures again on each hover, so it follows resizes', async () => {
    const state = mount({ text: 'Release notes', width: '300px' })
    await expectTooltip(false)
    state.width = '40px'
    await nextTick()
    await expectTooltip(true)
  })
})
