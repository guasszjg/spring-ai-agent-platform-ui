<template>
  <div class="gateway-section-content">
    <GatewayActiveCard
      icon="fa-solid fa-file-image"
      :primary-label="$t('e001')"
      :primary="activeOcr ? { name: activeOcr.name, model: activeOcr.modelName || '', meta: [ocrProviderLabel(activeOcr.provider), activeOcr.endpoint, $t('m1381') + (activeOcr.timeoutSeconds || 30) + $t('m1382')] } : null"
      :fallback="fallbackOcr ? { name: fallbackOcr.name, model: fallbackOcr.modelName || ocrProviderLabel(fallbackOcr.provider) } : null"
      :empty-text="$t('m1383')"
      :busy="fallbackBusy"
      @clear-fallback="clearFallback"
    >
      <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="refresh">
        <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
      </button>
      <button class="btn-create-agent" @click="openCreateOcr">
        <i class="fa-solid fa-plus"></i><span>{{ $t('m1384') }}</span>
      </button>
    </GatewayActiveCard>

    <div class="gw-list-toolbar">
      <div class="gw-list-title">{{ $t('m1385') }} <span class="gw-list-badge">{{ ocrs.length }}</span></div>
    </div>
    <div class="table-view-card gateway-table-card">
      <table class="agent-table">
        <thead>
          <tr>
            <th style="min-width: 200px;">{{ $t('m1386') }}</th>
            <th style="min-width: 220px;">{{ $t('m1387') }}</th>
            <th style="min-width: 120px;">{{ $t('m0571') }}</th>
            <th style="min-width: 100px;">{{ $t('m1084') }}</th>
            <th style="min-width: 120px;">{{ $t('m1085') }}</th>
            <th style="min-width: 180px; text-align:right;">{{ $t('m0495') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!ocrs.length">
            <td colspan="6" style="text-align:center; padding: 40px; color: var(--text-muted);">
              <i class="fa-solid fa-eye" style="font-size: 28px; margin-bottom: 8px; display:block; opacity:0.4;"></i>
              {{ $t('m1388') }}
            </td>
          </tr>
          <tr v-for="item in pagedOcrs" :key="item.id">
            <td>
              <div class="table-agent-meta">
                <div class="table-agent-avatar" style="font-size: 16px;"><i class="fa-solid fa-eye"></i></div>
                <div>
                  <div class="table-agent-title">{{ item.name }}</div>
                  <div class="table-agent-code">
                    <span class="spec-badge" style="padding: 1px 5px;">{{ ocrProviderLabel(item.provider) }}</span>
                    <span v-if="item.apiKeyMasked" class="gateway-key-mask" style="margin-left: 4px;">{{ item.apiKeyMasked }}</span>
                  </div>
                </div>
              </div>
            </td>
            <td>
              <code class="gateway-key-mask" :title="item.endpoint">{{ item.endpoint }}</code>
            </td>
            <td>
              <span class="hero-model-code" style="font-size: 12px;">{{ item.modelName || '—' }}</span>
            </td>
            <td>
              <div class="badge-status" :class="item.lastProbeStatus === 'SUCCESS' ? 'badge-success' : (item.lastProbeStatus === 'FAILED' ? 'badge-danger' : 'badge-warning')">
                <span class="status-dot"></span>
                <span>{{ item.lastProbeStatus === 'SUCCESS' ? $t('m1088') : (item.lastProbeStatus === 'FAILED' ? $t('m0323') : $t('m1089')) }}</span>
              </div>
            </td>
            <td>
              <span v-if="item.isActive" class="active-badge-tag"><i class="fa-solid fa-circle-check"></i> {{ $t('m1090') }}</span>
              <span v-else-if="item.isFallback" class="active-badge-tag gw-fallback-tag"><i class="fa-solid fa-life-ring"></i> {{ $t('m1076') }}</span>
              <button v-if="!item.isActive && !item.isFallback && item.lastProbeStatus === 'SUCCESS' && activeOcr" class="gw-fallback-link"
                      :disabled="fallbackBusy" :title="$t('m1389')" @click="setFallback(item)">{{ $t('m1390') }}</button>
              <button v-if="!item.isActive" class="btn-activate-action" :title="$t('m1391')" @click="activateOcr(item)">
                <i class="fa-solid fa-bolt"></i> {{ $t('m1092') }}
              </button>
            </td>
            <td style="text-align:right;">
              <div class="agent-actions" style="justify-content:flex-end;">
                <button
                  class="btn-card-action btn-action-icon"
                  :class="{
                    'probe-btn-success': item.lastProbeStatus === 'SUCCESS',
                    'probe-btn-fail': item.lastProbeStatus === 'FAILED'
                  }"
                  :title="item.lastProbeMessage || $t('m1159')"
                  :disabled="probingOcr === item.id"
                  @click="probeOcr(item)"
                >
                  <i :class="probingOcr === item.id ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-plug-circle-check'"></i>
                </button>
                <button class="btn-card-action btn-action-icon" :title="$t('m1094')" @click="openEditOcr(item)">
                  <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button class="btn-card-action btn-action-icon btn-action-danger" :title="$t('m1160')" @click="removeOcr(item)">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      v-model:page="ocrPage"
      v-model:page-size="ocrPageSize"
      :total="ocrTotal"
      :total-pages="ocrTotalPages"
      :size-options="ocrSizeOptions"
      :unit="$t('m1392')"
    />

    <!-- MODAL: OCR 引擎配置 -->
    <div class="modal-backdrop" :class="{ open: ocrModalOpen }">
      <div class="modal-dialog gw-modal gw-modal-md">
        <div class="modal-header">
          <h3>{{ ocrForm.id ? $t('m1393') : $t('m1394') }}</h3>
          <button class="btn-modal-close" @click="ocrModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="saveOcr">
          <div class="modal-body gw-modal-body">
            <div class="gw-cols">
            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1099') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1395') }}</label>
              <div class="preset-pill-group">
                <button type="button" class="preset-pill" @click="applyOcrPreset('paddle')">{{ $t('m1396') }}</button>
                <button type="button" class="preset-pill" @click="applyOcrPreset('qwen')">{{ $t('m1397') }}</button>
                <button type="button" class="preset-pill" @click="applyOcrPreset('openai')">OpenAI GPT-4o</button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1171') }}</label>
              <input v-model="ocrForm.name" class="form-control-styled" :placeholder="$t('m1398')" required>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">{{ $t('m1399') }}</label>
                <select v-model="ocrForm.provider" class="form-control-styled">
                  <option value="LOCAL_PADDLE_OCR">{{ $t('m1400') }}</option>
                  <option value="ONLINE_API">{{ $t('m1401') }}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">{{ $t('m1402') }}</label>
                <input v-model.number="ocrForm.timeoutSeconds" type="number" min="5" class="form-control-styled">
              </div>
            </div>

            <label class="gateway-enable-row">
              <input v-model="ocrForm.isActive" type="checkbox">
              <span>{{ $t('m1403') }}</span>
            </label>
            </section>

            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1105') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1404') }}</label>
              <input v-model="ocrForm.endpoint" class="form-control-styled" :placeholder="$t('m1405')" required>
              <p class="gateway-field-hint">{{ $t('m1406') }} <code>/chat/completions</code>。</p>
            </div>

            <div v-if="ocrForm.provider === 'ONLINE_API'" class="form-group">
              <label class="form-label">API Key</label>
              <div v-if="ocrForm.apiKeyMasked" class="gateway-saved-key">
                <span>{{ $t('m1110') }}</span>
                <code>{{ ocrForm.apiKeyMasked }}</code>
                <em>{{ $t('m1197') }}</em>
              </div>
              <input
                v-model="ocrForm.apiKey"
                type="password"
                class="form-control-styled"
                autocomplete="new-password"
                :placeholder="ocrForm.apiKeyMasked ? $t('m1198') : 'sk-...'"
                :required="!ocrForm.id"
              >
            </div>

            <div v-if="ocrForm.provider === 'ONLINE_API'" class="form-group">
              <label class="form-label">{{ $t('m1407') }}</label>
              <input v-model="ocrForm.modelName" class="form-control-styled" :placeholder="$t('m1408')">
            </div>
            </section>
            </div>
          </div>
          <div class="modal-footer gw-modal-footer">
            <div v-if="ocrTestResult" class="gateway-test-result gw-test-status" :class="ocrTestResult.success ? 'is-ok' : 'is-fail'" :title="ocrTestResult.message">
              <i :class="ocrTestResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation'"></i>
              <span>{{ ocrTestResult.message }}</span>
            </div>
            <span v-else class="gw-test-status gw-test-idle">{{ $t('m1115') }}</span>
            <button type="button" class="btn-secondary" @click="ocrModalOpen = false">{{ $t('m0175') }}</button>
            <button
              type="button"
              class="btn-secondary gateway-test-btn"
              :class="{
                'test-btn-success': ocrTestResult && ocrTestResult.success,
                'test-btn-fail': ocrTestResult && !ocrTestResult.success
              }"
              :disabled="testingOcr"
              @click="testOcrInModal"
            >
              <i :class="testingOcr ? 'fa-solid fa-spinner fa-spin' : (ocrTestResult ? (ocrTestResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark') : 'fa-solid fa-plug-circle-check')"></i>
              <span>{{ testingOcr ? $t('m1116') : (ocrTestResult ? (ocrTestResult.success ? $t('m1117') : $t('m1118')) : $t('m1119')) }}</span>
            </button>
            <button type="submit" class="btn-create-agent" :disabled="savingOcr">
              {{ savingOcr ? $t('m0524') : $t('m1209') }}
            </button>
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

