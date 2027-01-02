<template>
  <div class="kci">
    <!-- 最近一次生成任务 -->
    <div v-if="job" class="kci-job" :class="'is-' + job.status.toLowerCase()">
      <i :class="jobIcon"></i>
      <div class="kci-job-text">
        <strong>{{ jobTitle }}</strong>
        <span class="kci-muted">
          {{ job.providerName }} / {{ job.model }} {{ $t('m1549') }} {{ job.doneUnits }} / {{ job.totalUnits }} {{ $t('m2244') }} {{ job.generated }} {{ $t('m2245') }}
          <template v-if="job.failedUnits"> {{ $t('m1551') }} {{ job.failedUnits }} {{ $t('m0566') }}</template>
        </span>
        <span v-if="job.errorMessage" class="kci-job-msg">{{ job.errorMessage }}</span>
      </div>
      <div v-if="active" class="kci-progress"><span :style="{ width: percent + '%' }"></span></div>
      <button v-if="active && canManage" type="button" class="btn-secondary kci-btn" :disabled="busy" @click="cancelJob">{{ $t('m0325') }}</button>
    </div>

    <div class="kci-toolbar">
      <div class="kci-tabs">
        <button v-for="s in STATUSES" :key="s.value" type="button" :class="{ active: status === s.value }" @click="status = s.value">
          {{ s.label }}
        </button>
      </div>
      <span class="kci-muted">{{ total }} {{ $t('m1875') }}</span>
      <button v-if="status === 'PENDING' && canManage && total > 0" type="button" class="btn-create-agent kci-btn kci-right"
              :disabled="busy" @click="approveAll">
        <i class="fa-solid fa-check-double"></i><span>{{ $t('m1580') }}</span>
      </button>
    </div>

    <div v-if="loading" class="kci-empty"><i class="fa-solid fa-spinner fa-spin"></i></div>
    <div v-else-if="!rows.length" class="kci-empty">
      <i class="fa-solid fa-layer-group"></i>
      <p>{{ status === 'PENDING' ? $t('m2246') : $t('m1555') }}</p>
    </div>

    <div v-else class="kci-list">
      <div v-for="row in rows" :key="row.chunkId" class="kci-card" :class="{ 'is-changed': row.sourceChanged }">
        <div class="kci-src">
          <div class="kci-meta">
            <span v-if="row.documentName" class="kci-doc" :title="row.documentName"><i class="fa-regular fa-file-lines"></i> {{ row.documentName }}</span>
            <span v-if="row.chunkIndex != null" class="kci-muted">#{{ row.chunkIndex }}</span>
            <span v-if="row.contextTitle" class="kci-muted kci-ctx" :title="row.contextTitle">{{ row.contextTitle }}</span>
          </div>
          <template v-if="!row.missing">
            <div class="kci-content" :class="{ expanded: expanded.has(row.chunkId) }">{{ row.content }}</div>
            <button v-if="row.content && row.content.length > 160" type="button" class="kci-link" @click="toggle(row.chunkId)">
              {{ expanded.has(row.chunkId) ? $t('m0607') : $t('m2247') }}
            </button>
            <div v-if="status === 'PENDING' && row.approved?.length" class="kci-approved">
              <span class="kci-muted">{{ $t('m2248') }}</span>
              <span v-for="a in row.approved" :key="a" class="kci-chip">{{ a }}</span>
            </div>
            <p v-if="row.sourceChanged" class="kci-warn">
              <i class="fa-solid fa-circle-exclamation"></i> {{ $t('m2249') }}
            </p>
          </template>
          <p v-else class="kci-warn">{{ $t('m2250') }}</p>
        </div>

        <div class="kci-cands">
          <div v-for="c in row.candidates" :key="c.id" class="kci-cand">
            <input v-if="status === 'PENDING' && canManage" v-model="edits[c.id]" class="kci-input" maxlength="200">
            <span v-else class="kci-text">{{ c.text }}</span>
            <template v-if="status === 'PENDING' && canManage">
              <button type="button" class="kci-icon is-ok" :title="$t('m0321')" :disabled="busy || row.missing" @click="approve([c])">
                <i class="fa-solid fa-check"></i>
              </button>
              <button type="button" class="kci-icon is-no" :title="$t('m1560')" :disabled="busy" @click="discard([c.id])">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </template>
            <button v-else-if="status === 'APPROVED' && canManage" type="button" class="kci-link is-muted" :disabled="busy"
                    :title="$t('m2251')" @click="revoke([c.id])">{{ $t('m1241') }}</button>
            <span v-if="c.note && status !== 'APPROVED'" class="kci-note">{{ c.note }}</span>
          </div>
          <div v-if="status === 'PENDING' && canManage && row.candidates.length > 1" class="kci-card-actions">
            <button type="button" class="kci-link" :disabled="busy || row.missing" @click="approve(row.candidates)">{{ $t('m2252') }}</button>
            <button type="button" class="kci-link is-muted" :disabled="busy" @click="discard(row.candidates.map(c => c.id))">{{ $t('m1562') }}</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="total > size" class="kci-pager">
      <button type="button" class="btn-secondary kci-btn" :disabled="page <= 1" @click="page--">{{ $t('m0242') }}</button>
      <span class="kci-muted">{{ $t('m0243') }} {{ page }} / {{ Math.ceil(total / size) }} {{ $t('m0244') }}</span>
      <button type="button" class="btn-secondary kci-btn" :disabled="page >= Math.ceil(total / size)" @click="page++">{{ $t('m0245') }}</button>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { confirmDialog, promptDialog } from '../composables/useConfirm'

