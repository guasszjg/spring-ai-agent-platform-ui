<template>
  <div class="gateway-section-content">
    <GatewayActiveCard
      icon="fa-solid fa-book-atlas"
      :primary-label="$t('e001')"
      :primary="activeDify ? { name: activeDify.name, model: activeDify.baseUrl, meta: [activeDify.description || $t('m1078')] } : null"
      :fallback-enabled="false"
      :note="$t('e002')"
      :empty-text="$t('m1079')"
    >
      <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="refresh">
        <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
      </button>
      <button class="btn-create-agent" @click="openCreateDify">
        <i class="fa-solid fa-plus"></i><span>{{ $t('m1080') }}</span>
      </button>
    </GatewayActiveCard>

    <!-- Dify 实例列表 -->
    <div class="gw-list-toolbar">
      <div class="gw-list-title">{{ $t('m1081') }} <span class="gw-list-badge">{{ difys.length }}</span></div>
    </div>
    <div class="table-view-card gateway-table-card">
      <table class="agent-table">
        <thead>
          <tr>
            <th style="min-width: 180px;">{{ $t('m1082') }}</th>
            <th style="min-width: 220px;">{{ $t('m1083') }}</th>
            <th style="min-width: 180px;">Dataset API Key</th>
            <th style="min-width: 100px;">{{ $t('m1084') }}</th>
            <th style="min-width: 120px;">{{ $t('m1085') }}</th>
            <th style="min-width: 180px; text-align:right;">{{ $t('m0495') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!difys.length">
            <td colspan="6" style="text-align:center; padding: 40px; color: var(--text-muted);">
              <i class="fa-solid fa-book-atlas" style="font-size: 28px; margin-bottom: 8px; display:block; opacity:0.4;"></i>
              {{ $t('m1086') }}
            </td>
          </tr>
          <tr v-for="d in pagedDifys" :key="d.id">
            <td>
              <div class="table-agent-meta">
                <div class="table-agent-avatar" style="font-size: 16px; background: rgba(59, 130, 246, 0.1); color: var(--accent-blue);">
                  <i class="fa-solid fa-server"></i>
                </div>
                <div>
                  <div class="table-agent-title">{{ d.name }}</div>
                  <div class="table-agent-code">{{ d.description || $t('m1087') }}</div>
                </div>
              </div>
            </td>
            <td>
              <code class="gateway-key-mask" :title="d.baseUrl">{{ d.baseUrl }}</code>
            </td>
            <td>
              <code class="gateway-key-mask">{{ d.apiKeyMasked }}</code>
            </td>
            <td>
              <div class="badge-status" :class="d.lastProbeStatus === 'SUCCESS' ? 'badge-success' : (d.lastProbeStatus === 'FAILED' ? 'badge-danger' : 'badge-warning')">
                <span class="status-dot"></span>
                <span>{{ d.lastProbeStatus === 'SUCCESS' ? $t('m1088') : (d.lastProbeStatus === 'FAILED' ? $t('m0323') : $t('m1089')) }}</span>
              </div>
            </td>
            <td>
              <span v-if="d.isActive" class="active-badge-tag"><i class="fa-solid fa-circle-check"></i> {{ $t('m1090') }}</span>
              <button v-else class="btn-activate-action" :title="$t('m1091')" @click="activateDify(d)">
                <i class="fa-solid fa-bolt"></i> {{ $t('m1092') }}
              </button>
            </td>
            <td style="text-align:right;">
              <div class="agent-actions" style="justify-content:flex-end;">
                <button
                  class="btn-card-action btn-action-icon"
                  :class="{
                    'probe-btn-success': d.lastProbeStatus === 'SUCCESS',
                    'probe-btn-fail': d.lastProbeStatus === 'FAILED'
                  }"
                  :title="d.lastProbeMessage || $t('m1093')"
                  :disabled="probingDifyId === d.id"
                  @click="probeDify(d)"
                >
                  <i :class="probingDifyId === d.id ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-plug-circle-check'"></i>
                </button>
                <button class="btn-card-action btn-action-icon" :title="$t('m1094')" @click="openEditDify(d)">
                  <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button class="btn-card-action btn-action-icon btn-action-danger" :title="$t('m1095')" @click="removeDify(d)">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      v-model:page="difyPage"
      v-model:page-size="difyPageSize"
      :total="difyTotal"
      :total-pages="difyTotalPages"
      :size-options="difySizeOptions"
      :unit="$t('m1096')"
    />

    <!-- ======================================================== -->
    <!-- MODAL 3: Dify 知识库引擎实例配置弹窗                        -->
    <!-- ======================================================== -->
    <div class="modal-backdrop" :class="{ open: difyModalOpen }">
      <div class="modal-dialog gw-modal gw-modal-md">
        <div class="modal-header">
          <h3>{{ difyForm.id ? $t('m1097') : $t('m1098') }}</h3>
          <button class="btn-modal-close" @click="difyModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="saveDify">
          <div class="modal-body gw-modal-body">
            <div class="gw-cols">
            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1099') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1100') }}</label>
              <input v-model="difyForm.name" class="form-control-styled" :placeholder="$t('m1101')" required>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1102') }}</label>
              <input v-model="difyForm.description" class="form-control-styled" :placeholder="$t('m1103')">
            </div>

            <label class="gateway-enable-row">
              <input v-model="difyForm.isActive" type="checkbox">
              <span>{{ $t('m1104') }}</span>
            </label>
            </section>

            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1105') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1106') }}</label>
              <input v-model="difyForm.baseUrl" class="form-control-styled" :placeholder="$t('m1107')" required>
              <p class="gateway-field-hint">{{ $t('m1108') }} <code>/v1</code> {{ $t('m1109') }}</p>
            </div>

            <div class="form-group">
              <label class="form-label">Dify Dataset API Key *</label>
              <div v-if="difyForm.apiKeyMasked" class="gateway-saved-key">
                <span>{{ $t('m1110') }}</span>
                <code>{{ difyForm.apiKeyMasked }}</code>
                <em>{{ $t('m1111') }}</em>
              </div>
              <input
                v-model="difyForm.apiKey"
                type="password"
                class="form-control-styled"
                autocomplete="new-password"
                :placeholder="difyForm.apiKeyMasked ? $t('m1112') : 'dataset-xxxxxx'"
                :required="!difyForm.id"
              >
              <p class="gateway-field-hint">{{ $t('m1113') }} <code>dataset-</code> {{ $t('m1114') }}</p>
            </div>
            </section>
            </div>
          </div>
          <div class="modal-footer gw-modal-footer">
            <div v-if="difyTestResult" class="gateway-test-result gw-test-status" :class="difyTestResult.success ? 'is-ok' : 'is-fail'" :title="difyTestResult.message">
              <i :class="difyTestResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation'"></i>
              <span>{{ difyTestResult.message }}</span>
            </div>
            <span v-else class="gw-test-status gw-test-idle">{{ $t('m1115') }}</span>
            <button type="button" class="btn-secondary" @click="difyModalOpen = false">{{ $t('m0175') }}</button>
            <button
              type="button"
              class="btn-secondary gateway-test-btn"
              :class="{
                'test-btn-success': difyTestResult && difyTestResult.success,
                'test-btn-fail': difyTestResult && !difyTestResult.success
              }"
              :disabled="testingDify"
              @click="testDifyInModal"
            >
              <i :class="testingDify ? 'fa-solid fa-spinner fa-spin' : (difyTestResult ? (difyTestResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark') : 'fa-solid fa-plug-circle-check')"></i>
              <span>{{ testingDify ? $t('m1116') : (difyTestResult ? (difyTestResult.success ? $t('m1117') : $t('m1118')) : $t('m1119')) }}</span>
            </button>
            <button type="submit" class="btn-create-agent" :disabled="savingDify">
              {{ savingDify ? $t('m0524') : $t('m1120') }}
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

