<template>
  <div class="gateway-section-content">
    <GatewayActiveCard
      icon="fa-solid fa-eye"
      :primary="defaultItem ? { name: defaultItem.providerName, model: defaultItem.model, meta: [defaultItem.local ? '本地 / 内网' : '云端'] } : null"
      :fallback="fallbackItem ? { name: fallbackItem.providerName, model: fallbackItem.model } : null"
      empty-text="未设置（需要看图的功能只用 OCR）"
      :busy="busy"
      @clear-fallback="clearFallback"
    >
      <button type="button" class="btn-refresh" :disabled="loading" title="刷新" @click="refresh">
        <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
      </button>
      <button class="btn-create-agent" @click="openAdd">
        <i class="fa-solid fa-plus"></i><span>添加图片理解模型</span>
      </button>
    </GatewayActiveCard>
    <p v-if="usage?.statusMessage" class="gv-warn-line"><i class="fa-solid fa-circle-exclamation"></i> {{ usage.statusMessage }}</p>

    <div class="gw-list-toolbar">
      <div class="gw-list-title">图片理解模型 <span class="gw-list-badge">{{ items.length }}</span></div>
    </div>
    <div class="table-view-card gateway-table-card">
      <table class="agent-table">
        <thead>
          <tr>
            <th style="min-width: 200px;">模型</th>
            <th style="min-width: 160px;">所属通道</th>
            <th style="min-width: 200px;">看图测试</th>
            <th style="min-width: 130px;">用途</th>
            <th style="min-width: 150px; text-align:right;">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!items.length">
            <td colspan="5" style="text-align:center; padding: 40px; color: var(--text-muted);">
              <i class="fa-solid fa-eye" style="font-size: 28px; margin-bottom: 8px; display:block; opacity:0.4;"></i>
              还没有图片理解模型。点上方「添加图片理解模型」，从已有通道里选一个能看图的模型
            </td>
          </tr>
          <tr v-for="it in pagedItems" :key="it.providerId + '|' + it.model">
            <td>
              <div class="table-agent-meta">
                <div class="table-agent-avatar" style="font-size: 15px;"><i class="fa-solid fa-image"></i></div>
                <div>
                  <div class="table-agent-title"><span class="hero-model-code" style="font-size: 12px;">{{ it.model }}</span></div>
                  <div class="table-agent-code">
                    <span class="gv-tag" :class="it.local ? 'is-local' : 'is-cloud'">{{ it.local ? '本地 / 内网' : '云端' }}</span>
                  </div>
                </div>
              </div>
            </td>
            <td>
              <div>{{ it.providerName }}</div>
              <div v-if="!it.providerReady" class="table-agent-code gv-bad">{{ it.unavailableReason || '通道不可用' }}</div>
            </td>
            <td>
              <div class="badge-status" :class="probeClass(it)" :title="it.probeMessage || ''">
                <span class="status-dot"></span><span>{{ probeLabel(it) }}</span>
              </div>
              <div v-if="it.probeAt" class="table-agent-code" :title="it.probeMessage || ''">
                {{ formatTime(it.probeAt) }}<template v-if="it.probeLatencyMs"> · {{ (it.probeLatencyMs / 1000).toFixed(1) }} 秒</template>
              </div>
              <div v-if="it.probeStatus && it.probeStatus !== 'SUCCESS' && it.probeMessage" class="gv-probe-msg" :title="it.probeMessage">
                {{ it.probeMessage }}
              </div>
            </td>
            <td>
              <span v-if="it.isDefault" class="active-badge-tag"><i class="fa-solid fa-circle-check"></i> 默认</span>
              <span v-else-if="it.isFallback" class="active-badge-tag gv-fallback"><i class="fa-solid fa-life-ring"></i> 备用</span>
              <div v-else-if="it.probeStatus === 'SUCCESS' && it.providerReady" class="gv-use-btns">
                <button class="btn-activate-action" :disabled="busy" title="设为默认的图片理解模型" @click="setDefault(it)">
                  <i class="fa-solid fa-bolt"></i> 设为默认
                </button>
                <button v-if="defaultItem" class="gv-link" :disabled="busy" title="默认模型调用失败时改用它" @click="setFallback(it)">设为备用</button>
              </div>
              <span v-else class="gv-muted">{{ it.providerReady ? '看图测试通过后可用' : '通道不可用' }}</span>
            </td>
            <td style="text-align:right;">
              <div class="agent-actions" style="justify-content:flex-end;">
                <button
                  class="btn-card-action btn-action-icon"
                  :class="{ 'probe-btn-success': it.probeStatus === 'SUCCESS', 'probe-btn-fail': it.probeStatus === 'FAILED' || it.probeStatus === 'WRONG' }"
                  title="发一张测试图片，看模型能不能认出来"
                  :disabled="testing === key(it) || !it.providerReady"
                  @click="test(it)"
                >
                  <i :class="testing === key(it) ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-image'"></i>
                </button>
                <button class="btn-card-action btn-action-icon" title="编辑" :disabled="busy" @click="openEdit(it)">
                  <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button class="btn-card-action btn-action-icon btn-action-danger" title="移除" :disabled="busy" @click="remove(it)">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <GatewayPagination
      v-model:page="visionPage"
      v-model:page-size="visionPageSize"
      :total="visionTotal"
      :total-pages="visionTotalPages"
      :size-options="visionSizeOptions"
      unit="个模型"
    />

    <p class="gv-hint">
      看图测试会发一张红色圆形的图片，模型答出「红色、圆形」才算通过。图片理解模型复用大语言模型通道的地址和密钥，不用重复填写。
    </p>

    <!-- 添加图片理解模型 -->
    <div class="modal-backdrop" :class="{ open: addOpen }" @click.self="closeAdd">
      <div class="modal-dialog gva" role="dialog" aria-labelledby="gva-title">
        <form @submit.prevent="editing ? saveEdit() : add()">
          <header class="gva-head">
            <div class="gva-head-icon"><i class="fa-solid fa-eye"></i></div>
            <div class="gva-head-text">
              <h3 id="gva-title">{{ editing ? '编辑图片理解模型' : '添加图片理解模型' }}</h3>
              <p>{{ editing ? '修改模型名称或连接信息，保存后可以马上重新测试。' : '接入一个能看懂图片的模型，用于图文知识库识图和图片数据集。' }}</p>
            </div>
            <button type="button" class="gva-close" aria-label="关闭" :disabled="busy" @click="closeAdd"><i class="fa-solid fa-xmark"></i></button>
          </header>

          <div class="gva-body">
            <aside class="gva-side">
            <!-- 编辑：显示所属通道 -->
            <section v-if="editing" class="gva-section">
              <div class="gva-label">所属通道</div>
              <div class="gva-info">
                <span class="gva-source-icon is-on"><i class="fa-solid fa-server"></i></span>
                <div class="gva-info-text">
                  <strong>{{ editProvider?.name || addForm.editItem?.providerName }}</strong>
                  <em class="gva-mono">{{ editProvider?.baseUrl || '' }}</em>
                </div>
              </div>
              <p v-if="editShared" class="gva-warn"><i class="fa-solid fa-triangle-exclamation"></i>
                这个通道也给大语言模型用，改地址或 Key 会一起生效。</p>
              <p v-if="addForm.editItem?.isDefault || addForm.editItem?.isFallback" class="gva-note">
                <i class="fa-solid fa-circle-info"></i> 它现在是{{ addForm.editItem.isDefault ? '默认' : '备用' }}模型。改了模型名称，测试通过后会自动接替。</p>
            </section>
            <!-- 1. 来源 -->
            <section v-else class="gva-section">
              <div class="gva-label">模型来源</div>
              <div class="gva-sources" role="radiogroup">
                <button type="button" role="radio" class="gva-source" :class="{ active: addForm.source === 'new' }"
                        :aria-checked="addForm.source === 'new'" @click="addForm.source = 'new'">
                  <span class="gva-source-icon"><i class="fa-solid fa-server"></i></span>
                  <span class="gva-source-text">
                    <strong>自建模型</strong>
                    <em>填写接口地址，支持 vLLM、llama.cpp、Ollama</em>
                  </span>
                  <i class="gva-check fa-solid fa-circle-check"></i>
                </button>
                <button type="button" role="radio" class="gva-source" :class="{ active: addForm.source === 'existing' }"
                        :aria-checked="addForm.source === 'existing'" :disabled="!channels.length" @click="addForm.source = 'existing'">
                  <span class="gva-source-icon"><i class="fa-solid fa-layer-group"></i></span>
                  <span class="gva-source-text">
                    <strong>已有通道</strong>
                    <em>{{ channels.length ? `从 ${channels.length} 个大语言模型通道中选择` : '还没有可用的通道' }}</em>
                  </span>
                  <i class="gva-check fa-solid fa-circle-check"></i>
                </button>
              </div>
            </section>

            <!-- 3. 测试 -->
            <label class="gva-test">
              <span class="gva-test-text">
                <strong>添加后立即测试</strong>
                <em>发一张红色圆形的图片，确认模型真的看得懂</em>
              </span>
              <span class="gva-switch">
                <input v-model="addForm.testAfter" type="checkbox">
                <span></span>
              </span>
            </label>
            </aside>

            <!-- 2. 连接 -->
            <section class="gva-section gva-main">
              <div class="gva-label">{{ editing ? '连接与模型' : addForm.source === 'new' ? '连接自建模型' : '选择通道和模型' }}</div>
              <div class="gva-card">
                <template v-if="addForm.source === 'new'">
                  <label class="gva-field">
                    <span class="gva-field-name">接口地址<b>*</b></span>
                    <span class="gva-input">
                      <i class="fa-solid fa-link"></i>
                      <input v-model="addForm.baseUrl" placeholder="http://192.168.1.20:8000/v1" spellcheck="false" autocomplete="off" required>
                    </span>
                    <span class="gva-tip">OpenAI 兼容接口，填到 /v1 为止</span>
                    <span v-if="editing && editProvider?.apiKeyMasked" class="gva-tip">当前 Key：<code>{{ editProvider.apiKeyMasked }}</code></span>
                  </label>
                  <div class="gva-row">
                    <label class="gva-field">
                      <span class="gva-field-name">API Key<i>可选</i></span>
                      <span class="gva-input">
                        <i class="fa-solid fa-key"></i>
                        <input v-model="addForm.apiKey" :type="showKey ? 'text' : 'password'" :placeholder="editing ? '不修改就留空' : '本地部署可留空'"
                               autocomplete="new-password" spellcheck="false">
                        <button type="button" class="gva-eye" :aria-label="showKey ? '隐藏' : '显示'" @click="showKey = !showKey">
                          <i :class="showKey ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                        </button>
                      </span>
                    </label>
                    <label class="gva-field">
                      <span class="gva-field-name">显示名称<i>可选</i></span>
                      <span class="gva-input">
                        <i class="fa-solid fa-tag"></i>
                        <input v-model="addForm.name" :placeholder="autoName" maxlength="100">
                      </span>
                    </label>
                  </div>
                </template>
                <template v-else>
                  <label class="gva-field">
                    <span class="gva-field-name">通道<b>*</b></span>
                    <span class="gva-input gva-select">
                      <i class="fa-solid fa-layer-group"></i>
                      <select v-model="addForm.providerId" required @change="addForm.model = ''">
                        <option value="" disabled>选择通道</option>
                        <option v-for="p in channels" :key="p.id" :value="p.id">{{ p.name }}</option>
                      </select>
                      <i class="fa-solid fa-chevron-down gva-caret"></i>
                    </span>
                    <span v-if="selectedChannel?.baseUrl" class="gva-tip gva-mono">{{ selectedChannel.baseUrl }}</span>
                  </label>
                </template>

                <div class="gva-divider"></div>

                <label class="gva-field">
                  <span class="gva-field-name">模型名称<b>*</b></span>
                  <span class="gva-input">
                    <i class="fa-solid fa-cube"></i>
                    <input v-model="addForm.model" placeholder="qwen2.5-vl-7b-instruct" spellcheck="false" autocomplete="off" required>
                  </span>
                  <span class="gva-tip">和服务端加载的模型名一致，可以在接口的 /v1/models 里查到</span>
                </label>
                <div v-if="modelChips.length" class="gva-chips">
                  <button v-for="m in modelChips" :key="m" type="button" class="gva-chip" :class="{ active: addForm.model === m }" @click="addForm.model = m">{{ m }}</button>
                </div>
              </div>
            </section>
          </div>

          <footer class="gva-foot">
            <span class="gva-foot-note">
              <template v-if="editing"><i class="fa-solid fa-circle-info"></i> 通道的其他设置在「大语言模型」里修改</template>
              <template v-else-if="addForm.source === 'new'"><i class="fa-solid fa-circle-info"></i> 会新建一个通道，在「大语言模型」里也能管理</template>
            </span>
            <button type="button" class="btn-secondary" :disabled="busy" @click="closeAdd">取消</button>
            <button type="submit" class="btn-create-agent" :disabled="!canAdd">
              <i :class="busy ? 'fa-solid fa-spinner fa-spin' : editing ? 'fa-solid fa-check' : 'fa-solid fa-plus'"></i>
              <span v-if="editing">{{ busy ? '正在保存…' : addForm.testAfter ? '保存并测试' : '保存' }}</span>
              <span v-else>{{ busy ? '正在添加…' : addForm.testAfter ? '添加并测试' : '添加' }}</span>
            </button>
          </footer>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../../api/http'
