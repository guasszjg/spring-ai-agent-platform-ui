<template>
  <div class="gateway-section-content">
    <GatewayActiveCard
      icon="fa-solid fa-arrows-spin"
      :primary-label="$t('e001')"
      :primary="activeConfig ? { name: activeConfig.name, model: activeConfig.modelName, meta: [activeConfig.baseUrl] } : null"
      :fallback="fallbackConfig ? { name: fallbackConfig.name, model: fallbackConfig.modelName } : null"
      :empty-text="$t('m1427')"
      :busy="fallbackBusy"
      @clear-fallback="clearFallback"
    >
      <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="refresh">
        <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
      </button>
      <button class="btn-create-agent" @click="openCreate">
        <i class="fa-solid fa-plus"></i><span>{{ $t('m1428') }}</span>
      </button>
    </GatewayActiveCard>

    <div class="gw-list-toolbar">
      <div class="gw-list-title">{{ $t('m1429') }} <span class="gw-list-badge">{{ configs.length }}</span></div>
    </div>
    <div class="table-view-card gateway-table-card">
      <table class="agent-table">
        <thead>
          <tr>
            <th style="min-width: 200px;">{{ $t('m1430') }}</th>
            <th style="min-width: 240px;">{{ $t('m1387') }}</th>
            <th style="min-width: 150px;">{{ $t('m1431') }}</th>
            <th style="min-width: 100px;">{{ $t('m1084') }}</th>
            <th style="min-width: 120px;">{{ $t('m1085') }}</th>
            <th style="min-width: 180px; text-align:right;">{{ $t('m0495') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!configs.length">
            <td colspan="6" style="text-align:center; padding: 40px; color: var(--text-muted);">
              <i class="fa-solid fa-arrows-spin" style="font-size: 28px; margin-bottom: 8px; display:block; opacity:0.4;"></i>
              {{ $t('m1432') }}
            </td>
          </tr>
          <tr v-for="c in pagedConfigs" :key="c.id">
            <td>
              <div class="table-agent-meta">
                <div class="table-agent-avatar" style="font-size: 16px;"><i class="fa-solid fa-arrows-spin"></i></div>
                <div>
                  <div class="table-agent-title">{{ c.name }}</div>
                  <div v-if="c.apiKeyMasked" class="table-agent-code">
                    <span class="gateway-key-mask">{{ c.apiKeyMasked }}</span>
                  </div>
                </div>
              </div>
            </td>
            <td><code class="gateway-key-mask" :title="c.baseUrl">{{ c.baseUrl }}</code></td>
            <td><span class="hero-model-code" style="font-size: 12px;">{{ c.modelName }}</span></td>
            <td>
              <div class="badge-status" :class="c.lastProbeStatus === 'SUCCESS' ? 'badge-success' : (c.lastProbeStatus === 'FAILED' ? 'badge-danger' : 'badge-warning')">
                <span class="status-dot"></span>
                <span>{{ c.lastProbeStatus === 'SUCCESS' ? $t('m1088') : (c.lastProbeStatus === 'FAILED' ? $t('m0323') : $t('m1089')) }}</span>
              </div>
            </td>
            <td>
              <span v-if="c.isActive" class="active-badge-tag"><i class="fa-solid fa-circle-check"></i> {{ $t('m1090') }}</span>
              <span v-else-if="c.isFallback" class="active-badge-tag gw-fallback-tag"><i class="fa-solid fa-life-ring"></i> {{ $t('m1076') }}</span>
              <button v-if="!c.isActive && !c.isFallback && c.lastProbeStatus === 'SUCCESS' && activeConfig" class="gw-fallback-link"
                      :disabled="fallbackBusy" :title="$t('m1433')" @click="setFallback(c)">{{ $t('m1390') }}</button>
              <button v-if="!c.isActive" class="btn-activate-action" :title="$t('m1434')" @click="activate(c)">
                <i class="fa-solid fa-bolt"></i> {{ $t('m1092') }}
              </button>
            </td>
            <td style="text-align:right;">
              <div class="agent-actions" style="justify-content:flex-end;">
                <button
                  class="btn-card-action btn-action-icon"
                  :class="{ 'probe-btn-success': c.lastProbeStatus === 'SUCCESS', 'probe-btn-fail': c.lastProbeStatus === 'FAILED' }"
                  :title="c.lastProbeMessage || $t('m1159')"
                  :disabled="probing === c.id"
                  @click="probe(c)"
                >
                  <i :class="probing === c.id ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-plug-circle-check'"></i>
                </button>
                <button class="btn-card-action btn-action-icon" :title="$t('m1094')" @click="openEdit(c)">
                  <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button class="btn-card-action btn-action-icon btn-action-danger" :title="$t('m1160')" @click="remove(c)">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      v-model:page="rerankPage"
      v-model:page-size="rerankPageSize"
      :total="rerankTotal"
      :total-pages="rerankTotalPages"
      :size-options="rerankSizeOptions"
      :unit="$t('m1435')"
    />

    <div class="modal-backdrop" :class="{ open: modalOpen }">
      <div class="modal-dialog gw-modal gw-modal-md">
        <div class="modal-header">
          <h3>{{ form.id ? $t('m1436') : $t('m1428') }}</h3>
          <button class="btn-modal-close" @click="modalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="save">
          <div class="modal-body gw-modal-body">
            <div class="gw-cols">
            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1099') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1437') }}</label>
              <div class="preset-pill-group">
                <button v-for="p in PRESETS" :key="p.modelName" type="button" class="preset-pill" @click="applyPreset(p)">{{ p.label }}</button>
              </div>
              <p class="gateway-field-hint">{{ $t('m1438') }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1171') }}</label>
              <input v-model="form.name" class="form-control-styled" :placeholder="$t('m1439')" required>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1440') }}</label>
              <input v-model="form.modelName" class="form-control-styled" :placeholder="$t('m1441')" required @input="testResult = null">
            </div>

            <label class="gateway-enable-row">
              <input v-model="form.isActive" type="checkbox">
              <span>{{ $t('m1442') }}</span>
            </label>
            </section>

            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1105') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1404') }}</label>
              <input v-model="form.baseUrl" class="form-control-styled" :placeholder="$t('m1443')" required @input="testResult = null">
              <p class="gateway-field-hint">
                {{ $t('m1444') }} <code>rerank</code> {{ $t('m1445') }} <code>reranks</code> {{ $t('m1446') }} <code>/rerank</code>{{ $t('m1447') }}<code>{{ endpointPreview }}</code>
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1196') }}</label>
              <div v-if="form.apiKeyMasked" class="gateway-saved-key">
                <span>{{ $t('m1110') }}</span>
                <code>{{ form.apiKeyMasked }}</code>
                <em>{{ $t('m1197') }}</em>
              </div>
              <input
                v-model="form.apiKey"
                type="password"
                class="form-control-styled"
                autocomplete="new-password"
                :placeholder="form.apiKeyMasked ? $t('m1198') : $t('m1448')"
                @input="testResult = null"
              >
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1200') }}</label>
              <div v-for="(h, i) in form.headers" :key="i" class="emb-header-row">
                <input v-model="h.name" class="form-control-styled" :placeholder="$t('m1201')" autocomplete="off" @input="testResult = null">
                <input
                  v-model="h.value"
                  type="password"
                  class="form-control-styled"
                  autocomplete="new-password"
                  :placeholder="h.saved ? $t('m1202') : $t('m1203')"
                  @input="testResult = null"
                >
                <button type="button" class="btn-icon-plain" :title="$t('m0327')" @click="form.headers.splice(i, 1)">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
              <button type="button" class="btn-link-add" :disabled="form.headers.length >= 10" @click="form.headers.push({ name: '', value: '', saved: false })">
                <i class="fa-solid fa-plus"></i> {{ $t('m1204') }}
              </button>
            </div>
            </section>
            </div>
          </div>
          <div class="modal-footer gw-modal-footer">
            <div v-if="testResult" class="gateway-test-result gw-test-status" :class="testResult.success ? 'is-ok' : 'is-fail'" :title="testResult.message">
              <i :class="testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation'"></i>
              <span>{{ testResult.message }}</span>
            </div>
            <span v-else class="gw-test-status gw-test-idle">{{ $t('m1115') }}</span>
            <button type="button" class="btn-secondary" @click="modalOpen = false">{{ $t('m0175') }}</button>
            <button
              type="button"
              class="btn-secondary gateway-test-btn"
              :class="{ 'test-btn-success': testResult && testResult.success, 'test-btn-fail': testResult && !testResult.success }"
              :disabled="testing"
              @click="testInModal"
            >
              <i :class="testing ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-plug-circle-check'"></i>
              <span>{{ testing ? $t('m1116') : (testResult ? (testResult.success ? $t('m1117') : $t('m1118')) : $t('m1119')) }}</span>
            </button>
            <button type="submit" class="btn-create-agent" :disabled="saving">{{ saving ? $t('m0524') : $t('m1209') }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../../i18n'
import { confirmDialog } from '../../composables/useConfirm'
import { findAssistantResource, fillAssistantDraft } from '../../composables/useAssistantUiBridge'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../../api/http'
import { useToast } from '../../composables/useToast'
import { useClientPagination } from '../../composables/useClientPagination'
import GatewayPagination from './GatewayPagination.vue'
import GatewayActiveCard from './GatewayActiveCard.vue'

const emit = defineEmits(['status'])
const { showToast } = useToast()

const PRESETS = [
  { get label() { return t('m1449') }, get name() { return t('m1449') }, baseUrl: 'https://dashscope.aliyuncs.com/compatible-api/v1/reranks', modelName: 'qwen3-rerank' },
  { get label() { return t('m1450') }, get name() { return t('m1450') }, baseUrl: 'https://api.siliconflow.cn/v1/rerank', modelName: 'BAAI/bge-reranker-v2-m3' },
  { get label() { return t('m1451') }, get name() { return t('m1451') }, baseUrl: 'https://open.bigmodel.cn/api/paas/v4/rerank', modelName: 'rerank' },
  { label: 'Jina reranker', name: 'Jina reranker-v2', baseUrl: 'https://api.jina.ai/v1/rerank', modelName: 'jina-reranker-v2-base-multilingual' }
]

const configs = ref([])
const {
  page: rerankPage,
  pageSize: rerankPageSize,
  sizeOptions: rerankSizeOptions,
  total: rerankTotal,
  totalPages: rerankTotalPages,
  pagedItems: pagedConfigs
} = useClientPagination(configs, { storageKey: 'gatewayRerankPageSize', defaultSize: 10 })
const loading = ref(false)
const modalOpen = ref(false)
const saving = ref(false)
const testing = ref(false)
const probing = ref('')
const testResult = ref(null)
const form = reactive({ id: '', name: '', baseUrl: '', apiKey: '', apiKeyMasked: '', modelName: '', isActive: false, headers: [] })

const activeConfig = computed(() => configs.value.find((c) => c.isActive))
const fallbackConfig = computed(() => configs.value.find((c) => c.isFallback && !c.isActive))
const fallbackBusy = ref(false)

async function setFallback(item) {
  fallbackBusy.value = true
  const res = await http.post(`/api/model-gateway/reranks/${item.id}/fallback`)
  fallbackBusy.value = false
  showToast(res.success ? t('m1409', { p0: item.name }) : (res.message || t('m1221')), res.success ? 'success' : 'error')
  if (res.success) await load()
}

async function clearFallback() {
  fallbackBusy.value = true
  const res = await http.delete('/api/model-gateway/reranks/fallback')
  fallbackBusy.value = false
  showToast(res.success ? t('m1410') : (res.message || t('m0946')), res.success ? 'success' : 'error')
  if (res.success) await load()
}

// 与后端 RerankConfigService.resolveEndpoint 一致
const endpointPreview = computed(() => {
  const url = (form.baseUrl || '').trim().replace(/\/+$/, '')
  if (!url) return t('m1452')
  const path = url.split('?')[0]
  const last = path.substring(path.lastIndexOf('/') + 1).toLowerCase()
  return last.endsWith('rerank') || last.endsWith('reranks') ? url : url + '/rerank'
})

function headersPayload() {
  return form.headers
    .filter((h) => h.name.trim() || h.value.trim())
    .map((h) => ({ name: h.name.trim(), value: h.value.trim() }))
}

function applyPreset(preset) {
  form.name = preset.name
  form.baseUrl = preset.baseUrl
  form.modelName = preset.modelName
  testResult.value = null
}

function openCreate() {
  Object.assign(form, { id: '', name: '', baseUrl: '', apiKey: '', apiKeyMasked: '', modelName: '', isActive: !activeConfig.value, headers: [] })
  testResult.value = null
  modalOpen.value = true
}

function openEdit(item) {
  Object.assign(form, {
    id: item.id,
    name: item.name,
    baseUrl: item.baseUrl,
    apiKey: '',
    apiKeyMasked: item.apiKeyMasked || '',
    modelName: item.modelName,
    isActive: item.isActive,
    headers: (item.customHeaderNames || []).map((name) => ({ name, value: '', saved: true }))
  })
  testResult.value = null
  modalOpen.value = true
}

async function testInModal() {
  if (!form.baseUrl.trim() || !form.modelName.trim()) {
    showToast(t('m1453'), 'error')
    return
  }
  testing.value = true
  testResult.value = null
  const res = await http.post('/api/model-gateway/reranks/test-connection', {
    id: form.id || undefined,
    baseUrl: form.baseUrl.trim(),
    apiKey: form.apiKey.trim(),
    modelName: form.modelName.trim(),
    customHeaders: headersPayload()
  })
  testing.value = false
  testResult.value = { success: !!res.success, message: res.message || (res.success ? t('m1124') : t('m1125')) }
}

async function save() {
  if (saving.value) return
  saving.value = true
  const payload = {
    name: form.name.trim(),
    baseUrl: form.baseUrl.trim(),
    apiKey: form.apiKey.trim(),
    modelName: form.modelName.trim(),
    isActive: form.isActive,
    customHeaders: headersPayload()
  }
  const res = form.id
    ? await http.put(`/api/model-gateway/reranks/${form.id}`, payload)
    : await http.post('/api/model-gateway/reranks', payload)
  saving.value = false
  if (res.success) {
    showToast(res.message || t('m1454'), 'success')
    modalOpen.value = false
    await load()
  } else {
    showToast(res.message || t('m0181'), 'error')
  }
}

async function activate(item) {
  const res = await http.post(`/api/model-gateway/reranks/${item.id}/activate`)
  if (res.success) {
    showToast(t('m1455', { p0: item.name }), 'success')
    await load()
  } else {
    showToast(res.message || t('m1221'), 'error')
  }
}

async function remove(item) {
  const warning = item.isActive ? t('m1456') : ''
  if (!await confirmDialog(t('m1457', { p0: warning, p1: item.name }))) return
  const res = await http.delete(`/api/model-gateway/reranks/${item.id}`)
  if (res.success) {
    showToast(t('m1225'), 'success')
    await load()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

async function probe(item) {
  probing.value = item.id
  const res = await http.post(`/api/model-gateway/reranks/${item.id}/probe`)
  probing.value = ''
  showToast(res.message || (res.success ? t('m1124') : t('m1125')), res.success ? 'success' : 'error')
  await load()
}

async function load() {
  const res = await http.get('/api/model-gateway/reranks')
  if (res.success) {
    configs.value = res.data || []
  }
}

async function refresh() {
  loading.value = true
  try {
    await load()
  } catch (err) {
    console.error('刷新失败:', err)
  } finally {
    loading.value = false
  }
}

const status = computed(() => {
  const a = activeConfig.value
  if (!a) return { state: 'idle', text: t('m1458') }
  if (a.lastProbeStatus === 'FAILED') return { state: 'warn', text: a.modelName + t('m1135') }
  return { state: 'ok', text: t('m1227') + a.modelName }
})

watch(status, (value) => emit('status', value), { immediate: true })

async function applyAssistantUiEffect(effect) {
  if (modalOpen.value) return false
  await refresh()
  if (effect.operation === 'gateway_create') openCreate()
  else if (effect.operation === 'gateway_edit') {
    const item = findAssistantResource(configs.value, effect.resourceRef)
    if (!item) return false
    openEdit(item)
  } else return false
  fillAssistantDraft(form, effect.formData, ["name", "modelName"])
  return true
}

defineExpose({ refresh, applyAssistantUiEffect })

onMounted(refresh)
</script>

<style scoped src="../../assets/gateway.css"></style>
