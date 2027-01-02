<template>
  <div class="mcp-panel">
    <div class="mcp-intro">
      <div class="mcp-intro-text">
        <b>{{ $t('m2996') }}</b>
        <span>{{ $t('m2997') }}</span>
      </div>
      <div class="mcp-intro-actions">
        <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="load">
          <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
        </button>
        <button type="button" class="btn-create-agent btn-tool-add" @click="openCreate">
          <i class="fa-solid fa-plus"></i>
          <span>{{ $t('m2998') }}</span>
        </button>
      </div>
    </div>

    <div v-if="loading && !servers.length" class="tools-mgmt-empty">
      <i class="fa-solid fa-circle-notch fa-spin"></i>
      <span>{{ $t('m2999') }}</span>
    </div>
    <div v-else-if="!servers.length" class="tools-mgmt-empty">
      <i class="fa-solid fa-plug"></i>
      <span>{{ $t('m3000') }}</span>
    </div>

    <article v-for="server in pagedServers" :data-mcp-id="server.id" :key="server.id" class="mcp-server" :class="{ disabled: !server.enabled }">
      <header class="mcp-server-head" @click="toggleExpand(server.id)">
        <i class="fa-solid mcp-chevron" :class="expanded[server.id] ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
        <div class="mcp-server-main">
          <div class="mcp-server-title">
            <h4>{{ server.name }}</h4>
            <span class="tools-prefix-badge">{{ server.slug }}</span>
            <span class="tools-cat-tag" :class="statusClass(server)">{{ statusLabel(server) }}</span>
            <span v-if="server.pendingToolCount" class="tools-cat-tag warn">{{ server.pendingToolCount }} {{ $t('m3001') }}</span>
            <span v-if="server.allowPrivateAddress" class="tools-cat-tag muted" :title="$t('m3002')">{{ $t('m3003') }}</span>
          </div>
          <div class="mcp-server-sub">
            <code>{{ server.url }}</code>
            <span>{{ server.transport === 'SSE' ? 'SSE' : 'Streamable HTTP' }}</span>
            <span>{{ $t('m1827') }} {{ server.enabledToolCount }} / {{ server.toolCount }} {{ $t('m3004') }}</span>
          </div>
          <div v-if="server.lastMessage" class="mcp-server-msg" :class="{ fail: server.lastStatus === 'FAILED' }">
            {{ server.lastMessage }}<template v-if="server.lastCheckedAt"> · {{ formatTime(server.lastCheckedAt) }}</template>
          </div>
        </div>
        <div class="mcp-server-actions" @click.stop>
          <button type="button" class="mcp-btn" :disabled="busy === server.id" :title="$t('m3005')" @click="refresh(server)">
            <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': busy === server.id }"></i>
            <span>{{ $t('m3006') }}</span>
          </button>
          <button type="button" class="mcp-btn" :disabled="busy === server.id" @click="openEdit(server)">
            <i class="fa-solid fa-pen"></i>
            <span>{{ $t('m1484') }}</span>
          </button>
          <label class="switch" :title="server.enabled ? $t('m3007') : $t('m3008')">
            <input type="checkbox" :checked="server.enabled" :disabled="busy === server.id" @change="toggleServer(server, $event.target.checked)">
            <span class="slider-toggle"></span>
          </label>
          <button type="button" class="btn-tool-icon-danger" :disabled="busy === server.id" :title="$t('m3009')" @click="removeServer(server)">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      </header>

      <div v-if="expanded[server.id]" class="mcp-tools">
        <p v-if="!server.tools.length" class="mcp-tools-empty">{{ $t('m3010') }}</p>
        <div v-for="tool in server.tools" :key="tool.id" class="mcp-tool" :class="{ off: !tool.enabled }">
          <div class="mcp-tool-main">
            <div class="mcp-tool-title">
              <b>{{ tool.title || tool.toolName }}</b>
              <code>{{ tool.functionName }}</code>
              <span class="tools-cat-tag" :class="reviewClass(tool)">{{ reviewLabel(tool) }}</span>
              <span v-if="tool.writeOperation" class="tools-cat-tag warn" :title="$t('m3011')">{{ $t('m3012') }}</span>
            </div>
            <p class="mcp-tool-desc">{{ tool.description || $t('m3013') }}</p>
            <div class="mcp-tool-meta">
              <span v-if="paramNames(tool).length">{{ $t('m3014') }}{{ paramNames(tool).join('、') }}</span>
              <span v-else>{{ $t('m3015') }}</span>
              <span v-if="tool.totalCalls">{{ $t('m3016') }} {{ tool.monthCalls }} {{ $t('m3017') }} {{ tool.totalCalls }} {{ $t('m0273') }}<template v-if="tool.monthSuccessRate != null"> {{ $t('m3018') }} {{ Math.round(tool.monthSuccessRate * 100) }}%</template></span>
              <button type="button" class="mcp-link" @click="schemaTool = tool">{{ $t('m3019') }}</button>
            </div>
            <div v-if="tool.similarTools?.length" class="mcp-tool-warn">
              <i class="fa-solid fa-triangle-exclamation"></i>
              {{ $t('m3020') }}{{ tool.similarTools.join('、') }}{{ $t('m3021') }}
            </div>
          </div>
          <div class="mcp-tool-side">
            <select class="tool-form-select mcp-cat-select" :value="tool.category || 'OTHER'" :disabled="busyTool === tool.id" :title="$t('m3022')" @change="updateTool(server, tool, { category: $event.target.value })">
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.label }}</option>
            </select>
            <label class="switch" :title="tool.reviewStatus === 'REMOVED' ? $t('m3023') : (tool.enabled ? $t('m1373') : $t('m3024'))">
              <input type="checkbox" :checked="tool.enabled" :disabled="busyTool === tool.id || tool.reviewStatus === 'REMOVED'" @change="toggleTool(server, tool, $event)">
              <span class="slider-toggle"></span>
            </label>
          </div>
        </div>
      </div>
    </article>
    <GatewayPagination
      v-model:page="serverPage"
      v-model:page-size="serverPageSize"
      :total="serverTotal"
      :total-pages="serverTotalPages"
      :size-options="serverSizeOptions"
      :unit="$t('m3025')"
    />

    <div v-if="editorOpen" class="tool-modal-backdrop" @click.self="editorOpen = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-plug mcp-title-icon"></i>
            <span>{{ form.id ? $t('m3026', { p0: form.name }) : $t('m2998') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="editorOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <div class="tool-form-group">
            <label class="tool-form-label"><span>{{ $t('m3027') }}</span></label>
            <input v-model="form.name" class="tool-form-input" maxlength="60" :placeholder="$t('m3028')">
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m3029') }}</span>
              <span class="label-sub">{{ $t('m3030') }}</span>
            </label>
            <input v-model="form.slug" class="tool-form-input" maxlength="16" :disabled="!!form.id" :placeholder="$t('m3031')">
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m3032') }}</span>
              <span v-if="form.id" class="label-sub">{{ $t('m3033') }}</span>
            </label>
            <input v-model="form.url" class="tool-form-input" placeholder="https://mcp.example.com/mcp">
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label"><span>{{ $t('m3034') }}</span></label>
            <select v-model="form.transport" class="tool-form-select">
              <option value="STREAMABLE_HTTP">{{ $t('m3035') }}</option>
              <option value="SSE">{{ $t('m3036') }}</option>
            </select>
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label"><span>{{ $t('m3037') }}</span></label>
            <select v-model="form.authType" class="tool-form-select">
              <option value="NONE">{{ $t('m3038') }}</option>
              <option value="BEARER">Bearer Token</option>
              <option value="HEADERS">{{ $t('m3039') }}</option>
            </select>
          </div>
          <div v-if="form.authType === 'BEARER'" class="tool-form-group">
            <label class="tool-form-label">
              <span>Token</span>
              <span v-if="canReuseAuth" class="label-sub">{{ $t('m3040') }}</span>
            </label>
            <input v-model="form.authSecret" class="tool-form-input" type="password" autocomplete="new-password" :placeholder="canReuseAuth ? $t('m3041') : $t('m3042')">
          </div>
          <div v-if="form.authType === 'HEADERS'" class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m3043') }}</span>
              <span v-if="canReuseAuth" class="label-sub">{{ $t('m3040') }}</span>
            </label>
            <textarea v-model="form.authSecret" class="tool-form-input mcp-headers" rows="3" placeholder='{"X-Api-Key": "..."}'></textarea>
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m3044') }}</span>
              <span class="label-sub">({{ form.timeoutSeconds }} {{ $t('m3045') }}</span>
            </label>
            <div class="tool-range-row">
              <input v-model.number="form.timeoutSeconds" type="range" min="3" max="120" class="tool-range-slider">
              <input v-model.number="form.timeoutSeconds" type="number" min="3" max="300" class="tool-form-input tool-range-num">
            </div>
          </div>
          <label class="mcp-check">
            <input v-model="form.allowPrivateAddress" type="checkbox">
            <span>{{ $t('m3046') }}</span>
          </label>
          <p class="mcp-check-hint">{{ $t('m3047') }}</p>

          <CredentialTestSelector v-if="form.authType !== 'NONE'" v-model="testSource"
            :active="activeAuth" :choices="testChoices" :testing="testing" @test="testDraft"
            :hint="form.authSecret.trim() ? $t('m3048') : ''" />
          <div v-else-if="form.id" class="label-sub">{{ $t('m3049') }}{{ activeAuth }}</div>
          <div v-if="testResult" class="mcp-test-result" :class="testResult.success ? 'ok' : 'fail'">
            <i :class="testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation'"></i>
            <span>{{ testResult.message }}</span>
          </div>
        </div>
        <div class="tool-modal-footer">
          <button type="button" class="btn-modal-cancel" @click="editorOpen = false">{{ $t('m0175') }}</button>
          <button type="button" class="btn-modal-cancel" v-if="form.authType === 'NONE'" :disabled="testing" @click="testDraft">
            {{ testing ? $t('m0967') : $t('m0968') }}
          </button>
          <button type="button" class="btn-modal-save" :disabled="saving" @click="save">
            {{ saving ? $t('m3050') : $t('m0382') }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="schemaTool" class="tool-modal-backdrop" @click.self="schemaTool = null">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-code mcp-title-icon"></i>
            <span>{{ $t('m3051') }} {{ schemaTool.toolName }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="schemaTool = null">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <p class="mcp-tool-desc">{{ schemaTool.description }}</p>
          <pre class="mcp-schema">{{ JSON.stringify(schemaTool.inputSchema, null, 2) }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { confirmDialog } from '../composables/useConfirm'
import { findAssistantResource, fillAssistantDraft } from '../composables/useAssistantUiBridge'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useClientPagination } from '../composables/useClientPagination'
import CredentialTestSelector from './CredentialTestSelector.vue'
import { useTestSource } from '../composables/useTestSource'
import { useConnectionTest } from '../composables/useConnectionTest'
import GatewayPagination from './gateway/GatewayPagination.vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import {
  animateFieldType,
  finishCopilotHud,
  highlightFieldStep,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement
} from '../composables/useAssistantUiBridge'

const emit = defineEmits(['changed'])
const { showToast } = useToast()

const categories = [
  { id: 'SEARCH', get label() { return t('m3052') } },
  { id: 'MAP', get label() { return t('m3053') } },
  { id: 'DATABASE', get label() { return t('m3054') } },
  { id: 'FILE', get label() { return t('m3055') } },
  { id: 'OTHER', get label() { return t('m3056') } }
]

const servers = ref([])
// 分页：每页条数记在本机
const {
  page: serverPage,
  pageSize: serverPageSize,
  sizeOptions: serverSizeOptions,
  total: serverTotal,
  totalPages: serverTotalPages,
  pagedItems: pagedServers
} = useClientPagination(servers, { storageKey: 'mcpServersPageSize', defaultSize: 10, sizeOptions: [5, 10, 20, 50] })

/** 翻到某个服务所在的页，AI 助手定位时用 */
function showServerPage(server) {
  const index = servers.value.findIndex(s => s.id === server.id)
  if (index >= 0) serverPage.value = Math.floor(index / serverPageSize.value) + 1
}
const loading = ref(false)
const busy = ref('')
const busyTool = ref('')
const expanded = reactive({})
const editorOpen = ref(false)
const saving = ref(false)
const schemaTool = ref(null)
const form = reactive(emptyForm())

function emptyForm() {
  return {
    id: '', name: '', slug: '', url: '', transport: 'STREAMABLE_HTTP', authType: 'NONE', authSecret: '',
    savedAuthType: '', timeoutSeconds: 30, allowPrivateAddress: false
  }
}

async function load() {
  loading.value = true
  const res = await http.get('/api/mcp-servers')
  loading.value = false
  if (res.success) {
    servers.value = res.data || []
    emit('changed', servers.value)
  } else {
    showToast(res.message || t('m3057'), 'error')
  }
}

function replaceServer(view) {
  const index = servers.value.findIndex(s => s.id === view.id)
  if (index >= 0) servers.value.splice(index, 1, view)
  else {
    servers.value.push(view)
    // 新加的服务排在最后，翻到它所在的页
    showServerPage(view)
  }
  emit('changed', servers.value)
}

function toggleExpand(id) {
  expanded[id] = !expanded[id]
}

function statusLabel(server) {
  if (!server.enabled) return t('m0185')
  if (server.lastStatus === 'OK') return t('m3058')
  if (server.lastStatus === 'FAILED') return t('m3059')
  return t('m1089')
}

function statusClass(server) {
  if (!server.enabled) return 'muted'
  if (server.lastStatus === 'OK') return 'ok'
  if (server.lastStatus === 'FAILED') return 'warn'
  return 'muted'
}

function reviewLabel(tool) {
  if (tool.reviewStatus === 'APPROVED') return tool.enabled ? t('m1827') : t('m3060')
  if (tool.reviewStatus === 'CHANGED') return t('m3061')
  if (tool.reviewStatus === 'REMOVED') return t('m3062')
  return t('m1563')
}

function reviewClass(tool) {
  if (tool.reviewStatus === 'APPROVED') return tool.enabled ? 'ok' : 'muted'
  if (tool.reviewStatus === 'REMOVED') return 'muted'
  return 'warn'
}

function paramNames(tool) {
  return Object.keys(tool.inputSchema?.properties || {})
}

function formatTime(value) {
  return String(value || '').replace('T', ' ').slice(5, 16)
}

function openCreate() {
  Object.assign(form, emptyForm())
  testResult.value = null
  editorOpen.value = true
}

function openEdit(server) {
  Object.assign(form, emptyForm(), {
    id: server.id, name: server.name, slug: server.slug, url: server.url, transport: server.transport,
    authType: server.authType, savedAuthType: server.hasAuth ? server.authType : '', timeoutSeconds: server.timeoutSeconds || 30,
    allowPrivateAddress: !!server.allowPrivateAddress
  })
  testResult.value = null
  editorOpen.value = true
}

function payload() {
  return {
    name: form.name.trim(),
    slug: form.id ? undefined : (form.slug.trim() || undefined),
    url: form.url.trim(),
    transport: form.transport,
    authType: form.authType,
    authSecret: form.authSecret.trim() || undefined,
    timeoutSeconds: Number(form.timeoutSeconds) || 30,
    allowPrivateAddress: !!form.allowPrivateAddress
  }
}

const canReuseAuth = computed(() => form.authType === form.savedAuthType)
const activeAuth = computed(() => {
  if (!form.id) return t('m3063')
  if (!form.savedAuthType) return t('m3064')
  return form.savedAuthType === 'BEARER' ? t('m3065') : t('m3066')
})
const testChoices = computed(() => {
  const type = form.authType === 'BEARER' ? 'Token' : t('m3067')
  return [
    { id: 'SAVED', label: t('m3068') + type, available: canReuseAuth.value, reason: t('m2338') },
    { id: 'DRAFT', label: t('m3069') + type, available: !!form.authSecret.trim(), reason: t('m3070') }
  ]
})
const testSource = useTestSource(editorOpen, () => form.authType, testChoices)
const { testing, testResult, runTest } = useConnectionTest([editorOpen, form, testSource])

watch(() => form.authType, () => { form.authSecret = '' }, { flush: 'sync' })

function testDraft() {
  if (form.authType !== 'NONE' && !testSource.value) return
  const query = form.id ? '?id=' + encodeURIComponent(form.id) : ''
  const body = payload()
  if (testSource.value !== 'DRAFT') delete body.authSecret
  return runTest(() => http.post('/api/mcp-servers/test' + query, body))
}

async function save() {
  if (saving.value) return
  if (!form.name.trim()) {
    showToast(t('m3071'), 'warning')
    return
  }
  saving.value = true
  const res = form.id
    ? await http.put(`/api/mcp-servers/${form.id}`, payload())
    : await http.post('/api/mcp-servers', payload())
  saving.value = false
  if (!res.success) {
    showToast(res.message || t('m0181'), 'error')
    return
  }
  const created = !form.id
  editorOpen.value = false
  replaceServer(res.data)
  if (created) {
    expanded[res.data.id] = true
    await refresh(res.data)
  } else {
    showToast(res.message || t('m1528'), 'success', 1800)
  }
}

async function refresh(server) {
  busy.value = server.id
  const res = await http.post(`/api/mcp-servers/${server.id}/refresh`)
  busy.value = ''
  if (res.success && res.data) {
    replaceServer(res.data)
    expanded[server.id] = true
    showToast(res.message || t('m3072'), 'success', 2500)
  } else {
    showToast(res.message || t('m3073'), 'error', 4000)
    await load()
  }
}

async function toggleServer(server, enabled) {
  busy.value = server.id
  const res = await http.patch(`/api/mcp-servers/${server.id}/enabled`, { enabled })
  busy.value = ''
  if (res.success && res.data) {
    replaceServer(res.data)
    showToast(res.message || t('m3074'), 'success', 1800)
  } else {
    showToast(res.message || t('m0946'), 'error')
    await load()
  }
  return res.success
}

async function removeServer(server) {
  if (!await confirmDialog(t('m3075', { p0: server.name, p1: server.toolCount }))) return
  busy.value = server.id
  const res = await http.del(`/api/mcp-servers/${server.id}`)
  busy.value = ''
  if (res.success) {
    showToast(res.message || t('m2200'), 'success', 1800)
    await load()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

async function toggleTool(server, tool, event) {
  const enabled = event.target.checked
  const body = { enabled }
  if (enabled && tool.writeOperation) {
    const ok = await confirmDialog(t('m3076', { p0: tool.title || tool.toolName }))
    if (!ok) {
      event.target.checked = false
      return
    }
    body.confirmWrite = true
  }
  const ok = await updateTool(server, tool, body)
  if (!ok) event.target.checked = tool.enabled
}

async function updateTool(server, tool, body) {
  busyTool.value = tool.id
  const res = await http.patch(`/api/mcp-servers/${server.id}/tools/${tool.id}`, body)
  busyTool.value = ''
  if (!res.success) {
    showToast(res.message || t('m0181'), 'error', 4000)
    return false
  }
  // 启用状态和类别会影响其它工具的「同类已启用」提示，整个服务重新取一次
  const fresh = await http.get(`/api/mcp-servers/${server.id}`)
  if (fresh.success && fresh.data) replaceServer(fresh.data)
  return true
}

async function applyAssistantUiEffect(effect) {
  if (!effect) return
  if (effect.kind === 'console_form') {
    if (editorOpen.value) return false
    const { operation, resourceRef, formData } = effect
    if (operation === 'mcp_create') openCreate()
    else {
      await load()
      const server = findAssistantResource(servers.value, resourceRef)
      if (!server) return false
      if (operation === 'mcp_focus') {
        showServerPage(server)
        await nextTick()
        return !!spotlightElement(`[data-mcp-id="${CSS.escape(String(server.id))}"]`)
      }
      if (operation === 'mcp_enable' || operation === 'mcp_disable') {
        const enabled = operation === 'mcp_enable'
        if (!!server.enabled === enabled) return false
        if (!await confirmDialog(t('m3077', { p0: enabled ? t('m0187') : t('m1373'), p1: server.name }))) return true
        return toggleServer(server, enabled)
      }
      if (operation !== 'mcp_edit') return false
      openEdit(server)
    }
    fillAssistantDraft(form, formData, ['name'])
    return true
  }
  if (effect.kind === 'resource_created' && effect.formData) {
    const fd = effect.formData
    showCopilotHud(t('m3078'), 'running', 12000)
    await pressElement('.mcp-intro .btn-create-agent, .btn-create-agent', 320)
    Object.assign(form, emptyForm())
    editorOpen.value = true
    await nextTick()
    await sleep(240)
    try {
      const dlg = '.tool-modal-dialog'
      const inputs = document.querySelectorAll(`${dlg} input[type="text"], ${dlg} input[type="url"], ${dlg} input:not([type])`)
      if (fd.name) {
        showCopilotHud(t('m3079', { p0: fd.name }), 'running', 12000)
        await animateFieldType('mcp-name', (v) => { form.name = v }, inputs[0], fd.name, 400)
      }
      if (fd.url) {
        showCopilotHud(t('m3080'), 'running', 12000)
        await animateFieldType('mcp-url', (v) => { form.url = v }, inputs[1], fd.url, 440)
      }
      if (fd.transport) {
        await highlightFieldStep(`${dlg} select`, () => { form.transport = fd.transport })
      }
      showCopilotHud(t('m3081'), 'running', 10000)
      await pressElement(`${dlg} .btn-modal-save`, 400)
    } finally {
      editorOpen.value = false
    }
  }
  await load()
  await nextTick()
  spotlightElement('.mcp-server-card, .mcp-panel', { durationMs: 2200, variant: 'flash' })
  finishCopilotHud(effect.label || t('m3082'))
}

onMounted(load)
defineExpose({ load, applyAssistantUiEffect })
</script>

<style scoped>
.mcp-intro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
  padding: 10px 14px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-card);
}

.mcp-intro-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.5;
}

.mcp-intro-text b {
  font-size: 13px;
  color: var(--text-primary);
}

.mcp-intro-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.mcp-server {
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-card);
  margin-bottom: 12px;
  overflow: hidden;
}

.mcp-server.disabled .mcp-server-main {
  opacity: 0.6;
}

.mcp-server-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  cursor: pointer;
}

.mcp-chevron {
  margin-top: 4px;
  width: 12px;
  font-size: 11px;
  color: var(--text-muted);
}

.mcp-server-main {
  flex: 1;
  min-width: 0;
}

.mcp-server-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.mcp-server-title h4 {
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
}

.mcp-server-sub {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.mcp-server-sub code {
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 11.5px;
}

.mcp-server-msg {
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.mcp-server-msg.fail {
  color: var(--accent-amber);
}

.mcp-server-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.mcp-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
}

.mcp-btn:hover:not(:disabled) {
  border-color: var(--border-hover);
  color: var(--text-primary);
}

.mcp-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.mcp-tools {
  border-top: 1px solid var(--border-color);
  padding: 4px 16px 8px 40px;
}

.mcp-tools-empty {
  margin: 12px 0;
  font-size: 12px;
  color: var(--text-muted);
}

.mcp-tool {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px dashed var(--border-color);
}

.mcp-tool:last-child {
  border-bottom: none;
}

.mcp-tool.off .mcp-tool-title b,
.mcp-tool.off .mcp-tool-desc {
  color: var(--text-muted);
}

.mcp-tool-main {
  flex: 1;
  min-width: 0;
}

.mcp-tool-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--text-primary);
}