import { useToast } from '../../composables/useToast'
import { confirmDialog } from '../../composables/useConfirm'
import { useClientPagination } from '../../composables/useClientPagination'
import GatewayPagination from './GatewayPagination.vue'
import GatewayActiveCard from './GatewayActiveCard.vue'

const emit = defineEmits(['status'])
const { showToast } = useToast()

const items = ref([])
const providers = ref([])
const usage = ref(null)
const loading = ref(false)
const busy = ref(false)
const testing = ref('')
const addOpen = ref(false)
const addForm = reactive({ source: 'new', providerId: '', model: '', testAfter: true, baseUrl: '', apiKey: '', name: '', editItem: null })
const editing = computed(() => !!addForm.editItem)
const editProvider = computed(() => addForm.editItem ? providers.value.find(p => p.id === addForm.editItem.providerId) || null : null)
// 不是在图片理解页建的通道（备注不是「图片理解」）通常也给对话用
const editShared = computed(() => !!editProvider.value && (editProvider.value.remark || '') !== '图片理解')
const autoName = computed(() => {
  try {
    return '图片理解 · ' + new URL(addForm.baseUrl.trim()).host
  } catch {
    return '图片理解 · 自建模型'
  }
})
const canAdd = computed(() => !busy.value && addForm.model.trim()
  && (addForm.source === 'existing' ? !!addForm.providerId : !!addForm.baseUrl.trim()))