// OCR 引擎配置：列表、增改删、激活与连通性测试
const ocrs = ref([])
const {
  page: ocrPage,
  pageSize: ocrPageSize,
  sizeOptions: ocrSizeOptions,
  total: ocrTotal,
  totalPages: ocrTotalPages,
  pagedItems: pagedOcrs
} = useClientPagination(ocrs, { storageKey: 'gatewayOcrPageSize', defaultSize: 10 })
const ocrModalOpen = ref(false)
const savingOcr = ref(false)
const probingOcr = ref('')
const testingOcr = ref(false)
const ocrTestResult = ref(null)
const ocrForm = reactive({
  id: '',
  name: '',
  provider: 'LOCAL_PADDLE_OCR',
  endpoint: 'http://localhost:8866/predict/ocr_system',
  apiKey: '',
  apiKeyMasked: '',
  modelName: '',
  timeoutSeconds: 30,
  isActive: true,
  enabled: true
})
const activeOcr = computed(() => ocrs.value.find((item) => item.isActive))
const fallbackOcr = computed(() => ocrs.value.find((item) => item.isFallback && !item.isActive))
const fallbackBusy = ref(false)

async function setFallback(item) {
  fallbackBusy.value = true
  const res = await http.post(`/api/model-gateway/ocr/${item.id}/fallback`)
  fallbackBusy.value = false
  showToast(res.success ? t('m1409', { p0: item.name }) : (res.message || t('m1221')), res.success ? 'success' : 'error')
  if (res.success) await loadOcrs()
}

