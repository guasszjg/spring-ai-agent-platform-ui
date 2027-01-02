<template>
  <section class="slp">
    <div class="slp-head">
      <div>
        <h3 class="slp-title">{{ $t('m2866') }}</h3>
        <p class="slp-desc">
          {{ $t('m4396') }}
        </p>
      </div>
      <button type="button" class="slp-btn slp-btn-primary" :disabled="!canManage || links.length >= MAX_LINKS"
              :title="links.length >= MAX_LINKS ? $t('m4397', { p0: MAX_LINKS }) : ''" @click="openCreate">
        <i class="fa-solid fa-plus"></i> {{ $t('m4398') }}
      </button>
    </div>

    <div v-if="knowledgeHint" class="slp-notice">
      <i class="fa-solid fa-circle-info"></i>
      <span>{{ $t('m4399') }}</span>
    </div>

    <div v-if="loadError" class="slp-empty">{{ loadError }}</div>
    <div v-else-if="loading && !links.length" class="slp-empty"><i class="fa-solid fa-circle-notch fa-spin"></i> {{ $t('m0597') }}</div>
    <div v-else-if="!links.length" class="slp-empty">
      {{ $t('m4400') }}
    </div>

    <template v-else>
    <div class="slp-toolbar">
      <div class="slp-search">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input v-model="keyword" class="slp-input" :placeholder="$t('m4401')">
      </div>
      <div class="slp-seg">
        <button v-for="f in FILTERS" :key="f.value" type="button" :class="{ active: filter === f.value }" @click="filter = f.value">
          {{ f.label }}<span class="slp-seg-count">{{ filterCount(f.value) }}</span>
        </button>
      </div>
      <span class="slp-total" :class="{ 'slp-warn': links.length >= MAX_LINKS }">{{ $t('m0038') }} {{ links.length }} / {{ MAX_LINKS }} {{ $t('m0566') }}</span>
    </div>

    <div class="slp-list">
      <div class="slp-row slp-row-head" aria-hidden="true">
        <span>{{ $t('m0042') }}</span>
        <span>{{ $t('m4402') }}</span>
        <span>{{ $t('m4403') }}</span>
        <span>{{ $t('m4404') }}</span>
        <span class="slp-col-actions">{{ $t('m1475') }}</span>
      </div>
      <div v-if="!visibleLinks.length" class="slp-empty">{{ $t('m4405') }}</div>
      <article v-for="l in pagedItems" :key="l.id" :data-copilot-share-link="l.id" class="slp-row slp-card" :class="{ 'slp-card-off': l.state !== 'ACTIVE' }">
        <div class="slp-card-name">
          <span class="slp-name" :title="l.name">{{ l.name }}</span>
          <span class="slp-badges">
            <span class="slp-badge" :class="stateClass(l.state)">{{ stateLabel(l.state) }}</span>
            <span class="slp-badge slp-badge-plain">{{ l.accessMode === 'PUBLIC' ? $t('m4406') : $t('m4407') }}</span>
            <span v-if="l.expiringSoon" class="slp-badge slp-badge-warn" :title="$t('m4408')">{{ $t('m4409') }}</span>
          </span>
        </div>
        <div class="slp-url-row">
          <code class="slp-url" :title="linkUrl(l)">{{ linkUrl(l) }}</code>
        </div>
        <div class="slp-stats">
          <span :title="$t('m4410')"><i class="fa-regular fa-message"></i> {{ l.messageCount }}{{ l.maxMessages ? ' / ' + l.maxMessages : '' }}</span>
          <span :title="$t('m4411')"><i class="fa-solid fa-ticket"></i> {{ formatNum(l.tokenCount) }}{{ l.maxTokens ? ' / ' + formatNum(l.maxTokens) : '' }}</span>
          <span :title="$t('m4412')"><i class="fa-regular fa-user"></i> {{ l.visitorCount }}{{ l.maxVisitors ? ' / ' + l.maxVisitors : '' }}</span>
          <span v-if="Object.keys(l.fixedInputs || {}).length" :title="$t('m4413')"><i class="fa-solid fa-thumbtack"></i> {{ describeInputs(l.fixedInputs) }}</span>
        </div>
        <div class="slp-times">
          <span :title="l.expiresAt ? $t('m3737') : ''"><i class="fa-regular fa-clock"></i> {{ l.expiresAt ? formatTime(l.expiresAt) : $t('m3738') }}</span>
          <span v-if="l.lastUsedAt" :title="$t('m0046')"><i class="fa-solid fa-bolt"></i> {{ formatTime(l.lastUsedAt) }}</span>
        </div>
          <div class="slp-card-actions slp-col-actions">
            <button type="button" class="slp-icon" :title="$t('m4414')" :disabled="l.state !== 'ACTIVE'" @click="copyLink(l)"><i class="fa-regular fa-copy"></i></button>
            <button type="button" class="slp-icon" :title="$t('m4415')" :aria-label="$t('m4415')" :disabled="l.state !== 'ACTIVE'" @click="copy(embedCode(l.path), $t('m4416'))"><i class="fa-solid fa-code"></i></button>
            <button type="button" class="slp-icon" :title="$t('m4417')" :disabled="l.state !== 'ACTIVE'" @click="showQr(l)"><i class="fa-solid fa-qrcode"></i></button>
            <!-- 公开链接没有访问码：保留占位，让每行的操作按钮对齐 -->
            <span v-if="l.accessMode !== 'ACCESS_CODE'" class="slp-icon slp-icon-placeholder" aria-hidden="true"></span>
            <button v-else type="button" class="slp-icon"
                    :title="l.accessCodeViewable ? $t('m4418') : $t('m4419')"
                    :disabled="!canManage || busyId === l.id" @click="viewAccessCode(l)"><i class="fa-solid fa-key"></i></button>
            <button type="button" class="slp-icon" :title="$t('m4420')" @click="openRecords(l)"><i class="fa-regular fa-comments"></i></button>
            <button type="button" class="slp-icon" :title="$t('m1484')" :disabled="!canManage" @click="openEdit(l)"><i class="fa-regular fa-pen-to-square"></i></button>
            <button type="button" class="slp-icon" :title="l.status === 'ACTIVE' ? $t('m1373') : $t('m0187')" :disabled="!canManage || busyId === l.id" @click="toggle(l)">
              <i :class="l.status === 'ACTIVE' ? 'fa-regular fa-circle-pause' : 'fa-regular fa-circle-play'"></i>
            </button>
            <button type="button" class="slp-icon" :title="$t('m4421')" :disabled="!canManage || busyId === l.id" @click="reset(l)"><i class="fa-solid fa-rotate"></i></button>
            <button type="button" class="slp-icon slp-icon-danger" :title="$t('m0327')" :disabled="!canManage || busyId === l.id" @click="remove(l)"><i class="fa-regular fa-trash-can"></i></button>
          </div>
      </article>
    </div>
    <GatewayPagination
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :total-pages="totalPages"
      :size-options="sizeOptions"
      :unit="$t('m4422')"
    />
    </template>

    <!-- 新建 / 编辑 -->
    <div v-if="assistantLinkAction" class="slp-backdrop" role="dialog" :aria-label="$t('m4423')">
      <div class="slp-modal">
        <div class="slp-modal-head">
          <h3>{{ assistantLinkAction.label }}{{ $t('m2866') }}</h3>
        </div>
        <p>{{ $t('m4424') }}{{ assistantLinkAction.link.name }}」</p>
        <p v-if="assistantLinkAction.action === 'delete'">{{ $t('m4425') }}</p>
        <p v-else-if="assistantLinkAction.action === 'disable'">{{ $t('m4426') }}</p>
        <p v-else>{{ $t('m4427') }}</p>
        <div class="slp-modal-foot">
          <button type="button" class="slp-btn" :disabled="!!busyId" @click="assistantLinkAction = null">{{ $t('m0175') }}</button>
          <button type="button" class="slp-btn slp-btn-primary" :disabled="!!busyId" @click="confirmAssistantLinkAction">
            {{ busyId ? $t('m0958') : $t('m2561') + assistantLinkAction.label }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="form.open" class="slp-backdrop" @click.self="form.open = false">
      <div class="slp-modal slp-modal-form" role="dialog" :aria-label="form.id ? $t('m4428') : $t('m4429')">
        <div class="slp-modal-head">
          <span>{{ form.id ? $t('m4428') : $t('m4429') }}</span>
          <button type="button" class="slp-icon" @click="form.open = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="slp-modal-body slp-form-cols">
          <div class="slp-form-col">
          <div class="slp-section">{{ $t('m4430') }}</div>
          <label class="slp-field">
            <span class="slp-label">{{ $t('m0042') }} <em>*</em></span>
            <input v-model="form.name" class="slp-input" maxlength="100" :placeholder="$t('m4431')">
          </label>

          <div class="slp-field">
            <span class="slp-label">{{ $t('m4432') }}</span>
            <div class="slp-seg">
              <button type="button" :class="{ active: form.accessMode === 'ACCESS_CODE' }" @click="form.accessMode = 'ACCESS_CODE'">{{ $t('m4407') }}</button>
              <button type="button" :class="{ active: form.accessMode === 'PUBLIC' }" :disabled="!publicEnabled" :title="publicEnabled ? '' : $t('m4433')" @click="form.accessMode = 'PUBLIC'">{{ $t('m4406') }}</button>
            </div>
            <span class="slp-hint">{{ form.accessMode === 'PUBLIC' ? $t('m4434') : $t('m4435') }}</span>
          </div>

          <div v-if="form.accessMode === 'ACCESS_CODE'" class="slp-field">
            <span class="slp-label">{{ $t('m4407') }}</span>
            <label v-if="form.id && form.hasAccessCode" class="slp-check">
              <input v-model="form.changeCode" type="checkbox"> {{ $t('m4436') }}
            </label>
            <template v-if="!form.id || !form.hasAccessCode || form.changeCode">
              <input v-model="form.accessCode" class="slp-input" maxlength="32" :placeholder="$t('m4437')">
              <span class="slp-hint">{{ $t('m4438') }} <i class="fa-solid fa-key"></i> {{ $t('m4439') }}</span>
            </template>
          </div>

          <div class="slp-field">
            <span class="slp-label">{{ $t('m4121') }}</span>
            <div class="slp-seg">
              <button v-for="d in expiryDays" :key="d" type="button" :class="{ active: form.expiryMode === String(d) }" @click="form.expiryMode = String(d)">{{ d }} {{ $t('m4125') }}</button>
              <button type="button" :class="{ active: form.expiryMode === 'custom' }" @click="form.expiryMode = 'custom'">{{ $t('m1352') }}</button>
              <button v-if="form.id" type="button" :class="{ active: form.expiryMode === 'keep' }" @click="form.expiryMode = 'keep'">{{ $t('m4440') }}</button>
            </div>
            <input v-if="form.expiryMode === 'custom'" v-model="form.expiresAt" class="slp-input" type="datetime-local">
            <span class="slp-hint">
              <template v-if="form.expiryMode === 'keep'">{{ $t('m4441') }}{{ form.currentExpiresAt ? formatTime(form.currentExpiresAt) : $t('m0740') }}</template>
              <template v-else-if="form.id">{{ $t('m4442') }}</template>
              <template v-else>{{ $t('m4443') }}</template>
            </span>
          </div>

          <div class="slp-grid">
            <label class="slp-field">
              <span class="slp-label">{{ $t('m4444') }}</span>
              <input v-model.number="form.maxMessages" class="slp-input" type="number" min="0" :placeholder="$t('m4445')">
            </label>
            <label class="slp-field">
              <span class="slp-label">{{ $t('m4446') }}</span>
              <input v-model.number="form.maxTokens" class="slp-input" type="number" min="0" :placeholder="$t('m4445')">
            </label>
            <label class="slp-field">
              <span class="slp-label">{{ $t('m4447') }}</span>
              <input v-model.number="form.maxVisitors" class="slp-input" type="number" min="0" :placeholder="$t('m4445')">
            </label>
            <label class="slp-field">
              <span class="slp-label">{{ $t('m4448') }}</span>
              <input v-model.number="form.visitorRpm" class="slp-input" type="number" min="1" max="120">
            </label>
          </div>
          <span class="slp-hint">{{ $t('m4449') }}</span>

          </div>
          <div class="slp-form-col">
          <div class="slp-section">{{ $t('m4450') }}</div>
          <label class="slp-field">
            <span class="slp-label">{{ $t('m0229') }}</span>
            <input v-model="form.title" class="slp-input" maxlength="100" :placeholder="isWorkflow ? $t('m4451') : $t('m4452')">
          </label>
          <label class="slp-field">
            <span class="slp-label">{{ $t('m4453') }}</span>
            <textarea v-model="form.welcomeMessage" class="slp-input slp-textarea" maxlength="1000" rows="2" :placeholder="$t('m4454')"></textarea>
          </label>
          <label class="slp-field">
            <span class="slp-label">{{ $t('m4455') }}</span>
            <textarea v-model="form.examplesText" class="slp-input slp-textarea" rows="3" :placeholder="$t('m4456')"></textarea>
          </label>
          <label class="slp-check">
            <input v-model="form.showRecordNotice" type="checkbox"> {{ $t('m4457') }}
          </label>
          <div v-if="publishedVariables.length && !isWorkflow" class="slp-field">
            <label class="slp-check">
              <input v-model="form.useDebugInputs" type="checkbox"> {{ $t('m4458') }}
            </label>
            <span v-if="form.id" class="slp-hint">{{ $t('m4459') }}{{ describeInputs(form.currentFixedInputs) }}</span>
            <span v-if="form.useDebugInputs" class="slp-hint">{{ form.id ? $t('m4460') : $t('m4461') }}：{{ describeInputs(debugFixedInputs) }}{{ $t('m4462') }}</span>
            <span v-else-if="form.id" class="slp-hint">{{ $t('m4463') }}</span>
          </div>
          </div>
        </div>
        <div class="slp-modal-foot">
          <button type="button" class="slp-btn" @click="form.open = false">{{ $t('m0175') }}</button>
          <button type="button" class="slp-btn slp-btn-primary" :disabled="saving" @click="save">
            <i v-if="saving" class="fa-solid fa-circle-notch fa-spin"></i> {{ form.id ? $t('m0382') : $t('m4464') }}
          </button>
        </div>
      </div>
    </div>

    <!-- 创建成功 / 访问码 / 二维码 -->
    <div v-if="share.open" class="slp-backdrop" @click.self="share.open = false">
      <div class="slp-modal slp-modal-sm" role="dialog" :aria-label="$t('m2866')">
        <div class="slp-modal-head">
          <span>{{ share.title }}</span>
          <button type="button" class="slp-icon" @click="share.open = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="slp-modal-body slp-share-body">
          <img v-if="share.qr" :src="share.qr" class="slp-qr" :alt="$t('m4465')">
          <div class="slp-share-row">
            <code class="slp-url">{{ share.url }}</code>
            <button type="button" class="slp-icon" :title="$t('m4414')" @click="copy(share.url, $t('m4466'))"><i class="fa-regular fa-copy"></i></button>
          </div>
          <div v-if="share.accessCode" class="slp-code-box">
            <span>{{ $t('m4407') }}</span>
            <strong>{{ share.accessCode }}</strong>
            <button type="button" class="slp-icon" :title="$t('m4467')" @click="copy(share.accessCode, $t('m4468'))"><i class="fa-regular fa-copy"></i></button>
          </div>
          <p v-if="share.accessCode" class="slp-hint">{{ $t('m4469') }} <i class="fa-solid fa-key"></i> {{ $t('m4470') }}</p>
          <button v-if="share.accessCode" type="button" class="slp-btn" @click="copy(share.url + $t('m4471') + share.accessCode, $t('m4472'))">
            {{ $t('m4473') }}
          </button>
          <div class="slp-share-row">
            <code class="slp-url" :title="embedCode(share.url)">{{ embedCode(share.url) }}</code>
            <button type="button" class="slp-icon" :title="$t('m4415')" :aria-label="$t('m4415')" @click="copy(embedCode(share.url), $t('m4416'))"><i class="fa-solid fa-code"></i></button>
          </div>
          <p class="slp-hint">{{ $t('m4474') }}</p>
          <a :href="share.url" target="_blank" rel="noopener" class="slp-link">{{ $t('m4475') }} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
      </div>
    </div>

    <!-- 访客记录 -->
    <div v-if="records.open" class="slp-backdrop" @click.self="records.open = false">
      <div class="slp-modal slp-modal-lg" role="dialog" :aria-label="$t('m4420')">
        <div class="slp-modal-head">
          <span>{{ $t('m4476') }} {{ records.link?.name }}</span>
          <button type="button" class="slp-icon" @click="records.open = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="slp-records">
          <div class="slp-rec-list">
            <div v-if="records.loading" class="slp-empty"><i class="fa-solid fa-circle-notch fa-spin"></i></div>
            <div v-else-if="!records.items.length" class="slp-empty">{{ $t('m4477') }}</div>
            <button v-for="c in records.items" :key="c.id" type="button" class="slp-rec-item" :class="{ active: records.selected === c.id }" @click="openConversation(c)">
              <span class="slp-rec-title">{{ c.title || $t('m0237') }}</span>
              <span class="slp-rec-meta">{{ c.visitor }} · {{ c.messageCount / 2 }} {{ $t('m4478') }} {{ formatTime(c.updatedAt) }}</span>
            </button>
          </div>
          <div class="slp-rec-detail">
            <div v-if="!records.selected" class="slp-empty">{{ $t('m4479') }}</div>
            <div v-else-if="records.detailLoading" class="slp-empty"><i class="fa-solid fa-circle-notch fa-spin"></i></div>
            <template v-else>
              <div v-for="(m, i) in records.messages" :key="i" class="slp-msg" :class="m.role === 'user' ? 'slp-msg-user' : 'slp-msg-bot'">
                <div class="slp-msg-role">{{ m.role === 'user' ? $t('m4480') : $t('m0251') }} · {{ formatTime(m.createdAt) }}</div>
                <div class="slp-msg-text">{{ m.content }}</div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { t } from '../i18n'
import { confirmDialog } from '../composables/useConfirm'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import GatewayPagination from './gateway/GatewayPagination.vue'
import { useClientPagination } from '../composables/useClientPagination'
import QRCode from 'qrcode'
import { finishCopilotHud, spotlightElement } from '../composables/useAssistantUiBridge'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { copyToClipboard } from '../utils/clipboard'

const props = defineProps({
  agent: { type: Object, required: true },
  canManage: { type: Boolean, default: false },
  // 调试页当前填写的变量值，新建 / 保存链接时作为固定变量值
  debugInputs: { type: Object, default: () => ({}) }
})
// 只取已发布的变量；链接固定的变量访客看不到、也改不了
const isWorkflow = computed(() => !!props.agent.id?.startsWith('wf:'))
const publishedVariables = computed(() => Array.isArray(props.agent?.promptVariables) ? props.agent.promptVariables : [])
const debugFixedInputs = computed(() => {
  const out = {}
  publishedVariables.value.forEach(v => {
    const val = props.debugInputs?.[v.key]
    if (val !== undefined && val !== null && String(val).trim() !== '') out[v.key] = String(val).trim()
  })
  return out
})
function variableLabel(key) {
  const v = publishedVariables.value.find(p => p.key === key)
  return v?.label || key
}
function describeInputs(map) {
  const entries = Object.entries(map || {})
  return entries.length ? entries.map(([k, v]) => `${variableLabel(k)}=${v}`).join('，') : t('m0740')
}

const { showToast } = useToast()
const links = ref([])
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const busyId = ref('')
const publicEnabled = ref(false)
const knowledgeHint = computed(() => Array.isArray(props.agent?.knowledgeBaseIds) && props.agent.knowledgeBaseIds.length > 0)
const base = computed(() => `/api/agents/${encodeURIComponent(props.agent.id)}/share-links`)

const STATE_LABELS = {
  get ACTIVE() { return t('m4481') },
  get DISABLED() { return t('m0185') },
  get EXPIRED() { return t('m0186') },
  get EXHAUSTED() { return t('m3940') },
  get PUBLIC_DISABLED() { return t('m4482') },
  get AGENT_NOT_RUNNING() { return t('m4483') }
}
// 工作流的链接记为「wf:编号」
if (isWorkflow.value) STATE_LABELS.AGENT_NOT_RUNNING = t('m4484')
function stateLabel(state) { return STATE_LABELS[state] || state }

// 与后端 ShareLinkService.MAX_LINKS_PER_AGENT 一致
const MAX_LINKS = 50
const FILTERS = [
  { value: 'all', get label() { return t('m0223') } },
  { value: 'active', get label() { return t('m4481') } },
  { value: 'inactive', get label() { return t('m2341') } },
  { value: 'expiring', get label() { return t('m4409') } }
]
const keyword = ref('')
const filter = ref('all')
function matchesFilter(l, f) {
  if (f === 'active') return l.state === 'ACTIVE'
  if (f === 'inactive') return l.state !== 'ACTIVE'
  if (f === 'expiring') return !!l.expiringSoon
  return true
}
function filterCount(f) { return links.value.filter(l => matchesFilter(l, f)).length }
const visibleLinks = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return links.value.filter(l => matchesFilter(l, filter.value)
    && (!kw || (l.name || '').toLowerCase().includes(kw) || (l.code || '').toLowerCase().includes(kw)))
})
const { page, pageSize, sizeOptions, total, totalPages, pagedItems } = useClientPagination(visibleLinks, {
  storageKey: 'shareLinksPageSize'
})
watch([keyword, filter], () => { page.value = 1 }, { flush: 'sync' })

