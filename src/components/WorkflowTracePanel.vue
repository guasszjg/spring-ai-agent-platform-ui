<template>
  <section class="wt" :class="{ wide, embedded }" :aria-label="$t('m5039')">
    <header class="wt-head">
      <h3 v-if="!embedded"><i class="fa-solid fa-chart-gantt" aria-hidden="true"></i> {{ $t('m5039') }}</h3>
      <span class="wt-status" :class="status">{{ STATUS[status] }}</span>
      <button type="button" class="wt-icon" :title="copied ? $t('m0007') : $t('m5183')" :aria-label="$t('m5183')" @click="copy">
        <i :class="copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'" aria-hidden="true"></i>
      </button>
      <button v-if="!wide" type="button" class="wt-icon" :title="$t('m5184')" :aria-label="$t('m5184')" @click="openWide">
        <i class="fa-solid fa-up-right-and-down-left-from-center" aria-hidden="true"></i>
      </button>
    </header>

    <dl class="wt-kpis">
      <div><dt>{{ $t('m0764') }}</dt><dd>{{ duration(total) }}</dd></div>
      <div><dt>{{ $t('m0802') }}</dt><dd>{{ nodeCount }}</dd></div>
      <div><dt>{{ $t('m0306') }}</dt><dd>{{ modelCalls }}</dd></div>
      <div>
        <dt>Token</dt>
        <dd v-if="trace.totalTokens" :title="$t('m5185', { p0: trace.promptTokens || 0, p1: trace.completionTokens || 0 })">{{ trace.totalTokens.toLocaleString() }}</dd>
        <dd v-else>-</dd>
      </div>
    </dl>

    <div v-if="shares.length" class="wt-share">
      <div class="wt-share-bar" role="img" :aria-label="shares.map(s => `${s.label} ${s.percent}%`).join('，')">
        <span v-for="s in shares" :key="s.key" :style="{ flexGrow: s.ms, background: s.color }" :title="`${s.label} ${duration(s.ms)}`"></span>
      </div>
      <ul class="wt-legend">
        <li v-for="s in shares" :key="s.key"><i :style="{ background: s.color }" aria-hidden="true"></i>{{ s.label }} <b>{{ duration(s.ms) }}</b> <small>{{ s.percent }}%</small></li>
      </ul>
    </div>

    <p v-if="slowest" class="wt-slow">
      <i class="fa-solid fa-gauge-high" aria-hidden="true"></i>
      {{ $t('m5186') }}<b>{{ slowest.title }}</b>，{{ duration(slowest.ms) }}（{{ percent(slowest.ms) }}%）
    </p>

    <ol class="wt-rows">
      <li v-for="row in rows" :key="row.step.id" :class="[row.step.status, { sub: row.depth > 0 }]" :style="{ '--tone': row.tone, '--depth': row.depth }">
        <button type="button" class="wt-row" :aria-expanded="open.has(row.step.id)" @click="toggle(row.step.id)">
          <span class="wt-dot" aria-hidden="true"><i class="fa-solid" :class="row.step.status === 'running' ? 'fa-circle-notch fa-spin' : row.icon"></i></span>
          <span class="wt-main">
            <span class="wt-line">
              <b>{{ row.title }}</b>
              <code v-if="row.code">{{ row.code }}</code>
              <span v-if="row.port" class="wt-port">{{ row.port }}</span>
              <span class="wt-ms">{{ duration(row.ms) }}</span>
              <i class="fa-solid fa-chevron-down wt-chevron" aria-hidden="true"></i>
            </span>
            <span v-if="row.step.summary" class="wt-summary">{{ row.step.summary }}</span>
            <span class="wt-track" aria-hidden="true"><span :style="bar(row)"></span></span>
          </span>
        </button>

        <div v-if="open.has(row.step.id)" class="wt-detail">
          <p class="wt-timing">{{ $t('m5187') }}{{ duration(row.step.startOffsetMs) }} {{ $t('m5188') }} {{ duration(row.ms) }} {{ $t('m5189') }} {{ percent(row.ms) }}%</p>
          <p v-if="row.step.error" class="wt-error">{{ row.step.error }}</p>
          <template v-for="block in blocks(row.step)" :key="block.title">
            <h4>{{ block.title }}</h4>
            <dl class="wt-kv">
              <div v-for="kv in block.items" :key="kv.key"><dt>{{ kv.key }}</dt><dd>{{ kv.value }}</dd></div>
            </dl>
          </template>
          <template v-if="row.step.detail?.topChunks?.length">
            <h4>{{ $t('m5190') }}</h4>
            <ul class="wt-chunks">
              <li v-for="(chunk, i) in row.step.detail.topChunks" :key="i">
                <span>#{{ i + 1 }} {{ chunk.source }}<small v-if="chunk.score != null">{{ $t('m5191') }} {{ Number(chunk.score).toFixed(3) }}</small></span>
                <p>{{ chunk.snippet }}</p>
              </li>
            </ul>
          </template>
          <button v-if="row.nodeId" type="button" class="wt-locate" @click="locate(row.nodeId)">
            <i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i> {{ $t('m5038') }}
          </button>
        </div>
      </li>
    </ol>

    <dialog v-if="!wide" ref="dialog" class="wt-dialog" closedby="any" :aria-label="$t('m5039')" @close="expanded = false">
      <form method="dialog" class="wt-close"><button type="submit" class="wt-icon" :aria-label="$t('m0381')"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></form>
      <WorkflowTracePanel v-if="expanded" :trace="trace" :live="live" wide @focus="id => { dialog.close(); emit('focus', id) }" />
    </dialog>
  </section>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, reactive, ref } from 'vue'
