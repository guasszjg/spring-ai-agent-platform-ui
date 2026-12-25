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
        <!-- 左栏：模式与识别方式 -->
        <section class="kfs-col">
          <h2>知识库模式</h2>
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

          <fieldset class="kfs-fields" :disabled="!canManage || form.contentMode !== 'TEXT_IMAGE'">
            <label class="kfs-field">
              <span>图片识别方式</span>
              <select v-model="form.imageRecognition">
                <option value="AUTO">自动（有图片识别模型用模型，否则用 OCR）</option>
                <option value="VLM">多模态模型</option>
                <option value="OCR">OCR</option>
                <option value="OCR_THEN_VLM">先 OCR，没把握再用模型</option>
              </select>
            </label>
            <label class="kfs-field">
              <span>图片识别模型</span>
              <select v-model="modelKey" :disabled="form.imageRecognition === 'OCR'">
                <option value="">{{ defaultLabel }}</option>
                <option v-for="m in view.visionModels" :key="m.providerId + '|' + m.model" :value="m.providerId + '|' + m.model" :disabled="!m.ready">
                  {{ m.providerName }} / {{ m.model }}{{ m.local ? '（本地）' : '（云端）' }}{{ m.ready ? '' : '（不可用）' }}
                </option>
              </select>
            </label>
            <label class="kfs-field">
              <span>每个文档最多处理图片</span>
              <input v-model.number="form.imageLimit" type="number" min="1" max="1000" placeholder="200">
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
        </section>

        <!-- 右栏：检索、授权与状态 -->
        <section class="kfs-col">
          <h2>检索图片文字</h2>
          <fieldset class="kfs-fields" :disabled="!canManage || form.contentMode !== 'TEXT_IMAGE'">
            <label class="kfs-switch">
              <input v-model="form.textRetrieval" type="checkbox" role="switch">
              <span><b>图中文字参与检索</b><small>图里才有的型号、错误码也能搜到。默认关闭，开启后召回可能变化</small></span>
            </label>
            <label class="kfs-switch">
              <input v-model="form.descriptionRetrieval" type="checkbox" role="switch" :disabled="!form.textRetrieval">
              <span><b>图片描述参与召回</b><small>没有文字的照片、示意图也能被找到；描述只用于召回，不交给问答模型</small></span>
            </label>
          </fieldset>

          <h2>云端识图</h2>
          <label class="kfs-switch" :class="{ locked: !isSuperAdmin }">
            <input v-model="form.cloudAllowed" type="checkbox" role="switch" :disabled="!isSuperAdmin || form.contentMode !== 'TEXT_IMAGE'">
            <span>
              <b>允许把图片发给云端模型或云端 OCR</b>
              <small v-if="isSuperAdmin">图片会传给第三方并按量计费。关闭时只用本地模型 / 本地 OCR</small>
              <small v-else>只有超级管理员能修改</small>
            </span>
          </label>

          <h2>当前状态</h2>
          <dl class="kfs-stats">
            <div><dt>图片</dt><dd>{{ view.figureCount }}</dd></div>
            <div><dt>已关联</dt><dd>{{ view.linkedCount }}</dd></div>
            <div><dt>排队识别</dt><dd>{{ view.pendingCount }}</dd></div>
            <div><dt>图片切片</dt><dd>{{ view.derivedChunks }}</dd></div>
            <div><dt>识别调用</dt><dd>{{ view.recognitionCalls }}</dd></div>
            <div><dt>识别 tokens</dt><dd>{{ Number(view.recognitionTokens || 0).toLocaleString() }}</dd></div>
          </dl>
          <p v-if="view.documentsToExtract" class="kfs-hint">还有 {{ view.documentsToExtract }} 个文档没有提取图片。</p>
        </section>
      </div>

      <footer class="kfs-foot">
        <button v-if="canManage && view?.contentMode === 'TEXT_IMAGE'" type="button" class="btn-secondary" :disabled="busy" @click="backfill">
          <i class="fa-solid fa-images" aria-hidden="true"></i> 补处理图片
        </button>
        <span class="kfs-spacer"></span>
        <button type="button" class="btn-secondary" @click="close">取消</button>
        <button v-if="canManage" type="submit" class="btn-create-agent" :disabled="busy || !view">
          <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'" aria-hidden="true"></i> 保存
        </button>
      </footer>
    </form>
  </dialog>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { confirmDialog } from '../composables/useConfirm'

const props = defineProps({
  open: { type: Boolean, default: false },
  kbId: { type: String, default: '' },
  canManage: { type: Boolean, default: false },
  isSuperAdmin: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'saved'])
const { showToast } = useToast()

const dlg = ref(null)
const view = ref(null)
const busy = ref(false)
const form = reactive({ contentMode: 'TEXT', imageRecognition: 'AUTO', providerId: '', model: '', imageLimit: null, cloudAllowed: false, textRetrieval: false, descriptionRetrieval: true })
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
    showToast(res.message || '加载图文设置失败', 'error')
    close()
    return
  }
  apply(res.data)
}

