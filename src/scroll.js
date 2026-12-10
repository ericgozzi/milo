import { nextTick, onMounted, ref, watch } from 'vue'

// Keeps a list of messages scrolled to its end whenever `source` changes.
export function useEnd(source) {
  const el = ref(null)
  const toEnd = async () => {
    await nextTick()
    el.value?.scrollTo(0, el.value.scrollHeight)
  }
  watch(source, toEnd)
  onMounted(toEnd)
  return el
}