// ==========================================
// Dify 知识引擎实例：列表、增改删、激活与连通性测试
// ==========================================
const difys = ref([])
const {
  page: difyPage,
  pageSize: difyPageSize,
  sizeOptions: difySizeOptions,
  total: difyTotal,
  totalPages: difyTotalPages,
  pagedItems: pagedDifys
} = useClientPagination(difys, { storageKey: 'gatewayDifyPageSize', defaultSize: 10 })
const difyModalOpen = ref(false)
const savingDify = ref(false)
const probingDifyId = ref('')
const testingDify = ref(false)
const difyTestResult = ref(null)
const difyForm = reactive({
  id: '',
  name: '',
  baseUrl: '',
  apiKey: '',
  apiKeyMasked: '',
  description: '',
  isActive: true,
  enabled: true
})

const activeDify = computed(() => difys.value.find((d) => d.isActive))

function openCreateDify() {
  Object.assign(difyForm, {
    id: '',
    name: '自建 Dify 知识库实例',
    baseUrl: '',
    apiKey: '',
    apiKeyMasked: '',
    description: '知识库导入与召回专用实例',
    isActive: difys.value.length === 0,
    enabled: true
  })
  difyTestResult.value = null
  difyModalOpen.value = true
}

function openEditDify(item) {
  Object.assign(difyForm, {
    id: item.id,
    name: item.name,
    baseUrl: item.baseUrl,
    apiKey: '',
    apiKeyMasked: item.apiKeyMasked || '',
    description: item.description || '',
    isActive: item.isActive,
    enabled: item.enabled
  })
  difyTestResult.value = null
  difyModalOpen.value = true
}

