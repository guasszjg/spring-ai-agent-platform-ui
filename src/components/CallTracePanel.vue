<template>
  <div class="ctp-root" :class="{ compact }">
    <div v-if="!trace" class="ctp-empty">
      <i class="fa-solid fa-diagram-project"></i>
      <strong>{{ $t('m0760') }}</strong>
      <span>{{ $t('m0761') }}</span>
    </div>

    <template v-else>
      <!-- 顶部指标概览 -->
      <div class="ctp-summary-card">
        <div class="ctp-summary-top">
          <div class="ctp-status-group">
            <span class="ctp-status-badge" :class="'status-' + effectiveStatus">
              <i :class="statusIcon"></i>
              <span>{{ statusLabel }}</span>
            </span>
            <span v-if="trace.channel || trace.model" class="ctp-model-pill" :title="trace.routeNotice || ''">
              <i class="fa-solid fa-microchip"></i>
              <span>{{ trace.channel ? `${trace.channel} · ${trace.model || ''}` : trace.model }}</span>
            </span>
            <span v-if="trace.failoverFrom" class="ctp-warn-pill">
              <i class="fa-solid fa-shuffle"></i> {{ $t('m0762') }}{{ trace.failoverFrom }}）
            </span>
          </div>
          <button
            type="button"
            class="ctp-copy-btn"
            :class="{ copied }"
            :title="$t('m0763')"
            @click="copyTraceJson"
          >
            <i :class="copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'"></i>
            <span>{{ copied ? $t('m0007') : $t('m0746') }}</span>
          </button>
        </div>

        <div class="ctp-kpi-grid">
          <div class="ctp-kpi">
            <span class="ctp-kpi-label">{{ $t('m0764') }}</span>
            <strong class="ctp-kpi-value">{{ formatMs(totalDurationMs) }}</strong>
          </div>
          <div class="ctp-kpi">
            <span class="ctp-kpi-label">{{ $t('m0765') }}</span>
            <strong class="ctp-kpi-value">{{ trace.firstTokenMs != null ? formatMs(trace.firstTokenMs) : '-' }}</strong>
          </div>
          <div class="ctp-kpi">
            <span class="ctp-kpi-label">{{ $t('m0766') }}</span>
            <strong class="ctp-kpi-value">{{ orderedSteps.length }} {{ $t('m0767') }}</strong>
          </div>
          <div class="ctp-kpi">
            <span class="ctp-kpi-label">{{ $t('m0768') }}</span>
            <strong class="ctp-kpi-value">
              <template v-if="trace.totalTokens != null">
                {{ trace.totalTokens }}
                <small v-if="trace.promptTokens != null || trace.completionTokens != null" class="ctp-kpi-sub">
                  ({{ trace.promptTokens || 0 }}↑ / {{ trace.completionTokens || 0 }}↓<template v-if="trace.cachedPromptTokens"> {{ $t('m0769') }} {{ trace.cachedPromptTokens }}</template>)
                </small>
              </template>
              <template v-else>-</template>
            </strong>
          </div>
        </div>
      </div>

      <!-- 卡点 / 瓶颈 / 异常自动诊断条 -->
      <div v-if="diagnosticBanner" class="ctp-banner" :class="'banner-' + diagnosticBanner.type">
        <i :class="diagnosticBanner.icon"></i>
        <span>{{ diagnosticBanner.text }}</span>
      </div>

      <!-- 瀑布图时间轴 -->
      <div class="ctp-waterfall-card">
        <div class="ctp-wf-head">
          <span class="ctp-col-node">{{ $t('m0770') }}</span>
          <span class="ctp-col-bar">{{ $t('m0771') }} {{ formatMs(timelineScaleMs) }}）</span>
          <span class="ctp-col-dur">{{ $t('m0736') }}</span>
        </div>

        <div v-if="!orderedSteps.length" class="ctp-wf-empty">
          <i class="fa-solid fa-circle-notch fa-spin"></i> {{ $t('m0772') }}
        </div>

        <div v-for="item in orderedSteps" :key="item.step.id" class="ctp-wf-group">
          <button
            type="button"
            class="ctp-wf-row"
            :class="{
              expanded: expandedIds.has(item.step.id),
              'is-running': item.step.status === 'running',
              'is-error': item.step.status === 'error',
              'is-bottleneck': bottleneckStepId === item.step.id && effectiveStatus === 'ok'
            }"
            @click="toggleExpand(item.step.id)"
          >
            <div class="ctp-col-node" :style="{ paddingLeft: (item.depth * 18) + 'px' }">
              <span v-if="item.depth > 0" class="ctp-tree-branch">└</span>
              <i class="ctp-step-state-icon" :class="stepStatusIcon(item.step.status)"></i>
              <span class="ctp-stage-tag" :class="'stage-' + stageColorKey(item.step.stage)">
                {{ stageLabel(item.step.stage) }}
              </span>
              <div class="ctp-node-text">
                <span class="ctp-node-name">{{ item.step.name }}</span>
                <span v-if="item.step.summary" class="ctp-node-summary" :title="item.step.summary">
                  {{ item.step.summary }}
                </span>
              </div>
            </div>

            <div class="ctp-col-bar">
              <div class="ctp-bar-track">
                <div
                  class="ctp-bar-fill"
                  :class="[
                    'bar-' + (item.step.status === 'error' ? 'error' : stageColorKey(item.step.stage)),
                    { 'bar-running': item.step.status === 'running' }
                  ]"
                  :style="barStyle(item.step)"
                ></div>
              </div>
            </div>

            <div class="ctp-col-dur">
              <span class="ctp-dur-val" :class="{ 'dur-running': item.step.status === 'running', 'dur-error': item.step.status === 'error' }">
                {{ formatMs(stepDurationMs(item.step)) }}
              </span>
              <i
                class="fa-solid ctp-chevron"
                :class="expandedIds.has(item.step.id) ? 'fa-chevron-up' : 'fa-chevron-down'"
              ></i>
            </div>
          </button>

          <!-- 展开的节点详情 -->
          <div v-if="expandedIds.has(item.step.id)" class="ctp-detail-box">
            <div class="ctp-detail-timing">
              <span>{{ $t('m0773') }}<strong>+{{ formatMs(item.step.startOffsetMs || 0) }}</strong></span>
              <span>{{ $t('m0774') }}<strong>{{ formatMs(stepDurationMs(item.step)) }}</strong></span>
              <span v-if="totalDurationMs > 0">
                {{ $t('m0775') }}<strong>{{ Math.min(100, Math.round((stepDurationMs(item.step) / totalDurationMs) * 100)) }}%</strong>
              </span>
            </div>

            <div v-if="item.step.error" class="ctp-detail-error">
              <i class="fa-solid fa-triangle-exclamation"></i>
              <span>{{ item.step.error }}</span>
            </div>

            <DeepStepDetail v-if="isDeep(item.step)" :step="item.step" />
            <div v-else-if="detailEntries(item.step).length" class="ctp-detail-kv">
              <div v-for="kv in detailEntries(item.step)" :key="kv.key" class="ctp-kv-row">
                <span class="ctp-kv-key">{{ kv.label }}</span>
                <span class="ctp-kv-val">{{ kv.value }}</span>
              </div>
            </div>

            <!-- 命中切片预览 -->
            <div v-if="Array.isArray(item.step.detail?.topChunks) && item.step.detail.topChunks.length" class="ctp-chunks-box">
              <div class="ctp-chunks-title">{{ $t('m0776') }} {{ item.step.detail.topChunks.length }}</div>
              <div v-for="(chunk, idx) in item.step.detail.topChunks" :key="idx" class="ctp-chunk-item">
                <div class="ctp-chunk-head">
                  <span class="ctp-chunk-source">#{{ idx + 1 }} {{ chunk.source }}</span>
                  <span class="ctp-chunk-scores">
                    {{ $t('m0777') }} {{ formatScore(chunk.score) }}
                    <template v-if="chunk.vectorScore != null"> {{ $t('m0778') }} {{ formatScore(chunk.vectorScore) }}</template>
                    <template v-if="chunk.rerankScore != null"> {{ $t('m0779') }} {{ formatScore(chunk.rerankScore) }}</template>
                  </span>
                </div>
                <p class="ctp-chunk-snippet">{{ chunk.snippet }}</p>
              </div>
            </div>

            <div v-if="!item.step.error && !isDeep(item.step) && !detailEntries(item.step).length && !(item.step.detail?.topChunks?.length)" class="ctp-detail-empty">
              {{ $t('m0780') }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { copyToClipboard } from '../utils/clipboard'
import DeepStepDetail from './DeepStepDetail.vue'

const isDeep = (step) => String(step?.stage || '').startsWith('DEEP_')

const props = defineProps({
  trace: { type: Object, default: null },
  live: { type: Boolean, default: false },
  compact: { type: Boolean, default: false }
})

const nowMs = ref(Date.now())
const expandedIds = ref(new Set())
const copied = ref(false)
let ticker = null

function syncTicker() {
  if (ticker) {
    clearInterval(ticker)
    ticker = null
  }
  if (props.live) {
    nowMs.value = Date.now()
    ticker = setInterval(() => {
      nowMs.value = Date.now()
    }, 200)
  }
}

watch(() => props.live, syncTicker, { immediate: true })
watch(() => props.trace?.traceId, () => {
  expandedIds.value = new Set()
})

onMounted(syncTicker)
onUnmounted(() => {
  if (ticker) clearInterval(ticker)
})

const effectiveStatus = computed(() => {
  if (props.live) return 'running'
  return props.trace?.status || 'ok'
})

const statusLabel = computed(() => {
  if (effectiveStatus.value === 'running') return t('m0781')
  if (effectiveStatus.value === 'error') return t('m0782')
  return t('m0783')
})

const statusIcon = computed(() => {
  if (effectiveStatus.value === 'running') return 'fa-solid fa-circle-notch fa-spin'
  if (effectiveStatus.value === 'error') return 'fa-solid fa-circle-xmark'
  return 'fa-solid fa-circle-check'
})

const orderedSteps = computed(() => {
  const raw = Array.isArray(props.trace?.steps) ? props.trace.steps : []
  if (!raw.length) return []
  const byId = new Map(raw.map(s => [s.id, s]))
  const depthOf = (step) => {
    let d = 0
    let cur = step
    const guard = new Set()
    while (cur?.parentId && byId.has(cur.parentId) && !guard.has(cur.parentId)) {
      guard.add(cur.parentId)
      d += 1
      cur = byId.get(cur.parentId)
    }
    return Math.min(d, 3)
  }
  return raw.map(step => ({ step, depth: depthOf(step) }))
})

function stepDurationMs(step) {
  if (!step) return 0
  if (step.durationMs != null) return Math.max(0, Number(step.durationMs) || 0)
  if (step.status === 'running' && props.trace?.startedAt) {
    const startAbs = Number(props.trace.startedAt) + (Number(step.startOffsetMs) || 0)
    return Math.max(0, nowMs.value - startAbs)
  }
  return 0
}

const totalDurationMs = computed(() => {
  if (!props.trace) return 0
  if (props.live && props.trace.startedAt) {
    return Math.max(1, nowMs.value - Number(props.trace.startedAt))
  }
  if (props.trace.totalDurationMs != null && props.trace.totalDurationMs > 0) {
    return Number(props.trace.totalDurationMs)
  }
  let maxEnd = 0
  for (const { step } of orderedSteps.value) {
    const end = (Number(step.startOffsetMs) || 0) + stepDurationMs(step)
    if (end > maxEnd) maxEnd = end
  }
  return maxEnd
})

const timelineScaleMs = computed(() => Math.max(10, totalDurationMs.value))

// 找叶子节点里最慢的一步（避免父节点「知识库检索」永远掩盖子节点「向量模型编码」）
const bottleneckStep = computed(() => {
  const list = orderedSteps.value
  if (!list.length) return null
  const parentIds = new Set(list.map(x => x.step.parentId).filter(Boolean))
  const candidates = list.filter(x => !parentIds.has(x.step.id))
  const pool = candidates.length ? candidates : list
  let best = null
  let bestDur = -1
  for (const { step } of pool) {
    const dur = stepDurationMs(step)
    if (dur > bestDur) {
      bestDur = dur
      best = step
    }
  }
  return best
})

const bottleneckStepId = computed(() => bottleneckStep.value?.id || '')

const diagnosticBanner = computed(() => {
  if (!props.trace) return null
  const list = orderedSteps.value
  if (effectiveStatus.value === 'running') {
    const running = [...list].reverse().find(x => x.step.status === 'running')?.step
    if (running) {
      return {
        type: 'running',
        icon: 'fa-solid fa-circle-notch fa-spin',
        text: t('m0784', { p0: running.name, p1: running.summary ? `（${running.summary}）` : '', p2: formatMs(stepDurationMs(running)) })
      }
    }
    return {
      type: 'running',
      icon: 'fa-solid fa-circle-notch fa-spin',
      text: t('m0785', { p0: formatMs(totalDurationMs.value) })
    }
  }
  if (effectiveStatus.value === 'error') {
    const failed = [...list].reverse().find(x => x.step.status === 'error')?.step
    const reason = failed?.error || props.trace.error || t('m0786')
    return {
      type: 'error',
      icon: 'fa-solid fa-triangle-exclamation',
      text: failed
        ? t('m0787', { p0: failed.name, p1: formatMs(stepDurationMs(failed)), p2: reason })
        : t('m0788', { p0: reason })
    }
  }
  if (bottleneckStep.value && totalDurationMs.value > 0) {
    const dur = stepDurationMs(bottleneckStep.value)
    const pct = Math.min(100, Math.round((dur / totalDurationMs.value) * 100))
    return {
      type: 'info',
      icon: 'fa-solid fa-gauge-high',
      text: t('m0789', { p0: bottleneckStep.value.name, p1: formatMs(dur), p2: pct })
    }
  }
  return null
})

function barStyle(step) {
  const scale = timelineScaleMs.value
  const left = Math.min(98, Math.max(0, ((Number(step.startOffsetMs) || 0) / scale) * 100))
  const rawWidth = (stepDurationMs(step) / scale) * 100
  const width = Math.min(100 - left, Math.max(1.5, rawWidth))
  return {
    left: `${left.toFixed(2)}%`,
    width: `${width.toFixed(2)}%`
  }
}

function toggleExpand(id) {
  const next = new Set(expandedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedIds.value = next
}

function formatMs(ms) {
  const n = Number(ms)
  if (!Number.isFinite(n) || n < 0) return '-'
  if (n >= 1000) return `${(n / 1000).toFixed(2)}s`
  return `${Math.round(n)}ms`
}

function formatScore(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n.toFixed(3) : '-'
}

function stepStatusIcon(status) {
  if (status === 'running') return 'fa-solid fa-circle-notch fa-spin state-running'
  if (status === 'error') return 'fa-solid fa-circle-xmark state-error'
  return 'fa-solid fa-circle-check state-ok'
}

const STAGE_META = {
  PREPARE: { get label() { return t('m0790') }, color: 'slate' },
  KB_RETRIEVE: { get label() { return t('m0385') }, color: 'cyan' },
  KB_CACHE: { get label() { return t('m0791') }, color: 'emerald' },
  KB_REWRITE: { get label() { return t('m0792') }, color: 'cyan' },
  EMBEDDING: { get label() { return t('m0793') }, color: 'purple' },
  KB_SEARCH: { get label() { return t('m0794') }, color: 'cyan' },
  RERANK: { get label() { return t('m0795') }, color: 'amber' },
  TOOL: { get label() { return t('m0796') }, color: 'emerald' },
  ROUTE: { get label() { return t('m0797') }, color: 'amber' },
  LLM: { get label() { return t('m0571') }, color: 'blue' },
  VISION: { get label() { return t('m0798') }, color: 'purple' },
  CHECK: { get label() { return t('m0799') }, color: 'amber' },
  ENTITY_DIRECT: { get label() { return t('m0429') }, color: 'emerald' },
  WORKFLOW: { get label() { return t('m0800') }, color: 'purple' }
}

function stageLabel(stage) {
  return STAGE_META[stage]?.label || stage || t('m0801')
}

function stageColorKey(stage) {
  return STAGE_META[stage]?.color || 'slate'
}

const DETAIL_LABELS = {
  get nodeId() { return t('m0802') },
  get nodeType() { return t('m0803') },
  get port() { return t('m0804') },
  get costMs() { return t('m0805') },
  get confirmedCount() { return t('m0806') },
  get possibleCount() { return t('m0807') },
  get excludedCount() { return t('m0808') },
  get brandCount() { return t('m0809') },
  get mode() { return t('m0810') },
  get page() { return t('m0811') },
  get shown() { return t('m0812') },
  get modelCalls() { return t('m0813') },
  get confirmed() { return t('m0806') },
  get possible() { return t('m0807') },
  get excluded() { return t('m0808') },
  get complete() { return t('m0814') },
  get tokens() { return t('m0815') },
  get allocTokens() { return t('m0816') },
  get maxChars() { return t('m0817') },
  get chars() { return t('m0818') },
  get style() { return t('m0819') },
  get trimmed() { return t('m0820') },
  get entityList() { return t('m0821') },
  get fusionWeights() { return t('m0822') },
  get weightMode() { return t('m0823') },
  get retryTerms() { return t('m0824') },
  get retryHits() { return t('m0825') },
  get queryTokens() { return t('m0826') },
  get subTerms() { return t('m0827') },
  get listed() { return t('m0828') },
  get extraNames() { return t('m0829') },
  get missingNames() { return t('m0830') },
  get unknownNames() { return t('m0831') },
  get figureId() { return t('m0832') },
  get caption() { return t('m0833') },
  get visionModel() { return t('m0834') },
  get usedToday() { return t('m0835') },
  get dailyLimit() { return t('m0836') },
  get model() { return t('m0837') },
  get dimension() { return t('m0838') },
  get query() { return t('m0839') },
  get originalQuery() { return t('m0840') },
  get effectiveQuery() { return t('m0841') },
  get rewritten() { return t('m0842') },
  get searchMethod() { return t('m0843') },
  get engine() { return t('m0844') },
  topK: 'Top K',
  get threshold() { return t('m0845') },
  get vectorHits() { return t('m0846') },
  get keywordHits() { return t('m0847') },
  get keywordDroppedByCoverage() { return t('m0848') },
  get candidates() { return t('m0849') },
  get inputCandidates() { return t('m0850') },
  get outputCandidates() { return t('m0851') },
  get hitCount() { return t('m0852') },
  get topScore() { return t('m0853') },
  get similarity() { return t('m0854') },
  get knowledgeBases() { return t('m0855') },
  get knowledgeBaseCount() { return t('m0856') },
  get knowledgeMode() { return t('m0857') },
  get contextBudgetTokens() { return t('m0858') },
  get memoryTurnsConfig() { return t('m0859') },
  get historyMessages() { return t('m0860') },
  get toolCount() { return t('m0861') },
  get skillCount() { return t('m0862') },
  get draftRoute() { return t('m0863') },
  get round() { return t('m0864') },
  get streaming() { return t('m0865') },
  get messageCount() { return t('m0866') },
  get ttftMs() { return t('m0867') },
  get promptTokens() { return t('m0868') },
  get cachedPromptTokens() { return t('m0869') },
  get completionTokens() { return t('m0870') },
  get toolCallCount() { return t('m0871') },
  get toolName() { return t('m0872') },
  get arguments() { return t('m0873') },
  get resultLength() { return t('m0874') },
  get resultPreview() { return t('m0875') },
  get faqImages() { return t('m0876') },
  get faqVideos() { return t('m0877') },
  get fromChannel() { return t('m0878') },
  get toChannel() { return t('m0879') },
  get reason() { return t('m0880') },
  get provider() { return t('m0881') },
  get knowledgeBase() { return t('m0882') },
  get tokens() { return t('m0883') },
  get errors() { return t('m0884') },
  get figures() { return t('m0885') },
  get figureSelection() { return t('m0886') }
}

// 回答配图为什么带了这几张、其余为什么没带
const FIGURE_SKIP = {
  get DISABLED() { return t('m0185') }, get NOT_RELEVANT() { return t('m0887') }, get SAME_IMAGE() { return t('m0888') }, get LIMIT() { return t('m0889') },
  get SIBLING_ONLY() { return t('m0890') }, get TEXT_ONLY_KB() { return t('m0891') }, get DOC_DISABLED() { return t('m0892') }
}
const FIGURE_RESULT = { get NO_CHUNKS() { return t('m0893') }, get NO_LINKS() { return t('m0894') }, get ALL_FILTERED() { return t('m0895') } }
function figureSelectionText(r) {
  const parts = [t('m0896', { p0: r.chunks ?? 0 })]
  if (r.droppedChunks) parts.push(t('m0897', { p0: r.droppedChunks }))
  if (r.linkedChunks != null) parts.push(t('m0898', { p0: r.linkedChunks }))
  parts.push(t('m0899', { p0: (r.picked || []).length }))
  if (r.result) parts.push(FIGURE_RESULT[r.result] || r.result)
  const skipped = r.skipped || []
  if (skipped.length) {
    const byReason = {}
    for (const s of skipped) byReason[s.reason] = (byReason[s.reason] || 0) + 1
    parts.push(t('m0900') + Object.entries(byReason).map(([k, n]) => t('m0901', { p0: FIGURE_SKIP[k] || k, p1: n })).join('、'))
  }
  return parts.join(' · ')
}

function detailEntries(step) {
  const detail = step?.detail
  if (!detail || typeof detail !== 'object') return []
  const rows = []
  for (const [key, val] of Object.entries(detail)) {
    if (key === 'topChunks' || val === undefined || val === null || val === '') continue
    let display = val
    if (key === 'ttftMs') display = formatMs(val)
    else if (key === 'figureSelection' && typeof val === 'object') display = figureSelectionText(val)
    else if (key === 'figures' && Array.isArray(val)) display = t('m0902', { p0: val.length })
    else if (typeof val === 'boolean') display = val ? t('m0903') : t('m0904')
    else if (Array.isArray(val)) display = val.join('、')
    else if (typeof val === 'object') display = JSON.stringify(val)
    rows.push({
      key,
      label: DETAIL_LABELS[key] || key,
      value: String(display)
    })
  }
  return rows
}

async function copyTraceJson() {
  if (!props.trace) return
  const ok = await copyToClipboard(JSON.stringify(props.trace, null, 2))
  if (ok) {
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  }
}
</script>

<style scoped>
.ctp-root {
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 13px;
  color: var(--text-primary);
}

.ctp-root.compact {
  gap: 8px;
  font-size: 12px;
}

.ctp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 48px 20px;
  text-align: center;
  color: var(--text-muted);
}

.ctp-empty i {
  font-size: 28px;
  opacity: 0.45;
  color: var(--accent-blue);
}

.ctp-empty strong {
  font-size: 14px;
  color: var(--text-secondary);
}

.ctp-empty span {
  max-width: 340px;
  font-size: 12.5px;
  line-height: 1.6;
}

.ctp-summary-card {
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-card);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ctp-summary-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.ctp-status-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.ctp-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
}

