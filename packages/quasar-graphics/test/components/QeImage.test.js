import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { Quasar, QIcon, QSpinner } from 'quasar'
import { QeImage } from '../../src/components/index.js'

enableAutoUnmount(afterEach)
afterEach(() => vi.restoreAllMocks())

function mountImage (props = {}, slots = {}) {
  return mount(QeImage, {
    props: { src: '/first.svg', alt: 'Example image', ...props },
    slots,
    global: { plugins: [Quasar] }
  })
}

describe('QeImage', () => {
  it('requires src and alt and accepts empty alt text for decorative images', () => {
    const wrapper = mountImage({ alt: '' })
    expect(QeImage.props.src.required).toBe(true)
    expect(QeImage.props.alt.required).toBe(true)
    expect(wrapper.get('img').attributes('alt')).toBe('')
    expect(wrapper.get('img').attributes('src')).toBe('/first.svg')
    expect(wrapper.get('img').attributes('draggable')).toBe('true')
  })

  it('shows loading and forwards the native load event', async () => {
    const wrapper = mountImage()
    expect(wrapper.findComponent(QSpinner).exists()).toBe(true)
    expect(wrapper.get('img').element.style.display).toBe('none')
    const event = new Event('load')
    wrapper.get('img').element.dispatchEvent(event)
    await nextTick()
    expect(wrapper.emitted('load')).toEqual([[event]])
    expect(wrapper.findComponent(QSpinner).exists()).toBe(false)
    expect(wrapper.get('img').element.style.display).toBe('')
  })

  it('shows the default error icon and forwards the native error event', async () => {
    const wrapper = mountImage()
    const event = new Event('error')
    wrapper.get('img').element.dispatchEvent(event)
    await nextTick()
    expect(wrapper.emitted('error')).toEqual([[event]])
    expect(wrapper.getComponent(QIcon).props('name')).toBe('broken_image')
    expect(wrapper.findComponent(QSpinner).exists()).toBe(false)
    expect(wrapper.get('img').element.style.display).toBe('none')
  })

  it('renders custom loading and error slots and returns to idle for an empty source', async () => {
    const wrapper = mountImage({}, {
      loading: () => h('span', 'Waiting'),
      error: () => h('span', 'Unavailable')
    })
    expect(wrapper.text()).toBe('Waiting')
    await wrapper.get('img').trigger('error')
    expect(wrapper.text()).toBe('Unavailable')
    await wrapper.setProps({ src: '' })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toBe('')
    expect(wrapper.get('.qe-image__viewport').attributes('aria-busy')).toBe('false')
  })

  it.each([[160, 'loaded'], [0, 'error']])('recognizes an already-complete image with natural width %s', async (width, status) => {
    vi.spyOn(window.HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    vi.spyOn(window.HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(width)
    const wrapper = mountImage()
    await nextTick()
    expect(wrapper.get('img').element.style.display).toBe(status === 'loaded' ? '' : 'none')
    expect(wrapper.findComponent(QIcon).exists()).toBe(status === 'error')
    expect(wrapper.findComponent(QSpinner).exists()).toBe(false)
  })

  it('ignores stale load and error events during successive source changes', async () => {
    vi.spyOn(window.HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false)
    const wrapper = mountImage()
    const first = wrapper.get('img').element
    await wrapper.setProps({ src: '/second.svg' })
    const second = wrapper.get('img').element
    await wrapper.setProps({ src: '/third.svg' })
    expect(wrapper.get('img').element).not.toBe(second)
    first.dispatchEvent(new Event('load'))
    second.dispatchEvent(new Event('error'))
    await nextTick()
    expect(wrapper.emitted('load')).toBeUndefined()
    expect(wrapper.emitted('error')).toBeUndefined()
    expect(wrapper.findComponent(QSpinner).exists()).toBe(true)
    await wrapper.get('img').trigger('load')
    expect(wrapper.emitted('load')).toHaveLength(1)
  })

  it('exposes unwrapped actions, forwards transforms and recreates at identity when enabled', async () => {
    let actions
    const wrapper = mountImage({ panZoom: true, panZoomOptions: { maxScale: 3 } }, {
      actions: value => {
        actions = value
        return h('button', { 'aria-label': 'Zoom in', onClick: () => value.setTransform({ scale: 5 }) })
      }
    })
    const viewport = wrapper.get('.qe-image__viewport').element
    expect(actions.ready).toBe(false)
    expect(wrapper.get('img').attributes('draggable')).toBe('false')
    await wrapper.get('img').trigger('load')
    expect(actions.ready).toBe(true)
    expect(actions.transformed).toBe(false)
    expect(actions.transform).toEqual({ x: 0, y: 0, scale: 1 })
    expect(typeof actions.setTransform).toBe('function')
    expect(typeof actions.reset).toBe('function')
    await wrapper.setProps({ panZoomOptions: { maxScale: 5 } })
    await wrapper.get('button').trigger('click')
    expect(actions.transform.scale).toBe(3)
    expect(actions.transformed).toBe(true)
    expect(wrapper.emitted('transform').at(-1)).toEqual([actions.transform])
    actions.reset()
    await nextTick()
    expect(actions.transformed).toBe(false)
    actions.setTransform({ scale: 2 })
    await wrapper.setProps({ panZoom: false })
    expect(actions.ready).toBe(false)
    expect(actions.transform.scale).toBe(1)
    expect(viewport.style.touchAction).toBe('')
    await wrapper.setProps({ panZoom: true })
    expect(actions.ready).toBe(true)
    expect(actions.transform.scale).toBe(1)
    const oldImage = wrapper.get('img').element
    await wrapper.setProps({ src: '/replacement.svg' })
    expect(actions.ready).toBe(false)
    expect(oldImage.style.transform).toBe('')
    await wrapper.get('img').trigger('load')
    expect(actions.ready).toBe(true)
    const image = wrapper.get('img').element
    wrapper.unmount()
    expect(image.style.transform).toBe('')
    expect(viewport.style.touchAction).toBe('')
  })
})
