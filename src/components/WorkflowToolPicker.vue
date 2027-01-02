<template>
  <button type="button" class="tpk-field" :aria-label="label" aria-haspopup="dialog" @click="open">
    <span v-if="current" class="tpk-value">
      <span v-if="byKind" class="tpk-kind" :class="{ mcp: current.kind === 'mcp' }">{{ current.kind === 'mcp' ? 'MCP' : $t('m5175') }}</span>
      <span class="tpk-name">{{ current.label }}</span>
    </span>
    <span v-else class="tpk-value tpk-none">{{ modelValue ? modelValue + $t('m5176') : $t('m2952') + noun }}</span>
    <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
  </button>

  <Teleport to="body">
    <dialog ref="dialog" class="tpk" :aria-labelledby="titleId" closedby="any">
      <header class="tpk-head">
        <h2 :id="titleId">{{ $t('m2805') }}{{ noun }}</h2>
        <button type="button" class="tpk-x" :aria-label="$t('m0381')" @click="dialog.close()"><i class="fa-solid fa-xmark"></i></button>
      </header>
      <div class="tpk-bar">
        <div v-if="byKind" class="tpk-tabs" role="tablist" :aria-label="$t('m5177')">
          <button v-for="t in tabs" :key="t.key" type="button" role="tab" :aria-selected="tab === t.key" :class="{ active: tab === t.key }" @click="tab = t.key">{{ t.label }} <em>{{ t.count }}</em></button>
        </div>
        <label class="tpk-search">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <input v-model="query" type="search" autocomplete="off" autofocus :placeholder="byKind ? $t('m5178') : $t('m5179')" :aria-label="$t('m0224') + noun" @keydown.enter.prevent>
        </label>
      </div>
      <ul class="tpk-list">
        <li v-for="t in paged" :key="t.name">
          <button type="button" class="tpk-row" :class="{ selected: t.name === modelValue }" :aria-pressed="t.name === modelValue" :disabled="t.disabled" @click="pick(t.name)">
            <span class="tpk-ico" :class="{ mcp: t.kind === 'mcp' }" aria-hidden="true"><i class="fa-solid" :class="t.kind === 'mcp' ? 'fa-plug' : icon"></i></span>
            <span class="tpk-text">
              <span class="tpk-title"><b>{{ t.label }}</b><span v-if="t.source" class="tpk-source">{{ t.source }}</span></span>
              <span class="tpk-desc">{{ t.description || t.name }}</span>
            </span>
            <i v-if="t.name === modelValue" class="fa-solid fa-check tpk-check" aria-hidden="true"></i>
          </button>
        </li>
        <li v-if="!filtered.length" class="tpk-empty">{{ tools.length ? $t('m5180') + noun : empty }}</li>
      </ul>
      <footer class="tpk-pager">
        <span>{{ $t('m0038') }} {{ filtered.length }} {{ $t('m0566') }}</span>
        <button type="button" class="tpk-btn" :disabled="page <= 1" @click="page--">{{ $t('m0242') }}</button>
        <span>{{ page }} / {{ pages }}</span>
        <button type="button" class="tpk-btn" :disabled="page >= pages" @click="page++">{{ $t('m0245') }}</button>
      </footer>
    </dialog>
  </Teleport>
</template>

<script setup>
import { t } from '../i18n'
import { computed, ref, useId, watch } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  tools: { type: Array, default: () => [] },
  label: { type: String, get default() { return t('m5181') } },
  noun: { type: String, get default() { return t('m0796') } },
  icon: { type: String, default: 'fa-screwdriver-wrench' },
  empty: { type: String, get default() { return t('m5182') } },
  // 按平台 / MCP 分页签，只有选工具时需要
  byKind: { type: Boolean, default: true }
})
const emit = defineEmits(['update:modelValue'])
const titleId = useId()

const SIZE = 8
const dialog = ref(null)
const tab = ref('all')
const query = ref('')
const page = ref(1)

const current = computed(() => props.tools.find(t => t.name === props.modelValue))
const tabs = computed(() => [
  { key: 'all', label: t('m0223'), count: props.tools.length },
  { key: 'platform', label: t('m4599'), count: props.tools.filter(t => t.kind !== 'mcp').length },
  { key: 'mcp', label: 'MCP', count: props.tools.filter(t => t.kind === 'mcp').length }
])
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.tools.filter(t => (tab.value === 'all' || (t.kind === 'mcp') === (tab.value === 'mcp'))
    && (!q || `${t.label} ${t.name} ${t.source || ''} ${t.description || ''}`.toLowerCase().includes(q)))
})
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / SIZE)))
const paged = computed(() => filtered.value.slice((page.value - 1) * SIZE, page.value * SIZE))

