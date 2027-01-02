<template>
  <div class="gateway-section-content">
    <GatewayActiveCard
      icon="fa-solid fa-dna"
      :primary-label="$t('e003')"
      :primary="activeEmbedding ? { name: activeEmbedding.name, model: activeEmbedding.modelName, meta: [activeEmbedding.provider, (activeEmbedding.dimension || 1024) + $t('m1137'), activeEmbedding.baseUrl || 'https://api.openai.com/v1'].filter(Boolean) } : null"
      :fallback-label="$t('e004')"
      :fallback="imageEmbedding ? { name: imageEmbedding.name, model: imageEmbedding.modelName } : null"
      :fallback-active-hint="$t('e005')"
      :fallback-empty-hint="$t('e006')"
      :fallback-clear-title="$t('e007')"
      :busy="loading"
      :empty-text="$t('m1138')"
      @clear-fallback="clearImageEmbedding"
    >
      <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="refresh">
        <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
      </button>
      <button class="btn-create-agent" @click="openCreateEmbedding">
        <i class="fa-solid fa-plus"></i><span>{{ $t('m1139') }}</span>
      </button>
    </GatewayActiveCard>

    <!-- 向量模型列表 -->
    <div class="gw-list-toolbar">
      <div class="gw-list-title">{{ $t('m1140') }} <span class="gw-list-badge">{{ embeddings.length }}</span></div>
      <div class="gw-search-box">
        <i class="fa-solid fa-magnifying-glass gw-search-icon"></i>
        <input v-model="embKeyword" type="search" autocomplete="off" class="gw-search-input" :placeholder="$t('m1141')">
      </div>
      <span v-if="embSearching" class="gw-list-count">{{ $t('m1142') }} {{ filteredEmbeddings.length }} / {{ embeddings.length }}</span>
    </div>
    <div class="table-view-card gateway-table-card">
      <table class="agent-table">
        <thead>
          <tr>
            <th style="min-width: 200px;">{{ $t('m1143') }}</th>
            <th style="min-width: 200px;">{{ $t('m1144') }}</th>
            <th style="min-width: 150px;">{{ $t('m1145') }}</th>
            <th style="min-width: 90px;">{{ $t('m1146') }}</th>
            <th style="min-width: 100px;">{{ $t('m1084') }}</th>
            <th style="min-width: 150px;">{{ $t('m1085') }}</th>
            <th style="min-width: 180px; text-align:right;">{{ $t('m0495') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!embeddings.length">
            <td colspan="7" style="text-align:center; padding: 40px; color: var(--text-muted);">
              <i class="fa-solid fa-dna" style="font-size: 28px; margin-bottom: 8px; display:block; opacity:0.4;"></i>
              {{ $t('m1147') }}
            </td>
          </tr>
          <tr v-else-if="!filteredEmbeddings.length">
            <td colspan="7" style="text-align:center; padding: 40px; color: var(--text-muted);">
              {{ $t('m1148') }}{{ embKeyword.trim() }}{{ $t('m1149') }}
              <button type="button" class="btn-link-add" style="margin-left: 8px;" @click="embKeyword = ''">{{ $t('m1150') }}</button>
            </td>
          </tr>
          <tr v-for="e in pagedEmbeddings" :key="e.id">
            <td>
              <div class="table-agent-meta">
                <div class="table-agent-avatar" style="font-size: 16px;"><i class="fa-solid fa-microchip"></i></div>
                <div>
                  <div class="table-agent-title">{{ e.name }}</div>
                  <div class="table-agent-code">
                    <span class="spec-badge" style="padding: 1px 5px;">{{ e.provider }}</span>
                    <span v-if="e.imageInput" class="spec-badge emb-image-badge" :title="$t('m1151')"><i class="fa-regular fa-image"></i> {{ $t('m1152') }}</span>
                    <span v-if="e.apiKeyMasked" class="gateway-key-mask" style="margin-left: 4px;">{{ e.apiKeyMasked }}</span>
                  </div>
                </div>
              </div>
            </td>
            <td>
              <code class="gateway-key-mask" :title="e.baseUrl">{{ e.baseUrl || 'https://api.openai.com/v1' }}</code>
            </td>
            <td>
              <span class="hero-model-code" style="font-size: 12px;">{{ e.modelName }}</span>
            </td>
            <td>
              <span class="spec-badge">{{ e.dimension || 1024 }} {{ $t('m1153') }}</span>
            </td>
            <td>
              <div class="badge-status" :class="e.lastProbeStatus === 'SUCCESS' ? 'badge-success' : (e.lastProbeStatus === 'FAILED' ? 'badge-danger' : 'badge-warning')">
                <span class="status-dot"></span>
                <span>{{ e.lastProbeStatus === 'SUCCESS' ? $t('m1088') : (e.lastProbeStatus === 'FAILED' ? $t('m0323') : $t('m1089')) }}</span>
              </div>
            </td>
            <td>
              <div class="emb-state-cell">
                <span v-if="e.isActive" class="active-badge-tag embedding-active-badge"><i class="fa-solid fa-circle-check"></i> {{ $t('m1154') }}</span>
                <button v-else-if="e.requestFormat !== 'DASHSCOPE_MM'" class="btn-activate-action" :title="$t('m1155')" @click="activateEmbedding(e)">
                  <i class="fa-solid fa-bolt"></i> {{ $t('m1092') }}
                </button>
                <template v-if="e.imageInput">
                  <span v-if="e.imageActive" class="active-badge-tag emb-image-active"><i class="fa-regular fa-image"></i> {{ $t('m1156') }}</span>
                  <button v-else class="btn-activate-action" :title="$t('m1157')" @click="activateImageEmbedding(e)">
                    <i class="fa-regular fa-image"></i> {{ $t('m1158') }}
                  </button>
                </template>
              </div>
            </td>
            <td style="text-align:right;">
              <div class="agent-actions" style="justify-content:flex-end;">
                <button
                  class="btn-card-action btn-action-icon"
                  :class="{
                    'probe-btn-success': e.lastProbeStatus === 'SUCCESS',
                    'probe-btn-fail': e.lastProbeStatus === 'FAILED'
                  }"
                  :title="e.lastProbeMessage || $t('m1159')"
                  :disabled="probingEmb === e.id"
                  @click="probeEmbedding(e)"
                >
                  <i :class="probingEmb === e.id ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-plug-circle-check'"></i>
                </button>
                <button class="btn-card-action btn-action-icon" :title="$t('m1094')" @click="openEditEmbedding(e)">
                  <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button class="btn-card-action btn-action-icon btn-action-danger" :title="$t('m1160')" @click="removeEmbedding(e)">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      v-model:page="embPage"
      v-model:page-size="embPageSize"
      :total="embTotal"
      :total-pages="embTotalPages"
      :size-options="embSizeOptions"
      :unit="$t('m1161')"
    />

    <!-- ======================================================== -->
    <!-- MODAL 2: Embedding 向量模型配置弹窗                        -->
    <!-- ======================================================== -->
    <div class="modal-backdrop" :class="{ open: embModalOpen }">
      <div class="modal-dialog gw-modal gw-modal-md">
        <div class="modal-header">
          <h3>{{ embForm.id ? $t('m1162') : $t('m1163') }}</h3>
          <button class="btn-modal-close" @click="embModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="saveEmbedding">
          <div class="modal-body gw-modal-body">
            <div class="gw-cols">
            <!-- 左栏：基本信息（预设、名称、协议、维度、模型） -->
            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1099') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1164') }}</label>
              <div class="preset-pill-group">
                <button type="button" class="preset-pill" @click="applyEmbPreset('qwen')">{{ $t('m1165') }}</button>
                <button type="button" class="preset-pill" @click="applyEmbPreset('openai')">OpenAI</button>
                <button type="button" class="preset-pill" @click="applyEmbPreset('zhipu')">{{ $t('m1166') }}</button>
                <button type="button" class="preset-pill" @click="applyEmbPreset('ollama')">{{ $t('m1167') }}</button>
                <button type="button" class="preset-pill" @click="applyEmbPreset('header-relay')">{{ $t('m1168') }}</button>
                <button type="button" class="preset-pill" @click="applyEmbPreset('vllm-mm')">{{ $t('m1169') }}</button>
                <button type="button" class="preset-pill" @click="applyEmbPreset('dashscope-mm')">{{ $t('m1170') }}</button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1171') }}</label>
              <input v-model="embForm.name" class="form-control-styled" :placeholder="$t('m1172')" required>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">{{ $t('m1173') }}</label>
                <select v-model="embForm.provider" class="form-control-styled">
                  <option value="DASHSCOPE">{{ $t('m1174') }}</option>
                  <option value="OPENAI">{{ $t('m1175') }}</option>
                  <option value="ZHIPU">{{ $t('m1176') }}</option>
                  <option value="OLLAMA">{{ $t('m1177') }}</option>
                  <option value="CUSTOM">{{ $t('m1178') }}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">{{ $t('m1179') }}</label>
                <input v-model.number="embForm.dimension" type="number" class="form-control-styled" placeholder="1024" required>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1180') }}</label>
              <input v-model="embForm.modelName" class="form-control-styled" :placeholder="$t('m1181')" required>
            </div>

            <label class="gateway-enable-row">
              <input v-model="embForm.imageInput" type="checkbox" @change="embTestResult = null">
              <span>{{ $t('m1182') }}</span>
            </label>
            <div v-if="embForm.imageInput" class="form-group">
              <label class="form-label" for="emb-format">{{ $t('m1183') }}</label>
              <select id="emb-format" v-model="embForm.requestFormat" class="form-control-styled" @change="embTestResult = null">
                <option value="VLLM_CHAT">{{ $t('m1184') }}</option>
                <option value="DASHSCOPE_MM">{{ $t('m1185') }}</option>
                <option value="JINA">{{ $t('m1186') }}</option>
              </select>
              <p class="gateway-field-hint">
                {{ $t('m1187') }}
                <template v-if="embForm.requestFormat === 'DASHSCOPE_MM'">{{ $t('m1188') }}</template>
              </p>
            </div>

            <label v-if="embForm.requestFormat !== 'DASHSCOPE_MM' || !embForm.imageInput" class="gateway-enable-row">
              <input v-model="embForm.isActive" type="checkbox">
              <span>{{ $t('m1189') }}</span>
            </label>
            <label v-if="embForm.imageInput" class="gateway-enable-row">
              <input v-model="embForm.imageActive" type="checkbox">
              <span>{{ $t('m1190') }}</span>
            </label>

            </section>

            <!-- 右栏：连接与鉴权（地址、API Key、自定义请求头） -->
            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1105') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m1144') }}</label>
              <input v-model="embForm.baseUrl" class="form-control-styled" :placeholder="$t('m1191')">
              <p class="gateway-field-hint">
                {{ $t('m1192') }} <code>/embeddings</code>{{ $t('m1193') }} <code>embeddings</code> {{ $t('m1194') }} <code>/api/modelConfig/textEmbeddings</code>{{ $t('m1195') }}<code>{{ embEndpointPreview }}</code>
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1196') }}</label>
              <div v-if="embForm.apiKeyMasked" class="gateway-saved-key">
                <span>{{ $t('m1110') }}</span>
                <code>{{ embForm.apiKeyMasked }}</code>
                <em>{{ $t('m1197') }}</em>
              </div>
              <input
                v-model="embForm.apiKey"
                type="password"
                class="form-control-styled"
                autocomplete="new-password"
                :placeholder="embForm.apiKeyMasked ? $t('m1198') : $t('m1199')"
              >
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m1200') }}</label>
              <div v-for="(h, i) in embForm.headers" :key="i" class="emb-header-row">
                <input
                  v-model="h.name"
                  class="form-control-styled"
                  :placeholder="$t('m1201')"
                  autocomplete="off"
                  @input="embTestResult = null"
                >
                <input
                  v-model="h.value"
                  type="password"
                  class="form-control-styled"
                  autocomplete="new-password"
                  :placeholder="h.saved ? $t('m1202') : $t('m1203')"
                  @input="embTestResult = null"
                >
                <button type="button" class="btn-icon-plain" :title="$t('m0327')" @click="removeEmbHeader(i)">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
              <button type="button" class="btn-link-add" :disabled="embForm.headers.length >= 10" @click="addEmbHeader()">
                <i class="fa-solid fa-plus"></i> {{ $t('m1204') }}
              </button>
              <p class="gateway-field-hint">{{ $t('m1205') }} <code>Authorization: Bearer</code> {{ $t('m1206') }} <code>app_id</code> / <code>device_mac</code>{{ $t('m1207') }}</p>
            </div>

            </section>
            </div>
          </div>
          <div class="modal-footer gw-modal-footer">
            <div v-if="embTestResult" class="gateway-test-result gw-test-status" :class="embTestResult.success ? 'is-ok' : 'is-fail'" :title="embTestResult.message">
              <i :class="embTestResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation'"></i>
              <span>{{ embTestResult.message }}</span>
            </div>
            <span v-else class="gw-test-status gw-test-idle">{{ $t('m1208') }}</span>
            <button type="button" class="btn-secondary" @click="embModalOpen = false">{{ $t('m0175') }}</button>
            <button
              type="button"
              class="btn-secondary gateway-test-btn"
              :class="{
                'test-btn-success': embTestResult && embTestResult.success,
                'test-btn-fail': embTestResult && !embTestResult.success
              }"
              :disabled="testingEmb"
              @click="testEmbeddingInModal"
            >
              <i :class="testingEmb ? 'fa-solid fa-spinner fa-spin' : (embTestResult ? (embTestResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark') : 'fa-solid fa-plug-circle-check')"></i>
              <span>{{ testingEmb ? $t('m1116') : (embTestResult ? (embTestResult.success ? $t('m1117') : $t('m1118')) : $t('m1119')) }}</span>
            </button>
            <button type="submit" class="btn-create-agent" :disabled="savingEmb">
              {{ savingEmb ? $t('m0524') : $t('m1209') }}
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
import { useKeywordFilter } from '../../composables/useKeywordFilter'
import GatewayPagination from './GatewayPagination.vue'
import GatewayActiveCard from './GatewayActiveCard.vue'