import { copyToClipboard } from '../utils/clipboard'
import { NODE_TONES, NODE_TYPES, portLabel } from '../utils/workflowGraph'

defineOptions({ name: 'WorkflowTracePanel' })
const props = defineProps({
  trace: { type: Object, required: true },
  live: Boolean,
  wide: Boolean,
  // 放在页签里时不要自己的边框和标题
  embedded: Boolean
})
const emit = defineEmits(['focus'])

const STATUS = { get running() { return t('m0781') }, get ok() { return t('m0783') }, get error() { return t('m5192') } }
const status = computed(() => props.live ? 'running' : props.trace.status || 'ok')

const STAGES = {
  KB_RETRIEVE: { icon: 'fa-book', tone: '#06b6d4' },
  KB_REWRITE: { icon: 'fa-pen-nib', tone: '#14b8a6' },
  EMBEDDING: { icon: 'fa-vector-square', tone: '#0ea5e9' },
  KB_SEARCH: { icon: 'fa-magnifying-glass', tone: '#0891b2' },
  RERANK: { icon: 'fa-arrow-down-wide-short', tone: '#0284c7' },
  LLM: { icon: 'fa-microchip', tone: '#6366f1' },
  TOOL: { icon: 'fa-screwdriver-wrench', tone: '#f97316' },
  VISION: { icon: 'fa-eye', tone: '#8b5cf6' }
}

const steps = computed(() => props.trace.steps || [])
const total = computed(() => props.trace.totalDurationMs
  || Math.max(0, ...steps.value.map(s => s.startOffsetMs + (s.durationMs || 0))))
const parents = computed(() => new Set(steps.value.map(s => s.parentId).filter(Boolean)))
const nodeCount = computed(() => steps.value.filter(s => s.stage === 'NODE').length)
const modelCalls = computed(() => steps.value.filter(s => s.stage === 'LLM').length)

const rows = computed(() => {
  const byId = new Map(steps.value.map(s => [s.id, s]))
  return steps.value.map(step => {
    let depth = 0
    for (let p = byId.get(step.parentId); p && depth < 4; p = byId.get(p.parentId)) depth++
    const detail = step.detail || {}
    const node = step.stage === 'NODE'
    const type = detail.nodeType
    const port = node && detail.port && detail.port !== 'next' ? portLabel(type, detail.port) : ''
    return {
      step, depth, port,
      nodeId: node ? detail.nodeId : '',
      code: node ? detail.nodeId : '',
      title: node ? NODE_TYPES[type]?.label || type : step.name,
      icon: node ? NODE_TYPES[type]?.icon : STAGES[step.stage]?.icon || 'fa-gear',
      tone: node ? NODE_TONES[type] || '#64748b' : STAGES[step.stage]?.tone || '#64748b',
      ms: step.durationMs || 0
    }
  })
})

