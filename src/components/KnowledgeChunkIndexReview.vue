<template>
  <div class="kci">
    <!-- 最近一次生成任务 -->
    <div v-if="job" class="kci-job" :class="'is-' + job.status.toLowerCase()">
      <i :class="jobIcon"></i>
      <div class="kci-job-text">
        <strong>{{ jobTitle }}</strong>
        <span class="kci-muted">
          {{ job.providerName }} / {{ job.model }} · 已处理 {{ job.doneUnits }} / {{ job.totalUnits }} 个分块 · 生成 {{ job.generated }} 个问题
          <template v-if="job.failedUnits"> · 失败 {{ job.failedUnits }} 个</template>
        </span>
        <span v-if="job.errorMessage" class="kci-job-msg">{{ job.errorMessage }}</span>
      </div>
      <div v-if="active" class="kci-progress"><span :style="{ width: percent + '%' }"></span></div>
      <button v-if="active && canManage" type="button" class="btn-secondary kci-btn" :disabled="busy" @click="cancelJob">停止</button>
    </div>

    <div class="kci-toolbar">
      <div class="kci-tabs">
        <button v-for="s in STATUSES" :key="s.value" type="button" :class="{ active: status === s.value }" @click="status = s.value">
          {{ s.label }}
        </button>
      </div>
      <span class="kci-muted">{{ total }} 个分块</span>
      <button v-if="status === 'PENDING' && canManage && total > 0" type="button" class="btn-create-agent kci-btn kci-right"
              :disabled="busy" @click="approveAll">
        <i class="fa-solid fa-check-double"></i><span>全部通过</span>
      </button>
    </div>

    <div v-if="loading" class="kci-empty"><i class="fa-solid fa-spinner fa-spin"></i></div>
    <div v-else-if="!rows.length" class="kci-empty">
      <i class="fa-solid fa-layer-group"></i>
      <p>{{ status === 'PENDING' ? '没有待审核的补充索引。打开某个文档的详情页，点「生成补充索引」开始生成。' : '没有记录' }}</p>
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
              {{ expanded.has(row.chunkId) ? '收起' : '展开原文' }}
            </button>
            <div v-if="status === 'PENDING' && row.approved?.length" class="kci-approved">
              <span class="kci-muted">已有索引项</span>
              <span v-for="a in row.approved" :key="a" class="kci-chip">{{ a }}</span>
            </div>
            <p v-if="row.sourceChanged" class="kci-warn">
              <i class="fa-solid fa-circle-exclamation"></i> 生成后这个分块的内容变了，请核对问题是否还能从原文找到答案
            </p>
          </template>
          <p v-else class="kci-warn">原分块已不存在（文档可能重建或删除）</p>
        </div>

        <div class="kci-cands">
          <div v-for="c in row.candidates" :key="c.id" class="kci-cand">
            <input v-if="status === 'PENDING' && canManage" v-model="edits[c.id]" class="kci-input" maxlength="200">
            <span v-else class="kci-text">{{ c.text }}</span>
            <template v-if="status === 'PENDING' && canManage">
              <button type="button" class="kci-icon is-ok" title="通过" :disabled="busy || row.missing" @click="approve([c])">
                <i class="fa-solid fa-check"></i>
              </button>
              <button type="button" class="kci-icon is-no" title="丢弃" :disabled="busy" @click="discard([c.id])">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </template>
            <button v-else-if="status === 'APPROVED' && canManage" type="button" class="kci-link is-muted" :disabled="busy"
                    title="删除这个索引项，以后不再用它召回" @click="revoke([c.id])">撤销</button>
            <span v-if="c.note && status !== 'APPROVED'" class="kci-note">{{ c.note }}</span>
          </div>
          <div v-if="status === 'PENDING' && canManage && row.candidates.length > 1" class="kci-card-actions">
            <button type="button" class="kci-link" :disabled="busy || row.missing" @click="approve(row.candidates)">这个分块全部通过</button>
            <button type="button" class="kci-link is-muted" :disabled="busy" @click="discard(row.candidates.map(c => c.id))">全部丢弃</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="total > size" class="kci-pager">
      <button type="button" class="btn-secondary kci-btn" :disabled="page <= 1" @click="page--">上一页</button>
      <span class="kci-muted">第 {{ page }} / {{ Math.ceil(total / size) }} 页</span>
      <button type="button" class="btn-secondary kci-btn" :disabled="page >= Math.ceil(total / size)" @click="page++">下一页</button>
    </div>
  </div>
</template>

<script setup>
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
  { value: 'PENDING', label: '待审核' },
  { value: 'APPROVED', label: '已通过' },
  { value: 'DISCARDED', label: '已丢弃' }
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
  QUEUED: '排队中', RUNNING: `正在生成 ${percent.value}%`, DONE: '最近一次生成已完成', FAILED: '最近一次生成失败', CANCELLED: '最近一次生成已停止'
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
    showToast(res.message || '加载失败', 'error')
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
  if (data?.approved) showToast(`已${verb} ${data.approved} 个，已加入检索索引`, 'success')
  const skipped = data?.skipped || []
  if (skipped.length) showToast(`${skipped.length} 个没有通过：「${skipped[0].text}」${skipped[0].reason}`, 'warning', 6000)
}

async function approve(list) {
  busy.value = true
  const res = await http.post(`${base.value}/approve`, {
    items: list.map(c => ({ id: c.id, text: (edits[c.id] || c.text).trim() }))
  })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '通过失败', 'error')
    return
  }
  report(res.data, '通过')
  await loadRows(true)
  emit('changed')
}

async function approveAll() {
  const r = await confirmDialog({
    title: `全部通过 ${total.value} 个分块的补充索引？`,
    message: '通过后这些问题立即参与检索，用来召回对应的分块，回答仍用分块原文。\n之后可以在「已通过」里逐条撤销。',
    confirmText: '全部通过',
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
  progress(0, estimate, '准备中…')
  while (true) {
    const res = await http.post(`${base.value}/approve-all`, { after, limit: BATCH })
    if (!res.success) {
      throw new Error((res.message || '操作失败') + (approved ? `（已通过 ${approved} 个）` : ''))
    }
    const d = res.data || {}
    done += d.processedTargets || 0
    approved += d.approved || 0
    skipped += (d.skipped || []).length
    if (!firstSkip && d.skipped?.length) firstSkip = d.skipped[0]
    estimate = done + (d.remaining || 0)
    after = d.cursor
    progress(done, estimate, `已通过 ${approved} 个问题`)
    if (d.done || !d.processedTargets) break
    if (stopped()) {
      return { message: `已停止。处理了 ${done} / ${estimate}，通过 ${approved} 个，剩下的还在待审核里。`, tone: 'warning' }
    }
  }
  if (!skipped) return { message: `已通过 ${approved} 个问题，都已加入检索。`, tone: 'success' }
  return {
    message: `已通过 ${approved} 个问题，${skipped} 个没有通过${firstSkip ? `（例如「${firstSkip.text}」：${firstSkip.reason}）` : ''}，留在待审核里逐条处理。`,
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

const discard = (ids) => post('discard', ids, '丢弃失败')
const revoke = (ids) => post('revoke', ids, '撤销失败')

async function cancelJob() {
  busy.value = true
  const res = await http.post(`${base.value}/jobs/${job.value.id}/cancel`)
  busy.value = false
  showToast(res.success ? '已停止' : (res.message || '停止失败'), res.success ? 'success' : 'error')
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
