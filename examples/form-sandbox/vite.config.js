import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    conditions: ['development', 'import', 'browser', 'module', 'default'],
    alias: {
      // Build with the template compiler, used by the root component and the pages, shared by the linked packages
      vue: resolve(import.meta.dirname, 'node_modules/vue/dist/vue.esm-bundler.js')
    }
  },
  server: {
    port: 8080
  }
})