const key = (it) => it.providerId + '|' + it.model
const {
  page: visionPage,
  pageSize: visionPageSize,
  sizeOptions: visionSizeOptions,
  total: visionTotal,
  totalPages: visionTotalPages,
  pagedItems
} = useClientPagination(items, { storageKey: 'gatewayVisionPageSize', defaultSize: 10 })
const defaultItem = computed(() => items.value.find(i => i.isDefault) || null)
const fallbackItem = computed(() => items.value.find(i => i.isFallback) || null)
const channels = computed(() => providers.value.filter(p => p.protocol !== 'CUSTOM_HTTP' && p.configured))
const addModelOptions = computed(() => channels.value.find(p => p.id === addForm.providerId)?.modelList || [])
const selectedChannel = computed(() => channels.value.find(p => p.id === addForm.providerId) || null)
const showKey = ref(false)
// 已有通道：列出它的模型（带 vl 的排前面）；自建：给几个常见名称参考
const COMMON_VL = ['qwen2.5-vl-7b-instruct', 'qwen2.5-vl-32b-instruct', 'qwen3-vl-8b-instruct', 'internvl3-8b', 'minicpm-v']
const modelChips = computed(() => {
  if (editing.value) return (editProvider.value?.modelList || []).filter(m => m !== addForm.model).slice(0, 10)
  if (addForm.source === 'new') return COMMON_VL
  const list = [...addModelOptions.value]
  const isVl = m => /vl|vision|v-|minicpm|internvl|llava|ocr/i.test(m)
  return list.sort((a, b) => Number(isVl(b)) - Number(isVl(a))).slice(0, 10)
})
function closeAdd() {
  if (!busy.value) addOpen.value = false
}

