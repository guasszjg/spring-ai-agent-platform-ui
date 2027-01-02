<template>
  <div class="kfl">
    <div class="kfl-toolbar">
      <span class="kfl-summary">
        {{ figures.length }} {{ $t('m2531') }} {{ linkedCount }}<template v-if="unlinkedCount"> {{ $t('m2532') }} {{ unlinkedCount }}</template><template v-if="excludedCount"> {{ $t('m2533') }} {{ excludedCount }}</template><template v-if="pendingCount"> {{ $t('m2534') }} {{ pendingCount }}</template>
        <button v-if="reviewCount" type="button" class="kfl-review-pill" @click="filter = 'REVIEW'; page = 1">{{ $t('m2535') }} {{ reviewCount }}</button>
        <span v-if="skippedText" class="kfl-skipped">{{ $t('m2536') }} {{ skippedTotal }} {{ $t('m2537') }}{{ skippedText }}</span>
        <span v-if="statsText" class="kfl-stats">{{ statsText }}</span>
      </span>
      <div class="kfl-tools">
        <select v-model="filter" :aria-label="$t('m2406')" @change="page = 1">
          <option value="">{{ $t('m0223') }}</option>
          <option value="REVIEW">{{ $t('m2535') }}</option>
          <option value="LINKED">{{ $t('m2538') }}</option>
          <option value="UNLINKED">{{ $t('m0920') }}</option>
          <option value="OFF">{{ $t('m0185') }}</option>
        </select>
        <select v-if="filter === 'REVIEW'" v-model="reason" :aria-label="$t('m2539')" @change="page = 1">
          <option value="">{{ $t('m2540') }}</option>
          <option v-for="r in reasonOptions" :key="r.value" :value="r.value">{{ r.label }}（{{ r.count }}）</option>
        </select>
        <select v-if="sectionOptions.length > 1" v-model="section" class="kfl-section" :aria-label="$t('m2541')" @change="page = 1">
          <option value="">{{ $t('m2542') }}</option>
          <option v-for="s in sectionOptions" :key="s" :value="s">{{ s }}</option>
        </select>
        <span v-if="hasPages" class="kfl-pages">
          <input v-model.number="pageFrom" type="number" min="1" inputmode="numeric" :placeholder="$t('m2543')" :aria-label="$t('m2544')" @change="page = 1">
          <span aria-hidden="true">–</span>
          <input v-model.number="pageTo" type="number" min="1" inputmode="numeric" :placeholder="$t('m2545')" :aria-label="$t('m2546')" @change="page = 1">
        </span>
        <button v-if="canManage && filter === 'REVIEW' && confirmableCount" type="button" class="btn-secondary" :disabled="busy" @click="confirmAll">
          <i class="fa-solid fa-check-double" aria-hidden="true"></i> {{ $t('m2547') }}{{ confirmableCount }}）
        </button>
        <button type="button" class="btn-secondary" :disabled="loading" @click="load"><i class="fa-solid fa-rotate" aria-hidden="true"></i> {{ $t('m0006') }}</button>
        <button v-if="figures.length" type="button" class="btn-secondary" :disabled="exporting" :title="$t('m2548')" @click="exportTable">
          <i :class="exporting ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-file-csv'" aria-hidden="true"></i> {{ $t('m2549') }}
        </button>
        <button v-if="canManage && reviewCount" type="button" class="btn-secondary" :disabled="busy" :title="$t('m2550')" @click="vlmReview">
          <i class="fa-solid fa-eye" aria-hidden="true"></i> {{ $t('m2551') }}
        </button>
        <button v-if="canManage && failedCount" type="button" class="btn-secondary" :disabled="busy" @click="retryFailed">
          <i class="fa-solid fa-arrow-rotate-right" aria-hidden="true"></i> {{ $t('m2552') }}{{ failedCount }}）
        </button>
        <button v-if="canManage && figures.length" type="button" class="btn-secondary" :disabled="busy" @click="recognizeDoc">
          <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> {{ $t('m2553') }}
        </button>
      </div>
    </div>

    <div v-if="loading && !figures.length" class="kfl-empty"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> {{ $t('m0597') }}</div>
    <div v-else-if="!figures.length" class="kfl-empty">
      <i class="fa-regular fa-image" aria-hidden="true"></i>
      <p>{{ $t('m2554') }}</p>
      <p class="kfl-muted">{{ $t('m2555') }}</p>
    </div>
    <div v-else-if="!filtered.length" class="kfl-empty">{{ $t('m0931') }}</div>
    <ul v-else class="kfl-grid">
      <li v-for="f in pageItems" :key="f.id">
        <button type="button" class="kfl-card" :class="{ off: !f.enabled }" @click="openDetail(f)">
          <span class="kfl-thumb">
            <img :src="f.thumbnailUrl" :alt="captionOf(f)" :width="f.width || 320" :height="f.height || 240" loading="lazy" decoding="async">
            <span class="kfl-no">#{{ f.figureNo }}</span>
          </span>
          <span class="kfl-cap">{{ captionOf(f) }}</span>
          <span class="kfl-meta">
            <span class="kfl-chip" :class="linkTone(f)" :title="linkTitle(f)">{{ linkLabel(f) }}</span>
            <span v-if="needsReview(f)" class="kfl-chip warn">{{ $t('m2535') }}</span>
            <span v-if="f.links.length" class="kfl-muted">{{ f.links.length }} {{ $t('m1875') }}</span>
          </span>
        </button>
      </li>
    </ul>

    <GatewayPagination
      v-if="filtered.length"
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="filtered.length"
      :total-pages="totalPages"
      :size-options="[10, 20, 50]"
      :unit="$t('m0934')"
    />

    <dialog ref="dlg" class="kfl-dialog" closedby="any" aria-labelledby="kfl-title" @close="active = null">
      <template v-if="active">
        <header class="kfl-dhead">
          <h1 id="kfl-title">{{ $t('m2556') }}{{ active.figureNo }}<span v-if="active.pageNumber"> {{ $t('m1068') }} {{ active.pageNumber }} {{ $t('m0244') }}</span></h1>
          <span v-if="active.sectionTitle" class="kfl-muted kfl-ellipsis">{{ active.sectionTitle }}</span>
          <form method="dialog" class="kfl-dclose"><button type="submit" :aria-label="$t('m0381')"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></form>
        </header>
        <div class="kfl-dbody">
          <figure class="kfl-stage">
            <div v-if="active.pageNumber && !pageBroken" class="kfl-stage-tabs" role="group" :aria-label="$t('m2557')">
              <button type="button" :aria-pressed="!showPage" @click="showPage = false">{{ $t('m1064') }}</button>
              <button type="button" :aria-pressed="showPage" @click="showPage = true">{{ $t('m2558') }} {{ active.pageNumber }} {{ $t('m0244') }}</button>
            </div>
            <img
              v-if="showPage && !pageBroken"
              :src="`${kbBase}/figures/${encodeURIComponent(active.id)}/page-preview?v=${encodeURIComponent(active.version || '')}`"
              :alt="$t('m2559', { p0: active.pageNumber })"
              class="kfl-page"
              decoding="async"
              @error="pageBroken = true; showPage = false"
            >
            <img v-else :src="active.url" :alt="captionOf(active)" :width="active.width || undefined" :height="active.height || undefined">
            <figcaption class="kfl-muted">
              <template v-if="showPage && !pageBroken">{{ $t('m2560') }}</template>
              <template v-else>{{ active.width }} × {{ active.height }} · {{ sizeText(active.sizeBytes) }}</template>
            </figcaption>
          </figure>
          <div class="kfl-info">
            <div class="kfl-row">
              <span class="kfl-chip" :class="linkTone(active)" :title="linkTitle(active)">{{ linkLabel(active) }}</span>
              <span class="kfl-chip">{{ recLabel(active) }}</span>
              <label v-if="canManage" class="kfl-switch">
                <input type="checkbox" role="switch" :checked="active.enabled" :disabled="busy" @change="toggleEnabled">
                <span>{{ active.enabled ? $t('m0187') : $t('m0185') }}</span>
              </label>
            </div>
            <p v-if="active.errorMessage" class="kfl-warn">{{ active.errorMessage }}</p>
            <!-- 原生弹窗在最上层，全局提示条和确认框会被挡住，所以结果和确认都显示在这里 -->
            <div v-if="dlgAsk" class="kfl-ask" role="alertdialog" :aria-label="$t('m2561')">
              <div><b>{{ dlgAsk.title }}</b><span>{{ dlgAsk.text }}</span></div>
              <div class="kfl-ask-actions">
                <button type="button" class="btn-secondary" @click="dlgAsk = null">{{ $t('m0175') }}</button>
                <button type="button" class="btn-create-agent" :disabled="busy" @click="dlgAsk.run()">{{ dlgAsk.confirmText }}</button>
              </div>
            </div>
            <p v-else-if="dlgNotice" class="kfl-notice" :class="dlgNotice.tone" role="status" aria-live="polite">
              <i :class="dlgNotice.tone === 'error' ? 'fa-solid fa-circle-xmark' : dlgNotice.tone === 'running' ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-circle-check'" aria-hidden="true"></i>
              {{ dlgNotice.text }}
            </p>

            <label class="kfl-field">
              <span>{{ $t('m0833') }}</span>
              <div class="kfl-inline">
                <input v-model="captionDraft" :disabled="!canManage" :placeholder="$t('m2562')" maxlength="200">
                <button v-if="canManage" type="button" class="btn-secondary" :disabled="busy || captionDraft === (active.caption || '')" @click="saveCaption">{{ $t('m0382') }}</button>
              </div>
              <small class="kfl-muted">{{ $t('m2563') }}</small>
            </label>

            <div class="kfl-block">
              <div class="kfl-block-title">
                {{ $t('m2564') }}
                <span v-if="active.recognizer" class="kfl-muted">{{ active.recognizer === 'VLM' ? $t('m0571') : 'OCR' }} · {{ active.recognizerModel }}</span>
                <button v-if="canManage" type="button" class="kfl-link" :disabled="busy" @click="recognizeOne">{{ $t('m2565') }}</button>
              </div>
              <pre v-if="active.recognizedText" class="kfl-text">{{ active.recognizedText }}</pre>
              <p v-else class="kfl-muted">{{ active.recognitionStatus === 'PENDING' ? $t('m0922') : $t('m0923') }}</p>
              <p v-if="active.description" class="kfl-desc"><b>{{ $t('m0924') }}</b>{{ $t('m2566') }}{{ active.description }}</p>
            </div>

            <section v-if="active.evidence" class="kfl-evidence" :class="{ review: needsReview(active) }" aria-labelledby="kfl-ev-title">
              <div id="kfl-ev-title" class="kfl-block-title">
                {{ $t('m2567') }}
                <span class="kfl-chip" :class="needsReview(active) ? 'warn' : ''">{{ ruleLabel(active.evidence.rule) }}</span>
              </div>
              <p v-if="needsReview(active)" class="kfl-ev-ask">
                <i class="fa-solid fa-circle-question" aria-hidden="true"></i>
                <span>{{ reviewText(active.linkReview) }}{{ canManage ? $t('m2568') : '' }}</span>
              </p>
              <p v-else-if="suggesting(active)" class="kfl-ev-ask muted">
                <i class="fa-solid fa-lightbulb" aria-hidden="true"></i>
                <span>{{ $t('m2569') }}{{ canManage ? $t('m2570') : $t('m2571') }}</span>
              </p>
              <p v-if="active.decidedBy || active.decidedAt" class="kfl-ev-decided">
                <i class="fa-solid fa-user-check" aria-hidden="true"></i>
                {{ $t('m2572') }}{{ active.decidedBy || '—' }}<template v-if="active.decidedAt"> · {{ timeText(active.decidedAt) }}</template>
                <button v-if="canManage && active.canUndo" type="button" class="kfl-link" :disabled="busy" :title="$t('m2573')" @click="undo">
                  <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> {{ $t('m2574') }}
                </button>
              </p>
              <ul v-if="active.evidence.notes?.length" class="kfl-ev-notes">
                <li v-for="(n, i) in active.evidence.notes" :key="i">{{ n }}</li>
              </ul>
              <ul v-if="active.evidence.candidates?.length" class="kfl-cands">
                <li v-for="c in active.evidence.candidates" :key="c.source + c.chunkId" :class="{ current: isLinked(c.chunkId) }">
                  <div class="kfl-cand-head">
                    <span class="kfl-chip">{{ sourceLabel(c.source) }}<template v-if="c.score != null"> {{ Number(c.score).toFixed(2) }}</template></span>
                    <span class="kfl-no-inline">#{{ c.chunkNo || '?' }}</span>
                    <span v-if="c.contextTitle" class="kfl-muted kfl-ellipsis">{{ c.contextTitle }}</span>
                    <span v-if="isLinked(c.chunkId)" class="kfl-chip ok">{{ $t('m2575') }}</span>
                  </div>
                  <p class="kfl-cand-text" :title="c.snippet || ''">{{ c.snippet || $t('m2576') }}</p>
                  <div v-if="canManage && (needsReview(active) || suggesting(active)) && c.exists" class="kfl-cand-actions">
                    <template v-if="confirming === c.chunkId">
                      <span class="kfl-muted">{{ $t('m2577') }}</span>
                      <button type="button" class="btn-secondary" :disabled="busy" @click="confirming = null">{{ $t('m0175') }}</button>
                      <button type="button" class="btn-create-agent" :disabled="busy" @click="confirmCandidate(c)">{{ $t('m2561') }}</button>
                    </template>
                    <button v-else type="button" class="btn-secondary" :disabled="busy" @click="confirming = c.chunkId">
                      <i class="fa-solid fa-check" aria-hidden="true"></i> {{ needsReview(active) ? $t('m2578') : $t('m2579') }}
                    </button>
                  </div>
                </li>
              </ul>
            </section>

            <div class="kfl-block">
              <div class="kfl-block-title">{{ $t('m2580') }}</div>
              <ul v-if="active.links.length" class="kfl-links">
                <li v-for="l in active.links" :key="l.chunkId">
                  <span class="kfl-chip">{{ relationLabel(l.relationType) }}<template v-if="l.score != null && l.relationType !== 'CAPTION' && l.relationType !== 'MANUAL' && l.relationType !== 'POSITION'"> {{ Number(l.score).toFixed(2) }}</template></span>
                  <span class="kfl-no-inline">#{{ l.chunkNo || '?' }}</span>
                  <span class="kfl-snippet">{{ l.snippet || $t('m2576') }}</span>
                  <button v-if="canManage" type="button" class="kfl-link danger" :disabled="busy" :title="$t('m2581')" @click="removeLink(l.chunkId)">{{ $t('m0909') }}</button>
                </li>
              </ul>
              <p v-else class="kfl-muted">{{ $t('m2582') }}</p>
              <div v-if="canManage" class="kfl-pick">
                <input v-model="pickKeyword" :placeholder="$t('m2583')" @input="searchChunksLater">
                <ul v-if="pickResults.length" class="kfl-pick-list">
                  <li v-for="c in pickResults" :key="c.id">
                    <span class="kfl-no-inline">#{{ c.index }}</span>
                    <span class="kfl-snippet">{{ c.content }}</span>
                    <button type="button" class="kfl-link" :disabled="busy || isLinked(c.id)" @click="addManual(c.id)">{{ isLinked(c.id) ? $t('m2538') : $t('m0635') }}</button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </template>
    </dialog>
  </div>