const emit = defineEmits(['status'])
const { showToast } = useToast()

// ==========================================
// 向量模型配置：列表、增改删、激活与连通性测试
// ==========================================
const embeddings = ref([])
// 列表搜索：名称、提供商、模型、接口地址、维度、连通与生效状态
const { keyword: embKeyword, filtered: filteredEmbeddings, searching: embSearching } = useKeywordFilter(embeddings, e => [
  e.name,
  e.provider,
  e.modelName,
  e.baseUrl,
  (e.dimension || 1024) + t('m1137'),
  e.lastProbeStatus === 'SUCCESS' ? t('m1088') : (e.lastProbeStatus === 'FAILED' ? t('m0323') : t('m1089')),
  e.isActive ? t('m1090') : ''
])
const {
  page: embPage,
  pageSize: embPageSize,
  sizeOptions: embSizeOptions,
  total: embTotal,
  totalPages: embTotalPages,
  pagedItems: pagedEmbeddings
} = useClientPagination(filteredEmbeddings, { storageKey: 'gatewayEmbeddingPageSize', defaultSize: 10 })
// 换关键词时回到第一页
watch(embKeyword, () => { embPage.value = 1 })
const embModalOpen = ref(false)
const savingEmb = ref(false)
const probingEmb = ref('')
const testingEmb = ref(false)
const embTestResult = ref(null)
const embForm = reactive({
  id: '',
  name: '',
  provider: 'DASHSCOPE',
  baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  apiKey: '',
  apiKeyMasked: '',
  modelName: 'text-embedding-v3',
  dimension: 1024,
  isActive: true,
  enabled: true,
  imageInput: false,
  requestFormat: 'VLLM_CHAT',
  imageActive: false,
  headers: [] // { name, value, saved }：saved 表示服务端已保存过该请求头，值留空即保持不变
})

