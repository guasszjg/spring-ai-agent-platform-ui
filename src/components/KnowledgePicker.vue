<template>
  <button type="button" class="kpk-field" :aria-label="label" aria-haspopup="dialog" @click="open">
    <span v-if="chosen.length" class="kpk-value">
      <span class="kpk-count">{{ chosen.length }}</span>
      <span class="kpk-names">{{ chosen.map(k => k.name).join('、') }}</span>
    </span>
    <span v-else class="kpk-value kpk-none">{{ $t('m2876') }}</span>
    <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
  </button>

  <Teleport to="body">
    <dialog ref="dialog" class="kpk" :aria-labelledby="titleId" closedby="any" @close="query = ''">
      <header class="kpk-head">
        <h2 :id="titleId">{{ $t('m2877') }}</h2>
        <button type="button" class="kpk-x" :aria-label="$t('m0381')" @click="dialog.close()"><i class="fa-solid fa-xmark"></i></button>
      </header>
      <div class="kpk-bar">
        <div class="kpk-tabs" role="tablist" :aria-label="$t('m0044')">
          <button type="button" role="tab" :aria-selected="!onlyChosen" :class="{ active: !onlyChosen }" @click="onlyChosen = false">{{ $t('m0223') }} <em>{{ items.length }}</em></button>
          <button type="button" role="tab" :aria-selected="onlyChosen" :class="{ active: onlyChosen }" @click="onlyChosen = true">{{ $t('m0561') }} <em>{{ draft.length }}</em></button>
        </div>
        <label class="kpk-search">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <input v-model="query" type="search" autocomplete="off" autofocus :placeholder="$t('m2878')" :aria-label="$t('m2879')" @keydown.enter.prevent>
        </label>
      </div>
      <ul class="kpk-list">
        <li v-for="kb in paged" :key="kb.id">
          <label class="kpk-row" :class="{ selected: draft.includes(kb.id) }">
            <input v-model="draft" type="checkbox" :value="kb.id">
            <span class="kpk-ico" aria-hidden="true"><i class="fa-solid fa-book-open"></i></span>
            <span class="kpk-text">
              <b>{{ kb.name }}</b>
              <span v-if="kb.provider" class="kpk-desc">{{ kb.provider === 'DIFY' ? $t('m2073') : $t('m2880') }}</span>
            </span>
          </label>
        </li>
        <li v-if="!filtered.length" class="kpk-empty">{{ items.length ? (onlyChosen ? $t('m2881') : $t('m2882')) : $t('m2883') }}</li>
      </ul>
      <footer class="kpk-foot">
        <span>{{ $t('m0038') }} {{ filtered.length }} {{ $t('m0566') }}</span>
        <button type="button" class="kpk-btn" :disabled="page <= 1" @click="page--">{{ $t('m0242') }}</button>
        <span>{{ page }} / {{ pages }}</span>
        <button type="button" class="kpk-btn" :disabled="page >= pages" @click="page++">{{ $t('m0245') }}</button>
        <button type="button" class="kpk-btn primary" @click="confirm">{{ $t('m2884') }}{{ draft.length }}）</button>
      </footer>
    </dialog>
  </Teleport>
</template>

<script setup>
import { t } from '../i18n'
import { computed, ref, useId, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  items: { type: Array, default: () => [] },
  label: { type: String, get default() { return t('m2877') } }
})
const emit = defineEmits(['update:modelValue'])

const SIZE = 8
const titleId = useId()
const dialog = ref(null)
const query = ref('')
const onlyChosen = ref(false)
const page = ref(1)
const draft = ref([])

const chosen = computed(() => props.modelValue.map(id => props.items.find(k => k.id === id) || { id, name: t('m2885', { p0: id }) }))
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.items.filter(k => (!onlyChosen.value || draft.value.includes(k.id)) && (!q || (k.name || '').toLowerCase().includes(q)))
})
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / SIZE)))
const paged = computed(() => filtered.value.slice((page.value - 1) * SIZE, page.value * SIZE))

