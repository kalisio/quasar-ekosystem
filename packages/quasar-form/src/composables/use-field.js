import { computed } from 'vue'

export function useField (props) {
  const hasError = computed(() => !!props.errors?.length)
  const errorMessage = computed(() => props.errors?.[0]?.message ?? '')

  return {
    hasError,
    errorMessage
  }
}
