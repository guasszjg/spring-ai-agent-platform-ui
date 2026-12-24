<template>
  <div class="modal-backdrop" :class="{ open }">
    <div class="modal-dialog cig-dialog" role="dialog" aria-label="生成补充索引">
      <div class="modal-header">
        <h3>生成补充索引<template v-if="docName"> - {{ docName }}</template></h3>
        <button type="button" class="btn-modal-close" :disabled="starting" @click="$emit('close')"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <p class="cig-hint">
          让 AI 给每个分块想几个顾客会怎么问。审核通过后，这些问题只用来帮忙找到分块，回答时仍用分块原文。
          结果先进「AI 生成审核 → 文档补充索引」，在后台运行，可以离开页面。
        </p>

        <div class="cig-field">
          <span class="cig-label">每块生成</span>
          <div class="cig-seg">
            <label v-for="n in [1, 2, 3]" :key="n"><input v-model.number="perChunk" type="radio" :value="n"> {{ n }} 个</label>
          </div>
        </div>

        <div v-if="loading" class="cig-est"><i class="fa-solid fa-spinner fa-spin"></i> 正在估算…</div>
        <div v-else-if="estimate" class="cig-est">
          <div class="cig-row"><span>分块</span><strong>{{ estimate.count }} 个</strong>
            <span v-if="estimate.skippedDone" class="cig-muted">（另有 {{ estimate.skippedDone }} 个已生成过，跳过）</span></div>
          <div class="cig-row"><span>调用</span><strong>约 {{ estimate.calls }} 次</strong>
            <span class="cig-muted">约 {{ (estimate.estimatedTokens || 0).toLocaleString() }} tokens</span></div>
          <div class="cig-row"><span>模型</span>
            <strong v-if="estimate.provider">{{ estimate.provider }} / {{ estimate.model }}</strong>
            <strong v-else class="cig-bad">{{ estimate.routeError || '没有可用的模型' }}</strong>
            <span v-if="estimate.local === true" class="cig-tag is-local">本地 / 内网</span>
            <span v-else-if="estimate.local === false" class="cig-tag is-cloud">云端：文档内容会发往云端</span>
          </div>
          <p v-if="estimate.notice" class="cig-warn">{{ estimate.notice }}</p>
          <p v-if="estimate.running" class="cig-warn">这个知识库正在生成补充索引，请等它完成或先在审核页停止。</p>
          <p v-if="!estimate.count" class="cig-warn">没有需要生成的分块（太短、已停用、图片或都已生成过）。</p>
          <p class="cig-muted cig-tip">模型在模型网关「按用途设置默认模型 → 后台生成」里设置。</p>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" :disabled="starting" @click="$emit('close')">取消</button>
        <button type="button" class="btn-create-agent" :disabled="!canStart" @click="start">
          <i :class="starting ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-wand-magic-sparkles'"></i>
          <span>开始生成</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'

const props = defineProps({
  open: { type: Boolean, default: false },
  kbId: { type: String, default: '' },
  docId: { type: String, default: '' },
  docName: { type: String, default: '' }
})
const emit = defineEmits(['close', 'started'])
const { showToast } = useToast()

const perChunk = ref(2)
const estimate = ref(null)
const loading = ref(false)
const starting = ref(false)

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/chunk-index`)
const canStart = computed(() => !starting.value && !loading.value && estimate.value
  && estimate.value.count > 0 && estimate.value.provider && !estimate.value.running)
const body = () => ({ documentId: props.docId, perChunk: perChunk.value })

async function loadEstimate() {
  if (!props.open || !props.kbId || !props.docId) return
  loading.value = true
  const res = await http.post(`${base.value}/estimate`, body())
  loading.value = false
  estimate.value = res.success ? res.data : null
  if (!res.success) showToast(res.message || '估算失败', 'error')
}

watch(() => props.open, (v) => {
  if (!v) return
  perChunk.value = 2
  loadEstimate()
})
watch(perChunk, loadEstimate)

async function start() {
  starting.value = true
  const res = await http.post(base.value, body())
  starting.value = false
  if (!res.success) {
    showToast(res.message || '启动失败', 'error', 6000)
    return
  }
  showToast(res.message || '已开始生成', 'success', 5000)
  emit('started', res.data)
  emit('close')
}
</script>

<style scoped>
.cig-dialog { max-width: 560px; width: 100%; }
.cig-hint { margin: 0 0 14px; font-size: 13px; line-height: 1.6; color: var(--text-secondary); }
.cig-field { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.cig-label { flex: none; width: 64px; font-size: 13px; color: var(--text-muted); }
.cig-seg { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13px; color: var(--text-primary); }
.cig-seg label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.cig-est { margin-top: 6px; padding: 12px 14px; font-size: 13px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); color: var(--text-secondary); }
.cig-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; line-height: 1.9; }
.cig-row > span:first-child { width: 40px; color: var(--text-muted); }
.cig-row strong { color: var(--text-primary); font-weight: 600; }
.cig-muted { font-size: 12px; color: var(--text-muted); }
.cig-tip { margin: 6px 0 0; }
.cig-tag { padding: 0 7px; font-size: 11px; line-height: 18px; border-radius: 9px; }
.cig-tag.is-local { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.cig-tag.is-cloud { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.cig-warn { margin: 6px 0 0; font-size: 12px; color: var(--accent-amber, #d97706); }
.cig-bad { color: var(--accent-rose, #f43f5e) !important; }
</style>
