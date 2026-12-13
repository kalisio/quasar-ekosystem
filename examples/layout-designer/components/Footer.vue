<template>
  <div class="screen-status">
    <span>{{ screen.profile }}</span>
    <span>{{ screen.orientation }} viewport</span>
    <span>Wide: {{ screen.wide ? 'yes' : 'no' }}</span>
    <span>Fullscreen: {{ screen.fullscreen ? 'on' : 'off' }}</span>
  </div>
</template>

<script setup>
import { getScreen } from '@kalisio/quasar-layout'

const screen = getScreen()
</script>