const activeEmbedding = computed(() => embeddings.value.find((e) => e.isActive))
const imageEmbedding = computed(() => embeddings.value.find((e) => e.imageActive && e.imageInput))

// 与后端 EmbeddingConfigService.resolveEndpoint 一致：最后一段以 embeddings 结尾时视为完整地址
const embEndpointPreview = computed(() => {
  let url = (embForm.baseUrl || '').trim() || 'https://api.openai.com/v1'
  url = url.replace(/\/+$/, '')
  const path = url.split('?')[0]
  const last = path.substring(path.lastIndexOf('/') + 1).toLowerCase()
  if (embForm.imageInput && embForm.requestFormat === 'DASHSCOPE_MM') {
    // 和后端 MultimodalEmbeddingClient.endpoint 一致：同一主机上的多模态向量接口
    if (url.includes('multimodal-embedding')) return url
    const m = url.match(/^(https?:\/\/[^/]+)/)
    return (m ? m[1] : 'https://dashscope.aliyuncs.com') + '/api/v1/services/embeddings/multimodal-embedding/multimodal-embedding'
  }
  return last.endsWith('embeddings') ? url : url + '/embeddings'
})

function addEmbHeader(name = '', value = '') {
  if (embForm.headers.length >= 10) return
  embForm.headers.push({ name, value, saved: false })
  embTestResult.value = null
}

