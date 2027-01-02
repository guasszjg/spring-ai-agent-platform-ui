<template>
  <section class="debug-workspace logs-workspace">
    <div class="workspace-heading">
      <h2>{{ $t('m0217') }}</h2>
      <p>
        {{ $t('m0218') }}
        <a class="workspace-more" href="javascript:void(0)">{{ $t('m0219') }} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
      </p>
    </div>

    <div class="logs-toolbar">
      <label class="logs-filter">
        <i class="fa-regular fa-calendar"></i>
        <select v-model="range" @change="reload">
          <option value="today">{{ $t('m0220') }}</option>
          <option value="7days">{{ $t('m0221') }}</option>
          <option value="30days">{{ $t('m0222') }}</option>
          <option value="all">{{ $t('m0223') }}</option>
        </select>
      </label>
      <label class="logs-filter">
        <select v-model="statusFilter">
          <option value="all">{{ $t('m0223') }}</option>
        </select>
      </label>
      <div class="logs-search">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input v-model="keyword" type="search" :placeholder="$t('m0224')" @input="onSearch">
      </div>
      <div class="logs-sort">
        <select v-model="sort" @change="reload">
          <option value="createdAt">{{ $t('m0225') }}</option>
          <option value="updatedAt">{{ $t('m0226') }}</option>
        </select>
        <button class="logs-order-btn" type="button" :title="order === 'desc' ? $t('m0227') : $t('m0228')" @click="toggleOrder">
          <i class="fa-solid" :class="order === 'desc' ? 'fa-arrow-down-wide-short' : 'fa-arrow-up-wide-short'"></i>
        </button>
      </div>
    </div>

    <div class="logs-table-card">
      <table class="logs-table">
        <thead>
          <tr>
            <th>{{ $t('m0229') }}</th>
            <th>{{ $t('m0230') }}</th>
            <th>{{ $t('m0231') }}</th>
            <th>{{ $t('m0232') }}</th>
            <th>{{ $t('m0233') }}</th>
            <th>{{ $t('m0234') }}</th>
            <th>{{ $t('m0235') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!records.length">
            <td colspan="7" class="logs-empty">{{ $t('m0236') }}</td>
          </tr>
          <tr v-for="item in records" :key="item.id" @click="openDetail(item)">
            <td>
              <div class="logs-title-cell">
                <i class="fa-regular fa-comment-dots"></i>
                <span>{{ item.title || $t('m0237') }}</span>
              </div>
            </td>
            <td class="logs-account">{{ item.account || 'N/A' }}</td>
            <td>{{ item.messageCount || 0 }}</td>
            <td class="logs-na">{{ feedbackLabel(item.userFeedback) }}</td>
            <td class="logs-na">{{ feedbackLabel(item.adminFeedback) }}</td>
            <td>{{ formatDateTime(item.updatedAt) }}</td>
            <td>{{ formatDateTime(item.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="records.length > 0" class="logs-pager">
      <div class="logs-pager-info">
        <span>{{ $t('m0038') }} {{ total }} {{ $t('m0238') }}</span>
        <select v-model.number="pageSize" class="logs-size-select" @change="onSizeChange">
          <option :value="10">{{ $t('m0239') }}</option>
          <option :value="20">{{ $t('m0240') }}</option>
          <option :value="50">{{ $t('m0241') }}</option>
        </select>
      </div>
      <div class="logs-pager-controls">
        <button type="button" :disabled="page <= 1" @click="changePage(page - 1)">
          <i class="fa-solid fa-chevron-left"></i> {{ $t('m0242') }}
        </button>
        <span class="logs-page-indicator">{{ $t('m0243') }} {{ page }} / {{ totalPages }} {{ $t('m0244') }}</span>
        <button type="button" :disabled="page >= totalPages" @click="changePage(page + 1)">
          {{ $t('m0245') }} <i class="fa-solid fa-chevron-right"></i>
        </button>
      </div>
    </div>

    <div v-if="detail" class="logs-drawer-mask" @click.self="closeDetail">
      <aside class="logs-drawer" :class="{ 'logs-drawer-wide': expandedTraceMsgIds.size > 0 }">
        <div class="logs-drawer-head">
          <div>
            <h3>{{ detail.conversation?.title || $t('m0246') }}</h3>
            <p>{{ detail.conversation?.account }} · {{ detail.conversation?.messageCount || 0 }} {{ $t('m0247') }}</p>
          </div>
          <button type="button" class="ms-close" @click="closeDetail"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="logs-drawer-body">
          <div v-if="detail.conversation?.memorySummary" class="logs-memory-summary">
            <div class="logs-memory-head">
              <span><i class="fa-solid fa-compress"></i> {{ $t('m0248') }}</span>
              <span v-if="detail.conversation?.summaryMsgCount" class="logs-memory-count">
                {{ $t('m0249') }} {{ detail.conversation.summaryMsgCount }} {{ $t('m0247') }}
              </span>
            </div>
            <div class="logs-memory-body">{{ detail.conversation.memorySummary }}</div>
          </div>
          <div v-for="msg in detail.messages || []" :key="msg.id" class="logs-msg" :class="'logs-msg-' + msg.role">
            <div class="logs-msg-role">{{ msg.role === 'user' ? $t('m0250') : $t('m0251') }}</div>
            <div class="logs-msg-content">{{ msg.content }}</div>
            <div v-if="msg.role === 'assistant'" class="logs-msg-meta">
              <span v-if="msg.model">{{ msg.model }}</span>
              <span v-if="msg.latencyMs">{{ msg.latencyMs }}ms</span>
              <span v-if="msg.tokensUsed">{{ msg.tokensUsed }} Tokens</span>
              <span v-if="correctionOf(msg)" class="logs-corr-chip" :class="'is-' + correctionOf(msg).status.toLowerCase()">
                {{ CORRECTION_STATUS[correctionOf(msg).status] }}
              </span>
              <button type="button" class="logs-corr-btn" :title="$t('m0252')" @click="openCorrection(msg)">
                <i class="fa-solid fa-pen-to-square"></i><span>{{ $t('m0253') }}</span>
              </button>
              <button
                v-if="parseTrace(msg.traceJson)"
                type="button"
                class="logs-trace-toggle"
                :class="{ active: expandedTraceMsgIds.has(msg.id) }"
                @click="toggleTrace(msg.id)"
              >
                <i class="fa-solid fa-diagram-project"></i>
                <span>{{ expandedTraceMsgIds.has(msg.id) ? $t('m0254') : $t('m0255', { p0: parseTrace(msg.traceJson).steps?.length || 0 }) }}</span>
              </button>
            </div>
            <div v-if="msg.role === 'assistant' && expandedTraceMsgIds.has(msg.id) && parseTrace(msg.traceJson)" class="logs-trace-panel-wrap">
              <CallTracePanel :trace="parseTrace(msg.traceJson)" compact />
            </div>
          </div>
        </div>
      </aside>
    </div>

    <LogCorrectionDialog
      :open="!!correctionMsgId"
      :agent-id="agentId"
      :conversation-id="detail?.conversation?.id || ''"
      :message-id="correctionMsgId"
      @close="correctionMsgId = ''"
      @changed="loadCorrections"
    />
  </section>
</template>

<script setup>
import { t } from '../i18n'
import { onMounted, ref } from 'vue'
import { http } from '../api/http'
import CallTracePanel from './CallTracePanel.vue'
import LogCorrectionDialog from './LogCorrectionDialog.vue'

const props = defineProps({
  agentId: { type: String, required: true }
})

const range = ref('7days')
const statusFilter = ref('all')
const keyword = ref('')
const sort = ref('createdAt')
const order = ref('desc')
const LOGS_PAGE_SIZE_KEY = 'agent_logs_page_size'

function getInitialPageSize() {
  const saved = localStorage.getItem(LOGS_PAGE_SIZE_KEY)
  const num = Number(saved)
  if ([10, 20, 50].includes(num)) {
    return num
  }
  return 20
}

const page = ref(1)
const pageSize = ref(getInitialPageSize())
const total = ref(0)
const records = ref([])
const totalPages = ref(1)
const detail = ref(null)
const expandedTraceMsgIds = ref(new Set())
const traceCache = new Map()
// 日志纠错：每轮回答最新的纠错状态
const CORRECTION_STATUS = { get PENDING() { return t('m0256') }, get APPLIED() { return t('m0257') }, get REJECTED() { return t('m0258') }, get IGNORED() { return t('m0259') }, get REVERTED() { return t('m0260') }, get REOPENED() { return t('m0261') } }
const corrections = ref({})
const correctionMsgId = ref('')
function correctionOf(msg) {
  return corrections.value[msg.id] || null
}
function openCorrection(msg) {
  correctionMsgId.value = msg.id
}
async function loadCorrections() {
  const id = detail.value?.conversation?.id
  if (!id) return
  const res = await http.get(`/api/agents/${props.agentId}/logs/${encodeURIComponent(id)}/corrections`)
  if (res.success && detail.value?.conversation?.id === id) corrections.value = res.data || {}
}
let searchTimer = null

function parseTrace(raw) {
  if (!raw) return null
  if (typeof raw === 'object') return raw
  if (traceCache.has(raw)) return traceCache.get(raw)
  try {
    const parsed = JSON.parse(raw)
    traceCache.set(raw, parsed)
    return parsed
  } catch {
    traceCache.set(raw, null)
    return null
  }
}

function toggleTrace(msgId) {
  const next = new Set(expandedTraceMsgIds.value)
  if (next.has(msgId)) next.delete(msgId)
  else next.add(msgId)
  expandedTraceMsgIds.value = next
}

function closeDetail() {
  detail.value = null
  expandedTraceMsgIds.value = new Set()
}

function feedbackLabel(value) {
  return value ? value : 'N/A'
}

function formatDateTime(value) {
  if (!value) return '-'
  const date = Array.isArray(value)
    ? new Date(value[0], (value[1] || 1) - 1, value[2] || 1, value[3] || 0, value[4] || 0, value[5] || 0)
    : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

async function reload() {
  const res = await http.get(`/api/agents/${props.agentId}/logs`, {
    range: range.value,
    keyword: keyword.value,
    sort: sort.value,
    order: order.value,
    page: page.value,
    size: pageSize.value
  })
  if (res.success && res.data) {
    records.value = res.data.records || []
    total.value = res.data.total || 0
    totalPages.value = res.data.totalPages || 1
    return true
  } else {
    records.value = []
    total.value = 0
    totalPages.value = 1
    return false
  }
}

function onSizeChange() {
  localStorage.setItem(LOGS_PAGE_SIZE_KEY, String(pageSize.value))
  page.value = 1
  reload()
}

function onSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    reload()
  }, 280)
}

function toggleOrder() {
  order.value = order.value === 'desc' ? 'asc' : 'desc'
  reload()
}

function changePage(next) {
  page.value = next
  reload()
}

async function openDetail(item) {
  expandedTraceMsgIds.value = new Set()
  const res = await http.get(`/api/agents/${props.agentId}/logs/${item.id}`)
  if (res.success) {
    detail.value = res.data
    corrections.value = {}
    loadCorrections()
    return true
  }
  return false
}

async function applyAssistantUiEffect(effect) {
  if (detail.value) return false
  const ref = effect.resourceRef
  const traceId = effect.formData?.traceMessageId
  if (ref) {
    if (!(await openDetail({ id: encodeURIComponent(ref) }))) return false
    if (traceId) {
      const message = detail.value?.messages?.find(msg => String(msg.id) === traceId)
      if (!message || !parseTrace(message.traceJson)) return false
      toggleTrace(message.id)
    }
    return true
  }
  clearTimeout(searchTimer)
  keyword.value = typeof effect.formData?.keyword === 'string' ? effect.formData.keyword : ''
  page.value = 1
  return reload()
}

defineExpose({ applyAssistantUiEffect })

onMounted(reload)
</script>

<style scoped>
.logs-drawer-wide {
  width: min(760px, 92vw) !important;
  max-width: 92vw !important;
  transition: width 0.2s ease;
}

.logs-trace-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--accent-blue);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  margin-left: auto;
  transition: all 0.16s ease;
}

.logs-trace-toggle:hover,
.logs-trace-toggle.active {
  background: rgba(59, 130, 246, 0.12);
  border-color: rgba(59, 130, 246, 0.4);
}

.logs-corr-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
}

.logs-corr-btn:hover {
  color: var(--accent-blue);
  border-color: rgba(59, 130, 246, 0.4);
}

.logs-corr-chip {
  padding: 0 8px;
  border-radius: 9px;
  font-size: 11px;
  line-height: 18px;
  color: var(--text-secondary);
  background: var(--bg-input);
}

.logs-corr-chip.is-applied { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.logs-corr-chip.is-pending { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.logs-corr-chip.is-rejected { color: var(--accent-rose, #f43f5e); background: rgba(244, 63, 94, 0.1); }

.logs-trace-panel-wrap {
  margin-top: 10px;
}

.logs-memory-summary {
  margin-bottom: 12px;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid rgba(59, 130, 246, 0.25);
  background: rgba(59, 130, 246, 0.06);
}

.logs-memory-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-blue, #3b82f6);
}

.logs-memory-count {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
}

.logs-memory-body {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-secondary);
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
