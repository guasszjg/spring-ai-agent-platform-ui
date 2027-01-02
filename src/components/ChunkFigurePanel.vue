<template>
  <aside class="cfp" :aria-label="$t('m0905')">
    <header class="cfp-head">
      <span><i class="fa-regular fa-images" aria-hidden="true"></i> {{ $t('m0906') }} <b>{{ figures.length }}</b></span>
      <button v-if="canManage" type="button" class="cfp-add" :disabled="busy" @click="openPicker">
        <i class="fa-solid fa-plus" aria-hidden="true"></i> {{ $t('m0635') }}
      </button>
    </header>

    <p v-if="!figures.length" class="cfp-empty">{{ $t('m0907') }}</p>
    <ul v-else class="cfp-list">
      <li v-for="f in figures" :key="f.figureId" class="cfp-item">
        <button type="button" class="cfp-thumb" :title="label(f)" @click="zoom(f)">
          <img :src="f.thumbnailUrl || f.url" :alt="label(f)" :width="f.width || 160" :height="f.height || 120" loading="lazy" decoding="async">
        </button>
        <div class="cfp-meta">
          <span class="cfp-cap">{{ label(f) }}</span>
          <span class="cfp-rel">{{ relation(f.relationType) }}</span>
        </div>
        <button v-if="canManage" type="button" class="cfp-del" :disabled="busy" :aria-label="$t('m0908') + label(f)" :title="$t('m0909')"
                @click="unlink(f)">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </li>
    </ul>
    <p v-if="msg" class="cfp-msg" :class="msg.tone" role="status" aria-live="polite">{{ msg.text }}</p>

    <!-- 大图 -->
    <dialog ref="zoomDlg" class="cfp-zoom" closedby="any" :aria-label="$t('m0910')">
      <form method="dialog" class="cfp-zoom-close"><button type="submit" :aria-label="$t('m0381')"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></form>
      <img v-if="zoomed" :src="zoomed.url" :alt="label(zoomed)">
      <p v-if="zoomed">{{ label(zoomed) }} · {{ relation(zoomed.relationType) }}</p>
    </dialog>

    <!-- 从本文档的图片里选：顶部按状态筛选（兼图例），中间网格，底部分页 -->
    <dialog ref="pickDlg" class="cfp-picker" closedby="any" aria-labelledby="cfp-pick-title">
      <header class="cfp-picker-head">
        <div class="cfp-picker-title">
          <h1 id="cfp-pick-title">{{ preview ? $t('m0911', { p0: preview.figureNo }) : $t('m0906') }}</h1>
          <span>{{ $t('m0912') }}{{ chunkNo }} {{ $t('m0913') }}</span>
        </div>
        <label class="cfp-search">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <input v-model="keyword" type="search" :placeholder="$t('m0914')" :aria-label="$t('m0915')" @input="page = 1">
        </label>
        <form method="dialog"><button type="submit" class="cfp-x" :aria-label="$t('m0381')"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></form>
      </header>

      <!-- 预览：左边大图，右边识别文字、描述、已关联的分块，看清楚了再确认 -->
      <template v-if="preview">
        <div class="cfp-pv">
          <figure class="cfp-pv-stage">
            <img :src="preview.url" :alt="pickLabel(preview)" :width="preview.width || undefined" :height="preview.height || undefined">
            <figcaption>#{{ preview.figureNo }} · {{ preview.pageNumber ? $t('m0916', { p0: preview.pageNumber }) : (preview.sectionTitle || $t('m0917')) }}
              · {{ preview.width }} × {{ preview.height }}</figcaption>
          </figure>
          <div class="cfp-pv-info">
            <span class="cfp-pv-state" :class="pickState(preview)">
              <i :class="{ on: 'fa-solid fa-circle-check', other: 'fa-solid fa-link', none: 'fa-regular fa-circle' }[pickState(preview)]" aria-hidden="true"></i>
              {{ { on: $t('m0918'), other: $t('m0919', { p0: preview.links.length }), none: $t('m0920') }[pickState(preview)] }}
            </span>
            <div v-if="preview.caption" class="cfp-pv-block">
              <h2>{{ $t('m0833') }}</h2>
              <p>{{ preview.caption }}</p>
            </div>
            <div class="cfp-pv-block">
              <h2>{{ $t('m0921') }}</h2>
              <pre v-if="preview.recognizedText" class="cfp-pv-text">{{ preview.recognizedText }}</pre>
              <p v-else class="cfp-empty">{{ preview.recognitionStatus === 'PENDING' ? $t('m0922') : $t('m0923') }}</p>
            </div>
            <div v-if="preview.description" class="cfp-pv-block">
              <h2>{{ $t('m0924') }}</h2>
              <p class="cfp-pv-desc">{{ preview.description }}</p>
            </div>
            <div class="cfp-pv-block">
              <h2>{{ $t('m0925') }}</h2>
              <ul v-if="preview.links.length" class="cfp-pv-links">
                <li v-for="l in preview.links" :key="l.chunkId" :class="{ me: l.chunkId === chunkId }">
                  <b>#{{ l.chunkNo || '?' }}</b>
                  <span>{{ l.chunkId === chunkId ? $t('m0926') : (l.contextTitle || l.snippet || '') }}</span>
                </li>
              </ul>
              <p v-else class="cfp-empty">{{ $t('m0927') }}</p>
            </div>
          </div>
        </div>
        <footer class="cfp-picker-foot">
          <button type="button" class="btn-secondary" @click="preview = null">
            <i class="fa-solid fa-arrow-left" aria-hidden="true"></i> {{ $t('m0928') }}
          </button>
          <p v-if="msg" class="cfp-msg" :class="msg.tone" role="status" aria-live="polite">{{ msg.text }}</p>
          <span class="cfp-spacer"></span>
          <button v-if="pickState(preview) === 'on'" type="button" class="btn-secondary cfp-danger" :disabled="busy" @click="toggle(preview)">
            <i class="fa-solid fa-link-slash" aria-hidden="true"></i> {{ $t('m0909') }}
          </button>
          <button v-else type="button" class="btn-create-agent" :disabled="busy" autofocus @click="toggle(preview)">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-link'" aria-hidden="true"></i> {{ $t('m0929') }}{{ chunkNo }}
          </button>
        </footer>
      </template>

      <template v-else>
      <div class="cfp-tabs" role="tablist" :aria-label="$t('m0930')">
        <button v-for="s in STATES" :key="s.key" type="button" role="tab" class="cfp-tab" :class="[s.key, { active: stateFilter === s.key }]"
                :aria-selected="stateFilter === s.key" @click="stateFilter = s.key; page = 1">
          <i aria-hidden="true"></i>{{ s.label }}<b>{{ s.key === 'all' ? all.length : countBy[s.key] }}</b>
        </button>
      </div>

      <div class="cfp-picker-body">
        <p v-if="loadingAll" class="cfp-empty cfp-center"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> {{ $t('m0597') }}</p>
        <p v-else-if="!filtered.length" class="cfp-empty cfp-center">{{ $t('m0931') }}</p>
        <ul v-else class="cfp-grid">
          <li v-for="f in pageItems" :key="f.id">
            <button type="button" class="cfp-pick" :class="pickState(f)" :aria-pressed="pickState(f) === 'on'"
                    :title="stateText(f) + $t('m0932')" :disabled="busy" @click="preview = f">
              <span class="cfp-pick-img">
                <img :src="f.thumbnailUrl" :alt="pickLabel(f)" loading="lazy" decoding="async">
                <span v-if="pickState(f) !== 'none'" class="cfp-badge" :class="pickState(f)">
                  <i :class="pickState(f) === 'on' ? 'fa-solid fa-check' : 'fa-solid fa-link'" aria-hidden="true"></i>
                  {{ pickState(f) === 'on' ? $t('m0926') : $t('m0933', { p0: f.links.length }) }}
                </span>
              </span>
              <span class="cfp-pick-cap"><b>#{{ f.figureNo }}</b> {{ pickLabel(f) }}</span>
            </button>
          </li>
        </ul>
      </div>

      <footer class="cfp-picker-foot">
        <p v-if="msg" class="cfp-msg" :class="msg.tone" role="status" aria-live="polite">{{ msg.text }}</p>
        <GatewayPagination
          v-if="filtered.length"
          v-model:page="page"
          v-model:page-size="pageSize"
          :total="filtered.length"
          :total-pages="totalPages"
          :size-options="[10, 20, 50]"
          :unit="$t('m0934')"
        />
      </footer>
      </template>
    </dialog>  </aside>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, ref } from 'vue'
