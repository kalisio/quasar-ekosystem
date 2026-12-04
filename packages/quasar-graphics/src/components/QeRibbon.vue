<template>
  <div
    v-bind="bindings"
    class="qe-ribbon"
  >
    {{ text }}
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { is } from '@kalisio/common-core/predicates'
import { palette } from '../utilities/palette.js'

const width = 500

// Props
const props = defineProps({
  text: {
    type: String,
    default: undefined
  },
  size: {
    type: Number,
    default: 32,
    validator: value => Number.isFinite(value) && value > 8
  },
  color: {
    type: String,
    default: 'primary'
  },
  textColor: {
    type: String,
    default: 'white'
  },
  letterSpacing: {
    type: Number,
    default: 2
  },
  position: {
    type: String,
    default: 'top-left',
    validator: value => is.oneOf(value, [
      'top-left',
      'top-right',
      'bottom-right',
      'bottom-left'
    ])
  },
  origin: {
    type: Array,
    default: () => [50, 50],
    validator: value => is.array(value) && value.length === 2 && value.every(Number.isFinite)
  }
})

// Computed
const bindings = computed(() => {
  const { color, textColor, style } = palette.bind(props.color, {
    textColor: props.textColor
  })
  const left = props.position.endsWith('left')
  const top = props.position.startsWith('top')
  const x = (props.origin[0] - width / 2) * (left ? 1 : -1)
  const y = (props.origin[1] - props.size / 2) * (top ? 1 : -1)
  const rotation = left === top ? -45 : 45
  return {
    class: [
      color && `bg-${color}`,
      textColor && `text-${textColor}`
    ],
    style: {
      ...style,
      [top ? 'top' : 'bottom']: 0,
      [left ? 'left' : 'right']: 0,
      width: `${width}px`,
      height: `${props.size}px`,
      fontSize: `${props.size - 8}px`,
      letterSpacing: `${props.letterSpacing}px`,
      transform: `translate(${x}px, ${y}px) rotate(${rotation}deg)`
    }
  }
})
</script>

<style scoped>
/* The parent must be positioned (relative) and clip its content (overflow: hidden) */
.qe-ribbon {
  position: absolute;
  display: flex;
  justify-content: center;
  align-items: center;
  white-space: nowrap;
}
</style>
