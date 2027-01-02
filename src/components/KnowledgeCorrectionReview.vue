<template>
  <div class="kcr">
    <div class="kcr-toolbar">
      <div class="kcr-tabs">
        <button v-for="s in STATUSES" :key="s.value" type="button" :class="{ active: status === s.value }" @click="status = s.value">
          {{ s.label }}
        </button>
      </div>
      <span class="kcr-muted">{{ total }} {{ $t('m0562') }}</span>
    </div>

    <div v-if="loading" class="kcr-empty"><i class="fa-solid fa-spinner fa-spin"></i></div>
    <div v-else-if="!rows.length" class="kcr-empty">
      <i class="fa-solid fa-clipboard-check"></i>
      <p>{{ status === 'PENDING' ? $t('m2260') : $t('m1555') }}</p>
    </div>

    <div v-else class="kcr-list">
      <div v-for="row in rows" :key="row.id" class="kcr-card">
        <div class="kcr-src">
          <div class="kcr-meta">
            <span class="kcr-kind">{{ KIND_TEXT[row.kind] }}</span>
            <span class="kcr-muted">{{ row.agentName }} · {{ formatTime(row.createdAt) }}</span>
          </div>
          <div class="kcr-q"><span class="kcr-badge">{{ $t('m1556') }}</span>{{ row.question }}</div>
          <div class="kcr-reply"><span class="kcr-muted">{{ $t('m2261') }}</span>{{ row.reply }}</div>
          <p v-if="row.note" class="kcr-muted">{{ $t('m2262') }}{{ row.note }}</p>
        </div>

        <div class="kcr-change">
          <p v-if="row.faqMissing && row.kind !== 'NEW_FAQ'" class="kcr-warn">{{ $t('m1559') }}</p>

          <!-- 关联已有 FAQ -->
          <template v-if="row.kind === 'LINK_FAQ'">
            <div class="kcr-line"><span class="kcr-label">FAQ</span><span class="kcr-strong">{{ row.faqQuestion }}</span></div>
            <div class="kcr-line">
              <span class="kcr-label">{{ $t('m2263') }}</span>
              <input v-if="editable" v-model="edits[row.id].aliasText" class="kcr-input" maxlength="200">
              <span v-else>{{ row.aliasText }}</span>
            </div>
            <div class="kcr-answer">{{ row.faqAnswer }}</div>
          </template>

          <!-- 新建 FAQ -->
          <template v-if="row.kind === 'NEW_FAQ'">
            <div class="kcr-line">
              <span class="kcr-label">{{ $t('m0293') }}</span>
              <input v-if="editable" v-model="edits[row.id].question" class="kcr-input" maxlength="200">
              <span v-else class="kcr-strong">{{ row.newQuestion }}</span>
            </div>
            <div class="kcr-line kcr-top">
              <span class="kcr-label">{{ $t('m0990') }}</span>
              <textarea v-if="editable" v-model="edits[row.id].answer" class="kcr-input" rows="4"></textarea>
              <span v-else class="kcr-pre">{{ row.newAnswer }}</span>
            </div>
          </template>

          <!-- 修正答案：新旧对照 -->
          <template v-if="row.kind === 'FIX_ANSWER'">
            <div class="kcr-line"><span class="kcr-label">FAQ</span><span class="kcr-strong">{{ row.faqQuestion }}</span>
              <span v-if="row.faqAliasCount" class="kcr-muted">（{{ row.faqAliasCount }} {{ $t('m2264') }}</span></div>
            <div class="kcr-line kcr-top">
              <span class="kcr-label">{{ row.status === 'PENDING' ? $t('m1574') : $t('m2265') }}</span>
              <span class="kcr-pre kcr-old">{{ row.status === 'PENDING' ? row.faqAnswer : row.beforeAnswer }}</span>
            </div>
            <div class="kcr-line kcr-top">
              <span class="kcr-label">{{ $t('m2266') }}</span>
              <textarea v-if="editable" v-model="edits[row.id].answer" class="kcr-input" rows="4"></textarea>
              <span v-else class="kcr-pre kcr-new">{{ row.newAnswer }}</span>
            </div>
          </template>

          <div v-if="retests[row.id]" class="kcr-result" :class="retests[row.id].hit && retests[row.id].targetHit ? 'is-ok' : 'is-warn'">
            <strong>{{ retestTitle(retests[row.id]) }}</strong>
            <span>{{ retests[row.id].hit ? '「' + retests[row.id].faqQuestion + '」' : retests[row.id].reason }}</span>
          </div>

          <div v-if="canManage" class="kcr-actions">
            <template v-if="row.status === 'PENDING'">
              <button type="button" class="btn-create-agent kcr-btn" :disabled="busy" @click="approve(row)">
                <i class="fa-solid fa-check"></i><span>{{ $t('m2267') }}</span>
              </button>
              <button type="button" class="btn-secondary kcr-btn" :disabled="busy" @click="reject(row)">{{ $t('m2268') }}</button>
            </template>
            <template v-else-if="row.status === 'APPLIED'">
              <button type="button" class="btn-secondary kcr-btn" :disabled="busy" @click="retest(row)">
                <i class="fa-solid fa-rotate"></i><span>{{ $t('m2269') }}</span>
              </button>
              <button type="button" class="btn-secondary kcr-btn" :disabled="busy" :title="$t('m2270')" @click="addToEval(row)">
                <i class="fa-solid fa-clipboard-check"></i><span>{{ $t('m2271') }}</span>
              </button>
              <button type="button" class="btn-secondary kcr-btn" :disabled="busy" @click="revert(row)">{{ $t('m1241') }}</button>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div v-if="total > size" class="kcr-pager">
      <button type="button" class="btn-secondary kcr-btn" :disabled="page <= 1" @click="page--">{{ $t('m0242') }}</button>
      <span class="kcr-muted">{{ $t('m0243') }} {{ page }} / {{ Math.ceil(total / size) }} {{ $t('m0244') }}</span>
      <button type="button" class="btn-secondary kcr-btn" :disabled="page >= Math.ceil(total / size)" @click="page++">{{ $t('m0245') }}</button>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { confirmDialog, promptDialog } from '../composables/useConfirm'

