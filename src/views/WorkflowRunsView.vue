<template>
  <div class="debug-page">
    <header class="debug-header">
      <div class="debug-header-left">
        <RouterLink to="/dashboard?tab=workflows" class="btn-back-nav">
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
          <span>返回工作流列表</span>
        </RouterLink>
        <div class="header-agent-badge">
          <h2 class="header-agent-title">
            <span>{{ name || '加载中…' }}</span>
            <span v-if="name" class="header-tag-pill" :class="releaseState === 'ONLINE' ? 'published' : 'draft'">{{ releaseText }}</span>
          </h2>
          <div class="debug-tabs">
            <RouterLink class="debug-tab runs-tab-link" :to="`/workflows/${id}`">编排</RouterLink>
            <button type="button" class="debug-tab" :class="{ active: tab === 'access' }" @click="tab = 'access'">访问</button>
            <button type="button" class="debug-tab" :class="{ active: tab === 'list' }" @click="tab = 'list'">日志</button>
            <button type="button" class="debug-tab" :class="{ active: tab === 'stats' }" @click="tab = 'stats'">监测</button>
            <button type="button" class="debug-tab" :class="{ active: tab === 'eval' }" @click="tab = 'eval'">评测</button>
            <button type="button" class="debug-tab" :class="{ active: tab === 'tasks' }" @click="tab = 'tasks'">任务</button>
          </div>
        </div>
      </div>
      <div class="debug-header-right">
        <button type="button" class="btn-theme-toggle" aria-label="切换深浅色" @click="toggleTheme">
          <i :class="theme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon'" aria-hidden="true"></i>
        </button>
      </div>
    </header>

    <div v-if="tab === 'access'" class="publish-hub">
      <aside class="publish-hub-nav" aria-label="发布渠道导航">
        <div class="publish-nav-group">
          <div class="publish-nav-group-head">原生渠道</div>
          <div class="publish-nav-items">
            <button type="button" class="publish-nav-item" :class="{ active: channel === 'web' }" @click="channel = 'web'">
              <span class="publish-nav-native-icon icon-web"><i class="fa-solid fa-link" aria-hidden="true"></i></span>
              <span class="publish-nav-label">Web 分享应用</span>
            </button>
            <button type="button" class="publish-nav-item" :class="{ active: channel === 'api' }" @click="channel = 'api'">
              <span class="publish-nav-native-icon icon-api"><i class="fa-solid fa-code" aria-hidden="true"></i></span>
              <span class="publish-nav-label">开放服务 API</span>
            </button>
          </div>
        </div>
        <div class="publish-nav-group">
          <div class="publish-nav-group-head">第三方发布渠道</div>
          <div class="publish-nav-items">
            <button v-for="ch in PUBLISH_CHANNELS" :key="ch.type" type="button" class="publish-nav-item" :class="{ active: channel === ch.type }" @click="channel = ch.type">
              <img :src="ch.icon" alt="" class="publish-nav-brand-icon">
              <span class="publish-nav-label">{{ ch.name }}</span>
              <span v-if="channelCounts[ch.type] > 0" class="publish-nav-count">{{ channelCounts[ch.type] }}</span>
            </button>
          </div>
        </div>
      </aside>
      <div class="publish-hub-main">
        <p v-if="channel === 'web' && name && releaseState !== 'ONLINE'" class="runs-error" role="status">工作流还没上线。链接要上线后才能用。</p>
        <template v-if="shareTarget">
          <ShareLinksPanel v-if="channel === 'web'" :agent="shareTarget" can-manage />
          <WorkflowApiPanel v-else-if="channel === 'api'" :workflow-id="id" :online="releaseState === 'ONLINE'" :inputs="shareTarget.promptVariables" />
          <PublishChannelsPanel v-else :agent="shareTarget" :channel-type="channel" can-manage @changed="loadChannelCounts" />
        </template>
      </div>
    </div>

    <section v-else-if="tab === 'list'" class="debug-workspace logs-workspace">
      <div class="workspace-heading">
        <h2>日志</h2>
        <p>记录这个工作流的每一次运行。内容已脱敏，保留 30 天。</p>
      </div>

      <div class="logs-toolbar">
        <label class="logs-filter">
          <i class="fa-regular fa-calendar" aria-hidden="true"></i>
          <select v-model="range" aria-label="时间" @change="reload">
            <option value="today">今天</option>
            <option value="7days">过去 7 天</option>
            <option value="30days">过去 30 天</option>
            <option value="all">全部时间</option>
          </select>
        </label>
        <label class="logs-filter">
          <select v-model="filter.status" aria-label="状态" @change="reload">
            <option value="">全部状态</option>
            <option v-for="(s, k) in STATUS" :key="k" :value="k">{{ s.label }}</option>
          </select>
        </label>
        <label class="logs-filter">
          <select v-model="filter.channel" aria-label="来源" @change="reload">
            <option value="">全部来源</option>
            <option v-for="(label, k) in CHANNELS" :key="k" :value="k">{{ label }}</option>
          </select>
        </label>
        <label class="logs-filter">
          <select v-model="filter.version" aria-label="版本" @change="reload">
            <option value="">全部版本</option>
            <option v-for="v in versions" :key="v.version" :value="v.version">v{{ v.version }}</option>
          </select>
        </label>
        <label class="logs-filter">
          <select v-model="filter.node" aria-label="走过的节点" @change="reload">
            <option value="">全部节点</option>
            <option v-for="n in nodeOptions" :key="n.id" :value="n.id">{{ n.label }}</option>
          </select>
        </label>
        <label class="logs-filter">
          <select v-model="filter.feedback" aria-label="评价" @change="reload">
            <option value="">全部评价</option>
            <option value="up">好评</option>
            <option value="down">差评</option>
          </select>
        </label>
        <div class="logs-search">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <input v-model.trim="filter.keyword" type="search" placeholder="搜索" aria-label="搜问题或回复" @input="onKeyword">
        </div>
        <button type="button" class="btn-refresh" title="刷新" aria-label="刷新" @click="load"><i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }" aria-hidden="true"></i></button>
      </div>

      <p v-if="error" class="runs-error" role="alert">{{ error }}</p>

      <div class="logs-table-card">
        <table class="logs-table">
          <thead>
            <tr><th>用户问</th><th>回复</th><th>状态</th><th>耗时</th><th>来源</th><th>时间</th></tr>
          </thead>
          <tbody>
            <tr v-if="!records.length"><td colspan="6" class="logs-empty">{{ loading ? '加载中…' : '该时间范围内暂无记录' }}</td></tr>
            <tr v-for="row in records" :key="row.id" tabindex="0" @click="open(row.id)" @keydown.enter="open(row.id)">
              <td><div class="logs-title-cell"><i class="fa-regular fa-comment-dots" aria-hidden="true"></i><span class="runs-text" :title="row.message">{{ row.message }}</span></div></td>
              <td><span class="runs-text logs-na" :title="row.reply">{{ row.reply || '—' }}</span></td>
              <td><div class="badge-status" :class="STATUS[row.status]?.badge"><span class="status-dot"></span><span>{{ STATUS[row.status]?.label || row.status }}</span></div><i v-if="row.feedback" class="runs-thumb" :class="row.feedback === 'up' ? 'fa-solid fa-thumbs-up good' : 'fa-solid fa-thumbs-down poor'" :title="row.feedback === 'up' ? '好评' : '差评'"></i></td>
              <td>{{ seconds(row.durationMs) }}</td>
              <td>{{ CHANNELS[row.channel] || row.channel }}<template v-if="row.version"> · v{{ row.version }}</template></td>
              <td>{{ formatTime(row.startedAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="records.length > 0" class="logs-pager">
        <div class="logs-pager-info">
          <span>共 {{ total }} 条记录</span>
          <select v-model.number="size" class="logs-size-select" aria-label="每页条数" @change="reload">
            <option :value="10">10 条/页</option>
            <option :value="20">20 条/页</option>
            <option :value="50">50 条/页</option>
          </select>
        </div>
        <div class="logs-pager-controls">
          <button type="button" :disabled="page <= 1" @click="go(page - 1)"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i> 上一页</button>
          <span class="logs-page-indicator">第 {{ page }} / {{ pages }} 页</span>
          <button type="button" :disabled="page >= pages" @click="go(page + 1)">下一页 <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
        </div>
      </div>
    </section>

    <section v-else-if="tab === 'tasks'" class="debug-workspace logs-workspace">
      <div class="workspace-heading">
        <h2>任务</h2>
        <p>不用对话，自动或成批地跑这个工作流。</p>
      </div>
      <WorkflowTasksPanel v-if="shareTarget" :workflow-id="id" :online="releaseState === 'ONLINE'" :inputs="shareTarget.promptVariables" />
    </section>

    <section v-else-if="tab === 'eval'" class="debug-workspace logs-workspace">
      <div class="workspace-heading">
        <h2>评测</h2>
        <p>用一套固定的题检查版本，改完流程跑一遍就知道好坏。</p>
      </div>
      <WorkflowEvalPanel :workflow-id="id" :versions="versions" :nodes="nodeOptions" />
    </section>

    <section v-else class="debug-workspace logs-workspace">
      <div class="workspace-heading">
        <h2>监测</h2>
        <p>调用量、成功率和耗时。不含页面试运行。</p>
      </div>
      <div class="logs-toolbar">
        <label class="logs-filter">
          <i class="fa-regular fa-calendar" aria-hidden="true"></i>
          <select v-model.number="days" aria-label="时间范围" @change="loadStats">
            <option :value="1">今天</option>
            <option :value="7">过去 7 天</option>
            <option :value="30">过去 30 天</option>
          </select>
        </label>
        <label class="logs-filter">
          <select v-model="statsVersion" aria-label="版本" @change="loadStats">
            <option value="">全部版本</option>
            <option v-for="v in versions" :key="v.version" :value="v.version">v{{ v.version }}</option>
          </select>
        </label>
      </div>
      <p v-if="error" class="runs-error" role="alert">{{ error }}</p>
    <template v-if="stats">
      <section class="stats-grid">
        <div class="stat-card"><div class="stat-info"><span class="stat-label">调用量</span><span class="stat-value">{{ stats.total }}</span></div><div class="stat-icon-wrapper icon-blue"><i class="fa-solid fa-comments" aria-hidden="true"></i></div></div>
        <div class="stat-card"><div class="stat-info"><span class="stat-label">成功率</span><span class="stat-value">{{ stats.total ? (stats.successRate * 100).toFixed(1) + '%' : '—' }}</span></div><div class="stat-icon-wrapper icon-emerald"><i class="fa-solid fa-circle-check" aria-hidden="true"></i></div></div>
        <div class="stat-card"><div class="stat-info"><span class="stat-label">平均耗时</span><span class="stat-value">{{ stats.total ? seconds(stats.avgMs) : '—' }}</span><span class="runs-hint">95% 在 {{ stats.total ? seconds(stats.p95Ms) : '—' }} 内</span></div><div class="stat-icon-wrapper icon-amber"><i class="fa-solid fa-stopwatch" aria-hidden="true"></i></div></div>
        <div class="stat-card"><div class="stat-info"><span class="stat-label">token</span><span class="stat-value">{{ Number(stats.promptTokens + stats.completionTokens).toLocaleString() }}</span><span class="runs-hint">问 {{ stats.promptTokens }} · 答 {{ stats.completionTokens }}</span></div><div class="stat-icon-wrapper icon-purple"><i class="fa-solid fa-coins" aria-hidden="true"></i></div></div>
      </section>
      <div v-if="!stats.total" class="logs-table-card logs-empty"><span>这段时间没有调用</span></div>
      <template v-else>
        <div class="logs-table-card">
          <h3 class="runs-card-title">每天调用量 <span class="runs-hint">红色是出错的部分</span></h3>
          <ul class="runs-bars">
            <li v-for="d in stats.days" :key="d.date" :title="`${d.date}：${d.total} 次，出错 ${d.failed} 次`">
              <span v-if="d.total" class="runs-column" :style="{ '--h': d.total / peak, '--bad': d.failed / d.total }"></span>
              <span class="runs-day">{{ d.date.slice(5) }}</span>
              <span class="runs-sr">{{ d.total }} 次，出错 {{ d.failed }} 次</span>
            </li>
          </ul>
        </div>
        <div class="logs-table-card">
          <h3 class="runs-card-title">节点走了哪个出口</h3>
          <div class="table-responsive-wrapper">
            <table class="logs-table">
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
      <WorkflowInsights :workflow-id="id" :stats="stats" :channels="CHANNELS" @open="open" />
    </template>

    </section>

    <div v-if="detail" class="logs-drawer-mask" @click.self="detail = null">
      <aside class="logs-drawer" role="dialog" aria-modal="true" aria-labelledby="run-title">
        <div class="logs-drawer-head">
          <div>
            <h3 id="run-title">运行详情</h3>
            <p>{{ formatTime(detail.row.startedAt) }} · {{ STATUS[detail.row.status]?.label }} · {{ seconds(detail.row.durationMs) }} · {{ detail.row.tokens }} Tokens</p>
          </div>
          <button ref="closeButton" type="button" class="ms-close" aria-label="关闭" @click="detail = null"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        </div>
        <div class="logs-drawer-body">
          <div class="logs-msg logs-msg-user"><div class="logs-msg-role">用户</div><div class="logs-msg-content">{{ detail.row.message }}</div></div>
          <div class="logs-msg"><div class="logs-msg-role">工作流</div><div class="logs-msg-content">{{ detail.row.reply || '—' }}</div></div>
          <p v-if="detail.error" class="runs-error">{{ detail.error }}</p>
          <div class="runs-to-eval">
            <button type="button" class="btn-refresh runs-add" :disabled="added === detail.row.id" @click="addToEval">{{ added === detail.row.id ? '已加入评测' : '加入评测' }}</button>
          </div>
          <div v-if="detail.row.feedback" class="logs-msg"><div class="logs-msg-role">评价</div><div class="logs-msg-content">{{ detail.row.feedback === 'up' ? '好评' : '差评' }}<template v-if="detail.row.feedbackNote">：{{ detail.row.feedbackNote }}</template></div></div>
          <div class="logs-msg">
            <div class="logs-msg-role">走过的节点</div>
            <ol class="runs-steps">
              <li v-for="(s, i) in detail.steps" :key="i" :class="{ bad: s.port === 'error' }">
                <strong>{{ typeLabel(s.type) }}</strong> <code>{{ s.nodeId }}</code>
                <span v-if="s.port" class="runs-port">{{ portLabel(s.type, s.port) }}</span>
                <span class="runs-hint">{{ s.ms }} ms</span>
                <p v-if="s.detail">{{ s.detail }}</p>
              </li>
            </ol>
            <p v-if="!detail.steps.length" class="runs-hint">这一轮没跑完，没有节点记录。</p>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ShareLinksPanel from '../components/ShareLinksPanel.vue'
import PublishChannelsPanel from '../components/PublishChannelsPanel.vue'
import WorkflowApiPanel from '../components/WorkflowApiPanel.vue'
import WorkflowInsights from '../components/WorkflowInsights.vue'
import WorkflowEvalPanel from '../components/WorkflowEvalPanel.vue'
import WorkflowTasksPanel from '../components/WorkflowTasksPanel.vue'
import { PUBLISH_CHANNELS } from '../components/publishChannelsMeta'
import { http } from '../api/http'
import { NODE_TYPES, portLabel } from '../utils/workflowGraph'

const STATUS = {
  SUCCESS: { label: '成功', badge: 'badge-success' }, ERROR: { label: '节点出错', badge: 'badge-warning' },
  FAILED: { label: '失败', badge: 'badge-danger' }, STOPPED: { label: '已停止', badge: 'badge-warning' }
}
const CHANNELS = { api: '开放接口', share: '分享链接', im: 'IM 渠道', debug: '页面试运行', schedule: '定时', webhook: 'Webhook', batch: '批量', subflow: '子流程', agent: '智能体', mcp: 'MCP' }

const route = useRoute()
const id = route.params.id
const tab = ref(['access', 'eval', 'stats', 'tasks'].includes(route.query.tab) ? route.query.tab : 'list')
const shareTarget = ref(null)
const channel = ref('web')
const channelCounts = ref({})

async function loadChannelCounts() {
  const res = await http.get(`/api/agents/${encodeURIComponent(`wf:${id}`)}/publish-channels/summary`)
  if (res.success) channelCounts.value = res.data?.byType || {}
}

// 分享面板按智能体的样子取数据：开始节点里访客要填的项和用到的知识库
function toShareTarget(detail) {
  const nodes = detail.definition?.nodes || []
  const inputs = nodes.find(n => n.type === 'START')?.config?.inputs || []
  return {
    id: `wf:${id}`,
    name: detail.name,
    status: detail.releaseState === 'ONLINE' ? 'RUNNING' : '未上线',
    promptVariables: inputs.filter(i => !i.fromTerminal).map(i => ({ key: i.name, label: i.label || i.name })),
    knowledgeBaseIds: nodes.flatMap(n => n.config?.knowledgeBaseIds || [])
  }
}
const name = ref('')
const error = ref('')
const versions = ref([])
const nodeOptions = ref([])

const emptyFilter = () => ({ keyword: '', status: '', channel: '', version: '', node: '', feedback: '' })
const range = ref('30days')
const day = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
function rangeParams() {
  const back = { today: 0, '7days': 6, '30days': 29 }[range.value]
  return back === undefined ? {} : { from: day(new Date(Date.now() - back * 86400000)) }
}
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
const peak = computed(() => Math.max(1, ...(stats.value?.days || []).map(d => d.total)))

const closeButton = ref(null)
const detail = ref(null)

const typeLabel = type => NODE_TYPES[type]?.label || type
const seconds = ms => ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} 秒`
const formatTime = value => value ? value.replace('T', ' ').slice(0, 19) : '—'

async function load() {
  loading.value = true
  const res = await http.get(`/api/workflows/${id}/runs`, { ...filter, ...rangeParams(), page: page.value, size: size.value })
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
  await nextTick()
  closeButton.value?.focus()
}

watch(tab, value => { if (value === 'stats') loadStats() })

// 日志里的问题直接变成评测题
const added = ref('')
async function addToEval() {
  const row = detail.value.row
  const res = await http.post(`/api/workflows/${id}/eval/cases`, { cases: [{ question: row.message }] })
  if (res.success) added.value = row.id
  else error.value = res.message || '加入失败'
}

const releaseState = ref('')
const releaseText = computed(() => releaseState.value === 'ONLINE' ? '已上线' : releaseState.value === 'OFFLINE' ? '已下线' : '未上线')

const theme = ref(document.documentElement.getAttribute('data-theme') || 'dark')
function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', theme.value)
  localStorage.setItem('theme', theme.value)
}

const onEsc = e => { if (e.key === 'Escape') detail.value = null }
onUnmounted(() => window.removeEventListener('keydown', onEsc))

onMounted(async () => {
  if (tab.value === 'stats') loadStats()
  loadChannelCounts()
  window.addEventListener('keydown', onEsc)
  load()
  const res = await http.get(`/api/workflows/${id}`)
  if (res.success) {
    name.value = res.data.name
    releaseState.value = res.data.releaseState
    shareTarget.value = toShareTarget(res.data)
    nodeOptions.value = (res.data.definition?.nodes || []).map(n => ({ id: n.id, label: `${typeLabel(n.type)} ${n.id}` }))
  }
  const list = await http.get(`/api/workflows/${id}/versions`)
  if (list.success) versions.value = list.data
})
</script>

<style scoped>
/* 内容窄时也占满整宽 */
.debug-page { inline-size: 100%; }
.runs-tab-link { text-decoration: none; }
.runs-add { inline-size: auto; padding-inline: 12px; font-size: 12.5px; }
.runs-thumb { margin-inline-start: 8px; font-size: 12px; }
.runs-thumb.good { color: var(--accent-emerald); }
.runs-thumb.poor { color: var(--accent-rose); }
.logs-workspace > .wi { margin-block-end: 16px; }
.runs-text { display: inline-block; max-inline-size: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: bottom; }
.runs-hint { color: var(--text-muted); font-size: 12px; font-weight: 400; margin: 0; }
.runs-num { white-space: nowrap; font-variant-numeric: tabular-nums; }
.muted { color: var(--text-muted); }
.runs-error { color: var(--accent-rose); font-size: 13px; }
.logs-table tbody tr:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: -2px; }
.logs-empty { display: block; }
td.logs-empty { display: table-cell; }
.logs-workspace .stats-grid { margin-block-end: 16px; }
.logs-workspace > .logs-table-card { margin-block-end: 16px; }
.runs-card-title { margin: 0; padding: 16px 18px 12px; font-size: 14px; color: var(--text-primary); }
.runs-bars { display: flex; align-items: end; gap: 4px; margin: 0; padding: 4px 18px 16px; list-style: none; min-block-size: 150px; }
.runs-bars li { flex: 1; min-inline-size: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.runs-column { inline-size: min(100%, 36px); block-size: calc(4px + var(--h) * 120px); border-radius: 6px 6px 2px 2px; background: linear-gradient(to top, var(--accent-rose) calc(var(--bad) * 100%), var(--accent-blue) calc(var(--bad) * 100%)); }
.runs-day { font-size: 10px; color: var(--text-muted); white-space: nowrap; overflow: hidden; max-inline-size: 100%; }
.runs-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
.runs-steps { margin: 0; padding: 0 0 0 18px; display: flex; flex-direction: column; gap: 10px; font-size: 13px; }
.runs-steps li.bad { color: var(--accent-rose); }
.runs-steps p { margin: 4px 0 0; color: var(--text-secondary); font-size: 12px; overflow-wrap: anywhere; }
.runs-port { margin-inline: 6px; padding: 1px 8px; border-radius: var(--radius-full); background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-size: 12px; }
</style>
