<template>
  <dialog ref="dlg" class="kfs" aria-labelledby="kfs-title" @close="$emit('close')" @cancel="onCancel">
    <form class="kfs-shell" @submit.prevent="save">
      <header class="kfs-head">
        <div>
          <h1 id="kfs-title">图文设置</h1>
          <p>文档里的图片按图注或识别出的文字关联到原文，回答时附上相关原图。</p>
        </div>
        <button type="button" class="kfs-x" aria-label="关闭" @click="close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </header>

      <div v-if="!view" class="kfs-loading"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> 加载中…</div>
      <div v-else class="kfs-body">
        <!-- 模式：最常改的一项放最上面 -->
        <div class="kfs-modes" role="radiogroup" aria-label="知识库模式">
          <label class="kfs-mode" :class="{ on: form.contentMode === 'TEXT' }">
            <input v-model="form.contentMode" type="radio" value="TEXT" :disabled="!canManage">
            <span class="kfs-mode-icon"><i class="fa-solid fa-align-left" aria-hidden="true"></i></span>
            <span><b>纯文字</b><small>和以前一样，只取文字</small></span>
          </label>
          <label class="kfs-mode" :class="{ on: form.contentMode === 'TEXT_IMAGE' }">
            <input v-model="form.contentMode" type="radio" value="TEXT_IMAGE" :disabled="!canManage">
            <span class="kfs-mode-icon"><i class="fa-regular fa-images" aria-hidden="true"></i></span>
            <span><b>图文关联</b><small>Word、PDF 里的图片随回答返回</small></span>
          </label>
        </div>

        <div v-if="form.contentMode !== 'TEXT_IMAGE'" class="kfs-empty">
          <i class="fa-regular fa-image" aria-hidden="true"></i>
          <p>纯文字模式不处理图片。切到「图文关联」后，可以设置图片识别、检索和授权。</p>
        </div>

        <template v-else>
          <!-- 状态：一行数字 -->
          <dl class="kfs-stats">
            <div><dt>图片</dt><dd>{{ view.figureCount }}</dd></div>
            <div><dt>已关联</dt><dd>{{ view.linkedCount }}</dd></div>
            <div><dt>排队识别</dt><dd>{{ view.pendingCount }}</dd></div>
            <div><dt>图片切片</dt><dd>{{ view.derivedChunks }}</dd></div>
            <div><dt>识别调用</dt><dd>{{ view.recognitionCalls }}</dd></div>
            <div><dt>识别 tokens</dt><dd>{{ Number(view.recognitionTokens || 0).toLocaleString() }}</dd></div>
          </dl>
          <p v-if="view.documentsToExtract" class="kfs-hint"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> 还有 {{ view.documentsToExtract }} 个文档没有提取图片，点下方「补处理图片」。</p>

          <div class="kfs-tabs" role="tablist" aria-label="图文设置分类" @keydown="onTabKey">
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
                    <span>识别方式</span>
                    <select v-model="form.imageRecognition">
                      <option value="AUTO">自动（有图片识别模型用模型，否则用 OCR）</option>
                      <option value="VLM">多模态模型</option>
                      <option value="OCR">OCR</option>
                      <option value="OCR_THEN_VLM">先 OCR，没把握再用模型</option>
                    </select>
                  </label>
                  <label class="kfs-field">
                    <span>每个文档最多处理图片</span>
                    <input v-model.number="form.imageLimit" type="number" min="1" max="1000" placeholder="200" inputmode="numeric">
                  </label>
                </div>
                <label class="kfs-field">
                  <span>识别模型</span>
                  <select v-model="modelKey" :disabled="form.imageRecognition === 'OCR'">
                    <option value="">{{ defaultLabel }}</option>
                    <option v-for="m in view.visionModels" :key="m.providerId + '|' + m.model" :value="m.providerId + '|' + m.model" :disabled="!m.ready">
                      {{ m.providerName }} / {{ m.model }}{{ m.local ? '（本地）' : '（云端）' }}{{ m.ready ? '' : '（不可用）' }}
                    </option>
                  </select>
                </label>
              </fieldset>
              <div class="kfs-status" :class="view.recognizerAvailable ? 'ok' : 'warn'">
                <i :class="view.recognizerAvailable ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'" aria-hidden="true"></i>
                <div>
                  <template v-if="view.recognizerAvailable">
                    当前识别：<b v-for="(r, i) in view.recognizers" :key="i">{{ i ? ' → ' : '' }}{{ r.kind === 'VLM' ? '模型' : 'OCR' }} {{ r.model }}{{ r.cloud ? '（云端）' : '' }}</b>
                  </template>
                  <template v-else>
                    没有可用的识别方式：{{ view.recognizerReason || '请先在模型网关配置图片识别模型或 OCR' }}。只有带图注的图片会配图。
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
                  <span><b>图中文字参与检索</b><small>文档里的图：图里才有的型号、错误码也能搜到。开启后召回可能变化</small></span>
                </label>
                <label class="kfs-switch">
                  <input v-model="form.descriptionRetrieval" type="checkbox" role="switch">
                  <span>
                    <b>图片描述参与召回</b>
                    <small>没有文字的照片、示意图也能按描述找到；描述只用于召回，不交给问答模型</small>
                    <small class="kfs-note" :class="{ warn: form.descriptionRetrieval && !form.textRetrieval }">
                      <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
                      图片库的图只看这一项；文档里的图还要开启上面的「图中文字参与检索」{{ form.descriptionRetrieval && !form.textRetrieval ? '，现在文档里的图不会按描述召回' : '' }}
                    </small>
                  </span>
                </label>
                </div>
                <div class="kfs-card">
                <label class="kfs-switch">
                  <input v-model="form.vectorSearch" type="checkbox" role="switch">
                  <span>
                    <b>以图检索：按画面内容找图</b>
                    <small v-if="view.vectorModel">回答配图没满时，补上画面最像的图（最多 2 张）。每张图先算一次图片向量{{ view.vectorModel.cloud ? '，按量计费' : '' }}，文字索引不受影响</small>
                    <small v-else>{{ view.vectorReason || '需要先在模型网关设置图片向量模型' }}</small>
                  </span>
                </label>
              <div v-if="form.vectorSearch" class="kfs-vec" :class="{ warn: view.vectorSearch && view.vectorReason }">
                <div class="kfs-vec-row">
                  <label class="kfs-inline" for="kfs-threshold">相似度门槛</label>
                  <input id="kfs-threshold" v-model.number="form.vectorThreshold" class="kfs-num" type="number" min="0.05" max="0.95" step="0.01" inputmode="decimal">
                  <small>越高越准，找到的越少</small>
                  <span class="kfs-spacer"></span>
                  <button v-if="view.vectorSearch && !view.vectorReason" type="button" class="kfs-link" @click="searchOpen = true">
                    <i class="fa-solid fa-flask" aria-hidden="true"></i> 试一试
                  </button>
                </div>
                <template v-if="view.vectorSearch">
                  <p v-if="view.vectorReason" class="kfs-vec-msg"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> {{ view.vectorReason }}</p>
                  <template v-else>
                    <div class="kfs-vec-row">
                      <span>已算向量 <b>{{ view.vectorizedCount }}</b> 张<template v-if="view.vectorPending"> · 待算 <b>{{ view.vectorPending }}</b> 张</template></span>
                      <span class="kfs-spacer"></span>
                      <button v-if="canManage && view.vectorPending && !vectorRunning" type="button" class="kfs-link" :disabled="busy" @click="buildVectors">补算图片向量</button>
                    </div>
                    <template v-if="vectorRunning">
                      <label class="kfs-vec-label" for="kfs-vec-progress">正在后台计算 {{ view.vectorProgress.done }} / {{ view.vectorProgress.total }}</label>
                      <progress id="kfs-vec-progress" class="kfs-progress" :max="view.vectorProgress.total || 1" :value="view.vectorProgress.done"></progress>
                    </template>
                    <small v-else-if="view.vectorProgress?.lastError" class="kfs-vec-err">上次计算有失败：{{ view.vectorProgress.lastError }}</small>
                  </template>
                </template>
                <small v-else class="kfs-vec-label">保存后开始在后台计算图片向量。</small>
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
                    <b>视觉模型复核：让模型确认图片属于哪一段</b>
                    <small v-if="view.reviewer">图片位置拿不准（待确认）时，把图片和几段候选文字交给图片识别模型选出最合适的一段。每张只调用一次{{ view.reviewer.cloud ? '，按量计费' : '' }}；选不出来的仍留给人确认</small>
                    <small v-else>需要能看图的识别模型，请先在「图片识别」里设置</small>
                  </span>
                </label>
              </fieldset>
              <label class="kfs-switch" :class="{ locked: !isSuperAdmin }">
                <input v-model="form.cloudAllowed" type="checkbox" role="switch" :disabled="!isSuperAdmin">
                <span>
                  <b>允许云端识图</b>
                  <small v-if="isSuperAdmin">图片识别、复核和以图检索可以把图片发给云端服务，按量计费。关闭时只用本地服务</small>
                  <small v-else>只有超级管理员能修改</small>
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
          <button type="button" class="btn-secondary" @click="ask = null">取消</button>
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
        <button v-if="!notice.sticky" type="button" class="kfs-link" @click="notice = null">知道了</button>
      </div>

      <footer class="kfs-foot">
        <button v-if="canManage && view?.contentMode === 'TEXT_IMAGE'" type="button" class="btn-secondary" :disabled="busy || !!ask" @click="backfill">
          <i class="fa-solid fa-images" aria-hidden="true"></i> 补处理图片
        </button>
        <span class="kfs-spacer"></span>
        <button type="button" class="btn-secondary" @click="close">取消</button>
        <button v-if="canManage" type="submit" class="btn-create-agent" :disabled="busy || !view">
          <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'" aria-hidden="true"></i> 保存
        </button>
      </footer>
    </form>
    <FigureVectorSearch :open="searchOpen" :kb-id="kbId" :threshold="Number(view?.vectorThreshold) || 0.4" @close="searchOpen = false" />
  </dialog>