const props = defineProps({
  kbId: { type: String, required: true },
  canManage: { type: Boolean, default: false }
})
const emit = defineEmits(['changed'])
const { showToast } = useToast()

const STATUSES = [
  { value: 'PENDING', get label() { return t('m1563') } },
  { value: 'APPLIED', get label() { return t('m2272') } },
  { value: 'REJECTED', get label() { return t('m2273') } },
  { value: 'REVERTED', get label() { return t('m2274') } }
]
const KIND_TEXT = { get LINK_FAQ() { return t('m2275') }, get NEW_FAQ() { return t('m2276') }, get FIX_ANSWER() { return t('m2277') } }
const status = ref('PENDING')
const rows = ref([])
const total = ref(0)
const page = ref(1)
const size = 10
const loading = ref(false)
const busy = ref(false)
const edits = reactive({})
const retests = reactive({})

const editable = computed(() => status.value === 'PENDING' && props.canManage)
const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/corrections`)

function formatTime(v) {
  if (!v) return ''
  const d = Array.isArray(v) ? new Date(v[0], (v[1] || 1) - 1, v[2] || 1, v[3] || 0, v[4] || 0) : new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  const p = n => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function retestTitle(r) {
  if (!r.hit) return t('m2278')
  return r.targetHit ? t('m2279') : t('m2280')
}

async function load(silent = false) {
  if (!silent) loading.value = true
  const res = await http.get(base.value, { status: status.value, page: page.value, size })
  loading.value = false
  if (!res.success) {
    showToast(res.message || t('m1570'), 'error')
    return
  }
  rows.value = res.data?.records || []
  total.value = res.data?.total || 0
  for (const r of rows.value) {
    if (!edits[r.id]) edits[r.id] = { aliasText: r.aliasText || '', question: r.newQuestion || '', answer: r.newAnswer || '' }
  }
}

async function act(path, body, okText) {
  busy.value = true
  const res = await http.post(`/api/corrections/${encodeURIComponent(path)}`, body)
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m0946'), 'error', 6000)
    return null
  }
  if (okText) showToast(okText, 'success')
  await load(true)
  emit('changed')
  return res
}

function approve(row) {
  const e = edits[row.id] || {}
  return act(`${row.id}/approve`, {
    aliasText: row.kind === 'LINK_FAQ' ? e.aliasText : null,
    question: row.kind === 'NEW_FAQ' ? e.question : null,
    answer: row.kind !== 'LINK_FAQ' ? e.answer : null
  }, t('m2272'))
}

async function reject(row) {
  const note = await promptDialog({ title: t('m2281'), message: t('m2282'), placeholder: t('m2283'), confirmText: t('m2268'), tone: 'warning', multiline: true })
  if (note === null) return
  return act(`${row.id}/reject`, { note }, t('m2273'))
}

async function revert(row, force = false) {
  const tip = { LINK_FAQ: t('m2284', { p0: row.aliasText }), NEW_FAQ: t('m2285'), FIX_ANSWER: t('m2286') }[row.kind]
  if (!force && !(await confirmDialog({ title: t('m2287'), message: t('m2288', { p0: tip }), confirmText: t('m1241'), tone: 'danger', icon: 'fa-solid fa-rotate-left' }))) return
  busy.value = true
  const res = await http.post(`/api/corrections/${encodeURIComponent(row.id)}/revert`, { force })
  busy.value = false
  if (!res.success) {
    if (res.data?.changed) {
      const cur = res.data.current || {}
      if (await confirmDialog({ title: t('m2289'), message: `${res.message}。`, detail: cur.answer || '', detailLabel: t('m1574'), confirmText: t('m2290'), tone: 'danger', icon: 'fa-solid fa-rotate-left' })) await revert(row, true)
      return
    }
    showToast(res.message || t('m2259'), 'error', 6000)
    return
  }
  showToast(t('m2274'), 'success')
  await load(true)
  emit('changed')
}

async function addToEval(row) {
  busy.value = true
  const res = await http.post(`/api/corrections/${encodeURIComponent(row.id)}/add-to-eval`)
  busy.value = false
  showToast(res.success ? t('m2291', { p0: row.agentName || t('m0251') }) : (res.message || t('m2292')), res.success ? 'success' : 'error')
}

async function retest(row) {
  busy.value = true
  const res = await http.post(`/api/corrections/${encodeURIComponent(row.id)}/retest`)
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m2293'), 'error')
    return
  }
  retests[row.id] = res.data
}

watch(status, () => { page.value = 1; load() })
watch(page, () => load())
onMounted(() => load())
</script>

<style scoped>
.kcr { display: flex; flex-direction: column; gap: 12px; }
.kcr-toolbar { display: flex; align-items: center; gap: 12px; }
.kcr-tabs { display: flex; gap: 6px; }
.kcr-tabs button { padding: 4px 14px; font: inherit; font-size: 12.5px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer; }
.kcr-tabs button.active { color: var(--brand-text, var(--accent-blue)); border-color: var(--brand, var(--accent-blue)); font-weight: 600; }
.kcr-muted { font-size: 12px; color: var(--text-muted); }
.kcr-empty { padding: 48px 0; text-align: center; color: var(--text-muted); font-size: 13px; }
.kcr-empty i { font-size: 26px; opacity: 0.5; }
.kcr-list { display: flex; flex-direction: column; gap: 10px; }
.kcr-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 18px; padding: 14px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.kcr-src, .kcr-change { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.kcr-meta { display: flex; align-items: center; gap: 8px; }
.kcr-kind { padding: 0 8px; font-size: 11.5px; line-height: 20px; border-radius: 10px; color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.kcr-q { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; font-weight: 600; color: var(--text-primary); }
.kcr-badge { flex: none; width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; border-radius: 5px; color: var(--accent-blue); background: rgba(59, 130, 246, 0.14); }
.kcr-reply { font-size: 12.5px; line-height: 1.6; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
.kcr-line { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--text-secondary); }
.kcr-line.kcr-top { align-items: flex-start; }
.kcr-label { flex: none; width: 70px; font-size: 12px; color: var(--text-muted); }
.kcr-strong { font-weight: 600; color: var(--text-primary); }
.kcr-answer { margin-left: 80px; font-size: 12px; line-height: 1.6; color: var(--text-muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
.kcr-pre { white-space: pre-wrap; line-height: 1.6; }
.kcr-old { color: var(--text-muted); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--text-muted) 50%, transparent); }
.kcr-new { color: var(--text-primary); }
.kcr-input { flex: 1; min-width: 0; padding: 6px 10px; font: inherit; font-size: 13px; line-height: 1.6; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; resize: vertical; }
.kcr-input:focus { outline: none; border-color: var(--brand, var(--accent-blue)); }
.kcr-warn { margin: 0; font-size: 12px; color: var(--accent-amber, #d97706); }
.kcr-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 2px; }
.kcr-btn { height: 30px; padding: 0 12px; font-size: 12.5px; }
.kcr-result { display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; font-size: 12.5px; color: var(--text-secondary); background: var(--bg-input); border-radius: 8px; border-left: 3px solid var(--accent-amber, #d97706); }
.kcr-result.is-ok { border-left-color: var(--accent-emerald); }
.kcr-result strong { color: var(--text-primary); }
.kcr-pager { display: flex; align-items: center; justify-content: center; gap: 12px; }
@media (max-width: 900px) { .kcr-card { grid-template-columns: 1fr; } }
</style>
