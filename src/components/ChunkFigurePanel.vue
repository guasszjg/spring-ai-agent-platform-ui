<template>
  <aside class="cfp" aria-label="关联的图片">
    <header class="cfp-head">
      <span><i class="fa-regular fa-images" aria-hidden="true"></i> 关联图片 <b>{{ figures.length }}</b></span>
      <button v-if="canManage" type="button" class="cfp-add" :disabled="busy" @click="openPicker">
        <i class="fa-solid fa-plus" aria-hidden="true"></i> 关联
      </button>
    </header>

    <p v-if="!figures.length" class="cfp-empty">没有关联图片，回答用到这段时不带图。</p>
    <ul v-else class="cfp-list">
      <li v-for="f in figures" :key="f.figureId" class="cfp-item">
        <button type="button" class="cfp-thumb" :title="label(f)" @click="zoom(f)">
          <img :src="f.thumbnailUrl || f.url" :alt="label(f)" :width="f.width || 160" :height="f.height || 120" loading="lazy" decoding="async">
        </button>
        <div class="cfp-meta">
          <span class="cfp-cap">{{ label(f) }}</span>
          <span class="cfp-rel">{{ relation(f.relationType) }}</span>
        </div>
        <button v-if="canManage" type="button" class="cfp-del" :disabled="busy" :aria-label="'取消关联 ' + label(f)" title="取消关联"
                @click="unlink(f)">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </li>
    </ul>
    <p v-if="msg" class="cfp-msg" :class="msg.tone" role="status" aria-live="polite">{{ msg.text }}</p>

    <!-- 大图 -->
    <dialog ref="zoomDlg" class="cfp-zoom" closedby="any" aria-label="查看图片">
      <form method="dialog" class="cfp-zoom-close"><button type="submit" aria-label="关闭"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></form>
      <img v-if="zoomed" :src="zoomed.url" :alt="label(zoomed)">
      <p v-if="zoomed">{{ label(zoomed) }} · {{ relation(zoomed.relationType) }}</p>
    </dialog>

    <!-- 从本文档的图片里选 -->
    <dialog ref="pickDlg" class="cfp-picker" closedby="any" aria-labelledby="cfp-pick-title">
      <header class="cfp-picker-head">
        <h1 id="cfp-pick-title">给分块 #{{ chunkNo }} 关联图片</h1>
        <input v-model="keyword" type="search" placeholder="按图注、页码、图中文字筛选" aria-label="筛选图片">
        <form method="dialog"><button type="submit" class="cfp-x" aria-label="关闭"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></form>
      </header>
      <ul class="cfp-legend" aria-label="颜色说明">
        <li class="on"><i aria-hidden="true"></i>已关联本分块 {{ countBy.on }}</li>
        <li class="other"><i aria-hidden="true"></i>已关联其他分块 {{ countBy.other }}</li>
        <li class="none"><i aria-hidden="true"></i>未关联 {{ countBy.none }}</li>
      </ul>
      <div class="cfp-picker-body">
        <p v-if="loadingAll" class="cfp-empty"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> 加载中…</p>
        <p v-else-if="!pickList.length" class="cfp-empty">没有符合条件的图片</p>
        <ul v-else class="cfp-grid">
          <li v-for="f in pickList" :key="f.id">
            <button type="button" class="cfp-pick" :class="pickState(f)" :aria-pressed="linkedIds.has(f.id)"
                    :disabled="busy" @click="toggle(f)">
              <span class="cfp-pick-img"><img :src="f.thumbnailUrl" :alt="pickLabel(f)" loading="lazy" decoding="async"></span>
              <span class="cfp-pick-cap">#{{ f.figureNo }} {{ pickLabel(f) }}</span>
              <span class="cfp-pick-state">
                <i :class="{ on: 'fa-solid fa-circle-check', other: 'fa-solid fa-link', none: 'fa-regular fa-circle' }[pickState(f)]" aria-hidden="true"></i>
                {{ { on: '已关联本分块，点击取消', other: `已关联其他 ${f.links.length} 个分块，点击也关联到这里`, none: '未关联，点击关联' }[pickState(f)] }}
              </span>
            </button>
          </li>
        </ul>
      </div>
      <p v-if="msg" class="cfp-msg cfp-picker-msg" :class="msg.tone" role="status" aria-live="polite">{{ msg.text }}</p>
    </dialog>
  </aside>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { http } from '../api/http'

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
let msgTimer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}`)
const linkedIds = computed(() => new Set(all.value.filter(f => f.links.some(l => l.chunkId === props.chunkId)).map(f => f.id)))
const pickList = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return all.value
  return all.value.filter(f => [f.caption, f.sectionTitle, f.recognizedText, f.pageNumber ? `第${f.pageNumber}页 ${f.pageNumber}` : '']
    .some(v => v && String(v).toLowerCase().includes(kw)))
})

/** on：已关联本分块；other：只关联了其他分块；none：没有任何关联 */
const pickState = f => (linkedIds.value.has(f.id) ? 'on' : (f.links.length ? 'other' : 'none'))
const countBy = computed(() => {
  const c = { on: 0, other: 0, none: 0 }
  all.value.forEach(f => { c[pickState(f)]++ })
  return c
})

const RELATION = { CAPTION: '按图注', MANUAL: '手动', OCR: 'OCR 识别', VLM: '模型识别' }
const relation = t => RELATION[t] || '关联'
const label = f => f.caption || [f.sectionTitle, f.pageNumber ? `第 ${f.pageNumber} 页` : ''].filter(Boolean).join(' · ') || '文档插图'
const pickLabel = f => f.caption || (f.pageNumber ? `第 ${f.pageNumber} 页` : f.sectionTitle || '')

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
      tell('error', res.message || '取消失败')
      return
    }
    tell('success', '已取消关联，这张图以后不会再自动关联到这里')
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
      tell('error', res.message || '操作失败')
      return
    }
    tell('success', linked ? `已取消 #${f.figureNo} 的关联` : `已关联 #${f.figureNo}`)
    await loadAll()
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
.cfp-picker { width: min(980px, 95vw); }
.cfp-picker[open] { display: flex; flex-direction: column; }
.cfp-picker-head { display: flex; align-items: center; gap: 12px; padding: 14px 16px 12px 20px; border-bottom: 1px solid var(--border-color); }
.cfp-picker-head h1 { margin: 0; font-size: 15px; white-space: nowrap; }
.cfp-picker-head input { flex: 1; min-width: 0; padding: 7px 10px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.cfp-picker-head form { margin: 0; }
.cfp-picker-body { padding: 14px 20px 18px; overflow: auto; max-height: 70vh; }
.cfp-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr)); gap: 10px; }
.cfp-pick { display: flex; flex-direction: column; gap: 6px; width: 100%; padding: 6px; text-align: start; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); cursor: pointer; }
.cfp-pick:hover { border-color: var(--accent-blue, #3b82f6); }
.cfp-pick.on { border-color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .07); box-shadow: 0 0 0 1px var(--accent-blue, #3b82f6) inset; }
.cfp-pick.other { border-color: rgba(217, 119, 6, .55); background: rgba(245, 158, 11, .07); }
.cfp-pick.other .cfp-pick-state { color: #b45309; }
.cfp-pick.none .cfp-pick-state { color: var(--text-muted); }
.cfp-legend { list-style: none; display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 0; padding: 10px 20px 0; font-size: 12px; color: var(--text-muted); }
.cfp-legend li { display: inline-flex; align-items: center; gap: 6px; }
.cfp-legend i { width: 10px; height: 10px; border-radius: 3px; border: 1.5px solid var(--border-color); }
.cfp-legend .on i { border-color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .25); }
.cfp-legend .other i { border-color: #d97706; background: rgba(245, 158, 11, .25); }
.cfp-legend .none i { background: var(--bg-card, #fff); }
.cfp-pick-img { display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 6px; background: var(--bg-input, rgba(148, 163, 184, .12)); }
.cfp-pick-img img { width: 100%; height: 100%; object-fit: contain; }
.cfp-pick-cap { font-size: 12px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cfp-pick-state { font-size: 11.5px; color: var(--text-muted); }
.cfp-pick.on .cfp-pick-state { color: var(--accent-blue, #3b82f6); }
.cfp-picker-msg { margin: 0 20px 14px; }
</style>