// 耗时分布只算最底层的步骤，父步骤的时间已经包含在里面
const CATEGORIES = [
  { key: 'model', get label() { return t('m0571') }, color: '#6366f1' },
  { key: 'search', get label() { return t('m2712') }, color: '#06b6d4' },
  { key: 'tool', get label() { return t('m5193') }, color: '#f97316' },
  { key: 'other', get label() { return t('m2977') }, color: '#94a3b8' }
]
function categoryOf(step) {
  const kind = step.stage === 'NODE' ? step.detail?.nodeType : step.stage
  if (['LLM', 'CLASSIFY', 'REWRITE', 'EXTRACT', 'VISION', 'AGENT'].includes(kind)) return 'model'
  if (['RETRIEVE', 'DEEP_RETRIEVE', 'FAQ', 'ENTITY', 'KB_RETRIEVE', 'KB_REWRITE', 'EMBEDDING', 'KB_SEARCH', 'RERANK'].includes(kind)) return 'search'
  if (['TOOL', 'HTTP', 'LOOP'].includes(kind)) return 'tool'
  return 'other'
}
const shares = computed(() => {
  const sum = { model: 0, search: 0, tool: 0, other: 0 }
  for (const s of steps.value) if (!parents.value.has(s.id)) sum[categoryOf(s)] += s.durationMs || 0
  const known = sum.model + sum.search + sum.tool + sum.other
  if (total.value > known) sum.other += total.value - known
  const all = Object.values(sum).reduce((a, b) => a + b, 0)
  return CATEGORIES.filter(c => sum[c.key] > 0).map(c => ({ ...c, ms: sum[c.key], percent: Math.round(sum[c.key] / all * 100) }))
})

const slowest = computed(() => rows.value
  .filter(r => !parents.value.has(r.step.id) && r.ms > 0)
  .reduce((best, r) => !best || r.ms > best.ms ? r : best, null))

const duration = ms => !ms ? '0 ms' : ms < 1000 ? `${Math.round(ms)} ms` : t('m0757', { p0: (ms / 1000).toFixed(2) })
const percent = ms => total.value ? Math.min(100, Math.round(ms / total.value * 100)) : 0
function bar(row) {
  const scale = Math.max(1, total.value)
  const left = Math.min(99, row.step.startOffsetMs / scale * 100)
  return { marginInlineStart: `${left}%`, inlineSize: `${Math.max(1, Math.min(100 - left, row.ms / scale * 100))}%` }
}

const LABELS = {
  get query() { return t('m0293') }, get model() { return t('m0571') }, get streaming() { return t('m4871') }, get messageCount() { return t('m5194') }, get ttftMs() { return t('m5195') },
  get promptTokens() { return t('m0868') }, get completionTokens() { return t('m0870') }, get cachedPromptTokens() { return t('m0869') }, get round() { return t('m0864') },
  get originalQuery() { return t('m0840') }, get effectiveQuery() { return t('m0841') }, get rewritten() { return t('m0842') }, get searchMethod() { return t('m0843') }, get engine() { return t('m0844') },
  topK: 'Top K', get threshold() { return t('m0845') }, get vectorHits() { return t('m0846') }, get keywordHits() { return t('m0847') }, get candidates() { return t('m5196') },
  get inputCandidates() { return t('m0850') }, get outputCandidates() { return t('m0851') }, get hitCount() { return t('m5197') }, get topScore() { return t('m0853') }, get dimension() { return t('m0838') },
  get knowledgeBases() { return t('m0855') }, get knowledgeBase() { return t('m0385') }, get contextBudgetTokens() { return t('m0858') }, get toolName() { return t('m0796') }, get arguments() { return t('m5198') },
  get resultPreview() { return t('m0875') }, get resultLength() { return t('m0874') }, get provider() { return t('m0881') }, get errors() { return t('m0884') }, get reason() { return t('m2969') }, get toolCount() { return t('m0861') }
}
const SKIP = new Set(['inputs', 'outputs', 'topChunks', 'nodeId', 'nodeType', 'port', 'figureSelection'])
const text = v => typeof v === 'boolean' ? (v ? t('m0903') : t('m0904')) : typeof v === 'object' ? JSON.stringify(v) : String(v)
const items = (obj, label = k => k) => Object.entries(obj || {})
  .filter(([, v]) => v !== null && v !== undefined && v !== '')
  .map(([k, v]) => ({ key: label(k), value: text(v) }))