function probeLabel(it) {
  return { SUCCESS: '能看图', WRONG: '没认对', FAILED: '调用失败' }[it.probeStatus] || '未测试'
}

function probeClass(it) {
  if (it.probeStatus === 'SUCCESS') return 'badge-success'
  if (it.probeStatus === 'FAILED' || it.probeStatus === 'WRONG') return 'badge-danger'
  return 'badge-warning'
}

function formatTime(t) {
  return t ? String(t).replace('T', ' ').slice(0, 16) : ''
}

async function load() {
  const [list, ov, ud] = await Promise.all([
    http.get('/api/model-gateway/vision-models'),
    http.get('/api/model-gateway'),
    http.get('/api/model-gateway/usage-defaults')
  ])
  if (list.success) items.value = list.data || []
  if (ov.success) providers.value = ov.data?.providers || []
  if (ud.success) usage.value = (ud.data || []).find(u => u.usage === 'VISION') || null
}

async function refresh() {
  loading.value = true
  try {
    await load()
  } finally {
    loading.value = false
  }
}

function openAdd() {
  Object.assign(addForm, {
    source: 'new', providerId: channels.value[0]?.id || '', model: '', testAfter: true, baseUrl: '', apiKey: '', name: '', editItem: null
  })
  showKey.value = false
  addOpen.value = true
}

