import { assert, is } from '@kalisio/common-core/predicates'
import { getLogger } from '@kalisio/common-core/runtime'
import { computed, reactive, readonly, toRef } from 'vue'
import { Screen as QScreen, Platform, AppFullscreen } from 'quasar'

const logger = getLogger(['quasar-layout', 'screen'])

// dense reads Screen.lt and wide reads Screen.gt, which do not define the same breakpoints
const DENSE_BREAKPOINTS = ['sm', 'md', 'lg', 'xl']
const WIDE_BREAKPOINTS = ['xs', 'sm', 'md', 'lg']
const DEFAULT_BREAKPOINT = 'sm'

const breakpoints = reactive({
  dense: DEFAULT_BREAKPOINT,
  wide: DEFAULT_BREAKPOINT
})

async function toggleFullscreen () {
  try {
    await AppFullscreen.toggle()
    return true
  } catch (error) {
    logger.warn('Cannot toggle fullscreen mode: {error}', { error })
    return false
  }
}

// Quasar does not lock orientation: use the native Screen Orientation API
async function lockOrientation (orientation) {
  if (typeof window === 'undefined') return false
  if (typeof window.screen.orientation?.lock !== 'function') return false
  try {
    await window.screen.orientation.lock(orientation)
    return true
  } catch (error) {
    logger.warn('Cannot lock orientation to {orientation}: {error}', { orientation, error })
    return false
  }
}

// readonly() unwraps nested refs.
// Import Screen from Quasar directly when its native API is needed.
const screen = readonly({
  dense: computed(() => QScreen.lt[breakpoints.dense]),
  wide: computed(() => QScreen.gt[breakpoints.wide]),
  // Viewport shape, same rule as the CSS orientation media feature
  orientation: computed(() => QScreen.height >= QScreen.width ? 'portrait' : 'landscape'),
  profile: computed(() => Platform.is.mobile ? `mobile-${screen.orientation}` : 'desktop'),
  fullscreen: toRef(AppFullscreen, 'isActive'),
  toggleFullscreen,
  lockOrientation
})

export function setupScreen ({ dense = DEFAULT_BREAKPOINT, wide = DEFAULT_BREAKPOINT } = {}) {
  assert.that(dense, (value) => is.oneOf(value, DENSE_BREAKPOINTS), `dense must be one of: ${DENSE_BREAKPOINTS.join(', ')}`)
  assert.that(wide, (value) => is.oneOf(value, WIDE_BREAKPOINTS), `wide must be one of: ${WIDE_BREAKPOINTS.join(', ')}`)
  breakpoints.dense = dense
  breakpoints.wide = wide
  logger.debug('Screen configured with breakpoints {dense} and {wide}', { dense, wide })
  return screen
}

export function getScreen () {
  return screen
}
