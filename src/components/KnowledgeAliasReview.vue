<template>
  <div class="kar">
    <!-- 最近一次生成任务 -->
    <div v-if="job" class="kar-job" :class="'is-' + job.status.toLowerCase()">
      <i :class="jobIcon"></i>
      <div class="kar-job-text">
        <strong>{{ jobTitle }}</strong>
        <span class="kar-muted">
          {{ job.providerName }} / {{ job.model }} · 已处理 {{ job.doneUnits }} / {{ job.totalUnits }} 条 FAQ · 生成 {{ job.generated }} 个
          <template v-if="job.failedUnits"> · 失败 {{ job.failedUnits }} 条</template>
        </span>
        <span v-if="job.errorMessage" class="kar-job-msg">{{ job.errorMessage }}</span>
      </div>
      <div v-if="active" class="kar-progress"><span :style="{ width: percent + '%' }"></span></div>
      <button v-if="active && canManage" type="button" class="btn-secondary kar-btn" :disabled="busy" @click="cancelJob">停止</button>
    </div>

    <div class="kar-toolbar">
      <div class="kar-tabs">
        <button v-for="s in STATUSES" :key="s.value" type="button" :class="{ active: status === s.value }" @click="status = s.value">
          {{ s.label }}
        </button>
      </div>
      <span class="kar-muted">{{ total }} 条 FAQ</span>
      <button v-if="status === 'PENDING' && canManage && total > 0" type="button" class="btn-create-agent kar-btn kar-right"
              :disabled="busy" title="通过所有没有冲突说明、FAQ 也没改过的候选" @click="approveAll">
        <i class="fa-solid fa-check-double"></i><span>全部通过（跳过有问题的）</span>
      </button>
    </div>

    <div v-if="loading" class="kar-empty"><i class="fa-solid fa-spinner fa-spin"></i></div>
    <div v-else-if="!rows.length" class="kar-empty">
      <i class="fa-solid fa-wand-magic-sparkles"></i>
      <p>{{ status === 'PENDING' ? '没有待审核的相似问法。在「业务问答与 FAQ」里点「AI 生成相似问法」开始生成。' : '没有记录' }}</p>
    </div>

    <div v-else class="kar-list">
      <div v-for="row in rows" :key="row.faqId" class="kar-card" :class="{ 'is-changed': row.sourceChanged }">
        <div class="kar-faq">
          <template v-if="!row.missing">
            <div class="kar-q"><span class="kar-badge">问</span>{{ row.question }}</div>
            <div class="kar-a">{{ row.answer }}</div>
            <div class="kar-aliases">
              <span class="kar-muted">已有问法 {{ (row.aliases || []).length }} / {{ row.maxAliases }}</span>
              <span v-for="a in row.aliases" :key="a" class="kar-chip">{{ a }}</span>
            </div>
            <p v-if="row.sourceChanged" class="kar-warn">
              <i class="fa-solid fa-circle-exclamation"></i> 生成后这条 FAQ 的问题或答案改过，请重新核对再通过
            </p>
          </template>
          <p v-else class="kar-warn">这条 FAQ 已删除</p>
        </div>

        <div class="kar-cands">
          <div v-for="c in row.candidates" :key="c.id" class="kar-cand">
            <input v-if="status === 'PENDING' && canManage" v-model="edits[c.id]" class="kar-input" maxlength="60">
            <span v-else class="kar-text">{{ c.text }}</span>
            <template v-if="status === 'PENDING' && canManage">
              <button type="button" class="kar-icon is-ok" title="通过" :disabled="busy" @click="approve(row, [c])">
                <i class="fa-solid fa-check"></i>
              </button>
              <button type="button" class="kar-icon is-no" title="丢弃" :disabled="busy" @click="discard([c.id])">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </template>
            <span v-if="c.note" class="kar-note">{{ c.note }}</span>
          </div>
          <div v-if="status === 'PENDING' && canManage && row.candidates.length > 1" class="kar-card-actions">
            <button type="button" class="kar-link" :disabled="busy" @click="approve(row, row.candidates)">这条全部通过</button>
            <button type="button" class="kar-link is-muted" :disabled="busy" @click="discard(row.candidates.map(c => c.id))">全部丢弃</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="total > size" class="kar-pager">
      <button type="button" class="btn-secondary kar-btn" :disabled="page <= 1" @click="page--">上一页</button>
      <span class="kar-muted">第 {{ page }} / {{ Math.ceil(total / size) }} 页</span>
      <button type="button" class="btn-secondary kar-btn" :disabled="page >= Math.ceil(total / size)" @click="page++">下一页</button>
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
let timer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/alias-gen`)
const active = computed(() => job.value && ['QUEUED', 'RUNNING'].includes(job.value.status))
const percent = computed(() => job.value?.totalUnits ? Math.round(job.value.doneUnits * 100 / job.value.totalUnits) : 0)
const jobTitle = computed(() => ({
  QUEUED: '排队中', RUNNING: `正在生成 ${percent.value}%`, DONE: '最近一次生成已完成', FAILED: '最近一次生成失败', CANCELLED: '最近一次生成已停止'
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

function reportSkipped(skipped) {
  if (!skipped || !skipped.length) return
  const first = skipped[0]
  showToast(`${skipped.length} 个没有通过：「${first.text}」${first.reason}`, 'warning', 6000)
}

async function approve(row, list) {
  let confirmChanged = false
  if (row.sourceChanged) {
    confirmChanged = await confirmDialog({
      title: '这条 FAQ 改过了',
      message: '生成相似问法之后，这条 FAQ 的问题或答案有改动。请确认这些问法仍然适用。',
      detail: row.answer || '',
      detailLabel: '现在的答案',
      confirmText: '仍然通过',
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
    showToast(res.message || '通过失败', 'error')
    return
  }
  if (res.data.approved) showToast(`已通过 ${res.data.approved} 个，已写入相似问法`, 'success')
  reportSkipped(res.data.skipped)
  await loadRows(true)
  emit('changed')
}

async function approveAll() {
  const r = await confirmDialog({
    title: `全部通过 ${total.value} 条 FAQ 的相似问法？`,
    message: '通过后写入相似问法，立即参与检索和直答。\n有冲突说明、或生成后 FAQ 改过的会跳过，留给你逐条处理。',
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
    progress(done, estimate, `已通过 ${approved} 个相似问法`)
    if (d.done || !d.processedTargets) break
    if (stopped()) {
      return { message: `已停止。处理了 ${done} / ${estimate}，通过 ${approved} 个，剩下的还在待审核里。`, tone: 'warning' }
    }
  }
  if (!skipped) return { message: `已通过 ${approved} 个相似问法，都已写入 FAQ。`, tone: 'success' }
  return {
    message: `已通过 ${approved} 个相似问法，${skipped} 个没有通过${firstSkip ? `（例如「${firstSkip.text}」：${firstSkip.reason}）` : ''}，留在待审核里逐条处理。`,
    tone: 'warning'
  }
}

async function discard(ids) {
  busy.value = true
  const res = await http.post(`${base.value}/discard`, { ids })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '丢弃失败', 'error')
    return
  }
  await loadRows(true)
  emit('changed')
}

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
