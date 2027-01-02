<template>
  <div class="vp">
    <div class="vp-row">
      <span class="vp-label">{{ $t('deep.profile') }}</span>
      <select class="vp-input" :value="model.profile" @change="set('profile', $event.target.value)">
        <option v-for="p in ['AUTO', 'STANDARD', 'DEEP']" :key="p" :value="p">{{ $t('deep.profile' + p) }}</option>
      </select>
    </div>
    <label class="vp-block">
      <span class="vp-label">{{ $t('deep.missingReply') }}</span>
      <textarea class="vp-input" rows="2" maxlength="500" :value="model.missingReply" @change="set('missingReply', $event.target.value)"></textarea>
    </label>
    <label class="vp-row">
      <span class="vp-label">{{ $t('deep.showGaps') }}</span>
      <input type="checkbox" :checked="model.showGaps" @change="set('showGaps', $event.target.checked)">
    </label>
    <details class="vp-advanced">
      <summary>{{ $t('deep.advanced') }}</summary>
      <label v-for="f in FIELDS" :key="f" class="vp-row">
        <span class="vp-label">{{ $t('deep.' + f) }}</span>
        <input class="vp-input vp-num" type="number" min="0" :placeholder="$t('deep.byProfile')"
          :value="limitValue(f)" @change="setLimit(f, $event.target.value)">
      </label>
    </details>
    <template v-if="preview">
      <p class="vp-effective">
        {{ $t('deep.effective', {
          profile: $t('deep.profile' + preview.profile),
          retrievals: preview.limits.retrievals, pages: preview.limits.pages,
          requests: preview.limits.dataRequests, models: preview.limits.modelRequests,
          seconds: preview.limits.timeoutMs / 1000
        }) }}
      </p>
      <p v-for="n in preview.notes" :key="n" class="vp-note">{{ n }}</p>
      <p v-for="n in preview.blockers" :key="n" class="vp-warn"><i class="fa-solid fa-triangle-exclamation"></i> {{ n }}</p>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { http } from '../api/http'

const props = defineProps({
  modelValue: { type: Object, required: true },
  agentId: { type: String, default: '' },
  providerId: { type: String, default: '' },
  modelName: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const FIELDS = ['retrievals', 'pages', 'dataRequests', 'modelRequests', 'timeoutMs']
const model = computed(() => props.modelValue)
const preview = ref(null)

function set(key, value) {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}
// 时限在界面上按秒填；0 或空表示按档位
function limitValue(f) {
  const v = props.modelValue.limits?.[f]
  if (!v) return ''
  return f === 'timeoutMs' ? v / 1000 : v
}
function setLimit(f, raw) {
  const n = Math.max(0, Math.floor(Number(raw) || 0))
  const limits = { retrievals: 0, pages: 0, dataRequests: 0, modelRequests: 0, timeoutMs: 0, maxRecords: 0, ...props.modelValue.limits }
  limits[f] = f === 'timeoutMs' ? n * 1000 : n
  set('limits', Object.values(limits).some(Boolean) ? limits : null)
}

let seq = 0
watch(() => [props.agentId, props.providerId, props.modelName, JSON.stringify(props.modelValue)], async () => {
  if (!props.agentId) return
  const mine = ++seq
  // 按调试页正在试的通道算，不是已发布的那个
  const query = new URLSearchParams({ providerId: props.providerId, model: props.modelName })
  const res = await http.post(`/api/agents/${props.agentId}/verified-policy/preview?${query}`, props.modelValue)
  if (mine === seq) preview.value = res.success ? res.data : null
}, { immediate: true })
</script>

<style scoped>
.vp { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 10px; font-size: 12px; }
.vp-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.vp-block { display: flex; flex-direction: column; gap: 4px; }
.vp-label { color: var(--text-primary); }
.vp-input { background: var(--bg-card); color: var(--text-primary); border: 1px solid var(--border-color); border-radius: 6px; padding: 4px 8px; font-size: 12px; }
textarea.vp-input { resize: vertical; font-family: inherit; }
.vp-num { width: 110px; }
.vp-advanced summary { cursor: pointer; color: var(--text-muted); }
.vp-advanced .vp-row { margin-top: 6px; }
.vp-effective, .vp-note, .vp-warn { margin: 0; line-height: 1.6; }
.vp-effective, .vp-note { color: var(--text-muted); }
.vp-warn { color: #d97706; }
</style>