function removeEmbHeader(index) {
  embForm.headers.splice(index, 1)
  embTestResult.value = null
}

function embHeadersPayload() {
  return embForm.headers
    .filter(h => h.name.trim() || h.value.trim())
    .map(h => ({ name: h.name.trim(), value: h.value.trim() }))
}

function applyEmbPreset(type) {
  if (type === 'qwen') {
    embForm.name = t('m1210')
    embForm.provider = 'DASHSCOPE'
    embForm.baseUrl = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
    embForm.modelName = 'text-embedding-v3'
    embForm.dimension = 1024
  } else if (type === 'openai') {
    embForm.name = 'OpenAI text-embedding-3-small'
    embForm.provider = 'OPENAI'
    embForm.baseUrl = 'https://api.openai.com/v1'
    embForm.modelName = 'text-embedding-3-small'
    embForm.dimension = 1536
  } else if (type === 'zhipu') {
    embForm.name = t('m1211')
    embForm.provider = 'ZHIPU'
    embForm.baseUrl = 'https://open.bigmodel.cn/api/paas/v4'
    embForm.modelName = 'embedding-3'
    embForm.dimension = 1024
  } else if (type === 'ollama') {
    embForm.name = t('m1167')
    embForm.provider = 'OLLAMA'
    embForm.baseUrl = 'http://localhost:11434/v1'
    embForm.modelName = 'bge-m3'
    embForm.dimension = 1024
  } else if (type === 'vllm-mm') {
    embForm.name = t('m1212')
    embForm.provider = 'CUSTOM'
    embForm.baseUrl = 'http://127.0.0.1:8002/v1'
    embForm.modelName = 'Qwen3-VL-Embedding-2B'
    embForm.dimension = 2048
    embForm.imageInput = true
    embForm.requestFormat = 'VLLM_CHAT'
    embForm.isActive = false
    embForm.imageActive = true
  } else if (type === 'dashscope-mm') {
    embForm.name = t('m1213')
    embForm.provider = 'DASHSCOPE'
    embForm.baseUrl = 'https://dashscope.aliyuncs.com/api/v1/services/embeddings/multimodal-embedding/multimodal-embedding'
    embForm.modelName = 'qwen3-vl-embedding'
    embForm.dimension = 2560
    embForm.imageInput = true
    embForm.requestFormat = 'DASHSCOPE_MM'
    embForm.isActive = false
    embForm.imageActive = true
  } else if (type === 'header-relay') {
    // 中转服务常见写法：完整接口地址 + 请求头鉴权，不需要 API Key。地址和模型由使用者填写
    embForm.name = t('m1214')
    embForm.provider = 'CUSTOM'
    embForm.baseUrl = ''
    embForm.modelName = ''
    embForm.dimension = 1024
    for (const name of ['app_id', 'device_mac']) {
      if (!embForm.headers.some(h => h.name.toLowerCase() === name)) addEmbHeader(name)
    }
  }
  embTestResult.value = null
}

