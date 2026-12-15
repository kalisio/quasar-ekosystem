import { createApp, h, nextTick } from 'vue'
import { Quasar, QLayout, QPageContainer } from 'quasar'
import { createTestI18n } from '../i18n.js'
import 'quasar/dist/quasar.css'
import { setupLayout } from '../../src/runtime/layout.js'
import QePage from '../../src/components/QePage.vue'

describe('QePage', () => {
  let app, host, layout

  const TestContent = {
    props: {
      label: String,
      width: String,
      height: String
    },
    setup (props) {
      return () => h('div', {
        'data-testid': props.label,
        style: {
          width: props.width,
          height: props.height
        }
      }, props.label)
    }
  }

  function createContent (label, props = {}) {
    return {
      component: 'TestContent',
      props: { label, ...props }
    }
  }

  function createWindow (id, presentation, options = {}) {
    return {
      id,
      presentation,
      widgets: [
        {
          id: 'widget',
          ...createContent(id)
        }
      ],
      ...options
    }
  }

  function createSticky (id, presentation, options = {}) {
    return {
      id,
      ...createContent(id, {
        width: '100px',
        height: '50px'
      }),
      presentation,
      ...options
    }
  }

  function find (selector) {
    return host.querySelector(selector)
  }

  function findContent (label) {
    return find(`[data-testid="${label}"]`)
  }

  function getWorkspace () {
    return find('.qe-page-workspace').getBoundingClientRect()
  }

  function getContent () {
    return find('.qe-page-content').getBoundingClientRect()
  }

  function getWindow (id) {
    return findContent(id).closest('.qe-window').getBoundingClientRect()
  }

  function getSticky (id) {
    return findContent(id).closest('.qe-sticky').getBoundingClientRect()
  }

  async function mount (page = {}) {
    await layout.configure({ page })
    app = createApp({
      setup () {
        return () => h(QLayout, {
          container: true,
          style: {
            width: '100%',
            height: '100%'
          }
        }, {
          default: () => h(QPageContainer, null, {
            default: () => h(QePage)
          })
        })
      }
    })
    app.use(Quasar)
    app.use(createTestI18n())
    app.component('TestContent', TestContent)
    app.mount(host)
    await nextTick()
    await expect.poll(() => getWorkspace().width).toBeCloseTo(800)
    await expect.poll(() => getWorkspace().height).toBeCloseTo(600)
  }

  beforeAll(async () => {
    layout = await setupLayout()
  })

  beforeEach(() => {
    host = document.createElement('div')
    host.style.width = '800px'
    host.style.height = '600px'
    document.body.appendChild(host)
  })

  afterEach(() => {
    if (app) {
      app.unmount()
      app = null
    }
    host.remove()
  })

  describe('structure', () => {
    it('renders the workspace and content area', async () => {
      await mount()
      expect(find('.qe-page')).not.toBeNull()
      expect(find('.qe-page-workspace')).not.toBeNull()
      expect(find('.qe-page-content')).not.toBeNull()
    })
    it('renders the page component', async () => {
      await mount(createContent('Page'))
      expect(findContent('Page')).not.toBeNull()
      expect(find('.qe-page-content').contains(findContent('Page'))).toBe(true)
    })
    it('allocates the entire workspace to content without panes', async () => {
      await mount()
      const workspace = getWorkspace()
      const content = getContent()
      expect(content.left).toBeCloseTo(workspace.left)
      expect(content.top).toBeCloseTo(workspace.top)
      expect(content.width).toBeCloseTo(workspace.width)
      expect(content.height).toBeCloseTo(workspace.height)
    })
    it('hides page content without removing the workspace', async () => {
      await mount(createContent('Page'))
      layout.hide('page')
      await nextTick()
      expect(findContent('Page')).toBeNull()
      expect(find('.qe-page-workspace')).not.toBeNull()
      expect(find('.qe-page-content')).not.toBeNull()
    })
  })

  describe('panes', () => {
    it('allocates space for a left pane', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane',
            placement: 'left',
            width: 200
          })
        ]
      })
      const workspace = getWorkspace()
      const content = getContent()
      const pane = getWindow('left')
      expect(pane.width).toBeCloseTo(200)
      expect(pane.height).toBeCloseTo(workspace.height)
      expect(pane.left).toBeCloseTo(workspace.left)
      expect(content.left).toBeCloseTo(pane.right)
      expect(content.width).toBeCloseTo(600)
    })
    it('allocates space for a right pane', async () => {
      await mount({
        windows: [
          createWindow('right', {
            type: 'pane',
            placement: 'right',
            width: 200
          })
        ]
      })
      const workspace = getWorkspace()
      const content = getContent()
      const pane = getWindow('right')
      expect(pane.width).toBeCloseTo(200)
      expect(pane.right).toBeCloseTo(workspace.right)
      expect(content.right).toBeCloseTo(pane.left)
      expect(content.width).toBeCloseTo(600)
    })
    it('allocates space for a top pane', async () => {
      await mount({
        windows: [
          createWindow('top', {
            type: 'pane',
            placement: 'top',
            height: 100
          })
        ]
      })
      const workspace = getWorkspace()
      const content = getContent()
      const pane = getWindow('top')
      expect(pane.height).toBeCloseTo(100)
      expect(pane.width).toBeCloseTo(workspace.width)
      expect(pane.top).toBeCloseTo(workspace.top)
      expect(content.top).toBeCloseTo(pane.bottom)
      expect(content.height).toBeCloseTo(500)
    })
    it('allocates space for a bottom pane', async () => {
      await mount({
        windows: [
          createWindow('bottom', {
            type: 'pane',
            placement: 'bottom',
            height: 100
          })
        ]
      })
      const workspace = getWorkspace()
      const content = getContent()
      const pane = getWindow('bottom')
      expect(pane.height).toBeCloseTo(100)
      expect(pane.bottom).toBeCloseTo(workspace.bottom)
      expect(content.bottom).toBeCloseTo(pane.top)
      expect(content.height).toBeCloseTo(500)
    })
    it('supports panes on all four sides', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane', placement: 'left', width: 200
          }),
          createWindow('right', {
            type: 'pane', placement: 'right', width: 100
          }),
          createWindow('top', {
            type: 'pane', placement: 'top', height: 100
          }),
          createWindow('bottom', {
            type: 'pane', placement: 'bottom', height: 50
          })
        ]
      })
      const content = getContent()
      expect(content.width).toBeCloseTo(500)
      expect(content.height).toBeCloseTo(450)
      expect(content.left).toBeCloseTo(getWindow('left').right)
      expect(content.right).toBeCloseTo(getWindow('right').left)
      expect(content.top).toBeCloseTo(getWindow('top').bottom)
      expect(content.bottom).toBeCloseTo(getWindow('bottom').top)
    })
    it('releases space when a pane is hidden', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane',
            placement: 'left',
            width: 200
          })
        ]
      })
      expect(getContent().width).toBeCloseTo(600)
      layout.hide('page.windows.left')
      await nextTick()
      expect(getContent().width).toBeCloseTo(800)
      layout.show('page.windows.left')
      await nextTick()
      expect(getContent().width).toBeCloseTo(600)
    })
    it('does not allocate space for initially hidden panes', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane',
            placement: 'left',
            width: 200
          }, { visible: false })
        ]
      })
      expect(getContent().width).toBeCloseTo(800)
    })
  })

  describe('floating elements', () => {
    it('does not reserve space for floating windows', async () => {
      await mount({
        windows: [
          createWindow('floating', {
            type: 'floating',
            width: 200,
            height: 150
          })
        ]
      })
      expect(getContent().width).toBeCloseTo(800)
      expect(getContent().height).toBeCloseTo(600)
    })
    it('positions floating windows relative to the content area', async () => {
      await mount({
        windows: [
          createWindow('right', {
            type: 'pane',
            placement: 'right',
            width: 200
          }),
          createWindow('top', {
            type: 'pane',
            placement: 'top',
            height: 100
          }),
          createWindow('floating', {
            type: 'floating',
            placement: 'right',
            width: 200,
            height: 150
          })
        ]
      })
      const content = getContent()
      const floating = getWindow('floating')
      expect(floating.right).toBeCloseTo(content.right)
      expect(floating.top).toBeCloseTo(content.top)
      expect(floating.width).toBeCloseTo(200)
      expect(floating.height).toBeCloseTo(150)
    })
    it('constrains oversized floating windows to the content area', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane',
            placement: 'left',
            width: 200
          }),
          createWindow('floating', {
            type: 'floating',
            placement: 'right',
            width: 2000,
            height: 2000
          })
        ]
      })
      const content = getContent()
      const floating = getWindow('floating')
      expect(floating.width).toBeCloseTo(content.width)
      expect(floating.height).toBeCloseTo(content.height)
      expect(floating.left).toBeCloseTo(content.left)
      expect(floating.top).toBeCloseTo(content.top)
    })
    it('does not reserve space for stickies', async () => {
      await mount({
        stickies: [
          createSticky('sticky', {
            position: 'bottom-right'
          })
        ]
      })
      expect(getContent().width).toBeCloseTo(800)
      expect(getContent().height).toBeCloseTo(600)
    })
    it('positions stickies relative to the content area', async () => {
      await mount({
        windows: [
          createWindow('right', {
            type: 'pane',
            placement: 'right',
            width: 200
          }),
          createWindow('bottom', {
            type: 'pane',
            placement: 'bottom',
            height: 100
          })
        ],
        stickies: [
          createSticky('sticky', {
            position: 'bottom-right',
            offset: [10, 15]
          })
        ]
      })
      const content = getContent()
      const sticky = getSticky('sticky')
      expect(sticky.right).toBeCloseTo(content.right - 10)
      expect(sticky.bottom).toBeCloseTo(content.bottom - 15)
      expect(sticky.width).toBeCloseTo(100)
      expect(sticky.height).toBeCloseTo(50)
    })
  })

  describe('constraints', () => {
    it('preserves horizontal space for content', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane', placement: 'left', width: 500
          }),
          createWindow('right', {
            type: 'pane', placement: 'right', width: 500
          })
        ]
      })
      expect(getWindow('left').width).toBeCloseTo(320)
      expect(getWindow('right').width).toBeCloseTo(320)
      expect(getContent().width).toBeCloseTo(160)
    })
    it('preserves vertical space for content', async () => {
      await mount({
        windows: [
          createWindow('top', {
            type: 'pane', placement: 'top', height: 400
          }),
          createWindow('bottom', {
            type: 'pane', placement: 'bottom', height: 400
          })
        ]
      })
      expect(getWindow('top').height).toBeCloseTo(240)
      expect(getWindow('bottom').height).toBeCloseTo(240)
      expect(getContent().height).toBeCloseTo(120)
    })
    it('constrains panes when the workspace shrinks', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane', placement: 'left', width: 300
          }),
          createWindow('right', {
            type: 'pane', placement: 'right', width: 300
          })
        ]
      })
      expect(getContent().width).toBeCloseTo(200)
      host.style.width = '400px'
      await expect.poll(() => getWorkspace().width).toBeCloseTo(400)
      await expect.poll(() => getContent().width).toBeCloseTo(80)
      expect(getWindow('left').width).toBeCloseTo(160)
      expect(getWindow('right').width).toBeCloseTo(160)
    })
    it('restores pane dimensions when the workspace expands', async () => {
      await mount({
        windows: [
          createWindow('left', {
            type: 'pane', placement: 'left', width: 300
          }),
          createWindow('right', {
            type: 'pane', placement: 'right', width: 300
          })
        ]
      })
      host.style.width = '400px'
      await expect.poll(() => getContent().width).toBeCloseTo(80)
      host.style.width = '800px'
      await expect.poll(() => getContent().width).toBeCloseTo(200)
      expect(getWindow('left').width).toBeCloseTo(300)
      expect(getWindow('right').width).toBeCloseTo(300)
    })
    it('contains oversized page content within the content area', async () => {
      await mount(createContent('Oversized', {
        width: '2000px',
        height: '2000px'
      }))
      const workspace = find('.qe-page-workspace')
      const content = find('.qe-page-content')
      expect(getContent().width).toBeCloseTo(800)
      expect(getContent().height).toBeCloseTo(600)
      expect(workspace.scrollWidth).toBe(workspace.clientWidth)
      expect(workspace.scrollHeight).toBe(workspace.clientHeight)
      expect(content.scrollWidth).toBeGreaterThan(content.clientWidth)
      expect(content.scrollHeight).toBeGreaterThan(content.clientHeight)
    })
  })
})
