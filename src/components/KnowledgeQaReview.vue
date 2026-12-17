<template>
  <div class="qar">
    <div class="qar-head">
      <div>
        <h4 class="qar-title">问答对审核</h4>
        <p class="qar-hint">从文档提取出的问答先放在这里，确认后才写入 FAQ（FAQ 优先直答和检索立即可用）。在文档详情页点「提取问答对」发起提取。</p>
      </div>
    </div>

    <div v-if="activeJobs.length" class="qar-jobs">
      <div v-for="j in activeJobs" :key="j.id" class="qar-job">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <span class="qar-job-name">{{ j.documentName }}</span>
        <span>{{ j.status === 'QUEUED' ? '排队中' : `提取中 ${j.doneUnits}/${j.totalUnits} 段` }}，已得 {{ j.extracted }} 条</span>
        <button v-if="canManage" type="button" class="qar-link" @click="cancelJob(j)">停止</button>
      </div>
    </div>

    <div class="qar-toolbar">
      <div class="qar-tabs">
        <button v-for="s in STATUSES" :key="s.value" type="button" class="qar-tab" :class="{ active: status === s.value }" @click="setStatus(s.value)">{{ s.label }}</button>
      </div>
      <div class="qar-search">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input v-model="keyword" placeholder="搜索问题或答案" @input="searchLater">
      </div>
    </div>

    <div v-if="canManage && status === 'PENDING' && rows.length" class="qar-bulk">
      <label class="qar-check"><input type="checkbox" :checked="allChecked" @change="toggleAll"> 全选本页</label>
      <span class="qar-muted">已选 {{ selected.size }} 条</span>
      <label class="qar-inline">分类 <input v-model="category" maxlength="50" placeholder="文档提取"></label>
      <label class="qar-inline">已有同问题 FAQ
        <select v-model="onDuplicate">
          <option value="SKIP">跳过</option>
          <option value="OVERWRITE">覆盖答案</option>
        </select>
      </label>
      <button type="button" class="btn-create-agent" :disabled="!selected.size || busy" @click="approve([...selected])">
        <i class="fa-solid fa-check"></i> 通过所选
      </button>
      <button type="button" class="btn-secondary" :disabled="!selected.size || busy" @click="reject([...selected])">丢弃所选</button>
      <span class="qar-spacer"></span>
      <button type="button" class="btn-create-agent" :disabled="busy" :title="keyword.trim() ? '通过当前搜索结果里的全部待审核问答' : '通过全部待审核问答（不止本页）'" @click="approveAll">
        <i class="fa-solid fa-check-double"></i> 全部通过（{{ total }}）
      </button>
      <button type="button" class="btn-secondary" :disabled="busy" @click="rejectAll">全部丢弃</button>
    </div>

    <div v-if="confirmBox.show" class="qar-mask" @click.self="answerConfirm(false)" @keydown.esc="answerConfirm(false)">
      <div class="qar-dialog" role="dialog" aria-modal="true">
        <div class="qar-dialog-head">
          <span class="qar-dialog-icon" :class="confirmBox.danger ? 'danger' : 'ok'">
            <i :class="confirmBox.danger ? 'fa-regular fa-trash-can' : 'fa-solid fa-check-double'"></i>
          </span>
          <div>
            <h4 class="qar-dialog-title">{{ confirmBox.title }}</h4>
            <p class="qar-dialog-desc">{{ confirmBox.desc }}</p>
          </div>
        </div>
        <dl v-if="confirmBox.rows.length" class="qar-dialog-rows">
          <template v-for="row in confirmBox.rows" :key="row[0]">
            <dt>{{ row[0] }}</dt>
            <dd>{{ row[1] }}</dd>
          </template>
        </dl>
        <p v-if="confirmBox.note" class="qar-dialog-note"><i class="fa-solid fa-circle-info"></i> {{ confirmBox.note }}</p>
        <div class="qar-dialog-actions">
          <button type="button" class="btn-secondary" @click="answerConfirm(false)">取消</button>
          <button ref="confirmBtn" type="button" :class="confirmBox.danger ? 'qar-btn-danger' : 'btn-create-agent'" @click="answerConfirm(true)">{{ confirmBox.okText }}</button>
        </div>
      </div>
    </div>

    <div v-if="progress.show" class="qar-mask">
      <div class="qar-progress">
        <h4 class="qar-title">{{ progress.title }}</h4>
        <div class="qar-bar"><div class="qar-bar-fill" :class="{ done: progress.finished }" :style="{ width: progressPercent + '%' }"></div></div>
        <div class="qar-progress-line">
          <span>{{ progress.done }} / {{ progress.total }}</span>
          <span>{{ progressPercent }}%</span>
        </div>
        <div v-if="progress.kind === 'approve'" class="qar-progress-stats">
          <span>新增 <b>{{ progress.created }}</b></span>
          <span>覆盖 <b>{{ progress.updated }}</b></span>
          <span>同问题跳过 <b>{{ progress.skipped }}</b></span>
          <span :class="{ 'qar-bad': progress.failed }">失败 <b>{{ progress.failed }}</b></span>
        </div>
        <p v-if="progress.error" class="qar-bad qar-progress-msg">{{ progress.error }}</p>
        <p v-else-if="!progress.finished" class="qar-muted qar-progress-msg">请不要关闭页面。点「停止」会在当前这一批完成后停下，已处理的不受影响。</p>
        <p v-else class="qar-progress-msg">{{ progress.stopped ? '已停止。' : '已完成。' }}{{ progress.summary }}</p>
        <div class="qar-edit-actions">
          <button v-if="!progress.finished" type="button" class="btn-secondary" :disabled="progress.stopping" @click="progress.stopping = true">{{ progress.stopping ? '正在停止…' : '停止' }}</button>
          <button v-else type="button" class="btn-create-agent" @click="closeProgress">知道了</button>
        </div>
      </div>
    </div>

    <div class="qar-list">
      <div v-if="loading" class="qar-empty"><i class="fa-solid fa-spinner fa-spin"></i> 加载中…</div>
      <div v-else-if="!rows.length" class="qar-empty">{{ emptyText }}</div>
      <div v-for="r in rows" :key="r.id" class="qar-item">
        <div class="qar-item-head">
          <label v-if="canManage && r.status === 'PENDING'" class="qar-check"><input type="checkbox" :checked="selected.has(r.id)" @change="toggle(r.id)"></label>
          <span class="qar-doc" :title="r.sourceTitle || r.documentName"><i class="fa-regular fa-file-lines"></i> {{ r.sourceTitle || r.documentName }}</span>
          <span v-if="r.duplicateFaqId && r.status === 'PENDING'" class="qar-tag warn" title="知识库里已有同样的问题">已有同问题 FAQ</span>
          <span v-if="r.status === 'APPROVED'" class="qar-tag ok">已写入 FAQ</span>
          <span v-if="r.status === 'REJECTED'" class="qar-tag off">已丢弃</span>
          <span class="qar-spacer"></span>
          <template v-if="canManage && r.status === 'PENDING'">
            <button v-if="editing !== r.id" type="button" class="qar-link" @click="startEdit(r)">编辑</button>
            <button type="button" class="qar-link" :disabled="busy" @click="approve([r.id])">通过</button>
            <button type="button" class="qar-link danger" :disabled="busy" @click="reject([r.id])">丢弃</button>
          </template>
        </div>
        <template v-if="editing === r.id">
          <textarea v-model="draft.question" class="qar-input" rows="1" maxlength="200" placeholder="问题"></textarea>
          <textarea v-model="draft.answer" class="qar-input" rows="4" maxlength="2000" placeholder="答案"></textarea>
          <div class="qar-images">
            <div v-for="(u, i) in draft.imageUrls" :key="u" class="qar-thumb">
              <img :src="u" alt="配图" referrerpolicy="no-referrer">
              <button type="button" class="qar-thumb-del" title="移除" @click="draft.imageUrls.splice(i, 1)"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <label v-if="draft.imageUrls.length < MAX_IMAGES" class="qar-thumb qar-thumb-add" :class="{ busy: uploading }">
              <input type="file" accept="image/*" multiple hidden :disabled="uploading" @change="uploadImages">
              <i :class="uploading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-plus'"></i>
              <span>{{ uploading ? '上传中' : '添加图片' }}</span>
            </label>
          </div>
          <p class="qar-muted">最多 {{ MAX_IMAGES }} 张，通过时和文字一起写入 FAQ</p>
          <div class="qar-edit-actions">
            <button type="button" class="btn-secondary" @click="editing = ''">取消</button>
            <button type="button" class="btn-create-agent" :disabled="busy" @click="saveEdit(r)">保存</button>
          </div>
        </template>
        <template v-else>
          <div class="qar-q">Q：{{ r.question }}</div>
          <div class="qar-a">A：{{ r.answer }}</div>
          <div v-if="r.imageUrls && r.imageUrls.length" class="qar-images">
            <a v-for="u in r.imageUrls" :key="u" class="qar-thumb" :href="u" target="_blank" rel="noopener noreferrer">
              <img :src="u" alt="配图" referrerpolicy="no-referrer">
            </a>
          </div>
        </template>
        <details class="qar-source">
          <summary>查看原文片段</summary>
          <pre>{{ r.sourceExcerpt }}</pre>
        </details>
      </div>
    </div>

    <div v-if="total > size" class="qar-pager">
      <button type="button" class="btn-page" :disabled="page <= 1" @click="go(page - 1)"><i class="fa-solid fa-chevron-left"></i></button>
      <span>第 {{ page }} / {{ totalPages }} 页，共 {{ total }} 条</span>
      <button type="button" class="btn-page" :disabled="page >= totalPages" @click="go(page + 1)"><i class="fa-solid fa-chevron-right"></i></button>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'

