<template>
  <dialog ref="dlg" class="kfs" aria-labelledby="kfs-title" @close="$emit('close')" @cancel="onCancel">
    <form class="kfs-shell" @submit.prevent="save">
      <header class="kfs-head">
        <div>
          <h1 id="kfs-title">{{ $t('m1656') }}</h1>
          <p>{{ $t('m2657') }}</p>
        </div>
        <button type="button" class="kfs-x" :aria-label="$t('m0381')" @click="close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </header>

      <div v-if="!view" class="kfs-loading"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> {{ $t('m0597') }}</div>
      <div v-else class="kfs-body">
        <!-- 模式：最常改的一项放最上面 -->
        <div class="kfs-modes" role="radiogroup" :aria-label="$t('m2658')">
          <label class="kfs-mode" :class="{ on: form.contentMode === 'TEXT' }">
            <input v-model="form.contentMode" type="radio" value="TEXT" :disabled="!canManage">
            <span class="kfs-mode-icon"><i class="fa-solid fa-align-left" aria-hidden="true"></i></span>
            <span><b>{{ $t('m2659') }}</b><small>{{ $t('m2660') }}</small></span>
          </label>
          <label class="kfs-mode" :class="{ on: form.contentMode === 'TEXT_IMAGE' }">
            <input v-model="form.contentMode" type="radio" value="TEXT_IMAGE" :disabled="!canManage">
            <span class="kfs-mode-icon"><i class="fa-regular fa-images" aria-hidden="true"></i></span>
            <span><b>{{ $t('m2661') }}</b><small>{{ $t('m2662') }}</small></span>
          </label>
        </div>

        <div v-if="form.contentMode !== 'TEXT_IMAGE'" class="kfs-empty">
          <i class="fa-regular fa-image" aria-hidden="true"></i>
          <p>{{ $t('m2663') }}</p>
        </div>

        <template v-else>
          <!-- 状态：一行数字 -->
          <dl class="kfs-stats">
            <div><dt>{{ $t('m1064') }}</dt><dd>{{ view.figureCount }}</dd></div>
            <div><dt>{{ $t('m2538') }}</dt><dd>{{ view.linkedCount }}</dd></div>
            <div><dt>{{ $t('m2664') }}</dt><dd>{{ view.pendingCount }}</dd></div>
            <div><dt>{{ $t('m2665') }}</dt><dd>{{ view.derivedChunks }}</dd></div>
            <div><dt>{{ $t('m2666') }}</dt><dd>{{ view.recognitionCalls }}</dd></div>
            <div><dt>{{ $t('m2667') }}</dt><dd>{{ Number(view.recognitionTokens || 0).toLocaleString() }}</dd></div>
          </dl>
          <p v-if="view.documentsToExtract" class="kfs-hint"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> {{ $t('m2668') }} {{ view.documentsToExtract }} {{ $t('m2669') }}</p>

          <div class="kfs-tabs" role="tablist" :aria-label="$t('m2670')" @keydown="onTabKey">
            <button
              v-for="t in TABS"
              :id="`kfs-tab-${t.key}`"
              :key="t.key"
              type="button"
              role="tab"
              :aria-selected="tab === t.key"
              :tabindex="tab === t.key ? 0 : -1"
              @click="tab = t.key"
            >
              <i :class="t.icon" aria-hidden="true"></i>{{ t.label }}<span v-if="tabOn(t.key)" class="kfs-dot" aria-hidden="true"></span>
            </button>
          </div>

          <div class="kfs-panels">
            <!-- 图片识别 -->
            <div role="tabpanel" aria-labelledby="kfs-tab-recognize" :hidden="tab !== 'recognize'">
              <fieldset class="kfs-fields" :disabled="!canManage">
                <div class="kfs-grid">
                  <label class="kfs-field">
                    <span>{{ $t('m2671') }}</span>
                    <select v-model="form.imageRecognition">
                      <option value="AUTO">{{ $t('m2672') }}</option>
                      <option value="VLM">{{ $t('m2673') }}</option>
                      <option value="OCR">OCR</option>
                      <option value="OCR_THEN_VLM">{{ $t('m2674') }}</option>
                    </select>
                  </label>
                  <label class="kfs-field">
                    <span>{{ $t('m2675') }}</span>
                    <input v-model.number="form.imageLimit" type="number" min="1" max="1000" placeholder="200" inputmode="numeric">
                  </label>
                </div>
                <label class="kfs-field">
                  <span>{{ $t('m2676') }}</span>
                  <select v-model="modelKey" :disabled="form.imageRecognition === 'OCR'">
                    <option value="">{{ defaultLabel }}</option>
                    <option v-for="m in view.visionModels" :key="m.providerId + '|' + m.model" :value="m.providerId + '|' + m.model" :disabled="!m.ready">
                      {{ m.providerName }} / {{ m.model }}{{ m.local ? $t('m2677') : $t('m2678') }}{{ m.ready ? '' : $t('m2679') }}
                    </option>
                  </select>
                </label>
              </fieldset>
              <div class="kfs-status" :class="view.recognizerAvailable ? 'ok' : 'warn'">
                <i :class="view.recognizerAvailable ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'" aria-hidden="true"></i>
                <div>
                  <template v-if="view.recognizerAvailable">
                    {{ $t('m2680') }}<b v-for="(r, i) in view.recognizers" :key="i">{{ i ? ' → ' : '' }}{{ r.kind === 'VLM' ? $t('m0571') : 'OCR' }} {{ r.model }}{{ r.cloud ? $t('m2678') : '' }}</b>
                  </template>
                  <template v-else>
                    {{ $t('m2681') }}{{ view.recognizerReason || $t('m2682') }}{{ $t('m2683') }}
                  </template>
                </div>
              </div>
            </div>

            <!-- 检索 -->
            <div role="tabpanel" aria-labelledby="kfs-tab-search" :hidden="tab !== 'search'">
              <fieldset class="kfs-fields" :disabled="!canManage">
                <div class="kfs-card">
                <label class="kfs-switch">
                  <input v-model="form.textRetrieval" type="checkbox" role="switch">
                  <span><b>{{ $t('m2684') }}</b><small>{{ $t('m2685') }}</small></span>
                </label>
                <label class="kfs-switch">
                  <input v-model="form.descriptionRetrieval" type="checkbox" role="switch">
                  <span>
                    <b>{{ $t('m2686') }}</b>
                    <small>{{ $t('m2687') }}</small>
                    <small class="kfs-note" :class="{ warn: form.descriptionRetrieval && !form.textRetrieval }">
                      <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
                      {{ $t('m2688') }}{{ form.descriptionRetrieval && !form.textRetrieval ? $t('m2689') : '' }}
                    </small>
                  </span>
                </label>
                </div>
                <div class="kfs-card">
                <label class="kfs-switch">
                  <input v-model="form.vectorSearch" type="checkbox" role="switch">
                  <span>
                    <b>{{ $t('m2690') }}</b>
                    <small v-if="view.vectorModel">{{ $t('m2691') }}{{ view.vectorModel.cloud ? $t('m2692') : '' }}{{ $t('m2693') }}</small>
                    <small v-else>{{ view.vectorReason || $t('m2694') }}</small>
                  </span>
                </label>
              <div v-if="form.vectorSearch" class="kfs-vec" :class="{ warn: view.vectorSearch && view.vectorReason }">
                <div class="kfs-vec-row">
                  <label class="kfs-inline" for="kfs-threshold">{{ $t('m2695') }}</label>
                  <input id="kfs-threshold" v-model.number="form.vectorThreshold" class="kfs-num" type="number" min="0.05" max="0.95" step="0.01" inputmode="decimal">
                  <small>{{ $t('m2696') }}</small>
                  <span class="kfs-spacer"></span>
                  <button v-if="view.vectorSearch && !view.vectorReason" type="button" class="kfs-link" @click="searchOpen = true">
                    <i class="fa-solid fa-flask" aria-hidden="true"></i> {{ $t('m2393') }}
                  </button>
                </div>
                <template v-if="view.vectorSearch">
                  <p v-if="view.vectorReason" class="kfs-vec-msg"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> {{ view.vectorReason }}</p>
                  <template v-else>
                    <div class="kfs-vec-row">
                      <span>{{ $t('m2697') }} <b>{{ view.vectorizedCount }}</b> {{ $t('m0934') }}<template v-if="view.vectorPending"> {{ $t('m2698') }} <b>{{ view.vectorPending }}</b> {{ $t('m0934') }}</template></span>
                      <span class="kfs-spacer"></span>
                      <button v-if="canManage && view.vectorPending && !vectorRunning" type="button" class="kfs-link" :disabled="busy" @click="buildVectors">{{ $t('m2699') }}</button>
                    </div>
                    <template v-if="vectorRunning">
                      <label class="kfs-vec-label" for="kfs-vec-progress">{{ $t('m2700') }} {{ view.vectorProgress.done }} / {{ view.vectorProgress.total }}</label>
                      <progress id="kfs-vec-progress" class="kfs-progress" :max="view.vectorProgress.total || 1" :value="view.vectorProgress.done"></progress>
                    </template>
                    <small v-else-if="view.vectorProgress?.lastError" class="kfs-vec-err">{{ $t('m2701') }}{{ view.vectorProgress.lastError }}</small>
                  </template>
                </template>
                <small v-else class="kfs-vec-label">{{ $t('m2702') }}</small>
              </div>
                </div>
              </fieldset>
            </div>

            <!-- 复核与授权 -->
            <div role="tabpanel" aria-labelledby="kfs-tab-review" :hidden="tab !== 'review'">
              <fieldset class="kfs-fields" :disabled="!canManage">
                <label class="kfs-switch">
                  <input v-model="form.vlmReview" type="checkbox" role="switch">
                  <span>
                    <b>{{ $t('m2703') }}</b>
                    <small v-if="view.reviewer">{{ $t('m2704') }}{{ view.reviewer.cloud ? $t('m2692') : '' }}{{ $t('m2705') }}</small>
                    <small v-else>{{ $t('m2706') }}</small>
                  </span>
                </label>
              </fieldset>
              <label class="kfs-switch" :class="{ locked: !isSuperAdmin }">
                <input v-model="form.cloudAllowed" type="checkbox" role="switch" :disabled="!isSuperAdmin">
                <span>
                  <b>{{ $t('m2707') }}</b>
                  <small v-if="isSuperAdmin">{{ $t('m2708') }}</small>
                  <small v-else>{{ $t('m2709') }}</small>
                </span>
              </label>
            </div>
          </div>
        </template>
      </div>

      <!-- 弹窗里的提示和确认：浏览器把原生弹窗放在最上层，全局确认框和提示条会被挡住，所以都放在这里 -->
      <div v-if="ask" class="kfs-ask" role="alertdialog" aria-labelledby="kfs-ask-title">
        <i class="fa-solid fa-circle-question" aria-hidden="true"></i>
        <div class="kfs-ask-body">
          <b id="kfs-ask-title">{{ ask.title }}</b>
          <ul><li v-for="(l, i) in ask.lines" :key="i">{{ l }}</li></ul>
        </div>
        <div class="kfs-ask-actions">
          <button type="button" class="btn-secondary" @click="ask = null">{{ $t('m0175') }}</button>
          <button type="button" class="btn-create-agent" :disabled="busy" autofocus @click="ask.run()">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-play'" aria-hidden="true"></i> {{ ask.confirmText }}
          </button>
        </div>
      </div>
      <div v-else-if="notice" class="kfs-notice" :class="notice.tone" role="status" aria-live="polite">
        <i :class="notice.icon" aria-hidden="true"></i>
        <div class="kfs-ask-body">
          <b>{{ notice.title }}</b>
          <span v-if="notice.text">{{ notice.text }}</span>
          <span v-if="notice.progress" class="kfs-bar"><span :style="{ width: notice.progress + '%' }"></span></span>
        </div>
        <button v-if="!notice.sticky" type="button" class="kfs-link" @click="notice = null">{{ $t('m0959') }}</button>
      </div>

      <footer class="kfs-foot">
        <button v-if="canManage && view?.contentMode === 'TEXT_IMAGE'" type="button" class="btn-secondary" :disabled="busy || !!ask" @click="backfill">
          <i class="fa-solid fa-images" aria-hidden="true"></i> {{ $t('m2710') }}
        </button>
        <span class="kfs-spacer"></span>
        <button type="button" class="btn-secondary" @click="close">{{ $t('m0175') }}</button>
        <button v-if="canManage" type="submit" class="btn-create-agent" :disabled="busy || !view">
          <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'" aria-hidden="true"></i> {{ $t('m0382') }}
        </button>
      </footer>
    </form>
    <FigureVectorSearch :open="searchOpen" :kb-id="kbId" :threshold="Number(view?.vectorThreshold) || 0.4" @close="searchOpen = false" />
  </dialog>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import FigureVectorSearch from './FigureVectorSearch.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  kbId: { type: String, default: '' },
  canManage: { type: Boolean, default: false },
  isSuperAdmin: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'saved', 'started'])