</template>

<script setup>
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
  { key: 'recognize', label: '图片识别', icon: 'fa-solid fa-wand-magic-sparkles' },
  { key: 'search', label: '检索', icon: 'fa-solid fa-magnifying-glass' },
  { key: 'review', label: '复核与授权', icon: 'fa-solid fa-shield-halved' }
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
  return d ? `跟随平台默认：${d.providerName} / ${d.model}${d.local ? '（本地）' : '（云端）'}` : '跟随平台默认（未设置，只用 OCR）'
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
    say('error', '加载图文设置失败', res.message || '服务出错，请稍后再试或查看后端日志')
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
      title: '切回纯文字？',
      lines: ['回答立即不再带文档配图，图片识别切片停止召回。', '图片和识别结果会保留，切回图文时可以复用。'],
      confirmText: '切回纯文字',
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
      say('error', '保存失败', res.message || '服务出错，请稍后再试或查看后端日志')
      return
    }
    apply(res.data)
    say(res.data?.hint ? 'info' : 'success', '图文设置已保存', res.data?.hint || '')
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
    say('error', '无法补算图片向量', est.message || '服务出错，请稍后再试或查看后端日志')
    return
  }
  const d = est.data
  if (!d.pending) {
    say('info', '没有要补算的图片', '所有图片都已算过向量')
    return
  }
  ask.value = {
    title: '补算图片向量',
    lines: [`给 ${d.pending} 张图片算向量，用 ${d.model}${d.cloud ? '（云端，按量计费）' : '（本地）'}`, '在后台进行，关掉弹窗也会继续；新加的图以后会自动补算。'],
    confirmText: '开始补算',
    run: startVectors
  }
}

