import { defineConfig } from 'vite'
import { resolve } from 'path'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    conditions: ['development', 'import', 'browser', 'module', 'default'],
    alias: {
      vue: 'vue/dist/vue.esm-bundler.js',
      'vue-router': resolve(import.meta.dirname, 'node_modules/vue-router'),
      '@schemas': resolve(import.meta.dirname, 'schemas')
    }
  },
  server: {
    port: 8080
  }
})
