import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, h, nextTick, ref, isReadonly } from 'vue'
import { mount } from '@vue/test-utils'
import { PanZoom, usePanZoom } from '../../src/index.js'

const identity = { x: 0, y: 0, scale: 1 }
let scope
let outer
let viewport
let target

beforeEach(() => {
  scope = effectScope()
  outer = document.createElement('section')
  viewport = outer.appendChild(document.createElement('div'))
  target = viewport.appendChild(document.createElement('div'))
  document.body.appendChild(outer)
})

afterEach(() => {
  scope.stop()
  outer.remove()
})

describe('usePanZoom', () => {
  it('initializes a native element using its parent as viewport', () => {
    const state = scope.run(() => usePanZoom(target))
    expect(state.ready.value).toBe(true)
    expect(state.instance.value).toBeInstanceOf(PanZoom)
    expect(state.transform.value).toEqual(identity)
    expect(viewport.style.touchAction).toBe('none')
    expect(outer.style.touchAction).toBe('')
  })

  it('resolves a Vue component reference through its root element', async () => {
    const component = ref()
    const state = scope.run(() => usePanZoom(component))
    const wrapper = mount({ render: () => h('div') }, { attachTo: viewport })
    try {
      component.value = wrapper.vm
      await nextTick()
      expect(state.ready.value).toBe(true)
      expect(wrapper.element.style.transform).toContain('scale(1)')
    } finally {
      wrapper.unmount()
    }
  })

  it('waits for a getter and a valid explicit viewport', async () => {
    const source = ref()
    const container = ref(null)
    const state = scope.run(() => usePanZoom(() => source.value, { viewport: () => container.value }))
    expect(() => state.setTransform({ scale: 3 })).not.toThrow()
    expect(() => state.reset()).not.toThrow()
    source.value = document.createTextNode('text')
    container.value = outer
    await nextTick()
    expect(state.ready.value).toBe(false)
    source.value = target
    container.value = document.createComment('viewport')
    await nextTick()
    expect(state.ready.value).toBe(false)
    container.value = outer
    await nextTick()
    expect(state.ready.value).toBe(true)
    expect(outer.style.touchAction).toBe('none')
    expect(viewport.style.touchAction).toBe('')
  })

  it('destroys on disable and recreates at identity on enable', async () => {
    const enabled = ref(false)
    const state = scope.run(() => usePanZoom(target, { enabled }))
    expect(state.ready.value).toBe(false)
    enabled.value = true
    await nextTick()
    const previous = state.instance.value
    state.setTransform({ scale: 2 })
    enabled.value = false
    await nextTick()
    expect(state.instance.value).toBeUndefined()
    expect(state.transformed.value).toBe(false)
    expect(state.transform.value).toEqual(identity)
    expect(viewport.style.touchAction).toBe('')
    previous.setTransform({ scale: 3 })
    expect(previous.getTransform().scale).toBe(2)
    enabled.value = true
    await nextTick()
    expect(state.instance.value).not.toBe(previous)
    expect(state.transform.value).toEqual(identity)
  })

  it('replaces the instance when the resolved target or viewport changes', async () => {
    const source = ref(target)
    const container = ref(viewport)
    const state = scope.run(() => usePanZoom(source, { viewport: container }))
    const first = state.instance.value
    state.setTransform({ scale: 2 })
    source.value = viewport.appendChild(document.createElement('div'))
    await nextTick()
    const second = state.instance.value
    expect(second).not.toBe(first)
    expect(target.style.transform).toBe('')
    expect(state.transform.value).toEqual(identity)
    container.value = outer
    await nextTick()
    expect(state.instance.value).not.toBe(second)
    expect(viewport.style.touchAction).toBe('')
    expect(outer.style.touchAction).toBe('none')
    scope.stop()
    expect(state.ready.value).toBe(false)
    expect(source.value.style.transform).toBe('')
    expect(outer.style.touchAction).toBe('')
  })

  it('publishes readonly snapshots and forwards transform updates and resets', () => {
    const onChange = vi.fn()
    const options = { onChange, maxScale: 3 }
    const state = scope.run(() => usePanZoom(target, options))
    expect(isReadonly(state.instance)).toBe(true)
    expect(isReadonly(state.ready)).toBe(true)
    expect(isReadonly(state.transform)).toBe(true)
    expect(isReadonly(state.transformed)).toBe(true)
    expect(Object.isFrozen(state.transform.value)).toBe(true)
    options.maxScale = 5
    state.setTransform({ scale: 4 })
    expect(state.transform.value).toEqual({ ...identity, scale: 3 })
    expect(state.transformed.value).toBe(true)
    expect(Object.isFrozen(state.transform.value)).toBe(true)
    expect(onChange.mock.lastCall[0]).toBe(state.transform.value)
    expect(() => { state.transform.value.scale = 5 }).toThrow()
    state.reset()
    expect(state.transform.value).toEqual(identity)
    expect(onChange).toHaveBeenLastCalledWith(identity)
  })

  it.each([{ x: -1 }, { y: 1 }, { scale: 1.01 }])('uses a tolerance for transform changes %o', transform => {
    const state = scope.run(() => usePanZoom(target))
    state.setTransform({ x: 1e-7, y: -1e-7, scale: 1 + 1e-7 })
    expect(state.transformed.value).toBe(false)
    state.setTransform(transform)
    expect(state.transformed.value).toBe(true)
  })
})