.ctp-status-badge.status-ok {
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.28);
}

.ctp-status-badge.status-running {
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.ctp-status-badge.status-error {
  background: rgba(244, 63, 94, 0.12);
  color: #f43f5e;
  border: 1px solid rgba(244, 63, 94, 0.3);
}

.ctp-model-pill,
.ctp-warn-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
}

.ctp-warn-pill {
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.3);
  color: #d97706;
}

.ctp-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 7px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.16s ease;
}

.ctp-copy-btn:hover {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.ctp-copy-btn.copied {
  border-color: #10b981;
  color: #10b981;
}

.ctp-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.ctp-root.compact .ctp-kpi-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.ctp-kpi {
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ctp-kpi-label {
  font-size: 11px;
  color: var(--text-muted);
}

.ctp-kpi-value {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ctp-kpi-sub {
  font-size: 10.5px;
  font-weight: 400;
  color: var(--text-muted);
}

.ctp-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.5;
  border: 1px solid transparent;
}

.ctp-banner.banner-running {
  background: rgba(59, 130, 246, 0.1);
  border-color: rgba(59, 130, 246, 0.25);
  color: var(--accent-blue);
}

.ctp-banner.banner-error {
  background: rgba(244, 63, 94, 0.1);
  border-color: rgba(244, 63, 94, 0.28);
  color: #f43f5e;
}

.ctp-banner.banner-info {
  background: rgba(245, 158, 11, 0.1);
  border-color: rgba(245, 158, 11, 0.24);
  color: var(--text-primary);
}

.ctp-banner.banner-info i {
  color: #f59e0b;
}

.ctp-waterfall-card {
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-card);
  overflow: hidden;
}

.ctp-wf-head {
  display: grid;
  grid-template-columns: minmax(170px, 1.4fr) minmax(110px, 1fr) 74px;
  gap: 10px;
  padding: 8px 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg-input);
  border-bottom: 1px solid var(--border-color);
}