</template>

<script setup>
import {t, getCurrentLocale } from '../i18n'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { confirmDialog } from '../composables/useConfirm'
import { downloadFile } from '../utils/download'
import GatewayPagination from './gateway/GatewayPagination.vue'

const props = defineProps({
  kbId: { type: String, required: true },
  docId: { type: String, required: true },
  canManage: { type: Boolean, default: false },
  // 分块页签改了关联时加一，这里重新加载
  version: { type: Number, default: 0 }
})
const emit = defineEmits(['count', 'changed'])
const { showToast } = useToast()

const figures = ref([])
const loading = ref(false)
const busy = ref(false)
const filter = ref('')
const page = ref(1)
const pageSize = ref(20)
const dlg = ref(null)
const active = ref(null)
const captionDraft = ref('')
const pickKeyword = ref('')
const pickResults = ref([])
// 图片详情弹窗里的确认和结果提示
const dlgAsk = ref(null)
const dlgNotice = ref(null)
// 待确认里正在确认的候选分块
const confirming = ref(null)
// 详情里看 PDF 原页（蓝框标出图片位置）；不是 PDF 或取不到时按钮隐藏
const showPage = ref(false)
const pageBroken = ref(false)
let noticeTimer = null
function tell(tone, text) {
  clearTimeout(noticeTimer)
  dlgNotice.value = { tone, text }
  if (tone !== 'running') noticeTimer = setTimeout(() => { dlgNotice.value = null }, 4000)
}
let pickTimer = null
let pollTimer = null

