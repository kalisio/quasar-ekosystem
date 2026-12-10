<template>
  <div class="screen-status">
    <span>{{ profile }}</span>
    <span>{{ screen.orientation }} viewport</span>
    <span>Wide: {{ screen.wide ? 'yes' : 'no' }}</span>
    <span>Fullscreen: {{ screen.fullscreen ? 'on' : 'off' }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getScreen } from '@kalisio/quasar-layout'

const screen = getScreen()
const profile = computed(() => screen.dense
  ? `Mobile ${screen.orientation}`
  : 'Desktop')
</script>