watch([query, onlyChosen], () => { page.value = 1 })
watch(pages, n => { if (page.value > n) page.value = n })

function open() {
  draft.value = [...props.modelValue]
  onlyChosen.value = false
  page.value = 1
  dialog.value.showModal()
}

function confirm() {
  emit('update:modelValue', [...draft.value])
  dialog.value.close()
}
</script>

<style scoped>
.kpk-field { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 36px; padding: 6px 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font-size: 13px; text-align: start; cursor: pointer; }
.kpk-field:hover { border-color: var(--accent-blue); }
.kpk-field:focus-visible, .kpk button:focus-visible, .kpk-row:focus-within { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.kpk-field > i { color: var(--text-muted); font-size: 11px; }
.kpk-value { display: flex; align-items: center; gap: 8px; min-width: 0; }
.kpk-names { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kpk-none { color: var(--text-muted); }
.kpk-count { flex-shrink: 0; min-width: 20px; padding: 1px 7px; border-radius: 999px; text-align: center; background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-size: 11px; font-variant-numeric: tabular-nums; }
.kpk { margin: auto; width: min(600px, 94vw); height: min(600px, 90dvh); padding: 0; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-panel); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.kpk[open] { display: flex; flex-direction: column; }
.kpk::backdrop { background: rgba(15, 23, 42, .55); }
.kpk-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 10px; }
.kpk-head h2 { margin: 0; font-size: 16px; }
.kpk-x { width: 30px; height: 30px; border: 0; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.kpk-x:hover { background: var(--surface-subtle); color: var(--text-primary); }
.kpk-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 0 20px 12px; border-bottom: 1px solid var(--border-color); }
.kpk-tabs { display: inline-flex; gap: 4px; padding: 3px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); }
.kpk-tabs button { border: 0; border-radius: 7px; padding: 5px 12px; background: transparent; color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
.kpk-tabs button.active { background: var(--bg-card); color: var(--accent-blue); box-shadow: 0 1px 4px rgba(15, 23, 42, .14); }
.kpk-tabs em { margin-left: 4px; font-style: normal; font-size: 11px; font-weight: 500; color: var(--text-muted); }
.kpk-search { display: flex; flex: 1; align-items: center; gap: 8px; min-width: 180px; max-width: 260px; height: 34px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 9px; background: var(--bg-input); color: var(--text-muted); }
.kpk-search:focus-within { border-color: var(--accent-blue); }
.kpk-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font-size: 13px; }
.kpk-list { flex: 1; min-height: 0; margin: 0; padding: 8px 12px; list-style: none; overflow-y: auto; overscroll-behavior: contain; }
.kpk-row { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.kpk-row:hover { background: var(--surface-subtle); }
.kpk-row.selected { border-color: color-mix(in srgb, var(--accent-blue) 45%, transparent); background: color-mix(in srgb, var(--accent-blue) 9%, transparent); }
.kpk-row input { accent-color: var(--accent-blue); width: 16px; height: 16px; flex-shrink: 0; }
.kpk-ico { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; border-radius: 9px; background: color-mix(in srgb, var(--accent-emerald) 16%, transparent); color: var(--accent-emerald); font-size: 13px; }
.kpk-text { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; font-size: 13px; }
.kpk-text b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kpk-desc { color: var(--text-muted); font-size: 12px; }
.kpk-empty { padding: 60px 0; text-align: center; color: var(--text-muted); font-size: 13px; }
.kpk-foot { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 10px 20px; border-top: 1px solid var(--border-color); color: var(--text-muted); font-size: 12.5px; font-variant-numeric: tabular-nums; }
.kpk-foot > span:first-child { margin-right: auto; }
.kpk-btn { border: 1px solid var(--border-color); border-radius: 8px; padding: 5px 12px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; cursor: pointer; }
.kpk-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.kpk-btn:disabled { opacity: .5; cursor: not-allowed; }
</style>
