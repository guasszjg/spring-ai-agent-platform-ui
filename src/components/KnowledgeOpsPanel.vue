<template>
  <section class="kop" :class="{ 'debug-workspace': !!agentId }">
    <div class="kop-head">
      <div v-if="agentId" class="workspace-heading">
        <h2>知识运营</h2>
        <p>看 FAQ 直答答得怎么样：哪些问题没命中、哪些差一点就命中，点「纠错」直接补到知识库。</p>
      </div>
      <div class="kop-filters">
        <div class="kop-seg">
          <button v-for="d in DAYS" :key="d.value" type="button" :class="{ active: days === d.value }" @click="days = d.value">{{ d.label }}</button>
        </div>
        <select v-model="channel" class="kop-select">
          <option v-for="c in CHANNELS" :key="c.value" :value="c.value">{{ c.label }}</option>
        </select>
        <select v-if="kbId" v-model="filterAgent" class="kop-select">
          <option value="">全部智能体</option>
          <option v-for="a in data?.agents || []" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
        <button type="button" class="btn-secondary kop-btn" :disabled="loading" @click="load"><i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i></button>
      </div>
    </div>

    <div v-if="!data" class="kop-empty"><i class="fa-solid fa-spinner fa-spin"></i></div>
    <template v-else>
      <p v-if="!s.total" class="kop-note">
        {{ data.from }} ～ {{ data.to }} {{ channelText }}没有对话记录。
        <template v-if="data.debugTotal">
          调试页有 {{ data.debugTotal }} 轮对话，默认不算在线上里。
          <button type="button" class="kop-link" @click="channel = 'debug'">切到「调试」看</button>
        </template>
        <template v-else>看板从这一版起开始记录，之前的对话不统计。</template>
      </p>

      <div class="kop-cards">
        <div class="kop-card">
          <span>对话轮次</span><strong>{{ s.total }}</strong>
          <em>尝试直答 {{ s.attempted }}，未尝试 {{ s.skipped }}</em>
        </div>
        <div class="kop-card is-good">
          <span>FAQ 直答率</span><strong>{{ pct(s.directRate) }}</strong>
          <em>命中 {{ s.hits }} / 尝试 {{ s.attempted }}</em>
        </div>
        <div class="kop-card" :class="{ 'is-warn': (s.missRate || 0) > 0.3 }">
          <span>业务未命中率</span><strong>{{ pct(s.missRate) }}</strong>
          <em>未命中 {{ s.misses }}，技术异常 {{ s.technical }} 另计</em>
        </div>
        <div class="kop-card">
          <span>模型兜底率</span><strong>{{ pct(s.fallbackRate) }}</strong>
          <em>交给模型 {{ s.fallback }}，固定回答 {{ s.fixed }}</em>
        </div>
        <div class="kop-card">
          <span>首字 P50 / P95</span><strong>{{ ms(s.directP50) }} / {{ ms(s.directP95) }}</strong>
          <em>直答；模型 {{ ms(s.modelP50) }} / {{ ms(s.modelP95) }}</em>
        </div>
        <div class="kop-card" :class="{ 'is-warn': data.pendingCorrections > 0 || s.failed > 0 }">
          <span>待处理</span><strong>{{ data.pendingCorrections }}</strong>
          <em>纠错待审核；失败 {{ s.failed }} 轮</em>
        </div>
      </div>

      <!-- 趋势：柱子是轮次，线是直答率 -->
      <div class="kop-panel">
        <div class="kop-panel-head">
          <strong>每日趋势</strong>
          <span class="kop-legend"><i class="lg-bar"></i>轮次 <i class="lg-hit"></i>直答率 <i class="lg-miss"></i>未命中率</span>
        </div>
        <div ref="chartBox" class="kop-chart-box">
          <svg class="kop-chart" :width="W" :height="H" :viewBox="`0 0 ${W} ${H}`" role="img" aria-label="每日趋势">
            <!-- 左轴：轮次；右轴：比例 -->
            <g v-for="g in [0, 0.5, 1]" :key="g">
              <line :x1="PL" :x2="W - PR" :y1="y(g)" :y2="y(g)" class="kop-grid" />
              <text :x="PL - 8" :y="y(g) + 4" class="kop-axis kop-axis-l">{{ Math.round(maxTotal * g) }}</text>
              <text :x="W - PR + 8" :y="y(g) + 4" class="kop-axis kop-axis-r">{{ g * 100 }}%</text>
            </g>
            <g v-for="(d, i) in trend" :key="d.day">
              <rect :x="x(i) - barW / 2" :y="y(d.total / maxTotal)" :width="barW" :height="Math.max(0, y(0) - y(d.total / maxTotal))" rx="3" class="kop-bar" />
              <text v-if="d.total" :x="x(i)" :y="y(d.total / maxTotal) - 5" class="kop-axis kop-bar-num">{{ d.total }}</text>
              <text v-if="showLabel(i)" :x="x(i)" :y="H - 6" class="kop-axis">{{ d.day.slice(5) }}</text>
            </g>
            <polyline :points="line('directRate')" class="kop-line-hit" />
            <polyline :points="line('missRate')" class="kop-line-miss" />
            <g v-for="(d, i) in trend" :key="'p' + d.day">
              <circle v-if="d.directRate != null" :cx="x(i)" :cy="y(d.directRate)" r="3.5" class="kop-dot-hit" />
              <circle v-if="d.missRate != null" :cx="x(i)" :cy="y(d.missRate)" r="3.5" class="kop-dot-miss" />
              <!-- 整列透明热区，悬停显示当天数字 -->
              <rect :x="x(i) - step / 2" :y="PT" :width="step" :height="y(0) - PT" class="kop-hot" @mouseenter="hover = i" @mouseleave="hover = -1" />
            </g>
          </svg>
          <div v-if="hover >= 0 && trend[hover]" class="kop-tip" :style="{ left: Math.min(x(hover) + 12, W - 170) + 'px' }">
            <strong>{{ trend[hover].day }}</strong>
            <span>轮次 {{ trend[hover].total }}</span>
            <span>直答率 {{ pct(trend[hover].directRate) }}</span>
            <span>未命中率 {{ pct(trend[hover].missRate) }}</span>
          </div>
        </div>
      </div>

      <!-- 第二屏：可处理的问题 -->
      <div class="kop-panel">
        <div class="kop-panel-head">
          <div class="kop-tabs">
            <button v-for="t in TABS" :key="t.value" type="button" :class="{ active: tab === t.value }" @click="tab = t.value">
              {{ t.label }}<span class="kop-count">{{ data.listCounts?.[t.value] ?? 0 }}</span>
            </button>
          </div>
          <span class="kop-muted">{{ TAB_HINT[tab] }}</span>
        </div>
        <div v-if="listLoading && !rows.length" class="kop-empty-sm"><i class="fa-solid fa-spinner fa-spin"></i></div>
        <div v-else-if="!rows.length" class="kop-empty-sm">暂无数据</div>
        <table v-else class="kop-table">
          <thead>
            <tr>
              <th>用户问题</th>
              <th class="kop-num">次数</th>
              <th v-if="tab === 'frequent'" class="kop-num">直答</th>
              <th>{{ tab === 'frequent' ? '' : '最接近的 FAQ' }}</th>
              <th v-if="kbId">智能体</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.question + r.messageId">
              <td class="kop-q">{{ r.question }}</td>
              <td class="kop-num">{{ r.count }}</td>
              <td v-if="tab === 'frequent'" class="kop-num">{{ r.hits }}</td>
              <td class="kop-muted">
                <template v-if="tab !== 'frequent' && r.topQuestion">
                  {{ r.topQuestion }}
                  <span v-if="r.topScore != null" class="kop-score" :class="{ near: r.threshold != null && r.topScore >= r.threshold - 0.05 }">
                    {{ Number(r.topScore).toFixed(3) }}<template v-if="r.threshold != null"> / {{ r.threshold }}</template>
                  </span>
                </template>
              </td>
              <td v-if="kbId" class="kop-muted">{{ r.agentName }}</td>
              <td class="kop-act">
                <span v-if="r.correction" class="kop-chip">{{ CORR_TEXT[r.correction] }}</span>
                <button v-else-if="r.messageId && r.conversationId" type="button" class="kop-link" @click="openCorrection(r)">纠错</button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="listTotal" class="logs-pager">
          <div class="logs-pager-info">
            <span>共 {{ listTotal }} 条</span>
            <select v-model.number="listSize" class="logs-size-select">
              <option :value="10">10 条/页</option>
              <option :value="20">20 条/页</option>
              <option :value="50">50 条/页</option>
            </select>
          </div>
          <div class="logs-pager-controls">
            <button type="button" :disabled="listPage <= 1" @click="listPage--"><i class="fa-solid fa-chevron-left"></i> 上一页</button>
            <span class="logs-page-indicator">第 {{ listPage }} / {{ listPages }} 页</span>
            <button type="button" :disabled="listPage >= listPages" @click="listPage++">下一页 <i class="fa-solid fa-chevron-right"></i></button>
          </div>
        </div>
      </div>
      <p v-if="data.writeFailures" class="kop-muted">提示：服务启动以来有 {{ data.writeFailures }} 轮没能写入统计，数字可能偏少。</p>
    </template>

    <LogCorrectionDialog
      :open="!!corr"
      :agent-id="corr?.agentId || ''"
      :conversation-id="corr?.conversationId || ''"
      :message-id="corr?.messageId || ''"
      @close="corr = null"
      @changed="load"
    />
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import LogCorrectionDialog from './LogCorrectionDialog.vue'