const { showToast } = useToast()

const dlg = ref(null)
const view = ref(null)
const busy = ref(false)
const form = reactive({ contentMode: 'TEXT', imageRecognition: 'AUTO', providerId: '', model: '', imageLimit: null, cloudAllowed: false, textRetrieval: false, descriptionRetrieval: true, vlmReview: false, vectorSearch: false, vectorThreshold: 0.4 })
const searchOpen = ref(false)

// 分类页签：方向键在页签间移动并切换（选中跟随焦点）
const TABS = [
  { key: 'recognize', get label() { return t('m2711') }, icon: 'fa-solid fa-wand-magic-sparkles' },
  { key: 'search', get label() { return t('m2712') }, icon: 'fa-solid fa-magnifying-glass' },
  { key: 'review', get label() { return t('m2713') }, icon: 'fa-solid fa-shield-halved' }
]
const tab = ref('recognize')
function tabOn(key) {
  if (key === 'search') return form.textRetrieval || form.vectorSearch
  if (key === 'review') return form.vlmReview || form.cloudAllowed
  return false
}
function onTabKey(e) {
  const keys = TABS.map(t => t.key)
  let i = keys.indexOf(tab.value)
  if (e.key === 'ArrowRight') i = (i + 1) % keys.length
  else if (e.key === 'ArrowLeft') i = (i - 1 + keys.length) % keys.length
  else if (e.key === 'Home') i = 0
  else if (e.key === 'End') i = keys.length - 1
  else return
  e.preventDefault()
  tab.value = keys[i]
  nextTick(() => document.getElementById(`kfs-tab-${keys[i]}`)?.focus())
}
const vectorRunning = computed(() => !!view.value?.vectorProgress?.running)
const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}`)

const modelKey = computed({
  get: () => (form.providerId ? `${form.providerId}|${form.model || ''}` : ''),
  set: v => {
    if (!v) { form.providerId = ''; form.model = ''; return }
    const i = v.indexOf('|')
    form.providerId = v.slice(0, i)
    form.model = v.slice(i + 1)
  }
})
const defaultLabel = computed(() => {
  const d = view.value?.platformDefault
  return d ? t('m2714', { p0: d.providerName, p1: d.model, p2: d.local ? t('m2677') : t('m2678') }) : t('m2715')
})

watch(() => props.open, async v => {
  if (v) {
    view.value = null
    tab.value = 'recognize'
    ask.value = null
    notice.value = null
    await nextTick()
    if (!dlg.value.open) dlg.value.showModal()
    load()
  } else if (dlg.value?.open) {
    dlg.value.close()
  }
})

async function load() {
  const res = await http.get(`${base.value}/figure-settings`)
  if (!res.success) {
    say('error', t('m2716'), res.message || t('m2717'))
    return
  }
  apply(res.data)
}

function apply(d) {
  view.value = d
  Object.assign(form, {
    contentMode: d.contentMode, imageRecognition: d.imageRecognition || 'AUTO',
    providerId: d.providerId || '', model: d.model || '', imageLimit: d.imageLimit ?? null,
    cloudAllowed: !!d.cloudAllowed, textRetrieval: !!d.textRetrieval, descriptionRetrieval: d.descriptionRetrieval !== false,
    vlmReview: !!d.vlmReview,
    vectorSearch: !!d.vectorSearch,
    vectorThreshold: Number(d.vectorThreshold) || 0.4
  })
  if (d.vectorProgress?.running) pollVectors()
}

// 弹窗内的确认（ask）和结果 / 进度提示（notice）
const ask = ref(null)
const notice = ref(null)
let pollTimer = null
onBeforeUnmount(() => clearTimeout(pollTimer))

function say(tone, title, text, extra = {}) {
  const icon = { success: 'fa-solid fa-circle-check', error: 'fa-solid fa-circle-xmark', info: 'fa-solid fa-circle-info', running: 'fa-solid fa-spinner fa-spin' }[tone]
  notice.value = { tone, icon, title, text, ...extra }
}

function save() {
  if (busy.value) return
  const wasImage = view.value?.contentMode === 'TEXT_IMAGE'
  if (wasImage && form.contentMode === 'TEXT') {
    ask.value = {
      title: t('m2718'),
      lines: [t('m2719'), t('m2720')],
      confirmText: t('m2721'),
      run: doSave
    }
    return
  }
  doSave()
}

async function doSave() {
  busy.value = true
  try {
    const res = await http.put(`${base.value}/figure-settings`, {
      ...form,
      providerId: form.providerId || null,
      model: form.model || null,
      imageLimit: form.imageLimit || null,
      vectorThreshold: form.vectorSearch ? clampThreshold(form.vectorThreshold) : null
    })
    ask.value = null
    if (!res.success) {
      say('error', t('m0181'), res.message || t('m2717'))
      return
    }
    apply(res.data)
    say(res.data?.hint ? 'info' : 'success', t('m2722'), res.data?.hint || '')
    emit('saved', res.data)
  } finally {
    busy.value = false
  }
}

function clampThreshold(v) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(0.95, Math.max(0.05, Math.round(n * 100) / 100)) : 0.4
}

/** 补算图片向量：先估算张数，确认后在后台算，这里显示进度 */
async function buildVectors() {
  busy.value = true
  notice.value = null
  let est
  try {
    est = await http.post(`${base.value}/figures/vectors/build`, { confirm: false })
  } finally {
    busy.value = false
  }
  if (!est.success) {
    say('error', t('m2723'), est.message || t('m2717'))
    return
  }
  const d = est.data
  if (!d.pending) {
    say('info', t('m2724'), t('m2725'))
    return
  }
  ask.value = {
    title: t('m2699'),
    lines: [t('m2726', { p0: d.pending, p1: d.model, p2: d.cloud ? t('m2639') : t('m2677') }), t('m2727')],
    confirmText: t('m2728'),
    run: startVectors
  }
}

async function startVectors() {
  busy.value = true
  try {
    const res = await http.post(`${base.value}/figures/vectors/build`, { confirm: true })
    ask.value = null
    if (!res.success) {
      say('error', t('m2729'), res.message || t('m2717'))
      return
    }
    say('running', t('m2730'), t('m2731'), { sticky: false })
    pollVectors()
  } finally {
    busy.value = false
  }
}

let vectorTimer = null
onBeforeUnmount(() => clearTimeout(vectorTimer))
function pollVectors() {
  clearTimeout(vectorTimer)
  vectorTimer = setTimeout(async () => {
    if (!props.open) return
    const res = await http.get(`${base.value}/figure-settings`)
    if (!res.success) return
    const keep = { ...form }
    view.value = { ...res.data }
    Object.assign(form, keep)
    if (res.data.vectorProgress?.running) {
      pollVectors()
    } else if (notice.value?.tone === 'running' && notice.value?.title.includes(t('m1156'))) {
      const p = res.data.vectorProgress || {}
      say(p.failed ? 'info' : 'success', t('m2732'), t('m2733', { p0: p.done || 0, p1: p.failed ? t('m2734', { p0: p.failed }) : '' }))
    }
  }, 2000)
}

/** 补处理：先在弹窗里列出要做什么，确认后在后台执行，并在这里显示进度 */
async function backfill() {
  busy.value = true
  notice.value = null
  let est
  try {
    est = await http.post(`${base.value}/figures/recognize`, { scope: 'PENDING', confirm: false })
  } finally {
    busy.value = false
  }
  if (!est.success) {
    say('error', t('m2735'), est.message || t('m2717'))
    return
  }
  const d = est.data
  const r = d.recognizer
  const lines = [
    d.documentsToExtract ? t('m2736', { p0: d.documentsToExtract }) : '',
    d.calls ? t('m2737', { p0: d.calls, p1: r ? (r.kind === 'VLM' ? t('m2738') : 'OCR ') + r.model : '—', p2: r?.cloud ? t('m2639') : t('m2677') }) : '',
    d.cached ? t('m2739', { p0: d.cached }) : '',
    d.reuse ? t('m2740', { p0: d.reuse }) : ''
  ].filter(Boolean)
  if (!lines.length) {
    say('info', t('m2741'), d.recognizerReason ? t('m2637', { p0: d.recognizerReason }) : t('m2742'))
    return
  }
  lines.push(t('m2743'))
  ask.value = { title: t('m2710'), lines, confirmText: t('m2744'), run: startBackfill }
}

async function startBackfill() {
  busy.value = true
  try {
    const res = await http.post(`${base.value}/figures/recognize`, { scope: 'PENDING', confirm: true })
    ask.value = null
    if (!res.success) {
      say('error', t('m2745'), res.message || t('m2717'))
      return
    }
    say('running', t('m2746'), t('m2747', { p0: res.data?.queued ?? 0, p1: res.data?.documentsToExtract ? t('m2748', { p0: res.data.documentsToExtract }) : '' }), { sticky: true })
    emit('started')
    pollProgress(Math.max(1, (res.data?.queued || 0)))
  } finally {
    busy.value = false
  }
}

/** 每 3 秒刷新一次统计，直到没有排队识别、也没有待提取的文档 */
function pollProgress(total) {
  clearTimeout(pollTimer)
  pollTimer = setTimeout(async () => {
    if (!props.open) return
    const res = await http.get(`${base.value}/figure-settings`)
    if (!res.success) return
    view.value = { ...res.data }
    const left = (res.data.pendingCount || 0)
    const extracting = res.data.documentsToExtract || 0
    if (left > 0 || extracting > 0) {
      const done = Math.max(0, total - left)
      say('running', t('m2749'), t('m2750', { p0: extracting ? t('m2751', { p0: extracting }) : '', p1: left }), {
        sticky: true, progress: Math.round((done / Math.max(total, left)) * 100)
      })
      pollProgress(Math.max(total, left))
    } else {
      say('success', t('m2752'), t('m2753', { p0: res.data.figureCount, p1: res.data.linkedCount }))
    }
  }, 3000)
}
function close() {
  if (dlg.value?.open) dlg.value.close()
  else emit('close')
}

function onCancel() {
  // Esc 关闭：交给浏览器关闭，close 事件里通知父组件
}
</script>

<style scoped>
.kfs { position: fixed; inset: 0; margin: auto; height: fit-content; width: min(760px, 94vw); max-height: 92vh; padding: 0; border: none; border-radius: 16px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .3); }
.kfs:modal { overscroll-behavior: contain; }
.kfs::backdrop { background: rgba(15, 23, 42, .5); overflow: hidden; overscroll-behavior: contain; }
.kfs[open] { display: flex; }
.kfs-shell { display: flex; flex-direction: column; width: 100%; min-height: 0; margin: 0; }
.kfs-head { display: flex; align-items: flex-start; gap: 12px; padding: 18px 22px 14px; border-bottom: 1px solid var(--border-color); }
.kfs-head h1 { margin: 0; font-size: 17px; }
.kfs-head p { margin: 4px 0 0; font-size: 12.5px; color: var(--text-muted); }
.kfs-x { margin-left: auto; width: 32px; height: 32px; border: none; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.kfs-x:hover { background: var(--bg-input, rgba(148, 163, 184, .15)); color: var(--text-primary, inherit); }
.kfs-loading { padding: 60px; text-align: center; color: var(--text-muted); }
.kfs-body { display: flex; flex-direction: column; gap: 14px; padding: 18px 22px 16px; overflow: auto; }
.kfs-modes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.kfs-mode { position: relative; display: flex; gap: 12px; align-items: center; padding: 12px 14px; border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; transition: border-color .15s, background .15s; }
.kfs-mode input { position: absolute; opacity: 0; pointer-events: none; }
.kfs-mode:has(input:focus-visible) { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kfs-mode.on { border-color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .07); }
.kfs-mode-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--bg-input, rgba(148, 163, 184, .14)); color: var(--accent-blue, #3b82f6); flex-shrink: 0; }
.kfs-mode.on .kfs-mode-icon { background: var(--accent-blue, #3b82f6); color: #fff; }
.kfs-mode b, .kfs-switch b { display: block; font-size: 13px; font-weight: 600; }
.kfs-mode small, .kfs-switch small { display: block; font-size: 11.5px; color: var(--text-muted); line-height: 1.5; margin-top: 2px; }
.kfs-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 36px 20px; border: 1px dashed var(--border-color); border-radius: 12px; color: var(--text-muted); text-align: center; font-size: 13px; }
.kfs-empty i { font-size: 26px; opacity: .55; }
.kfs-empty p { margin: 0; max-width: 34em; line-height: 1.6; }
.kfs-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); margin: 0; border: 1px solid var(--border-color); border-radius: 12px; overflow: hidden; }
.kfs-stats div { padding: 8px 12px; min-width: 0; }
.kfs-stats div + div { border-left: 1px solid var(--border-color); }
.kfs-stats dt { font-size: 11px; color: var(--text-muted); white-space: nowrap; }
.kfs-stats dd { margin: 2px 0 0; font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; }
.kfs-hint { margin: -4px 0 0; font-size: 12px; color: var(--accent-amber, #d97706); }
.kfs-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--border-color); overflow: auto hidden; scrollbar-width: none; }
.kfs-tabs [role="tab"] { position: relative; flex: none; display: inline-flex; align-items: center; gap: 6px; padding: 9px 12px; border: none; background: none; color: var(--text-muted); font-size: 13px; cursor: pointer; border-radius: 8px 8px 0 0; }
.kfs-tabs [role="tab"]:hover { color: var(--text-primary, inherit); background: var(--bg-input, rgba(148, 163, 184, .1)); }
.kfs-tabs [role="tab"]:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: -2px; }
.kfs-tabs [aria-selected="true"] { color: var(--accent-blue, #3b82f6); }
.kfs-tabs [aria-selected="true"]::after { content: ''; position: absolute; inset: auto 8px 0; border-block-end: 2px solid var(--accent-blue, #3b82f6); }
.kfs-dot { width: 6px; height: 6px; border-radius: 50%; background: #10b981; }
.kfs-panels { min-block-size: 248px; }
.kfs-panels > [role="tabpanel"]:not([hidden]) { display: flex; flex-direction: column; gap: 10px; }
.kfs-fields { border: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.kfs-fields:disabled { opacity: .55; }
.kfs-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 10px; }
.kfs-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-muted); }
.kfs-field select, .kfs-field input, .kfs-num { padding: 7px 9px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); min-width: 0; }
.kfs-field select:focus-visible, .kfs-field input:focus-visible, .kfs-num:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 1px; }
.kfs-switch { display: flex; gap: 12px; align-items: flex-start; padding: 11px 14px; border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; transition: border-color .15s; }
.kfs-switch:hover { border-color: color-mix(in srgb, var(--accent-blue, #3b82f6) 40%, var(--border-color)); }
.kfs-switch.locked { cursor: default; }
.kfs-card { border: 1px solid var(--border-color); border-radius: 12px; overflow: hidden; transition: border-color .15s; }
.kfs-card:hover { border-color: color-mix(in srgb, var(--accent-blue, #3b82f6) 40%, var(--border-color)); }
.kfs-card > .kfs-switch { border: none; border-radius: 0; }
.kfs-card > * + * { border-top: 1px solid var(--border-color); }
/* 卡片里的补充内容：和上面的标题文字对齐（14 内边距 + 32 开关 + 12 间距） */
.kfs-card > .kfs-vec { padding-left: 58px; }
.kfs-switch small.kfs-note { margin-top: 4px; color: var(--text-secondary, var(--text-muted)); }
.kfs-switch small.kfs-note.warn { color: var(--accent-amber, #d97706); }
.kfs-switch small.kfs-note i { margin-right: 3px; }
.kfs-switch input { appearance: none; flex-shrink: 0; width: 32px; height: 18px; margin-top: 1px; border-radius: 999px; background: #cbd5e1; position: relative; cursor: inherit; transition: background .2s; }
.kfs-switch input::before { content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: translate .2s; }
.kfs-switch input:checked { background: var(--accent-blue, #3b82f6); }
.kfs-switch input:checked::before { translate: 14px 0; }
.kfs-switch input:disabled { opacity: .5; }
.kfs-switch input:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kfs-status { display: flex; gap: 8px; padding: 10px 12px; border-radius: 10px; font-size: 12.5px; line-height: 1.6; }
.kfs-status.ok { background: rgba(16, 185, 129, .1); }
.kfs-status.ok i { color: #10b981; margin-top: 3px; }
.kfs-status.warn { background: rgba(245, 158, 11, .12); }
.kfs-status.warn i { color: #d97706; margin-top: 3px; }
.kfs-vec { display: flex; flex-direction: column; gap: 8px; padding: 10px 14px 12px; background: var(--bg-input, rgba(148, 163, 184, .06)); font-size: 12.5px; }
.kfs-vec.warn { background: rgba(245, 158, 11, .12); }
.kfs-vec-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.kfs-vec-row b { font-variant-numeric: tabular-nums; }
.kfs-vec-row small, .kfs-vec-label { font-size: 11.5px; color: var(--text-muted); }
.kfs-inline { font-size: 12.5px; }
.kfs-num { width: 76px; padding: 5px 8px; text-align: center; font-variant-numeric: tabular-nums; }
.kfs-vec-msg { margin: 0; color: var(--accent-amber, #d97706); }
.kfs-vec-err { font-size: 11.5px; color: var(--accent-amber, #d97706); }
.kfs-progress { inline-size: 100%; block-size: 6px; accent-color: var(--accent-blue, #3b82f6); }
.kfs-ask, .kfs-notice { display: flex; align-items: flex-start; gap: 10px; margin: 0 22px 12px; padding: 12px 14px; border-radius: 12px; font-size: 13px; line-height: 1.6; }
.kfs-ask { background: rgba(59, 130, 246, .08); border: 1px solid rgba(59, 130, 246, .35); }
.kfs-ask > i { color: var(--accent-blue, #3b82f6); margin-top: 3px; }
.kfs-ask-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.kfs-ask-body ul { margin: 2px 0 0; padding-left: 18px; color: var(--text-secondary, var(--text-muted)); }
.kfs-ask-actions { display: flex; gap: 8px; align-self: center; flex-shrink: 0; }
.kfs-notice.success { background: rgba(16, 185, 129, .1); }
.kfs-notice.success > i { color: #10b981; margin-top: 3px; }
.kfs-notice.error { background: rgba(225, 29, 72, .08); }
.kfs-notice.error > i { color: #e11d48; margin-top: 3px; }
.kfs-notice.info, .kfs-notice.running { background: rgba(59, 130, 246, .08); }
.kfs-notice.info > i, .kfs-notice.running > i { color: var(--accent-blue, #3b82f6); margin-top: 3px; }
.kfs-notice span { color: var(--text-secondary, var(--text-muted)); }
.kfs-bar { display: block; height: 6px; margin-top: 6px; border-radius: 999px; background: rgba(148, 163, 184, .25); overflow: hidden; }
.kfs-bar span { display: block; height: 100%; border-radius: inherit; background: var(--accent-blue, #3b82f6); transition: width .4s; }
.kfs-link { border: none; background: none; padding: 0; color: var(--accent-blue, #3b82f6); cursor: pointer; font-size: 12px; align-self: center; }
.kfs-foot { display: flex; align-items: center; gap: 8px; padding: 12px 22px; border-top: 1px solid var(--border-color); }
.kfs-spacer { flex: 1; }
@media (max-width: 640px) {
  .kfs-modes, .kfs-grid { grid-template-columns: 1fr; }
  .kfs-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .kfs-stats div:nth-child(4) { border-left: none; }
  .kfs-stats div:nth-child(n + 4) { border-top: 1px solid var(--border-color); }
}
</style>
