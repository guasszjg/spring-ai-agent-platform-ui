<template>
  <div class="wk">
    <p v-if="!online" class="wk-error" role="status">{{ $t('m5049') }}</p>
    <p v-if="error" class="wk-error" role="alert">{{ error }}</p>

    <section class="logs-table-card wk-card">
      <div class="wk-head">
        <h3>{{ $t('m5050') }} <span class="wk-muted">{{ $t('m5051') }}</span></h3>
        <div class="wk-actions">
          <button type="button" class="wk-btn" @click="edit('SCHEDULE')"><i class="fa-solid fa-clock" aria-hidden="true"></i> {{ $t('m5052') }}</button>
          <button type="button" class="wk-btn" @click="edit('WEBHOOK')"><i class="fa-solid fa-bolt" aria-hidden="true"></i> {{ $t('m5053') }}</button>
        </div>
      </div>
      <table class="logs-table">
        <thead><tr><th scope="col">{{ $t('m0042') }}</th><th scope="col">{{ $t('m5054') }}</th><th scope="col">{{ $t('m5055') }}</th><th scope="col">{{ $t('m5056') }}</th><th scope="col">{{ $t('m0187') }}</th><th scope="col">{{ $t('m1475') }}</th></tr></thead>
        <tbody>
          <tr v-if="!triggers.length"><td colspan="6" class="wk-empty">{{ $t('m5057') }}</td></tr>
          <tr v-for="t in triggers" :key="t.id">
            <td><i class="fa-solid wk-type" :class="t.type === 'SCHEDULE' ? 'fa-clock' : 'fa-bolt'" aria-hidden="true"></i> {{ t.name }}</td>
            <td>{{ t.type === 'SCHEDULE' ? cronText(t.cron) : $t('m5058') }}</td>
            <td class="wk-num">{{ time(t.nextAt) }}</td>
            <td class="wk-num">{{ time(t.lastAt) }} <span v-if="t.lastStatus" :class="t.lastStatus === 'DONE' ? 'ok' : 'no'">{{ STATUS[t.lastStatus] }}</span></td>
            <td><input type="checkbox" role="switch" :checked="t.enabled" :aria-label="$t('m5059', { p0: t.name })" @change="toggle(t, $event.target.checked)"></td>
            <td class="wk-ops">
              <button type="button" class="wk-link" :disabled="busy || !online" @click="runNow(t)">{{ $t('m5060') }}</button>
              <button type="button" class="wk-link" @click="edit(t.type, t)">{{ $t('m1484') }}</button>
              <button v-if="t.type === 'WEBHOOK'" type="button" class="wk-link" @click="reset(t)">{{ $t('m5061') }}</button>
              <button type="button" class="wk-link danger" @click="remove(t)">{{ $t('m0327') }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="logs-table-card wk-card">
      <div class="wk-head"><h3>{{ $t('m5062') }} <span class="wk-muted">{{ $t('m5063') }}</span></h3></div>
      <form class="wk-batch" @submit.prevent="runBatch">
        <textarea v-model="batchText" rows="4" :aria-label="$t('m5064')" :placeholder="batchHint"></textarea>
        <div class="wk-actions">
          <button type="submit" class="wk-btn primary" :disabled="busy || !online || !batchText.trim()">{{ $t('m5065') }}</button>
          <span v-if="batch.length" class="wk-muted">{{ $t('m1009') }} {{ finished }} / {{ batch.length }}</span>
          <button v-if="batch.length" type="button" class="wk-btn" @click="download"><i class="fa-solid fa-download" aria-hidden="true"></i> {{ $t('m5066') }}</button>
        </div>
      </form>
    </section>

    <section class="logs-table-card wk-card">
      <div class="wk-head">
        <h3>{{ $t('m5067') }} <span class="wk-muted">{{ $t('m5068') }}</span></h3>
        <button type="button" class="btn-refresh" :title="$t('m0006')" :aria-label="$t('m0006')" @click="loadTasks"><i class="fa-solid fa-rotate" aria-hidden="true"></i></button>
      </div>
      <table class="logs-table">
        <thead><tr><th scope="col">{{ $t('m3613') }}</th><th scope="col">{{ $t('m3897') }}</th><th scope="col">{{ $t('m0045') }}</th><th scope="col">{{ $t('m0296') }}</th><th scope="col">{{ $t('m2470') }}</th></tr></thead>
        <tbody>
          <tr v-if="!records.length"><td colspan="5" class="wk-empty">{{ $t('m5069') }}</td></tr>
          <tr v-for="r in records" :key="r.id" tabindex="0" @click="show(r)" @keydown.enter="show(r)">
            <td><span class="wk-clip" :title="r.message">{{ r.message }}</span></td>
            <td><span class="wk-clip wk-muted">{{ r.reply || r.error || '—' }}</span></td>
            <td><span :class="r.status === 'DONE' ? 'ok' : r.status === 'FAILED' ? 'no' : 'wk-muted'">{{ STATUS[r.status] }}</span></td>
            <td>{{ SOURCES[r.source] || r.source }}</td>
            <td class="wk-num">{{ time(r.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
      <div class="wk-pager">
        <span>{{ $t('m0038') }} {{ total }} {{ $t('m0562') }}</span>
        <select v-model.number="size" :aria-label="$t('m3359')" @change="go(1)"><option v-for="n in [10, 20, 50]" :key="n" :value="n">{{ n }} {{ $t('m1425') }}</option></select>
        <button type="button" class="wk-btn" :disabled="page <= 1" @click="go(page - 1)">{{ $t('m0242') }}</button>
        <span>{{ page }} / {{ pages }}</span>
        <button type="button" class="wk-btn" :disabled="page >= pages" @click="go(page + 1)">{{ $t('m0245') }}</button>
      </div>
    </section>

    <dialog ref="triggerDialog" class="wk-dialog" aria-labelledby="wk-trigger-title" closedby="closerequest">
      <form @submit.prevent="save">
        <h2 id="wk-trigger-title">{{ form.id ? $t('m1484') : $t('m0351') }}{{ form.type === 'SCHEDULE' ? $t('m5070') : ' Webhook' }}</h2>
        <label>{{ $t('m0042') }}<input v-model.trim="form.name" type="text" maxlength="60" required autofocus></label>
        <div v-if="form.type === 'SCHEDULE'" class="wk-row">
          <label>{{ $t('m5071') }}
            <select v-model="form.every">
              <option value="day">{{ $t('m5072') }}</option>
              <option value="week">{{ $t('m5073') }}</option>
              <option value="hour">{{ $t('m5074') }}</option>
              <option value="custom">{{ $t('m1352') }}</option>
            </select>
          </label>
          <label v-if="form.every === 'week'">{{ $t('m5075') }}<select v-model="form.weekday"><option v-for="(d, i) in WEEK" :key="i" :value="i + 1">{{ d }}</option></select></label>
          <label v-if="form.every === 'day' || form.every === 'week'">{{ $t('m5076') }}<input v-model="form.time" type="time" required></label>
          <label v-if="form.every === 'hour'">{{ $t('m5077') }}<input v-model.number="form.minute" type="number" min="0" max="59" required></label>
          <label v-if="form.every === 'custom'">{{ $t('m5078') }}<input v-model.trim="form.cron" type="text" required placeholder="0 0/10 * * * *"></label>
        </div>
        <label>{{ $t('m3239') }}<input v-model.trim="form.message" type="text" maxlength="2000" :placeholder="form.type === 'SCHEDULE' ? $t('m5079') : $t('m5080')"></label>
        <label v-for="v in inputs" :key="v.key">{{ $t('m4895') }} {{ v.label }}<input v-model="form.inputs[v.key]" type="text" autocomplete="off"></label>
        <label>{{ $t('m5081') }}<input v-model.trim="form.notifyUrl" type="url" autocomplete="off" :placeholder="form.hasNotify ? $t('m4904') : $t('m4984')"></label>
        <label v-if="form.hasNotify" class="wk-check"><input v-model="form.clearNotify" type="checkbox"> {{ $t('m5082') }}</label>
        <label class="wk-check"><input v-model="form.enabled" type="checkbox"> {{ $t('m0187') }}</label>
        <p v-if="formError" class="wk-error" role="alert">{{ formError }}</p>
        <div class="wk-foot"><button type="button" class="wk-btn" @click="triggerDialog.close()">{{ $t('m0175') }}</button><button type="submit" class="wk-btn primary" :disabled="busy">{{ $t('m0382') }}</button></div>
      </form>
    </dialog>

    <dialog ref="tokenDialog" class="wk-dialog" aria-labelledby="wk-token-title" closedby="none">
      <div class="wk-token">
        <h2 id="wk-token-title">{{ $t('m4109') }}</h2>
        <p class="wk-muted">{{ $t('m5083') }}</p>
        <code>{{ hookUrl }}</code>
        <pre>curl -X POST "{{ hookUrl }}{{ $t('m5084') }}</pre>
        <div class="wk-foot"><button type="button" class="wk-btn" @click="tokenDialog.close()">{{ $t('m4157') }}</button><button type="button" class="wk-btn primary" @click="copy">{{ copied ? $t('m0007') : $t('m3780') }}</button></div>
      </div>
    </dialog>

    <dialog ref="taskDialog" class="wk-dialog" aria-labelledby="wk-task-title" closedby="any">
      <div v-if="current" class="wk-token">
        <h2 id="wk-task-title">{{ STATUS[current.status] }} · {{ SOURCES[current.source] || current.source }}</h2>
        <p><b>{{ $t('m3613') }}</b><br>{{ current.message }}</p>
        <p v-if="Object.keys(current.inputs || {}).length"><b>{{ $t('m5085') }}</b><br><code>{{ JSON.stringify(current.inputs) }}</code></p>
        <p><b>{{ $t('m3897') }}</b></p>
        <pre class="wk-reply">{{ current.reply || current.error || '—' }}</pre>
        <p class="wk-muted">{{ current.durationMs }} ms · {{ current.tokens }} Tokens · {{ current.id }}</p>
        <div class="wk-foot"><button type="button" class="wk-btn" @click="taskDialog.close()">{{ $t('m0381') }}</button></div>
      </div>
    </dialog>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { http } from '../api/http'
import { confirmDialog } from '../composables/useConfirm'
import { copyToClipboard } from '../utils/clipboard'

const props = defineProps({
  workflowId: { type: String, required: true },
  online: Boolean,
  inputs: { type: Array, default: () => [] }
})

const STATUS = { get QUEUED() { return t('m5086') }, get RUNNING() { return t('m0192') }, get DONE() { return t('m4326') }, get FAILED() { return t('m0412') } }
const SOURCES = { get api() { return t('m2865') }, get schedule() { return t('m5070') }, webhook: 'Webhook', get batch() { return t('m5087') }, get agent() { return t('m0251') }, mcp: 'MCP' }
const WEEK = [t('m5088'), t('m5089'), t('m5090'), t('m5091'), t('m5092'), t('m5093'), t('m5094')]
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const base = `/api/workflows/${props.workflowId}`

const triggers = ref([])
const records = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const error = ref('')
const busy = ref(false)
const pages = computed(() => Math.max(1, Math.ceil(total.value / size.value)))
const time = v => v ? String(v).replace('T', ' ').slice(5, 16) : '—'

async function loadTriggers() {
  const res = await http.get(`${base}/triggers`)
  if (res.success) triggers.value = res.data
  else error.value = res.message || t('m1570')
}

async function loadTasks() {
  const res = await http.get(`${base}/tasks`, { page: page.value, size: size.value })
  if (res.success) {
    records.value = res.data.records
    total.value = res.data.total
  }
}

function go(n) {
  page.value = n
  loadTasks()
}

// ---------- 时间表达式 ----------
function toCron() {
  const [h, m] = (form.time || '09:00').split(':').map(Number)
  if (form.every === 'day') return `0 ${m} ${h} * * *`
  if (form.every === 'week') return `0 ${m} ${h} * * ${DAYS[form.weekday - 1]}`
  if (form.every === 'hour') return `0 ${form.minute} * * * *`
  return form.cron
}

function fromCron(cron) {
  const day = /^0 (\d+) (\d+) \* \* (\*|MON|TUE|WED|THU|FRI|SAT|SUN)$/.exec(cron || '')
  if (day) {
    const at = `${day[2].padStart(2, '0')}:${day[1].padStart(2, '0')}`
    return day[3] === '*' ? { every: 'day', time: at } : { every: 'week', time: at, weekday: DAYS.indexOf(day[3]) + 1 }
  }
  const hour = /^0 (\d+) \* \* \* \*$/.exec(cron || '')
  return hour ? { every: 'hour', minute: Number(hour[1]) } : { every: 'custom', cron }
}

function cronText(cron) {
  const p = fromCron(cron)
  if (p.every === 'day') return t('m5095', { p0: p.time })
  if (p.every === 'week') return t('m5096', { p0: WEEK[p.weekday - 1], p1: p.time })
  if (p.every === 'hour') return t('m5097', { p0: p.minute })
  return cron
}

// ---------- 触发器 ----------
const triggerDialog = ref(null)
const tokenDialog = ref(null)
const form = reactive({})
const formError = ref('')
const hookUrl = ref('')
const copied = ref(false)

function edit(type, t) {
  Object.assign(form, {
    id: t?.id || '', type, name: t?.name || '', enabled: t ? t.enabled : true, message: t?.message || '',
    inputs: { ...(t?.inputs || {}) }, notifyUrl: '', hasNotify: !!t?.hasNotify, clearNotify: false,
    every: 'day', time: '09:00', weekday: 1, minute: 0, cron: '', ...(t?.cron ? fromCron(t.cron) : {})
  })
  formError.value = ''
  triggerDialog.value.showModal()
}

const body = t => ({ type: t.type, name: t.name, enabled: t.enabled, cron: t.cron, message: t.message, inputs: t.inputs, notifyUrl: '', clearNotify: false })

function showToken(view) {
  if (!view?.token) return
  hookUrl.value = `${window.location.origin}/webhooks/workflows/${view.token}`
  copied.value = false
  tokenDialog.value.showModal()
}

async function save() {
  busy.value = true
  formError.value = ''
  const request = {
    type: form.type, name: form.name, enabled: form.enabled, message: form.message,
    cron: form.type === 'SCHEDULE' ? toCron() : null,
    inputs: Object.fromEntries(Object.entries(form.inputs).filter(([, v]) => v !== '')),
    notifyUrl: form.notifyUrl, clearNotify: form.clearNotify
  }
  const res = await (form.id ? http.put(`${base}/triggers/${form.id}`, request) : http.post(`${base}/triggers`, request))
  busy.value = false
  if (!res.success) {
    formError.value = res.message || t('m0181')
    return
  }
  triggerDialog.value.close()
  showToken(res.data)
  loadTriggers()
}

async function apply(request) {
  busy.value = true
  error.value = ''
  const res = await request
  busy.value = false
  if (!res.success) error.value = res.message || t('m0946')
  await loadTriggers()
  return res
}

const toggle = (t, enabled) => apply(http.put(`${base}/triggers/${t.id}`, { ...body(t), enabled }))

async function reset(t) {
  if (!await confirmDialog({ title: t('m5098'), message: t('m5099'), confirmText: t('m5061'), tone: 'warning' })) return
  const res = await apply(http.post(`${base}/triggers/${t.id}/token`))
  if (res.success) showToken(res.data)
}

async function remove(t) {
  if (!await confirmDialog({ title: t('m5100'), message: t.name, confirmText: t('m0327'), tone: 'danger' })) return
  apply(http.del(`${base}/triggers/${t.id}`))
}

async function runNow(t) {
  const res = await apply(http.post(`${base}/triggers/${t.id}/run`))
  await loadTasks()
  if (res.success) show(res.data)
}

async function copy() {
  copied.value = await copyToClipboard(hookUrl.value)
}

// ---------- 批量 ----------
const batchText = ref('')
const batch = ref([])
let timer = null
const finished = computed(() => batch.value.filter(t => t.status === 'DONE' || t.status === 'FAILED').length)
const batchHint = computed(() => props.inputs.length
  ? t('m5101', { p0: props.inputs[0].key })
  : t('m5102'))

async function runBatch() {
  const items = batchText.value.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const [message, ...pairs] = line.split(/\t|\|/).map(s => s.trim())
    const inputs = Object.fromEntries(pairs.map(p => p.split('=')).filter(p => p.length > 1).map(([k, ...v]) => [k.trim(), v.join('=').trim()]))
    return { message, inputs }
  })
  busy.value = true
  error.value = ''
  const res = await http.post(`${base}/batches`, { items })
  busy.value = false
  if (!res.success) {
    error.value = res.message || t('m0447')
    return
  }
  batch.value = items.map(() => ({ status: 'QUEUED' }))
  poll(res.data)
}

async function poll(batchId) {
  clearTimeout(timer)
  const res = await http.get(`${base}/batches/${batchId}`)
  if (res.success) batch.value = res.data
  if (finished.value < batch.value.length) timer = setTimeout(() => poll(batchId), 2000)
  else loadTasks()
}

// 单元格以公式字符开头时加单引号，防止用表格软件打开时被当成公式
const cell = v => {
  const text = String(v ?? '')
  return `"${(/^[=+\-@]/.test(text) ? "'" + text : text).replace(/"/g, '""')}"`
}

function download() {
  const lines = [[t('m3613'), t('m0045'), t('m3897')], ...batch.value.map(t => [t.message, STATUS[t.status], t.reply || t.error])]
  const url = URL.createObjectURL(new Blob(['\ufeff' + lines.map(l => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'batch-result.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const taskDialog = ref(null)
const current = ref(null)
function show(r) {
  current.value = r
  taskDialog.value.showModal()
}

onMounted(() => { loadTriggers(); loadTasks() })
onUnmounted(() => clearTimeout(timer))
</script>

<style scoped>
.wk { display: flex; flex-direction: column; gap: 16px; }
.wk-card { margin: 0; min-width: 0; overflow-x: auto; }
.wk-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 18px; }
.wk-head h3 { margin: 0; font-size: 14px; color: var(--text-primary); }
.wk-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.wk-muted { color: var(--text-muted); font-weight: 400; font-size: 12px; }
.wk-error { margin: 0; color: var(--accent-rose); font-size: 13px; }
.wk-btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--border-color); border-radius: 8px; padding: 6px 14px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.wk-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.wk-btn:disabled, .wk-link:disabled { opacity: .5; cursor: not-allowed; }
.wk-link { border: 0; background: none; padding: 2px 6px; color: var(--accent-blue); font-size: 12.5px; cursor: pointer; }
.wk-link.danger { color: var(--accent-rose); }
.wk-ops, .wk-num { white-space: nowrap; }
.wk-num { font-variant-numeric: tabular-nums; }
.wk-type { color: var(--accent-blue); margin-right: 4px; }
.wk-empty { padding: 24px; text-align: center; color: var(--text-muted); font-size: 13px; }
.wk-clip { display: inline-block; max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: bottom; }
.ok { color: var(--accent-emerald); }
.no { color: var(--accent-rose); }
.wk-batch { display: flex; flex-direction: column; gap: 10px; padding: 0 18px 16px; }
.wk textarea, .wk select, .wk-dialog input:not([type="checkbox"]), .wk-dialog select { border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; padding: 7px 10px; }
.wk-pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 10px 18px; color: var(--text-muted); font-size: 12.5px; }
.wk-pager > span:first-child { margin-right: auto; }
.wk-dialog { margin: auto; width: min(560px, 94vw); max-height: 90dvh; padding: 0; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-panel); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.wk-dialog::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.wk-dialog form, .wk-token { display: flex; flex-direction: column; gap: 12px; padding: 20px 22px; }
.wk-dialog h2 { margin: 0; font-size: 16px; }
.wk-dialog label { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; color: var(--text-secondary); }
.wk-dialog label.wk-check { flex-direction: row; align-items: center; gap: 8px; font-size: 13px; }
.wk-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; }
.wk-foot { display: flex; justify-content: flex-end; gap: 10px; }
.wk-token p { margin: 0; font-size: 13px; overflow-wrap: anywhere; }
.wk-token code, .wk-token pre { margin: 0; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); font-size: 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
.wk-reply { max-height: 40dvh; overflow: auto; }
</style>