const props = defineProps({
  kbId: { type: String, default: '' },
  agentId: { type: String, default: '' }
})
const { showToast } = useToast()

const DAYS = [{ value: 1, label: '今天' }, { value: 7, label: '7 天' }, { value: 30, label: '30 天' }]
const CHANNELS = [
  { value: 'prod', label: '线上渠道' },
  { value: 'api', label: '开放接口' },
  { value: 'share', label: '分享链接' },
  { value: 'im', label: '第三方机器人' },
  { value: 'debug', label: '调试' },
  { value: 'all', label: '全部（含调试）' }
]
const TABS = [
  { value: 'topMisses', label: '常见未命中' },
  { value: 'nearThreshold', label: '接近门槛' },
  { value: 'frequent', label: '高频问题' }
]
const TAB_HINT = {
  topMisses: '正常匹配了但没命中的问题，按次数排',
  nearThreshold: '分数差 0.05 以内没过门槛，多半加个相似问法就能命中',
  frequent: '问得最多的问题'
}
const CORR_TEXT = { PENDING: '纠错待审核', APPLIED: '已纠错', IGNORED: '无需处理' }

const days = ref(7)
const channel = ref('prod')
const filterAgent = ref('')
const tab = ref('topMisses')
const data = ref(null)
const loading = ref(false)
const corr = ref(null)