function openCreateEmbedding() {
  Object.assign(embForm, {
    id: '',
    name: '',
    provider: 'DASHSCOPE',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: '',
    apiKeyMasked: '',
    modelName: 'text-embedding-v3',
    dimension: 1024,
    isActive: embeddings.value.length === 0,
    enabled: true,
    imageInput: false,
    requestFormat: 'VLLM_CHAT',
    imageActive: false,
    headers: []
  })
  embTestResult.value = null
  embModalOpen.value = true
}

function openEditEmbedding(item) {
  Object.assign(embForm, {
    id: item.id,
    name: item.name,
    provider: item.provider || 'OPENAI',
    baseUrl: item.baseUrl,
    apiKey: '',
    apiKeyMasked: item.apiKeyMasked || '',
    modelName: item.modelName,
    dimension: item.dimension || 1024,
    isActive: item.isActive,
    enabled: item.enabled,
    imageInput: !!item.imageInput,
    requestFormat: item.requestFormat || 'VLLM_CHAT',
    imageActive: !!item.imageActive,
    headers: (item.customHeaderNames || []).map(name => ({ name, value: '', saved: true }))
  })
  embTestResult.value = null
  embModalOpen.value = true
}

async function testEmbeddingInModal() {
  if (!embForm.modelName.trim()) {
    showToast(t('m1215'), 'error')
    return
  }
  testingEmb.value = true
  embTestResult.value = null
  const res = await http.post('/api/model-gateway/embeddings/test-connection', {
    id: embForm.id || undefined,
    baseUrl: embForm.baseUrl.trim(),
    apiKey: embForm.apiKey.trim(),
    modelName: embForm.modelName.trim(),
    customHeaders: embHeadersPayload(),
    imageInput: embForm.imageInput,
    requestFormat: embForm.imageInput ? embForm.requestFormat : null
  })
  testingEmb.value = false
  embTestResult.value = {
    success: !!res.success,
    message: res.message || (res.success ? t('m1124') : t('m1125'))
  }
  if (res.success) {
    showToast(res.message || t('m1216'), 'success')
    if (res.data && res.data.dimension) {
      embForm.dimension = res.data.dimension
    }
  } else {
    showToast(res.message || t('m1125'), 'error')
  }
}

