<template>
  <div class="runs">
    <div class="dashboard-header-bar">
      <div class="header-bar-left">
        <h2 class="header-bar-title">{{ name || '工作流' }} · 日志</h2>
      </div>
      <div class="runs-head-actions">
        <RouterLink class="runs-btn" to="/dashboard?tab=workflows"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> 返回列表</RouterLink>
        <RouterLink class="btn-create-agent runs-edit" :to="`/workflows/${workflowId}`"><i class="fa-solid fa-pen-ruler" aria-hidden="true"></i><span>编排</span></RouterLink>
      </div>
    </div>

    <div class="runs-bar">
      <div class="runs-tabs" role="group" aria-label="查看内容">
        <button type="button" :class="{ on: tab === 'list' }" :aria-pressed="tab === 'list'" @click="tab = 'list'"><i class="fa-solid fa-list-ul" aria-hidden="true"></i> 记录</button>
        <button type="button" :class="{ on: tab === 'stats' }" :aria-pressed="tab === 'stats'" @click="tab = 'stats'"><i class="fa-solid fa-chart-column" aria-hidden="true"></i> 统计</button>
      </div>
      <template v-if="tab === 'list'">
        <search class="runs-search">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <input v-model.trim="filter.keyword" type="search" autocomplete="off" placeholder="搜问题或回复" aria-label="搜问题或回复" @input="onKeyword">
        </search>
        <button type="button" class="btn-refresh" title="刷新" aria-label="刷新" @click="load"><i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }" aria-hidden="true"></i></button>
      </template>
      <template v-else>
        <div class="runs-tabs runs-push" role="group" aria-label="时间范围">
          <button v-for="d in [[1, '今天'], [7, '近 7 天'], [30, '近 30 天']]" :key="d[0]" type="button" :class="{ on: days === d[0] }" :aria-pressed="days === d[0]" @click="days = d[0]; loadStats()">{{ d[1] }}</button>
        </div>
        <select v-model="statsVersion" class="status-select" aria-label="版本" @change="loadStats">
          <option value="">全部版本</option>
          <option v-for="v in versions" :key="v.version" :value="v.version">v{{ v.version }}</option>
        </select>
      </template>
    </div>

    <p v-if="error" class="runs-error" role="alert">{{ error }}</p>

    <template v-if="tab === 'list'">
      <div class="runs-filters">
        <select v-model="filter.status" class="status-select" aria-label="状态" @change="reload">
          <option value="">全部状态</option>
          <option v-for="(s, k) in STATUS" :key="k" :value="k">{{ s.label }}</option>
        </select>
        <select v-model="filter.channel" class="status-select" aria-label="来源" @change="reload">
          <option value="">全部来源</option>
          <option v-for="(label, k) in CHANNELS" :key="k" :value="k">{{ label }}</option>
        </select>
        <select v-model="filter.version" class="status-select" aria-label="版本" @change="reload">
          <option value="">全部版本</option>
          <option v-for="v in versions" :key="v.version" :value="v.version">v{{ v.version }}</option>
        </select>
        <select v-model="filter.node" class="status-select" aria-label="走过的节点" @change="reload">
          <option value="">全部节点</option>
          <option v-for="n in nodeOptions" :key="n.id" :value="n.id">{{ n.label }}</option>
        </select>
        <label>从 <input v-model="filter.from" class="status-select" type="date" :max="filter.to || undefined" @change="reload"></label>
        <label>到 <input v-model="filter.to" class="status-select" type="date" :min="filter.from || undefined" @change="reload"></label>
        <button type="button" class="runs-link" @click="reset">重置</button>
      </div>

      <div v-if="records.length" class="table-view-card">
        <div class="table-responsive-wrapper">
          <table class="agent-table">
            <thead>
              <tr><th scope="col">用户问</th><th scope="col">回复</th><th scope="col">状态</th><th scope="col">耗时</th><th scope="col">来源</th><th scope="col">时间</th><th scope="col" style="text-align: right;">操作</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in records" :key="row.id">
                <td><span class="table-agent-title runs-text" :title="row.message">{{ row.message }}</span></td>
                <td><span class="runs-text muted" :title="row.reply">{{ row.reply || '—' }}</span></td>
                <td><div class="badge-status" :class="STATUS[row.status]?.badge"><span class="status-dot"></span><span>{{ STATUS[row.status]?.label || row.status }}</span></div></td>
                <td class="runs-num">{{ seconds(row.durationMs) }}</td>
                <td><span class="spec-badge">{{ CHANNELS[row.channel] || row.channel }}<template v-if="row.version"> · v{{ row.version }}</template></span></td>
                <td class="runs-num">{{ formatTime(row.startedAt) }}</td>
                <td style="text-align: right;">
                  <div class="agent-actions" style="justify-content: flex-end;">
                    <button type="button" class="btn-card-action btn-chat-primary" @click="open(row.id)"><i class="fa-regular fa-eye" aria-hidden="true"></i><span>查看</span></button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div v-else class="empty-state"><h4>{{ loading ? '加载中…' : '还没有记录' }}</h4></div>

      <section v-if="total > 0" class="pagination-container">
        <div class="page-summary">共 {{ total }} 条记录 · 第 {{ page }} / {{ pages }} 页</div>
        <div class="pagination-controls">
          <select v-model.number="size" class="status-select" aria-label="每页条数" @change="reload">
            <option v-for="n in [10, 20, 50]" :key="n" :value="n">{{ n }} 条/页</option>
          </select>
          <button type="button" class="btn-page" aria-label="上一页" :disabled="page <= 1" @click="go(page - 1)"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
          <button v-for="n in pageNumbers" :key="n" type="button" class="btn-page" :class="{ active: n === page }" :aria-current="n === page ? 'page' : undefined" @click="go(n)">{{ n }}</button>
          <button type="button" class="btn-page" aria-label="下一页" :disabled="page >= pages" @click="go(page + 1)"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
        </div>
      </section>
    </template>

    <template v-else-if="stats">
      <section class="stats-grid">
        <div class="stat-card"><div class="stat-info"><span class="stat-label">调用量</span><span class="stat-value">{{ stats.total }}</span></div><div class="stat-icon-wrapper icon-blue"><i class="fa-solid fa-comments" aria-hidden="true"></i></div></div>
        <div class="stat-card"><div class="stat-info"><span class="stat-label">成功率</span><span class="stat-value">{{ stats.total ? (stats.successRate * 100).toFixed(1) + '%' : '—' }}</span></div><div class="stat-icon-wrapper icon-emerald"><i class="fa-solid fa-circle-check" aria-hidden="true"></i></div></div>
        <div class="stat-card"><div class="stat-info"><span class="stat-label">平均耗时</span><span class="stat-value">{{ stats.total ? seconds(stats.avgMs) : '—' }}</span><span class="runs-hint">95% 在 {{ stats.total ? seconds(stats.p95Ms) : '—' }} 内</span></div><div class="stat-icon-wrapper icon-amber"><i class="fa-solid fa-stopwatch" aria-hidden="true"></i></div></div>
        <div class="stat-card"><div class="stat-info"><span class="stat-label">token</span><span class="stat-value">{{ Number(stats.promptTokens + stats.completionTokens).toLocaleString() }}</span><span class="runs-hint">问 {{ stats.promptTokens }} · 答 {{ stats.completionTokens }}</span></div><div class="stat-icon-wrapper icon-purple"><i class="fa-solid fa-coins" aria-hidden="true"></i></div></div>
      </section>
      <p class="runs-hint">不含页面试运行。记录保留 30 天。</p>
      <div v-if="!stats.total" class="empty-state"><h4>这段时间没有调用</h4></div>
      <template v-else>
        <div class="table-view-card">
          <h3 class="runs-card-title">每天调用量 <span class="runs-hint">红色是出错的部分</span></h3>
          <ul class="runs-bars">
            <li v-for="d in stats.days" :key="d.date" :title="`${d.date}：${d.total} 次，出错 ${d.failed} 次`">
              <span v-if="d.total" class="runs-column" :style="{ '--h': d.total / peak, '--bad': d.failed / d.total }"></span>
              <span class="runs-day">{{ d.date.slice(5) }}</span>
              <span class="runs-sr">{{ d.total }} 次，出错 {{ d.failed }} 次</span>
            </li>
          </ul>
        </div>
        <div class="table-view-card">
          <h3 class="runs-card-title">节点走了哪个出口</h3>
          <div class="table-responsive-wrapper">
            <table class="agent-table">
              <thead><tr><th scope="col">节点</th><th scope="col">出口</th><th scope="col">次数</th><th scope="col">占比</th></tr></thead>
              <tbody>
                <tr v-for="e in stats.exits" :key="e.nodeId + e.port">
                  <td><span class="table-agent-title">{{ typeLabel(e.type) }}</span> <span class="spec-badge">{{ e.nodeId }}</span></td>
                  <td>{{ portLabel(e.type, e.port) }}</td>
                  <td class="runs-num">{{ e.count }}</td>
                  <td class="runs-num">{{ (e.count / stats.total * 100).toFixed(1) }}%</td>
                </tr>
                <tr v-if="!stats.exits.length"><td colspan="4" class="muted">没有分支节点</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </template>

    <dialog ref="drawer" class="runs-drawer" aria-labelledby="run-title" closedby="any" @click="closeOnBackdrop">
      <div v-if="detail" class="runs-drawer-body">
        <header>
          <h2 id="run-title">运行详情</h2>
          <button type="button" class="runs-btn" aria-label="关闭" @click="drawer.close()">✕</button>
        </header>
        <p class="runs-hint">{{ formatTime(detail.row.startedAt) }} · {{ STATUS[detail.row.status]?.label }} · {{ seconds(detail.row.durationMs) }} · {{ detail.row.tokens }} token</p>
        <h3>问</h3><p class="runs-bubble">{{ detail.row.message }}</p>
        <h3>答</h3><p class="runs-bubble">{{ detail.row.reply || '—' }}</p>
        <p v-if="detail.error" class="runs-error">{{ detail.error }}</p>
        <h3>走过的节点</h3>
        <ol class="runs-steps">
          <li v-for="(s, i) in detail.steps" :key="i" :class="{ bad: s.port === 'error' }">
            <strong>{{ typeLabel(s.type) }}</strong> <code>{{ s.nodeId }}</code>
            <span v-if="s.port" class="runs-port">{{ portLabel(s.type, s.port) }}</span>
            <span class="runs-num">{{ s.ms }} ms</span>
            <p v-if="s.detail">{{ s.detail }}</p>
          </li>
        </ol>
        <p v-if="!detail.steps.length" class="runs-hint">这一轮没跑完，没有节点记录。</p>
      </div>
    </dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { NODE_TYPES, portLabel } from '../utils/workflowGraph'