async function clearFallback() {
  fallbackBusy.value = true
  const res = await http.delete('/api/model-gateway/ocr/fallback')
  fallbackBusy.value = false
  showToast(res.success ? t('m1410') : (res.message || t('m0946')), res.success ? 'success' : 'error')
  if (res.success) await loadOcrs()
}

function ocrProviderLabel(provider) {
  const p = (provider || '').toUpperCase()
  if (p.includes('ONLINE') || p.includes('CLOUD')) return t('m1411')
  return t('m1396')
}

function applyOcrPreset(kind) {
  if (kind === 'paddle') {
    ocrForm.provider = 'LOCAL_PADDLE_OCR'
    ocrForm.name = t('m1396')
    ocrForm.endpoint = 'http://localhost:8866/predict/ocr_system'
    ocrForm.modelName = ''
    ocrForm.timeoutSeconds = 30
  } else if (kind === 'qwen') {
    ocrForm.provider = 'ONLINE_API'
    ocrForm.name = t('m1412')
    ocrForm.endpoint = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'
    ocrForm.modelName = 'qwen-vl-plus'
    ocrForm.timeoutSeconds = 60
  } else {
    ocrForm.provider = 'ONLINE_API'
    ocrForm.name = 'OpenAI GPT-4o OCR'
    ocrForm.endpoint = 'https://api.openai.com/v1/chat/completions'
    ocrForm.modelName = 'gpt-4o-mini'
    ocrForm.timeoutSeconds = 60
  }
  ocrTestResult.value = null
}

function openCreateOcr() {
  Object.assign(ocrForm, {
    id: '',
    name: '本地 PaddleOCR',
    provider: 'LOCAL_PADDLE_OCR',
    endpoint: 'http://localhost:8866/predict/ocr_system',
    apiKey: '',
    apiKeyMasked: '',
    modelName: '',
    timeoutSeconds: 30,
    isActive: ocrs.value.length === 0,
    enabled: true
  })
  ocrTestResult.value = null
  ocrModalOpen.value = true
}

function openEditOcr(item) {
  Object.assign(ocrForm, {
    id: item.id,
    name: item.name,
    provider: item.provider || 'LOCAL_PADDLE_OCR',
    endpoint: item.endpoint || '',
    apiKey: '',
    apiKeyMasked: item.apiKeyMasked || '',
    modelName: item.modelName || '',
    timeoutSeconds: item.timeoutSeconds || 30,
    isActive: item.isActive,
    enabled: item.enabled
  })
  ocrTestResult.value = null
  ocrModalOpen.value = true
}