const kbBase = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}`)
const linkedCount = computed(() => figures.value.filter(f => f.linkStatus === 'LINKED').length)
const pendingCount = computed(() => figures.value.filter(f => f.recognitionStatus === 'PENDING').length)
const failedCount = computed(() => figures.value.filter(f => f.recognitionStatus === 'FAILED').length)
const needsReview = f => !!f?.linkReview && f.enabled && (f.linkStatus === 'LINKED' || f.linkReview === 'REMAP')
// 待确认里已有关联、可以直接按当前关联确认的
const confirmableCount = computed(() => filtered.value.filter(f => needsReview(f) && f.links.length).length)
const timeText = s => { const d = new Date(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleString(getCurrentLocale(), { hour12: false }) }
const reviewCount = computed(() => figures.value.filter(needsReview).length)
// 没关联、但有按图里文字给出的建议分块
const suggesting = f => !!f && f.enabled && f.linkStatus !== 'LINKED' && f.linkStatus !== 'MANUAL_NONE' && !!f.evidence?.candidates?.length
// 取图时没收录的：封面背景和每页重复的图标、太小的图标、读不出的图、超过上限
const skipped = ref(null)
const skippedTotal = computed(() => {
  const s = skipped.value
  return s ? (s.decorative || 0) + (s.tooSmall || 0) + (s.failed || 0) + (s.overLimit || 0) : 0
})
// 处理统计：取图耗时、识别调用（花钱的）、缓存命中、token、识别耗时
const secText = ms => (ms >= 60000 ? t('m2584', { p0: (ms / 60000).toFixed(1) }) : t('m0757', { p0: (ms / 1000).toFixed(1) }))
const statsText = computed(() => {
  const s = skipped.value
  if (!s || s.extractMs == null) return ''
  const parts = [t('m2585', { p0: secText(s.extractMs) })]
  if (s.recognizeCalls) parts.push(t('m2586', { p0: s.recognizeCalls }))
  if (s.cacheHits) parts.push(t('m2587', { p0: s.cacheHits }))
  if (s.tokens) parts.push(`${s.tokens.toLocaleString(getCurrentLocale())} tokens`)
  if (s.recognizeMs) parts.push(t('m2588', { p0: secText(s.recognizeMs) }))
  if (s.recognizeFailed) parts.push(t('m2589', { p0: s.recognizeFailed }))
  return '· ' + parts.join(' · ')
})
const skippedText = computed(() => {
  const s = skipped.value
  if (!skippedTotal.value) return ''
  return [
    s.decorative ? t('m2590', { p0: s.decorative }) : '',
    s.tooSmall ? t('m2591', { p0: s.tooSmall }) : '',
    s.failed ? t('m2592', { p0: s.failed }) : '',
    s.overLimit ? t('m2593', { p0: s.overLimit }) : ''
  ].filter(Boolean).join('，')
})
const unlinkedCount = computed(() => figures.value.filter(f => f.enabled && f.linkStatus !== 'LINKED' && f.linkStatus !== 'MANUAL_NONE').length)
const excludedCount = computed(() => figures.value.filter(f => f.linkStatus === 'MANUAL_NONE').length)
// 待确认按原因、章节、页码筛选
const reason = ref('')
const section = ref('')
const pageFrom = ref('')
const pageTo = ref('')
const REASON_LABEL = { get SPLIT() { return t('m2594') }, get NO_BEFORE() { return t('m2595') }, get REMAP() { return t('m2596') } }
const reasonOptions = computed(() => Object.entries(REASON_LABEL)
  .map(([value, label]) => ({ value, label, count: figures.value.filter(f => needsReview(f) && f.linkReview === value).length }))
  .filter(r => r.count))
const sectionOptions = computed(() => [...new Set(figures.value.map(f => f.sectionTitle).filter(Boolean))])
const hasPages = computed(() => figures.value.some(f => f.pageNumber))
const inRange = f => {
  const from = Number(pageFrom.value) || 0
  const to = Number(pageTo.value) || 0
  if (!from && !to) return true
  if (!f.pageNumber) return false
  return (!from || f.pageNumber >= from) && (!to || f.pageNumber <= to)
}
const filtered = computed(() => figures.value.filter(f => {
  if (section.value && f.sectionTitle !== section.value) return false
  if (!inRange(f)) return false
  if (filter.value === 'REVIEW') return needsReview(f) && (!reason.value || f.linkReview === reason.value)
  if (filter.value === 'LINKED') return f.linkStatus === 'LINKED'
  if (filter.value === 'UNLINKED') return f.linkStatus !== 'LINKED'
  if (filter.value === 'OFF') return !f.enabled
  return true
}))
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const pageItems = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))

watch(() => props.docId, () => { page.value = 1; load() }, { immediate: true })
watch(pageSize, () => { page.value = 1 })
watch(() => props.version, () => load())
onBeforeUnmount(() => { clearTimeout(pollTimer); clearTimeout(pickTimer) })

async function load() {
  clearTimeout(pollTimer)
  loading.value = true
  try {
    const res = await http.get(`${kbBase.value}/documents/${encodeURIComponent(props.docId)}/figures`)
    if (!res.success) {
      showToast(res.message || t('m2597'), 'error')
      return
    }
    figures.value = res.data || []
    emit('count', figures.value.length)
    http.get(`${kbBase.value}/figures/summary`).then(s => {
      skipped.value = s.success ? (s.data?.[props.docId] || null) : null
    }).catch(() => {})
    if (active.value) {
      active.value = figures.value.find(f => f.id === active.value.id) || active.value
      if (dlgNotice.value?.tone === 'running' && active.value.recognitionStatus !== 'PENDING') tell('success', t('m2598'))
    }
    // 还有在识别的图：过一会儿再刷新
    if (pendingCount.value) pollTimer = setTimeout(load, 5000)
  } finally {
    loading.value = false
  }
}

const LINK = {
  LINKED: [t('m2538'), 'ok'], PENDING: [t('m0961'), 'info'], NO_CAPTION_NO_RECOGNIZER: [t('m2599'), 'warn'],
  NO_TEXT: [t('m2600'), 'muted'], NO_MATCH: [t('m2601'), 'muted'], SKIPPED_LIMIT: [t('m2602'), 'muted'], FAILED: [t('m2603'), 'warn'],
  MANUAL_NONE: [t('m2604'), 'muted'], STANDALONE: [t('m2605'), 'ok']
}
const hasShortRecognizedText = f => f?.linkStatus === 'NO_TEXT' && (f.recognitionStatus === 'TEXT' || Boolean(f.recognizedText && f.recognizedText.trim()))
const linkLabel = f => {
  if (!f.enabled) return t('m0185')
  if (hasShortRecognizedText(f)) return t('m2606')
  return LINK[f.linkStatus]?.[0] || f.linkStatus
}
const linkTitle = f => {
  if (!f?.enabled) return ''
  if (hasShortRecognizedText(f)) return t('m2607')
  return ''
}
const linkTone = f => (f.enabled ? (LINK[f.linkStatus]?.[1] || 'muted') : 'muted')
const recLabel = f => ({ NONE: t('m2608'), PENDING: t('m1745'), TEXT: t('m2609'), NO_TEXT: t('m2610'), FAILED: t('m2603'), SKIPPED: t('m2611') }[f.recognitionStatus] || f.recognitionStatus)
const relationLabel = t => ({ CAPTION: t('m0833'), OCR: 'OCR', VLM: t('m0943'), MANUAL: t('m0409'), POSITION: t('m0941'), VLM_REVIEW: t('m2612') }[t] || t)
const ruleLabel = r => ({ VLM_REVIEW: t('m2612'), TEXT_NEAR: t('m2613'), BEFORE: t('m2614'), AFTER: t('m2615'), TEXT: t('m2616'), CAPTION: t('m0940'), MANUAL: t('m2617'), NONE: t('m0920') }[r] || r || '-')
const sourceLabel = s => ({ BEFORE: t('m2618'), AFTER: t('m2619'), TEXT: t('m2620'), CAPTION: t('m0833'), MANUAL: t('m2617'), SUGGEST: t('m2621') }[s] || s)
const reviewText = r => ({ NO_BEFORE: t('m2622'), SPLIT: t('m2623'), REMAP: t('m2624') }[r] || t('m2625'))
const captionOf = f => f.caption || [f.sectionTitle, f.pageNumber ? t('m0916', { p0: f.pageNumber }) : ''].filter(Boolean).join(' · ') || t('m0911', { p0: f.figureNo })
const isLinked = id => !!active.value?.links.some(l => l.chunkId === id)

function sizeText(b) {
  if (!b) return '-'
  return b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`
}