function stateClass(state) { return state === 'ACTIVE' ? 'slp-badge-ok' : 'slp-badge-off' }

function linkUrl(l) { return `${window.location.origin}${l.path}` }
// 参数可以是链接路径或完整地址，编号取最后一段
function embedCode(pathOrUrl) {
  return `<script src="${window.location.origin}/embed.js" data-code="${String(pathOrUrl).split('/').pop()}" defer><\/script>`
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const [res, settings] = await Promise.all([http.get(base.value), http.get('/api/platform-tools/settings')])
    if (res.success) links.value = res.data || []
    else loadError.value = res.message || t('m4485')
    if (settings.success && settings.data) publicEnabled.value = !!settings.data.sharePublicEnabled
    return res.success === true
  } finally {
    loading.value = false
  }
}

// ==================== 新建 / 编辑 ====================
const form = reactive({})
const expiryDays = computed(() => [...new Set([1, 7, 30, Number(form.expiryMode)])]
  .filter(day => Number.isInteger(day) && day > 0).sort((a, b) => a - b))
function resetForm(l) {
  Object.assign(form, {
    open: true,
    id: l?.id || '',
    name: l?.name || '',
    accessMode: l?.accessMode || 'ACCESS_CODE',
    hasAccessCode: !!l?.hasAccessCode,
    changeCode: false,
    accessCode: '',
    expiryMode: l ? 'keep' : '7',
    expiresAt: '',
    currentExpiresAt: l?.expiresAt || null,
    maxMessages: l ? (l.maxMessages || 0) : 200,
    maxTokens: l ? (l.maxTokens || 0) : 0,
    maxVisitors: l ? (l.maxVisitors || 0) : 0,
    visitorRpm: l?.visitorRpm || 10,
    title: l?.title || '',
    welcomeMessage: l?.welcomeMessage || '',
    examplesText: (l?.exampleQuestions || []).join('\n'),
    showRecordNotice: l ? l.showRecordNotice !== false : true,
    currentFixedInputs: l?.fixedInputs || {},
    useDebugInputs: !l
  })
}
function openCreate() { resetForm(null) }
function openEdit(l) { resetForm(l) }