function openEdit(it) {
  const p = providers.value.find(x => x.id === it.providerId)
  Object.assign(addForm, {
    source: 'new', providerId: it.providerId, model: it.model, testAfter: true,
    baseUrl: p?.baseUrl || '', apiKey: '', name: p?.name || it.providerName || '', editItem: { ...it }
  })
  showKey.value = false
  addOpen.value = true
}

/** 编辑：改通道的地址 / Key / 名称；改了模型名就换成新模型（旧的移出图片理解列表），默认或备用自动接替 */
async function saveEdit() {
  const it = addForm.editItem
  const p = editProvider.value
  const newModel = addForm.model.trim()
  const urlChanged = p && addForm.baseUrl.trim().replace(/\/+$/, '') !== (p.baseUrl || '').replace(/\/+$/, '')
  const keyChanged = !!addForm.apiKey.trim()
  const nameChanged = p && addForm.name.trim() && addForm.name.trim() !== p.name
  busy.value = true
  try {
    if (urlChanged || keyChanged || nameChanged) {
      const body = {}
      if (urlChanged) body.baseUrl = addForm.baseUrl.trim().replace(/\/+$/, '')
      if (keyChanged) body.apiKey = addForm.apiKey.trim()
      if (nameChanged) body.name = addForm.name.trim().slice(0, 100)
      const res = await http.put(`/api/model-gateway/providers/${encodeURIComponent(it.providerId)}`, body)
      if (!res.success) {
        showToast(res.message || '保存通道失败', 'error', 6000)
        return
      }
      if (urlChanged || keyChanged) await http.post(`/api/model-gateway/providers/${encodeURIComponent(it.providerId)}/probe`)
    }
    let target = it
    if (newModel !== it.model) {
      const res = await http.post('/api/model-gateway/vision-models', { providerId: it.providerId, model: newModel })
      if (!res.success) {
        showToast(res.message || '保存模型失败', 'error', 6000)
        return
      }
      target = res.data
      if (!it.isDefault && !it.isFallback) {
        await http.post('/api/model-gateway/vision-models/remove', { providerId: it.providerId, model: it.model })
      }
    }
    addOpen.value = false
    await load()
    const renamed = newModel !== it.model
    if (addForm.testAfter || renamed) {
      await test(target)
      const now = items.value.find(x => key(x) === key(target))
      // 改名后测试通过：接替原来的默认 / 备用，再移除旧模型
      if (renamed && (it.isDefault || it.isFallback)) {
        if (now?.probeStatus === 'SUCCESS') {
          if (it.isDefault) setDefault(now)
          else setFallback(now)
          await http.post('/api/model-gateway/vision-models/remove', { providerId: it.providerId, model: it.model })
          await load()
        } else {
          showToast(`新模型测试没通过，${it.model} 仍是${it.isDefault ? '默认' : '备用'}`, 'warning', 6000)
        }
      }
    } else {
      showToast('已保存', 'success')
    }
  } finally {
    busy.value = false
  }
}

/** 填写地址：先建一个 OpenAI 兼容通道（只放这个模型），再把它加为图片理解模型 */
async function createChannel() {
  const model = addForm.model.trim()
  const res = await http.post('/api/model-gateway/providers', {
    vendor: 'CUSTOM',
    protocol: 'OPENAI',
    customConfig: JSON.stringify({ headers: {}, webSearch: false }),
    name: (addForm.name.trim() || autoName.value).slice(0, 100),
    baseUrl: addForm.baseUrl.trim().replace(/\/+$/, ''),
    // 本地模型多数不校验 Key，平台要求通道有 Key 才算配置好，留空时填 EMPTY
    apiKey: addForm.apiKey.trim() || 'EMPTY',
    defaultModel: model,
    models: model,
    timeoutMs: 60000,
    supportsTools: false,
    supportsToolChoiceRequired: false,
    modelSizeTier: 'STANDARD_7B_PLUS',
    contextWindow: 0,
    remark: '图片理解',
    enabled: true
  })
  if (!res.success) {
    showToast(res.message || '保存通道失败', 'error', 6000)
    return null
  }
  const id = res.data?.id
  // 新通道先做一次连通测试，否则会显示「通道不可用」
  if (id) await http.post(`/api/model-gateway/providers/${encodeURIComponent(id)}/probe`)
  return id
}