const props = defineProps({
  kbId: { type: String, required: true },
  canManage: { type: Boolean, default: false }
})
const emit = defineEmits(['changed'])
const { showToast } = useToast()

const STATUSES = [
  { value: 'PENDING', get label() { return t('m1563') } },
  { value: 'APPROVED', get label() { return t('m1564') } },
  { value: 'DISCARDED', get label() { return t('m1565') } }
]
const status = ref('PENDING')
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = 10
const loading = ref(false)
const busy = ref(false)
const job = ref(null)
const edits = reactive({})
const expanded = ref(new Set())
let timer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/chunk-index`)
const active = computed(() => job.value && ['QUEUED', 'RUNNING'].includes(job.value.status))
const percent = computed(() => job.value?.totalUnits ? Math.round(job.value.doneUnits * 100 / job.value.totalUnits) : 0)
const jobTitle = computed(() => ({
  QUEUED: t('m0411'), RUNNING: t('m1566', { p0: percent.value }), DONE: t('m1567'), FAILED: t('m1568'), CANCELLED: t('m1569')
}[job.value?.status] || ''))
const jobIcon = computed(() => active.value ? 'fa-solid fa-spinner fa-spin'
  : job.value?.status === 'DONE' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation')

function toggle(id) {
  const s = new Set(expanded.value)
  s.has(id) ? s.delete(id) : s.add(id)
  expanded.value = s
}

async function loadJob() {
  clearTimeout(timer)
  const res = await http.get(`${base.value}/jobs`)
  if (!res.success) return
  const wasActive = active.value
  job.value = (res.data || [])[0] || null
  if (active.value) {
    timer = setTimeout(loadJob, 4000)
    if (status.value === 'PENDING') loadRows(true)
  } else if (wasActive) {
    loadRows()
    emit('changed')
  }
}

async function loadRows(silent = false) {
  if (!silent) loading.value = true
  const res = await http.get(`${base.value}/review`, { status: status.value, page: page.value, size })
  loading.value = false
  if (!res.success) {
    showToast(res.message || t('m1570'), 'error')
    return
  }
  rows.value = res.data?.records || []
  total.value = res.data?.total || 0
  for (const r of rows.value) {
    for (const c of r.candidates) {
      if (!(c.id in edits)) edits[c.id] = c.text
    }
  }
}

function report(data, verb) {
  if (data?.approved) showToast(t('m2253', { p0: verb, p1: data.approved }), 'success')
  const skipped = data?.skipped || []
  if (skipped.length) showToast(t('m1571', { p0: skipped.length, p1: skipped[0].text, p2: skipped[0].reason }), 'warning', 6000)
}

async function approve(list) {
  busy.value = true
  const res = await http.post(`${base.value}/approve`, {
    items: list.map(c => ({ id: c.id, text: (edits[c.id] || c.text).trim() }))
  })
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m1576'), 'error')
    return
  }
  report(res.data, t('m0321'))
  await loadRows(true)
  emit('changed')
}

async function approveAll() {
  const r = await confirmDialog({
    title: t('m2254', { p0: total.value }),
    message: t('m2255'),
    confirmText: t('m1580'),
    icon: 'fa-solid fa-check-double',
    task: runApproveAll
  })
  if (!r) return
  page.value = 1
  await loadRows()
  emit('changed')
}

/** 分批调用「全部通过」，每批 BATCH 个，在确认框里显示进度，可以中途停止 */
async function runApproveAll({ progress, stopped }) {
  const BATCH = 20
  let after = null
  let done = 0
  let approved = 0
  let skipped = 0
  let firstSkip = null
  let estimate = total.value
  progress(0, estimate, t('m1581'))
  while (true) {
    const res = await http.post(`${base.value}/approve-all`, { after, limit: BATCH })
    if (!res.success) {
      throw new Error((res.message || t('m0946')) + (approved ? t('m1582', { p0: approved }) : ''))
    }
    const d = res.data || {}
    done += d.processedTargets || 0
    approved += d.approved || 0
    skipped += (d.skipped || []).length
    if (!firstSkip && d.skipped?.length) firstSkip = d.skipped[0]
    estimate = done + (d.remaining || 0)
    after = d.cursor
    progress(done, estimate, t('m2256', { p0: approved }))
    if (d.done || !d.processedTargets) break
    if (stopped()) {
      return { message: t('m1584', { p0: done, p1: estimate, p2: approved }), tone: 'warning' }
    }
  }
  if (!skipped) return { message: t('m2257', { p0: approved }), tone: 'success' }
  return {
    message: t('m2258', { p0: approved, p1: skipped, p2: firstSkip ? t('m1587', { p0: firstSkip.text, p1: firstSkip.reason }) : '' }),
    tone: 'warning'
  }
}

async function post(path, ids, failText) {
  busy.value = true
  const res = await http.post(`${base.value}/${path}`, { ids })
  busy.value = false
  if (!res.success) {
    showToast(res.message || failText, 'error')
    return
  }
  await loadRows(true)
  emit('changed')
}

const discard = (ids) => post('discard', ids, t('m1588'))
const revoke = (ids) => post('revoke', ids, t('m2259'))

async function cancelJob() {
  busy.value = true
  const res = await http.post(`${base.value}/jobs/${job.value.id}/cancel`)
  busy.value = false
  showToast(res.success ? t('m0413') : (res.message || t('m0453')), res.success ? 'success' : 'error')
  await loadJob()
}

watch(status, () => { page.value = 1; loadRows() })
watch(page, () => loadRows())
onMounted(() => { loadJob(); loadRows() })
onBeforeUnmount(() => clearTimeout(timer))

defineExpose({ refresh: () => { loadJob(); loadRows() } })
</script>

<style scoped>
.kci { display: flex; flex-direction: column; gap: 12px; }
.kci-job { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.kci-job > i { font-size: 18px; color: var(--accent-blue); }
.kci-job.is-done > i { color: var(--accent-emerald); }
.kci-job.is-failed > i, .kci-job.is-cancelled > i { color: var(--accent-amber, #d97706); }
.kci-job-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: var(--text-primary); }
.kci-job-msg { font-size: 12px; color: var(--accent-amber, #d97706); }
.kci-progress { width: 140px; height: 6px; border-radius: 3px; background: var(--bg-input); overflow: hidden; }
.kci-progress span { display: block; height: 100%; background: var(--accent-blue); transition: width 0.3s ease; }
.kci-toolbar { display: flex; align-items: center; gap: 12px; }
.kci-tabs { display: flex; gap: 6px; }
.kci-tabs button { padding: 4px 14px; font: inherit; font-size: 12.5px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer; }
.kci-tabs button.active { color: var(--brand-text, var(--accent-blue)); border-color: var(--brand, var(--accent-blue)); font-weight: 600; }
.kci-right { margin-left: auto; }
.kci-btn { height: 30px; padding: 0 12px; font-size: 12.5px; }
.kci-muted { font-size: 12px; color: var(--text-muted); }
.kci-empty { padding: 48px 0; text-align: center; color: var(--text-muted); font-size: 13px; }
.kci-empty i { font-size: 26px; opacity: 0.5; }
.kci-list { display: flex; flex-direction: column; gap: 10px; }
.kci-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; padding: 14px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.kci-card.is-changed { border-color: color-mix(in srgb, var(--accent-amber, #d97706) 45%, transparent); }
.kci-src { min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.kci-meta { display: flex; align-items: center; gap: 8px; min-width: 0; }
.kci-doc { font-size: 12.5px; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 60%; }
.kci-ctx { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.kci-content { font-size: 12.5px; line-height: 1.6; color: var(--text-secondary); white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.kci-content.expanded { display: block; }
.kci-approved { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.kci-chip { padding: 1px 8px; font-size: 12px; border-radius: 10px; border: 1px solid var(--border-color); color: var(--text-secondary); }
.kci-warn { margin: 0; font-size: 12px; color: var(--accent-amber, #d97706); }
.kci-cands { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.kci-cand { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.kci-input { flex: 1; min-width: 0; height: 30px; padding: 0 10px; font-size: 13px; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; }
.kci-input:focus { outline: none; border-color: var(--brand, var(--accent-blue)); }
.kci-text { flex: 1; font-size: 13px; color: var(--text-primary); }
.kci-icon { flex: none; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer; }
.kci-icon.is-ok { color: var(--accent-emerald); }
.kci-icon.is-no { color: var(--text-muted); }
.kci-icon:disabled { opacity: 0.5; cursor: not-allowed; }
.kci-note { flex-basis: 100%; font-size: 12px; color: var(--accent-rose, #f43f5e); }
.kci-card-actions { display: flex; gap: 14px; margin-top: 2px; }
.kci-link { align-self: flex-start; padding: 0; font: inherit; font-size: 12px; color: var(--brand-text, var(--accent-blue)); background: none; border: none; cursor: pointer; }
.kci-link.is-muted { color: var(--text-muted); }
.kci-link:disabled { opacity: 0.5; cursor: not-allowed; }
.kci-pager { display: flex; align-items: center; justify-content: center; gap: 12px; }
@media (max-width: 900px) { .kci-card { grid-template-columns: 1fr; } }
</style>
