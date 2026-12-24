<template>
  <div class="gateway-policy-bar gw-policy-card gud-card">
    <div class="gw-policy-head">
      <div class="gw-policy-title"><i class="fa-solid fa-sliders"></i> 按用途设置默认模型</div>
      <span class="gw-policy-sub">使用方没有单独指定时用这里的设置；不设置时按「不设置时」那一列处理。降级和故障转移仍只作用于对话。</span>
    </div>
    <div class="gud-table-wrap">
      <table class="gud-table">
        <thead>
          <tr>
            <th>用途</th>
            <th>通道</th>
            <th>模型</th>
            <th>备用通道 / 模型</th>
            <th>实际使用</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.usage" :class="{ 'is-bad': row.status === 'UNAVAILABLE' }">
            <td class="gud-usage">
              <strong>{{ row.label }}</strong>
              <span class="gud-sub">{{ row.usedBy }}</span>
              <span v-if="row.requirement && row.requirement !== '无'" class="gud-sub">要求：{{ row.requirement }}</span>
            </td>
            <template v-if="row.usage === 'CHAT'">
              <td colspan="3" class="gud-sub">在上方「路由策略」里设置默认通道和降级备用</td>
            </template>
            <template v-else>
              <td>
                <select v-model="draft[row.usage].providerId" @change="draft[row.usage].model = ''">
                  <option value="">不设置（{{ row.whenUnset }}）</option>
                  <option v-for="p in channelsFor(row.usage)" :key="p.id" :value="p.id">{{ p.name }}</option>
                </select>
              </td>
              <td>
                <select v-model="draft[row.usage].model" :disabled="!draft[row.usage].providerId">
                  <option value="">{{ defaultModelLabel(row.usage, draft[row.usage].providerId) }}</option>
                  <option v-for="m in modelsFor(row.usage, draft[row.usage].providerId)" :key="m" :value="m">{{ m }}</option>
                </select>
              </td>
              <td>
                <div class="gud-pair">
                  <select v-model="draft[row.usage].fallbackProviderId" :disabled="!draft[row.usage].providerId"
                          @change="draft[row.usage].fallbackModel = ''">
                    <option value="">不设置备用</option>
                    <option v-for="p in channelsFor(row.usage).filter(x => x.id !== draft[row.usage].providerId)"
                            :key="'fb-' + p.id" :value="p.id">{{ p.name }}</option>
                  </select>
                  <select v-model="draft[row.usage].fallbackModel" :disabled="!draft[row.usage].fallbackProviderId">
                    <option value="">{{ defaultModelLabel(row.usage, draft[row.usage].fallbackProviderId) }}</option>
                    <option v-for="m in modelsFor(row.usage, draft[row.usage].fallbackProviderId)" :key="'fm-' + m" :value="m">{{ m }}</option>
                  </select>
                </div>
              </td>
            </template>
            <td class="gud-effective">
              <span class="gud-source">{{ row.effectiveSource }}</span>
              <span v-if="row.effectiveProvider">{{ row.effectiveProvider }}{{ row.effectiveModel ? ' / ' + row.effectiveModel : '' }}</span>
              <span v-if="row.effectiveLocal === true" class="gud-tag is-local">本地</span>
              <span v-else-if="row.effectiveLocal === false" class="gud-tag is-cloud">云端</span>
              <span v-if="row.lastProbeAt" class="gud-sub">
                连通测试：{{ row.lastProbeStatus === 'SUCCESS' ? '通过' : '未通过' }} · {{ formatTime(row.lastProbeAt) }}
              </span>
              <span v-if="row.statusMessage" class="gud-msg is-bad">{{ row.statusMessage }}</span>
              <span v-if="row.warning" class="gud-msg is-warn">{{ row.warning }}</span>
            </td>
            <td class="gud-actions">
              <button v-if="row.usage !== 'CHAT'" class="btn-create-agent gud-save"
                      :disabled="saving === row.usage || !dirty(row)" @click="save(row)">
                <i :class="saving === row.usage ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
                <span>保存</span>
              </button>
            </td>
          </tr>
          <tr>
            <td class="gud-usage"><strong>向量 / 重排</strong><span class="gud-sub">知识库检索</span></td>
            <td colspan="5" class="gud-sub">在「向量模型」「重排模型」页设置</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="gud-hint">
      图片识别只列出在通道设置里勾选了「支持图片输入」的模型。所选通道停用或删除后，这一行标红，使用方按「不设置时」处理并在任务记录里写明原因，不会悄悄改用别的云端通道。
    </p>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { http } from '../../api/http'
import { useToast } from '../../composables/useToast'

const props = defineProps({
  providers: { type: Array, default: () => [] },
  reloadKey: { type: Number, default: 0 }
})
const emit = defineEmits(['saved'])
const { showToast } = useToast()

