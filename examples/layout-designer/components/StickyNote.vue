<template>
  <div class="sticky-note">{{ label }}</div>
</template>

<script setup>
defineProps({
  label: { type: String, required: true }
})
</script>