function blocks(step) {
  const detail = step.detail || {}
  const info = Object.fromEntries(Object.entries(detail).filter(([k]) => !SKIP.has(k)))
  return [
    { title: t('m5085'), items: items(detail.inputs, k => LABELS[k] || k) },
    { title: t('m5199'), items: items(detail.outputs) },
    { title: t('m5200'), items: items(info, k => LABELS[k] || k) }
  ].filter(b => b.items.length)
}

const open = reactive(new Set())
const toggle = id => open.has(id) ? open.delete(id) : open.add(id)
const locate = id => emit('focus', id)

const copied = ref(false)
async function copy() {
  copied.value = await copyToClipboard(JSON.stringify(props.trace, null, 2))
  setTimeout(() => { copied.value = false }, 1500)
}

const dialog = ref(null)
const expanded = ref(false)
async function openWide() {
  expanded.value = true
  await nextTick()
  dialog.value.showModal()
}
</script>

<style scoped>
.wt { display: flex; flex-direction: column; gap: 10px; min-inline-size: 0; padding: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); color: var(--text-primary); font-size: 12.5px; container-type: inline-size; }
.wt.wide { border: 0; padding: 18px 22px 22px; }
.wt-head { display: flex; align-items: center; gap: 8px; }
.wt-head h3 { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 13px; }
.wt-head h3 i { color: var(--accent-blue); }
.wt.wide .wt-head { padding-inline-end: 36px; }
.wt.wide .wt-head h3 { font-size: 16px; }
.wt-status { margin-inline-end: auto; padding: 1px 9px; border-radius: 999px; font-size: 11px; color: #059669; background: rgb(16 185 129 / .14); }
.wt-status.running { color: var(--accent-blue); background: color-mix(in srgb, var(--accent-blue) 14%, transparent); }
.wt-status.error { color: var(--accent-rose); background: color-mix(in srgb, var(--accent-rose) 14%, transparent); }
.wt-icon { display: grid; place-items: center; inline-size: 26px; block-size: 26px; border: 0; border-radius: var(--radius-sm); background: none; color: var(--text-secondary); cursor: pointer; }
.wt-icon:hover { background: var(--bg-input); color: var(--text-primary); }

.wt-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 0; }
.wt-kpis div { padding: 7px 9px; border-radius: 10px; background: linear-gradient(145deg, color-mix(in srgb, var(--accent-blue) 11%, transparent), color-mix(in srgb, var(--accent-blue) 4%, transparent)); }
.wt-kpis dt { font-size: 11px; color: var(--text-muted); }
.wt-kpis dd { margin: 2px 0 0; font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@container (max-width: 340px) { .wt-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

.wt-share-bar { display: flex; gap: 2px; block-size: 8px; overflow: hidden; border-radius: 999px; }
.wt-share-bar span { flex-basis: 0; min-inline-size: 3px; }
.wt-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 6px 0 0; padding: 0; list-style: none; font-size: 11.5px; color: var(--text-secondary); }
.wt-legend i { display: inline-block; inline-size: 8px; block-size: 8px; margin-inline-end: 5px; border-radius: 3px; }
.wt-legend b { color: var(--text-primary); font-variant-numeric: tabular-nums; }
.wt-legend small { color: var(--text-muted); }
.wt-slow { margin: 0; padding: 7px 10px; border-radius: 8px; color: #b45309; background: rgb(245 158 11 / .12); }
.wt-slow i { margin-inline-end: 5px; }

.wt-rows { margin: 0; padding: 0; list-style: none; }
.wt-rows > li { margin-inline-start: calc(var(--depth) * 16px); border-block-start: 1px solid color-mix(in srgb, var(--border-color) 60%, transparent); }
.wt-rows > li.sub { border-inline-start: 2px solid color-mix(in srgb, var(--tone) 35%, transparent); }
.wt-row { display: flex; gap: 9px; inline-size: 100%; padding: 8px 4px; border: 0; border-radius: 8px; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.wt-row:hover { background: color-mix(in srgb, var(--tone) 7%, transparent); }
.wt-dot { flex: none; display: grid; place-items: center; inline-size: 24px; block-size: 24px; border-radius: 7px; font-size: 11px; color: var(--tone); background: color-mix(in srgb, var(--tone) 15%, transparent); }
li.sub .wt-dot { inline-size: 20px; block-size: 20px; border-radius: 6px; font-size: 10px; }
.wt-main { display: flex; flex: 1; flex-direction: column; gap: 4px; min-inline-size: 0; }
.wt-line { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.wt-line code { font-size: 11px; color: var(--text-muted); }
.wt-port { padding: 0 7px; border-radius: 999px; font-size: 11px; color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
.wt-ms { margin-inline-start: auto; font-weight: 600; font-variant-numeric: tabular-nums; }
.wt-chevron { font-size: 9px; color: var(--text-muted); transition: rotate .15s; }
.wt-row[aria-expanded="true"] .wt-chevron { rotate: 180deg; }
.wt-summary { color: var(--text-muted); font-size: 11.5px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.wt-track { display: block; block-size: 5px; border-radius: 999px; background: color-mix(in srgb, var(--text-muted) 14%, transparent); overflow: hidden; }
.wt-track span { display: block; block-size: 100%; border-radius: 999px; background: var(--tone); }
li.error .wt-dot, li.error .wt-line b { color: var(--accent-rose); }
li.error .wt-track span { background: var(--accent-rose); }

.wt-detail { margin: 0 4px 10px 37px; padding: 10px 12px; border-radius: 10px; background: var(--bg-input); }
.wt-detail p { margin: 0; }
.wt-timing { color: var(--text-muted); font-size: 11.5px; }
.wt-detail h4 { margin: 10px 0 4px; font-size: 11.5px; color: var(--text-secondary); }
.wt-error { margin-block-start: 6px !important; color: var(--accent-rose); overflow-wrap: anywhere; }
.wt-kv { margin: 0; }
.wt-kv div { display: grid; grid-template-columns: minmax(70px, 30%) minmax(0, 1fr); gap: 8px; padding: 3px 0; }
.wt-kv dt { color: var(--text-muted); overflow-wrap: anywhere; }
.wt-kv dd { margin: 0; max-block-size: 160px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
.wt-chunks { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; }
.wt-chunks li { padding: 7px 9px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-card); }
.wt-chunks span { display: flex; justify-content: space-between; gap: 8px; font-weight: 600; }
.wt-chunks small { color: var(--text-muted); font-weight: 400; }
.wt-chunks p { margin-block-start: 3px; color: var(--text-muted); overflow-wrap: anywhere; }
.wt-locate { margin-block-start: 8px; padding: 0; border: 0; background: none; color: var(--accent-blue); font-size: 12px; cursor: pointer; }

.wt-dialog { inline-size: min(920px, 94vw); max-block-size: 90vh; padding: 0; overflow: auto; overscroll-behavior: contain; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-card); color: var(--text-primary); box-shadow: 0 24px 60px rgb(15 23 42 / .32); }
.wt-dialog::backdrop { background: rgb(15 23 42 / .5); }
.wt-close { position: absolute; inset-block-start: 14px; inset-inline-end: 16px; margin: 0; }
.wt button:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
</style>