let lightDismissPatched = false
async function openDetail(f) {
  active.value = f
  captionDraft.value = f.caption || ''
  pickKeyword.value = ''
  pickResults.value = []
  dlgAsk.value = null
  dlgNotice.value = null
  confirming.value = null
  showPage.value = false
  pageBroken.value = false
  await nextTick()
  const d = dlg.value
  if (!lightDismissPatched && !('closedBy' in HTMLDialogElement.prototype)) {
    lightDismissPatched = true
    const outside = e => {
      const r = d.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    d.addEventListener('pointerdown', e => { pressedOutside = outside(e) })
    d.addEventListener('pointerup', e => { if (pressedOutside && outside(e)) d.close() })
  }
  if (!d.open) d.showModal()
}

async function patch(body, okText) {
  busy.value = true
  try {
    const res = await http.patch(`${kbBase.value}/figures/${encodeURIComponent(active.value.id)}`, { ...body, version: active.value.version })
    if (!res.success) {
      tell('error', res.message || t('m0181'))
      return false
    }
    if (okText) tell('success', okText)
    await load()
    emit('changed')
    return true
  } finally {
    busy.value = false
  }
}

function toggleEnabled(e) {
  patch({ enabled: e.target.checked }, e.target.checked ? t('m1827') : t('m2626'))
}

async function saveCaption() {
  if (await patch({ caption: captionDraft.value }, t('m2627'))) captionDraft.value = active.value?.caption || ''
}

async function linkCall(promise, okText) {
  busy.value = true
  try {
    const res = await promise
    if (!res.success) {
      tell('error', res.message || t('m0946'))
      // 别人刚改过时，刷新拿到最新状态
      await load()
      return
    }
    tell('success', okText)
    await load()
    emit('changed')
  } finally {
    busy.value = false
  }
}

function addManual(chunkId) {
  linkCall(http.post(`${kbBase.value}/figures/${encodeURIComponent(active.value.id)}/links`, { chunkId, version: active.value.version }), t('m2538'))
}

const exporting = ref(false)
async function exportTable() {
  exporting.value = true
  try {
    const ok = await downloadFile(`${kbBase.value}/documents/${encodeURIComponent(props.docId)}/figures/export`, t('m2628'))
    if (!ok) showToast(t('m2197'), 'error')
  } finally {
    exporting.value = false
  }
}

async function confirmAll() {
  // 只确认当前筛出来的（原因、章节、页码）
  const ids = filtered.value.filter(f => needsReview(f) && f.links.length).map(f => f.id)
  if (!ids.length) return
  const ok = await confirmDialog({
    title: t('m2629', { p0: ids.length }),
    message: t('m2630'),
    confirmText: t('m2631')
  })
  if (!ok) return
  busy.value = true
  try {
    const res = await http.post(`${kbBase.value}/figures/confirm-current`, { figureIds: ids })
    if (!res.success) {
      showToast(res.message || t('m2632'), 'error')
      return
    }
    showToast(t('m2633', { p0: res.data?.confirmed ?? ids.length }), 'success')
    await load()
    emit('changed')
  } finally {
    busy.value = false
  }
}

async function confirmCandidate(c) {
  await linkCall(http.post(`${kbBase.value}/figures/${encodeURIComponent(active.value.id)}/links`, { chunkId: c.chunkId, replace: true, version: active.value.version }), t('m2634', { p0: c.chunkNo || '?' }))
  confirming.value = null
}

function removeLink(chunkId) {
  const v = active.value.version ? `?version=${encodeURIComponent(active.value.version)}` : ''
  linkCall(http.delete(`${kbBase.value}/figures/${encodeURIComponent(active.value.id)}/links/${encodeURIComponent(chunkId)}${v}`), t('m2635'))
}

function undo() {
  linkCall(http.post(`${kbBase.value}/figures/${encodeURIComponent(active.value.id)}/undo`, { version: active.value.version }), t('m2636'))
}

function searchChunksLater() {
  clearTimeout(pickTimer)
  pickTimer = setTimeout(searchChunks, 300)
}

async function searchChunks() {
  const kw = pickKeyword.value.trim()
  if (!kw) {
    pickResults.value = []
    return
  }
  const res = await http.get(`${kbBase.value}/documents/${encodeURIComponent(props.docId)}/chunks`, { keyword: kw, status: 'enabled', page: 1, size: 8 })
  pickResults.value = res.success ? (res.data?.records || []) : []
}

async function recognize(scope, extra, title) {
  busy.value = true
  let est
  try {
    est = await http.post(`${kbBase.value}/figures/recognize`, { scope, ...extra, confirm: false })
  } finally {
    busy.value = false
  }
  const inDialog = scope === 'FIGURE'
  const fail = text => (inDialog ? tell('error', text) : showToast(text, 'error', 6000))
  if (!est.success) {
    fail(est.message || t('m0946'))
    return
  }
  const d = est.data
  if (!d.recognizer) {
    fail(d.recognizerReason ? t('m2637', { p0: d.recognizerReason }) : t('m2638'))
    return
  }
  const r = d.recognizer
  const how = `${r.kind === 'VLM' ? t('m0571') : 'OCR'} ${r.model}${r.cloud ? t('m2639') : ''}`
  const message = scope === 'FIGURE'
    ? t('m2640', { p0: how })
    : t('m2641', { p0: d.figures, p1: d.calls, p2: d.cached ? t('m2642', { p0: d.cached }) : '', p3: how })
  const start = async () => {
    busy.value = true
    try {
      const res = await http.post(`${kbBase.value}/figures/recognize`, { scope, ...extra, confirm: true })
      dlgAsk.value = null
      if (inDialog) {
        res.success ? tell('running', t('m2643')) : tell('error', res.message || t('m0946'))
      } else {
        showToast(res.success ? t('m2644', { p0: res.data?.queued ?? '' }) : (res.message || t('m0946')), res.success ? 'success' : 'error')
      }
      if (res.success) setTimeout(load, 1200)
    } finally {
      busy.value = false
    }
  }
  if (inDialog) {
    dlgAsk.value = { title, text: message, confirmText: t('m2645'), run: start }
    return
  }
  if (!(await confirmDialog({ title, message, confirmText: t('m2645') }))) return
  start()
}

function recognizeOne() {
  recognize('FIGURE', { figureId: active.value.id }, t('m2646'))
}

// 视觉模型复核：先估算张数和模型，确认后在后台做
async function vlmReview() {
  busy.value = true
  let est
  try {
    est = await http.post(`${kbBase.value}/figures/vlm-review`, { documentId: props.docId, confirm: false })
  } finally {
    busy.value = false
  }
  if (!est.success) {
    showToast(est.message || t('m2647'), 'error')
    return
  }
  const d = est.data
  if (!d.reviewer) {
    showToast(d.reason ? t('m2648', { p0: d.reason }) : t('m2649'), 'error', 6000)
    return
  }
  if (!d.figures) {
    showToast(t('m2650'), 'info')
    return
  }
  const ok = await confirmDialog({
    title: t('m2651', { p0: d.figures }),
    message: t('m2652', { p0: d.reviewer.model, p1: d.reviewer.cloud ? t('m2639') : '', p2: d.calls }),
    confirmText: t('m2653')
  })
  if (!ok) return
  busy.value = true
  try {
    const res = await http.post(`${kbBase.value}/figures/vlm-review`, { documentId: props.docId, confirm: true })
    showToast(res.success ? t('m2654', { p0: res.data?.queued ?? '' }) : (res.message || t('m0946')), res.success ? 'success' : 'error')
    if (res.success) setTimeout(load, 8000)
  } finally {
    busy.value = false
  }
}

function retryFailed() {
  recognize('FAILED', { documentId: props.docId }, t('m2655', { p0: failedCount.value }))
}

function recognizeDoc() {
  recognize('DOCUMENT', { documentId: props.docId }, t('m2656'))
}
</script>

<style scoped>
.kfl-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.kfl-summary { font-size: 13px; color: var(--text-muted); }
.kfl-section { max-width: 220px; }
.kfl-pages { display: inline-flex; align-items: center; gap: 4px; color: var(--text-muted); font-size: 12px; }
.kfl-pages input { width: 64px; padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); }
.kfl-tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.kfl-tools select { padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); }
.kfl-empty { padding: 36px 20px; text-align: center; color: var(--text-muted); font-size: 13px; }
.kfl-empty > i { font-size: 28px; opacity: .5; }
.kfl-empty p { margin: 8px 0 0; }
.kfl-muted { color: var(--text-muted); font-size: 12px; }
.kfl-grid { list-style: none; margin: 0 0 12px; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr)); gap: 10px; }
.kfl-card { display: flex; flex-direction: column; gap: 6px; width: 100%; padding: 8px; text-align: start; cursor: pointer; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); transition: border-color .15s, box-shadow .15s; }
.kfl-card:hover { border-color: var(--accent-blue, #3b82f6); box-shadow: 0 4px 14px rgba(59, 130, 246, .12); }
.kfl-card:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kfl-card.off { opacity: .55; }
.kfl-thumb { position: relative; display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 8px; background: var(--bg-input, rgba(148, 163, 184, .12)); }
.kfl-thumb img { width: 100%; height: 100%; object-fit: contain; }
.kfl-no { position: absolute; left: 6px; top: 6px; padding: 0 6px; border-radius: 6px; font-size: 11px; line-height: 18px; background: rgba(15, 23, 42, .6); color: #fff; }
.kfl-cap { font-size: 12.5px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.8em; }
.kfl-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.kfl-chip { display: inline-block; padding: 0 7px; border-radius: 999px; font-size: 11px; line-height: 19px; background: rgba(148, 163, 184, .18); color: var(--text-muted); white-space: nowrap; }
.kfl-chip.ok { background: rgba(16, 185, 129, .13); color: #059669; }
.kfl-chip.info { background: rgba(59, 130, 246, .12); color: var(--accent-blue, #3b82f6); }
.kfl-chip.warn { background: rgba(245, 158, 11, .14); color: #b45309; }
.kfl-review-pill { margin-left: 6px; padding: 0 8px; border: none; border-radius: 999px; font: inherit; font-size: 12px; line-height: 20px; cursor: pointer; background: rgba(245, 158, 11, .14); color: #b45309; }
.kfl-skipped, .kfl-stats { margin-left: 6px; }
.kfl-ev-decided .kfl-link { margin-left: auto; }
.kfl-review-pill:hover { background: rgba(245, 158, 11, .24); }
.kfl-review-pill:focus-visible { outline: 2px solid #f59e0b; outline-offset: 2px; }
.kfl-evidence { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 10px; }
.kfl-evidence.review { border-color: rgba(245, 158, 11, .45); background: rgba(245, 158, 11, .05); }
.kfl-ev-ask { margin: 0; display: flex; gap: 6px; align-items: baseline; font-size: 12.5px; line-height: 1.6; color: #b45309; }
.kfl-ev-ask.muted { color: var(--text-muted); }
.kfl-ev-decided { margin: 0; display: flex; gap: 6px; align-items: baseline; font-size: 12px; color: #059669; }
.kfl-ev-notes { margin: 0; padding-inline-start: 18px; font-size: 12px; line-height: 1.6; color: var(--text-muted); }
.kfl-cands { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.kfl-cands li { display: flex; flex-direction: column; gap: 4px; padding: 8px 10px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-card, #fff); min-width: 0; }
.kfl-cands li.current { border-color: rgba(16, 185, 129, .45); }
.kfl-cand-head { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 12.5px; }
.kfl-cand-text { margin: 0; font-size: 12.5px; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.kfl-cand-actions { display: flex; justify-content: flex-end; align-items: center; gap: 6px; flex-wrap: wrap; }
.kfl-cand-actions .btn-create-agent { padding: 4px 12px; font-size: 12px; }
.kfl-cand-actions .btn-secondary { padding: 4px 10px; font-size: 12px; }

.kfl-dialog { position: fixed; inset: 0; margin: auto; height: fit-content; width: min(1080px, 95vw); max-height: 92vh; padding: 0; border: none; border-radius: 16px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .32); }
.kfl-dialog:modal { overscroll-behavior: contain; }
.kfl-dialog::backdrop { background: rgba(15, 23, 42, .5); overflow: hidden; overscroll-behavior: contain; }
.kfl-dialog[open] { display: flex; flex-direction: column; }
.kfl-dhead { display: flex; align-items: center; gap: 12px; padding: 14px 16px 12px 22px; border-bottom: 1px solid var(--border-color); min-width: 0; }
.kfl-dhead h1 { margin: 0; font-size: 16px; white-space: nowrap; }
.kfl-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.kfl-dclose { margin: 0 0 0 auto; }
.kfl-dclose button { width: 32px; height: 32px; border: none; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.kfl-dclose button:hover { background: var(--bg-input, rgba(148, 163, 184, .15)); color: var(--text-primary, inherit); }
.kfl-dbody { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); min-height: 0; overflow: auto; }
.kfl-stage { margin: 0; padding: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: var(--bg-input, rgba(148, 163, 184, .08)); border-right: 1px solid var(--border-color); }
.kfl-stage-tabs { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--bg-card, #fff); border: 1px solid var(--border-color); align-self: center; }
.kfl-stage-tabs button { border: none; background: transparent; padding: 4px 12px; border-radius: 6px; font: inherit; font-size: 12px; color: var(--text-muted); cursor: pointer; }
.kfl-stage-tabs button[aria-pressed='true'] { background: var(--accent-blue, #3b82f6); color: #fff; }
.kfl-stage-tabs button:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 1px; }
.kfl-stage img.kfl-page { max-height: 72vh; box-shadow: 0 2px 10px rgba(15, 23, 42, .12); }
.kfl-stage img { max-width: 100%; max-height: 66vh; width: auto; height: auto; object-fit: contain; border-radius: 6px; background: #fff; }
.kfl-info { padding: 16px 22px 20px; display: flex; flex-direction: column; gap: 14px; min-width: 0; overflow: auto; max-height: 76vh; }
.kfl-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kfl-switch { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); cursor: pointer; }
.kfl-switch input { appearance: none; width: 32px; height: 18px; border-radius: 999px; background: #cbd5e1; position: relative; cursor: pointer; transition: background .2s; margin: 0; }
.kfl-switch input::before { content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: translate .2s; }
.kfl-switch input:checked { background: var(--accent-blue, #3b82f6); }
.kfl-switch input:checked::before { translate: 14px 0; }
.kfl-warn { margin: 0; padding: 8px 10px; border-radius: 8px; font-size: 12px; background: rgba(245, 158, 11, .12); color: #b45309; }
.kfl-ask { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(59, 130, 246, .35); background: rgba(59, 130, 246, .08); font-size: 12.5px; line-height: 1.6; }
.kfl-ask > div:first-child { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.kfl-ask span { color: var(--text-muted); }
.kfl-ask-actions { display: flex; gap: 6px; flex-shrink: 0; }
.kfl-notice { margin: 0; display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 8px; font-size: 12.5px; background: rgba(16, 185, 129, .1); color: #059669; }
.kfl-notice.error { background: rgba(225, 29, 72, .08); color: #e11d48; }
.kfl-notice.running { background: rgba(59, 130, 246, .08); color: var(--accent-blue, #3b82f6); }
.kfl-field { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--text-muted); }
.kfl-inline { display: flex; gap: 8px; }
.kfl-inline input, .kfl-pick input { flex: 1; min-width: 0; padding: 7px 9px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.kfl-block { display: flex; flex-direction: column; gap: 6px; }
.kfl-block-title { display: flex; align-items: baseline; gap: 8px; font-size: 12px; font-weight: 600; color: var(--text-muted); }
.kfl-block-title .kfl-link { margin-left: auto; }
.kfl-text { margin: 0; padding: 8px 10px; max-height: 160px; overflow: auto; white-space: pre-wrap; word-break: break-word; font: inherit; font-size: 12.5px; line-height: 1.6; border-radius: 8px; background: var(--bg-input, rgba(148, 163, 184, .1)); }
.kfl-desc { margin: 0; font-size: 12px; line-height: 1.6; color: var(--text-muted); }
.kfl-links, .kfl-pick-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.kfl-links li, .kfl-pick-list li { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 12.5px; min-width: 0; }
.kfl-no-inline { font-weight: 600; flex-shrink: 0; }
.kfl-snippet { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kfl-pick { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
.kfl-link { border: none; background: none; padding: 0; color: var(--accent-blue, #3b82f6); cursor: pointer; font-size: 12px; flex-shrink: 0; }
.kfl-link:disabled { color: var(--text-muted); cursor: default; }
.kfl-link.danger { color: var(--accent-rose, #e11d48); }
@media (max-width: 860px) {
  .kfl-dbody { grid-template-columns: 1fr; }
  .kfl-stage { border-right: none; border-bottom: 1px solid var(--border-color); }
}
</style>
