import { validate } from '@kalisio/common-core/operators/validate'
import { configurationSchema } from '../../src/schemas/configuration.js'

describe('configuration schema', () => {
  const validator = validate(configurationSchema, { ajvOptions: { allowUnionTypes: true } })

  async function getPageErrors (page) {
    const { errors } = await validator({ page })
    return errors.filter(({ keyword }) => keyword !== 'if').map(({ instancePath, message }) => `${instancePath} ${message}`)
  }

  function getErrors (presentation) {
    return getPageErrors({ presentation })
  }

  it('distinguishes nested class conditions from CSS fallback lists', async () => {
    const shared = [true, { active: 1 }]
    const binding = [{ first: shared, second: shared }]
    expect(await getErrors({ class: binding })).toEqual([])
    expect(await getErrors({ style: binding })).toEqual(['first', 'second'].flatMap(key => [
      `/page/presentation/style/0/${key}/0 must be number,string`,
      `/page/presentation/style/0/${key}/1 must be number,string`
    ]))
  })

  it.each(['class', 'style'])('accepts finite numbers only inside %s conditions and CSS values', async key => {
    expect(await getErrors({ [key]: { value: [0, 'auto'] } })).toEqual([])
    expect(await getErrors({ [key]: [1] })).toHaveLength(1)
    expect(await getErrors({ [key]: { value: [NaN] } })).toHaveLength(1)
    expect(await getErrors({ [key]: { value: Infinity } })).toHaveLength(1)
  })

  it('accepts false but not true as a binding', async () => {
    expect(await getErrors({ class: false, style: false })).toEqual([])
    expect(await getErrors({ class: true, style: true })).toEqual([
      '/page/presentation/class must be equal to constant',
      '/page/presentation/style must be equal to constant'
    ])
  })

  it('requires the desktop profile with responsive profiles', async () => {
    expect(await getErrors({ desktop: {}, 'mobile-landscape': {} })).toEqual([])
    expect(await getErrors({ 'mobile-landscape': {} })).toEqual([
      '/page/presentation must have property desktop when property mobile-landscape is present'
    ])
  })

  it('accepts a requested size without a position, but not half a position', async () => {
    const geometry = requestedGeometry => getPageErrors({ windows: [{ id: 'window', requestedGeometry }] })
    expect(await geometry({ height: 240, profile: 'mobile-portrait' })).toEqual([])
    expect(await geometry({ x: 10, height: 240 })).toEqual([
      '/page/windows/0/requestedGeometry must have property y when property x is present'
    ])
  })

  describe('presentations', () => {
    const element = (collection, presentation) => getPageErrors({ [collection]: [{ id: 'element', presentation }] })
    const enumError = path => `/page/${path} must be equal to one of the allowed values`

    it.each([
      ['windows', { type: 'pane', placement: 'top', width: '40%', height: 200, minWidth: 100, draggable: true, navigation: { orientation: 'auto', props: { dense: true } } }],
      ['windows', { type: 'bottom-sheet', placement: 'bottom' }],
      ['stickies', { position: 'top-left', offset: [8, 8], expand: true, draggable: true, dragHandle: 'long-press', alwaysOnTop: true }],
      ['fabs', { position: 'center', orientation: 'horizontal', dragHandle: 'always' }]
    ])('accepts documented %s options', async (collection, presentation) => {
      expect(await element(collection, presentation)).toEqual([])
      expect(await element(collection, { desktop: presentation, 'mobile-portrait': presentation })).toEqual([])
    })

    it.each([
      ['windows', { type: 'flaoting' }, [enumError('windows/0/presentation/type')]],
      ['windows', { placement: 'top' }, ['/page/windows/0/presentation must have required property \'type\'']],
      ['windows', { type: 'side-sheet', placement: 'bottom' }, [enumError('windows/0/presentation/type')]],
      ['windows', { width: -1, minHeight: '80px' }, ['/page/windows/0/presentation/width must be >= 0', '/page/windows/0/presentation/minHeight must be number']],
      ['windows', { navigation: { orientation: 'diagonal' } }, [enumError('windows/0/presentation/navigation/orientation')]],
      ['windows', { dragable: true }, ['/page/windows/0/presentation must NOT have additional properties']],
      ['stickies', { position: 'top-rigth' }, [enumError('stickies/0/presentation/position')]],
      ['stickies', { offset: [8] }, ['/page/stickies/0/presentation/offset must NOT have fewer than 2 items']],
      ['stickies', { orientation: 'vertical' }, ['/page/stickies/0/presentation must NOT have additional properties']],
      ['fabs', { desktop: { orientation: 'up' } }, [enumError('fabs/0/presentation/desktop/orientation')]]
    ])('rejects invalid %s options %#', async (collection, presentation, errors) => {
      expect(await element(collection, presentation)).toEqual(errors)
    })

    it('rejects flat options besides responsive profiles', async () => {
      expect(await element('stickies', { desktop: {}, draggable: true })).toEqual([
        '/page/stickies/0/presentation must NOT have additional properties'
      ])
      expect(await getErrors({ desktop: {}, class: 'page' })).toEqual([
        '/page/presentation must NOT have additional properties'
      ])
    })

    it('passes header, footer, drawer and page options through to Quasar', async () => {
      const { errors } = await validator({
        header: { presentation: { elevated: true } },
        drawers: { left: { presentation: { width: 300, overlay: true } } },
        page: { presentation: { padding: true } }
      })
      expect(errors).toEqual([])
    })
  })
})
