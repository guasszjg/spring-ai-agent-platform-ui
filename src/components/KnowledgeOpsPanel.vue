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
        <svg class="kop-chart" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" role="img" aria-label="每日趋势">
          <line v-for="g in [0.25, 0.5, 0.75]" :key="g" :x1="0" :x2="W" :y1="H - 18 - g * (H - 28)" :y2="H - 18 - g * (H - 28)" class="kop-grid" />
          <g v-for="(d, i) in trend" :key="d.day">
            <rect :x="x(i) - barW / 2" :y="H - 18 - barH(d.total)" :width="barW" :height="barH(d.total)" class="kop-bar">
              <title>{{ d.day }}：{{ d.total }} 轮，直答率 {{ pct(d.directRate) }}，未命中率 {{ pct(d.missRate) }}</title>
            </rect>
            <text v-if="showLabel(i)" :x="x(i)" :y="H - 4" class="kop-axis">{{ d.day.slice(5) }}</text>
          </g>
          <polyline :points="line('directRate')" class="kop-line-hit" />
          <polyline :points="line('missRate')" class="kop-line-miss" />
        </svg>
      </div>

      <!-- 第二屏：可处理的问题 -->
      <div class="kop-panel">
        <div class="kop-panel-head">
          <div class="kop-tabs">
            <button v-for="t in TABS" :key="t.value" type="button" :class="{ active: tab === t.value }" @click="tab = t.value">
              {{ t.label }}<span class="kop-count">{{ (data[t.value] || []).length }}</span>
            </button>
          </div>
          <span class="kop-muted">{{ TAB_HINT[tab] }}</span>
        </div>
        <div v-if="!rows.length" class="kop-empty-sm">暂无数据</div>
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
import { computed, onMounted, ref, watch } from 'vue'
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
const rows = computed(() => data.value?.[tab.value] || [])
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
}

function pct(v) {
  return v == null ? '暂无' : (v * 100).toFixed(1).replace(/\.0$/, '') + '%'
}
function ms(v) {
  if (v == null) return '—'
  return v >= 1000 ? (v / 1000).toFixed(1) + 's' : v + 'ms'
}

// ---------- 趋势图 ----------
const W = 720
const H = 150
const maxTotal = computed(() => Math.max(1, ...trend.value.map(d => d.total)))
const barW = computed(() => Math.max(4, Math.min(28, (W - 20) / Math.max(1, trend.value.length) * 0.6)))
function x(i) {
  const n = Math.max(1, trend.value.length)
  return 10 + (W - 20) * (i + 0.5) / n
}
function barH(v) {
  return v ? Math.max(2, v / maxTotal.value * (H - 28)) : 0
}
function line(key) {
  return trend.value.map((d, i) => d[key] == null ? null : `${x(i)},${H - 18 - d[key] * (H - 28)}`).filter(Boolean).join(' ')
}
function showLabel(i) {
  const n = trend.value.length
  return n <= 10 || i % Math.ceil(n / 8) === 0 || i === n - 1
}

function openCorrection(r) {
  corr.value = { agentId: r.agentId || props.agentId, conversationId: r.conversationId, messageId: r.messageId }
}

watch([days, channel, filterAgent], load)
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
.kop-chart { width: 100%; height: 160px; }
.kop-grid { stroke: var(--border-color); stroke-dasharray: 3 4; stroke-width: 1; vector-effect: non-scaling-stroke; }
.kop-bar { fill: color-mix(in srgb, var(--accent-blue) 30%, transparent); }
.kop-axis { font-size: 10px; fill: var(--text-muted); text-anchor: middle; }
.kop-line-hit, .kop-line-miss { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; }
.kop-line-hit { stroke: var(--accent-emerald); }
.kop-line-miss { stroke: var(--accent-amber, #d97706); }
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