const props = defineProps({
  kbId: { type: String, required: true },
  canManage: { type: Boolean, default: false }
})
const emit = defineEmits(['changed'])
const { showToast } = useToast()

const STATUSES = [
  { value: 'PENDING', label: '待审核' },
  { value: 'APPROVED', label: '已通过' },
  { value: 'REJECTED', label: '已丢弃' },
  { value: 'ALL', label: '全部' }
]
const status = ref('PENDING')
const keyword = ref('')
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = 20
const loading = ref(false)
const busy = ref(false)
const selected = ref(new Set())
const category = ref('文档提取')
const onDuplicate = ref('SKIP')
const editing = ref('')
const MAX_IMAGES = 9
const draft = reactive({ question: '', answer: '', imageUrls: [] })
const uploading = ref(false)
const jobs = ref([])
let timer = null
let pollTimer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}`)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / size)))
const allChecked = computed(() => rows.value.length > 0 && rows.value.every(r => r.status !== 'PENDING' || selected.value.has(r.id)))
const activeJobs = computed(() => jobs.value.filter(j => j.status === 'QUEUED' || j.status === 'RUNNING'))
const emptyText = computed(() => status.value === 'PENDING' ? '没有待审核的问答。到文档详情页点「提取问答对」开始提取' : '没有记录')

onMounted(() => {
  load()
  loadJobs()
})
onBeforeUnmount(() => {
  if (confirmBox.show) answerConfirm(false)
  clearTimeout(timer)
  clearTimeout(pollTimer)
})

async function load() {
  loading.value = true
  try {
    const res = await http.get(`${base.value}/qa-candidates`, {
      status: status.value, keyword: keyword.value.trim() || undefined, page: page.value, size
    })
    if (res.success) {
      rows.value = res.data?.records || []
      total.value = res.data?.total || 0
      selected.value = new Set()
    } else {
      showToast(res.message || '加载失败', 'error')
    }
  } finally {
    loading.value = false
  }
}

async function loadJobs() {
  clearTimeout(pollTimer)
  const res = await http.get(`${base.value}/qa-jobs`)
  if (!res.success) return
  const wasActive = activeJobs.value.length
  jobs.value = res.data || []
  if (activeJobs.value.length) {
    pollTimer = setTimeout(async () => {
      await loadJobs()
      if (status.value === 'PENDING') load()
      emit('changed')
    }, 4000)
  } else if (wasActive) {
    load()
    emit('changed')
  }
}

function setStatus(s) {
  status.value = s
  page.value = 1
  load()
}

function searchLater() {
  clearTimeout(timer)
  timer = setTimeout(() => { page.value = 1; load() }, 300)
}

function go(p) {
  page.value = Math.min(Math.max(1, p), totalPages.value)
  load()
}

function toggle(id) {
  const next = new Set(selected.value)
  next.has(id) ? next.delete(id) : next.add(id)
  selected.value = next
}

function toggleAll() {
  selected.value = allChecked.value ? new Set() : new Set(rows.value.filter(r => r.status === 'PENDING').map(r => r.id))
}

function startEdit(r) {
  editing.value = r.id
  draft.question = r.question
  draft.answer = r.answer
  draft.imageUrls = [...(r.imageUrls || [])]
}

async function uploadImages(e) {
  const files = Array.from(e.target.files || [])
  e.target.value = ''
  if (!files.length) return
  const room = MAX_IMAGES - draft.imageUrls.length
  if (files.length > room) showToast(`每条最多 ${MAX_IMAGES} 张，只上传前 ${room} 张`, 'warning')
  uploading.value = true
  try {
    for (const file of files.slice(0, room)) {
      const fd = new FormData()
      fd.append('file', file)
      const res = await http.upload('/api/knowledge-bases/upload-image', fd)
      if (res.success && res.data?.url) draft.imageUrls.push(res.data.url)
      else showToast(`「${file.name}」上传失败：${res.message || '未知原因'}`, 'error')
    }
  } finally {
    uploading.value = false
  }
}

async function saveEdit(r) {
  busy.value = true
  try {
    const res = await http.put(`${base.value}/qa-candidates/${encodeURIComponent(r.id)}`, { question: draft.question, answer: draft.answer, imageUrls: draft.imageUrls })
    if (!res.success) {
      showToast(res.message || '保存失败', 'error')
      return
    }
    Object.assign(r, { question: res.data.question, answer: res.data.answer, duplicateFaqId: res.data.duplicateFaqId, imageUrls: [...draft.imageUrls] })
    editing.value = ''
  } finally {
    busy.value = false
  }
}

// 写 FAQ 每条要算向量，分小批提交才能看到进度；丢弃只改状态，批次可以大一些
const APPROVE_BATCH = 20
const REJECT_BATCH = 200
const progress = reactive({
  show: false, kind: 'approve', title: '', total: 0, done: 0,
  created: 0, updated: 0, skipped: 0, failed: 0,
  finished: false, stopping: false, stopped: false, error: '', summary: ''
})
const progressPercent = computed(() => progress.total ? Math.floor(progress.done * 100 / progress.total) : 0)

function approveSummary() {
  const parts = [`新增 ${progress.created} 条`]
  if (progress.updated) parts.push(`覆盖 ${progress.updated} 条`)
  if (progress.skipped) parts.push(`已有同问题跳过 ${progress.skipped} 条`)
  if (progress.failed) parts.push(`失败 ${progress.failed} 条`)
  return '已写入 FAQ：' + parts.join('，')
}

async function runBatches(kind, ids) {
  Object.assign(progress, {
    show: true, kind, title: kind === 'approve' ? '正在写入 FAQ' : '正在丢弃',
    total: ids.length, done: 0, created: 0, updated: 0, skipped: 0, failed: 0,
    finished: false, stopping: false, stopped: false, error: '', summary: ''
  })
  busy.value = true
  const step = kind === 'approve' ? APPROVE_BATCH : REJECT_BATCH
  try {
    for (let i = 0; i < ids.length; i += step) {
      if (progress.stopping) { progress.stopped = true; break }
      const chunk = ids.slice(i, i + step)
      const res = kind === 'approve'
        ? await http.post(`${base.value}/qa-candidates/approve`, { ids: chunk, onDuplicate: onDuplicate.value, category: category.value })
        : await http.post(`${base.value}/qa-candidates/reject`, { ids: chunk })
      if (!res.success) {
        progress.error = `第 ${Math.floor(i / step) + 1} 批失败：${res.message || '未知原因'}。已处理的 ${progress.done} 条不受影响，可以稍后重试剩下的。`
        break
      }
      if (kind === 'approve') {
        const d = res.data || {}
        progress.created += d.created || 0
        progress.updated += d.updated || 0
        progress.skipped += d.skipped || 0
        progress.failed += d.failed || 0
      }
      progress.done += chunk.length
    }
  } finally {
    progress.title = kind === 'approve' ? '写入 FAQ' : '丢弃问答'
    progress.summary = kind === 'approve' ? approveSummary() : `已丢弃 ${progress.done} 条`
    progress.finished = true
    busy.value = false
    await load()
    emit('changed')
  }
}

function closeProgress() {
  progress.show = false
}

async function approve(ids) {
  if (!ids.length) return
  if (ids.length === 1) {
    busy.value = true
    try {
      const res = await http.post(`${base.value}/qa-candidates/approve`, { ids, onDuplicate: onDuplicate.value, category: category.value })
      if (!res.success) {
        showToast(res.message || '操作失败', 'error')
        return
      }
      const d = res.data || {}
      Object.assign(progress, { created: d.created || 0, updated: d.updated || 0, skipped: d.skipped || 0, failed: d.failed || 0 })
      showToast(approveSummary(), d.failed ? 'warning' : 'success', 4000)
      await load()
      emit('changed')
    } finally {
      busy.value = false
    }
    return
  }
  await runBatches('approve', ids)
}

async function reject(ids) {
  if (!ids.length) return
  if (ids.length === 1) {
    busy.value = true
    try {
      const res = await http.post(`${base.value}/qa-candidates/reject`, { ids })
      if (!res.success) {
        showToast(res.message || '操作失败', 'error')
        return
      }
      showToast(`已丢弃 ${res.data || 0} 条`, 'info')
      await load()
      emit('changed')
    } finally {
      busy.value = false
    }
    return
  }
  await runBatches('reject', ids)
}

async function fetchPendingIds() {
  const res = await http.get(`${base.value}/qa-candidates/pending-ids`, { keyword: keyword.value.trim() || undefined })
  if (!res.success) {
    showToast(res.message || '获取待审核列表失败', 'error')
    return null
  }
  const ids = res.data || []
  if (!ids.length) showToast('没有待审核的问答', 'info')
  return ids.length ? ids : null
}

const confirmBox = reactive({ show: false, danger: false, title: '', desc: '', rows: [], note: '', okText: '确定' })
const confirmBtn = ref(null)
let confirmResolve = null

function askConfirm(opts) {
  Object.assign(confirmBox, { danger: false, rows: [], note: '', okText: '确定', ...opts, show: true })
  nextTick(() => confirmBtn.value?.focus())
  return new Promise(resolve => { confirmResolve = resolve })
}

function answerConfirm(ok) {
  confirmBox.show = false
  confirmResolve?.(ok)
  confirmResolve = null
}

function scopeText() {
  return keyword.value.trim() ? `搜索「${keyword.value.trim()}」的结果` : '全部待审核问答'
}

function limitNote(n) {
  return n >= 5000 ? '一次最多处理 5000 条，剩下的处理完再点一次。' : ''
}

async function approveAll() {
  if (busy.value) return
  const ids = await fetchPendingIds()
  if (!ids) return
  const ok = await askConfirm({
    title: `全部通过 ${ids.length} 条问答？`,
    desc: '通过后写入 FAQ，FAQ 优先直答和检索立即可用。',
    rows: [
      ['范围', scopeText()],
      ['分类', category.value.trim() || '文档提取'],
      ['已有同问题 FAQ', onDuplicate.value === 'OVERWRITE' ? '覆盖已有答案' : '跳过，保留原答案']
    ],
    note: limitNote(ids.length) || '会分批写入并显示进度，中途可以停止。',
    okText: `通过 ${ids.length} 条`
  })
  if (ok) await runBatches('approve', ids)
}

async function rejectAll() {
  if (busy.value) return
  const ids = await fetchPendingIds()
  if (!ids) return
  const ok = await askConfirm({
    danger: true,
    title: `全部丢弃 ${ids.length} 条问答？`,
    desc: '丢弃的问答不会写入 FAQ，可以在「已丢弃」里查看；重新提取时也不会再出现。',
    rows: [['范围', scopeText()]],
    note: limitNote(ids.length),
    okText: `丢弃 ${ids.length} 条`
  })
  if (ok) await runBatches('reject', ids)
}

async function cancelJob(j) {
  const res = await http.post(`${base.value}/qa-jobs/${encodeURIComponent(j.id)}/cancel`)
  showToast(res.success ? '已停止提取' : (res.message || '操作失败'), res.success ? 'info' : 'error')
  loadJobs()
}
</script>

<style scoped>
.qar-title { margin: 0 0 4px; font-size: 15px; }
.qar-hint { margin: 0; font-size: 12px; color: var(--text-muted); line-height: 1.6; }
.qar-jobs { margin: 12px 0; display: flex; flex-direction: column; gap: 6px; }
.qar-job { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 8px; background: rgba(59, 130, 246, 0.08); font-size: 13px; }
.qar-job-name { font-weight: 600; }
.qar-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin: 14px 0 10px; flex-wrap: wrap; }
.qar-tabs { display: flex; gap: 4px; }
.qar-tab { border: 1px solid var(--border-color); background: var(--bg-card, #fff); color: var(--text-secondary); padding: 4px 12px; border-radius: 999px; font-size: 12px; cursor: pointer; }
.qar-tab.active { border-color: var(--accent-blue, #3b82f6); color: var(--accent-blue, #3b82f6); background: var(--surface-active, rgba(59,130,246,.08)); }
.qar-search { position: relative; }
.qar-search i { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); font-size: 12px; color: var(--text-muted); }
.qar-search input, .qar-inline input, .qar-inline select, .qar-input {
  padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px;
  background: var(--bg-card, #fff); color: var(--text-primary, inherit);
}
.qar-search input { padding-left: 28px; width: 240px; }
.qar-bulk { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 8px 12px; border: 1px dashed var(--border-color); border-radius: 8px; margin-bottom: 10px; font-size: 13px; }
.qar-inline { display: inline-flex; align-items: center; gap: 6px; color: var(--text-muted); font-size: 12px; }
.qar-inline input { width: 110px; }
.qar-check { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.qar-muted { color: var(--text-muted); font-size: 12px; }
.qar-list { display: flex; flex-direction: column; gap: 10px; }
.qar-item { border: 1px solid var(--border-color); border-radius: 8px; padding: 10px 12px; background: var(--bg-card, #fff); }
.qar-item-head { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--text-muted); }
.qar-doc { max-width: 460px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qar-spacer { flex: 1; }
.qar-tag { padding: 0 6px; border-radius: 999px; font-size: 11px; line-height: 18px; }
.qar-tag.warn { background: rgba(245, 158, 11, 0.14); color: #b45309; }
.qar-tag.ok { background: rgba(16, 185, 129, 0.12); color: #059669; }
.qar-tag.off { background: rgba(148, 163, 184, 0.18); color: var(--text-muted); }
.qar-link { border: none; background: none; color: var(--accent-blue, #3b82f6); cursor: pointer; font-size: 12px; padding: 0 2px; }
.qar-link.danger { color: var(--accent-rose, #e11d48); }
.qar-link:disabled { opacity: .5; cursor: default; }
.qar-q { margin-top: 6px; font-weight: 600; font-size: 13px; }
.qar-a { margin-top: 4px; font-size: 13px; line-height: 1.7; white-space: pre-wrap; }
.qar-input { width: 100%; margin-top: 6px; resize: vertical; font-family: inherit; }
.qar-images { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.qar-thumb { position: relative; width: 72px; height: 72px; border: 1px solid var(--border-color); border-radius: 6px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--surface-subtle, rgba(0,0,0,.03)); }
.qar-thumb img { width: 100%; height: 100%; object-fit: cover; }
.qar-thumb-del { position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; border: none; border-radius: 50%; background: rgba(0,0,0,.55); color: #fff; font-size: 10px; cursor: pointer; }
.qar-thumb-add { flex-direction: column; gap: 4px; font-size: 11px; color: var(--text-muted); cursor: pointer; border-style: dashed; }
.qar-thumb-add.busy { cursor: default; }
.qar-edit-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
.qar-source { margin-top: 6px; font-size: 12px; color: var(--text-muted); }
.qar-source summary { cursor: pointer; }
.qar-source pre { margin: 6px 0 0; white-space: pre-wrap; word-break: break-word; font-family: inherit; max-height: 200px; overflow-y: auto; background: var(--surface-subtle, rgba(0,0,0,.03)); padding: 8px; border-radius: 6px; }
.qar-empty { padding: 30px; text-align: center; color: var(--text-muted); font-size: 13px; }
.qar-mask { position: fixed; inset: 0; z-index: 2000; background: rgba(15, 23, 42, 0.42); backdrop-filter: blur(2px); display: flex; align-items: center; justify-content: center; animation: qar-fade .15s ease-out; }
.qar-dialog, .qar-progress { width: 440px; max-width: calc(100vw - 32px); background: var(--bg-card, #fff); border: 1px solid var(--border-color); border-radius: 14px; padding: 22px 24px 18px; box-shadow: 0 20px 50px rgba(15, 23, 42, .22); animation: qar-pop .18s ease-out; }
.qar-dialog-head { display: flex; gap: 14px; align-items: flex-start; }
.qar-dialog-icon { flex: none; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; }
.qar-dialog-icon.ok { background: var(--brand-soft-2, rgba(224,138,109,.16)); color: var(--brand-strong, #c96442); }
.qar-dialog-icon.danger { background: rgba(225, 29, 72, 0.1); color: #e11d48; }
.qar-dialog-title { margin: 2px 0 4px; font-size: 16px; font-weight: 600; color: var(--text-primary, inherit); }
.qar-dialog-desc { margin: 0; font-size: 13px; line-height: 1.6; color: var(--text-secondary, var(--text-muted)); }
.qar-dialog-rows { display: grid; grid-template-columns: auto 1fr; gap: 8px 16px; margin: 16px 0 0 54px; padding: 12px 14px; border-radius: 10px; background: var(--surface-subtle, rgba(0,0,0,.03)); font-size: 13px; }
.qar-dialog-rows dt { color: var(--text-muted); }
.qar-dialog-rows dd { margin: 0; color: var(--text-primary, inherit); font-weight: 500; word-break: break-all; }
.qar-dialog-note { margin: 12px 0 0 54px; font-size: 12px; color: var(--text-muted); line-height: 1.6; }
.qar-dialog-note i { margin-right: 4px; }
.qar-dialog-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
.qar-btn-danger { border: none; border-radius: 8px; padding: 8px 16px; font-size: 13px; font-weight: 500; background: #e11d48; color: #fff; cursor: pointer; }
.qar-btn-danger:hover { background: #be123c; }
@keyframes qar-fade { from { opacity: 0; } }
@keyframes qar-pop { from { opacity: 0; transform: translateY(6px) scale(.98); } }
.qar-bar { height: 8px; border-radius: 999px; background: var(--surface-subtle, rgba(0,0,0,.06)); overflow: hidden; margin-top: 12px; }
.qar-bar-fill { height: 100%; background: var(--accent-blue, #3b82f6); transition: width .3s ease; }
.qar-bar-fill.done { background: #10b981; }
.qar-progress-line { display: flex; justify-content: space-between; margin-top: 6px; font-size: 12px; color: var(--text-muted); }
.qar-progress-stats { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 10px; font-size: 13px; }
.qar-progress-msg { margin: 10px 0 0; font-size: 12px; line-height: 1.6; }
.qar-bad { color: var(--accent-rose, #e11d48); }
.qar-pager { display: flex; justify-content: center; align-items: center; gap: 12px; margin-top: 12px; font-size: 13px; }
</style>