const STATUS = {
  SUCCESS: { label: '成功', badge: 'badge-success' }, ERROR: { label: '节点出错', badge: 'badge-warning' },
  FAILED: { label: '失败', badge: 'badge-danger' }, STOPPED: { label: '已停止', badge: 'badge-warning' }
}
const CHANNELS = { api: '开放接口', debug: '页面试运行' }

const props = defineProps({ workflowId: { type: String, default: '' }, active: Boolean })
let id = ''
const tab = ref('list')
const name = ref('')
const error = ref('')
const versions = ref([])
const nodeOptions = ref([])

const emptyFilter = () => ({ keyword: '', status: '', channel: '', version: '', node: '', from: '', to: '' })
const filter = reactive(emptyFilter())
const records = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const loading = ref(false)
const pages = computed(() => Math.max(1, Math.ceil(total.value / size.value)))

const days = ref(7)
const statsVersion = ref('')
const stats = ref(null)
// 页码最多显示 7 个
const pageNumbers = computed(() => {
  const first = Math.max(1, Math.min(page.value - 3, pages.value - 6))
  return Array.from({ length: Math.min(7, pages.value) }, (_, i) => first + i)
})
const peak = computed(() => Math.max(1, ...(stats.value?.days || []).map(d => d.total)))

const drawer = ref(null)
const detail = ref(null)