import { http } from '../api/http'
import GatewayPagination from './gateway/GatewayPagination.vue'

const props = defineProps({
  kbId: { type: String, required: true },
  docId: { type: String, required: true },
  chunkId: { type: String, required: true },
  chunkNo: { type: [Number, String], default: '' },
  figures: { type: Array, default: () => [] },
  canManage: { type: Boolean, default: false }
})
const emit = defineEmits(['changed'])

const busy = ref(false)
const msg = ref(null)
const zoomDlg = ref(null)
const pickDlg = ref(null)
const zoomed = ref(null)
const all = ref([])
const loadingAll = ref(false)
const keyword = ref('')
const stateFilter = ref('all')
// 选图时先预览：看清图中文字和已关联的分块，再确认关联
const preview = ref(null)
const page = ref(1)
const pageSize = ref(20)
const STATES = [
  { key: 'all', get label() { return t('m0223') } },
  { key: 'on', get label() { return t('m0918') } },
  { key: 'other', get label() { return t('m0935') } },
  { key: 'none', get label() { return t('m0920') } }
]
let msgTimer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}`)
const linkedIds = computed(() => new Set(all.value.filter(f => f.links.some(l => l.chunkId === props.chunkId)).map(f => f.id)))
const pickList = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return all.value
  return all.value.filter(f => [f.caption, f.sectionTitle, f.recognizedText, f.pageNumber ? t('m0936', { p0: f.pageNumber, p1: f.pageNumber }) : '']
    .some(v => v && String(v).toLowerCase().includes(kw)))
})

/** on：已关联本分块；other：只关联了其他分块；none：没有任何关联 */
const pickState = f => (linkedIds.value.has(f.id) ? 'on' : (f.links.length ? 'other' : 'none'))
const countBy = computed(() => {
  const c = { on: 0, other: 0, none: 0 }
  all.value.forEach(f => { c[pickState(f)]++ })
  return c
})

const filtered = computed(() => (stateFilter.value === 'all' ? pickList.value : pickList.value.filter(f => pickState(f) === stateFilter.value)))
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const pageItems = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const stateText = f => ({ on: t('m0937'), other: t('m0938', { p0: f.links.length }), none: t('m0939') }[pickState(f)])

const RELATION = { get CAPTION() { return t('m0940') }, get MANUAL() { return t('m0409') }, get POSITION() { return t('m0941') }, get OCR() { return t('m0942') }, get VLM() { return t('m0943') } }
const relation = t => RELATION[t] || t('m0635')
const label = f => f.caption || [f.sectionTitle, f.pageNumber ? t('m0916', { p0: f.pageNumber }) : ''].filter(Boolean).join(' · ') || t('m0917')
const pickLabel = f => f.caption || (f.pageNumber ? t('m0916', { p0: f.pageNumber }) : f.sectionTitle || '')

function tell(tone, text) {
  clearTimeout(msgTimer)
  msg.value = { tone, text }
  msgTimer = setTimeout(() => { msg.value = null }, 3500)
}

function showModal(d) {
  if (!d) return
  if (!('closedBy' in HTMLDialogElement.prototype) && !d.dataset.lightDismiss) {
    // closedby="any" 的兜底（Safari）：按指针位置判断点在弹窗外
    d.dataset.lightDismiss = '1'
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

async function zoom(f) {
  zoomed.value = f
  await nextTick()
  showModal(zoomDlg.value)
}

async function unlink(f) {
  busy.value = true
  try {
    const res = await http.delete(`${base.value}/figures/${encodeURIComponent(f.figureId)}/links/${encodeURIComponent(props.chunkId)}`)
    if (!res.success) {
      tell('error', res.message || t('m0944'))
      return
    }
    tell('success', t('m0945'))
    emit('changed')
  } finally {
    busy.value = false
  }
}

async function loadAll() {
  loadingAll.value = true
  try {
    const res = await http.get(`${base.value}/documents/${encodeURIComponent(props.docId)}/figures`)
    all.value = res.success ? (res.data || []).filter(f => f.enabled) : []
  } finally {
    loadingAll.value = false
  }
}

async function openPicker() {
  keyword.value = ''
  stateFilter.value = 'all'
  page.value = 1
  preview.value = null
  msg.value = null
  showModal(pickDlg.value)
  await loadAll()
}

async function toggle(f) {
  busy.value = true
  try {
    const linked = linkedIds.value.has(f.id)
    const res = linked
      ? await http.delete(`${base.value}/figures/${encodeURIComponent(f.id)}/links/${encodeURIComponent(props.chunkId)}`)
      : await http.post(`${base.value}/figures/${encodeURIComponent(f.id)}/links`, { chunkId: props.chunkId })
    if (!res.success) {
      tell('error', res.message || t('m0946'))
      return
    }
    tell('success', linked ? t('m0947', { p0: f.figureNo }) : t('m0948', { p0: f.figureNo }))
    await loadAll()
    // 预览中：换成刷新后的数据，按钮跟着变成「取消关联」/「确认关联」
    if (preview.value) preview.value = all.value.find(x => x.id === f.id) || null
    emit('changed')
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.cfp { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.cfp-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--text-muted); }
.cfp-head i { color: var(--accent-blue, #3b82f6); }
.cfp-head b { color: var(--text-primary, inherit); font-variant-numeric: tabular-nums; }
.cfp-add { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border: 1px solid var(--border-color); border-radius: 999px; background: var(--bg-card, #fff); color: var(--accent-blue, #3b82f6); font-size: 12px; cursor: pointer; }
.cfp-add:hover { border-color: var(--accent-blue, #3b82f6); }
.cfp-empty { margin: 0; font-size: 12px; color: var(--text-muted); line-height: 1.6; }
.cfp-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.cfp-item { position: relative; display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 8px; align-items: center; padding: 4px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-card, #fff); }
.cfp-thumb { display: grid; place-items: center; width: 72px; aspect-ratio: 4 / 3; padding: 0; border: none; border-radius: 6px; overflow: hidden; background: var(--bg-input, rgba(148, 163, 184, .12)); cursor: zoom-in; }
.cfp-thumb img { width: 100%; height: 100%; object-fit: contain; }
.cfp-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding-right: 20px; }
.cfp-cap { font-size: 12px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; }
.cfp-rel { align-self: flex-start; padding: 0 6px; border-radius: 999px; font-size: 11px; line-height: 17px; background: rgba(59, 130, 246, .1); color: var(--accent-blue, #3b82f6); }
.cfp-del { position: absolute; top: 4px; right: 4px; width: 20px; height: 20px; border: none; border-radius: 6px; background: transparent; color: var(--text-muted); cursor: pointer; font-size: 11px; }
.cfp-del:hover { background: rgba(225, 29, 72, .1); color: #e11d48; }
.cfp-msg { margin: 0; padding: 6px 8px; border-radius: 8px; font-size: 12px; background: rgba(16, 185, 129, .1); color: #059669; }
.cfp-msg.error { background: rgba(225, 29, 72, .08); color: #e11d48; }

.cfp-zoom, .cfp-picker { position: fixed; inset: 0; margin: auto; height: fit-content; max-height: 92vh; padding: 0; border: none; border-radius: 14px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .32); }
.cfp-zoom:modal, .cfp-picker:modal { overscroll-behavior: contain; }
.cfp-zoom::backdrop, .cfp-picker::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.cfp-zoom { width: min(960px, 94vw); }
.cfp-zoom img { display: block; max-width: 100%; max-height: 80vh; margin: 0 auto; object-fit: contain; }
.cfp-zoom p { margin: 0; padding: 8px 16px 12px; font-size: 12px; color: var(--text-muted); }
.cfp-zoom-close { position: absolute; top: 8px; right: 8px; margin: 0; }
.cfp-zoom-close button, .cfp-x { width: 32px; height: 32px; border: none; border-radius: 8px; background: var(--bg-card, #fff); color: var(--text-muted); cursor: pointer; }
.cfp-picker { width: min(1040px, 95vw); }
.cfp-picker[open] { display: flex; flex-direction: column; }
.cfp-picker-head { display: flex; align-items: center; gap: 16px; padding: 16px 16px 12px 22px; }
.cfp-picker-title { display: flex; flex-direction: column; min-width: 0; }
.cfp-picker-title h1 { margin: 0; font-size: 16px; }
.cfp-picker-title span { font-size: 12px; color: var(--text-muted); white-space: nowrap; }
.cfp-search { position: relative; flex: 1; min-width: 0; max-width: 420px; margin-left: auto; }
.cfp-search i { position: absolute; left: 10px; top: 50%; translate: 0 -50%; font-size: 12px; color: var(--text-muted); }
.cfp-search input { width: 100%; padding: 8px 10px 8px 30px; border: 1px solid var(--border-color); border-radius: 10px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.cfp-search input:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 1px; }
.cfp-picker-head form { margin: 0; }
.cfp-tabs { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 22px 12px; border-bottom: 1px solid var(--border-color); }
.cfp-tab { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border: 1px solid var(--border-color); border-radius: 999px; background: var(--bg-card, #fff); color: var(--text-muted); font-size: 12.5px; cursor: pointer; }
.cfp-tab b { font-weight: 600; color: var(--text-primary, inherit); font-variant-numeric: tabular-nums; }
.cfp-tab i { width: 8px; height: 8px; border-radius: 50%; background: #94a3b8; }
.cfp-tab.all i { display: none; }
.cfp-tab.on i { background: #10b981; }
.cfp-tab.other i { background: #f59e0b; }
.cfp-tab.none i { background: #cbd5e1; }
.cfp-tab.active { border-color: var(--accent-blue, #3b82f6); color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .07); }
.cfp-picker-body { flex: 1; min-height: 0; padding: 16px 22px; overflow: auto; max-height: 60vh; }
.cfp-center { padding: 40px 0; text-align: center; }
.cfp-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 176px), 1fr)); gap: 14px; }
.cfp-pick { display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 6px 6px 8px; text-align: start; border: 1.5px solid var(--border-color); border-radius: 12px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); cursor: pointer; transition: border-color .15s, box-shadow .15s, translate .15s; }
.cfp-pick:hover { border-color: var(--accent-blue, #3b82f6); box-shadow: 0 6px 16px rgba(15, 23, 42, .08); translate: 0 -1px; }
.cfp-pick:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.cfp-pick.on { border-color: #10b981; background: rgba(16, 185, 129, .06); }
.cfp-pick.other { border-color: rgba(245, 158, 11, .6); }
.cfp-pick-img { position: relative; display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 8px; background: var(--bg-input, rgba(148, 163, 184, .12)); }
.cfp-pick-img img { width: 100%; height: 100%; object-fit: contain; }
.cfp-badge { position: absolute; top: 6px; right: 6px; display: inline-flex; align-items: center; gap: 4px; padding: 0 7px; border-radius: 999px; font-size: 11px; line-height: 20px; color: #fff; box-shadow: 0 1px 4px rgba(15, 23, 42, .2); }
.cfp-badge.on { background: #10b981; }
.cfp-badge.other { background: #f59e0b; }
.cfp-pick-cap { padding: 0 2px; font-size: 12.5px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary, var(--text-muted)); }
.cfp-pick-cap b { color: var(--text-primary, inherit); font-weight: 600; margin-right: 2px; }
.cfp-picker-foot { display: flex; align-items: center; gap: 12px; padding: 10px 22px 14px; border-top: 1px solid var(--border-color); }
.cfp-picker-foot :deep(.pagination-container) { margin: 0 0 0 auto; padding: 0; border: none; background: none; }
.cfp-picker-foot .cfp-msg { margin: 0; }
.cfp-spacer { flex: 1; }
.cfp-danger { color: #e11d48 !important; border-color: rgba(225, 29, 72, .4) !important; }
.cfp-pv { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); min-height: 0; border-top: 1px solid var(--border-color); }
.cfp-pv-stage { margin: 0; padding: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: var(--bg-input, rgba(148, 163, 184, .08)); border-right: 1px solid var(--border-color); }
.cfp-pv-stage img { max-width: 100%; max-height: 58vh; width: auto; height: auto; object-fit: contain; border-radius: 8px; background: #fff; }
.cfp-pv-stage figcaption { font-size: 12px; color: var(--text-muted); }
.cfp-pv-info { padding: 16px 22px; display: flex; flex-direction: column; gap: 14px; overflow: auto; max-height: 62vh; min-width: 0; }
.cfp-pv-state { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px; border-radius: 999px; font-size: 12px; background: rgba(148, 163, 184, .16); color: var(--text-muted); }
.cfp-pv-state.on { background: rgba(16, 185, 129, .12); color: #059669; }
.cfp-pv-state.other { background: rgba(245, 158, 11, .14); color: #b45309; }
.cfp-pv-block h2 { margin: 0 0 4px; font-size: 12px; font-weight: 600; color: var(--text-muted); }
.cfp-pv-block p { margin: 0; font-size: 13px; line-height: 1.6; }
.cfp-pv-text { margin: 0; padding: 8px 10px; max-height: 180px; overflow: auto; white-space: pre-wrap; word-break: break-word; font: inherit; font-size: 12.5px; line-height: 1.6; border-radius: 8px; background: var(--bg-input, rgba(148, 163, 184, .1)); }
.cfp-pv-desc { color: var(--text-secondary, var(--text-muted)); }
.cfp-pv-links { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.cfp-pv-links li { display: flex; gap: 8px; padding: 6px 8px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 12.5px; min-width: 0; }
.cfp-pv-links li.me { border-color: #10b981; background: rgba(16, 185, 129, .06); }
.cfp-pv-links span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary, var(--text-muted)); }
@media (max-width: 820px) {
  .cfp-pv { grid-template-columns: 1fr; }
  .cfp-pv-stage { border-right: none; border-bottom: 1px solid var(--border-color); }
}</style>