const s = computed(() => data.value?.summary || {})
const trend = computed(() => data.value?.trend || [])
const rows = ref([])
const listTotal = ref(0)
const listPage = ref(1)
const listSize = ref(10)
const listLoading = ref(false)
const listPages = computed(() => Math.max(1, Math.ceil(listTotal.value / listSize.value)))
const channelText = computed(() => CHANNELS.find(c => c.value === channel.value)?.label || '')

const url = computed(() => props.kbId
  ? `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/ops`
  : `/api/agents/${encodeURIComponent(props.agentId)}/ops`)

async function load() {
  loading.value = true
  const res = await http.get(url.value, { days: days.value, channel: channel.value, agentId: props.kbId ? filterAgent.value : '' })
  loading.value = false
  if (!res.success) {
    showToast(res.message || '加载失败', 'error')
    return
  }
  data.value = res.data
  loadList()
}

async function loadList() {
  listLoading.value = true
  const res = await http.get(`${url.value}/list`, {
    type: tab.value, days: days.value, channel: channel.value, agentId: props.kbId ? filterAgent.value : '',
    page: listPage.value, size: listSize.value
  })
  listLoading.value = false
  if (!res.success) {
    showToast(res.message || '加载失败', 'error')
    return
  }
  rows.value = res.data?.records || []
  listTotal.value = res.data?.total || 0
  if (!rows.value.length && listPage.value > 1) listPage.value = Math.max(1, listPages.value)
}