async function add() {
  busy.value = true
  let providerId = addForm.providerId
  if (addForm.source === 'new') {
    providerId = await createChannel()
    if (!providerId) {
      busy.value = false
      return
    }
  }
  const res = await http.post('/api/model-gateway/vision-models', { providerId, model: addForm.model.trim() })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '添加失败', 'error')
    return
  }
  addOpen.value = false
  await load()
  if (addForm.testAfter) await test(res.data)
  else showToast('已添加', 'success')
}

async function test(it) {
  testing.value = key(it)
  const res = await http.post('/api/model-gateway/vision-models/test', { providerId: it.providerId, model: it.model })
  testing.value = ''
  if (!res.success) {
    showToast(res.message || '测试失败', 'error')
    return
  }
  const ok = res.data?.probeStatus === 'SUCCESS'
  showToast(res.data?.probeMessage || (ok ? '能看图' : '测试未通过'), ok ? 'success' : 'warning', 5000)
  await load()
}

async function saveUsage(body, done) {
  busy.value = true
  const res = await http.put('/api/model-gateway/usage-defaults/VISION', body)
  busy.value = false
  if (!res.success) {
    showToast(res.message || '保存失败', 'error')
    return
  }
  showToast(done, 'success')
  await load()
}

function setDefault(it) {
  const fb = fallbackItem.value && key(fallbackItem.value) !== key(it) ? fallbackItem.value : null
  saveUsage({ providerId: it.providerId, model: it.model, fallbackProviderId: fb?.providerId || null, fallbackModel: fb?.model || null },
    `已把 ${it.model} 设为默认的图片理解模型`)
}

function setFallback(it) {
  const d = defaultItem.value
  if (!d) return
  saveUsage({ providerId: d.providerId, model: d.model, fallbackProviderId: it.providerId, fallbackModel: it.model },
    `已把 ${it.model} 设为备用`)
}

function clearFallback() {
  const d = defaultItem.value
  if (!d) return
  saveUsage({ providerId: d.providerId, model: d.model, fallbackProviderId: null, fallbackModel: null }, '已取消备用')
}

async function remove(it) {
  if (!(await confirmDialog({ title: `移除「${it.model}」？`, message: '只是不再作为图片理解模型，通道和模型本身不会删除。', confirmText: '移除', tone: 'danger' }))) return
  busy.value = true
  const res = await http.post('/api/model-gateway/vision-models/remove', { providerId: it.providerId, model: it.model })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '移除失败', 'error')
    return
  }
  showToast('已移除', 'success')
  await load()
}

const status = computed(() => {
  if (defaultItem.value) return { state: 'ok', text: '默认：' + defaultItem.value.model }
  return { state: 'warn', text: '未设置，只用 OCR' }
})
watch(status, (v) => emit('status', v), { immediate: true })

defineExpose({ refresh, applyAssistantUiEffect: async () => { await refresh(); return true } })

onMounted(refresh)
</script>

<style scoped src="../../assets/gateway.css"></style>

