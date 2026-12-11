import { defineConfig, mergeConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { transformAssetUrls } from '@quasar/vite-plugin'
import { baseConfig } from '../../vite.base-config.js'

export default mergeConfig(baseConfig, defineConfig({
  // Keep the explicit Quasar imports on its public entry point in the library build.
  plugins: [vue({ template: { transformAssetUrls } })],
  root: import.meta.dirname,
  build: {
    lib: {
      cssFileName: 'style',
      entry: {
        index: 'src/index.js'
      }
    }
  }
}))
