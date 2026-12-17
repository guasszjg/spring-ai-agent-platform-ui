<template>
  <div class="kdd">
    <div class="kdd-main">
      <div class="kdd-head">
        <button type="button" class="kdd-back" @click="$emit('back')"><i class="fa-solid fa-arrow-left"></i> 返回文档列表</button>
        <div class="kdd-title-row">
          <h3 class="kdd-title" :title="doc?.name"><i class="fa-regular fa-file-lines"></i> {{ doc?.name || '加载中…' }}</h3>
          <div class="kdd-actions">
            <button type="button" class="btn-secondary" :disabled="!detail || exporting" @click="exportChunks">
              <i :class="exporting ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-file-export'"></i> 导出分块
            </button>
            <button v-if="detail?.canManage && isSpringAi" type="button" class="btn-secondary"
                    :disabled="!detail.originalAvailable" :title="detail.originalAvailable ? '' : '找不到上传时保存的原件，无法重新解析'"
                    @click="openReparse">
              <i class="fa-solid fa-scissors"></i> 修改分块参数
            </button>
          </div>
        </div>
        <div class="kdd-toolbar">
          <span class="kdd-summary">
            {{ chunkTotal }} 个分块<template v-if="detail && detail.enabledChunkCount !== detail.chunkCount">（{{ detail.enabledChunkCount }} 个启用）</template>
            <template v-if="detail?.parentCount"> · {{ detail.parentCount }} 个父块</template>
          </span>
          <div class="kdd-filter">
            <select v-model="status" @change="reload">
              <option value="">全部</option>
              <option value="enabled">启用</option>
              <option value="disabled">停用</option>
            </select>
            <div class="kdd-search">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input v-model="keyword" placeholder="搜索分块内容（空格分隔多个词）" @input="searchLater">
            </div>
          </div>
        </div>
      </div>

      <div class="kdd-list">
        <div v-if="loading" class="kdd-empty"><i class="fa-solid fa-spinner fa-spin"></i> 加载中…</div>
        <div v-else-if="!chunks.length" class="kdd-empty">{{ keyword || status ? '没有符合条件的分块' : '这个文档还没有分块' }}</div>
        <div v-for="c in chunks" :key="c.id" class="kdd-chunk" :class="{ off: !c.enabled }">
          <div class="kdd-chunk-meta">
            <span class="kdd-no">#{{ c.index }}</span>
            <span>{{ c.charCount }} 字</span>
            <span v-if="c.parentNo">父块 {{ c.parentNo }}（{{ c.parentCharCount }} 字）</span>
            <span v-if="c.contextTitle" class="kdd-ctx" :title="c.contextTitle">{{ c.contextTitle }}</span>
            <span class="kdd-state" :class="c.enabled ? 'on' : 'off'">{{ c.enabled ? '已索引' : '已停用' }}</span>
            <label v-if="detail?.canManage" class="kdd-switch" :title="c.enabled ? '停用后不再参与检索' : '启用'">
              <input type="checkbox" :checked="c.enabled" :disabled="busy === c.id" @change="toggle(c)">
              <span></span>
            </label>
          </div>
          <div class="kdd-chunk-content" :class="{ expanded: expanded.has(c.id) }">{{ c.content }}</div>
          <button v-if="c.content && c.content.length > 300" type="button" class="kdd-more" @click="toggleExpand(c.id)">
            {{ expanded.has(c.id) ? '收起' : '展开全部' }}
          </button>
        </div>
      </div>

      <div v-if="chunkTotal > size" class="kdd-pager">
        <button type="button" class="btn-page" :disabled="page <= 1" @click="go(page - 1)"><i class="fa-solid fa-chevron-left"></i></button>
        <span>第 {{ page }} / {{ totalPages }} 页，共 {{ chunkTotal }} 个</span>
        <button type="button" class="btn-page" :disabled="page >= totalPages" @click="go(page + 1)"><i class="fa-solid fa-chevron-right"></i></button>
      </div>
    </div>

    <aside class="kdd-side">
      <h4>元数据</h4>
      <dl v-if="detail">
        <dt>文档 ID</dt><dd class="mono">{{ doc.id }}</dd>
        <dt>文件名</dt><dd>{{ doc.name }}</dd>
        <dt>格式</dt><dd>{{ (doc.fileFormat || doc.extension || '').toUpperCase() || '-' }}</dd>
        <dt>文件大小</dt><dd>{{ formatSize(doc.fileSize) }}</dd>
        <dt>状态</dt><dd><span class="kdd-state" :class="statusClass">{{ statusLabel }}</span></dd>
        <dt>解析方式</dt><dd>{{ parserLabel }}{{ doc.isScanned ? '（扫描件，已走 OCR）' : '' }}</dd>
        <dt>原文长度</dt><dd>{{ doc.wordCount ? doc.wordCount.toLocaleString() + ' 字' : '-' }}</dd>
        <dt>处理方式</dt><dd>分块存储</dd>
        <dt>分块方式</dt><dd>{{ settings.mode === 'FLAT' ? '普通分块' : '父子分块' }}{{ detail.customChunking ? '（自定义）' : '（默认）' }}</dd>
        <template v-if="settings.mode === 'FLAT'">
          <dt>分块大小 / 重叠</dt><dd>{{ settings.childSize }} / {{ settings.childOverlap }} 字</dd>
        </template>
        <template v-else>
          <dt>子块大小 / 重叠</dt><dd>{{ settings.childSize }} / {{ settings.childOverlap }} 字</dd>
          <dt>父块大小 / 重叠</dt><dd>{{ settings.parentSize }} / {{ settings.parentOverlap }} 字</dd>
        </template>
        <dt>分块条件</dt><dd>原文超过 {{ settings.splitThreshold }} 字才分块</dd>
        <dt>标题加入索引</dt><dd>是（文档名 › 章 › 节）</dd>
        <dt>分块统计</dt><dd>平均 {{ detail.avgChunkChars }} 字，最长 {{ detail.maxChunkChars }} 字</dd>
        <dt>入库时间</dt><dd>{{ formatTime(doc.createdAt) }}</dd>
        <dt>更新时间</dt><dd>{{ formatTime(doc.updatedAt) }}</dd>
        <dt>原件</dt><dd>{{ detail.originalAvailable ? '已保存，可重新解析' : '未保存' }}</dd>
      </dl>
      <div v-else class="kdd-empty"><i class="fa-solid fa-spinner fa-spin"></i></div>
    </aside>

    <!-- 修改分块参数 -->
    <div class="modal-backdrop" :class="{ open: reparseOpen }" @click.self="reparseOpen = false">
      <div class="modal-dialog" style="max-width: 560px;">
        <div class="modal-header">
          <h3>修改分块参数 - {{ doc?.name }}</h3>
          <button class="btn-modal-close" @click="reparseOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">
          <div class="kdd-form">
            <label class="kdd-radio"><input v-model="form.custom" type="radio" :value="false"> 默认（父子分块 350 / 1200 字）</label>
            <label class="kdd-radio"><input v-model="form.custom" type="radio" :value="true"> 自定义</label>
          </div>
          <div v-if="form.custom" class="kdd-grid">
            <label><span>分块方式</span>
              <select v-model="form.mode"><option value="PARENT_CHILD">父子分块</option><option value="FLAT">普通分块</option></select>
            </label>
            <label><span>原文长度大于多少才分块</span><input v-model.number="form.splitThreshold" type="number" min="0" max="5000"></label>
            <label><span>{{ form.mode === 'FLAT' ? '分块大小' : '子块大小' }}（字）</span><input v-model.number="form.childSize" type="number" min="100" max="2000"></label>
            <label><span>{{ form.mode === 'FLAT' ? '重叠长度' : '子块重叠' }}（字）</span><input v-model.number="form.childOverlap" type="number" min="0"></label>
            <template v-if="form.mode !== 'FLAT'">
              <label><span>父块大小（字）</span><input v-model.number="form.parentSize" type="number" min="300" max="6000"></label>
              <label><span>父块重叠（字）</span><input v-model.number="form.parentOverlap" type="number" min="0"></label>
            </template>
          </div>
          <p class="kdd-hint">用上传时保存的原件重新解析、切片和向量化，替换这个文档现有的全部分块；手动停用过的分块会恢复为启用。只影响这一个文档。</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="reparseOpen = false">取消</button>
          <button type="button" class="btn-create-agent" :disabled="reparsing" @click="submitReparse">
            <i :class="reparsing ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
            <span>{{ reparsing ? '重新解析中…' : '重新解析' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { downloadFile } from '../utils/download'

const props = defineProps({
  kbId: { type: String, required: true },
  docId: { type: String, required: true }
})
const emit = defineEmits(['back', 'changed'])
const { showToast } = useToast()

const detail = ref(null)
const chunks = ref([])
const chunkTotal = ref(0)
const page = ref(1)
const size = 20
const keyword = ref('')
const status = ref('')
const loading = ref(false)
const busy = ref('')
const exporting = ref(false)
const expanded = ref(new Set())
const reparseOpen = ref(false)
const reparsing = ref(false)
const DEFAULTS = { mode: 'PARENT_CHILD', splitThreshold: 450, childSize: 350, childOverlap: 60, parentSize: 1200, parentOverlap: 150 }
const form = reactive({ custom: false, ...DEFAULTS })
let timer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/documents/${encodeURIComponent(props.docId)}`)
const doc = computed(() => detail.value?.document || null)
const settings = computed(() => detail.value?.chunkSettings || DEFAULTS)
const isSpringAi = computed(() => String(detail.value?.provider || '').toUpperCase() === 'SPRING_AI')
const totalPages = computed(() => Math.max(1, Math.ceil(chunkTotal.value / size)))
const statusLabel = computed(() => {
  const s = String(doc.value?.indexingStatus || '').toLowerCase()
  if (s === 'completed') return '已就绪'
  if (s === 'indexing') return '正在切片'
  if (s === 'waiting' || s === 'queuing') return '排队中'
  return '处理异常'
})
const statusClass = computed(() => statusLabel.value === '已就绪' ? 'on' : 'off')
const parserLabel = computed(() => ({
  PDF_STREAM: 'PDF 文字提取', DOCX_OOXML: 'Word 解析', CSV_HEADER_ATTACH: '表格（每行带表头）',
  IMAGE_OCR: '图片 OCR', JSON_PARSER: 'JSON 解析', DIRECT_TEXT: '纯文本', DIFY_REMOTE: 'Dify 处理'
}[doc.value?.parserType] || doc.value?.parserType || '-'))

watch(() => props.docId, () => {
  page.value = 1
  keyword.value = ''
  status.value = ''
  loadDetail()
  loadChunks()
}, { immediate: true })

async function loadDetail() {
  const res = await http.get(`${base.value}/detail`)
  if (res.success) detail.value = res.data
  else showToast(res.message || '加载文档失败', 'error')
}

async function loadChunks() {
  loading.value = true
  try {
    const res = await http.get(`${base.value}/chunks`, {
      keyword: keyword.value.trim() || undefined, status: status.value || undefined, page: page.value, size
    })
    if (res.success) {
      chunks.value = res.data?.records || []
      chunkTotal.value = res.data?.total || 0
    } else {
      showToast(res.message || '加载分块失败', 'error')
    }
  } finally {
    loading.value = false
  }
}

function reload() {
  page.value = 1
  loadChunks()
}

function searchLater() {
  clearTimeout(timer)
  timer = setTimeout(reload, 300)
}

function go(p) {
  page.value = Math.min(Math.max(1, p), totalPages.value)
  loadChunks()
}

function toggleExpand(id) {
  const next = new Set(expanded.value)
  next.has(id) ? next.delete(id) : next.add(id)
  expanded.value = next
}

async function toggle(c) {
  busy.value = c.id
  const enabled = !c.enabled
  try {
    const res = await http.patch(`${base.value}/chunks/${encodeURIComponent(c.id)}`, { enabled })
    if (!res.success) {
      showToast(res.message || '操作失败', 'error')
      return
    }
    c.enabled = enabled
    showToast(enabled ? '分块已启用' : '分块已停用，不再参与检索', 'success')
    loadDetail()
    emit('changed')
  } finally {
    busy.value = ''
  }
}

async function exportChunks() {
  exporting.value = true
  try {
    const name = (doc.value?.name || 'document').replace(/\.[^.]+$/, '') + '-分块.csv'
    const ok = await downloadFile(`${base.value}/chunks/export`, name)
    if (!ok) showToast('导出失败', 'error')
  } finally {
    exporting.value = false
  }
}

function openReparse() {
  const s = settings.value
  Object.assign(form, { custom: !!detail.value?.customChunking, ...DEFAULTS, ...s })
  reparseOpen.value = true
}

async function submitReparse() {
  if (reparsing.value) return
  reparsing.value = true
  try {
    const { custom, ...s } = form
    const res = await http.post(`${base.value}/reparse`, { chunkSettings: custom ? s : null })
    if (!res.success) {
      showToast(res.message || '重新解析失败', 'error', 6000)
      return
    }
    showToast(`已重新解析，共 ${res.data?.chunkCount ?? 0} 个分块`, 'success')
    reparseOpen.value = false
    page.value = 1
    await Promise.all([loadDetail(), loadChunks()])
    emit('changed')
  } finally {
    reparsing.value = false
  }
}

function formatSize(bytes) {
  if (!bytes) return '-'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(2) + ' MB'
}

function formatTime(t) {
  return t ? String(t).replace('T', ' ').slice(0, 16) : '-'
}
</script>

<style scoped>
.kdd { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 16px; align-items: start; }
.kdd-main { min-width: 0; }
.kdd-back { border: none; background: none; color: var(--text-muted); cursor: pointer; padding: 0; font-size: 13px; }
.kdd-back:hover { color: var(--accent-blue, #3b82f6); }
.kdd-title-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 8px 0; }
.kdd-title { margin: 0; font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kdd-actions { display: flex; gap: 8px; flex-shrink: 0; }
.kdd-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.kdd-summary { font-size: 13px; color: var(--text-muted); }
.kdd-filter { display: flex; gap: 8px; align-items: center; }
.kdd-filter select, .kdd-search input, .kdd-grid input, .kdd-grid select {
  padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px;
  background: var(--bg-card, #fff); color: var(--text-primary, inherit);
}
.kdd-search { position: relative; }
.kdd-search i { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); font-size: 12px; color: var(--text-muted); }
.kdd-search input { padding-left: 28px; width: 240px; }
.kdd-list { display: flex; flex-direction: column; gap: 10px; }
.kdd-chunk { border: 1px solid var(--border-color); border-radius: 8px; padding: 10px 12px; background: var(--bg-card, #fff); }
.kdd-chunk.off { opacity: 0.6; }
.kdd-chunk-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 12px; color: var(--text-muted); }
.kdd-no { font-weight: 600; color: var(--text-primary, inherit); }
.kdd-ctx { color: var(--accent-blue, #3b82f6); max-width: 420px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kdd-state { margin-left: auto; padding: 0 6px; border-radius: 999px; font-size: 11px; line-height: 18px; }
dd .kdd-state { margin-left: 0; }
.kdd-state.on { background: rgba(34, 197, 94, 0.12); color: #16a34a; }
.kdd-state.off { background: rgba(148, 163, 184, 0.18); color: var(--text-muted); }
.kdd-switch { position: relative; display: inline-block; width: 30px; height: 16px; cursor: pointer; }
.kdd-switch input { opacity: 0; width: 0; height: 0; }
.kdd-switch span { position: absolute; inset: 0; border-radius: 999px; background: #cbd5e1; transition: .2s; }
.kdd-switch span::before { content: ''; position: absolute; width: 12px; height: 12px; left: 2px; top: 2px; border-radius: 50%; background: #fff; transition: .2s; }
.kdd-switch input:checked + span { background: var(--accent-blue, #3b82f6); }
.kdd-switch input:checked + span::before { transform: translateX(14px); }
.kdd-chunk-content { margin-top: 6px; font-size: 13px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; max-height: 140px; overflow: hidden; }
.kdd-chunk-content.expanded { max-height: none; }
.kdd-more { border: none; background: none; color: var(--accent-blue, #3b82f6); cursor: pointer; font-size: 12px; padding: 4px 0 0; }
.kdd-empty { padding: 30px; text-align: center; color: var(--text-muted); font-size: 13px; }
.kdd-pager { display: flex; justify-content: center; align-items: center; gap: 12px; margin-top: 12px; font-size: 13px; }
.kdd-side { position: sticky; top: 12px; border: 1px solid var(--border-color); border-radius: 8px; padding: 12px 14px; background: var(--bg-card, #fff); }
.kdd-side h4 { margin: 0 0 10px; font-size: 14px; }
.kdd-side dl { margin: 0; font-size: 12px; }
.kdd-side dt { color: var(--text-muted); margin-top: 8px; }
.kdd-side dd { margin: 2px 0 0; word-break: break-all; }
.mono { font-family: var(--font-mono, monospace); }
.kdd-form { display: flex; gap: 16px; font-size: 13px; }
.kdd-radio { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.kdd-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; margin-top: 12px; }
.kdd-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-muted); }
.kdd-hint { font-size: 12px; color: var(--text-muted); line-height: 1.6; margin: 12px 0 0; }
@media (max-width: 1100px) {
  .kdd { grid-template-columns: 1fr; }
  .kdd-side { position: static; }
}
</style>
