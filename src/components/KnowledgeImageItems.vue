<template>
  <div
    class="kii"
    :class="{ dropping }"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent="onDragOver"
    @dragleave="onDragLeave"
    @drop.prevent="onDrop"
  >
    <div v-if="dropping" class="kii-drop" aria-hidden="true">
      <i class="fa-solid fa-cloud-arrow-up"></i>
      <span>{{ $t('m2773') }}</span>
    </div>
    <div class="kii-intro">
      <i class="fa-regular fa-image" aria-hidden="true"></i>
      <p>
        {{ $t('m2774') }}
      </p>
    </div>

    <div class="kii-toolbar">
      <span class="kii-summary">
        {{ $t('m0038') }} {{ summary.total || 0 }} {{ $t('m0934') }}
        <template v-if="summary.pending"> {{ $t('m2534') }} {{ summary.pending }}</template>
        <template v-if="summary.failed"> {{ $t('m2775') }} {{ summary.failed }}</template>
        <template v-if="summary.noResult"> {{ $t('m2776') }} {{ summary.noResult }}</template>
      </span>
      <div class="kii-tools">
        <input v-model.trim="keyword" type="search" :placeholder="$t('m2777')" :aria-label="$t('m2778')" @keyup.enter="reload">
        <select v-model="status" :aria-label="$t('m2406')" @change="reload">
          <option value="">{{ $t('m0223') }}</option>
          <option value="PENDING">{{ $t('m1745') }}</option>
          <option value="FAILED">{{ $t('m2603') }}</option>
          <option value="NO_RESULT">{{ $t('m2779') }}</option>
          <option value="DISABLED">{{ $t('m0185') }}</option>
        </select>
        <button type="button" class="btn-secondary" :disabled="loading" @click="load"><i class="fa-solid fa-rotate" aria-hidden="true"></i> {{ $t('m0006') }}</button>
        <button v-if="canManage" type="button" class="btn-primary" :disabled="uploading" @click="pickFiles">
          <i class="fa-solid fa-upload" aria-hidden="true"></i> {{ $t('m2780') }}
        </button>
        <input ref="fileInput" type="file" multiple hidden accept=".png,.jpg,.jpeg,.gif,.bmp,.webp,image/*" @change="onPicked">
      </div>
    </div>
    <p v-if="canManage && textImageMode && !staged.length" class="kii-hint">{{ $t('m2781') }}</p>

    <div v-if="canManage && items.length" class="kii-batch" :class="{ on: selected.size }">
      <label class="kii-check">
        <input type="checkbox" :checked="allOnPage" :indeterminate.prop="someOnPage" :aria-label="$t('m2423')" @change="toggleAll">
        <span>{{ selected.size ? $t('m2782', { p0: selected.size }) : $t('m2783') }}</span>
      </label>
      <template v-if="selected.size">
        <button type="button" class="btn-secondary" :disabled="busy" @click="batch({ enabled: true }, $t('m1827'))">{{ $t('m0187') }}</button>
        <button type="button" class="btn-secondary" :disabled="busy" @click="batch({ enabled: false }, $t('m0185'))">{{ $t('m1373') }}</button>
        <span class="kii-batch-cap">
          <select v-model="batchMode" :aria-label="$t('m2784')">
            <option value="REPLACE">{{ $t('m2785') }}</option>
            <option value="PREFIX">{{ $t('m2786') }}</option>
            <option value="APPEND">{{ $t('m2787') }}</option>
            <option value="CLEAR">{{ $t('m2788') }}</option>
          </select>
          <input v-if="batchMode !== 'CLEAR'" v-model="batchCaption" type="text" maxlength="500" :placeholder="$t('m2789')" :aria-label="$t('m2790')" @keyup.enter="applyCaption">
          <button type="button" class="btn-secondary" :disabled="busy || (batchMode !== 'CLEAR' && !batchCaption.trim())" @click="applyCaption">{{ $t('m2791') }}</button>
        </span>
        <button type="button" class="kii-link danger" :disabled="busy" @click="removeSelected">{{ $t('m0327') }}</button>
        <button type="button" class="kii-link" @click="selected = new Set()">{{ $t('m1786') }}</button>
      </template>
    </div>

    <p v-if="!textImageMode" class="kii-warn">
      {{ $t('m2792') }}
    </p>

    <section v-if="staged.length" class="kii-stage" :aria-label="$t('m2793')">
      <header>
        <strong>{{ $t('m2794') }} {{ staged.length }} {{ $t('m0934') }}</strong>
        <span class="kii-muted">{{ $t('m2795') }} {{ MAX_FILES }} {{ $t('m2796') }}</span>
      </header>
      <ul>
        <li v-for="(s, i) in staged" :key="s.key">
          <img :src="s.preview" :alt="s.file.name" width="72" height="54">
          <div class="kii-stage-body">
            <span class="kii-name">{{ s.file.name }}</span>
            <input v-model="s.caption" type="text" maxlength="500" :placeholder="$t('m2797')" :aria-label="$t('m2798', { p0: s.file.name })">
          </div>
          <button type="button" class="kii-link danger" @click="unstage(i)">{{ $t('m1485') }}</button>
        </li>
      </ul>
      <div class="kii-stage-actions">
        <button type="button" class="btn-secondary" :disabled="uploading" @click="clearStaged">{{ $t('m2799') }}</button>
        <button type="button" class="btn-primary" :disabled="uploading" @click="upload">
          <i :class="uploading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-cloud-arrow-up'" aria-hidden="true"></i>
          {{ uploading ? $t('m2800') : $t('m2801', { p0: staged.length }) }}
        </button>
      </div>
    </section>

    <section v-if="rejected.length" class="kii-warn" role="status">
      <strong>{{ $t('m2802') }} {{ rejected.length }} {{ $t('m2803') }}</strong>
      <ul>
        <li v-for="(r, i) in rejected" :key="i">{{ r.name }}：{{ r.reason }}</li>
      </ul>
    </section>

    <div v-if="loading && !items.length" class="kii-empty"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> {{ $t('m0597') }}</div>
    <div v-else-if="!items.length" class="kii-empty">
      <i class="fa-regular fa-images" aria-hidden="true"></i>
      <p>{{ summary.total ? $t('m0931') : $t('m2804') }}</p>
    </div>
    <ul v-else class="kii-grid">
      <li v-for="f in items" :key="f.id" class="kii-item" :class="{ picked: selected.has(f.id) }">
        <label v-if="canManage" class="kii-pick" :title="selected.has(f.id) ? $t('m1786') : $t('m2805')">
          <input type="checkbox" :checked="selected.has(f.id)" :aria-label="$t('m2806', { p0: f.caption || f.name })" @change="toggleOne(f.id)">
        </label>
        <button type="button" class="kii-card" :class="{ off: !f.enabled }" @click="openDetail(f)">
          <span class="kii-thumb">
            <img :src="f.thumbnailUrl" :alt="f.caption || f.name" :width="f.width || 320" :height="f.height || 240" loading="lazy" decoding="async">
          </span>
          <span class="kii-cap">{{ f.caption || f.name }}</span>
          <span class="kii-meta">
            <span class="kii-chip" :class="stateTone(f)">{{ stateLabel(f) }}</span>
          </span>
        </button>
      </li>
    </ul>

    <GatewayPagination
      v-if="total"
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :total-pages="totalPages"
      :size-options="[12, 24, 48]"
      :unit="$t('m0934')"
    />

    <dialog ref="dlg" class="kii-dialog" closedby="any" aria-labelledby="kii-title" @close="active = null">
      <template v-if="active">
        <header class="kii-dhead">
          <h1 id="kii-title">{{ active.name }}</h1>
          <form method="dialog" class="kii-dclose"><button type="submit" :aria-label="$t('m0381')"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></form>
        </header>
        <div class="kii-dbody">
          <figure class="kii-view">
            <img :src="active.url" :alt="active.caption || active.name" :width="active.width || 800" :height="active.height || 600">
            <figcaption class="kii-muted">{{ active.width }}×{{ active.height }} · {{ sizeText(active.sizeBytes) }}</figcaption>
          </figure>
          <div class="kii-info">
            <div class="kii-row">
              <span class="kii-chip" :class="stateTone(active)">{{ stateLabel(active) }}</span>
              <label v-if="canManage" class="kii-switch"><input type="checkbox" :checked="active.enabled" :disabled="busy" @change="toggle"> {{ $t('m0187') }}</label>
            </div>
            <p v-if="active.recognitionStatus === 'FAILED' && active.errorMessage" class="kii-warn">{{ active.errorMessage }}</p>
            <p v-if="active.enabled && !active.searchable && active.recognitionStatus !== 'PENDING'" class="kii-warn">
              {{ active.hasContent ? $t('m2807') : $t('m2808') }}
            </p>

            <label class="kii-field">
              <span>{{ $t('m2809') }}</span>
              <textarea v-model="captionDraft" rows="3" maxlength="500" :disabled="!canManage" :placeholder="$t('m2810')"></textarea>
            </label>
            <label class="kii-field">
              <span>
                {{ $t('m2811') }}
                <em v-if="active.descriptionEdited" class="kii-muted">{{ $t('m2812') }}</em>
              </span>
              <textarea v-model="descriptionDraft" rows="3" maxlength="2000" :disabled="!canManage" :placeholder="$t('m2813')"></textarea>
            </label>
            <div v-if="canManage" class="kii-row">
              <button type="button" class="btn-primary" :disabled="busy || !dirty" @click="save">{{ $t('m0382') }}</button>
              <button type="button" class="btn-secondary" :disabled="busy || active.recognitionStatus === 'PENDING'" @click="recognize">
                <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> {{ $t('m2565') }}
              </button>
              <button type="button" class="kii-link danger" :disabled="busy" @click="remove">{{ $t('m2814') }}</button>
            </div>
            <p v-if="notice" class="kii-notice" :class="notice.tone" role="status">{{ notice.text }}</p>

            <div v-if="active.recognizedText" class="kii-block">
              <div class="kii-block-title">{{ $t('m0921') }}<span class="kii-muted">{{ active.recognizer === 'OCR' ? 'OCR' : $t('m0943') }}</span></div>
              <pre class="kii-text">{{ active.recognizedText }}</pre>
            </div>
          </div>
        </div>
      </template>
    </dialog>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { confirmDialog } from '../composables/useConfirm'