async function testOcrInModal() {
  if (!ocrForm.endpoint.trim()) {
    showToast(t('m1413'), 'error')
    return
  }
  if (ocrForm.provider === 'ONLINE_API' && !ocrForm.id && !ocrForm.apiKey.trim()) {
    showToast(t('m1414'), 'error')
    return
  }
  testingOcr.value = true
  ocrTestResult.value = null
  const res = await http.post('/api/model-gateway/ocr/test-connection', {
    id: ocrForm.id || undefined,
    provider: ocrForm.provider,
    endpoint: ocrForm.endpoint.trim(),
    apiKey: ocrForm.apiKey.trim(),
    modelName: ocrForm.modelName.trim(),
    timeoutSeconds: ocrForm.timeoutSeconds
  })
  testingOcr.value = false
  ocrTestResult.value = {
    success: !!res.success,
    message: res.message || (res.success ? t('m1124') : t('m1125'))
  }
  if (res.success) {
    showToast(res.message || t('m1415'), 'success')
  } else {
    showToast(res.message || t('m1125'), 'error')
  }
}

async function loadOcrs() {
  const res = await http.get('/api/model-gateway/ocr')
  if (res.success) {
    ocrs.value = res.data || []
  }
}

async function saveOcr() {
  if (savingOcr.value) return
  if (!ocrForm.name.trim() || !ocrForm.endpoint.trim()) {
    showToast(t('m1416'), 'error')
    return
  }
  if (ocrForm.provider === 'ONLINE_API' && !ocrForm.id && !ocrForm.apiKey.trim()) {
    showToast(t('m1417'), 'error')
    return
  }
  savingOcr.value = true
  const payload = {
    name: ocrForm.name.trim(),
    provider: ocrForm.provider,
    endpoint: ocrForm.endpoint.trim(),
    apiKey: ocrForm.apiKey.trim(),
    modelName: ocrForm.modelName.trim(),
    timeoutSeconds: ocrForm.timeoutSeconds,
    isActive: ocrForm.isActive,
    enabled: true
  }
  const res = ocrForm.id
    ? await http.put(`/api/model-gateway/ocr/${ocrForm.id}`, payload)
    : await http.post('/api/model-gateway/ocr', payload)
  savingOcr.value = false
  if (res.success) {
    showToast(res.message || t('m1418'), 'success')
    ocrModalOpen.value = false
    await loadOcrs()
  } else {
    showToast(res.message || t('m0181'), 'error')
  }
}

async function activateOcr(item) {
  const res = await http.post(`/api/model-gateway/ocr/${item.id}/activate`)
  if (res.success) {
    showToast(t('m1419', { p0: item.name }), 'success')
    await loadOcrs()
  } else {
    showToast(res.message || t('m1131'), 'error')
  }
}

async function removeOcr(item) {
  if (!await confirmDialog(t('m1420', { p0: item.name }))) return
  const res = await http.delete(`/api/model-gateway/ocr/${item.id}`)
  if (res.success) {
    showToast(t('m1421'), 'success')
    await loadOcrs()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

async function probeOcr(item) {
  probingOcr.value = item.id
  const res = await http.post(`/api/model-gateway/ocr/${item.id}/probe`)
  probingOcr.value = ''
  if (res.success) {
    showToast(res.message || t('m1422'), 'success')
  } else {
    showToast(res.message || t('m1125'), 'error')
  }
  await loadOcrs()
}

// ==========================================
// 刷新与状态上报（侧边栏子菜单的状态点）
// ==========================================
const loading = ref(false)

async function refresh() {
  loading.value = true
  try {
    await loadOcrs()
  } catch (err) {
    console.error('刷新失败:', err)
  } finally {
    loading.value = false
  }
}

const status = computed(() => {
  const a = activeOcr.value
  if (!a) return { state: 'off', text: t('m1423') }
  if (a.lastProbeStatus === 'FAILED') return { state: 'warn', text: a.name + t('m1135') }
  return { state: 'ok', text: t('m1227') + a.name }
})

watch(status, (value) => emit('status', value), { immediate: true })

async function applyAssistantUiEffect(effect) {
  if (ocrModalOpen.value) return false
  await refresh()
  if (effect.operation === 'gateway_create') openCreateOcr()
  else if (effect.operation === 'gateway_edit') {
    const item = findAssistantResource(ocrs.value, effect.resourceRef)
    if (!item) return false
    openEditOcr(item)
  } else return false
  fillAssistantDraft(ocrForm, effect.formData, ["name", "modelName", "timeoutMs"])
  return true
}

defineExpose({ refresh, applyAssistantUiEffect })

onMounted(refresh)
</script>

<style scoped src="../../assets/gateway.css"></style>