.ctp-wf-empty {
  padding: 20px;
  text-align: center;
  font-size: 12.5px;
  color: var(--text-muted);
}

.ctp-wf-group {
  border-bottom: 1px solid var(--border-color);
}

.ctp-wf-group:last-child {
  border-bottom: none;
}

.ctp-wf-row {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(170px, 1.4fr) minmax(110px, 1fr) 74px;
  gap: 10px;
  align-items: center;
  padding: 9px 12px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;
}

.ctp-wf-row:hover {
  background: var(--bg-input);
}

.ctp-wf-row.expanded {
  background: rgba(59, 130, 246, 0.05);
}

.ctp-wf-row.is-error {
  background: rgba(244, 63, 94, 0.05);
}

.ctp-wf-row.is-bottleneck .ctp-dur-val {
  color: #d97706;
  font-weight: 700;
}

.ctp-col-node {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.ctp-tree-branch {
  color: var(--text-muted);
  font-family: monospace;
  font-size: 12px;
  flex-shrink: 0;
}

.ctp-step-state-icon {
  font-size: 12px;
  flex-shrink: 0;
}

.ctp-step-state-icon.state-ok { color: #10b981; }
.ctp-step-state-icon.state-running { color: var(--accent-blue); }
.ctp-step-state-icon.state-error { color: #f43f5e; }

.ctp-stage-tag {
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  flex-shrink: 0;
}

.stage-slate { background: rgba(100, 116, 139, 0.14); color: #64748b; }
.stage-cyan { background: rgba(6, 182, 212, 0.14); color: #0891b2; }
.stage-purple { background: rgba(139, 92, 246, 0.14); color: #7c3aed; }
.stage-amber { background: rgba(245, 158, 11, 0.14); color: #d97706; }
.stage-emerald { background: rgba(16, 185, 129, 0.14); color: #059669; }
.stage-blue { background: rgba(59, 130, 246, 0.14); color: #2563eb; }

.ctp-node-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.ctp-node-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ctp-node-summary {
  font-size: 11px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ctp-col-bar {
  display: flex;
  align-items: center;
}

.ctp-bar-track {
  position: relative;
  width: 100%;
  height: 10px;
  border-radius: 999px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.ctp-bar-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  border-radius: 999px;
  min-width: 5px;
  transition: width 0.2s linear;
}

.bar-slate { background: #94a3b8; }
.bar-cyan { background: #06b6d4; }
.bar-purple { background: #8b5cf6; }
.bar-amber { background: #f59e0b; }
.bar-emerald { background: #10b981; }
.bar-blue { background: #3b82f6; }
.bar-error { background: #f43f5e; }

.bar-running {
  background-image: linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.28) 25%,
    transparent 25%,
    transparent 50%,
    rgba(255, 255, 255, 0.28) 50%,
    rgba(255, 255, 255, 0.28) 75%,
    transparent 75%,
    transparent
  );
  background-size: 16px 16px;
  animation: ctp-stripes 0.8s linear infinite;
}

@keyframes ctp-stripes {
  from { background-position: 0 0; }
  to { background-position: 16px 0; }
}

.ctp-col-dur {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}

.ctp-dur-val {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.ctp-dur-val.dur-running { color: var(--accent-blue); }
.ctp-dur-val.dur-error { color: #f43f5e; }

.ctp-chevron {
  font-size: 10px;
  color: var(--text-muted);
}

.ctp-detail-box {
  padding: 10px 14px 12px;
  background: var(--bg-input);
  border-top: 1px dashed var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ctp-detail-timing {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.ctp-detail-timing strong {
  color: var(--text-primary);
}

.ctp-detail-error {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 6px;
  background: rgba(244, 63, 94, 0.1);
  color: #f43f5e;
  font-size: 12px;
  word-break: break-word;
}

.ctp-detail-kv {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 12px;
}

.ctp-kv-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 5px 8px;
  border-radius: 6px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  min-width: 0;
}

.ctp-kv-key {
  font-size: 10.5px;
  color: var(--text-muted);
}

.ctp-kv-val {
  font-size: 12px;
  color: var(--text-primary);
  word-break: break-word;
  white-space: pre-wrap;
}

.ctp-chunks-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ctp-chunks-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.ctp-chunk-item {
  padding: 7px 9px;
  border-radius: 6px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
}

.ctp-chunk-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11.5px;
  margin-bottom: 4px;
}

.ctp-chunk-source {
  font-weight: 600;
  color: var(--text-primary);
}

.ctp-chunk-scores {
  color: var(--accent-blue);
  font-variant-numeric: tabular-nums;
}

.ctp-chunk-snippet {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--text-secondary);
  white-space: pre-wrap;
  word-break: break-word;
}

.ctp-detail-empty {
  font-size: 11.5px;
  color: var(--text-muted);
}

@media (max-width: 640px) {
  .ctp-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ctp-wf-head,
  .ctp-wf-row {
    grid-template-columns: minmax(140px, 1.3fr) minmax(70px, 0.8fr) 64px;
  }
  .ctp-detail-kv {
    grid-template-columns: 1fr;
  }
}
</style>
