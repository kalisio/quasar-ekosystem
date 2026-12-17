import { defineConfig, mergeConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
import { baseConfig } from '../../vite.base-config.js'

export default mergeConfig(baseConfig, defineConfig({
  plugins: [
    vue({ template: { transformAssetUrls } }),
    quasar()
  ],
  root: import.meta.dirname,
  build: {
    lib: {
      entry: {
        index: 'src/index.js',
        setup: 'src/setup.js'
      }
    }
  }
}))