async function testDifyInModal() {
  if (!difyForm.baseUrl.trim()) {
    showToast(t('m1122'), 'error')
    return
  }
  if (!difyForm.id && !difyForm.apiKey.trim()) {
    showToast(t('m1123'), 'error')
    return
  }
  testingDify.value = true
  difyTestResult.value = null
  const res = await http.post('/api/model-gateway/dify/test-connection', {
    id: difyForm.id || undefined,
    baseUrl: difyForm.baseUrl.trim(),
    apiKey: difyForm.apiKey.trim()
  })
  testingDify.value = false
  difyTestResult.value = {
    success: !!res.success,
    message: res.message || (res.success ? t('m1124') : t('m1125'))
  }
  if (res.success) {
    showToast(res.message || t('m1126'), 'success')
  } else {
    showToast(res.message || t('m1125'), 'error')
  }
}

async function loadDifys() {
  const res = await http.get('/api/model-gateway/dify')
  if (res.success) {
    difys.value = res.data || []
  }
}

async function saveDify() {
  if (savingDify.value) return
  if (!difyForm.name.trim() || !difyForm.baseUrl.trim()) {
    showToast(t('m1127'), 'error')
    return
  }
  if (!difyForm.id && !difyForm.apiKey.trim()) {
    showToast(t('m1128'), 'error')
    return
  }
  savingDify.value = true
  const payload = {
    name: difyForm.name.trim(),
    baseUrl: difyForm.baseUrl.trim(),
    apiKey: difyForm.apiKey.trim(),
    description: difyForm.description.trim(),
    isActive: difyForm.isActive,
    enabled: difyForm.enabled
  }
  const res = difyForm.id
    ? await http.put(`/api/model-gateway/dify/${difyForm.id}`, payload)
    : await http.post('/api/model-gateway/dify', payload)
  savingDify.value = false
  if (res.success) {
    showToast(res.message || t('m1129'), 'success')
    difyModalOpen.value = false
    await loadDifys()
  } else {
    showToast(res.message || t('m0181'), 'error')
  }
}

async function activateDify(item) {
  const res = await http.post(`/api/model-gateway/dify/${item.id}/activate`)
  if (res.success) {
    showToast(t('m1130', { p0: item.name }), 'success')
    await loadDifys()
  } else {
    showToast(res.message || t('m1131'), 'error')
  }
}

async function removeDify(item) {
  if (!await confirmDialog(t('m1132', { p0: item.name }))) return
  const res = await http.delete(`/api/model-gateway/dify/${item.id}`)
  if (res.success) {
    showToast(t('m1133'), 'success')
    await loadDifys()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

async function probeDify(item) {
  probingDifyId.value = item.id
  const res = await http.post(`/api/model-gateway/dify/${item.id}/probe`)
  probingDifyId.value = ''
  if (res.success) {
    showToast(res.message || t('m1126'), 'success')
  } else {
    showToast(res.message || t('m1125'), 'error')
  }
  await loadDifys()
}

// ==========================================
// 刷新与状态上报（侧边栏子菜单的状态点）
// ==========================================
const loading = ref(false)

async function refresh() {
  loading.value = true
  try {
    await loadDifys()
  } catch (err) {
    console.error('刷新失败:', err)
  } finally {
    loading.value = false
  }
}

const status = computed(() => {
  const a = activeDify.value
  if (!a) return { state: 'off', text: t('m1134') }
  if (a.lastProbeStatus === 'FAILED') return { state: 'warn', text: a.name + t('m1135') }
  return { state: 'ok', text: t('m1136') + a.name }
})

watch(status, (value) => emit('status', value), { immediate: true })

async function applyAssistantUiEffect(effect) {
  if (difyModalOpen.value) return false
  await refresh()
  if (effect.operation === 'gateway_create') openCreateDify()
  else if (effect.operation === 'gateway_edit') {
    const item = findAssistantResource(difys.value, effect.resourceRef)
    if (!item) return false
    openEditDify(item)
  } else return false
  fillAssistantDraft(difyForm, effect.formData, ["name", "timeoutMs"])
  return true
}

defineExpose({ refresh, applyAssistantUiEffect })

onMounted(refresh)
</script>

<style scoped src="../../assets/gateway.css"></style>