async function loadEmbeddings() {
  const res = await http.get('/api/model-gateway/embeddings')
  if (res.success) {
    embeddings.value = res.data || []
  }
}

async function saveEmbedding() {
  if (savingEmb.value) return
  if (!embForm.name.trim() || !embForm.modelName.trim()) {
    showToast(t('m1217'), 'error')
    return
  }
  savingEmb.value = true
  const payload = {
    name: embForm.name.trim(),
    provider: embForm.provider,
    baseUrl: embForm.baseUrl.trim(),
    apiKey: embForm.apiKey.trim(),
    modelName: embForm.modelName.trim(),
    dimension: Number(embForm.dimension) || 1024,
    isActive: embForm.imageInput && embForm.requestFormat === 'DASHSCOPE_MM' ? false : embForm.isActive,
    enabled: embForm.enabled,
    imageInput: embForm.imageInput,
    requestFormat: embForm.imageInput ? embForm.requestFormat : 'OPENAI',
    imageActive: embForm.imageInput && embForm.imageActive,
    customHeaders: embHeadersPayload()
  }
  const res = embForm.id
    ? await http.put(`/api/model-gateway/embeddings/${embForm.id}`, payload)
    : await http.post('/api/model-gateway/embeddings', payload)
  savingEmb.value = false
  if (res.success) {
    showToast(res.message || t('m1218'), 'success')
    embModalOpen.value = false
    await loadEmbeddings()
  } else {
    showToast(res.message || t('m0181'), 'error')
  }
}

