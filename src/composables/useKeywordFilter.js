import { computed, ref } from 'vue'

/**
 * 列表关键词搜索（客户端过滤）：不区分大小写，空格分开的多个词都要命中。
 *
 * @param itemsRef 完整列表（ref / computed）
 * @param toText   把一条记录转成可搜索的文字片段数组，如 p => [p.name, p.defaultModel]
 */
export function useKeywordFilter(itemsRef, toText) {
  const keyword = ref('')
  const terms = computed(() => keyword.value.trim().toLowerCase().split(/\s+/).filter(Boolean))
  const filtered = computed(() => {
    const list = Array.isArray(itemsRef.value) ? itemsRef.value : []
    if (!terms.value.length) return list
    return list.filter(item => {
      const text = (toText(item) || []).filter(v => v != null && v !== '').join(' ').toLowerCase()
      return terms.value.every(t => text.includes(t))
    })
  })
  const searching = computed(() => terms.value.length > 0)
  return { keyword, filtered, searching }
}
