<template>
  <div class="modal-backdrop" :class="{ open }">
    <div class="modal-dialog agd-dialog" role="dialog" aria-label="AI 生成相似问法">
      <div class="modal-header">
        <h3>AI 生成相似问法</h3>
        <button type="button" class="btn-modal-close" :disabled="starting" @click="$emit('close')"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <p class="agd-hint">
          给 FAQ 生成顾客可能的其他问法。结果先进「AI 生成审核 → FAQ 相似问法」，你确认后才生效。在后台运行，可以离开页面。
        </p>

        <div class="agd-field">
          <span class="agd-label">范围</span>
          <div class="agd-seg">
            <label v-if="selectedIds.length"><input v-model="scope" type="radio" value="selected"> 已选 {{ selectedIds.length }} 条</label>
            <label v-if="category && category !== '全部'"><input v-model="scope" type="radio" value="category"> 分类「{{ category }}」</label>
            <label><input v-model="scope" type="radio" value="all"> 全部 FAQ</label>
          </div>
        </div>

        <div class="agd-field">
          <span class="agd-label">每条生成</span>
          <div class="agd-seg">
            <label v-for="n in [1, 2, 3, 4, 5]" :key="n"><input v-model.number="perFaq" type="radio" :value="n"> {{ n }} 个</label>
          </div>
        </div>

        <div v-if="loading" class="agd-est"><i class="fa-solid fa-spinner fa-spin"></i> 正在估算…</div>
        <div v-else-if="estimate" class="agd-est">
          <div class="agd-row"><span>FAQ</span><strong>{{ estimate.count }} 条</strong>
            <span v-if="estimate.skippedFull" class="agd-muted">（另有 {{ estimate.skippedFull }} 条相似问法已满，跳过）</span></div>
          <div class="agd-row"><span>调用</span><strong>约 {{ estimate.calls }} 次</strong>
            <span class="agd-muted">约 {{ (estimate.estimatedTokens || 0).toLocaleString() }} tokens</span></div>
          <div class="agd-row"><span>模型</span>
            <strong v-if="estimate.provider">{{ estimate.provider }} / {{ estimate.model }}</strong>
            <strong v-else class="agd-bad">{{ estimate.routeError || '没有可用的模型' }}</strong>
            <span v-if="estimate.local === true" class="agd-tag is-local">本地 / 内网</span>
            <span v-else-if="estimate.local === false" class="agd-tag is-cloud">云端：FAQ 内容会发往云端</span>
          </div>
          <p v-if="estimate.notice" class="agd-warn">{{ estimate.notice }}</p>
          <p v-if="estimate.running" class="agd-warn">这个知识库正在生成，请等它完成或先在审核页停止。</p>
          <p class="agd-muted agd-tip">模型在模型网关「按用途设置默认模型 → 后台生成」里设置。条数多时建议先选几条试一下效果。</p>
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
  selectedIds: { type: Array, default: () => [] },
  category: { type: String, default: '' }
})
const emit = defineEmits(['close', 'started'])
const { showToast } = useToast()

const scope = ref('all')
const perFaq = ref(3)
const estimate = ref(null)
const loading = ref(false)
const starting = ref(false)

const canStart = computed(() => !starting.value && !loading.value && estimate.value
  && estimate.value.count > 0 && estimate.value.provider && !estimate.value.running)

function selection() {
  return {
    faqIds: scope.value === 'selected' ? props.selectedIds : null,
    category: scope.value === 'category' ? props.category : null,
    perFaq: perFaq.value
  }
}

async function loadEstimate() {
  if (!props.open || !props.kbId) return
  loading.value = true
  const res = await http.post(`/api/knowledge-bases/${encodeURIComponent(props.kbId)}/alias-gen/estimate`, selection())
  loading.value = false
  estimate.value = res.success ? res.data : null
  if (!res.success) showToast(res.message || '估算失败', 'error')
}

watch(() => props.open, (v) => {
  if (!v) return
  scope.value = props.selectedIds.length ? 'selected' : (props.category && props.category !== '全部' ? 'category' : 'all')
  perFaq.value = 3
  loadEstimate()
})
watch([scope, perFaq], loadEstimate)

async function start() {
  starting.value = true
  const res = await http.post(`/api/knowledge-bases/${encodeURIComponent(props.kbId)}/alias-gen`, selection())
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
.agd-dialog { max-width: 560px; width: 100%; }
.agd-hint { margin: 0 0 14px; font-size: 13px; line-height: 1.6; color: var(--text-secondary); }
.agd-field { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.agd-label { flex: none; width: 64px; font-size: 13px; color: var(--text-muted); }
.agd-seg { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13px; color: var(--text-primary); }
.agd-seg label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.agd-est { margin-top: 6px; padding: 12px 14px; font-size: 13px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); color: var(--text-secondary); }
.agd-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; line-height: 1.9; }
.agd-row > span:first-child { width: 40px; color: var(--text-muted); }
.agd-row strong { color: var(--text-primary); font-weight: 600; }
.agd-muted { font-size: 12px; color: var(--text-muted); }
.agd-tip { margin: 6px 0 0; }
.agd-tag { padding: 0 7px; font-size: 11px; line-height: 18px; border-radius: 9px; }
.agd-tag.is-local { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.agd-tag.is-cloud { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.agd-warn { margin: 6px 0 0; font-size: 12px; color: var(--accent-amber, #d97706); }
.agd-bad { color: var(--accent-rose, #f43f5e) !important; }
</style>