function pct(v) {
  return v == null ? '暂无' : (v * 100).toFixed(1).replace(/\.0$/, '') + '%'
}
function ms(v) {
  if (v == null) return '—'
  return v >= 1000 ? (v / 1000).toFixed(1) + 's' : v + 'ms'
}

// ---------- 趋势图：按容器实际宽度画，文字不会被拉伸 ----------
const chartBox = ref(null)
const W = ref(720)
const H = 190
const PL = 36
const PR = 44
const PT = 18
const PB = 26
const hover = ref(-1)
let ro = null
const maxTotal = computed(() => {
  const m = Math.max(1, ...trend.value.map(d => d.total))
  return m <= 4 ? 4 : Math.ceil(m / 2) * 2
})
const step = computed(() => (W.value - PL - PR) / Math.max(1, trend.value.length))
const barW = computed(() => Math.max(6, Math.min(36, step.value * 0.5)))
function x(i) {
  return PL + step.value * (i + 0.5)
}
function y(ratio) {
  return PT + (1 - Math.max(0, Math.min(1, ratio))) * (H - PT - PB)
}
function line(key) {
  return trend.value.map((d, i) => d[key] == null ? null : `${x(i)},${y(d[key])}`).filter(Boolean).join(' ')
}
function showLabel(i) {
  const n = trend.value.length
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W.value - PL - PR) / 56))))
  return i % every === 0 || i === n - 1
}
watch(chartBox, el => {
  ro?.disconnect()
  if (!el) return
  ro = new ResizeObserver(entries => { W.value = Math.max(320, Math.floor(entries[0].contentRect.width)) })
  ro.observe(el)
})
onBeforeUnmount(() => ro?.disconnect())

function openCorrection(r) {
  corr.value = { agentId: r.agentId || props.agentId, conversationId: r.conversationId, messageId: r.messageId }
}

watch([days, channel, filterAgent], () => { listPage.value = 1; load() })
watch(tab, () => { listPage.value = 1; loadList() })
watch(listSize, () => { listPage.value = 1; loadList() })
watch(listPage, loadList)
watch(() => props.kbId + props.agentId, () => { filterAgent.value = ''; load() })
onMounted(load)
</script>

