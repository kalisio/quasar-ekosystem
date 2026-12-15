vi.mock('../../src/runtime/screen.js', async () => {
  const { reactive } = await import('vue')
  const screen = reactive({
    profile: 'desktop'
  })
  return {
    getScreen: () => screen
  }
})

describe('Layout', () => {
  let setupLayout, getLayout, screen

  beforeEach(async () => {
    vi.resetModules()
    const runtime = await import('../../src/runtime/layout.js')
    const screenRuntime = await import('../../src/runtime/screen.js')
    setupLayout = runtime.setupLayout
    getLayout = runtime.getLayout
    screen = screenRuntime.getScreen()
    screen.profile = 'desktop'
  })

  describe('lifecycle', () => {
    it('rejects access before initialization', () => {
      expect(() => getLayout()).toThrow()
    })
    it('initializes the layout', () => {
      const layout = setupLayout()
      expect(layout).toBeDefined()
      expect(layout.state).toBeDefined()
    })
    it('returns the same layout instance', () => {
      const layout = setupLayout()
      expect(getLayout()).toBe(layout)
      expect(getLayout()).toBe(getLayout())
    })
    it('rejects multiple initializations', () => {
      setupLayout()
      expect(() => setupLayout()).toThrow()
    })
    it('initializes with a configuration', () => {
      const layout = setupLayout({
        view: 'hHh Lpr fFf'
      })
      expect(layout.state.view).toBe('hHh Lpr fFf')
    })
    it('exposes a readonly layout and state', async () => {
      const { isReadonly } = await import('vue')
      const layout = setupLayout()
      expect(isReadonly(layout)).toBe(true)
      expect(isReadonly(layout.state)).toBe(true)
      expect(isReadonly(layout.state.page)).toBe(true)
    })
  })

  it.each([
    { class: { invalid: () => true } },
    { class: new Set(['invalid']) },
    { style: { color: () => 'red' } },
    { desktop: {}, 'mobile-portrait': { style: { opacity: Infinity } } }
  ])('rejects invalid presentation bindings %# without replacing state', presentation => {
    const layout = setupLayout()
    const previous = layout.state
    expect(() => layout.configure({ page: { presentation } })).toThrow(/presentation (class|style)/)
    expect(layout.state).toBe(previous)
  })

  it.each(['class', 'style'])('rejects a cyclic %s binding before cloning it', key => {
    const layout = setupLayout()
    const previous = layout.state
    const binding = []
    binding.push(binding)
    expect(() => layout.configure({ page: { presentation: { [key]: binding } } }))
      .toThrow(`Invalid presentation ${key}`)
    expect(layout.state).toBe(previous)
  })

  it('rejects cycles and non-serializable values inside class conditions', () => {
    const layout = setupLayout()
    const condition = {}
    condition.self = condition
    for (const invalid of [condition, [Symbol('invalid')]]) {
      expect(() => layout.configure({ page: { presentation: { class: { invalid } } } }))
        .toThrow('Invalid presentation class')
    }
  })

  it('persists nested class conditions and CSS fallback values', async () => {
    let saved
    const layout = setupLayout({
      persistence: {
        save: configuration => { saved = configuration },
        load: () => saved
      }
    })
    const condition = { values: [true, null, 2, 'active'] }
    const presentation = {
      class: ['card', false, null, [{ first: condition, second: condition }]],
      style: [null, false, { color: ['red', 'oklch(50% 0.1 30)'], opacity: [0.5, 1], borderColor: null }]
    }
    layout.configure({ page: { presentation } })
    await layout.save()
    layout.configure()
    expect(await layout.load()).toBe(true)
    expect(layout.state.page.presentation).toEqual(presentation)
    expect(() => layout.configure({ page: { presentation: { style: { color: ['red', true] } } } }))
      .toThrow('Invalid presentation style')
  })

  describe('persistence', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it.each([
      [{}, 'qe-layout'],
      [{ persistence: 'test-layout' }, 'test-layout']
    ])('uses the configured localStorage key %j', async (options, key) => {
      const data = new Map()
      const storage = {
        getItem: vi.fn(key => data.get(key) ?? null),
        setItem: vi.fn((key, value) => data.set(key, value))
      }
      vi.stubGlobal('localStorage', storage)
      const layout = setupLayout({ ...options, header: { component: 'Header' } })
      expect(storage.getItem).not.toHaveBeenCalled()
      expect(storage.setItem).not.toHaveBeenCalled()
      expect(layout.state).not.toHaveProperty('persistence')
      await layout.save()
      expect(JSON.parse(data.get(key)).header.component).toBe('Header')
      layout.configure({})
      expect(await layout.load()).toBe(true)
      expect(storage.getItem).toHaveBeenCalledExactlyOnceWith(key)
      expect(storage.setItem).toHaveBeenCalledTimes(1)
      expect(layout.state.header.component).toBe('Header')
    })

    it.each([false, true])('round trips state with a custom implementation (async: %s)', async asynchronous => {
      let saved
      const persistence = {
        load: vi.fn(() => asynchronous ? Promise.resolve(saved) : saved),
        save: vi.fn(configuration => {
          saved = configuration
          if (asynchronous) return Promise.resolve()
        })
      }
      const presentation = {
        desktop: { minimizable: true, alwaysOnTop: true },
        'mobile-portrait': { type: 'bottom-sheet' }
      }
      const layout = setupLayout({ persistence })
      layout.configure({
        header: { component: 'Header', visible: false },
        page: {
          windows: [{
            id: 'window',
            widgets: [{ id: 'one' }, { id: 'two' }],
            presentation,
            requestedGeometry: { x: 120, y: 80, width: 250, profile: 'desktop' }
          }],
          stickies: [{ id: 'dock', component: 'QeWindowDock', presentation: { alwaysOnTop: true } }],
          fabs: [{ id: 'actions', component: 'Actions', requestedGeometry: { x: 10, y: 20, profile: 'desktop' } }]
        }
      })
      const path = 'page.windows.window'
      layout.setCurrent('window', 'two')
      layout.maximize(path)
      layout.minimize(path)
      layout.hide('page.stickies.dock')
      screen.profile = 'mobile-portrait'
      expect(layout.getPresentation(layout.state.page.windows[0]).type).toBe('bottom-sheet')
      expect(persistence.load).not.toHaveBeenCalled()
      expect(persistence.save).not.toHaveBeenCalled()
      await layout.save()
      expect(saved).toEqual(JSON.parse(JSON.stringify(saved)))
      expect(saved.page.windows[0]).toMatchObject({
        current: 'two',
        visible: true,
        minimized: true,
        maximized: true,
        zIndex: 3,
        presentation,
        requestedGeometry: { x: 120, y: 80, width: 250, profile: 'desktop' }
      })
      expect(saved.page.stickies[0]).toMatchObject({ visible: false, zIndex: 1 })
      expect(saved.page.fabs[0]).toMatchObject({ visible: true, zIndex: 2, requestedGeometry: { x: 10, y: 20, profile: 'desktop' } })
      layout.configure({ page: {} })
      expect(await layout.load()).toBe(true)
      expect(layout.state).toEqual(saved)
      saved.page.windows[0].visible = false
      expect(layout.state.page.windows[0].visible).toBe(true)
    })

    it('does nothing when disabled', async () => {
      const storage = { getItem: vi.fn(), setItem: vi.fn() }
      vi.stubGlobal('localStorage', storage)
      const layout = setupLayout({ persistence: false })
      const previous = layout.state
      await layout.save()
      expect(await layout.load()).toBe(false)
      expect(layout.state).toBe(previous)
      expect(storage.getItem).not.toHaveBeenCalled()
      expect(storage.setItem).not.toHaveBeenCalled()
    })

    it('leaves the live layout intact when nothing is stored', async () => {
      const layout = setupLayout({ persistence: { load: () => undefined, save: () => {} } })
      const previous = layout.state
      expect(await layout.load()).toBe(false)
      expect(layout.state).toBe(previous)
    })

    it('loads snapshots saved without fabs', async () => {
      const snapshot = { page: { windows: [{ id: 'window', zIndex: 2 }], stickies: [{ id: 'sticky', zIndex: 1 }] } }
      const layout = setupLayout({ persistence: { load: () => snapshot, save: () => {} } })
      expect(await layout.load()).toBe(true)
      expect(layout.state.page.fabs).toEqual([])
      expect(layout.state.page.windows[0].zIndex).toBe(2)
    })

    it.each([
      [],
      { page: { windows: [{ id: 'window' }, { id: 'window' }] } },
      { page: { windows: [{ id: 'window', zIndex: 2 }] } },
      { page: { stickies: [{ id: 'sticky', requestedGeometry: { x: 1, y: 'bad' } }] } },
      { page: { windows: [{ id: 'window', widgets: [{ id: 'one' }], current: 'missing' }] } },
      { header: { presentation: { style: { color: {} } } } }
    ].map(data => [data]))('rejects invalid snapshots atomically with production checks (%j)', async data => {
      const layout = setupLayout({ persistence: { load: () => data, save: () => {} } })
      const previous = layout.state
      // ensure throws a TypeError where a development assertion would throw an AssertionError.
      await expect(layout.load()).rejects.toBeInstanceOf(TypeError)
      expect(layout.state).toBe(previous)
    })

    it('rejects malformed JSON and propagates storage failures', async () => {
      const error = new Error('Storage write failed')
      vi.stubGlobal('localStorage', {
        getItem: () => '{',
        setItem: () => { throw error }
      })
      const layout = setupLayout()
      const previous = layout.state
      await expect(layout.save()).rejects.toBe(error)
      await expect(layout.load()).rejects.toBeInstanceOf(SyntaxError)
      expect(layout.state).toBe(previous)
    })

    it('initializes without localStorage and rejects explicit storage operations', async () => {
      vi.stubGlobal('localStorage', undefined)
      const layout = setupLayout()
      await expect(layout.save()).rejects.toThrow('localStorage is unavailable')
      await expect(layout.load()).rejects.toThrow('localStorage is unavailable')
    })

    it('propagates a custom load rejection', async () => {
      const error = new Error('Load failed')
      const layout = setupLayout({ persistence: { load: () => Promise.reject(error), save: () => {} } })
      await expect(layout.load()).rejects.toBe(error)
    })

    it('rejects configurations containing inline components when saving', async () => {
      const save = vi.fn()
      const layout = setupLayout({ header: { component: () => {} }, persistence: { load: () => null, save } })
      await expect(layout.save()).rejects.toThrow('cannot be serialized')
      expect(save).not.toHaveBeenCalled()
    })

    it.each([true, null, '', {}, { load: () => null }])('rejects invalid persistence options (%j)', persistence => {
      expect(() => setupLayout({ persistence })).toThrow()
      expect(() => setupLayout()).not.toThrow()
    })
  })

  describe('configuration', () => {
    it('creates an empty layout by default', () => {
      const layout = setupLayout()
      expect(layout.state).toEqual({
        header: null,
        footer: null,
        drawers: {
          left: null,
          right: null
        },
        page: {
          visible: true,
          props: {},
          presentation: {},
          windows: [],
          stickies: [],
          fabs: []
        }
      })
    })
    it('preserves configured layout properties', () => {
      const layout = setupLayout({
        view: 'hHh Lpr fFf'
      })
      expect(layout.state.view).toBe('hHh Lpr fFf')
    })
    it('replaces the entire configuration', () => {
      const layout = setupLayout({
        header: { component: 'Header' },
        page: { component: 'Page' }
      })
      layout.configure({
        footer: { component: 'Footer' }
      })
      expect(layout.state.header).toBeNull()
      expect(layout.state.footer.component).toBe('Footer')
      expect(layout.state.page.component).toBeUndefined()
    })
    it('clears the configuration', () => {
      const layout = setupLayout({
        header: { component: 'Header' },
        footer: { component: 'Footer' },
        drawers: {
          left: { component: 'Left' },
          right: { component: 'Right' }
        },
        page: {
          component: 'Page',
          windows: [{ id: 'window' }],
          stickies: [{ id: 'sticky' }],
          fabs: [{ id: 'fab' }]
        }
      })
      layout.configure()
      expect(layout.state.header).toBeNull()
      expect(layout.state.footer).toBeNull()
      expect(layout.state.drawers).toEqual({
        left: null,
        right: null
      })
      expect(layout.state.page.component).toBeUndefined()
      expect(layout.state.page.windows).toEqual([])
      expect(layout.state.page.stickies).toEqual([])
      expect(layout.state.page.fabs).toEqual([])
    })
    it('does not mutate the source configuration', () => {
      const configuration = {
        header: {
          component: 'Header'
        },
        page: {
          windows: [{ id: 'window' }]
        }
      }
      const layout = setupLayout(configuration)
      layout.hide('header')
      expect(configuration.header).toEqual({
        component: 'Header'
      })
      expect(configuration.page.windows).toEqual([
        { id: 'window' }
      ])
    })
    it('clones nested configuration properties', () => {
      const configuration = {
        page: {
          component: 'Page',
          props: {
            options: {
              enabled: true
            }
          }
        }
      }
      const layout = setupLayout(configuration)
      configuration.page.props.options.enabled = false
      expect(layout.state.page.props.options.enabled).toBe(true)
    })
    it('preserves the layout instance when reconfigured', () => {
      const layout = setupLayout()
      const previousState = layout.state
      layout.configure({
        page: { component: 'Page' }
      })
      expect(getLayout()).toBe(layout)
      expect(layout.state).not.toBe(previousState)
    })
    it.each([
      null,
      [],
      'invalid',
      42
    ])('rejects an invalid configuration (%s)', configuration => {
      expect(() => setupLayout(configuration)).toThrow()
    })
    it('preserves the previous state when configuration fails', () => {
      const layout = setupLayout({
        page: { component: 'Page' }
      })
      const previousState = layout.state
      expect(() => layout.configure({
        page: {
          windows: [{ id: 'duplicate' }, { id: 'duplicate' }]
        }
      })).toThrow()
      expect(layout.state).toBe(previousState)
    })
  })

  describe('elements', () => {
    it('normalizes the header', () => {
      const layout = setupLayout({
        header: { component: 'Header' }
      })
      expect(layout.state.header).toEqual({
        component: 'Header',
        visible: true,
        props: {},
        presentation: {}
      })
    })
    it('normalizes the footer', () => {
      const layout = setupLayout({
        footer: { component: 'Footer' }
      })
      expect(layout.state.footer).toEqual({
        component: 'Footer',
        visible: true,
        props: {},
        presentation: {}
      })
    })
    it('normalizes the left drawer', () => {
      const layout = setupLayout({
        drawers: {
          left: { component: 'Left' }
        }
      })
      expect(layout.state.drawers.left).toEqual({
        component: 'Left',
        visible: true,
        props: {},
        presentation: {}
      })
      expect(layout.state.drawers.right).toBeNull()
    })
    it('normalizes the right drawer', () => {
      const layout = setupLayout({
        drawers: {
          right: { component: 'Right' }
        }
      })
      expect(layout.state.drawers.right).toEqual({
        component: 'Right',
        visible: true,
        props: {},
        presentation: {}
      })
      expect(layout.state.drawers.left).toBeNull()
    })
    it('normalizes both drawers', () => {
      const layout = setupLayout({
        drawers: {
          left: { component: 'Left' },
          right: { component: 'Right' }
        }
      })
      expect(layout.state.drawers.left.component).toBe('Left')
      expect(layout.state.drawers.right.component).toBe('Right')
    })
    it('normalizes page content', () => {
      const layout = setupLayout({
        page: {
          component: 'Page',
          props: { label: 'Content' }
        }
      })
      expect(layout.state.page).toEqual({
        component: 'Page',
        visible: true,
        props: { label: 'Content' },
        presentation: {},
        windows: [],
        stickies: [],
        fabs: []
      })
    })
    it('preserves explicitly configured element properties', () => {
      const header = {
        component: 'Header',
        visible: false,
        props: { title: 'Title' },
        presentation: { bordered: true }
      }
      const layout = setupLayout({ header })
      expect(layout.state.header).toEqual(header)
    })
    it('rejects invalid elements', () => {
      expect(() => setupLayout({
        header: 'Header'
      })).toThrow()
    })
  })

  describe('windows', () => {
    it('normalizes an empty window', () => {
      const layout = setupLayout({
        page: {
          windows: [{ id: 'window' }]
        }
      })
      expect(layout.state.page.windows[0]).toEqual({
        id: 'window',
        visible: true,
        minimized: false,
        maximized: false,
        props: {},
        presentation: {},
        widgets: [],
        current: null,
        zIndex: 1
      })
    })
    it('normalizes window widgets', () => {
      const layout = setupLayout({
        page: {
          windows: [{
            id: 'window',
            widgets: [{
              id: 'widget',
              component: 'Widget'
            }]
          }]
        }
      })
      expect(layout.state.page.windows[0].widgets).toEqual([{
        id: 'widget',
        component: 'Widget',
        props: {}
      }])
    })
    it('preserves widget properties', () => {
      const widget = {
        id: 'widget',
        component: 'Widget',
        label: 'Widget label',
        icon: 'settings',
        props: { title: 'Title' }
      }
      const layout = setupLayout({
        page: {
          windows: [{
            id: 'window',
            widgets: [widget]
          }]
        }
      })
      expect(layout.state.page.windows[0].widgets[0]).toEqual(widget)
    })
    it('selects the first widget by default', () => {
      const layout = setupLayout({
        page: {
          windows: [{
            id: 'window',
            widgets: [
              { id: 'first' },
              { id: 'second' }
            ]
          }]
        }
      })
      expect(layout.state.page.windows[0].current).toBe('first')
    })
    it('preserves the configured current widget', () => {
      const layout = setupLayout({
        page: {
          windows: [{
            id: 'window',
            current: 'second',
            widgets: [
              { id: 'first' },
              { id: 'second' }
            ]
          }]
        }
      })
      expect(layout.state.page.windows[0].current).toBe('second')
    })
    it('rejects an unknown current widget', () => {
      expect(() => setupLayout({
        page: {
          windows: [{
            id: 'window',
            current: 'unknown',
            widgets: [{ id: 'widget' }]
          }]
        }
      })).toThrow()
    })
    it('rejects a current widget in an empty window', () => {
      expect(() => setupLayout({
        page: {
          windows: [{
            id: 'window',
            current: 'widget'
          }]
        }
      })).toThrow()
    })
    it('rejects invalid window collections', () => {
      expect(() => setupLayout({
        page: { windows: {} }
      })).toThrow()
    })
    it('rejects invalid widget collections', () => {
      expect(() => setupLayout({
        page: {
          windows: [{
            id: 'window',
            widgets: {}
          }]
        }
      })).toThrow()
    })
    it('rejects invalid window elements', () => {
      expect(() => setupLayout({
        page: { windows: [null] }
      })).toThrow()
    })
    it.each([
      undefined,
      '',
      ' ',
      42
    ])('rejects invalid window ids (%s)', id => {
      expect(() => setupLayout({
        page: {
          windows: [{ id }]
        }
      })).toThrow()
    })
    it('rejects duplicate window ids with a development assertion', () => {
      expect(() => setupLayout({
        page: {
          windows: [
            { id: 'window' },
            { id: 'window' }
          ]
        }
      })).toThrow(expect.objectContaining({ name: 'AssertionError' }))
    })
    it('rejects duplicate widget ids within a window', () => {
      expect(() => setupLayout({
        page: {
          windows: [{
            id: 'window',
            widgets: [
              { id: 'widget' },
              { id: 'widget' }
            ]
          }]
        }
      })).toThrow()
    })
    it('allows identical widget ids in different windows', () => {
      const layout = setupLayout({
        page: {
          windows: [
            {
              id: 'first',
              widgets: [{ id: 'widget' }]
            },
            {
              id: 'second',
              widgets: [{ id: 'widget' }]
            }
          ]
        }
      })
      expect(layout.state.page.windows).toHaveLength(2)
    })
  })

  describe('stickies', () => {
    it('normalizes a sticky', () => {
      const layout = setupLayout({
        page: {
          stickies: [{
            id: 'sticky',
            component: 'Sticky'
          }]
        }
      })
      expect(layout.state.page.stickies[0]).toEqual({
        id: 'sticky',
        component: 'Sticky',
        visible: true,
        props: {},
        presentation: {},
        zIndex: 1
      })
    })
    it('preserves sticky properties', () => {
      const layout = setupLayout({
        page: {
          stickies: [{
            id: 'sticky',
            component: 'Sticky',
            visible: false,
            props: { label: 'Sticky' },
            presentation: {
              position: 'bottom-right',
              offset: [10, 20],
              draggable: true
            }
          }]
        }
      })
      const sticky = layout.state.page.stickies[0]
      expect(sticky.visible).toBe(false)
      expect(sticky.props).toEqual({ label: 'Sticky' })
      expect(sticky.presentation).toEqual({
        position: 'bottom-right',
        offset: [10, 20],
        draggable: true
      })
    })
    it('rejects invalid sticky collections', () => {
      expect(() => setupLayout({
        page: { stickies: {} }
      })).toThrow()
    })
    it('rejects duplicate sticky ids', () => {
      expect(() => setupLayout({
        page: {
          stickies: [
            { id: 'sticky' },
            { id: 'sticky' }
          ]
        }
      })).toThrow()
    })
    it('allows identical ids for windows and stickies', () => {
      const layout = setupLayout({
        page: {
          windows: [{ id: 'element' }],
          stickies: [{ id: 'element' }]
        }
      })
      expect(layout.state.page.windows).toHaveLength(1)
      expect(layout.state.page.stickies).toHaveLength(1)
    })
  })

  describe('fabs', () => {
    it('normalizes a fab after windows and stickies', () => {
      const layout = setupLayout({
        page: {
          windows: [{ id: 'window' }],
          stickies: [{ id: 'sticky' }],
          fabs: [{ id: 'fab', component: 'Actions' }]
        }
      })
      expect(layout.state.page.fabs[0]).toEqual({
        id: 'fab',
        component: 'Actions',
        visible: true,
        props: {},
        presentation: {},
        zIndex: 3
      })
    })
    it('rejects invalid fab collections', () => {
      expect(() => setupLayout({
        page: { fabs: {} }
      })).toThrow()
    })
    it('rejects duplicate fab ids', () => {
      expect(() => setupLayout({
        page: {
          fabs: [
            { id: 'fab' },
            { id: 'fab' }
          ]
        }
      })).toThrow()
    })
    it('rejects invalid requested geometry', () => {
      expect(() => setupLayout({
        page: {
          fabs: [{ id: 'fab', requestedGeometry: { x: 1, y: 'bad' } }]
        }
      })).toThrow()
    })
    it('allows identical ids across windows, stickies and fabs', () => {
      const layout = setupLayout({
        page: {
          windows: [{ id: 'element' }],
          stickies: [{ id: 'element' }],
          fabs: [{ id: 'element' }]
        }
      })
      expect(layout.state.page.fabs).toHaveLength(1)
    })
    it('shows, hides, toggles and focuses a fab', () => {
      const layout = setupLayout({
        page: {
          stickies: [{ id: 'sticky' }],
          fabs: [{ id: 'fab' }]
        }
      })
      const fab = () => layout.state.page.fabs[0]
      layout.hide('page.fabs.fab')
      expect(fab().visible).toBe(false)
      layout.toggle('page.fabs.fab')
      expect(fab().visible).toBe(true)
      layout.focus('page.stickies.sticky')
      expect(fab().zIndex).toBe(1)
      layout.focus('page.fabs.fab')
      expect(fab().zIndex).toBe(2)
      expect(layout.state.page.stickies[0].zIndex).toBe(1)
    })
    it('rejects window operations', () => {
      const layout = setupLayout({
        page: { fabs: [{ id: 'fab' }] }
      })
      for (const operation of ['minimize', 'maximize', 'restore']) {
        expect(() => layout[operation]('page.fabs.fab')).toThrow()
      }
    })
  })

  describe('presentation', () => {
    it('returns an empty presentation by default', () => {
      const layout = setupLayout({
        header: { component: 'Header' }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({})
    })
    it('returns an unprofiled presentation', () => {
      const layout = setupLayout({
        header: {
          presentation: { bordered: true }
        }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({
        bordered: true
      })
    })
    it('returns an unprofiled presentation on mobile', () => {
      screen.profile = 'mobile-portrait'
      const layout = setupLayout({
        header: {
          presentation: { bordered: true }
        }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({
        bordered: true
      })
    })
    it('returns the desktop presentation', () => {
      const layout = setupLayout({
        header: {
          presentation: {
            desktop: { elevated: true },
            'mobile-portrait': { bordered: true },
            'mobile-landscape': { reveal: true }
          }
        }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({
        elevated: true
      })
    })
    it('returns the mobile portrait presentation', () => {
      screen.profile = 'mobile-portrait'
      const layout = setupLayout({
        header: {
          presentation: {
            desktop: { elevated: true },
            'mobile-portrait': { bordered: true }
          }
        }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({
        bordered: true
      })
    })
    it('returns the mobile landscape presentation', () => {
      screen.profile = 'mobile-landscape'
      const layout = setupLayout({
        header: {
          presentation: {
            desktop: { elevated: true },
            'mobile-landscape': { reveal: true }
          }
        }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({
        reveal: true
      })
    })
    it('falls back to desktop when a mobile profile is missing', () => {
      screen.profile = 'mobile-landscape'
      const layout = setupLayout({
        header: {
          presentation: {
            desktop: { elevated: true },
            'mobile-portrait': { bordered: true }
          }
        }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({
        elevated: true
      })
    })
    it('does not merge presentations', () => {
      screen.profile = 'mobile-portrait'
      const layout = setupLayout({
        header: {
          presentation: {
            desktop: {
              elevated: true,
              bordered: true
            },
            'mobile-portrait': {
              reveal: true
            }
          }
        }
      })
      expect(layout.getPresentation(layout.state.header)).toEqual({
        reveal: true
      })
    })
    it('reacts to screen changes', async () => {
      const { computed } = await import('vue')
      const layout = setupLayout({
        header: {
          presentation: {
            desktop: { elevated: true },
            'mobile-portrait': { bordered: true },
            'mobile-landscape': { reveal: true }
          }
        }
      })
      const presentation = computed(() => {
        return layout.getPresentation(layout.state.header)
      })
      expect(presentation.value).toEqual({ elevated: true })
      screen.profile = 'mobile-portrait'
      expect(presentation.value).toEqual({ bordered: true })
      screen.profile = 'mobile-landscape'
      expect(presentation.value).toEqual({ reveal: true })
      screen.profile = 'desktop'
      expect(presentation.value).toEqual({ elevated: true })
    })
    it('rejects profiled presentations without a desktop profile', () => {
      expect(() => setupLayout({
        header: {
          presentation: {
            'mobile-portrait': {}
          }
        }
      })).toThrow()
    })
    it.each([
      null,
      [],
      'invalid'
    ])('rejects invalid presentations (%s)', presentation => {
      expect(() => setupLayout({
        header: { presentation }
      })).toThrow()
    })
    it('rejects an invalid desktop profile', () => {
      expect(() => setupLayout({
        header: {
          presentation: { desktop: false }
        }
      })).toThrow()
    })
    it('rejects an invalid mobile profile', () => {
      expect(() => setupLayout({
        header: {
          presentation: {
            desktop: {},
            'mobile-portrait': false
          }
        }
      })).toThrow()
    })
  })

  describe('window management', () => {
    const path = 'page.windows.window'

    function configure (options = {}) {
      return setupLayout({
        page: {
          windows: [{ id: 'window', presentation: { minimizable: true, maximizable: true }, ...options }],
          stickies: [{ id: 'sticky' }]
        }
      })
    }

    it('requires an eligible displayed window', () => {
      const layout = configure({ presentation: { maximizable: false } })
      const [window] = layout.state.page.windows
      layout.minimize(path)
      layout.maximize(path)
      expect(window).toMatchObject({ minimized: false, maximized: false })
      expect(() => layout.minimize('page.stickies.sticky')).toThrow()
      expect(() => layout.restore('page.windows.missing')).toThrow()
      layout.configure({
        page: {
          windows: [{
            id: 'window', visible: false, minimized: true, presentation: { minimizable: true }
          }]
        }
      })
      layout.minimize(path)
      expect(layout.state.page.windows[0].minimized).toBe(false)
    })

    it('supports programmatic maximization by default on floating windows', () => {
      const layout = configure({ presentation: {} })
      layout.maximize(path)
      expect(layout.state.page.windows[0].maximized).toBe(true)
      layout.restore(path)
      expect(layout.state.page.windows[0].maximized).toBe(false)
    })

    it('restores minimization before maximization and focuses the window', () => {
      const layout = configure()
      const [window] = layout.state.page.windows
      layout.maximize(path)
      layout.minimize(path)
      layout.minimize(path)
      layout.focus('page.stickies.sticky')
      expect(window).toMatchObject({ visible: true, minimized: true, maximized: true, zIndex: 1 })
      layout.restore(path)
      expect(window).toMatchObject({ visible: true, minimized: false, maximized: true, zIndex: 2 })
      layout.restore(path)
      layout.restore(path)
      expect(window.maximized).toBe(false)
    })

    it.each(['show', 'hide', 'toggle'])('%s clears minimization and preserves maximization', operation => {
      const layout = configure({ minimized: true, maximized: true })
      layout[operation](path)
      expect(layout.state.page.windows[0]).toMatchObject({
        visible: operation !== 'hide',
        minimized: false,
        maximized: true,
        zIndex: operation === 'hide' ? 1 : 2
      })
    })

    it('allows restoration after the active profile stops allowing minimization', () => {
      const layout = configure({
        presentation: { desktop: { minimizable: true }, 'mobile-portrait': { type: 'bottom-sheet' } }
      })
      const [window] = layout.state.page.windows
      layout.minimize(path)
      screen.profile = 'mobile-portrait'
      expect(window.minimized).toBe(true)
      layout.restore(path)
      expect(window.minimized).toBe(false)
      layout.minimize(path)
      expect(window.minimized).toBe(false)
    })
  })

  describe('visibility', () => {
    function configure () {
      return setupLayout({
        header: { component: 'Header' },
        footer: { component: 'Footer' },
        drawers: {
          left: { component: 'Left' },
          right: { component: 'Right' }
        },
        page: {
          component: 'Page',
          windows: [{ id: 'window' }],
          stickies: [{ id: 'sticky' }]
        }
      })
    }

    it.each([
      ['header', state => state.header],
      ['footer', state => state.footer],
      ['drawers.left', state => state.drawers.left],
      ['drawers.right', state => state.drawers.right],
      ['page', state => state.page],
      ['page.windows.window', state => state.page.windows[0]],
      ['page.stickies.sticky', state => state.page.stickies[0]]
    ])('controls visibility of %s', (path, getElement) => {
      const layout = configure()
      expect(getElement(layout.state).visible).toBe(true)
      layout.hide(path)
      expect(getElement(layout.state).visible).toBe(false)
      layout.show(path)
      expect(getElement(layout.state).visible).toBe(true)
      layout.toggle(path)
      expect(getElement(layout.state).visible).toBe(false)
      layout.toggle(path)
      expect(getElement(layout.state).visible).toBe(true)
    })
    it('supports initially hidden elements', () => {
      const layout = setupLayout({
        header: { visible: false }
      })
      expect(layout.state.header.visible).toBe(false)
      layout.show('header')
      expect(layout.state.header.visible).toBe(true)
    })
    it('does not change other elements when hiding an element', () => {
      const layout = configure()
      layout.hide('page.windows.window')
      expect(layout.state.page.windows[0].visible).toBe(false)
      expect(layout.state.page.stickies[0].visible).toBe(true)
      expect(layout.state.page.visible).toBe(true)
    })
    it('does not hide windows or stickies when hiding the page', () => {
      const layout = configure()
      layout.hide('page')
      expect(layout.state.page.visible).toBe(false)
      expect(layout.state.page.windows[0].visible).toBe(true)
      expect(layout.state.page.stickies[0].visible).toBe(true)
    })
    it('supports repeated show and hide operations', () => {
      const layout = configure()
      layout.hide('header')
      layout.hide('header')
      expect(layout.state.header.visible).toBe(false)
      layout.show('header')
      layout.show('header')
      expect(layout.state.header.visible).toBe(true)
    })
    it.each([
      '',
      'unknown',
      'drawers.unknown',
      'page.windows.unknown',
      'page.stickies.unknown',
      'page.windows.0'
    ])('rejects invalid element paths (%s)', path => {
      const layout = configure()
      expect(() => layout.show(path)).toThrow()
      expect(() => layout.hide(path)).toThrow()
      expect(() => layout.toggle(path)).toThrow()
    })
    it('rejects unconfigured elements', () => {
      const layout = setupLayout()
      expect(() => layout.show('header')).toThrow()
      expect(() => layout.hide('footer')).toThrow()
      expect(() => layout.toggle('drawers.left')).toThrow()
    })
  })

  describe('setCurrent', () => {
    function configure () {
      return setupLayout({
        page: {
          windows: [
            {
              id: 'first',
              widgets: [
                { id: 'a' },
                { id: 'b' }
              ]
            },
            {
              id: 'second',
              widgets: [
                { id: 'c' },
                { id: 'd' }
              ]
            },
            {
              id: 'empty'
            }
          ]
        }
      })
    }

    it('changes the current widget', () => {
      const layout = configure()
      expect(layout.state.page.windows[0].current).toBe('a')
      layout.setCurrent('first', 'b')
      expect(layout.state.page.windows[0].current).toBe('b')
    })
    it('does not change other windows', () => {
      const layout = configure()
      layout.setCurrent('first', 'b')
      expect(layout.state.page.windows[1].current).toBe('c')
    })
    it('supports selecting the current widget again', () => {
      const layout = configure()
      layout.setCurrent('first', 'a')
      expect(layout.state.page.windows[0].current).toBe('a')
    })
    it('rejects unknown windows', () => {
      const layout = configure()
      expect(() => layout.setCurrent('unknown', 'a')).toThrow()
    })
    it('rejects unknown widgets', () => {
      const layout = configure()
      expect(() => layout.setCurrent('first', 'unknown')).toThrow()
      expect(layout.state.page.windows[0].current).toBe('a')
    })
    it('rejects widgets belonging to another window', () => {
      const layout = configure()
      expect(() => layout.setCurrent('first', 'c')).toThrow()
    })
    it('rejects widget selection in an empty window', () => {
      const layout = configure()
      expect(() => layout.setCurrent('empty', 'a')).toThrow()
      expect(layout.state.page.windows[2].current).toBeNull()
    })
    it('does not change the stacking order', () => {
      const layout = configure()
      const previousOrder = layout.state.page.windows.map(window => window.zIndex)
      layout.setCurrent('first', 'b')
      expect(layout.state.page.windows.map(window => window.zIndex)).toEqual(previousOrder)
    })
  })

  describe('focus', () => {
    function configure () {
      return setupLayout({
        page: {
          windows: [
            {
              id: 'first',
              widgets: [
                { id: 'a' },
                { id: 'b' }
              ]
            },
            { id: 'second' }
          ],
          stickies: [
            { id: 'third' },
            { id: 'fourth' }
          ]
        }
      })
    }

    function getZIndexes (layout) {
      return [
        ...layout.state.page.windows,
        ...layout.state.page.stickies
      ].map(element => element.zIndex)
    }

    it('initializes a shared stacking order', () => {
      const layout = configure()
      expect(getZIndexes(layout)).toEqual([1, 2, 3, 4])
    })
    it('focuses a window', () => {
      const layout = configure()
      layout.focus('page.windows.first')
      expect(getZIndexes(layout)).toEqual([4, 1, 2, 3])
    })
    it('focuses a sticky', () => {
      const layout = configure()
      layout.focus('page.stickies.third')
      expect(getZIndexes(layout)).toEqual([1, 2, 4, 3])
    })
    it('preserves the relative stacking order of other elements', () => {
      const layout = configure()
      layout.focus('page.windows.second')
      expect(getZIndexes(layout)).toEqual([1, 4, 2, 3])
      layout.focus('page.stickies.third')
      expect(getZIndexes(layout)).toEqual([1, 3, 4, 2])
    })
    it('does not reorder window or sticky collections', () => {
      const layout = configure()
      layout.focus('page.windows.first')
      layout.focus('page.stickies.third')
      expect(layout.state.page.windows.map(window => window.id))
        .toEqual(['first', 'second'])
      expect(layout.state.page.stickies.map(sticky => sticky.id))
        .toEqual(['third', 'fourth'])
    })
    it('does not change stacking order when already focused', () => {
      const layout = configure()
      layout.focus('page.stickies.fourth')
      expect(getZIndexes(layout)).toEqual([1, 2, 3, 4])
    })
    it('keeps zIndexes bounded across repeated focus operations', () => {
      const layout = configure()
      for (let i = 0; i < 100; i++) {
        layout.focus('page.windows.first')
        layout.focus('page.windows.second')
        layout.focus('page.stickies.third')
        layout.focus('page.stickies.fourth')
      }
      expect(getZIndexes(layout)).toEqual([1, 2, 3, 4])
    })
    it('resets the stacking order when reconfigured', () => {
      const layout = configure()
      layout.focus('page.windows.first')
      layout.configure({
        page: {
          windows: [{ id: 'first' }, { id: 'second' }],
          stickies: [{ id: 'third' }, { id: 'fourth' }]
        }
      })
      expect(getZIndexes(layout)).toEqual([1, 2, 3, 4])
    })
    it('does not change the current widget', () => {
      const layout = configure()
      layout.setCurrent('first', 'b')
      layout.focus('page.windows.first')
      expect(layout.state.page.windows[0].current).toBe('b')
    })
    it('does not change element visibility', () => {
      const layout = configure()
      layout.hide('page.windows.first')
      layout.focus('page.windows.first')
      expect(layout.state.page.windows[0].visible).toBe(false)
    })
    it('does not change stacking order when visibility changes', () => {
      const layout = configure()
      layout.hide('page.windows.first')
      layout.show('page.windows.first')
      layout.toggle('page.stickies.third')
      expect(getZIndexes(layout)).toEqual([1, 2, 3, 4])
    })
    it('rejects unknown elements', () => {
      const layout = configure()
      expect(() => layout.focus('page.windows.unknown')).toThrow()
      expect(() => layout.focus('page.stickies.unknown')).toThrow()
    })
    it('rejects elements outside the stacking order', () => {
      const layout = setupLayout({
        header: {},
        footer: {},
        drawers: {
          left: {},
          right: {}
        }
      })
      expect(() => layout.focus('header')).toThrow()
      expect(() => layout.focus('footer')).toThrow()
      expect(() => layout.focus('drawers.left')).toThrow()
      expect(() => layout.focus('drawers.right')).toThrow()
      expect(() => layout.focus('page')).toThrow()
    })
  })
})
