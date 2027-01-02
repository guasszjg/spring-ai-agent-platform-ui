<template>
  <dialog ref="dialog" class="wv" aria-labelledby="wv-title" closedby="any">
    <header class="wv-head">
      <h2 id="wv-title">{{ $t('m5201') }}</h2>
      <button type="button" class="wv-x" :aria-label="$t('m0381')" @click="dialog.close()"><i class="fa-solid fa-xmark"></i></button>
    </header>

    <section class="wv-status" :class="{ live: online }">
      <span class="wv-dot" aria-hidden="true"></span>
      <div class="wv-status-text">
        <b>{{ online ? $t('m5202', { p0: release.version }) : release.state === 'OFFLINE' ? $t('m5007') : $t('m4252') }}</b>
        <span>{{ online ? (current?.note || $t('m5203')) + $t('m5204') : $t('m5205') }}</span>
      </div>
      <button v-if="online && !archived" type="button" class="wv-btn" :disabled="busy" @click="ask('offline')">{{ $t('m5206') }}</button>
    </section>
    <div v-if="online && canary" class="wv-canary">
      <span><i class="fa-solid fa-flask" aria-hidden="true"></i> {{ $t('m5207') }}{{ canary.version }} {{ $t('m5208') }} {{ canary.percent }}{{ $t('m5209') }}{{ canary.channels.length ? '（' + canary.channels.map(c => CHANNELS[c]).join('、') + '）' : '' }}</span>
      <button type="button" class="wv-btn" :disabled="busy" @click="stopCanary">{{ $t('m5210') }}</button>
      <button type="button" class="wv-btn primary" :disabled="busy" @click="promote">{{ $t('m5211') }}</button>
    </div>
    <form v-if="pending?.type === 'offline'" class="wv-confirm wv-confirm-top" @submit.prevent="confirm">
      <span>{{ $t('m5212') }}</span>
      <input v-model.trim="reason" type="text" maxlength="200" autocomplete="off" :placeholder="$t('m5213')" :aria-label="$t('m5214')">
      <button type="button" class="wv-btn" @click="pending = null">{{ $t('m0175') }}</button>
      <button type="submit" class="wv-btn danger" :disabled="busy">{{ $t('m5215') }}</button>
    </form>

    <div class="wv-bar">
      <div class="wv-tabs" role="tablist" :aria-label="$t('m5216')">
        <button type="button" role="tab" :aria-selected="tab === 'versions'" :class="{ active: tab === 'versions' }" @click="switchTab('versions')">{{ $t('m4526') }} <em>{{ versions.length }}</em></button>
        <button type="button" role="tab" :aria-selected="tab === 'diff'" :class="{ active: tab === 'diff' }" @click="compare()">{{ $t('m0343') }}</button>
        <button type="button" role="tab" :aria-selected="tab === 'logs'" :class="{ active: tab === 'logs' }" @click="switchTab('logs')">{{ $t('m5217') }} <em>{{ releases.length }}</em></button>
      </div>
      <label v-if="tab === 'versions'" class="wv-search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input v-model="query" type="search" autocomplete="off" :placeholder="$t('m5218')" :aria-label="$t('m5219')" @keydown.enter.prevent>
      </label>
    </div>
    <p v-if="error" class="wv-error" role="alert">{{ error }}</p>

    <div class="wv-body">
      <WorkflowDiffPanel v-if="tab === 'diff'" :workflow-id="workflowId" :versions="versions" :start="diffStart" />
      <table v-else-if="tab === 'versions'" class="wv-table">
        <thead><tr><th scope="col">{{ $t('m4526') }}</th><th scope="col">{{ $t('m0085') }}</th><th scope="col">{{ $t('m5220') }}</th><th scope="col" class="end">{{ $t('m1475') }}</th></tr></thead>
        <tbody>
          <template v-for="v in paged" :key="v.id">
            <tr :class="{ live: v.online }">
              <td class="num">v{{ v.version }} <span v-if="v.online" class="wv-tag">{{ $t('m5221') }}</span></td>
              <td class="note" :title="v.note">{{ v.note || '—' }}</td>
              <td class="who"><span>{{ v.publishedByName }}</span><small>{{ formatTime(v.publishedAt) }}</small></td>
              <td class="end">
                <template v-if="!v.online && !archived">
                  <button type="button" class="wv-link" :disabled="busy" @click="ask('online', v)">{{ online ? $t('m5222') : $t('m5223') }}</button>
                  <button v-if="online" type="button" class="wv-link" :disabled="busy" @click="ask('canary', v)">{{ $t('m5224') }}</button>
                  <button type="button" class="wv-link danger" :disabled="busy" @click="ask('delete', v)">{{ $t('m0327') }}</button>
                </template>
                <button type="button" class="wv-link" @click="compare(v)">{{ $t('m0343') }}</button>
              </td>
            </tr>
            <tr v-if="pending?.version?.id === v.id" class="wv-confirm-row">
              <td colspan="4">
                <form class="wv-confirm" @submit.prevent="confirm">
                  <template v-if="pending.type === 'online'">
                    <span>{{ $t('m5225') }}{{ v.version }} {{ $t('m5226') }}</span>
                    <input v-model.trim="reason" type="text" maxlength="200" autocomplete="off" :placeholder="$t('m5227')" :aria-label="$t('m5228')">
                  </template>
                  <template v-else-if="pending.type === 'canary'">
                    <label class="wv-inline">{{ $t('m5229') }}{{ v.version }} <input v-model.number="percent" class="wv-num" type="number" min="1" max="99" required> {{ $t('m5209') }}</label>
                    <fieldset class="wv-channels">
                      <legend>{{ $t('m5230') }}</legend>
                      <label v-for="(label, key) in CHANNELS" :key="key"><input v-model="channels" type="checkbox" :value="key"> {{ label }}</label>
                    </fieldset>
                  </template>
                  <span v-else class="grow">{{ $t('m5231') }}{{ v.version }}{{ $t('m5232') }}</span>
                  <button type="button" class="wv-btn" @click="pending = null">{{ $t('m0175') }}</button>
                  <button type="submit" class="wv-btn" :class="pending.type === 'delete' ? 'danger' : 'primary'" :disabled="busy">{{ { delete: $t('m0531'), canary: $t('m5233'), online: $t('m5234') }[pending.type] }}</button>
                </form>
              </td>
            </tr>
          </template>
          <tr v-if="!paged.length"><td colspan="4" class="wv-empty">{{ versions.length ? $t('m5235') : $t('m5236') }}</td></tr>
        </tbody>
      </table>

      <table v-else class="wv-table">
        <thead><tr><th scope="col">{{ $t('m2470') }}</th><th scope="col">{{ $t('m4917') }}</th><th scope="col">{{ $t('m5237') }}</th><th scope="col">{{ $t('m2969') }}</th></tr></thead>
        <tbody>
          <tr v-for="(log, i) in paged" :key="i">
            <td class="num plain">{{ formatTime(log.at) }}</td>
            <td>{{ log.actorName }}</td>
            <td>{{ ACTIONS[log.action] }}{{ log.fromVersion ? ` v${log.fromVersion}` : '' }}{{ log.toVersion ? ` → v${log.toVersion}` : '' }}</td>
            <td class="note" :title="log.reason">{{ log.reason || '—' }}</td>
          </tr>
          <tr v-if="!paged.length"><td colspan="4" class="wv-empty">{{ $t('m5238') }}</td></tr>
        </tbody>
      </table>
    </div>

    <footer v-if="tab !== 'diff'" class="wv-pager">
      <span>{{ $t('m0038') }} {{ rows.length }} {{ $t('m0562') }}</span>
      <select v-model.number="size" :aria-label="$t('m3359')"><option v-for="n in [10, 20, 50]" :key="n" :value="n">{{ n }} {{ $t('m1425') }}</option></select>
      <button type="button" class="wv-btn" :disabled="page <= 1" @click="page--">{{ $t('m0242') }}</button>
      <span>{{ page }} / {{ pages }}</span>
      <button type="button" class="wv-btn" :disabled="page >= pages" @click="page++">{{ $t('m0245') }}</button>
    </footer>
  </dialog>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, ref, watch } from 'vue'
