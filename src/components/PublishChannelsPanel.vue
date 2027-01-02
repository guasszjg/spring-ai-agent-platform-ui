<template>
  <section class="pcp">
    <!-- Hero Header -->
    <div class="pcp-head">
      <div class="pcp-head-left">
        <div class="pcp-brand-icon-wrap">
          <img :src="meta.icon" :alt="meta.name" class="pcp-brand-icon">
        </div>
        <div class="pcp-head-copy">
          <div class="pcp-title-row">
            <h3 class="pcp-title">{{ $t('m3711') }}{{ meta.name }}</h3>
            <span class="pcp-count-pill">{{ channels.length }} {{ $t('m3712') }}</span>
          </div>
          <p class="pcp-desc">{{ meta.subtitle }}</p>
          <div class="pcp-cap-row">
            <span v-for="b in meta.badges" :key="b" class="pcp-cap-chip">
              <i class="fa-solid fa-shield-halved"></i> {{ b }}
            </span>
          </div>
        </div>
      </div>
      <div class="pcp-head-actions">
        <button type="button" class="pcp-btn" @click="guideOpen = !guideOpen">
          <i class="fa-solid fa-book-open"></i>
          <span>{{ guideOpen ? $t('m3713') : $t('m3714') }}</span>
        </button>
        <button
          type="button"
          class="pcp-btn pcp-btn-primary"
          :disabled="!canManage"
          :title="canManage ? '' : $t('m3715')"
          @click="openCreate"
        >
          <i class="fa-solid fa-plus"></i>
          <span>{{ $t('m0351') }}{{ meta.shortName }}</span>
        </button>
      </div>
    </div>

    <!-- Collapsible Platform Guide -->
    <div v-if="guideOpen" class="pcp-guide-box">
      <div class="pcp-guide-title">
        <i class="fa-solid fa-compass"></i>
        <span>{{ meta.name }} {{ $t('m3716') }}</span>
      </div>
      <ol class="pcp-guide-steps">
        <li v-for="(step, idx) in meta.steps" :key="idx">{{ step }}</li>
      </ol>
    </div>

    <!-- Agent Draft / Status Notice -->
    <div v-if="agent && agent.status !== 'RUNNING'" class="pcp-notice pcp-notice-warn">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <span v-if="isWorkflow">{{ $t('m3717') }}</span>
      <span v-else>{{ $t('m3718') }}{{ agent.status }}{{ $t('m3719') }}</span>
    </div>

    <!-- List Area -->
    <div v-if="loadError" class="pcp-empty">{{ loadError }}</div>
    <div v-else-if="loading && !channels.length" class="pcp-empty">
      <i class="fa-solid fa-circle-notch fa-spin"></i> {{ $t('m3720') }}
    </div>
    <div v-else-if="!channels.length" class="pcp-empty-grid">
      <div class="pcp-empty pcp-empty-card">
        <div class="pcp-empty-logo-wrap">
          <img :src="meta.icon" :alt="meta.name" class="pcp-empty-logo">
        </div>
        <h4>{{ $t('m3721') }}{{ meta.name }}</h4>
        <p>{{ $t('m3722') }}</p>
        <button v-if="canManage" type="button" class="pcp-btn pcp-btn-primary" @click="openCreate">
          <i class="fa-solid fa-plus"></i> {{ $t('m0526') }}{{ meta.shortName }}
        </button>
      </div>
      <div class="pcp-onboard-card">
        <div class="pcp-onboard-head">
          <i class="fa-solid fa-compass"></i>
          <span>{{ meta.name }} {{ $t('m3723') }}</span>
        </div>
        <ol class="pcp-onboard-steps">
          <li v-for="(step, idx) in meta.steps" :key="idx">
            <span class="pcp-step-num">{{ idx + 1 }}</span>
            <span class="pcp-step-text">{{ step }}</span>
          </li>
        </ol>
        <div class="pcp-onboard-foot">
          <span><i class="fa-solid fa-shield-halved"></i> {{ $t('m3724') }}</span>
          <span><i class="fa-solid fa-database"></i> {{ $t('m3725') }}</span>
          <span><i class="fa-solid fa-chart-line"></i> {{ $t('m3726') }}</span>
        </div>
      </div>
    </div>

    <div v-else class="pcp-list">
      <div class="pcp-row pcp-row-head" aria-hidden="true">
        <span>{{ $t('m3727') }}</span>
        <span>{{ $t('m3728') }}</span>
        <span>{{ $t('m3729') }}</span>
        <span>{{ $t('m3730') }}</span>
        <span class="pcp-col-actions">{{ $t('m1475') }}</span>
      </div>
      <article
        v-for="ch in channels"
        :key="ch.id"
        class="pcp-row pcp-card"
        :class="{ 'pcp-card-off': ch.state !== 'ACTIVE' }"
      >
        <!-- Col 1: Name & Badges -->
        <div class="pcp-col-name">
          <div class="pcp-name-line">
            <span class="pcp-name" :title="ch.name">{{ ch.name }}</span>
          </div>
          <div class="pcp-badges">
            <span class="pcp-badge" :class="stateClass(ch.state)">{{ stateLabel(ch.state) }}</span>
            <span v-if="meta.supportsGroupTrigger" class="pcp-badge pcp-badge-plain">{{ triggerLabel(ch.triggerMode) }}</span>
            <span v-if="Object.keys(ch.fixedInputs || {}).length" class="pcp-badge pcp-badge-accent" :title="describeInputs(ch.fixedInputs)">
              <i class="fa-solid fa-thumbtack"></i> {{ Object.keys(ch.fixedInputs).length }} {{ $t('m3731') }}
            </span>
          </div>
        </div>

        <!-- Col 2: Callback URL -->
        <div class="pcp-col-url">
          <code class="pcp-url" :title="ch.callbackUrl">{{ ch.callbackUrl }}</code>
        </div>

        <!-- Col 3: Usage & Limits -->
        <div class="pcp-col-stats">
          <span :title="$t('m3732')">
            <i class="fa-regular fa-comment-dots"></i> {{ formatNum(ch.messageCount) }} {{ $t('m0562') }}
          </span>
          <span :title="$t('m3733')">
            <i class="fa-solid fa-coins"></i> {{ formatNum(ch.tokenCount) }}{{ ch.maxTokens ? ' / ' + formatNum(ch.maxTokens) : '' }} T
          </span>
          <span v-if="ch.dailyTokenQuota" :title="$t('m3734')">
            <i class="fa-regular fa-calendar"></i> {{ $t('m3735') }} {{ formatNum(ch.todayTokenUsed) }} / {{ formatNum(ch.dailyTokenQuota) }}
          </span>
          <span v-if="ch.rpmLimit" :title="$t('m3736')">
            <i class="fa-solid fa-gauge-high"></i> {{ ch.rpmLimit }} RPM
          </span>
        </div>

        <!-- Col 4: Activity & Health -->
        <div class="pcp-col-health">
          <span :title="ch.expiresAt ? $t('m3737') : $t('m3738')">
            <i class="fa-regular fa-clock"></i> {{ ch.expiresAt ? formatTime(ch.expiresAt) : $t('m3738') }}
          </span>
          <span v-if="ch.lastUsedAt" :title="$t('m3739')">
            <i class="fa-solid fa-bolt"></i> {{ formatTime(ch.lastUsedAt) }}
          </span>
          <span v-if="ch.lastError" class="pcp-error-tag" :title="`${ch.lastErrorAt ? formatTime(ch.lastErrorAt) + ' · ' : ''}${ch.lastError}`">
            <i class="fa-solid fa-circle-exclamation"></i> {{ truncate(ch.lastError, 26) }}
          </span>
        </div>

        <!-- Col 5: Actions -->
        <div class="pcp-actions pcp-col-actions">
          <button type="button" class="pcp-icon" :title="$t('m3740')" @click="copyText(ch.callbackUrl, $t('m3741'))">
            <i class="fa-regular fa-copy"></i>
          </button>
          <button
            type="button"
            class="pcp-icon"
            :title="$t('m3742')"
            @click="openSetup(ch)"
          >
            <i class="fa-solid fa-plug-circle-check"></i>
          </button>
          <button
            type="button"
            class="pcp-icon"
            :title="$t('m3743')"
            :disabled="!canManage || testingId === ch.id"
            @click="runTest(ch)"
          >
            <i :class="testingId === ch.id ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-stethoscope'"></i>
          </button>
          <button type="button" class="pcp-icon" :title="$t('m1094')" :disabled="!canManage" @click="openEdit(ch)">
            <i class="fa-regular fa-pen-to-square"></i>
          </button>
          <button
            type="button"
            class="pcp-icon"
            :title="ch.status === 'ACTIVE' ? $t('m3744') : $t('m3745')"
            :disabled="!canManage || busyId === ch.id"
            @click="toggleStatus(ch)"
          >
            <i :class="ch.status === 'ACTIVE' ? 'fa-regular fa-circle-pause' : 'fa-regular fa-circle-play'"></i>
          </button>
          <button
            type="button"
            class="pcp-icon"
            :title="$t('m3746')"
            :disabled="!canManage || busyId === ch.id"
            @click="resetCode(ch)"
          >
            <i class="fa-solid fa-rotate"></i>
          </button>
          <button
            type="button"
            class="pcp-icon pcp-icon-danger"
            :title="$t('m3747')"
            :disabled="!canManage || busyId === ch.id"
            @click="remove(ch)"
          >
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      </article>
    </div>

    <!-- Create / Edit Two-Column Modal -->
    <div v-if="modal.open" class="pcp-backdrop" @click.self="closeModal">
      <div class="pcp-modal pcp-modal-wide" role="dialog" :aria-label="modalTitle">
        <div class="pcp-modal-head">
          <div class="pcp-modal-title-wrap">
            <img :src="meta.icon" :alt="meta.name" class="pcp-modal-icon">
            <span>{{ modalTitle }}</span>
          </div>
          <div class="pcp-step-pills">
            <span class="pcp-step-pill" :class="{ active: modal.step === 1, done: modal.step === 2 }">
              <i>1</i> {{ $t('m3748') }}
            </span>
            <span class="pcp-step-sep"></span>
            <span class="pcp-step-pill" :class="{ active: modal.step === 2 }">
              <i>2</i> {{ $t('m3749') }}
            </span>
          </div>
          <button type="button" class="pcp-icon" @click="closeModal"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <!-- Step 1: Two-column Form -->
        <div v-if="modal.step === 1" class="pcp-modal-body pcp-two-col">
          <!-- Left Column: AgentMatrix Native Controls -->
          <div class="pcp-col">
            <div class="pcp-section-label">{{ $t('m3750') }}</div>

            <label class="pcp-field">
              <span class="pcp-label">{{ $t('m3751') }} <em>*</em></span>
              <input v-model="form.name" class="pcp-input" maxlength="100" :placeholder="$t('m3752', { p0: meta.shortName })">
            </label>

            <div class="pcp-grid-2">
              <label class="pcp-field">
                <span class="pcp-label">{{ $t('m3753') }}</span>
                <input v-model.number="form.rpmLimit" type="number" min="0" max="1000" class="pcp-input" :placeholder="$t('m3754')">
              </label>
              <label class="pcp-field">
                <span class="pcp-label">{{ $t('m3755') }}</span>
                <input v-model="form.expiresAt" type="datetime-local" class="pcp-input">
              </label>
            </div>

            <div class="pcp-grid-2">
              <label class="pcp-field">
                <span class="pcp-label">{{ $t('m3756') }}</span>
                <input v-model.number="form.dailyTokenQuota" type="number" min="0" class="pcp-input" :placeholder="$t('m3757')">
              </label>
              <label class="pcp-field">
                <span class="pcp-label">{{ $t('m3758') }}</span>
                <input v-model.number="form.maxTokens" type="number" min="0" class="pcp-input" :placeholder="$t('m3757')">
              </label>
            </div>

            <div v-if="meta.supportsGroupTrigger" class="pcp-field">
              <span class="pcp-label">{{ $t('m3759') }}</span>
              <div class="pcp-seg">
                <button type="button" :class="{ active: form.triggerMode === 'AT_ONLY' }" @click="form.triggerMode = 'AT_ONLY'">{{ $t('m3760') }}</button>
                <button type="button" :class="{ active: form.triggerMode === 'KEYWORD' }" @click="form.triggerMode = 'KEYWORD'">{{ $t('m3761') }}</button>
                <button type="button" :class="{ active: form.triggerMode === 'ALL' }" @click="form.triggerMode = 'ALL'">{{ $t('m3762') }}</button>
              </div>
              <input
                v-if="form.triggerMode === 'KEYWORD'"
                v-model="form.triggerKeywordsText"
                class="pcp-input"
                style="margin-top: 6px;"
                :placeholder="$t('m3763')"
              >
            </div>

            <label class="pcp-field">
              <span class="pcp-label">{{ channelType === 'WECHAT_MP' ? $t('m3764') : $t('m3765') }}</span>
              <textarea v-model="form.welcomeMessage" rows="2" class="pcp-textarea" :placeholder="$t('m3766')"></textarea>
            </label>

            <label class="pcp-field">
              <span class="pcp-label">{{ $t('m3767') }}</span>
              <input v-model="form.fallbackMessage" class="pcp-input" maxlength="200" :placeholder="$t('m3768')">
            </label>

            <!-- Fixed Agent Variables (AgentMatrix Specialty) -->
            <div v-if="promptVariables.length" class="pcp-field pcp-vars-box">
              <span class="pcp-label">{{ isWorkflow ? $t('m3769') : $t('m3770') }}</span>
              <span class="pcp-hint">{{ $t('m3771') }}</span>
              <div class="pcp-vars-grid">
                <label v-for="v in promptVariables" :key="v.key" class="pcp-var-item">
                  <span class="pcp-var-name">{{ v.label || v.key }}</span>
                  <select v-if="v.type === 'select' && v.options?.length" v-model="form.fixedInputs[v.key]" class="pcp-input">
                    <option value="">{{ $t('m3772') }}</option>
                    <option v-for="opt in v.options" :key="opt" :value="opt">{{ opt }}</option>
                  </select>
                  <input v-else v-model="form.fixedInputs[v.key]" class="pcp-input" :placeholder="$t('m3773', { p0: v.key })">
                </label>
              </div>
            </div>
          </div>

          <!-- Right Column: Platform Credentials -->
          <div class="pcp-col pcp-col-right">
            <div class="pcp-section-label">{{ meta.name }} {{ $t('m3774') }}</div>

            <label v-for="f in meta.configFields" :key="f.key" class="pcp-field">
              <span class="pcp-label">{{ f.label }} <em v-if="f.required">*</em></span>
              <input v-model="form.config[f.key]" class="pcp-input" :placeholder="f.placeholder" autocomplete="off">
              <span v-if="f.hint" class="pcp-hint">{{ f.hint }}</span>
            </label>

            <div v-for="f in meta.secretFields" :key="f.key" class="pcp-field">
              <div class="pcp-label-row">
                <span class="pcp-label">{{ f.label }} <em v-if="f.required && !modal.editingId">*</em></span>
                <span v-if="modal.editingId && form.configuredSecrets[f.key]" class="pcp-saved-tag">
                  <i class="fa-solid fa-lock"></i> {{ $t('m3775') }}
                </span>
              </div>
              <div class="pcp-secret-wrap">
                <input
                  v-model="form.secrets[f.key]"
                  :type="visibleSecrets[f.key] ? 'text' : 'password'"
                  class="pcp-input"
                  :placeholder="modal.editingId && form.configuredSecrets[f.key] ? $t('m3776') : f.placeholder"
                  autocomplete="new-password"
                >
                <button type="button" class="pcp-eye-btn" @click="visibleSecrets[f.key] = !visibleSecrets[f.key]">
                  <i :class="visibleSecrets[f.key] ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                </button>
              </div>
              <span v-if="f.hint" class="pcp-hint">{{ f.hint }}</span>
            </div>

            <div class="pcp-security-note">
              <i class="fa-solid fa-shield-halved"></i>
              <div>
                <strong>{{ $t('m3777') }}</strong>
                <p>{{ $t('m3778') }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Step 2: Callback Setup & Live Test -->
        <div v-else class="pcp-modal-body pcp-setup-body">
          <div class="pcp-setup-card">
            <div class="pcp-setup-label">{{ $t('m3779') }}</div>
            <div class="pcp-copy-bar">
              <code class="pcp-copy-code">{{ activeChannel?.callbackUrl }}</code>
              <button type="button" class="pcp-btn pcp-btn-primary" @click="copyText(activeChannel?.callbackUrl, $t('m3741'))">
                <i class="fa-regular fa-copy"></i> {{ $t('m3780') }}
              </button>
            </div>
            <span class="pcp-hint">{{ $t('m3781') }} <code>app.public-base-url</code>。</span>
          </div>

          <!-- WeChat Personal Bridge Secret & Payload Example -->
          <div v-if="channelType === 'WECHAT_PERSONAL'" class="pcp-setup-card">
            <div class="pcp-setup-label-row">
              <span class="pcp-setup-label">{{ $t('m3782') }} <code>X-Channel-Secret</code>）</span>
              <button v-if="!revealedBridgeSecret" type="button" class="pcp-link-btn" @click="loadBridgeSecret(activeChannel)">
                <i class="fa-regular fa-eye"></i> {{ $t('m3783') }}
              </button>
            </div>
            <div class="pcp-copy-bar">
              <code class="pcp-copy-code">{{ revealedBridgeSecret || 'chsec_••••••••••••••••••••••••' }}</code>
              <button
                type="button"
                class="pcp-btn"
                :disabled="!revealedBridgeSecret"
                @click="copyText(revealedBridgeSecret, $t('m3784'))"
              >
                <i class="fa-regular fa-copy"></i> {{ $t('m3785') }}
              </button>
            </div>
            <div class="pcp-code-sample">
              <div class="pcp-sample-head">
                <span>{{ $t('m3786') }}</span>
                <button type="button" class="pcp-link-btn" @click="copyText(bridgeCurlSample, $t('m3787'))">{{ $t('m3788') }}</button>
              </div>
              <pre><code>{{ bridgeCurlSample }}</code></pre>
            </div>
          </div>

          <div class="pcp-setup-card">
            <div class="pcp-setup-label">{{ meta.name }} {{ $t('m3789') }}</div>
            <ol class="pcp-guide-steps">
              <li v-for="(step, idx) in meta.steps" :key="idx">{{ step }}</li>
            </ol>
          </div>

          <div v-if="testBanner" class="pcp-test-banner" :class="testBanner.success ? 'ok' : 'err'">
            <i :class="testBanner.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'"></i>
            <span>{{ testBanner.message }}</span>
            <span v-if="testBanner.latencyMs != null" class="pcp-latency">{{ testBanner.latencyMs }} ms</span>
          </div>
        </div>

        <div class="pcp-modal-foot">
          <template v-if="modal.step === 1">
            <button type="button" class="pcp-btn" :disabled="saving" @click="closeModal">{{ $t('m0175') }}</button>
            <button type="button" class="pcp-btn pcp-btn-primary" :disabled="saving" @click="submitForm">
              <i :class="saving ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-check'"></i>
              <span>{{ saving ? $t('m3050') : (modal.editingId ? $t('m0525') : $t('m3790')) }}</span>
            </button>
          </template>
          <template v-else>
            <button
              v-if="canManage && activeChannel"
              type="button"
              class="pcp-btn"
              :disabled="testingId === activeChannel.id"
              @click="runTest(activeChannel, true)"
            >
              <i :class="testingId === activeChannel.id ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-stethoscope'"></i>
              <span>{{ testingId === activeChannel.id ? $t('m0967') : $t('m3791') }}</span>
            </button>
            <button type="button" class="pcp-btn pcp-btn-primary" @click="closeModal">{{ $t('m1009') }}</button>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import {t, getCurrentLocale } from '../i18n'
import { confirmDialog } from '../composables/useConfirm'
import { computed, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { getChannelMeta } from './publishChannelsMeta'

const { showToast } = useToast()

const props = defineProps({
  agent: { type: Object, required: true },
  channelType: { type: String, required: true },
  canManage: { type: Boolean, default: false }
})

const emit = defineEmits(['changed'])

// 工作流用同一套渠道说明，只把称呼换掉
const meta = computed(() => {
  const m = getChannelMeta(props.channelType)
  return props.agent?.id?.startsWith('wf:') && m.subtitle ? { ...m, subtitle: m.subtitle.replaceAll(t('m0251'), t('m3792')) } : m
})
const isWorkflow = computed(() => !!props.agent?.id?.startsWith('wf:'))
const promptVariables = computed(() => Array.isArray(props.agent?.promptVariables) ? props.agent.promptVariables : [])

const channels = ref([])
const loading = ref(false)
const loadError = ref('')
const guideOpen = ref(false)
const busyId = ref('')
const testingId = ref('')
const saving = ref(false)

const modal = reactive({ open: false, step: 1, editingId: '' })
const activeChannel = ref(null)
const revealedBridgeSecret = ref('')
const testBanner = ref(null)
const visibleSecrets = reactive({})

const form = reactive({
  name: '',
  rpmLimit: 60,
  dailyTokenQuota: '',
  maxTokens: '',
  expiresAt: '',
  triggerMode: 'AT_ONLY',
  triggerKeywordsText: '',
  welcomeMessage: '',
  fallbackMessage: '',
  fixedInputs: {},
  config: {},
  secrets: {},
  configuredSecrets: {}
})

const modalTitle = computed(() => {
  if (modal.step === 2) return t('m3793', { p0: meta.value.name })
  return modal.editingId ? t('m3794', { p0: meta.value.name }) : t('m3795', { p0: meta.value.name })
})

const bridgeCurlSample = computed(() => {
  const url = activeChannel.value?.callbackUrl || t('m3796')
  const secret = revealedBridgeSecret.value || '<YOUR_BRIDGE_SECRET>'
  return t('m3797', { p0: url, p1: secret })
})

async function load() {
  if (!props.agent?.id) return
  loading.value = true
  loadError.value = ''
  try {
    const res = await http.get(`/api/agents/${encodeURIComponent(props.agent.id)}/publish-channels`, {
      channelType: props.channelType
    })
    if (res.success) {
      channels.value = Array.isArray(res.data) ? res.data : []
    } else {
      loadError.value = res.message || t('m1570')
    }
  } catch (e) {
    loadError.value = e.message || t('m3798')
  } finally {
    loading.value = false
  }
}

watch(() => [props.agent?.id, props.channelType], () => {
  guideOpen.value = false
  load()
}, { immediate: true })

function resetForm() {
  form.name = ''
  form.rpmLimit = 60
  form.dailyTokenQuota = ''
  form.maxTokens = ''
  form.expiresAt = ''
  form.triggerMode = 'AT_ONLY'
  form.triggerKeywordsText = ''
  form.welcomeMessage = ''
  form.fallbackMessage = ''
  form.fixedInputs = {}
  for (const v of promptVariables.value) {
    form.fixedInputs[v.key] = ''
  }
  form.config = {}
  for (const f of meta.value.configFields) form.config[f.key] = ''
  form.secrets = {}
  for (const f of meta.value.secretFields) form.secrets[f.key] = ''
  form.configuredSecrets = {}
  for (const k of Object.keys(visibleSecrets)) visibleSecrets[k] = false
}

function openCreate() {
  resetForm()
  modal.editingId = ''
  modal.step = 1
  activeChannel.value = null
  revealedBridgeSecret.value = ''
  testBanner.value = null
  modal.open = true
}

function openEdit(ch) {
  resetForm()
  modal.editingId = ch.id
  modal.step = 1
  activeChannel.value = ch
  revealedBridgeSecret.value = ''
  testBanner.value = null
  form.name = ch.name || ''
  form.rpmLimit = ch.rpmLimit ?? 0
  form.dailyTokenQuota = ch.dailyTokenQuota || ''
  form.maxTokens = ch.maxTokens || ''
  form.expiresAt = ch.expiresAt ? String(ch.expiresAt).slice(0, 16) : ''
  form.triggerMode = ch.triggerMode || 'AT_ONLY'
  form.triggerKeywordsText = Array.isArray(ch.triggerKeywords) ? ch.triggerKeywords.join(', ') : ''
  form.welcomeMessage = ch.welcomeMessage || ''
  form.fallbackMessage = ch.fallbackMessage || ''
  form.fixedInputs = { ...form.fixedInputs, ...(ch.fixedInputs || {}) }
  form.config = { ...form.config, ...(ch.config || {}) }
  form.configuredSecrets = { ...(ch.configuredSecrets || {}) }
  modal.open = true
}

function openSetup(ch) {
  activeChannel.value = ch
  revealedBridgeSecret.value = ch.bridgeSecret || ''
  testBanner.value = null
  modal.editingId = ch.id
  modal.step = 2
  modal.open = true
}

function closeModal() {
  modal.open = false
}

function numOrZero(v) {
  if (v === '' || v === null || v === undefined) return 0
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

async function submitForm() {
  if (!form.name.trim()) {
    showToast(t('m3799'), 'warning')
    return
  }
  const keywords = form.triggerKeywordsText
    .split(/[,，\n]/)
    .map(s => s.trim())
    .filter(Boolean)

  const payload = {
    channelType: props.channelType,
    name: form.name.trim(),
    rpmLimit: numOrZero(form.rpmLimit),
    dailyTokenQuota: numOrZero(form.dailyTokenQuota),
    maxTokens: numOrZero(form.maxTokens),
    expiresAt: form.expiresAt ? (form.expiresAt.length === 16 ? form.expiresAt + ':00' : form.expiresAt) : null,
    clearExpiresAt: !!modal.editingId && !form.expiresAt,
    triggerMode: form.triggerMode,
    triggerKeywords: keywords,
    welcomeMessage: form.welcomeMessage,
    fallbackMessage: form.fallbackMessage,
    fixedInputs: { ...form.fixedInputs },
    config: { ...form.config },
    secrets: { ...form.secrets }
  }

  saving.value = true
  try {
    const base = `/api/agents/${encodeURIComponent(props.agent.id)}/publish-channels`
    const res = modal.editingId
      ? await http.put(`${base}/${encodeURIComponent(modal.editingId)}`, payload)
      : await http.post(base, payload)
    if (!res.success) {
      showToast(res.message || t('m0181'), 'error')
      return
    }
    await load()
    emit('changed')
    if (modal.editingId) {
      showToast(t('m3800'), 'success')
      modal.open = false
    } else {
      activeChannel.value = res.data
      revealedBridgeSecret.value = res.data?.bridgeSecret || ''
      testBanner.value = null
      modal.step = 2
      showToast(t('m3801'), 'success')
    }
  } catch (e) {
    showToast(e.message || t('m0181'), 'error')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(ch) {
  busyId.value = ch.id
  try {
    const action = ch.status === 'ACTIVE' ? 'disable' : 'enable'
    const res = await http.post(`/api/agents/${encodeURIComponent(props.agent.id)}/publish-channels/${encodeURIComponent(ch.id)}/${action}`)
    if (res.success) {
      showToast(action === 'enable' ? t('m3802') : t('m3803'), 'success')
      await load()
      emit('changed')
    } else {
      showToast(res.message || t('m0946'), 'error')
    }
  } finally {
    busyId.value = ''
  }
}

async function resetCode(ch) {
  const hint = props.channelType === 'WECHAT_PERSONAL'
    ? t('m3804')
    : t('m3805')
  if (!await confirmDialog(hint)) return
  busyId.value = ch.id
  try {
    const res = await http.post(`/api/agents/${encodeURIComponent(props.agent.id)}/publish-channels/${encodeURIComponent(ch.id)}/reset-code`)
    if (res.success) {
      showToast(t('m3806'), 'success')
      await load()
      openSetup(res.data)
    } else {
      showToast(res.message || t('m3807'), 'error')
    }
  } finally {
    busyId.value = ''
  }
}

async function remove(ch) {
  if (!await confirmDialog(t('m3808', { p0: ch.name }))) return
  busyId.value = ch.id
  try {
    const res = await http.del(`/api/agents/${encodeURIComponent(props.agent.id)}/publish-channels/${encodeURIComponent(ch.id)}`)
    if (res.success) {
      showToast(t('m3809'), 'success')
      await load()
      emit('changed')
    } else {
      showToast(res.message || t('m0433'), 'error')
    }
  } finally {
    busyId.value = ''
  }
}

async function runTest(ch, inline = false) {
  testingId.value = ch.id
  if (inline) testBanner.value = null
  try {
    const res = await http.post(`/api/agents/${encodeURIComponent(props.agent.id)}/publish-channels/${encodeURIComponent(ch.id)}/test`)
    const data = res.data || {}
    if (inline) {
      testBanner.value = {
        success: !!data.success,
        message: data.message || res.message || t('m3810'),
        latencyMs: data.latencyMs
      }
    }
    showToast(data.message || res.message || t('m3810'), data.success ? 'success' : 'error')
  } catch (e) {
    if (inline) testBanner.value = { success: false, message: e.message || t('m3811') }
    showToast(e.message || t('m1118'), 'error')
  } finally {
    testingId.value = ''
  }
}

async function loadBridgeSecret(ch) {
  if (!ch) return
  try {
    const res = await http.get(`/api/agents/${encodeURIComponent(props.agent.id)}/publish-channels/${encodeURIComponent(ch.id)}/bridge-secret`)
    if (res.success && res.data?.bridgeSecret) {
      revealedBridgeSecret.value = res.data.bridgeSecret
    } else {
      showToast(res.message || t('m3812'), 'error')
    }
  } catch (e) {
    showToast(e.message || t('m3812'), 'error')
  }
}

async function copyText(text, okMsg) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    showToast(okMsg || t('m0007'), 'success')
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    showToast(okMsg || t('m0007'), 'success')
  }
}

function stateLabel(s) {
  return ({ ACTIVE: t('m0192'), DISABLED: t('m0185'), EXPIRED: t('m0186'), QUOTA_EXCEEDED: t('m3813') })[s] || s
}

function stateClass(s) {
  return ({
    ACTIVE: 'pcp-badge-ok',
    DISABLED: 'pcp-badge-off',
    EXPIRED: 'pcp-badge-warn',
    QUOTA_EXCEEDED: 'pcp-badge-err'
  })[s] || 'pcp-badge-plain'
}

function triggerLabel(m) {
  return ({ AT_ONLY: t('m3760'), KEYWORD: t('m3814'), ALL: t('m3815') })[m] || t('m3760')
}

function describeInputs(map) {
  return Object.entries(map || {}).map(([k, v]) => `${k}=${v}`).join(' · ')
}

function formatNum(n) {
  return Number(n || 0).toLocaleString(getCurrentLocale())
}

function formatTime(v) {
  if (!v) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v).replace('T', ' ').slice(0, 16)
  return d.toLocaleString(getCurrentLocale(), { hour12: false }).slice(0, 16)
}

function truncate(s, max) {
  if (!s) return ''
  return s.length <= max ? s : s.slice(0, max) + '…'
}

defineExpose({ load })
</script>

<style scoped>
.pcp {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pcp-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 18px 20px;
  border-radius: 14px;
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color);
}

.pcp-head-left {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  flex: 1;
  min-width: 260px;
}

.pcp-brand-icon-wrap {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: var(--bg-input, #f8fafc);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pcp-brand-icon {
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.pcp-head-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pcp-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.pcp-title {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--text-primary);
}

.pcp-count-pill {
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue, #2563eb);
}

.pcp-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--text-secondary);
}