<style scoped>
.gv-tag { padding: 0 6px; font-size: 11px; line-height: 18px; border-radius: 9px; }
.gv-tag.is-local { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.gv-tag.is-cloud { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.gv-bad { color: var(--accent-rose, #f43f5e); }
.gv-warn { color: var(--accent-amber, #d97706); }
.gv-fallback { color: var(--accent-blue); background: rgba(59, 130, 246, 0.1); }
.gv-warn-line { margin: -6px 2px 12px; font-size: 12px; color: var(--accent-amber, #d97706); }
.gv-muted { font-size: 12px; color: var(--text-muted); }
.gv-use-btns { display: flex; align-items: center; gap: 10px; }
.gv-link { padding: 0; font: inherit; font-size: 12px; color: var(--brand-text, var(--accent-blue)); background: none; border: none; cursor: pointer; }
.gv-link:disabled { opacity: 0.5; cursor: not-allowed; }
.gv-probe-msg { max-width: 320px; margin-top: 2px; font-size: 12px; line-height: 1.5; color: var(--accent-rose, #f43f5e); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.gv-hint { margin: 10px 2px 0; font-size: 12px; line-height: 1.6; color: var(--text-muted); }
.gv-modal { max-width: 520px; width: 100%; }

/* ---------- 添加图片理解模型弹窗 ---------- */
.gva { width: min(900px, 96vw); max-width: 900px; padding: 0; overflow: hidden; border-radius: 16px; }
.gva form { display: flex; flex-direction: column; max-height: min(86vh, 760px); }
.gva-head { display: flex; align-items: flex-start; gap: 14px; padding: 22px 24px 18px; border-bottom: 1px solid var(--border-color); }
.gva-head-icon { flex: none; width: 40px; height: 40px; display: grid; place-items: center; font-size: 17px; border-radius: 12px; color: var(--accent-blue); background: color-mix(in srgb, var(--accent-blue) 12%, transparent); }
.gva-head-text { flex: 1; min-width: 0; }
.gva-head-text h3 { margin: 0; font-size: 16px; font-weight: 650; color: var(--text-primary); }
.gva-head-text p { margin: 4px 0 0; font-size: 12.5px; line-height: 1.55; color: var(--text-muted); }
.gva-close { flex: none; width: 30px; height: 30px; display: grid; place-items: center; color: var(--text-muted); background: transparent; border: none; border-radius: 8px; cursor: pointer; transition: background 0.15s, color 0.15s; }
.gva-close:hover { color: var(--text-primary); background: var(--bg-input); }
.gva-body { flex: 1; overflow: auto; display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 0; padding: 0; }
.gva-side { display: flex; flex-direction: column; gap: 20px; padding: 20px 20px 22px 24px; border-right: 1px solid var(--border-color); background: color-mix(in srgb, var(--bg-input) 55%, var(--bg-card)); }
.gva-main { padding: 20px 24px 22px; }
.gva-main .gva-card { flex: 1; }
.gva-section { display: flex; flex-direction: column; gap: 10px; }
.gva-label { font-size: 12px; font-weight: 600; letter-spacing: 0.02em; color: var(--text-muted); }

.gva-sources { display: flex; flex-direction: column; gap: 10px; }
.gva-source { position: relative; display: flex; align-items: flex-start; gap: 12px; padding: 14px; text-align: left; font: inherit; color: inherit; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; transition: border-color 0.15s, box-shadow 0.15s, background 0.15s; }
.gva-source:hover:not(:disabled) { border-color: color-mix(in srgb, var(--accent-blue) 45%, var(--border-color)); }
.gva-source.active { border-color: var(--accent-blue); background: color-mix(in srgb, var(--accent-blue) 5%, var(--bg-card)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 12%, transparent); }
.gva-source:disabled { opacity: 0.5; cursor: not-allowed; }
.gva-source-icon { flex: none; width: 32px; height: 32px; display: grid; place-items: center; font-size: 14px; border-radius: 9px; color: var(--text-secondary); background: var(--bg-input); transition: color 0.15s, background 0.15s; }
.gva-source.active .gva-source-icon { color: #fff; background: var(--accent-blue); }
.gva-source-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding-right: 16px; }
.gva-source-text strong { font-size: 13.5px; font-weight: 600; color: var(--text-primary); }
.gva-source-text em { font-style: normal; font-size: 12px; line-height: 1.45; color: var(--text-muted); }
.gva-check { position: absolute; top: 12px; right: 12px; font-size: 14px; color: var(--accent-blue); opacity: 0; transform: scale(0.7); transition: opacity 0.15s, transform 0.15s; }
.gva-source.active .gva-check { opacity: 1; transform: scale(1); }

.gva-card { display: flex; flex-direction: column; gap: 14px; padding: 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-input); }
.gva-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.gva-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.gva-field-name { display: flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
.gva-field-name b { font-weight: 500; color: var(--accent-rose, #f43f5e); }
.gva-field-name i { margin-left: 2px; padding: 0 6px; font-style: normal; font-size: 10.5px; line-height: 16px; border-radius: 8px; color: var(--text-muted); background: var(--bg-card); border: 1px solid var(--border-color); }
.gva-input { position: relative; display: flex; align-items: center; height: 38px; padding: 0 10px 0 34px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 9px; transition: border-color 0.15s, box-shadow 0.15s; }
.gva-input:focus-within { border-color: var(--accent-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 14%, transparent); }
.gva-input > i:first-child { position: absolute; left: 12px; font-size: 12.5px; color: var(--text-muted); pointer-events: none; }
.gva-input input, .gva-input select { flex: 1; min-width: 0; height: 100%; padding: 0; font: inherit; font-size: 13.5px; color: var(--text-primary); background: transparent; border: none; outline: none; }
.gva-input input::placeholder { color: var(--text-muted); opacity: 0.75; }
.gva-select select { appearance: none; cursor: pointer; padding-right: 20px; }
.gva-caret { position: absolute; right: 12px; font-size: 10px; color: var(--text-muted); pointer-events: none; }
.gva-eye { flex: none; width: 26px; height: 26px; display: grid; place-items: center; margin-right: -4px; color: var(--text-muted); background: transparent; border: none; border-radius: 6px; cursor: pointer; }
.gva-eye:hover { color: var(--text-primary); background: var(--bg-input); }
.gva-tip { font-size: 11.5px; color: var(--text-muted); }
.gva-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gva-divider { height: 1px; margin: 2px 0; background: var(--border-color); }
.gva-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: -4px; }
.gva-chip { max-width: 100%; padding: 3px 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: inherit; font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--text-secondary); background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer; transition: border-color 0.15s, color 0.15s; }
.gva-chip:hover { color: var(--accent-blue); border-color: color-mix(in srgb, var(--accent-blue) 45%, var(--border-color)); }
.gva-chip.active { color: var(--accent-blue); border-color: var(--accent-blue); background: color-mix(in srgb, var(--accent-blue) 8%, var(--bg-card)); }

.gva-info { display: flex; align-items: center; gap: 12px; padding: 14px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.gva-info-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.gva-info-text strong { font-size: 13.5px; font-weight: 600; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gva-info-text em { font-style: normal; font-size: 11.5px; color: var(--text-muted); }
.gva-source-icon.is-on { color: #fff; background: var(--accent-blue); }
.gva-warn, .gva-note { margin: 0; padding: 9px 11px; font-size: 12px; line-height: 1.55; border-radius: 9px; }
.gva-warn { color: var(--accent-amber, #d97706); background: color-mix(in srgb, var(--accent-amber, #d97706) 10%, transparent); }
.gva-note { color: var(--text-secondary); background: var(--bg-card); border: 1px solid var(--border-color); }
.gva-warn i, .gva-note i { margin-right: 4px; }
.gva-tip code { font-size: 11px; }
.gva-test { display: flex; align-items: center; gap: 12px; margin-top: auto; padding: 14px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); cursor: pointer; }
.gva-test-text { flex: 1; display: flex; flex-direction: column; gap: 3px; }
.gva-test-text strong { font-size: 13.5px; font-weight: 600; color: var(--text-primary); }
.gva-test-text em { font-style: normal; font-size: 12px; color: var(--text-muted); }
.gva-switch { position: relative; flex: none; width: 38px; height: 22px; }
.gva-switch input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
.gva-switch span { position: absolute; inset: 0; border-radius: 999px; background: var(--border-color); transition: background 0.2s; pointer-events: none; }
.gva-switch span::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2); transition: transform 0.2s; }
.gva-switch input:checked + span { background: var(--accent-blue); }
.gva-switch input:checked + span::after { transform: translateX(16px); }
.gva-switch input:focus-visible + span { box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 25%, transparent); }

.gva-foot { display: flex; align-items: center; gap: 10px; padding: 14px 24px; border-top: 1px solid var(--border-color); background: var(--bg-input); }
.gva-foot-note { flex: 1; min-width: 0; font-size: 12px; color: var(--text-muted); }
.gva-foot-note i { margin-right: 4px; }
.gva-foot .btn-create-agent, .gva-foot .btn-secondary { height: 36px; }

@media (max-width: 760px) {
  .gva-body { grid-template-columns: 1fr; }
  .gva-side { border-right: none; border-bottom: 1px solid var(--border-color); }
  .gva-row { grid-template-columns: 1fr; }
  .gva-foot-note { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .gva *, .gva *::after { transition: none !important; }
}
</style>