<style scoped>
.kop { display: flex; flex-direction: column; gap: 14px; }
.kop-head { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.kop-filters { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.kop-seg { display: inline-flex; gap: 2px; padding: 3px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); }
.kop-seg button { padding: 4px 12px; font: inherit; font-size: 12.5px; color: var(--text-secondary); background: transparent; border: none; border-radius: 8px; cursor: pointer; }
.kop-seg button.active { color: var(--text-primary); font-weight: 600; background: var(--bg-card); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.kop-select { height: 32px; padding: 0 10px; font: inherit; font-size: 12.5px; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; }
.kop-btn { height: 32px; width: 34px; padding: 0; }
.kop-note { margin: 0; padding: 10px 14px; font-size: 12.5px; line-height: 1.6; color: var(--text-secondary); background: var(--bg-input); border-radius: 10px; }
.kop-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 10px; }
.kop-card { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.kop-card span { font-size: 12px; color: var(--text-muted); }
.kop-card strong { font-size: 24px; font-weight: 700; color: var(--text-primary); }
.kop-card em { font-style: normal; font-size: 11.5px; color: var(--text-muted); }
.kop-card.is-good strong { color: var(--accent-emerald); }
.kop-card.is-warn strong { color: var(--accent-amber, #d97706); }
.kop-panel { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.kop-panel-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: 13px; color: var(--text-primary); }
.kop-legend { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); }
.kop-legend i { display: inline-block; width: 12px; height: 8px; border-radius: 2px; margin-left: 6px; }
.lg-bar { background: color-mix(in srgb, var(--accent-blue) 30%, transparent); }
.lg-hit { height: 2px !important; background: var(--accent-emerald); }
.lg-miss { height: 2px !important; background: var(--accent-amber, #d97706); }
.kop-chart-box { position: relative; width: 100%; }
.kop-chart { display: block; }
.kop-grid { stroke: var(--border-color); stroke-dasharray: 3 4; stroke-width: 1; }
.kop-bar { fill: color-mix(in srgb, var(--accent-blue) 28%, transparent); }
.kop-axis { font-size: 11px; fill: var(--text-muted); text-anchor: middle; font-variant-numeric: tabular-nums; }
.kop-axis-l { text-anchor: end; }
.kop-axis-r { text-anchor: start; }
.kop-bar-num { fill: var(--text-secondary); }
.kop-line-hit, .kop-line-miss { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.kop-line-hit { stroke: var(--accent-emerald); }
.kop-line-miss { stroke: var(--accent-amber, #d97706); }
.kop-dot-hit, .kop-dot-miss { stroke: var(--bg-card); stroke-width: 1.5; }
.kop-dot-hit { fill: var(--accent-emerald); }
.kop-dot-miss { fill: var(--accent-amber, #d97706); }
.kop-hot { fill: transparent; cursor: default; }
.kop-hot:hover { fill: color-mix(in srgb, var(--accent-blue) 6%, transparent); }
.kop-tip { position: absolute; top: 8px; display: flex; flex-direction: column; gap: 2px; min-width: 150px; padding: 8px 10px; font-size: 12px; color: var(--text-secondary); background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); pointer-events: none; }
.kop-tip strong { color: var(--text-primary); }
.kop-tabs { display: flex; gap: 6px; }
.kop-tabs button { display: inline-flex; align-items: center; gap: 5px; padding: 4px 12px; font: inherit; font-size: 12.5px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer; }
.kop-tabs button.active { color: var(--brand-text, var(--accent-blue)); border-color: var(--brand, var(--accent-blue)); font-weight: 600; }
.kop-count { padding: 0 6px; font-size: 11px; line-height: 16px; border-radius: 8px; color: var(--text-muted); background: var(--bg-card); }
.kop-muted { font-size: 12px; color: var(--text-muted); }
.kop-empty { padding: 48px 0; text-align: center; color: var(--text-muted); }
.kop-empty-sm { padding: 24px 0; text-align: center; font-size: 13px; color: var(--text-muted); }
.kop-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.kop-table th { padding: 7px 10px; text-align: left; font-size: 12px; font-weight: 500; color: var(--text-muted); border-bottom: 1px solid var(--border-color); }
.kop-table td { padding: 8px 10px; border-bottom: 1px solid var(--border-color); color: var(--text-primary); vertical-align: middle; }
.kop-table tr:last-child td { border-bottom: none; }
.kop-q { max-width: 360px; }
.kop-num { width: 56px; text-align: right; font-variant-numeric: tabular-nums; }
.kop-score { margin-left: 6px; padding: 0 6px; font-size: 11px; border-radius: 8px; color: var(--text-muted); background: var(--bg-input); }
.kop-score.near { color: var(--accent-amber, #d97706); background: rgba(217, 119, 6, 0.12); }
.kop-act { width: 96px; text-align: right; white-space: nowrap; }
.kop-link { padding: 0; font: inherit; font-size: 12.5px; color: var(--brand-text, var(--accent-blue)); background: none; border: none; cursor: pointer; }
.kop-chip { padding: 0 8px; font-size: 11px; line-height: 18px; border-radius: 9px; color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
</style>