const rows = ref([])
const saving = ref('')
const draft = reactive({
  ASSISTANT: { providerId: '', model: '', fallbackProviderId: '', fallbackModel: '' },
  BACKGROUND: { providerId: '', model: '', fallbackProviderId: '', fallbackModel: '' },
  VISION: { providerId: '', model: '', fallbackProviderId: '', fallbackModel: '' }
})

function ready(p) {
  return p.enabled && p.configured && p.lastProbeStatus === 'SUCCESS'
}

function channelsFor(usage) {
  const list = props.providers.filter(ready)
  if (usage === 'VISION') return list.filter(p => (p.visionModelList || []).length)
  return list
}

function modelsFor(usage, providerId) {
  const p = props.providers.find(x => x.id === providerId)
  if (!p) return []
  const list = usage === 'VISION' ? (p.visionModelList || []) : (p.modelList || [])
  return list.filter(m => m && m !== p.defaultModel)
}

function defaultModelLabel(usage, providerId) {
  const p = props.providers.find(x => x.id === providerId)
  if (!p) return '通道默认模型'
  if (usage === 'VISION' && !(p.visionModelList || []).includes(p.defaultModel)) return '请选择支持图片输入的模型'
  return '通道默认模型' + (p.defaultModel ? '（' + p.defaultModel + '）' : '')
}

function fill(row) {
  if (!draft[row.usage]) return
  Object.assign(draft[row.usage], {
    providerId: row.providerId || '',
    model: row.model || '',
    fallbackProviderId: row.fallbackProviderId || '',
    fallbackModel: row.fallbackModel || ''
  })
}

function dirty(row) {
  const d = draft[row.usage]
  if (!d) return false
  return (d.providerId || '') !== (row.providerId || '')
    || (d.model || '') !== (row.model || '')
    || (d.fallbackProviderId || '') !== (row.fallbackProviderId || '')
    || (d.fallbackModel || '') !== (row.fallbackModel || '')
}

async function load() {
  const res = await http.get('/api/model-gateway/usage-defaults')
  if (!res.success) return
  rows.value = res.data || []
  rows.value.forEach(fill)
}

async function save(row) {
  const d = draft[row.usage]
  saving.value = row.usage
  const res = await http.put(`/api/model-gateway/usage-defaults/${row.usage}`, {
    providerId: d.providerId || null,
    model: d.model || null,
    fallbackProviderId: d.providerId ? (d.fallbackProviderId || null) : null,
    fallbackModel: d.fallbackProviderId ? (d.fallbackModel || null) : null
  })
  saving.value = ''
  if (!res.success) {
    showToast(res.message || '保存失败', 'error')
    return
  }
  showToast(`「${row.label}」默认模型已保存`, 'success')
  await load()
  emit('saved', row.usage)
}

function formatTime(t) {
  if (!t) return ''
  return String(t).replace('T', ' ').slice(0, 16)
}

watch(() => props.reloadKey, load, { immediate: true })
</script>

<style scoped>
.gud-card { margin-top: 12px; }
.gud-table-wrap { overflow-x: auto; }
.gud-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.gud-table th { text-align: left; padding: 6px 8px; font-weight: 600; font-size: 12px; color: var(--text-muted); border-bottom: 1px solid var(--border-color); white-space: nowrap; }
.gud-table td { padding: 8px; vertical-align: top; border-bottom: 1px solid var(--border-color); color: var(--text-primary); }
.gud-table tr.is-bad td { background: rgba(244, 63, 94, 0.05); }
.gud-table select { width: 100%; min-width: 140px; padding: 4px 6px; font-size: 12px; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 6px; }
.gud-usage { min-width: 150px; }
.gud-usage strong { display: block; }
.gud-sub { display: block; font-size: 11px; color: var(--text-muted); line-height: 1.5; }
.gud-pair { display: flex; flex-direction: column; gap: 4px; }
.gud-effective { min-width: 200px; line-height: 1.6; }
.gud-source { display: block; font-size: 11px; color: var(--text-secondary); }
.gud-tag { display: inline-block; margin-left: 6px; padding: 0 6px; font-size: 11px; border-radius: 8px; }
.gud-tag.is-local { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.gud-tag.is-cloud { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.gud-msg { display: block; font-size: 11px; }
.gud-msg.is-bad { color: var(--accent-rose); }
.gud-msg.is-warn { color: var(--accent-amber); }
.gud-actions { white-space: nowrap; text-align: right; }
.gud-save { padding: 4px 10px; font-size: 12px; }
.gud-hint { margin: 8px 0 0; font-size: 12px; color: var(--text-muted); line-height: 1.6; }
</style>