function buildRequest() {
  const req = {
    name: form.name.trim(),
    accessMode: form.accessMode,
    maxMessages: Number(form.maxMessages) || 0,
    maxTokens: Number(form.maxTokens) || 0,
    maxVisitors: Number(form.maxVisitors) || 0,
    visitorRpm: Number(form.visitorRpm) || 10,
    title: form.title,
    welcomeMessage: form.welcomeMessage,
    exampleQuestions: form.examplesText.split('\n').map(s => s.trim()).filter(Boolean),
    showRecordNotice: form.showRecordNotice
  }
  if (form.useDebugInputs) {
    req.fixedInputs = { ...debugFixedInputs.value }
  }
  if (form.accessMode === 'ACCESS_CODE' && (!form.id || !form.hasAccessCode || form.changeCode)) {
    req.accessCode = form.accessCode.trim()
  }
  if (form.expiryMode === 'custom') {
    req.expiresAt = form.expiresAt ? (form.expiresAt.length === 16 ? form.expiresAt + ':00' : form.expiresAt) : null
  } else if (form.expiryMode !== 'keep') {
    req.expiresInDays = Number(form.expiryMode)
  }
  return req
}

async function save() {
  if (!form.name.trim()) { showToast(t('m4486'), 'error'); return }
  if (form.expiryMode === 'custom' && !form.expiresAt) { showToast(t('m4487'), 'error'); return }
  saving.value = true
  try {
    let req
    try {
      req = buildRequest()
    } catch (e) {
      showToast(e.message, 'error')
      return
    }
    const res = form.id ? await http.put(`${base.value}/${form.id}`, req) : await http.post(base.value, req)
    if (!res.success) { showToast(res.message || t('m0181'), 'error'); return }
    const creating = !form.id
    form.open = false
    if (await load()) await focusShareLink(res.data?.id)
    else showToast(t('m4488'), 'warning')
    if (creating || res.data?.accessCode) {
      await openShare(res.data, creating ? t('m4489') : t('m4490'))
    } else {
      showToast(t('m1528'), 'success')
    }
  } finally {
    saving.value = false
  }
}