async function startVectors() {
  busy.value = true
  try {
    const res = await http.post(`${base.value}/figures/vectors/build`, { confirm: true })
    ask.value = null
    if (!res.success) {
      say('error', '补算没有开始', res.message || '服务出错，请稍后再试或查看后端日志')
      return
    }
    say('running', '已开始补算图片向量', '进度显示在「以图检索」下面', { sticky: false })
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
    } else if (notice.value?.tone === 'running' && notice.value?.title.includes('图片向量')) {
      const p = res.data.vectorProgress || {}
      say(p.failed ? 'info' : 'success', '图片向量算好了', `成功 ${p.done || 0} 张${p.failed ? `，失败 ${p.failed} 张` : ''}`)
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
    say('error', '无法补处理', est.message || '服务出错，请稍后再试或查看后端日志')
    return
  }
  const d = est.data
  const r = d.recognizer
  const lines = [
    d.documentsToExtract ? `提取 ${d.documentsToExtract} 个文档里的图片（不重建文字）` : '',
    d.calls ? `识别 ${d.calls} 张图片，用 ${r ? (r.kind === 'VLM' ? '模型 ' : 'OCR ') + r.model : '—'}${r?.cloud ? '（云端，按量计费）' : '（本地）'}` : '',
    d.cached ? `${d.cached} 张以前识别过，直接用缓存，不再调用` : '',
    d.reuse ? `${d.reuse} 张已有识别结果，只补关联和图片切片` : ''
  ].filter(Boolean)
  if (!lines.length) {
    say('info', '没有需要补处理的图片', d.recognizerReason ? `没有可用的识别方式：${d.recognizerReason}` : '所有图片都已处理过')
    return
  }
  lines.push('在后台进行，关掉弹窗或离开页面也会继续。')
  ask.value = { title: '补处理图片', lines, confirmText: '开始补处理', run: startBackfill }
}

async function startBackfill() {
  busy.value = true
  try {
    const res = await http.post(`${base.value}/figures/recognize`, { scope: 'PENDING', confirm: true })
    ask.value = null
    if (!res.success) {
      say('error', '补处理没有开始', res.message || '服务出错，请稍后再试或查看后端日志')
      return
    }
    say('running', '已开始补处理', `排队识别 ${res.data?.queued ?? 0} 张${res.data?.documentsToExtract ? `，提取 ${res.data.documentsToExtract} 个文档` : ''}。可以关掉弹窗，进度会显示在文档列表上`, { sticky: true })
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
      say('running', '补处理进行中', `${extracting ? `还有 ${extracting} 个文档在提取图片；` : ''}识别还剩 ${left} 张`, {
        sticky: true, progress: Math.round((done / Math.max(total, left)) * 100)
      })
      pollProgress(Math.max(total, left))
    } else {
      say('success', '补处理完成', `共 ${res.data.figureCount} 张图片，已关联 ${res.data.linkedCount} 张`)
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