.mcp-tool-title code {
  font-size: 11px;
  color: var(--text-muted);
}

.mcp-tool-desc {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: pre-line;
}

.tool-modal-body .mcp-tool-desc {
  display: block;
  margin-bottom: 10px;
}

.mcp-tool-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 6px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.mcp-link {
  border: none;
  background: none;
  padding: 0;
  color: var(--accent-blue);
  font-size: 11.5px;
  cursor: pointer;
}

.mcp-tool-warn {
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(245, 158, 11, 0.08);
  color: var(--accent-amber);
  font-size: 12px;
  line-height: 1.5;
}

.mcp-tool-side {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.mcp-cat-select {
  width: 104px;
  height: 30px;
  padding: 0 8px;
  font-size: 12px;
}

.mcp-title-icon {
  color: var(--accent-blue);
}

.mcp-headers {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  resize: vertical;
}

.mcp-check {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-primary);
  cursor: pointer;
}

.mcp-check-hint {
  margin: 4px 0 0 22px;
  font-size: 12px;
  color: var(--text-muted);
}

.mcp-test-result {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 12.5px;
}

.mcp-test-result.ok {
  background: rgba(16, 185, 129, 0.1);
  color: var(--accent-emerald);
}

.mcp-test-result.fail {
  background: rgba(245, 158, 11, 0.1);
  color: var(--accent-amber);
}

.mcp-schema {
  margin: 0;
  padding: 12px;
  max-height: 360px;
  overflow: auto;
  border-radius: 8px;
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 900px) {
  .mcp-intro,
  .mcp-server-head,
  .mcp-tool {
    flex-direction: column;
  }

  .mcp-tools {
    padding-left: 16px;
  }
}
</style>
