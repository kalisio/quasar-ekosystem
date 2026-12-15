import { createApp, h, nextTick, reactive } from 'vue'
import { userEvent } from 'vitest/browser'
import { Quasar } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import QeOverflowTooltip from '../../src/components/QeOverflowTooltip.vue'

describe('QeOverflowTooltip', () => {
  let app, host, away

  const ellipsis = { display: 'block', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }
  const longText = 'Release handoff: outstanding decisions and approval owners'

  function mount ({ text, width = '100px', selector = null, always = false }) {
    const state = reactive({ width })
    app = createApp({
      setup () {
        return () => h('div', {
          'data-testid': 'anchor',
          style: selector ? { width: '400px' } : { ...ellipsis, width: state.width }
        }, [
          selector ? h('span', { class: 'label', style: { ...ellipsis, width: state.width } }, text) : text,
          h(QeOverflowTooltip, { selector, always }, () => 'Full text')
        ])
      }
    })
    app.use(Quasar)
    app.use(createTestI18n())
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

  it('shows when its anchor truncates its text', async () => {
    mount({ text: longText })
    await expectTooltip(true)
  })
  it('stays hidden while the text fits', async () => {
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
  it('always shows when asked, even if the text fits', async () => {
    mount({ text: 'Notes', always: true })
    await expectTooltip(true)
  })
  it('measures again on each hover, so it follows resizes', async () => {
    const state = mount({ text: 'Release notes', width: '300px' })
    await expectTooltip(false)
    state.width = '40px'
    await nextTick()
    await expectTooltip(true)
  })
})
