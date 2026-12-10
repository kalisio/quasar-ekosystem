<template>
  <q-layout :view="state.view">
    <!-- Header -->
    <q-header
      v-if="state.header"
      v-bind="layout.getPresentation(state.header)"
      :model-value="state.header.visible"
    >
      <component
        :is="state.header.component"
        v-bind="state.header.props"
      />
    </q-header>
    <!-- Footer -->
    <q-footer
      v-if="state.footer"
      v-bind="layout.getPresentation(state.footer)"
      :model-value="state.footer.visible"
    >
      <component
        :is="state.footer.component"
        v-bind="state.footer.props"
      />
    </q-footer>
    <!-- Drawers -->
    <template v-for="(drawer, side) in state.drawers" :key="side">
      <q-drawer
        v-if="drawer"
        v-bind="layout.getPresentation(drawer)"
        :side="side"
        :model-value="drawer.visible"
        @update:model-value="setDrawerVisible(side, $event)"
      >
        <component
          :is="drawer.component"
          v-bind="drawer.props"
        />
      </q-drawer>
    </template>
    <!-- Page -->
    <q-page-container>
      <qe-page />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { computed } from 'vue'
import { QLayout, QHeader, QFooter, QDrawer, QPageContainer } from 'quasar'
import { getLayout } from '../runtime/layout.js'
import QePage from './QePage.vue'

// Data
const layout = getLayout()

// Computed
const state = computed(() => layout.state)

// Functions
function setDrawerVisible (side, visible) {
  const path = `drawers.${side}`
  if (visible) layout.show(path)
  else layout.hide(path)
}
</script>