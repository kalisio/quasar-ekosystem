import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { generatePackageSidebar } from '@kalisio/vitepress-theme/sidebar'
import packages from './packages.json'

const sortedPackages = [...packages].sort()

const sortedPackagesNavBar = sortedPackages.map(pkg => {
  return { text: pkg, link: `/packages/${pkg}/` }
})

const sortedPackageSidebar = Object.fromEntries(
  sortedPackages.map(pkg => [`/packages/${pkg}/`, generatePackageSidebar(pkg)])
)

export default withMermaid(
  defineConfig({
    base: '/quasar-ekosystem/',
    srcExclude: ['packages/quasar-core/**'],
    title: 'quasar-ekosystem',
    description: 'A collection of advanced components for extending the Quasar Framework',
    head: [
      ['link', { href: 'https://cdnjs.cloudflare.com/ajax/libs/line-awesome/1.3.0/line-awesome/css/line-awesome.min.css', rel: 'stylesheet' }],
      ['link', { rel: 'icon', href: 'https://kalisio.github.io/kalisioscope/kalisio/kalisio-icon-light.svg' }]
    ],
    themeConfig: {
      logo: 'https://kalisio.github.io/kalisioscope/kalisio/kalisio-icon-light.svg',
      socialLinks: [{ icon: 'github', link: 'https://github.com/kalisio/quasar-ekosystem' }],
      nav: [
        { text: 'Overview', link: '/overview/about' },
        { text: 'Packages', items: sortedPackagesNavBar },
        { text: 'Playground', items: [
          { text: 'Form sandbox', link: '/playground/form-sandbox/' }
        ]}
      ],
      sidebar: {
        '/overview/': [
          { text: 'About', link: '/overview/about' },
          { text: 'Contributing', link: '/overview/contributing' },
          { text: 'Roadmap', link: '/overview/roadmap' },
          { text: 'License', link: '/overview/license' },
          { text: 'Contact', link: '/overview/contact' }
        ],
        ...sortedPackageSidebar
      },
      search: { provider: 'local' },
      footer: {
        copyright: 'MIT Licensed | Copyright © 2026 Kalisio'
      }
    },
    vite: {
      optimizeDeps: {
        include: ['dayjs', 'mermaid', 'cytoscape', 'cytoscape-cose-bilkent'],
      },
      ssr: {
        noExternal: ['@kalisio/vitepress-theme']
      }
    }
  })
)

