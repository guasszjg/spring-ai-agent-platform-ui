<template>
  <div class="kar">
    <!-- 最近一次生成任务 -->
    <div v-if="job" class="kar-job" :class="'is-' + job.status.toLowerCase()">
      <i :class="jobIcon"></i>
      <div class="kar-job-text">
        <strong>{{ jobTitle }}</strong>
        <span class="kar-muted">
          {{ job.providerName }} / {{ job.model }} {{ $t('m1549') }} {{ job.doneUnits }} / {{ job.totalUnits }} {{ $t('m1550') }} {{ job.generated }} {{ $t('m0566') }}
          <template v-if="job.failedUnits"> {{ $t('m1551') }} {{ job.failedUnits }} {{ $t('m0562') }}</template>
        </span>
        <span v-if="job.errorMessage" class="kar-job-msg">{{ job.errorMessage }}</span>
      </div>
      <div v-if="active" class="kar-progress"><span :style="{ width: percent + '%' }"></span></div>
      <button v-if="active && canManage" type="button" class="btn-secondary kar-btn" :disabled="busy" @click="cancelJob">{{ $t('m0325') }}</button>
    </div>

    <div class="kar-toolbar">
      <div class="kar-tabs">
        <button v-for="s in STATUSES" :key="s.value" type="button" :class="{ active: status === s.value }" @click="status = s.value">
          {{ s.label }}
        </button>
      </div>
      <span class="kar-muted">{{ total }} {{ $t('m0387') }}</span>
      <button v-if="status === 'PENDING' && canManage && total > 0" type="button" class="btn-create-agent kar-btn kar-right"
              :disabled="busy" :title="$t('m1552')" @click="approveAll">
        <i class="fa-solid fa-check-double"></i><span>{{ $t('m1553') }}</span>
      </button>
    </div>

    <div v-if="loading" class="kar-empty"><i class="fa-solid fa-spinner fa-spin"></i></div>
    <div v-else-if="!rows.length" class="kar-empty">
      <i class="fa-solid fa-wand-magic-sparkles"></i>
      <p>{{ status === 'PENDING' ? $t('m1554') : $t('m1555') }}</p>
    </div>

    <div v-else class="kar-list">
      <div v-for="row in rows" :key="row.faqId" class="kar-card" :class="{ 'is-changed': row.sourceChanged }">
        <div class="kar-faq">
          <template v-if="!row.missing">
            <div class="kar-q"><span class="kar-badge">{{ $t('m1556') }}</span>{{ row.question }}</div>
            <div class="kar-a">{{ row.answer }}</div>
            <div class="kar-aliases">
              <span class="kar-muted">{{ $t('m1557') }} {{ (row.aliases || []).length }} / {{ row.maxAliases }}</span>
              <span v-for="a in row.aliases" :key="a" class="kar-chip">{{ a }}</span>
            </div>
            <p v-if="row.sourceChanged" class="kar-warn">
              <i class="fa-solid fa-circle-exclamation"></i> {{ $t('m1558') }}
            </p>
          </template>
          <p v-else class="kar-warn">{{ $t('m1559') }}</p>
        </div>

        <div class="kar-cands">
          <div v-for="c in row.candidates" :key="c.id" class="kar-cand">
            <input v-if="status === 'PENDING' && canManage" v-model="edits[c.id]" class="kar-input" maxlength="60">
            <span v-else class="kar-text">{{ c.text }}</span>
            <template v-if="status === 'PENDING' && canManage">
              <button type="button" class="kar-icon is-ok" :title="$t('m0321')" :disabled="busy" @click="approve(row, [c])">
                <i class="fa-solid fa-check"></i>
              </button>
              <button type="button" class="kar-icon is-no" :title="$t('m1560')" :disabled="busy" @click="discard([c.id])">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </template>
            <span v-if="c.note" class="kar-note">{{ c.note }}</span>
          </div>
          <div v-if="status === 'PENDING' && canManage && row.candidates.length > 1" class="kar-card-actions">
            <button type="button" class="kar-link" :disabled="busy" @click="approve(row, row.candidates)">{{ $t('m1561') }}</button>
            <button type="button" class="kar-link is-muted" :disabled="busy" @click="discard(row.candidates.map(c => c.id))">{{ $t('m1562') }}</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="total > size" class="kar-pager">
      <button type="button" class="btn-secondary kar-btn" :disabled="page <= 1" @click="page--">{{ $t('m0242') }}</button>
      <span class="kar-muted">{{ $t('m0243') }} {{ page }} / {{ Math.ceil(total / size) }} {{ $t('m0244') }}</span>
      <button type="button" class="btn-secondary kar-btn" :disabled="page >= Math.ceil(total / size)" @click="page++">{{ $t('m0245') }}</button>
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
let timer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/alias-gen`)
const active = computed(() => job.value && ['QUEUED', 'RUNNING'].includes(job.value.status))
const percent = computed(() => job.value?.totalUnits ? Math.round(job.value.doneUnits * 100 / job.value.totalUnits) : 0)
const jobTitle = computed(() => ({
  QUEUED: t('m0411'), RUNNING: t('m1566', { p0: percent.value }), DONE: t('m1567'), FAILED: t('m1568'), CANCELLED: t('m1569')
}[job.value?.status] || ''))
const jobIcon = computed(() => active.value ? 'fa-solid fa-spinner fa-spin'
  : job.value?.status === 'DONE' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation')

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

function reportSkipped(skipped) {
  if (!skipped || !skipped.length) return
  const first = skipped[0]
  showToast(t('m1571', { p0: skipped.length, p1: first.text, p2: first.reason }), 'warning', 6000)
}

async function approve(row, list) {
  let confirmChanged = false
  if (row.sourceChanged) {
    confirmChanged = await confirmDialog({
      title: t('m1572'),
      message: t('m1573'),
      detail: row.answer || '',
      detailLabel: t('m1574'),
      confirmText: t('m1575'),
      tone: 'warning'
    })
    if (!confirmChanged) return
  }
  busy.value = true
  const res = await http.post(`${base.value}/approve`, {
    items: list.map(c => ({ id: c.id, text: (edits[c.id] || c.text).trim() })),
    confirmChanged
  })
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m1576'), 'error')
    return
  }
  if (res.data.approved) showToast(t('m1577', { p0: res.data.approved }), 'success')
  reportSkipped(res.data.skipped)
  await loadRows(true)
  emit('changed')
}

async function approveAll() {
  const r = await confirmDialog({
    title: t('m1578', { p0: total.value }),
    message: t('m1579'),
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
    progress(done, estimate, t('m1583', { p0: approved }))
    if (d.done || !d.processedTargets) break
    if (stopped()) {
      return { message: t('m1584', { p0: done, p1: estimate, p2: approved }), tone: 'warning' }
    }
  }
  if (!skipped) return { message: t('m1585', { p0: approved }), tone: 'success' }
  return {
    message: t('m1586', { p0: approved, p1: skipped, p2: firstSkip ? t('m1587', { p0: firstSkip.text, p1: firstSkip.reason }) : '' }),
    tone: 'warning'
  }
}

async function discard(ids) {
  busy.value = true
  const res = await http.post(`${base.value}/discard`, { ids })
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m1588'), 'error')
    return
  }
  await loadRows(true)
  emit('changed')
}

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
.kar { display: flex; flex-direction: column; gap: 12px; }
.kar-job { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.kar-job > i { font-size: 18px; color: var(--accent-blue); }
.kar-job.is-done > i { color: var(--accent-emerald); }
.kar-job.is-failed > i, .kar-job.is-cancelled > i { color: var(--accent-amber, #d97706); }
.kar-job-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: var(--text-primary); }
.kar-job-msg { font-size: 12px; color: var(--accent-amber, #d97706); }
.kar-progress { width: 140px; height: 6px; border-radius: 3px; background: var(--bg-input); overflow: hidden; }
.kar-progress span { display: block; height: 100%; background: var(--accent-blue); transition: width 0.3s ease; }
.kar-toolbar { display: flex; align-items: center; gap: 12px; }
.kar-tabs { display: flex; gap: 6px; }
.kar-tabs button { padding: 4px 14px; font: inherit; font-size: 12.5px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer; }
.kar-tabs button.active { color: var(--brand-text, var(--accent-blue)); border-color: var(--brand, var(--accent-blue)); font-weight: 600; }
.kar-right { margin-left: auto; }
.kar-btn { height: 30px; padding: 0 12px; font-size: 12.5px; }
.kar-muted { font-size: 12px; color: var(--text-muted); }
.kar-empty { padding: 48px 0; text-align: center; color: var(--text-muted); font-size: 13px; }
.kar-empty i { font-size: 26px; opacity: 0.5; }
.kar-list { display: flex; flex-direction: column; gap: 10px; }
.kar-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; padding: 14px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.kar-card.is-changed { border-color: color-mix(in srgb, var(--accent-amber, #d97706) 45%, transparent); }
.kar-faq { min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.kar-q { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; font-weight: 600; color: var(--text-primary); }
.kar-badge { flex: none; width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; border-radius: 5px; color: var(--accent-blue); background: rgba(59, 130, 246, 0.14); }
.kar-a { font-size: 12.5px; line-height: 1.6; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
.kar-aliases { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.kar-chip { padding: 1px 8px; font-size: 12px; border-radius: 10px; border: 1px solid var(--border-color); color: var(--text-secondary); }
.kar-warn { margin: 0; font-size: 12px; color: var(--accent-amber, #d97706); }
.kar-cands { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.kar-cand { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.kar-input { flex: 1; min-width: 0; height: 30px; padding: 0 10px; font-size: 13px; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; }
.kar-input:focus { outline: none; border-color: var(--brand, var(--accent-blue)); }
.kar-text { flex: 1; font-size: 13px; color: var(--text-primary); }
.kar-icon { flex: none; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer; }
.kar-icon.is-ok { color: var(--accent-emerald); }
.kar-icon.is-no { color: var(--text-muted); }
.kar-icon:disabled { opacity: 0.5; cursor: not-allowed; }
.kar-note { flex-basis: 100%; font-size: 12px; color: var(--accent-rose, #f43f5e); }
.kar-card-actions { display: flex; gap: 14px; margin-top: 2px; }
.kar-link { padding: 0; font: inherit; font-size: 12px; color: var(--brand-text, var(--accent-blue)); background: none; border: none; cursor: pointer; }
.kar-link.is-muted { color: var(--text-muted); }
.kar-pager { display: flex; align-items: center; justify-content: center; gap: 12px; }
@media (max-width: 900px) { .kar-card { grid-template-columns: 1fr; } }
</style>
