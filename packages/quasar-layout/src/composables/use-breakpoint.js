import { assert } from '@kalisio/common-core/predicates'
import { computed, readonly, ref, toValue, watch } from 'vue'

const defaultSizes = { xs: 0, sm: 320, md: 480, lg: 768, xl: 1024 }
const names = Object.keys(defaultSizes)

export function useBreakpoint (element, options = {}) {
  const sizes = { ...defaultSizes, ...options.sizes }
  assert.that(sizes.xs, value => value === 0, 'The xs breakpoint must start at zero')
  names.slice(1).forEach((name, index) => {
    assert.that(sizes[name], value => Number.isFinite(value) && value > sizes[names[index]],
      `The ${name} breakpoint must be greater than ${names[index]}`)
  })

  const width = ref(0)
  const height = ref(0)
  const name = computed(() => names.findLast(name => width.value >= sizes[name]))
  const flags = Object.fromEntries(names.map(key => [key, computed(() => name.value === key)]))
  const lt = Object.fromEntries(names.slice(1).map(key => [key, computed(() => width.value < sizes[key])]))
  const gt = Object.fromEntries(names.slice(0, -1).map((key, index) => [
    key, computed(() => width.value >= sizes[names[index + 1]])
  ]))

  watch(() => toValue(element), (target, previous, onCleanup) => {
    width.value = 0
    height.value = 0
    if (!target || typeof globalThis.ResizeObserver === 'undefined') return

    let active = true
    const observer = new globalThis.ResizeObserver(([entry]) => {
      if (!active) return
      width.value = entry.contentRect.width
      height.value = entry.contentRect.height
    })
    observer.observe(target)
    onCleanup(() => {
      active = false
      observer.disconnect()
    })
  }, { immediate: true, flush: 'post' })

  return readonly({ width, height, name, ...flags, lt, gt })
}