// ==================== 分享弹窗 ====================
const share = reactive({ open: false, title: '', url: '', qr: '', accessCode: '' })
async function openShare(l, title) {
  const url = linkUrl(l)
  let qr = ''
  try {
    qr = await QRCode.toDataURL(url, { margin: 1, width: 220, errorCorrectionLevel: 'M' })
  } catch { /* 二维码生成失败不影响复制链接 */ }
  Object.assign(share, { open: true, title, url, qr, accessCode: l.accessCode || '' })
}
function showQr(l) { openShare(l, t('m4491')) }
async function viewAccessCode(l) {
  busyId.value = l.id
  try {
    const res = await http.get(`${base.value}/${l.id}/access-code`)
    if (!res.success || !res.data?.accessCode) { showToast(res.message || t('m4492'), 'error'); return }
    await openShare({ ...l, accessCode: res.data.accessCode }, t('m4407'))
  } finally {
    busyId.value = ''
  }
}
function copyLink(l) {
  const url = linkUrl(l)
  copy(l.accessMode === 'ACCESS_CODE' ? url + t('m4493') : url, t('m4466'))
}
async function copy(text, msg) {
  const ok = await copyToClipboard(text)
  showToast(ok ? msg : t('m4494'), ok ? 'success' : 'error')
}