const typeLabel = type => NODE_TYPES[type]?.label || type
const seconds = ms => ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} 秒`
const formatTime = value => value ? value.replace('T', ' ').slice(0, 19) : '—'

async function load() {
  loading.value = true
  const res = await http.get(`/api/workflows/${id}/runs`, { ...filter, page: page.value, size: size.value })
  loading.value = false
  error.value = res.success ? '' : res.message || '加载失败'
  if (res.success) {
    records.value = res.data.records
    total.value = res.data.total
  }
}

function reload() {
  page.value = 1
  load()
}

function go(n) {
  page.value = n
  load()
}

let keywordTimer
function onKeyword() {
  clearTimeout(keywordTimer)
  keywordTimer = setTimeout(reload, 300)
}

function reset() {
  Object.assign(filter, emptyFilter())
  reload()
}

async function loadStats() {
  const res = await http.get(`/api/workflows/${id}/run-stats`, { days: days.value, version: statsVersion.value })
  error.value = res.success ? '' : res.message || '加载失败'
  if (res.success) stats.value = res.data
}

async function open(runId) {
  const res = await http.get(`/api/workflows/${id}/runs/${runId}`)
  if (!res.success) {
    error.value = res.message || '加载失败'
    return
  }
  detail.value = res.data
  drawer.value.showModal()
}

// 不支持 closedby 的浏览器点遮罩也能关
function closeOnBackdrop(event) {
  if (event.target === drawer.value) drawer.value.close()
}

watch(tab, value => { if (value === 'stats') loadStats() })

// 面板常驻后台页，换工作流或重新打开时再取数
async function open_(workflowId) {
  if (id !== workflowId) {
    id = workflowId
    tab.value = 'list'
    name.value = ''
    records.value = []
    total.value = 0
    stats.value = null
    statsVersion.value = ''
    Object.assign(filter, emptyFilter())
    page.value = 1
  }
  load()
  if (tab.value === 'stats') loadStats()
  const res = await http.get(`/api/workflows/${id}`)
  if (res.success) {
    name.value = res.data.name
    nodeOptions.value = (res.data.definition?.nodes || []).map(n => ({ id: n.id, label: `${typeLabel(n.type)} ${n.id}` }))
  }
  const list = await http.get(`/api/workflows/${id}/versions`)
  if (list.success) versions.value = list.data
}

watch([() => props.active, () => props.workflowId], ([active, workflowId]) => {
  if (active && workflowId) open_(workflowId)
  else drawer.value?.close()
}, { immediate: true })
</script>

<style scoped>
.runs { display: flex; flex-direction: column; gap: 20px; }
.runs .dashboard-header-bar, .runs .stats-grid { margin-block-end: 0; }
.runs-head-actions { display: flex; gap: 10px; align-items: center; }
.runs-edit { text-decoration: none; }
.runs-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; text-decoration: none; cursor: pointer; }
.runs-bar, .runs-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.runs-filters { font-size: 13px; }
.runs-filters label { display: inline-flex; align-items: center; gap: 6px; color: var(--text-secondary); }
.runs-tabs { display: inline-flex; gap: 4px; padding: 4px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.runs-tabs button { display: inline-flex; align-items: center; gap: 7px; padding: 7px 14px; border: 0; border-radius: 9px; background: transparent; color: var(--text-secondary); font: inherit; font-size: 13px; cursor: pointer; }
.runs-tabs button:hover { color: var(--text-primary); }
.runs-tabs button.on { background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-weight: 600; }
.runs-push { margin-inline-start: auto; }
.runs-search { display: flex; align-items: center; gap: 8px; margin-inline-start: auto; inline-size: min(300px, 100%); padding-inline: 12px; block-size: 42px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); color: var(--text-muted); }
.runs-search:focus-within { border-color: var(--accent-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 18%, transparent); }
.runs-search input { flex: 1; min-inline-size: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font: inherit; font-size: 13px; }
.runs-bar .btn-refresh { block-size: 42px; inline-size: 42px; }
.runs-link { border: 0; background: none; color: var(--accent-blue); font-size: 13px; cursor: pointer; }
.runs :focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.runs-search input:focus-visible { outline: 0; }
.runs .pagination-controls { align-items: center; gap: 8px; }
.runs-text { display: block; max-inline-size: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.muted, .runs-hint { color: var(--text-muted); }
.runs-hint { font-size: 12px; font-weight: 400; margin: 0; }
.runs-num { white-space: nowrap; font-variant-numeric: tabular-nums; }
.runs-error { margin: 0; color: var(--accent-rose); font-size: 13px; }
.runs-card-title { margin: 0; padding: 16px 18px 12px; font-size: 14px; color: var(--text-primary); }
.runs-bars { display: flex; align-items: end; gap: 4px; margin: 0; padding: 4px 18px 16px; list-style: none; min-block-size: 150px; }
.runs-bars li { flex: 1; min-inline-size: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.runs-column { inline-size: min(100%, 36px); block-size: calc(4px + var(--h) * 120px); border-radius: 6px 6px 2px 2px; background: linear-gradient(to top, var(--accent-rose) calc(var(--bad) * 100%), var(--accent-blue) calc(var(--bad) * 100%)); }
.runs-day { font-size: 10px; color: var(--text-muted); white-space: nowrap; overflow: hidden; max-inline-size: 100%; }
.runs-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
.runs-drawer { margin: 0 0 0 auto; block-size: 100dvh; max-block-size: 100dvh; inline-size: min(520px, 100%); padding: 0; border: 0; border-inline-start: 1px solid var(--border-color); background: var(--bg-secondary); color: var(--text-primary); overscroll-behavior: contain; }
.runs-drawer::backdrop { background: rgb(0 0 0 / .45); }
.runs-drawer-body { padding: 18px 20px; }
.runs-drawer-body header { display: flex; justify-content: space-between; align-items: center; }
.runs-drawer-body h2 { font-size: 16px; margin: 0; }
.runs-drawer-body h3 { font-size: 12px; color: var(--text-secondary); margin: 16px 0 6px; }
.runs-bubble { margin: 0; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13px; }
.runs-steps { margin: 0; padding: 0 0 0 18px; display: flex; flex-direction: column; gap: 10px; font-size: 13px; }
.runs-steps li.bad { color: var(--accent-rose); }
.runs-steps p { margin: 4px 0 0; color: var(--text-secondary); font-size: 12px; overflow-wrap: anywhere; }
.runs-port { margin-inline: 6px; padding: 1px 8px; border-radius: var(--radius-full); background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-size: 12px; }
</style>
