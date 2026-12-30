<template>
  <main class="runs">
    <header class="runs-top">
      <RouterLink class="runs-back" to="/dashboard?tab=workflows"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> 工作流</RouterLink>
      <h1>{{ name || '运行日志' }}</h1>
      <div class="runs-tabs" role="group" aria-label="查看内容">
        <button type="button" :class="{ on: tab === 'list' }" :aria-pressed="tab === 'list'" @click="tab = 'list'">记录</button>
        <button type="button" :class="{ on: tab === 'stats' }" :aria-pressed="tab === 'stats'" @click="tab = 'stats'">统计</button>
      </div>
      <RouterLink class="runs-btn" :to="`/workflows/${id}`"><i class="fa-solid fa-pen-ruler" aria-hidden="true"></i> 编排</RouterLink>
    </header>

    <p v-if="error" class="runs-error" role="alert">{{ error }}</p>

    <section v-if="tab === 'list'" aria-label="运行记录">
      <form class="runs-filters" role="search" @submit.prevent="search">
        <input v-model.trim="filter.keyword" type="search" placeholder="搜问题或回复" aria-label="搜问题或回复" autocomplete="off">
        <select v-model="filter.status" aria-label="状态" @change="search">
          <option value="">全部状态</option>
          <option v-for="(s, k) in STATUS" :key="k" :value="k">{{ s.label }}</option>
        </select>
        <select v-model="filter.channel" aria-label="来源" @change="search">
          <option value="">全部来源</option>
          <option v-for="(label, k) in CHANNELS" :key="k" :value="k">{{ label }}</option>
        </select>
        <select v-model="filter.version" aria-label="版本" @change="search">
          <option value="">全部版本</option>
          <option v-for="v in versions" :key="v.version" :value="v.version">v{{ v.version }}</option>
        </select>
        <select v-model="filter.node" aria-label="走过的节点" @change="search">
          <option value="">全部节点</option>
          <option v-for="n in nodeOptions" :key="n.id" :value="n.id">{{ n.label }}</option>
        </select>
        <label>从 <input v-model="filter.from" type="date" :max="filter.to || undefined" @change="search"></label>
        <label>到 <input v-model="filter.to" type="date" :min="filter.from || undefined" @change="search"></label>
        <button type="submit" class="runs-btn primary">查询</button>
        <button type="button" class="runs-btn" @click="reset">重置</button>
      </form>

      <div class="runs-card">
        <table class="agent-table">
          <thead>
            <tr><th scope="col">时间</th><th scope="col">问</th><th scope="col">答</th><th scope="col">状态</th><th scope="col">耗时</th><th scope="col">来源</th><th scope="col">操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in records" :key="row.id">
              <td class="runs-num">{{ formatTime(row.startedAt) }}</td>
              <td class="runs-text" :title="row.message">{{ row.message }}</td>
              <td class="runs-text muted" :title="row.reply">{{ row.reply || '—' }}</td>
              <td><span class="runs-status" :data-status="row.status">{{ STATUS[row.status]?.label || row.status }}</span></td>
              <td class="runs-num">{{ seconds(row.durationMs) }}</td>
              <td class="runs-num">{{ CHANNELS[row.channel] || row.channel }}<template v-if="row.version"> · v{{ row.version }}</template></td>
              <td><button type="button" class="btn-card-action" @click="open(row.id)">查看</button></td>
            </tr>
            <tr v-if="!records.length"><td colspan="7" class="runs-empty">{{ loading ? '正在加载…' : '还没有记录' }}</td></tr>
          </tbody>
        </table>
      </div>

      <nav v-if="total > 0" class="runs-pager" aria-label="分页">
        <span>共 {{ total }} 条</span>
        <select v-model.number="size" aria-label="每页条数" @change="search">
          <option v-for="n in [10, 20, 50]" :key="n" :value="n">{{ n }} 条/页</option>
        </select>
        <button type="button" class="btn-page" aria-label="上一页" :disabled="page <= 1" @click="page--; load()">‹</button>
        <span>{{ page }} / {{ pages }}</span>
        <button type="button" class="btn-page" aria-label="下一页" :disabled="page >= pages" @click="page++; load()">›</button>
      </nav>
    </section>

    <section v-else aria-label="运行统计">
      <div class="runs-filters">
        <div class="runs-tabs" role="group" aria-label="时间范围">
          <button v-for="d in [[1, '今天'], [7, '近 7 天'], [30, '近 30 天']]" :key="d[0]" type="button" :class="{ on: days === d[0] }" :aria-pressed="days === d[0]" @click="days = d[0]; loadStats()">{{ d[1] }}</button>
        </div>
        <select v-model="statsVersion" aria-label="版本" @change="loadStats">
          <option value="">全部版本</option>
          <option v-for="v in versions" :key="v.version" :value="v.version">v{{ v.version }}</option>
        </select>
        <span class="runs-hint">不含页面试运行。记录保留 30 天。</span>
      </div>
      <template v-if="stats">
        <dl class="runs-cards">
          <div><dt>调用量</dt><dd>{{ stats.total }}</dd></div>
          <div><dt>成功率</dt><dd>{{ stats.total ? (stats.successRate * 100).toFixed(1) + '%' : '—' }}</dd></div>
          <div><dt>平均耗时</dt><dd>{{ stats.total ? seconds(stats.avgMs) : '—' }}</dd></div>
          <div><dt>95% 在此以内</dt><dd>{{ stats.total ? seconds(stats.p95Ms) : '—' }}</dd></div>
          <div><dt>token（问 / 答）</dt><dd>{{ stats.promptTokens }} / {{ stats.completionTokens }}</dd></div>
        </dl>
        <div class="runs-card runs-block">
          <h2>每天调用量 <span class="runs-hint">红色是出错的部分</span></h2>
          <ul class="runs-bars">
            <li v-for="d in stats.days" :key="d.date" :title="`${d.date}：${d.total} 次，出错 ${d.failed} 次`">
              <span class="runs-bar" :style="{ '--h': d.total / peak, '--bad': d.total ? d.failed / d.total : 0 }"></span>
              <span class="runs-day">{{ d.date.slice(5) }}</span>
              <span class="runs-sr">{{ d.total }} 次，出错 {{ d.failed }} 次</span>
            </li>
          </ul>
        </div>
        <div class="runs-card runs-block">
          <h2>节点走了哪个出口</h2>
          <table class="agent-table">
            <thead><tr><th scope="col">节点</th><th scope="col">出口</th><th scope="col">次数</th><th scope="col">占比</th></tr></thead>
            <tbody>
              <tr v-for="e in stats.exits" :key="e.nodeId + e.port">
                <td>{{ typeLabel(e.type) }} <code>{{ e.nodeId }}</code></td>
                <td>{{ portLabel(e.type, e.port) }}</td>
                <td class="runs-num">{{ e.count }}</td>
                <td class="runs-num">{{ (e.count / stats.total * 100).toFixed(1) }}%</td>
              </tr>
              <tr v-if="!stats.exits.length"><td colspan="4" class="runs-empty">还没有数据</td></tr>
            </tbody>
          </table>
        </div>
      </template>
    </section>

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
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { http } from '../api/http'
import { NODE_TYPES, portLabel } from '../utils/workflowGraph'

