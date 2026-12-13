import { isReadonly, nextTick } from 'vue'

const logger = vi.hoisted(() => ({ debug: vi.fn(), warn: vi.fn() }))

vi.mock('@kalisio/common-core/runtime', () => ({
  getLogger: () => logger
}))

vi.mock('quasar', async () => {
  const { reactive } = await import('vue')
  return {
    Platform: { is: { desktop: true } },
    Screen: reactive({}),
    AppFullscreen: reactive({ isActive: false, toggle: vi.fn() })
  }
})

function resetQuasar () {
  Object.assign(quasar.Screen, {
    width: 1024,
    height: 768,
    lt: { sm: false, md: false, lg: true, xl: true },
    gt: { xs: true, sm: true, md: false, lg: false }
  })
  quasar.AppFullscreen.isActive = false
  quasar.AppFullscreen.toggle.mockReset()
}

let quasar, setupScreen, getScreen, screen

beforeEach(async () => {
  vi.clearAllMocks()
  vi.resetModules()
  quasar = await import('quasar')
  resetQuasar()
  const runtime = await import('../../src/runtime/index.js')
  setupScreen = runtime.setupScreen
  getScreen = runtime.getScreen
  screen = getScreen()
})

describe('Screen', () => {
  it('is read-only', () => {
    expect(isReadonly(screen)).toBe(true)
  })
  it('does not expose the Quasar screen', () => {
    expect(screen.quasar).toBeUndefined()
  })

  describe('profile', () => {
    it('keeps desktop on a narrow portrait viewport regardless of density', () => {
      Object.assign(quasar.Screen, { width: 400, height: 700 })
      quasar.Screen.lt.sm = true
      expect(screen.dense).toBe(true)
      expect(screen.profile).toBe('desktop')
    })
    it('tracks mobile orientation independently of the dense breakpoint', () => {
      quasar.Platform.is = { mobile: true }
      expect(screen.dense).toBe(false)
      expect(screen.profile).toBe('mobile-landscape')
      setupScreen({ dense: 'lg' })
      expect(screen.dense).toBe(true)
      expect(screen.profile).toBe('mobile-landscape')
      Object.assign(quasar.Screen, { width: 768, height: 1024 })
      expect(screen.profile).toBe('mobile-portrait')
    })
  })

  describe('setupScreen and getScreen', () => {
    it('returns the same instance', () => {
      expect(getScreen()).toBe(screen)
      expect(getScreen()).toBe(getScreen())
    })
    it('returns the configured instance', () => {
      expect(setupScreen({ dense: 'lg', wide: 'xs' })).toBe(screen)
    })
    it('preserves the instance across successive setups', () => {
      setupScreen({ dense: 'lg', wide: 'xs' })
      setupScreen({ dense: 'md', wide: 'lg' })
      expect(getScreen()).toBe(screen)
      expect(screen.dense).toBe(false)
      expect(screen.wide).toBe(false)
    })
  })

  describe('breakpoints', () => {
    it('uses sm by default without setup', () => {
      expect(screen.dense).toBe(false)
      expect(screen.wide).toBe(true)
      quasar.Screen.lt.sm = true
      quasar.Screen.gt.sm = false
      expect(screen.dense).toBe(true)
      expect(screen.wide).toBe(false)
    })
    it('follows the configured breakpoints', () => {
      setupScreen({ dense: 'lg', wide: 'xs' })
      expect(screen.dense).toBe(true)
      expect(screen.wide).toBe(true)
      expect(logger.debug).toHaveBeenCalledOnce()
    })
    it('reacts to changes in the configured breakpoints', () => {
      setupScreen({ dense: 'lg', wide: 'xs' })
      quasar.Screen.lt.lg = false
      quasar.Screen.gt.xs = false
      expect(screen.dense).toBe(false)
      expect(screen.wide).toBe(false)
    })
    it('resets an omitted breakpoint to its default', () => {
      setupScreen({ dense: 'lg', wide: 'xs' })
      setupScreen({ dense: 'lg' })
      quasar.Screen.gt.xs = false
      expect(screen.dense).toBe(true)
      expect(screen.wide).toBe(true)
    })
    it('resets both breakpoints when no options are given', () => {
      setupScreen({ dense: 'lg', wide: 'lg' })
      expect(screen.dense).toBe(true)
      expect(screen.wide).toBe(false)
      setupScreen()
      expect(screen.dense).toBe(false)
      expect(screen.wide).toBe(true)
    })
    it.each([
      [{ dense: 'xs' }, /dense/],
      [{ dense: 'huge' }, /dense/],
      [{ wide: 'xl' }, /wide/]
    ])('throws on invalid breakpoints %j', (options, error) => {
      expect(() => setupScreen(options)).toThrow(error)
    })
    it('preserves the configuration when setup fails', () => {
      setupScreen({ dense: 'lg', wide: 'lg' })
      expect(() => setupScreen({ dense: 'sm', wide: 'xl' })).toThrow(/wide/)
      expect(screen.dense).toBe(true)
      expect(screen.wide).toBe(false)
    })
  })

  describe('orientation', () => {
    it.each([
      [1024, 768, 'landscape'],
      [768, 1024, 'portrait'],
      [800, 800, 'portrait']
    ])('is computed from a %ix%i viewport as %s', (width, height, orientation) => {
      Object.assign(quasar.Screen, { width, height })
      expect(screen.orientation).toBe(orientation)
    })
    it('reacts to viewport changes', () => {
      expect(screen.orientation).toBe('landscape')
      Object.assign(quasar.Screen, { width: 768, height: 1024 })
      expect(screen.orientation).toBe('portrait')
    })
  })

  describe('fullscreen', () => {
    it('follows the Quasar fullscreen state', async () => {
      expect(screen.fullscreen).toBe(false)
      quasar.AppFullscreen.isActive = true
      await nextTick()
      expect(screen.fullscreen).toBe(true)
    })
    it('resolves true when toggled', async () => {
      quasar.AppFullscreen.toggle.mockResolvedValue()
      expect(await screen.toggleFullscreen()).toBe(true)
      expect(quasar.AppFullscreen.toggle).toHaveBeenCalledOnce()
    })
    it('resolves false and warns when it cannot be toggled', async () => {
      quasar.AppFullscreen.toggle.mockRejectedValue(new Error('denied'))
      expect(await screen.toggleFullscreen()).toBe(false)
      expect(logger.warn).toHaveBeenCalledOnce()
    })
  })

  describe('lockOrientation', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
      delete window.screen.orientation
    })

    function mockOrientation (orientation) {
      Object.defineProperty(window.screen, 'orientation', {
        value: orientation,
        configurable: true
      })
    }

    it('resolves false without warning when window is missing', async () => {
      vi.stubGlobal('window', undefined)
      expect(await screen.lockOrientation('portrait')).toBe(false)
      expect(logger.warn).not.toHaveBeenCalled()
    })
    it('resolves false without warning when the API is missing', async () => {
      mockOrientation(undefined)
      expect(await screen.lockOrientation('portrait')).toBe(false)
      expect(logger.warn).not.toHaveBeenCalled()
    })
    it('resolves false without warning when lock is missing', async () => {
      mockOrientation({})
      expect(await screen.lockOrientation('portrait')).toBe(false)
      expect(logger.warn).not.toHaveBeenCalled()
    })
    it('resolves true when the orientation is locked', async () => {
      const lock = vi.fn().mockResolvedValue()
      mockOrientation({ lock })
      expect(await screen.lockOrientation('portrait')).toBe(true)
      expect(lock).toHaveBeenCalledWith('portrait')
    })
    it('resolves false and warns when the browser refuses to lock', async () => {
      mockOrientation({ lock: vi.fn().mockRejectedValue(new DOMException('Not supported', 'NotSupportedError')) })
      expect(await screen.lockOrientation('portrait')).toBe(false)
      expect(logger.warn).toHaveBeenCalledOnce()
    })
  })
})