// ==================== 停用 / 启用 / 重置 / 删除 ====================
async function run(l, action, confirmText, okText) {
  if (confirmText && !await confirmDialog(confirmText)) return null
  busyId.value = l.id
  try {
    const res = action === 'delete'
      ? await http.delete(`${base.value}/${l.id}`)
      : await http.post(`${base.value}/${l.id}/${action}`)
    if (!res.success) { showToast(res.message || t('m0946'), 'error'); return null }
    showToast(okText || res.message || t('m0302'), 'success')
    if (await load()) {
      if (action !== 'delete') await focusShareLink(l.id)
    } else {
      showToast(t('m4495'), 'warning')
    }
    return { data: res.data }
  } finally {
    busyId.value = ''
  }
}
function toggle(l) {
  return l.status === 'ACTIVE'
    ? run(l, 'disable', t('m4496', { p0: l.name }), t('m4497'))
    : run(l, 'enable', null, t('m4498'))
}
async function reset(l) {
  const data = await run(l, 'reset', t('m4499', { p0: l.name }), t('m4500'))
  if (data?.data) openShare(data.data, t('m4501'))
}
function remove(l) {
  return run(l, 'delete', t('m4502', { p0: l.name }), t('m4503'))
}

const assistantLinkAction = ref(null)
const SHARE_ACTION_LABELS = { get enable() { return t('m0187') }, get disable() { return t('m1373') }, get delete() { return t('m0327') } }