import { http } from '../api/http'
import WorkflowDiffPanel from './WorkflowDiffPanel.vue'

const props = defineProps({
  workflowId: { type: String, required: true },
  release: { type: Object, required: true },
  archived: Boolean
})
const emit = defineEmits(['changed'])

const diffStart = ref({ from: '', to: '' })
// 从线上版本（没上线就用上一版）对比到选中的版本；没选版本时对比到草稿
function compare(version) {
  const live = current.value || versions.value[0]
  diffStart.value = version
    ? { from: live && live.id !== version.id ? live.id : (versions.value.find(v => v.version < version.version)?.id || ''), to: version.id }
    : { from: live?.id || '', to: '' }
  switchTab('diff')
}
const ACTIONS = { get ONLINE() { return t('m5223') }, get SWITCH() { return t('m5222') }, get OFFLINE() { return t('m5206') }, get CANARY() { return t('m5233') }, get CANARY_OFF() { return t('m5210') } }
const CHANNELS = { get api() { return t('m2865') }, get share() { return t('m2866') }, get im() { return t('m5239') } }
const canary = ref(null)
const percent = ref(10)
const channels = ref([])
const dialog = ref(null)
const tab = ref('versions')
const versions = ref([])
const releases = ref([])
const query = ref('')
const page = ref(1)
const size = ref(10)
const pending = ref(null)
const reason = ref('')
const error = ref('')
const busy = ref(false)

