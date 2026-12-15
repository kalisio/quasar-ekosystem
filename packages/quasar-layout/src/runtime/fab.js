import { inject, provide } from 'vue'

// Internal: lets components hosted by a QeFab position their popups against its frame.
const fabKey = Symbol('fab')

export function provideFab (fab) {
  provide(fabKey, fab)
}

export function getFab () {
  return inject(fabKey, undefined)
}
