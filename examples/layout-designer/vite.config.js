import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    conditions: ['development', 'import', 'browser', 'module', 'default'],
    alias: {
      vue: resolve(import.meta.dirname, 'node_modules/vue/dist/vue.esm-bundler.js')
    }
  },
  optimizeDeps: {
    exclude: ['@kalisio/common-graphics']
  },
  server: {
    port: 8080
  }
})