const STATUS = { SUCCESS: { label: '成功' }, ERROR: { label: '节点出错' }, FAILED: { label: '失败' }, STOPPED: { label: '已停止' } }
const CHANNELS = { api: '开放接口', debug: '页面试运行' }

const id = useRoute().params.id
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

function search() {
  page.value = 1
  load()
}

function reset() {
  Object.assign(filter, emptyFilter())
  search()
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

onMounted(async () => {
  load()
  const res = await http.get(`/api/workflows/${id}`)
  if (res.success) {
    name.value = res.data.name
    nodeOptions.value = (res.data.definition?.nodes || []).map(n => ({ id: n.id, label: `${typeLabel(n.type)} ${n.id}` }))
  }
  const list = await http.get(`/api/workflows/${id}/versions`)
  if (list.success) versions.value = list.data
})
</script>

<style scoped>
.runs { max-inline-size: 1280px; margin-inline: auto; padding: 20px 24px 40px; color: var(--text-primary); }
.runs-top { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-block-end: 16px; }
.runs-top h1 { font-size: 18px; margin: 0; margin-inline-end: auto; }
.runs-back { color: var(--text-secondary); text-decoration: none; font-size: 13px; }
.runs-tabs { display: inline-flex; gap: 4px; padding: 4px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.runs-tabs button { border: 0; background: none; color: var(--text-secondary); padding: 6px 14px; border-radius: 8px; cursor: pointer; font-size: 13px; }
.runs-tabs button.on { background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-weight: 600; }
.runs-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; text-decoration: none; cursor: pointer; }
.runs-btn.primary { background: var(--accent-blue); border-color: transparent; color: #fff; }
.runs-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-block-end: 12px; font-size: 13px; }
.runs-filters input, .runs-filters select, .runs-pager select { padding: 7px 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; }
.runs-filters label { display: inline-flex; align-items: center; gap: 6px; color: var(--text-secondary); }
.runs :focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.runs-card { border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); overflow-x: auto; }
.runs-card .agent-table { inline-size: 100%; }
.runs-text { max-inline-size: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.muted, .runs-hint { color: var(--text-secondary); }
.runs-hint { font-size: 12px; }
.runs-num { white-space: nowrap; font-variant-numeric: tabular-nums; }
.runs-empty { text-align: center; color: var(--text-muted); padding-block: 32px; }
.runs-status { display: inline-block; padding: 2px 8px; border-radius: var(--radius-full); font-size: 12px; white-space: nowrap; --tone: var(--accent-emerald); color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
.runs-status[data-status="ERROR"] { --tone: var(--accent-amber); }
.runs-status[data-status="FAILED"] { --tone: var(--accent-rose); }
.runs-status[data-status="STOPPED"] { --tone: var(--text-muted); }
.runs-pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-block-start: 12px; font-size: 13px; color: var(--text-secondary); }
.runs-error { color: var(--accent-rose); font-size: 13px; }
.runs-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin: 0 0 16px; }
.runs-cards div { padding: 14px 16px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); }
.runs-cards dt { font-size: 12px; color: var(--text-secondary); }
.runs-cards dd { margin: 6px 0 0; font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
.runs-block { margin-block-end: 16px; }
.runs-block h2 { font-size: 14px; margin: 0; padding: 14px 16px 12px; }
.runs-bars { display: flex; align-items: end; gap: 4px; margin: 0; padding: 16px; list-style: none; }
.runs-bars li { flex: 1; min-inline-size: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.runs-bar { inline-size: min(100%, 36px); block-size: calc(4px + var(--h) * 120px); border-radius: 6px 6px 2px 2px; background: linear-gradient(to top, var(--accent-rose) calc(var(--bad) * 100%), var(--accent-blue) calc(var(--bad) * 100%)); }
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
