import { computed, shallowReadonly, shallowRef, toValue, watch } from 'vue'
import { PanZoom } from '../models/pan-zoom.js'

const IDENTITY = Object.freeze({ x: 0, y: 0, scale: 1 })
const TOLERANCE = 1e-6

function resolveElement (source) {
  const value = toValue(source)
  const element = value?.$el ?? value
  return element?.nodeType === 1 ? element : undefined
}

export function usePanZoom (target, options = {}) {
  const { viewport, enabled = true, onChange, ...modelOptions } = options
  const hasViewport = Object.hasOwn(options, 'viewport')
  const instance = shallowRef()
  const transform = shallowRef(IDENTITY)
  const ready = computed(() => instance.value !== undefined)
  const transformed = computed(() => {
    const { x, y, scale } = transform.value
    return Math.abs(x) > TOLERANCE || Math.abs(y) > TOLERANCE || Math.abs(scale - 1) > TOLERANCE
  })

  watch([
    () => resolveElement(target),
    () => resolveElement(viewport),
    () => toValue(enabled)
  ], ([element, resolvedViewport, isEnabled], _, onCleanup) => {
    if (!isEnabled || !element || (hasViewport && !resolvedViewport)) return

    const model = new PanZoom(element, {
      ...modelOptions,
      viewport: resolvedViewport,
      onChange (snapshot) {
        transform.value = Object.freeze(snapshot)
        onChange?.(snapshot)
      }
    })
    onCleanup(() => {
      model.destroy()
      instance.value = undefined
      transform.value = IDENTITY
    })
    instance.value = model
  }, { immediate: true, flush: 'post' })

  function setTransform (value) {
    instance.value?.setTransform(value)
  }

  function reset () {
    instance.value?.reset()
  }

  return {
    instance: shallowReadonly(instance),
    ready,
    transform: shallowReadonly(transform),
    transformed,
    setTransform,
    reset
  }
}
