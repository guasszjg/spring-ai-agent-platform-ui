import { computed, ref, watch } from 'vue'

// 仅跟踪凭证是否存在，不在选项、提示或测试结果里保存明文。
export function useTestSource(editorOpen, identity, choices) {
  const selected = ref('')
  const preferred = computed(() => {
    const available = choices.value.filter(c => c.available)
    return (available.find(c => c.id === 'DRAFT') || available[0])?.id || ''
  })
  watch([editorOpen, identity, preferred], () => {
    selected.value = preferred.value
  }, { immediate: true, flush: 'sync' })
  return selected
}
