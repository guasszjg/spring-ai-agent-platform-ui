<template>
  <div class="scope-picker">
    <div class="sp-toolbar">
      <div class="sp-search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input v-model="query" type="search" autocomplete="off" :placeholder="placeholder" :aria-label="placeholder" @keydown.enter.prevent>
      </div>
      <button type="button" class="sp-link" :disabled="!filtered.length" @click="selectFiltered">{{ $t('m3896') }}{{ query.trim() ? $t('m3897') : '' }}</button>
      <button type="button" class="sp-link" :disabled="!modelValue.length" @click="$emit('update:modelValue', [])">{{ $t('m1694') }}</button>
    </div>

    <div class="sp-chosen">
      <template v-if="chosen.length">
        <button v-for="item in chosen.slice(0, 4)" :key="item.id" type="button" class="sp-chip" :title="$t('m3898') + item.name" @click="toggle(item.id)">
          <span>{{ item.name }}</span><i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
        <span v-if="chosen.length > 4" class="sp-more">+{{ chosen.length - 4 }}</span>
      </template>
      <span v-else class="sp-none">{{ noneText }}</span>
    </div>

    <ul class="sp-list">
      <li v-for="item in paged" :key="item.id">
        <label class="sp-row" :class="{ selected: modelValue.includes(item.id) }">
          <input type="checkbox" :checked="modelValue.includes(item.id)" @change="toggle(item.id)">
          <span class="sp-text">
            <span class="sp-name" :title="item.name">{{ item.name }}</span>
            <span v-if="item.meta" class="sp-meta">{{ item.meta }}</span>
          </span>
          <span v-if="item.badge" class="sp-badge" :class="{ on: item.badgeOn }">{{ item.badge }}</span>
        </label>
      </li>
      <li v-if="!filtered.length" class="sp-empty">{{ query.trim() ? $t('m3899') : emptyText }}</li>
    </ul>

    <div class="sp-pager">
      <span>{{ $t('m0038') }} {{ filtered.length }} {{ $t('m0566') }}</span>
      <div class="sp-pages">
        <button type="button" class="btn-page" :aria-label="$t('m0242')" :disabled="page <= 1" @click="page--"><i class="fa-solid fa-chevron-left"></i></button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button type="button" class="btn-page" :aria-label="$t('m0245')" :disabled="page >= totalPages" @click="page++"><i class="fa-solid fa-chevron-right"></i></button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  modelValue: { type: Array, default: () => [] },
  placeholder: { type: String, get default() { return t('m3900') } },
  noneText: { type: String, get default() { return t('m3901') } },
  emptyText: { type: String, get default() { return t('m2856') } },
  pageSize: { type: Number, default: 10 }
})
const emit = defineEmits(['update:modelValue'])

const query = ref('')
const page = ref(1)
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return q ? props.items.filter(i => `${i.name || ''} ${i.meta || ''}`.toLowerCase().includes(q)) : props.items
})
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / props.pageSize)))
const paged = computed(() => filtered.value.slice((page.value - 1) * props.pageSize, page.value * props.pageSize))
const chosen = computed(() => props.items.filter(i => props.modelValue.includes(i.id)))

watch(query, () => { page.value = 1 })
watch(totalPages, n => { if (page.value > n) page.value = n })

function toggle(id) {
  emit('update:modelValue', props.modelValue.includes(id)
    ? props.modelValue.filter(x => x !== id)
    : [...props.modelValue, id])
}

function selectFiltered() {
  emit('update:modelValue', [...new Set([...props.modelValue, ...filtered.value.map(i => i.id)])])
}
</script>

<style scoped>
.scope-picker {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-card);
  overflow: hidden;
}
.sp-toolbar { display: flex; align-items: center; gap: 4px; padding: 10px; }
.sp-search {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 36px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-muted);
}
.sp-search:focus-within { border-color: var(--accent-blue); }
.sp-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text-primary);
  font-size: 13px;
}
.sp-link {
  border: 0;
  background: transparent;
  color: var(--accent-blue);
  font-size: 12.5px;
  padding: 6px 8px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
}
.sp-link:hover:not(:disabled) { background: rgba(59, 130, 246, 0.1); }
.sp-link:disabled { color: var(--text-muted); opacity: 0.5; cursor: default; }
.sp-chosen {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 12px 8px;
  border-bottom: 1px solid var(--border-color);
  overflow: hidden;
  font-size: 12px;
  color: var(--text-muted);
}
.sp-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 130px;
  border: 0;
  border-radius: 999px;
  padding: 3px 9px;
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  font-size: 11.5px;
  cursor: pointer;
}
.sp-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sp-chip:hover { background: rgba(244, 63, 94, 0.14); color: var(--accent-rose); }
.sp-more { white-space: nowrap; }
.sp-list {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 6px;
  list-style: none;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.sp-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 10px;
  border-radius: 9px;
  cursor: pointer;
}
.sp-row:hover { background: rgba(59, 130, 246, 0.06); }
.sp-row.selected { background: rgba(59, 130, 246, 0.1); }
.sp-row input { accent-color: var(--accent-blue); }
.sp-text { display: flex; flex: 1; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0; }
.sp-name {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}
.sp-meta {
  flex: 0 100 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11.5px;
  color: var(--text-muted);
}
.sp-badge {
  font-size: 11.5px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--border-color);
  color: var(--text-muted);
  white-space: nowrap;
}
.sp-badge.on { border-color: transparent; background: rgba(16, 185, 129, 0.14); color: var(--accent-emerald); }
.sp-empty { padding: 40px 0; text-align: center; font-size: 12.5px; color: var(--text-muted); }
.sp-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-top: 1px solid var(--border-color);
  font-size: 12px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.sp-pages { display: flex; align-items: center; gap: 8px; }
</style>