watch([query, tab], () => { page.value = 1 })

// 打开时停在已选工具那一页
function open() {
  query.value = ''
  tab.value = 'all'
  const at = props.tools.findIndex(t => t.name === props.modelValue)
  page.value = at < 0 ? 1 : Math.floor(at / SIZE) + 1
  dialog.value.showModal()
}

function pick(name) {
  if (name !== props.modelValue) emit('update:modelValue', name)
  dialog.value.close()
}
</script>

<style scoped>
.tpk-field { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 36px; padding: 6px 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font-size: 13px; text-align: left; cursor: pointer; }
.tpk-field:hover { border-color: var(--accent-blue); }
.tpk-field:focus-visible, .tpk button:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.tpk-field > i { color: var(--text-muted); font-size: 11px; }
.tpk-value { display: flex; align-items: center; gap: 8px; min-width: 0; }
.tpk-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tpk-none { color: var(--text-muted); }
.tpk-kind { flex-shrink: 0; padding: 1px 7px; border-radius: 999px; background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-size: 11px; }
.tpk-kind.mcp { background: color-mix(in srgb, var(--accent-emerald) 16%, transparent); color: var(--accent-emerald); }
.tpk { margin: auto; width: min(640px, 94vw); height: min(620px, 90dvh); padding: 0; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-panel); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.tpk[open] { display: flex; flex-direction: column; }
.tpk::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.tpk-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 10px; }
.tpk-head h2 { margin: 0; font-size: 16px; }
.tpk-x { width: 30px; height: 30px; border: 0; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.tpk-x:hover { background: var(--surface-subtle); color: var(--text-primary); }
.tpk-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 0 20px 12px; border-bottom: 1px solid var(--border-color); }
.tpk-tabs { display: inline-flex; gap: 4px; padding: 3px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); }
.tpk-tabs button { border: 0; border-radius: 7px; padding: 5px 12px; background: transparent; color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
.tpk-tabs button.active { background: var(--bg-card); color: var(--accent-blue); box-shadow: 0 1px 4px rgba(15, 23, 42, .14); }
.tpk-tabs em { margin-left: 4px; font-style: normal; font-size: 11px; font-weight: 500; color: var(--text-muted); }
.tpk-search { display: flex; flex: 1; align-items: center; gap: 8px; min-width: 180px; max-width: 250px; height: 34px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 9px; background: var(--bg-input); color: var(--text-muted); }
.tpk-search:focus-within { border-color: var(--accent-blue); }
.tpk-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font-size: 13px; }
.tpk-list { flex: 1; min-height: 0; margin: 0; padding: 8px 12px; list-style: none; overflow-y: auto; overscroll-behavior: contain; }
.tpk-row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 10px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--text-primary); text-align: left; cursor: pointer; }
.tpk-row:hover { background: var(--surface-subtle); }
.tpk-row:disabled { opacity: .5; cursor: not-allowed; }
.tpk-search:only-child { max-width: none; }
.tpk-row.selected { border-color: color-mix(in srgb, var(--accent-blue) 45%, transparent); background: color-mix(in srgb, var(--accent-blue) 9%, transparent); }
.tpk-ico { display: grid; place-items: center; flex-shrink: 0; width: 34px; height: 34px; border-radius: 9px; background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-size: 13px; }
.tpk-ico.mcp { background: color-mix(in srgb, var(--accent-emerald) 16%, transparent); color: var(--accent-emerald); }
.tpk-text { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.tpk-title { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 13px; }
.tpk-title b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tpk-source { flex-shrink: 0; max-width: 45%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 7px; border: 1px solid var(--border-color); border-radius: 999px; color: var(--text-muted); font-size: 11px; }
.tpk-desc { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-muted); font-size: 12px; }
.tpk-check { color: var(--accent-blue); }
.tpk-empty { padding: 60px 0; text-align: center; color: var(--text-muted); font-size: 13px; }
.tpk-pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 10px 20px; border-top: 1px solid var(--border-color); color: var(--text-muted); font-size: 12.5px; font-variant-numeric: tabular-nums; }
.tpk-pager > span:first-child { margin-right: auto; }
.tpk-btn { border: 1px solid var(--border-color); border-radius: 8px; padding: 5px 12px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; cursor: pointer; }
.tpk-btn:disabled { opacity: .5; cursor: not-allowed; }
</style>