function apply(d) {
  view.value = d
  Object.assign(form, {
    contentMode: d.contentMode, imageRecognition: d.imageRecognition || 'AUTO',
    providerId: d.providerId || '', model: d.model || '', imageLimit: d.imageLimit ?? null,
    cloudAllowed: !!d.cloudAllowed, textRetrieval: !!d.textRetrieval, descriptionRetrieval: d.descriptionRetrieval !== false
  })
}

async function save() {
  if (busy.value) return
  const wasImage = view.value?.contentMode === 'TEXT_IMAGE'
  if (wasImage && form.contentMode === 'TEXT') {
    const ok = await confirmDialog({
      title: '切回纯文字？',
      message: '回答立即不再带文档配图，图片识别切片停止召回。图片和识别结果会保留，切回图文时可以复用。'
    })
    if (!ok) return
  }
  busy.value = true
  try {
    const res = await http.put(`${base.value}/figure-settings`, {
      ...form,
      providerId: form.providerId || null,
      model: form.model || null,
      imageLimit: form.imageLimit || null
    })
    if (!res.success) {
      showToast(res.message || '保存失败', 'error', 6000)
      return
    }
    apply(res.data)
    showToast(res.data?.hint || '图文设置已保存', res.data?.hint ? 'info' : 'success', res.data?.hint ? 6000 : 3000)
    emit('saved', res.data)
  } finally {
    busy.value = false
  }
}

/** 补处理：先估算识别次数，确认后在后台执行 */
async function backfill() {
  busy.value = true
  let est
  try {
    est = await http.post(`${base.value}/figures/recognize`, { scope: 'PENDING', confirm: false })
  } finally {
    busy.value = false
  }
  if (!est.success) {
    showToast(est.message || '估算失败', 'error')
    return
  }
  const d = est.data
  const r = d.recognizer
  const lines = [
    d.documentsToExtract ? `提取 ${d.documentsToExtract} 个文档的图片（不重建文字）` : '',
    d.calls ? `识别 ${d.calls} 张图片（${r ? (r.kind === 'VLM' ? '模型 ' : 'OCR ') + r.model : ''}${r?.cloud ? '，云端按量计费' : ''}）` : '',
    d.cached ? `${d.cached} 张命中识别缓存，不再调用` : '',
    d.reuse ? `${d.reuse} 张已有识别结果，补关联和图片切片` : ''
  ].filter(Boolean)
  if (!lines.length) {
    showToast(d.recognizerReason ? `没有可处理的图片：${d.recognizerReason}` : '没有需要补处理的图片', 'info', 5000)
    return
  }
  const ok = await confirmDialog({ title: '补处理图片？', message: lines.join('；') + '。在后台进行，可以离开页面。', confirmText: '开始' })
  if (!ok) return
  const res = await http.post(`${base.value}/figures/recognize`, { scope: 'PENDING', confirm: true })
  showToast(res.success ? '已开始补处理，稍后刷新查看' : (res.message || '操作失败'), res.success ? 'success' : 'error')
  if (res.success) setTimeout(load, 1500)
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
.kfs { position: fixed; inset: 0; margin: auto; height: fit-content; width: min(920px, 94vw); max-height: 92vh; padding: 0; border: none; border-radius: 16px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .3); }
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
.kfs-body { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 0; overflow: auto; }
.kfs-col { padding: 16px 22px 18px; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.kfs-col + .kfs-col { border-left: 1px solid var(--border-color); }
.kfs-col h2 { margin: 6px 0 0; font-size: 12px; font-weight: 600; letter-spacing: .02em; color: var(--text-muted); }
.kfs-col h2:first-child { margin-top: 0; }
.kfs-modes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.kfs-mode { position: relative; display: flex; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; transition: border-color .15s, background .15s; }
.kfs-mode input { position: absolute; opacity: 0; pointer-events: none; }
.kfs-mode:has(input:focus-visible) { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kfs-mode.on { border-color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .07); }
.kfs-mode-icon { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px; background: var(--bg-input, rgba(148, 163, 184, .14)); color: var(--accent-blue, #3b82f6); flex-shrink: 0; }
.kfs-mode b, .kfs-switch b { display: block; font-size: 13px; font-weight: 600; }
.kfs-mode small, .kfs-switch small { display: block; font-size: 11.5px; color: var(--text-muted); line-height: 1.5; margin-top: 2px; }
.kfs-fields { border: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.kfs-fields:disabled { opacity: .55; }
.kfs-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-muted); }
.kfs-field select, .kfs-field input { padding: 7px 9px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); min-width: 0; }
.kfs-switch { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; }
.kfs-switch.locked { cursor: default; }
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
.kfs-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0; }
.kfs-stats div { padding: 8px 10px; border-radius: 10px; background: var(--bg-input, rgba(148, 163, 184, .1)); }
.kfs-stats dt { font-size: 11px; color: var(--text-muted); }
.kfs-stats dd { margin: 2px 0 0; font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
.kfs-hint { margin: 0; font-size: 12px; color: var(--accent-amber, #d97706); }
.kfs-foot { display: flex; align-items: center; gap: 8px; padding: 12px 22px; border-top: 1px solid var(--border-color); }
.kfs-spacer { flex: 1; }
@media (max-width: 720px) {
  .kfs-col + .kfs-col { border-left: none; border-top: 1px solid var(--border-color); }
}
</style>
