<template>
  <div class="kep">
    <div class="kep-intro">
      <i class="fa-solid fa-table-list" aria-hidden="true"></i>
      <p>
        {{ $t('m2383') }}
      </p>
    </div>

    <div class="kep-bar">
      <label class="kep-switch">
        <input type="checkbox" role="switch" :checked="entityAnswer" :disabled="!canManage || saving" @change="toggleAnswer($event.target.checked)">
        <span><b>{{ $t('m2384') }}</b><small>{{ $t('m2385') }}</small></span>
      </label>
      <div class="kep-stats">
        <span>{{ $t('m0038') }} <b>{{ allCount }}</b> {{ $t('m0562') }}</span>
        <span>{{ $t('m2386') }} <b>{{ activeCount }}</b></span>
        <span v-if="templatedCount">{{ $t('m2387') }} <b>{{ templatedCount }}</b></span>
        <span v-if="decidedCount">{{ $t('m2388') }} <b>{{ decidedCount }}</b></span>
        <span v-if="pendingDocuments">{{ $t('m2389') }} <b>{{ pendingDocuments }}</b></span>
      </div>
    </div>

    <form class="kep-alias" @submit.prevent="saveAliases(aliasDraft, null)">
      <label for="kep-alias-keys"><b>{{ $t('m2390') }}</b><small>{{ $t('m2391') }}</small></label>
      <div class="kep-alias-row">
        <input id="kep-alias-keys" v-model.trim="aliasDraft" type="text" maxlength="300" :disabled="!canManage || saving" autocomplete="off">
        <button v-if="canManage" type="submit" class="btn-secondary" :disabled="saving || aliasDraft === aliasKeys">{{ $t('m0382') }}</button>
      </div>
      <label class="kep-check">
        <input type="checkbox" :checked="typoSuggest" :disabled="!canManage || saving" @change="saveAliases(null, $event.target.checked)">
        {{ $t('m2392') }}
      </label>
    </form>

    <!-- 试一试：一个问题会整理出什么名单 -->
    <form class="kep-try" @submit.prevent="tryQuery">
      <label class="kep-sr" for="kep-try-input">{{ $t('m2393') }}</label>
      <input id="kep-try-input" v-model.trim="tryText" type="search" maxlength="100" :placeholder="$t('m2394')" autocomplete="off">
      <button type="submit" class="btn-secondary" :disabled="!tryText || trying">
        <i :class="trying ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-flask'" aria-hidden="true"></i> {{ $t('m2393') }}
      </button>
    </form>
    <div v-if="tryResult" class="kep-try-result" :class="{ miss: !tryResult.matched }" role="status" aria-live="polite">
      <template v-if="tryResult.matched">
        <b>{{ tryResult.intent === 'COUNT' ? $t('m2395') : $t('m2396') }}：</b>{{ $t('m2397') }}{{ (tryResult.usedTerms || []).join('、') }}{{ $t('m2398') }}
        <span v-if="tryResult.secondary" class="kep-tag">{{ $t('m2399') }}</span>
        <div v-for="g in tryGroups" :key="g.key" class="kep-group" :class="g.key">
          <div class="kep-group-head">{{ g.title }} <b>{{ g.items.length }}</b></div>
          <ul class="kep-names">
            <li v-for="(it, i) in g.items" :key="i" :title="it.field ? `${it.levelLabel}：${it.field}「${it.value}」` : it.levelLabel">
              {{ it.name }}<small v-if="it.location">{{ it.location }}</small><em>{{ it.levelLabel }}</em>
            </li>
          </ul>
        </div>
        <p v-if="tryResult.brandCount && tryResult.brandCount < tryResult.count" class="kep-note">{{ tryResult.count }} {{ $t('m2400') }}{{ tryResult.brandCount }} {{ $t('m2401') }}</p>
        <details class="kep-block" open>
          <summary>{{ $t('m2402') }}</summary>
          <p>{{ tryResult.direct }}</p>
        </details>
        <details class="kep-block">
          <summary>{{ $t('m2403') }}</summary>
          <p>{{ tryResult.block }}</p>
        </details>
      </template>
      <template v-else>{{ tryResult.reason }}</template>
    </div>

    <div class="kep-toolbar">
      <div class="kep-filters">
        <input v-model.trim="keyword" type="search" :placeholder="$t('m2404')" :aria-label="$t('m2405')" @keyup.enter="reload">
        <select v-model="status" :aria-label="$t('m2406')" @change="reload">
          <option value="">{{ $t('m1717') }}</option>
          <option value="ACTIVE">{{ $t('m2386') }}</option>
          <option value="DISABLED">{{ $t('m0185') }}</option>
        </select>
        <select v-model="quality" :aria-label="$t('m2407')" @change="reload">
          <option value="">{{ $t('m2408') }}</option>
          <option value="TEMPLATE">{{ $t('m2409') }}</option>
          <option value="DECIDED">{{ $t('m2410') }}</option>
        </select>
      </div>
      <div class="kep-actions">
        <template v-if="canManage && selected.size">
          <span class="kep-sel">{{ $t('m0561') }} {{ selected.size }} {{ $t('m0562') }}</span>
          <button type="button" class="btn-secondary" :disabled="saving" @click="setStatus(true)">{{ $t('m0187') }}</button>
          <button type="button" class="btn-secondary" :disabled="saving" @click="setStatus(false)">{{ $t('m1373') }}</button>
          <span class="kep-decide">
            <label class="kep-sr" for="kep-tag">{{ $t('m2411') }}</label>
            <input id="kep-tag" v-model.trim="tagText" type="text" maxlength="30" :placeholder="$t('m2412')" autocomplete="off">
            <button type="button" class="btn-secondary" :disabled="saving || !tagText" :title="$t('m2413')" @click="decide('CONFIRM')">{{ $t('m2414') }}</button>
            <button type="button" class="btn-secondary" :disabled="saving || !tagText" :title="$t('m2415')" @click="decide('EXCLUDE')">{{ $t('m2416') }}</button>
            <button type="button" class="btn-secondary" :disabled="saving || !tagText" :title="$t('m2417')" @click="decide('CLEAR')">{{ $t('m1241') }}</button>
          </span>
        </template>
        <button type="button" class="btn-secondary" :disabled="loading" @click="load"><i class="fa-solid fa-rotate" aria-hidden="true"></i> {{ $t('m0006') }}</button>
        <button v-if="canManage" type="button" class="btn-primary" :disabled="saving" @click="reextract">
          <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> {{ $t('m2418') }}
        </button>
      </div>
    </div>

    <div v-if="categoryList.length" class="kep-cats" role="group" :aria-label="$t('m2419')">
      <button
        v-for="c in categoryList"
        :key="c.name"
        type="button"
        class="kep-cat"
        :aria-pressed="keyword === c.name"
        @click="pickCategory(c.name)"
      >{{ c.name }}<span>{{ c.count }}</span></button>
    </div>

    <div v-if="!items.length && !loading" class="kep-empty">
      <i class="fa-regular fa-folder-open" aria-hidden="true"></i>
      <p v-if="allCount">{{ $t('m2420') }}</p>
      <p v-else>{{ $t('m2421') }}</p>
    </div>

    <div v-else class="kep-table-wrap" tabindex="0" role="region" aria-labelledby="kep-caption">
      <table class="kep-table">
        <caption id="kep-caption" class="kep-sr">{{ $t('m2422') }}</caption>
        <thead>
          <tr>
            <th v-if="canManage" scope="col" class="kep-col-check">
              <input type="checkbox" :checked="allOnPage" :indeterminate.prop="someOnPage" :aria-label="$t('m2423')" @change="toggleAll">
            </th>
            <th scope="col">{{ $t('m0042') }}</th>
            <th scope="col">{{ $t('m0991') }}</th>
            <th scope="col">{{ $t('m2424') }}</th>
            <th scope="col">{{ $t('m2425') }}</th>
            <th scope="col">{{ $t('m2426') }}</th>
            <th scope="col">{{ $t('m2427') }}</th>
            <th scope="col">{{ $t('m0045') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in items" :key="e.id" :class="{ off: e.status !== 'ACTIVE' }">
            <td v-if="canManage" class="kep-col-check">
              <input type="checkbox" :checked="selected.has(e.id)" :aria-label="$t('m2428', { p0: e.name })" @change="toggleOne(e.id)">
            </td>
            <th scope="row" class="kep-name">{{ e.name }}<small v-if="e.aliases?.length" class="kep-aliases">{{ e.aliases.join('、') }}</small></th>
            <td class="kep-c-cat">{{ e.category || '—' }}</td>
            <td class="kep-c-loc">{{ e.location || '—' }}</td>
            <td class="kep-tags">
              <span v-for="t in e.tags" :key="'t' + t" class="kep-chip on" :title="decidedTitle(e)">{{ $t('m0903') }} {{ t }}</span>
              <span v-for="t in e.excludedTags" :key="'x' + t" class="kep-chip no" :title="decidedTitle(e)">{{ $t('m2429') }} {{ t }}</span>
              <template v-if="!e.tags.length && !e.excludedTags.length">—</template>
            </td>
            <td class="kep-attrs" :title="otherFields(e)">
              <span v-if="Object.keys(e.templateFields || {}).length" class="kep-chip warn" :title="templateTitle(e)">{{ $t('m2430') }}</span>
              {{ otherFields(e) || '—' }}
            </td>
            <td class="kep-doc" :title="e.documentName">{{ e.documentName || '—' }}</td>
            <td><span class="kep-chip" :class="e.status === 'ACTIVE' ? 'on' : 'off'">{{ e.status === 'ACTIVE' ? $t('m2386') : $t('m0185') }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      v-if="total"
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :total-pages="totalPages"
      :size-options="[10, 20, 50]"
      :unit="$t('m0562')"
    />
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, onMounted, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import GatewayPagination from './gateway/GatewayPagination.vue'

const props = defineProps({
  kbId: { type: String, required: true },
  canManage: { type: Boolean, default: false }
})
const { showToast } = useToast()

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/entities`)
const items = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const keyword = ref('')
const status = ref('')
const quality = ref('')
const tagText = ref('')
const templatedCount = ref(0)
const decidedCount = ref(0)
const loading = ref(false)
const saving = ref(false)
const allCount = ref(0)
const activeCount = ref(0)
const pendingDocuments = ref(0)
const categories = ref({})
const entityAnswer = ref(true)
const aliasKeys = ref('')
const aliasDraft = ref('')
const typoSuggest = ref(false)
const selected = ref(new Set())
const tryText = ref('')
const trying = ref(false)
const tryResult = ref(null)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
const categoryList = computed(() => Object.entries(categories.value).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 24))
const allOnPage = computed(() => items.value.length > 0 && items.value.every(e => selected.value.has(e.id)))
const someOnPage = computed(() => !allOnPage.value && items.value.some(e => selected.value.has(e.id)))

const tryGroups = computed(() => {
  const r = tryResult.value
  if (!r?.matched) return []
  return [
    { key: 'confirmed', title: t('m0806'), items: r.confirmed || [] },
    { key: 'possible', title: t('m2431'), items: r.possible || [] },
    { key: 'excluded', title: t('m0808'), items: r.excluded || [] }
  ].filter(g => g.items.length)
})

function decidedTitle(e) {
  return e.decidedBy ? `${e.decidedBy} · ${(e.decidedAt || '').replace('T', ' ').slice(0, 16)}` : t('m2432')
}

function templateTitle(e) {
  return Object.entries(e.templateFields || {}).map(([k, n]) => t('m2433', { p0: k, p1: n - 1 })).join('；')
}

const LOCATION_KEYS = [t('m2424'), t('m2434'), t('m2435'), t('m2436'), t('m0991'), t('m0309'), t('m0082')]
function otherFields(e) {
  return Object.entries(e.attributes || {})
    .filter(([k]) => !LOCATION_KEYS.includes(k))
    .map(([k, v]) => `${k}：${v}`)
    .join('；')
}

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ page: page.value, size: pageSize.value })
    if (keyword.value) params.set('keyword', keyword.value)
    if (status.value) params.set('status', status.value)
    if (quality.value) params.set('quality', quality.value)
    const res = await http.get(`${base.value}?${params}`)
    if (!res.success) {
      showToast(res.message || t('m2437'), 'error')
      return
    }
    const d = res.data || {}
    items.value = d.items || []
    total.value = d.total || 0
    allCount.value = d.allCount || 0
    activeCount.value = d.activeCount || 0
    pendingDocuments.value = d.pendingDocuments || 0
    templatedCount.value = d.templatedCount || 0
    decidedCount.value = d.decidedCount || 0
    categories.value = d.categories || {}
    entityAnswer.value = d.entityAnswer !== false
    // 正在改的内容不覆盖
    if (aliasDraft.value === aliasKeys.value) aliasDraft.value = d.aliasKeys || ''
    aliasKeys.value = d.aliasKeys || ''
    typoSuggest.value = !!d.typoSuggest
  } finally {
    loading.value = false
  }
}

function reload() {
  if (page.value !== 1) page.value = 1
  else load()
}

watch([page, pageSize], load)

function pickCategory(name) {
  keyword.value = keyword.value === name ? '' : name
  reload()
}

function toggleOne(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}

function toggleAll() {
  const s = new Set(selected.value)
  if (allOnPage.value) items.value.forEach(e => s.delete(e.id))
  else items.value.forEach(e => s.add(e.id))
  selected.value = s
}

async function decide(action) {
  if (!tagText.value || !selected.value.size) return
  saving.value = true
  try {
    const res = await http.post(`${base.value}/decide`, { ids: [...selected.value], tag: tagText.value, action })
    if (res.success) {
      const verb = { CONFIRM: t('m2414'), EXCLUDE: t('m2416'), CLEAR: t('m1241') }[action]
      showToast(t('m2438', { p0: res.data?.updated ?? 0, p1: verb, p2: tagText.value }), 'success', 2600)
      selected.value = new Set()
      await load()
      if (tryResult.value && tryText.value) await tryQuery()
    } else {
      showToast(res.message || t('m0946'), 'error')
    }
  } finally {
    saving.value = false
  }
}

async function setStatus(enabled) {
  saving.value = true
  try {
    const res = await http.post(`${base.value}/status`, { ids: [...selected.value], enabled })
    if (res.success) {
      showToast(t('m2439', { p0: enabled ? t('m0187') : t('m1373'), p1: res.data?.updated ?? 0 }), 'success')
      selected.value = new Set()
      await load()
    } else {
      showToast(res.message || t('m0946'), 'error')
    }
  } finally {
    saving.value = false
  }
}

async function toggleAnswer(enabled) {
  saving.value = true
  try {
    const res = await http.put(`${base.value}/answer`, { enabled })
    if (res.success) {
      entityAnswer.value = enabled
      showToast(enabled ? t('m2440') : t('m2441'), 'success')
    } else {
      showToast(res.message || t('m0181'), 'error')
    }
  } finally {
    saving.value = false
  }
}

async function saveAliases(keys, typo) {
  saving.value = true
  try {
    const res = await http.put(`${base.value}/aliases`, { aliasKeys: keys, typoSuggest: typo })
    if (!res.success) {
      showToast(res.message || t('m0181'), 'error')
      return
    }
    if (keys !== null) aliasDraft.value = aliasKeys.value = res.data.aliasKeys
    typoSuggest.value = res.data.typoSuggest
    showToast(t('m1528'), 'success')
    if (keys !== null) await load()
  } finally {
    saving.value = false
  }
}

async function reextract() {
  saving.value = true
  try {
    const res = await http.post(`${base.value}/reextract`)
    if (res.success) {
      showToast(t('m2442', { p0: res.data?.documents ?? 0 }), 'success', 3000)
      setTimeout(load, 3000)
    } else {
      showToast(res.message || t('m2443'), 'error')
    }
  } finally {
    saving.value = false
  }
}

async function tryQuery() {
  if (!tryText.value || trying.value) return
  trying.value = true
  try {
    const res = await http.post(`${base.value}/preview`, { query: tryText.value })
    tryResult.value = res.success ? res.data : { matched: false, reason: res.message || t('m2444') }
  } finally {
    trying.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.kep { display: flex; flex-direction: column; gap: 12px; }
.kep-intro { display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: 12px; background: var(--bg-input, rgba(148, 163, 184, .1)); font-size: 12.5px; line-height: 1.7; color: var(--text-secondary, var(--text-muted)); }
.kep-intro i { color: var(--accent-blue, #3b82f6); margin-top: 4px; }
.kep-intro p { margin: 0; }
.kep-bar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.kep-switch { flex: 1 1 320px; display: flex; gap: 12px; align-items: flex-start; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; }
.kep-switch b { display: block; font-size: 13px; }
.kep-switch small { display: block; font-size: 11.5px; color: var(--text-muted); margin-top: 2px; }
.kep-switch input { appearance: none; flex-shrink: 0; width: 32px; height: 18px; margin-top: 1px; border-radius: 999px; background: #cbd5e1; position: relative; cursor: inherit; transition: background .2s; }
.kep-switch input::before { content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: translate .2s; }
.kep-switch input:checked { background: var(--accent-blue, #3b82f6); }
.kep-switch input:checked::before { translate: 14px 0; }
.kep-switch input:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kep-stats { display: flex; gap: 14px; font-size: 12.5px; color: var(--text-muted); }
.kep-stats b { color: var(--text-primary, inherit); font-variant-numeric: tabular-nums; }
.kep-alias { display: flex; flex-direction: column; gap: 8px; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 12px; font-size: 13px; }
.kep-alias small { margin-left: 8px; color: var(--text-muted); font-size: 11.5px; }
.kep-alias-row { display: flex; gap: 8px; }
.kep-alias-row input { flex: 1; min-width: 0; padding: 7px 10px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.kep-check { display: flex; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; }
.kep-aliases { display: block; max-width: 220px; margin-top: 2px; font-weight: 400; font-size: 11.5px; color: var(--text-muted); }
.kep-try { display: flex; gap: 8px; }
.kep-try input, .kep-filters input, .kep-filters select { padding: 7px 10px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); min-width: 0; }
.kep-try input { flex: 1; }
.kep-try-result { padding: 10px 14px; border-radius: 12px; background: rgba(16, 185, 129, .08); font-size: 13px; line-height: 1.6; }
.kep-try-result.miss { background: var(--bg-input, rgba(148, 163, 184, .1)); color: var(--text-muted); }
.kep-tag { margin-left: 6px; padding: 1px 7px; border-radius: 999px; font-size: 11px; background: rgba(245, 158, 11, .15); color: #b45309; }
.kep-names { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.kep-names li { padding: 3px 9px; border-radius: 8px; background: var(--bg-card, #fff); border: 1px solid var(--border-color); font-size: 12.5px; }
.kep-names small { margin-left: 6px; color: var(--text-muted); }
.kep-names em { margin-left: 6px; font-style: normal; font-size: 11px; color: var(--text-muted); }
.kep-group { margin-top: 10px; }
.kep-group-head { font-size: 12px; color: var(--text-secondary, var(--text-muted)); }
.kep-group-head b { font-variant-numeric: tabular-nums; }
.kep-group.confirmed .kep-group-head { color: #047857; }
.kep-group.possible .kep-group-head { color: #b45309; }
.kep-group.excluded .kep-group-head { color: var(--text-muted); }
.kep-note { margin: 6px 0 0; font-size: 12px; color: var(--text-muted); }
.kep-decide { display: inline-flex; gap: 6px; align-items: center; padding-left: 8px; border-left: 1px solid var(--border-color); }
.kep-decide input { width: 120px; padding: 6px 9px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.kep-tags { white-space: nowrap; }
.kep-tags .kep-chip + .kep-chip { margin-left: 4px; }
.kep-chip.no { background: rgba(225, 29, 72, .1); color: #be123c; }
.kep-chip.warn { margin-right: 6px; background: rgba(245, 158, 11, .15); color: #b45309; }
.kep-block { margin-top: 8px; font-size: 12px; color: var(--text-secondary, var(--text-muted)); }
.kep-block summary { cursor: pointer; color: var(--accent-blue, #3b82f6); }
.kep-block p { margin: 6px 0 0; line-height: 1.7; white-space: pre-wrap; }
.kep-toolbar { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.kep-filters, .kep-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.kep-filters input { width: 240px; }
.kep-sel { font-size: 12.5px; color: var(--text-muted); }
.kep-cats { display: flex; flex-wrap: wrap; gap: 6px; }
.kep-cat { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border: 1px solid var(--border-color); border-radius: 999px; background: transparent; color: var(--text-secondary, var(--text-muted)); font-size: 12px; cursor: pointer; }
.kep-cat span { font-variant-numeric: tabular-nums; color: var(--text-muted); }
.kep-cat[aria-pressed="true"] { border-color: var(--accent-blue, #3b82f6); color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .07); }
.kep-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 20px; border: 1px dashed var(--border-color); border-radius: 12px; color: var(--text-muted); text-align: center; font-size: 13px; }
.kep-empty i { font-size: 26px; opacity: .5; }
.kep-empty p { margin: 0; max-width: 40em; }
.kep-table-wrap { overflow: auto; max-block-size: min(560px, 70vh); border: 1px solid var(--border-color); border-radius: 12px; container-type: inline-size; }
.kep-table-wrap:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kep-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13px; }
.kep-table thead { position: sticky; inset-block-start: 0; z-index: 1; }
.kep-table thead th { background: var(--bg-input, #f1f5f9); color: var(--text-muted); font-weight: 600; font-size: 12px; text-align: start; padding: 9px 12px; white-space: nowrap; }
.kep-table td, .kep-table tbody th { padding: 9px 12px; border-top: 1px solid var(--border-color); text-align: start; vertical-align: top; }
.kep-table tbody th { font-weight: 600; background: var(--bg-card, #fff); }
.kep-table tr.off td, .kep-table tr.off th { opacity: .55; }
.kep-col-check { width: 36px; }
.kep-attrs, .kep-doc { max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary, var(--text-muted)); }
.kep-chip { display: inline-block; padding: 1px 8px; border-radius: 999px; font-size: 11.5px; white-space: nowrap; }
.kep-chip.on { background: rgba(16, 185, 129, .12); color: #047857; }
.kep-chip.off { background: rgba(148, 163, 184, .18); color: var(--text-muted); }
.kep-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@container (width < 640px) {
  .kep-table, .kep-table thead, .kep-table tbody, .kep-table tr, .kep-table th, .kep-table td { display: block; }
  .kep-table thead { display: none; }
  .kep-table tr { padding: 8px 0; border-top: 1px solid var(--border-color); }
  .kep-table td, .kep-table tbody th { border: none; padding: 3px 12px; }
  .kep-c-cat::before { content: "分类："; color: var(--text-muted); }
  .kep-c-loc::before { content: "位置："; color: var(--text-muted); }
  .kep-attrs, .kep-doc { max-width: none; white-space: normal; }
}
</style>