.pcp-cap-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}

.pcp-cap-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--text-secondary);
  background: var(--bg-input, #f8fafc);
  border: 1px solid var(--border-color);
  border-radius: 999px;
  padding: 2px 9px;
}

.pcp-cap-chip i {
  font-size: 10px;
  color: var(--accent-blue, #2563eb);
}

.pcp-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.pcp-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background: var(--bg-card, #ffffff);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.16s ease;
}

.pcp-btn:hover:not(:disabled) {
  border-color: var(--accent-blue, #2563eb);
  color: var(--accent-blue, #2563eb);
}

.pcp-btn-primary {
  background: var(--accent-blue, #2563eb);
  border-color: var(--accent-blue, #2563eb);
  color: #ffffff;
}

.pcp-btn-primary:hover:not(:disabled) {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #ffffff;
}

.pcp-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pcp-guide-box {
  padding: 14px 18px;
  border-radius: 12px;
  background: rgba(59, 130, 246, 0.05);
  border: 1px solid rgba(59, 130, 246, 0.18);
}

.pcp-guide-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--accent-blue, #2563eb);
  margin-bottom: 8px;
}

.pcp-guide-steps {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12.8px;
  line-height: 1.55;
  color: var(--text-secondary);
}

.pcp-notice {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 12.8px;
}

.pcp-notice-warn {
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  color: var(--accent-amber, #b45309);
}

.pcp-empty {
  text-align: center;
  padding: 46px 20px;
  color: var(--text-muted);
  font-size: 13.5px;
}

.pcp-empty-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 18px;
  align-items: stretch;
}

.pcp-empty-card {
  background: var(--bg-card, #ffffff);
  border: 1px dashed var(--border-color);
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 48px 28px;
}

.pcp-empty-logo-wrap {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: var(--bg-input, #f8fafc);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
}

.pcp-empty-logo {
  width: 38px;
  height: 38px;
  object-fit: contain;
}

.pcp-empty-card h4 {
  margin: 4px 0 0;
  color: var(--text-primary);
  font-size: 16px;
}

.pcp-empty-card p {
  margin: 0 0 6px;
  max-width: 380px;
  font-size: 13px;
  line-height: 1.6;
}

.pcp-onboard-card {
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color);
  border-radius: 14px;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pcp-onboard-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
}

.pcp-onboard-head i {
  color: var(--accent-blue, #2563eb);
}

.pcp-onboard-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

.pcp-onboard-steps li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--text-secondary);
}

.pcp-step-num {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue, #2563eb);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.pcp-onboard-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
  font-size: 12px;
  color: var(--text-muted);
}

.pcp-onboard-foot span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.pcp-onboard-foot i {
  color: var(--accent-emerald, #059669);
}

.pcp-list {
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  border: 1px solid var(--border-color);
  background: var(--bg-card, #ffffff);
  overflow: hidden;
}

.pcp-row {
  display: grid;
  grid-template-columns: minmax(170px, 1.25fr) minmax(200px, 1.45fr) minmax(150px, 1fr) minmax(150px, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--border-color);
}

.pcp-row:last-child {
  border-bottom: none;
}

.pcp-row-head {
  background: var(--bg-input, #f8fafc);
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 10px 16px;
}

.pcp-card {
  transition: background-color 0.14s ease;
}

.pcp-card:hover {
  background: rgba(59, 130, 246, 0.03);
}

.pcp-card-off {
  opacity: 0.72;
}

.pcp-col-name {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.pcp-name {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

.pcp-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.pcp-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.pcp-badge-ok {
  background: rgba(16, 185, 129, 0.12);
  color: var(--accent-emerald, #059669);
}

.pcp-badge-off {
  background: rgba(100, 116, 139, 0.14);
  color: var(--text-muted);
}

.pcp-badge-warn {
  background: rgba(245, 158, 11, 0.14);
  color: var(--accent-amber, #d97706);
}

.pcp-badge-err {
  background: rgba(239, 68, 68, 0.14);
  color: var(--accent-rose, #dc2626);
}

.pcp-badge-plain {
  background: var(--bg-input, #f1f5f9);
  color: var(--text-secondary);
}

.pcp-badge-accent {
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue, #2563eb);
}

.pcp-col-url {
  min-width: 0;
}

.pcp-url {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 7px;
  background: var(--bg-input, #f8fafc);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
}

.pcp-col-stats,
.pcp-col-health {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  min-width: 0;
}

.pcp-col-stats i,
.pcp-col-health i {
  width: 14px;
  color: var(--text-muted);
}

.pcp-error-tag {
  color: var(--accent-rose, #dc2626);
  font-size: 11.5px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.pcp-error-tag i {
  color: var(--accent-rose, #dc2626);
}

.pcp-col-actions {
  justify-self: end;
}

.pcp-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.pcp-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.14s ease;
}

.pcp-icon:hover:not(:disabled) {
  background: var(--bg-input, #f1f5f9);
  border-color: var(--border-color);
  color: var(--accent-blue, #2563eb);
}

.pcp-icon-danger:hover:not(:disabled) {
  color: var(--accent-rose, #dc2626);
  background: rgba(239, 68, 68, 0.08);
  border-color: rgba(239, 68, 68, 0.25);
}

.pcp-icon:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Modal */
.pcp-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.pcp-modal {
  width: 100%;
  max-width: 920px;
  max-height: 90vh;
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  box-shadow: 0 24px 64px rgba(15, 23, 42, 0.24);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.pcp-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 20px;
  border-bottom: 1px solid var(--border-color);
}

.pcp-modal-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.pcp-modal-icon {
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.pcp-step-pills {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pcp-step-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-muted);
  font-weight: 500;
}

.pcp-step-pill i {
  font-style: normal;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  background: var(--bg-input, #f1f5f9);
  border: 1px solid var(--border-color);
}

.pcp-step-pill.active {
  color: var(--accent-blue, #2563eb);
  font-weight: 600;
}

.pcp-step-pill.active i {
  background: var(--accent-blue, #2563eb);
  border-color: var(--accent-blue, #2563eb);
  color: #fff;
}

.pcp-step-pill.done i {
  background: var(--accent-emerald, #10b981);
  border-color: var(--accent-emerald, #10b981);
  color: #fff;
}

.pcp-step-sep {
  width: 28px;
  height: 1px;
  background: var(--border-color);
}

.pcp-modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.pcp-two-col {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 24px;
}

.pcp-col {
  display: flex;
  flex-direction: column;
  gap: 13px;
  min-width: 0;
}

.pcp-col-right {
  padding-left: 24px;
  border-left: 1px solid var(--border-color);
}

.pcp-section-label {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-secondary);
  letter-spacing: 0.02em;
  margin-bottom: 2px;
}

.pcp-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.pcp-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pcp-label {
  font-size: 12.8px;
  font-weight: 600;
  color: var(--text-primary);
}

.pcp-label em {
  color: var(--accent-rose, #ef4444);
  font-style: normal;
}

.pcp-saved-tag {
  font-size: 11px;
  color: var(--accent-emerald, #059669);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.pcp-input,
.pcp-textarea {
  width: 100%;
  box-sizing: border-box;
  border-radius: 9px;
  border: 1px solid var(--border-color);
  background: var(--bg-input, #f8fafc);
  color: var(--text-primary);
  font-size: 13px;
  padding: 8px 11px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.pcp-input {
  height: 36px;
}

.pcp-input:focus,
.pcp-textarea:focus {
  border-color: var(--accent-blue, #2563eb);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.14);
}

.pcp-grid-2 {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 10px;
}

.pcp-seg {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: var(--bg-input, #f1f5f9);
  border: 1px solid var(--border-color);
}

.pcp-seg button {
  height: 30px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.14s ease;
}

.pcp-seg button.active {
  background: var(--bg-card, #ffffff);
  color: var(--accent-blue, #2563eb);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

.pcp-hint {
  font-size: 11.8px;
  color: var(--text-muted);
  line-height: 1.45;
}

.pcp-secret-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.pcp-secret-wrap .pcp-input {
  padding-right: 36px;
}

.pcp-eye-btn {
  position: absolute;
  right: 6px;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 6px;
}

.pcp-eye-btn:hover {
  color: var(--text-primary);
}

.pcp-vars-box {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-input, #f8fafc);
  border: 1px solid var(--border-color);
}

.pcp-vars-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
  margin-top: 6px;
}

.pcp-var-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pcp-var-name {
  font-size: 11.5px;
  color: var(--text-secondary);
  font-weight: 500;
}

.pcp-security-note {
  margin-top: auto;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 13px;
  border-radius: 10px;
  background: rgba(16, 185, 129, 0.07);
  border: 1px solid rgba(16, 185, 129, 0.22);
  font-size: 12px;
  color: var(--text-secondary);
}

.pcp-security-note i {
  color: var(--accent-emerald, #059669);
  margin-top: 2px;
}

.pcp-security-note strong {
  display: block;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.pcp-security-note p {
  margin: 0;
  line-height: 1.5;
}

/* Step 2 Setup */
.pcp-setup-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pcp-setup-card {
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--bg-input, #f8fafc);
  border: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pcp-setup-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pcp-setup-label {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-primary);
}

.pcp-copy-bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pcp-copy-code {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;
  padding: 8px 12px;
  border-radius: 9px;
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color);
  font-size: 12.5px;
  color: var(--text-primary);
}

.pcp-link-btn {
  border: none;
  background: transparent;
  color: var(--accent-blue, #2563eb);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.pcp-code-sample {
  margin-top: 4px;
  border-radius: 9px;
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.pcp-sample-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 12px;
  border-bottom: 1px solid var(--border-color);
  font-size: 12px;
  color: var(--text-secondary);
}

.pcp-code-sample pre {
  margin: 0;
  padding: 10px 12px;
  overflow-x: auto;
  font-size: 11.8px;
  line-height: 1.5;
  color: var(--text-primary);
}

.pcp-test-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
}

.pcp-test-banner.ok {
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: var(--accent-emerald, #059669);
}

.pcp-test-banner.err {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: var(--accent-rose, #dc2626);
}

.pcp-latency {
  margin-left: auto;
  font-size: 11.5px;
  opacity: 0.85;
}

.pcp-modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid var(--border-color);
}

@media (max-width: 1060px) {
  .pcp-empty-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .pcp-two-col {
    grid-template-columns: 1fr;
  }
  .pcp-col-right {
    padding-left: 0;
    padding-top: 16px;
    border-left: none;
    border-top: 1px solid var(--border-color);
  }
  .pcp-row {
    grid-template-columns: 1fr;
  }
  .pcp-row-head {
    display: none;
  }
  .pcp-col-actions {
    justify-self: start;
  }
}
</style>