async function focusShareLink(id) {
  if (!id) return
  filter.value = 'all'
  keyword.value = ''
  const index = visibleLinks.value.findIndex(link => link.id === id)
  if (index < 0) return
  page.value = Math.floor(index / pageSize.value) + 1
  await nextTick()
  const row = document.querySelector('[data-copilot-share-link="' + CSS.escape(id) + '"]')
  if (row) spotlightElement(row, { durationMs: 2400, variant: 'flash' })
}

async function prepareAssistantAction(effect) {
  if (!props.canManage || form.open || assistantLinkAction.value || saving.value || busyId.value) return false
  if (!(await load()) || form.open || assistantLinkAction.value) return false
  if (effect.formData?.accessMode === 'PUBLIC' && !publicEnabled.value) {
    showToast(t('m4504'), 'warning')
    return false
  }
  if (effect.operation === 'share_create') {
    if (links.value.length >= MAX_LINKS) {
      showToast(t('m4505'), 'warning')
      return false
    }
    openCreate()
  } else {
    const link = links.value.find(item => item.id === effect.linkId)
    if (!link) return false
    await focusShareLink(link.id)
    if (effect.operation === 'share_focus') {
      finishCopilotHud(t('m4506'))
      return true
    }
    if (effect.operation === 'share_edit') {
      openEdit(link)
    } else {
      const action = effect.operation.slice('share_'.length)
      if (!SHARE_ACTION_LABELS[action]) return false
      assistantLinkAction.value = { action, label: SHARE_ACTION_LABELS[action], link }
      finishCopilotHud(t('m4507'))
      return true
    }
  }
  const values = effect.formData || {}
  for (const key of ['name', 'title', 'welcomeMessage']) {
    if (typeof values[key] === 'string') form[key] = values[key]
  }
  for (const key of ['maxMessages', 'maxTokens', 'maxVisitors', 'visitorRpm']) {
    if (Number.isSafeInteger(values[key]) && values[key] >= 0) form[key] = values[key]
  }
  if (values.accessMode === 'ACCESS_CODE' || (values.accessMode === 'PUBLIC' && publicEnabled.value)) {
    form.accessMode = values.accessMode
  }
  if (typeof values.showRecordNotice === 'boolean') form.showRecordNotice = values.showRecordNotice
  if (Array.isArray(values.exampleQuestions)) form.examplesText = values.exampleQuestions
    .filter(value => typeof value === 'string').join('\n')
  if (Number.isInteger(values.expiresInDays) && values.expiresInDays >= 1 && values.expiresInDays <= 365) {
    form.expiryMode = String(values.expiresInDays)
  }
  finishCopilotHud(t('m4508'))
  return true
}

async function confirmAssistantLinkAction() {
  const pending = assistantLinkAction.value
  if (!pending || busyId.value) return
  if (await run(pending.link, pending.action, null, t('m4509') + pending.label)) {
    assistantLinkAction.value = null
  }
}

// ==================== 访客记录 ====================
const records = reactive({ open: false, link: null, loading: false, items: [], selected: '', detailLoading: false, messages: [] })
async function openRecords(l) {
  Object.assign(records, { open: true, link: l, loading: true, items: [], selected: '', messages: [] })
  const res = await http.get(`${base.value}/${l.id}/conversations`)
  records.loading = false
  if (res.success) records.items = res.data || []
  else showToast(res.message || t('m4510'), 'error')
}
async function openConversation(c) {
  records.selected = c.id
  records.detailLoading = true
  const res = await http.get(`${base.value}/${records.link.id}/conversations/${encodeURIComponent(c.id)}`)
  records.detailLoading = false
  records.messages = res.success ? (res.data?.messages || []) : []
}