async function activateEmbedding(item) {
  const res = await http.post(`/api/model-gateway/embeddings/${item.id}/activate`)
  if (res.success) {
    showToast(t('m1219', { p0: item.name }), 'success')
    await loadEmbeddings()
  } else {
    showToast(res.message || t('m1131'), 'error')
  }
}

async function activateImageEmbedding(item) {
  const res = await http.post(`/api/model-gateway/embeddings/${item.id}/activate-image`)
  if (res.success) {
    showToast(t('m1220', { p0: item.name }), 'success')
    await loadEmbeddings()
  } else {
    showToast(res.message || t('m1221'), 'error')
  }
}

async function clearImageEmbedding() {
  const item = imageEmbedding.value
  if (!item) return
  if (!await confirmDialog(t('m1222', { p0: item.name }))) return
  const res = await http.post(`/api/model-gateway/embeddings/${item.id}/clear-image`)
  if (res.success) {
    showToast(t('m1223'), 'success')
    await loadEmbeddings()
  } else {
    showToast(res.message || t('m0946'), 'error')
  }
}

async function removeEmbedding(item) {
  if (!await confirmDialog(t('m1224', { p0: item.name }))) return
  const res = await http.delete(`/api/model-gateway/embeddings/${item.id}`)
  if (res.success) {
    showToast(t('m1225'), 'success')
    await loadEmbeddings()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

async function probeEmbedding(item) {
  probingEmb.value = item.id
  const res = await http.post(`/api/model-gateway/embeddings/${item.id}/probe`)
  probingEmb.value = ''
  if (res.success) {
    showToast(res.message || t('m1124'), 'success')
  } else {
    showToast(res.message || t('m1125'), 'error')
  }
  await loadEmbeddings()
}

// ==========================================
// 刷新与状态上报（侧边栏子菜单的状态点）
// ==========================================
const loading = ref(false)

async function refresh() {
  loading.value = true
  try {
    await loadEmbeddings()
  } catch (err) {
    console.error('刷新失败:', err)
  } finally {
    loading.value = false
  }
}

const status = computed(() => {
  const a = activeEmbedding.value
  if (!a) return { state: 'warn', text: t('m1226') }
  if (a.lastProbeStatus === 'FAILED') return { state: 'warn', text: a.modelName + t('m1135') }
  return { state: 'ok', text: t('m1227') + (a.modelName || a.name) }
})

watch(status, (value) => emit('status', value), { immediate: true })

async function applyAssistantUiEffect(effect) {
  if (embModalOpen.value) return false
  await refresh()
  if (effect.operation === 'gateway_create') openCreateEmbedding()
  else if (effect.operation === 'gateway_edit') {
    const item = findAssistantResource(embeddings.value, effect.resourceRef)
    if (!item) return false
    openEditEmbedding(item)
  } else return false
  fillAssistantDraft(embForm, effect.formData, ["name", "modelName", "timeoutMs"])
  return true
}

defineExpose({ refresh, applyAssistantUiEffect })

onMounted(refresh)
</script>

<style scoped src="../../assets/gateway.css"></style>

<style scoped>
.emb-state-cell { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.emb-image-badge { margin-left: 4px; padding: 1px 6px; color: var(--accent-purple, #7c3aed); }
.active-badge-tag.emb-image-active {
  border-color: color-mix(in srgb, var(--accent-purple, #7c3aed) 45%, transparent);
  background: color-mix(in srgb, var(--accent-purple, #7c3aed) 14%, transparent);
  color: var(--accent-purple, #7c3aed);
  font-weight: 700;
}
.active-badge-tag.embedding-active-badge {
  border-color: color-mix(in srgb, var(--accent-emerald) 45%, transparent);
  background: color-mix(in srgb, var(--accent-emerald) 15%, transparent);
  font-weight: 700;
}
</style>