const online = computed(() => props.release.state === 'ONLINE')
const current = computed(() => versions.value.find(v => v.online))
const rows = computed(() => {
  if (tab.value === 'logs') return releases.value
  const q = query.value.trim().toLowerCase()
  return q ? versions.value.filter(v => `v${v.version} ${v.note || ''} ${v.publishedByName || ''}`.toLowerCase().includes(q)) : versions.value
})
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / size.value)))
const paged = computed(() => rows.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([query, size], () => { page.value = 1; pending.value = null })
watch(pages, n => { if (page.value > n) page.value = n })

function formatTime(value) {
  return value ? String(value).replace('T', ' ').slice(0, 16) : ''
}

function switchTab(next) {
  tab.value = next
  page.value = 1
  pending.value = null
}

function ask(type, version) {
  reason.value = ''
  percent.value = 10
  channels.value = []
  error.value = ''
  pending.value = { type, version }
}

async function load() {
  const [v, l, r] = await Promise.all([
    http.get(`/api/workflows/${props.workflowId}/versions`),
    http.get(`/api/workflows/${props.workflowId}/releases`),
    http.get(`/api/workflows/${props.workflowId}/release-rules`)
  ])
  canary.value = r.data?.canary || null
  const failed = [v, l].find(r => !r.success)
  if (failed) error.value = failed.message || t('m1570')
  versions.value = v.data || []
  releases.value = l.data || []
}

async function setCanary(body) {
  busy.value = true
  error.value = ''
  const res = await http.put(`/api/workflows/${props.workflowId}/release-rules/canary`, body)
  if (!res.success) error.value = res.message || t('m0946')
  pending.value = null
  await load()
  busy.value = false
}

function stopCanary() {
  setCanary({ versionId: null, percent: 0, channels: [] })
}

function promote() {
  const version = versions.value.find(v => v.id === canary.value.versionId)
  if (version) {
    tab.value = 'versions'
    query.value = `v${version.version}`
    nextTick(() => ask('online', version))
  }
}

async function confirm() {
  const { type, version } = pending.value
  if (type === 'canary') {
    await setCanary({ versionId: version.id, percent: percent.value, channels: channels.value })
    return
  }
  const base = `/api/workflows/${props.workflowId}`
  busy.value = true
  error.value = ''
  const res = type === 'online'
    ? await http.put(`${base}/online`, { versionId: version.id, revision: props.release.revision, reason: reason.value })
    : type === 'offline'
      ? await http.post(`${base}/offline`, { revision: props.release.revision, reason: reason.value })
      : await http.del(`${base}/versions/${version.id}`)
  if (!res.success) error.value = res.message || t('m0946')
  // 删除和失败后都取一次最新状态（别人可能刚改过上线版本）
  const latest = res.success && type !== 'delete' ? res : await http.get(base)
  if (latest.success) emit('changed', latest.data)
  pending.value = null
  await load()
  busy.value = false
}

function open() {
  tab.value = 'versions'
  query.value = ''
  page.value = 1
  pending.value = null
  error.value = ''
  dialog.value.showModal()
  load()
}

defineExpose({ open })
</script>

<style scoped>
.wv {
  margin: auto;
  width: min(820px, 94vw);
  height: min(640px, 90dvh);
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: 16px;
  background: var(--bg-panel);
  color: var(--text-primary);
  box-shadow: var(--shadow-card);
  overscroll-behavior: contain;
}
.wv[open] { display: flex; flex-direction: column; }
.wv::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.wv-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 12px; }
.wv-head h2 { margin: 0; font-size: 16px; }
.wv-x { width: 30px; height: 30px; border: 0; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.wv-x:hover { background: var(--surface-subtle); color: var(--text-primary); }
.wv-status {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 20px;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-input);
}
.wv-status.live { border-color: color-mix(in srgb, var(--accent-emerald) 35%, transparent); background: color-mix(in srgb, var(--accent-emerald) 8%, transparent); }
.wv-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--text-muted); flex-shrink: 0; }
.wv-status.live .wv-dot { background: var(--accent-emerald); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent-emerald) 20%, transparent); }
.wv-status-text { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.wv-status-text b { font-size: 14px; }
.wv-status-text span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--text-muted); }
.wv-canary { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 20px 0; padding: 8px 12px; border: 1px solid color-mix(in srgb, var(--accent-amber) 40%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--accent-amber) 9%, transparent); font-size: 12.5px; }
.wv-canary span { flex: 1; min-width: 200px; }
.wv-inline { display: inline-flex; align-items: center; gap: 6px; }
.wv-confirm input.wv-num { flex: 0 0 68px; min-width: 0; }
.wv-channels { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: 10px; margin: 0; padding: 0; border: 0; }
.wv-channels legend { float: left; margin-right: 8px; padding: 0; color: var(--text-muted); }
.wv-channels label { display: inline-flex; align-items: center; gap: 4px; }
.wv-confirm .wv-channels input { flex: none; min-width: 0; width: auto; height: auto; }
.wv-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 20px 8px; border-bottom: 1px solid var(--border-color); }
.wv-tabs { display: inline-flex; gap: 4px; padding: 3px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); }
.wv-tabs button { border: 0; border-radius: 7px; padding: 5px 14px; background: transparent; color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
.wv-tabs button.active { background: var(--bg-card); color: var(--accent-blue); box-shadow: 0 1px 4px rgba(15, 23, 42, .14); }
.wv-tabs em { margin-left: 4px; font-style: normal; font-size: 11px; font-weight: 500; color: var(--text-muted); }
.wv-search { display: flex; align-items: center; gap: 8px; width: 240px; height: 32px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 9px; background: var(--bg-input); color: var(--text-muted); }
.wv-search:focus-within { border-color: var(--accent-blue); }
.wv-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font-size: 12.5px; }
.wv-error { margin: 8px 20px 0; padding: 8px 12px; border-radius: 8px; background: rgba(244, 63, 94, .12); color: var(--accent-rose); font-size: 12.5px; }
.wv-body { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 0 20px; }
.wv-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.wv-table th { position: sticky; top: 0; z-index: 1; padding: 9px 10px; text-align: left; font-size: 12px; font-weight: 600; color: var(--text-muted); background: var(--bg-panel); border-bottom: 1px solid var(--border-color); white-space: nowrap; }
.wv-table td { padding: 8px 10px; border-bottom: 1px solid var(--border-color); vertical-align: middle; }
.wv-table tr.live td { background: color-mix(in srgb, var(--accent-emerald) 6%, transparent); }
.wv-table .end { text-align: right; white-space: nowrap; }
.wv-table .num { white-space: nowrap; font-weight: 700; font-variant-numeric: tabular-nums; }
.wv-table .num.plain { font-weight: 400; }
.wv-table .note { max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary); }
.wv-table .who { white-space: nowrap; }
.wv-table .who span { display: block; }
.wv-table .who small { font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.wv-tag { margin-left: 4px; padding: 1px 7px; border-radius: 999px; background: color-mix(in srgb, var(--accent-emerald) 18%, transparent); color: var(--accent-emerald); font-size: 11px; font-weight: 600; }
.wv-muted { color: var(--text-muted); }
.wv-empty { padding: 48px 0 !important; text-align: center; color: var(--text-muted); border-bottom: 0 !important; }
.wv-link { border: 0; border-radius: 6px; padding: 4px 9px; background: transparent; color: var(--accent-blue); font-size: 12.5px; cursor: pointer; }
.wv-link:hover:not(:disabled) { background: rgba(59, 130, 246, .1); }
.wv-link.danger { color: var(--accent-rose); }
.wv-link.danger:hover:not(:disabled) { background: rgba(244, 63, 94, .1); }
.wv-confirm-row td { background: var(--bg-input); }
.wv-confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12.5px; }
.wv-confirm input { flex: 1; min-width: 180px; height: 30px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; }
.wv-confirm .grow { flex: 1; }
.wv-confirm-top { margin: 8px 20px 0; padding: 8px 12px; border: 1px solid var(--border-color); border-radius: 10px; }
.wv-btn { border: 1px solid var(--border-color); border-radius: 8px; padding: 5px 12px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.wv-btn:hover:not(:disabled) { border-color: var(--border-hover); }
.wv-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.wv-btn.danger { border-color: transparent; background: var(--accent-rose); color: #fff; }
.wv button:disabled { opacity: .5; cursor: not-allowed; }
.wv button:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wv-pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 10px 20px; border-top: 1px solid var(--border-color); font-size: 12.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.wv-pager > span:first-child { margin-right: auto; }
.wv-pager select { height: 28px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font-size: 12.5px; }
</style>