function formatTime(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function formatNum(n) {
  if (n == null) return '0'
  return n >= 10000 ? (n / 10000).toFixed(1) + t('m4511') : String(n)
}

onMounted(load)
defineExpose({ load, prepareAssistantAction, focusShareLink })
</script>

<style scoped>
.slp { display: flex; flex-direction: column; gap: 14px; }
.slp-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.slp-title { margin: 0; font-size: 16px; font-weight: 700; color: var(--text-primary); }
.slp-desc { margin: 4px 0 0; font-size: 13px; color: var(--text-secondary); line-height: 1.6; }
.slp-notice {
  display: flex; gap: 8px; padding: 10px 12px; font-size: 12px; line-height: 1.6;
  color: var(--accent-amber); background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.25); border-radius: 10px;
}
.slp-notice i { margin-top: 3px; }
.slp-empty { padding: 28px 12px; text-align: center; font-size: 13px; color: var(--text-muted); }

.slp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 14px;
  font: inherit; font-size: 13px; color: var(--text-primary); background: var(--bg-input);
  border: 1px solid var(--border-color); border-radius: 8px; cursor: pointer; white-space: nowrap;
}
.slp-btn:hover:not(:disabled) { border-color: var(--border-hover); }
.slp-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.slp-btn-primary { color: #fff; background: var(--accent-blue); border-color: var(--accent-blue); }
.slp-btn-primary:hover:not(:disabled) { background: var(--accent-blue-hover); }
.slp-icon {
  width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center;
  font-size: 13px; color: var(--text-secondary); background: transparent;
  border: 1px solid transparent; border-radius: 8px; cursor: pointer;
}
.slp-icon:hover:not(:disabled) { color: var(--text-primary); background: var(--bg-card-hover); border-color: var(--border-color); }
.slp-icon:disabled { opacity: 0.35; cursor: not-allowed; }
.slp-icon-danger:hover:not(:disabled) { color: var(--accent-rose); }

/* 工具栏：搜索 + 状态筛选 + 数量 */
.slp-toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.slp-search { position: relative; flex: 0 1 280px; min-width: 180px; }
.slp-search i { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); font-size: 12px; color: var(--text-muted); }
.slp-search .slp-input { padding-left: 30px; }
.slp-seg-count { margin-left: 5px; font-size: 11px; opacity: 0.7; }
.slp-total { margin-left: auto; font-size: 12px; color: var(--text-muted); white-space: nowrap; }

/* 列表：宽屏为表格式的一行一个链接，窄屏退回卡片 */
.slp-list {
  display: flex; flex-direction: column;
  /* clip 而不是 hidden：hidden 会让表头的 sticky 失效 */
  background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; overflow: clip;
}
.slp-row {
  display: grid; align-items: center; gap: 16px; padding: 10px 14px;
  /* 各行是独立的 grid，列宽不能用 auto，否则每行按内容算宽度会错位；操作列 = 8 个 30px 按钮 + 间距 */
  grid-template-columns: minmax(160px, 1.2fr) minmax(200px, 1.6fr) minmax(230px, 1.1fr) 120px 254px;
}
.slp-row-head {
  position: sticky; top: 0; z-index: 1; padding-top: 8px; padding-bottom: 8px;
  font-size: 12px; font-weight: 600; color: var(--text-muted);
  background: var(--bg-input); border-bottom: 1px solid var(--border-color);
}
.slp-card { border-bottom: 1px solid var(--border-color); }
.slp-card:last-child { border-bottom: none; }
.slp-card:hover { background: var(--bg-card-hover); }
.slp-card-off { opacity: 0.7; }
.slp-card-name { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.slp-name { font-size: 14px; font-weight: 600; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.slp-badges { display: flex; gap: 4px; flex-wrap: wrap; }
.slp-card-actions { display: flex; gap: 2px; flex-shrink: 0; justify-content: flex-end; }
.slp-col-actions { text-align: right; }
.slp-times { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--text-muted); white-space: nowrap; }
.slp-times i { width: 14px; margin-right: 3px; }
.slp-badge { font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 999px; line-height: 18px; white-space: nowrap; }
.slp-badge-ok { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.slp-badge-off { color: var(--accent-rose); background: rgba(244, 63, 94, 0.1); }
.slp-badge-warn { color: var(--accent-amber); background: rgba(245, 158, 11, 0.14); }
.slp-badge-plain { color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); }
.slp-url-row { min-width: 0; }
.slp-url {
  display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 5px 8px;
  font-size: 12px; color: var(--text-secondary); background: var(--bg-input); border-radius: 6px;
}
.slp-stats { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12px; color: var(--text-muted); }
.slp-stats span { white-space: nowrap; }
.slp-icon-placeholder { visibility: hidden; }
.slp-stats i { margin-right: 3px; }

.slp-backdrop {
  position: fixed; inset: 0; z-index: 200; display: flex; align-items: center; justify-content: center;
  padding: 16px; background: rgba(0, 0, 0, 0.45);
}
.slp-modal {
  width: 560px; max-width: 100%; max-height: calc(100vh - 32px); display: flex; flex-direction: column;
  background: var(--bg-panel); border: 1px solid var(--border-color); border-radius: 14px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25); overflow: hidden;
}
.slp-modal-sm { width: 380px; }
.slp-modal-form { width: min(880px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); }
.slp-modal-lg { width: 900px; height: min(640px, calc(100vh - 32px)); }
.slp-modal-head {
  display: flex; align-items: center; justify-content: space-between; padding: 12px 16px;
  font-size: 15px; font-weight: 700; color: var(--text-primary); border-bottom: 1px solid var(--border-color);
}
.slp-modal-body { flex: 1; overflow-y: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
.slp-form-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; padding: 0; overscroll-behavior: contain; }
.slp-form-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 16px 20px 20px; }
.slp-form-col + .slp-form-col { border-inline-start: 1px solid var(--border-color); }
.slp-section { font-size: 12px; font-weight: 600; color: var(--accent-blue); letter-spacing: .5px; }
@media (max-width: 720px) {
  .slp-form-cols { grid-template-columns: minmax(0, 1fr); }
  .slp-form-col + .slp-form-col { border-inline-start: 0; border-block-start: 1px solid var(--border-color); }
}
.slp-modal-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--border-color); }
.slp-field { display: flex; flex-direction: column; gap: 6px; }
.slp-label { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.slp-label em { color: var(--accent-rose); font-style: normal; }
.slp-hint { font-size: 12px; color: var(--text-muted); line-height: 1.5; }
.slp-warn { color: var(--accent-amber); }
.slp-input {
  width: 100%; box-sizing: border-box; padding: 7px 10px; font: inherit; font-size: 13px;
  color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px;
}
.slp-input:focus { outline: none; border-color: var(--accent-blue); }
.slp-textarea { resize: vertical; min-height: 54px; }
.slp-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 12px; }
.slp-seg { display: flex; flex-wrap: wrap; gap: 4px; }
.slp-seg button {
  padding: 5px 12px; font: inherit; font-size: 12px; color: var(--text-secondary); background: var(--bg-input);
  border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer;
}
.slp-seg button.active { color: var(--accent-blue); border-color: var(--accent-blue); background: rgba(59, 130, 246, 0.08); font-weight: 600; }
.slp-seg button:disabled { opacity: 0.45; cursor: not-allowed; }
.slp-check { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-secondary); cursor: pointer; }
.slp-divider {
  margin-top: 4px; padding-top: 10px; font-size: 12px; font-weight: 600; color: var(--text-muted);
  border-top: 1px dashed var(--border-color);
}

