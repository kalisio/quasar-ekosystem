/* global WheelEvent */
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { Quasar } from 'quasar'
import { QeImage } from '../../src/components/index.js'
import landscape from '../fixtures/landscape.svg?url'
import portrait from '../fixtures/portrait.svg?url'

enableAutoUnmount(afterEach)

function mountImage (src, style, slots) {
  return mount(QeImage, {
    attachTo: document.body,
    attrs: { style },
    props: { src, alt: 'Test fixture', panZoom: true },
    slots,
    global: { plugins: [Quasar] }
  })
}

function expectLayout (wrapper, width, height) {
  const box = wrapper.get('img').element.getBoundingClientRect()
  const viewport = wrapper.get('.qe-image__viewport').element.getBoundingClientRect()
  expect(box.width).toBeCloseTo(width)
  expect(box.height).toBeCloseTo(height)
  expect(box.left + box.width / 2).toBeCloseTo(viewport.left + viewport.width / 2)
  expect(box.top + box.height / 2).toBeCloseTo(viewport.top + viewport.height / 2)
}

describe('QeImage in Chromium', () => {
  it.each([[landscape, 100, 50], [portrait, 30, 60]])('centers a constrained image while preserving its aspect ratio', async (src, width, height) => {
    const wrapper = mountImage(src, { width: '100px', height: '60px' })
    await expect.poll(() => wrapper.emitted('load')).toHaveLength(1)
    expectLayout(wrapper, width, height)
  })

  it('uses the intrinsic image dimensions in an unconstrained viewport', async () => {
    const wrapper = mountImage(portrait)
    await expect.poll(() => wrapper.emitted('load')).toHaveLength(1)
    expectLayout(wrapper, 80, 160)
  })

  it('resizes the displayed image box with the viewport', async () => {
    const wrapper = mountImage(landscape, { width: '200px', height: '100px' })
    await expect.poll(() => wrapper.emitted('load')).toHaveLength(1)
    expectLayout(wrapper, 160, 80)
    wrapper.element.style.width = '60px'
    wrapper.element.style.height = '100px'
    await expect.poll(() => wrapper.get('img').element.getBoundingClientRect().width).toBeCloseTo(60)
    expectLayout(wrapper, 60, 30)
  })

  it('keeps action wheel events outside the PanZoom viewport', async () => {
    let actions
    const wrapper = mountImage(landscape, { width: '200px', height: '120px' }, {
      actions: value => {
        actions = value
        return h('button', { type: 'button', onClick: () => value.setTransform({ scale: 2 }) }, 'Zoom in')
      }
    })
    await expect.poll(() => actions.ready).toBe(true)
    const button = wrapper.get('button')
    const viewport = wrapper.get('.qe-image__viewport').element
    expect(viewport.contains(button.element)).toBe(false)
    const wheel = new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })
    button.element.dispatchEvent(wheel)
    expect(wheel.defaultPrevented).toBe(false)
    expect(actions.transform.scale).toBe(1)
    await button.trigger('click')
    expect(actions.transform.scale).toBe(2)
  })
})