import GatewayPagination from './gateway/GatewayPagination.vue'

const props = defineProps({
  kbId: { type: String, required: true },
  canManage: { type: Boolean, default: false },
  textImageMode: { type: Boolean, default: false }
})
const emit = defineEmits(['changed'])
const { showToast } = useToast()

const MAX_FILES = 20
const MAX_BYTES = 10 * 1024 * 1024

const items = ref([])
const summary = ref({})
const total = ref(0)
const loading = ref(false)
const busy = ref(false)
const uploading = ref(false)
const keyword = ref('')
const status = ref('')
const page = ref(1)
const pageSize = ref(24)
const staged = ref([])
const rejected = ref([])
const fileInput = ref(null)
const dlg = ref(null)
const active = ref(null)
const captionDraft = ref('')
const descriptionDraft = ref('')
const notice = ref(null)
let noticeTimer = null
let pollTimer = null
let stagedSeq = 0
// 批量操作：选中的图片 ID（只在当前页内，翻页、筛选时清空）
const selected = ref(new Set())
const batchMode = ref('REPLACE')
const batchCaption = ref('')
const allOnPage = computed(() => items.value.length > 0 && items.value.every(f => selected.value.has(f.id)))
const someOnPage = computed(() => selected.value.size > 0 && !allOnPage.value)
function toggleOne(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}
function toggleAll() {
  selected.value = allOnPage.value ? new Set() : new Set(items.value.map(f => f.id))
}
async function batch(body, okText) {
  const ids = [...selected.value]
  if (!ids.length) return
  busy.value = true
  try {
    const res = await http.post(`${base.value}/batch`, { ids, ...body })
    if (!res.success) {
      showToast(res.message || t('m2815'), 'error')
      return
    }
    showToast(t('m0901', { p0: okText, p1: res.data?.changed ?? ids.length }), 'success')
    emit('changed')
    await load()
  } finally {
    busy.value = false
  }
}
function applyCaption() {
  if (batchMode.value !== 'CLEAR' && !batchCaption.value.trim()) return
  batch({ caption: batchMode.value === 'CLEAR' ? '' : batchCaption.value.trim(), captionMode: batchMode.value }, t('m2816'))
    .then(() => { batchCaption.value = '' })
}
async function removeSelected() {
  const ids = [...selected.value]
  if (!ids.length) return
  if (!(await confirmDialog({ title: t('m2817', { p0: ids.length }), message: t('m2818'), confirmText: t('m0327'), tone: 'danger' }))) return
  busy.value = true
  try {
    const res = await http.post(`${base.value}/delete`, { ids })
    if (!res.success) {
      showToast(res.message || t('m0433'), 'error')
      return
    }
    showToast(t('m2819', { p0: res.data?.deleted ?? ids.length }), 'success')
    selected.value = new Set()
    emit('changed')
    await load()
  } finally {
    busy.value = false
  }
}
// 拖拽上传：拖进来时整块高亮，松开后和「上传图片」选的一样进待上传列表
const dropping = ref(false)
let dragDepth = 0
const hasFiles = e => Array.from(e.dataTransfer?.types || []).includes('Files')
function onDragEnter(e) {
  if (!props.canManage || !hasFiles(e)) return
  dragDepth++
  dropping.value = true
}
function onDragOver(e) {
  if (!props.canManage || !hasFiles(e)) return
  e.dataTransfer.dropEffect = props.textImageMode ? 'copy' : 'none'
}
function onDragLeave() {
  if (!dropping.value) return
  dragDepth = Math.max(0, dragDepth - 1)
  if (!dragDepth) dropping.value = false
}
function onDrop(e) {
  dragDepth = 0
  dropping.value = false
  if (!props.canManage || !hasFiles(e)) return
  if (!props.textImageMode) {
    showToast(t('m2820'), 'warning')
    return
  }
  addFiles(Array.from(e.dataTransfer.files || []).filter(f => /^image\//.test(f.type) || /\.(png|jpe?g|gif|bmp|webp)$/i.test(f.name)))
}

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/image-items`)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
// 索引没建好时内容没改也允许点「保存」重试
const dirty = computed(() => !!active.value
  && (captionDraft.value !== (active.value.caption || '') || descriptionDraft.value !== (active.value.description || '')
    || (active.value.hasContent && !active.value.searchable && active.value.enabled)))

watch(() => props.kbId, () => { page.value = 1; clearStaged(); load() }, { immediate: true })
watch(page, load)
// 改每页条数：回到第 1 页（已在第 1 页时直接重新加载）
watch(pageSize, () => { if (page.value !== 1) page.value = 1; else load() })
onBeforeUnmount(() => {
  clearTimeout(pollTimer)
  clearTimeout(noticeTimer)
  staged.value.forEach(s => URL.revokeObjectURL(s.preview))
})

function tell(tone, text) {
  clearTimeout(noticeTimer)
  notice.value = { tone, text }
  noticeTimer = setTimeout(() => { notice.value = null }, 4000)
}

function reload() {
  if (page.value !== 1) page.value = 1
  else load()
}

async function load() {
  clearTimeout(pollTimer)
  selected.value = new Set()
  if (!props.kbId) return
  loading.value = true
  try {
    const res = await http.get(base.value, { keyword: keyword.value, status: status.value, page: page.value, size: pageSize.value })
    if (!res.success) {
      showToast(res.message || t('m2597'), 'error')
      return
    }
    items.value = res.data?.items || []
    total.value = res.data?.total || 0
    summary.value = res.data?.summary || {}
    if (active.value) {
      const fresh = items.value.find(f => f.id === active.value.id)
      if (fresh) {
        const wasPending = active.value.recognitionStatus === 'PENDING'
        active.value = fresh
        if (wasPending && fresh.recognitionStatus !== 'PENDING') {
          captionDraft.value = fresh.caption || ''
          descriptionDraft.value = fresh.description || ''
          tell(fresh.recognitionStatus === 'FAILED' ? 'error' : 'success', fresh.recognitionStatus === 'FAILED' ? t('m2603') : t('m2598'))
        }
      }
    }
    // 还有在识别的图：过一会儿再刷新
    if (summary.value.pending) pollTimer = setTimeout(load, 5000)
  } finally {
    loading.value = false
  }
}

const STATE = { get NONE() { return t('m2608') }, get PENDING() { return t('m1745') }, get TEXT() { return t('m2821') }, get NO_TEXT() { return t('m2822') }, get FAILED() { return t('m2603') }, get SKIPPED() { return t('m2611') } }
function stateLabel(f) {
  if (!f.enabled) return t('m0185')
  if (!f.searchable && f.recognitionStatus !== 'PENDING') return f.hasContent ? t('m2823') : t('m2779')
  return STATE[f.recognitionStatus] || f.recognitionStatus
}
function stateTone(f) {
  if (!f.enabled) return 'muted'
  if (f.recognitionStatus === 'PENDING') return 'info'
  if (f.recognitionStatus === 'FAILED' || !f.searchable) return 'warn'
  return f.recognitionStatus === 'TEXT' || f.searchable ? 'ok' : 'muted'
}
function sizeText(b) {
  if (!b) return '-'
  return b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`
}

// ---------- 上传 ----------

function pickFiles() {
  if (!props.textImageMode) {
    showToast(t('m2820'), 'warning')
    return
  }
  fileInput.value?.click()
}

function onPicked(e) {
  const files = Array.from(e.target.files || [])
  e.target.value = ''
  addFiles(files)
}

function addFiles(files) {
  const problems = []
  for (const file of files) {
    if (staged.value.length >= MAX_FILES) {
      problems.push({ name: file.name, reason: t('m2824', { p0: MAX_FILES }) })
      continue
    }
    if (file.size > MAX_BYTES) {
      problems.push({ name: file.name, reason: t('m2825') })
      continue
    }
    staged.value.push({ key: ++stagedSeq, file, caption: '', preview: URL.createObjectURL(file) })
  }
  rejected.value = problems
}

function unstage(i) {
  URL.revokeObjectURL(staged.value[i].preview)
  staged.value.splice(i, 1)
}

function clearStaged() {
  staged.value.forEach(s => URL.revokeObjectURL(s.preview))
  staged.value = []
}

async function upload() {
  if (!staged.value.length || uploading.value) return
  uploading.value = true
  try {
    const form = new FormData()
    staged.value.forEach(s => {
      form.append('files', s.file)
      form.append('captions', s.caption || '')
    })
    const res = await http.upload(base.value, form)
    if (!res.success) {
      showToast(res.message || t('m2826'), 'error')
      return
    }
    const created = res.data?.created?.length || 0
    rejected.value = res.data?.rejected || []
    if (created) {
      const tail = res.data?.recognizing ? t('m2827', { p0: res.data.recognizing }) : (res.data?.recognizerAvailable ? '' : t('m2828'))
      showToast(t('m2829', { p0: created, p1: tail }), 'success')
      emit('changed')
    }
    clearStaged()
    reload()
  } finally {
    uploading.value = false
  }
}

// ---------- 详情 ----------

let lightDismissPatched = false
async function openDetail(f) {
  active.value = f
  captionDraft.value = f.caption || ''
  descriptionDraft.value = f.description || ''
  notice.value = null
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
  if (!active.value) return
  busy.value = true
  try {
    const res = await http.patch(`${base.value}/${encodeURIComponent(active.value.id)}`, body)
    if (!res.success) {
      tell('error', res.message || t('m0181'))
      return false
    }
    active.value = res.data
    captionDraft.value = res.data.caption || ''
    descriptionDraft.value = res.data.description || ''
    tell('success', okText)
    await load()
    emit('changed')
    return true
  } finally {
    busy.value = false
  }
}

function save() {
  const body = {}
  if (captionDraft.value !== (active.value.caption || '')) body.caption = captionDraft.value
  if (descriptionDraft.value !== (active.value.description || '')) body.description = descriptionDraft.value
  return patch(body, t('m1528'))
}

function toggle(e) {
  return patch({ enabled: e.target.checked }, e.target.checked ? t('m1827') : t('m0185'))
}

async function recognize() {
  const id = active.value?.id
  if (!id) return
  busy.value = true
  try {
    const res = await http.post(`/api/knowledge-bases/${encodeURIComponent(props.kbId)}/figures/recognize`,
      { scope: 'FIGURE', figureId: id, confirm: true })
    if (!res.success) {
      tell('error', res.message || t('m2830'))
      return
    }
    if (!res.data?.queued) {
      tell('error', res.data?.recognizerReason || t('m2831'))
      return
    }
    tell('success', t('m2832'))
    await load()
  } finally {
    busy.value = false
  }
}

async function remove() {
  const f = active.value
  if (!f) return
  if (!(await confirmDialog({ title: t('m2833'), message: t('m2834', { p0: f.name }), confirmText: t('m0327'), tone: 'danger' }))) return
  busy.value = true
  try {
    const res = await http.delete(`${base.value}/${encodeURIComponent(f.id)}`)
    if (!res.success) {
      tell('error', res.message || t('m0433'))
      return
    }
    dlg.value?.close()
    showToast(t('m2200'), 'success')
    emit('changed')
    await load()
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.kii { position: relative; }
.kii-drop { position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border: 2px dashed var(--accent-blue, #3b82f6); border-radius: 14px; background: color-mix(in srgb, var(--bg-card, #fff) 88%, transparent); color: var(--accent-blue, #3b82f6); font-size: 14px; pointer-events: none; }
.kii-drop i { font-size: 30px; }
.kii-hint { margin: -4px 0 10px; font-size: 12px; color: var(--text-muted); }
.kii-batch { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; padding: 6px 10px; border-radius: 10px; font-size: 13px; }
.kii-batch.on { background: var(--bg-input, rgba(148, 163, 184, .1)); }
.kii-check { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; color: var(--text-muted); }
.kii-check input, .kii-pick input { accent-color: var(--accent-blue, #3b82f6); inline-size: 1.1em; aspect-ratio: 1; margin: 0; cursor: pointer; }
.kii-batch-cap { display: inline-flex; align-items: center; gap: 6px; }
.kii-batch-cap select, .kii-batch-cap input { padding: 5px 8px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); }
.kii-batch-cap input { width: 200px; }
.kii-item { position: relative; }
.kii-pick { position: absolute; top: 14px; left: 14px; z-index: 1; display: grid; place-items: center; padding: 4px; border-radius: 6px; background: color-mix(in srgb, var(--bg-card, #fff) 85%, transparent); box-shadow: 0 1px 3px rgba(15, 23, 42, .15); cursor: pointer; }
.kii-item.picked .kii-card { border-color: var(--accent-blue, #3b82f6); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-blue, #3b82f6) 30%, transparent); }
.kii-intro { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; margin-bottom: 12px; border-radius: 10px; background: var(--bg-input, rgba(148, 163, 184, .1)); font-size: 12.5px; line-height: 1.7; color: var(--text-muted); }
.kii-intro > i { margin-top: 3px; font-size: 16px; }
.kii-intro p { margin: 0; }
.kii-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.kii-summary { font-size: 13px; color: var(--text-muted); }
.kii-tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.kii-tools input[type='search'], .kii-tools select { padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); }
.kii-tools input[type='search'] { width: 220px; }
.kii-warn { margin: 0 0 10px; padding: 8px 10px; border-radius: 8px; font-size: 12.5px; line-height: 1.6; background: rgba(245, 158, 11, .12); color: #b45309; }
.kii-warn ul { margin: 4px 0 0; padding-left: 18px; }
.kii-stage { margin-bottom: 12px; padding: 12px; border: 1px dashed var(--border-color); border-radius: 12px; background: var(--bg-card, #fff); }
.kii-stage header { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.kii-stage ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; max-height: 340px; overflow: auto; }
.kii-stage li { display: flex; align-items: center; gap: 10px; }
.kii-stage img { object-fit: cover; border-radius: 6px; flex-shrink: 0; background: var(--bg-input, rgba(148, 163, 184, .12)); }
.kii-stage-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.kii-name { font-size: 12px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kii-stage-body input { padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.kii-stage-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }
.kii-empty { padding: 36px 20px; text-align: center; color: var(--text-muted); font-size: 13px; }
.kii-empty > i { font-size: 28px; opacity: .5; }
.kii-empty p { margin: 8px 0 0; }
.kii-muted { color: var(--text-muted); font-size: 12px; font-style: normal; }
.kii-grid { list-style: none; margin: 0 0 12px; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr)); gap: 10px; }
.kii-card { display: flex; flex-direction: column; gap: 6px; width: 100%; padding: 8px; text-align: start; cursor: pointer; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); transition: border-color .15s, box-shadow .15s; }
.kii-card:hover { border-color: var(--accent-blue, #3b82f6); box-shadow: 0 4px 14px rgba(59, 130, 246, .12); }
.kii-card:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kii-card.off { opacity: .55; }
.kii-thumb { display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 8px; background: var(--bg-input, rgba(148, 163, 184, .12)); }
.kii-thumb img { width: 100%; height: 100%; object-fit: contain; }
.kii-cap { font-size: 12.5px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.8em; word-break: break-all; }
.kii-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.kii-chip { display: inline-block; padding: 0 7px; border-radius: 999px; font-size: 11px; line-height: 19px; background: rgba(148, 163, 184, .18); color: var(--text-muted); white-space: nowrap; }
.kii-chip.ok { background: rgba(16, 185, 129, .13); color: #059669; }
.kii-chip.info { background: rgba(59, 130, 246, .12); color: var(--accent-blue, #3b82f6); }
.kii-chip.warn { background: rgba(245, 158, 11, .14); color: #b45309; }

.kii-dialog { position: fixed; inset: 0; margin: auto; height: fit-content; width: min(1040px, 95vw); max-height: 92vh; padding: 0; border: none; border-radius: 16px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .32); }
.kii-dialog:modal { overscroll-behavior: contain; }
.kii-dialog::backdrop { background: rgba(15, 23, 42, .5); overflow: hidden; overscroll-behavior: contain; }
.kii-dialog[open] { display: flex; flex-direction: column; }
.kii-dhead { display: flex; align-items: center; gap: 12px; padding: 14px 16px 12px 22px; border-bottom: 1px solid var(--border-color); min-width: 0; }
.kii-dhead h1 { margin: 0; font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.kii-dclose { margin: 0 0 0 auto; }
.kii-dclose button { width: 32px; height: 32px; border: none; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.kii-dclose button:hover { background: var(--bg-input, rgba(148, 163, 184, .15)); color: var(--text-primary, inherit); }
.kii-dbody { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); min-height: 0; overflow: auto; }
.kii-view { margin: 0; padding: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: var(--bg-input, rgba(148, 163, 184, .08)); border-right: 1px solid var(--border-color); }
.kii-view img { max-width: 100%; max-height: 66vh; width: auto; height: auto; object-fit: contain; border-radius: 6px; background: #fff; }
.kii-info { padding: 16px 22px 20px; display: flex; flex-direction: column; gap: 14px; min-width: 0; overflow: auto; max-height: 76vh; }
.kii-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kii-switch { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); cursor: pointer; }
.kii-field { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--text-muted); }
.kii-field textarea { padding: 8px 10px; border: 1px solid var(--border-color); border-radius: 8px; font: inherit; font-size: 13px; line-height: 1.6; resize: vertical; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.kii-notice { margin: 0; padding: 8px 10px; border-radius: 8px; font-size: 12.5px; background: rgba(16, 185, 129, .1); color: #059669; }
.kii-notice.error { background: rgba(225, 29, 72, .08); color: #e11d48; }
.kii-block { display: flex; flex-direction: column; gap: 6px; }
.kii-block-title { display: flex; align-items: baseline; gap: 8px; font-size: 12px; font-weight: 600; color: var(--text-muted); }
.kii-text { margin: 0; padding: 8px 10px; max-height: 160px; overflow: auto; white-space: pre-wrap; word-break: break-word; font: inherit; font-size: 12.5px; line-height: 1.6; border-radius: 8px; background: var(--bg-input, rgba(148, 163, 184, .1)); }
.kii-link { border: none; background: none; padding: 0; color: var(--accent-blue, #3b82f6); cursor: pointer; font-size: 12px; flex-shrink: 0; }
.kii-link:disabled { color: var(--text-muted); cursor: default; }
.kii-link.danger { color: var(--accent-rose, #e11d48); }
@media (max-width: 860px) {
  .kii-dbody { grid-template-columns: 1fr; }
  .kii-view { border-right: none; border-bottom: 1px solid var(--border-color); }
}
</style>