.slp-share-body { align-items: center; text-align: center; }
.slp-qr { width: 200px; height: 200px; border-radius: 8px; background: #fff; padding: 6px; }
.slp-share-row { display: flex; align-items: center; gap: 4px; width: 100%; }
.slp-share-row .slp-url { flex: 1; }
.slp-code-box {
  display: flex; align-items: center; gap: 10px; padding: 8px 14px; font-size: 13px; color: var(--text-secondary);
  background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 10px;
}
.slp-code-box strong { font-size: 20px; letter-spacing: 3px; color: var(--text-primary); font-family: ui-monospace, Consolas, monospace; }
.slp-link { font-size: 12px; color: var(--accent-blue); text-decoration: none; }

.slp-records { flex: 1; display: grid; grid-template-columns: 280px 1fr; min-height: 0; }
.slp-rec-list { overflow-y: auto; border-right: 1px solid var(--border-color); padding: 6px; }
.slp-rec-item {
  display: flex; flex-direction: column; gap: 2px; width: 100%; padding: 8px 10px; text-align: left; font: inherit;
  background: transparent; border: 1px solid transparent; border-radius: 8px; cursor: pointer;
}
.slp-rec-item:hover { background: var(--bg-card-hover); }
.slp-rec-item.active { background: rgba(59, 130, 246, 0.08); border-color: rgba(59, 130, 246, 0.3); }
.slp-rec-title { font-size: 13px; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.slp-rec-meta { font-size: 11px; color: var(--text-muted); }
.slp-rec-detail { overflow-y: auto; padding: 12px 16px; display: flex; flex-direction: column; gap: 10px; }
.slp-msg { max-width: 85%; }
.slp-msg-user { align-self: flex-end; }
.slp-msg-role { font-size: 11px; color: var(--text-muted); margin-bottom: 3px; }
.slp-msg-user .slp-msg-role { text-align: right; }
.slp-msg-text {
  padding: 8px 12px; font-size: 13px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
  color: var(--text-primary); background: var(--bg-input); border-radius: 10px;
}
.slp-msg-user .slp-msg-text { background: rgba(59, 130, 246, 0.12); }

@media (max-width: 1180px) {
  .slp-row-head { display: none; }
  .slp-row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: "name actions" "url url" "stats times";
    gap: 8px 12px;
  }
  .slp-card-name { grid-area: name; flex-direction: row; align-items: center; flex-wrap: wrap; gap: 6px; }
  .slp-card-actions { grid-area: actions; }
  .slp-url-row { grid-area: url; }
  .slp-stats { grid-area: stats; }
  .slp-times { grid-area: times; flex-direction: row; gap: 12px; }
}

@media (max-width: 720px) {
  .slp-row { grid-template-areas: "name name" "actions actions" "url url" "stats stats" "times times"; }
  .slp-card-actions { justify-content: flex-start; flex-wrap: wrap; }
  .slp-grid { grid-template-columns: 1fr; }
  .slp-records { grid-template-columns: 1fr; grid-template-rows: 200px 1fr; }
  .slp-rec-list { border-right: none; border-bottom: 1px solid var(--border-color); }
}
</style>
