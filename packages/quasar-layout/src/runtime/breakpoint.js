import { inject, provide } from 'vue'

const breakpointKey = Symbol('breakpoint')

export function provideBreakpoint (breakpoint) {
  provide(breakpointKey, breakpoint)
}

export function getBreakpoint () {
  return inject(breakpointKey, undefined)
}
