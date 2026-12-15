<template>
  <q-page
    class="qe-page"
    v-bind="pageProps"
    :style-fn="computePageStyle"
  >
    <div
      ref="workspace"
      class="qe-page-workspace"
      :style="gridStyle"
    >
      <!-- Content -->
      <div
        ref="content"
        class="qe-page-content"
        :class="presentation.class"
        :style="filterStyle(presentation.style)"
      >
        <component
          v-if="page.visible && page.component"
          :is="page.component"
          v-bind="page.props"
        />
      </div>
      <!-- Windows -->
      <qe-window
        v-for="window in page.windows"
        :key="window.id"
        :window="window"
        :style="{ zIndex: stackingIndex(window) }"
      />
      <!-- Stickies -->
      <qe-sticky
        v-for="sticky in page.stickies"
        :key="sticky.id"
        :sticky="sticky"
        :style="{ zIndex: stackingIndex(sticky) }"
      />
      <!-- Fabs -->
      <qe-fab
        v-for="fab in page.fabs"
        :key="fab.id"
        :fab="fab"
        :style="{ zIndex: stackingIndex(fab) }"
      />
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, provide } from 'vue'
import { QPage } from 'quasar'
import { getLayout } from '../runtime/layout.js'
import { provideBreakpoint } from '../runtime/breakpoint.js'
import { useBreakpoint } from '../composables/use-breakpoint.js'
import { useWorkspace, WORKSPACE_KEY } from '../composables/use-workspace.js'
import { filterStyle } from '../utilities/presentation.js'
import QeWindow from './QeWindow.vue'
import QeSticky from './QeSticky.vue'
import QeFab from './QeFab.vue'
import '../styles/style.css'

// Data
const layout = getLayout()
const workspace = ref(null)
const content = ref(null)
provideBreakpoint(useBreakpoint(content))
const workspaceContext = useWorkspace(workspace, content, () => {
  return layout.state.page.windows
    .filter(window => window.visible && !window.minimized)
    .map(window => layout.getPresentation(window))
    .filter(presentation => presentation.type === 'pane')
})
const { gridStyle } = workspaceContext
provide(WORKSPACE_KEY, workspaceContext)

// Computed
const page = computed(() => layout.state.page)
const presentation = computed(() => layout.getPresentation(page.value))
const pageProps = computed(() => {
  const props = { ...presentation.value }
  delete props.class
  delete props.style
  return props
})
const floatingCount = computed(() => page.value.windows.length + page.value.stickies.length + page.value.fabs.length)

// Functions
function stackingIndex (element) {
  // The number of floating elements is also the highest possible logical focus index.
  return layout.getPresentation(element).alwaysOnTop === true
    ? floatingCount.value + element.zIndex
    : element.zIndex
}

function computePageStyle (offset, height) {
  return {
    height: height > 0
      ? `${Math.max(0, height - offset)}px`
      : `calc(100dvh - ${offset}px)`,
    minHeight: '0'
  }
}
</script>

<style scoped>
.qe-page {
  box-sizing: border-box;
  overflow: hidden;
}

.qe-page-workspace {
  position: relative;
  isolation: isolate;
  z-index: 0;
  display: grid;
  grid-template-areas:
    "top top top"
    "left content right"
    "bottom bottom bottom";
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.qe-page-content {
  grid-area: content;
  position: relative;
  z-index: 0;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}
</style>
