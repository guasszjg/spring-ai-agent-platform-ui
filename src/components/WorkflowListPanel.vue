<template>
  <div class="wl">
    <div class="dashboard-header-bar">
      <div class="header-bar-left">
        <h2 class="header-bar-title">{{ $t('m3792') }}</h2>
      </div>
      <div class="wl-head-actions">
        <button type="button" class="wl-btn wl-import" @click="fileInput.click()"><i class="fa-solid fa-file-import" aria-hidden="true"></i> {{ $t('m4560') }}</button>
        <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="onFile">
        <button type="button" class="btn-create-agent" @click="openLibrary"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>{{ $t('m4992') }}</span></button>
      </div>
    </div>

    <section class="stats-grid">
      <div class="stat-card"><div class="stat-info"><span class="stat-label">{{ $t('m4993') }}</span><span class="stat-value">{{ stats.total }}</span></div><div class="stat-icon-wrapper icon-blue"><i class="fa-solid fa-diagram-project" aria-hidden="true"></i></div></div>
      <div class="stat-card"><div class="stat-info"><span class="stat-label">{{ $t('m4251') }}</span><span class="stat-value">{{ stats.online }}</span></div><div class="stat-icon-wrapper icon-emerald"><i class="fa-solid fa-bolt-lightning" aria-hidden="true"></i></div></div>
      <div class="stat-card"><div class="stat-info"><span class="stat-label">{{ $t('m4994') }}</span><span class="stat-value">{{ stats.changed }}</span></div><div class="stat-icon-wrapper icon-amber"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i></div></div>
      <div class="stat-card"><div class="stat-info"><span class="stat-label">{{ $t('m4995') }}</span><span class="stat-value">{{ stats.archived }}</span></div><div class="stat-icon-wrapper icon-purple"><i class="fa-solid fa-box-archive" aria-hidden="true"></i></div></div>
    </section>

    <div class="wl-bar">
      <div class="wl-tabs" role="group" :aria-label="$t('m0045')">
        <button v-for="f in FILTERS" :key="f.value" type="button" :class="{ on: status === f.value }" :aria-pressed="status === f.value" @click="setStatus(f.value)">
          <i class="fa-solid" :class="f.icon" aria-hidden="true"></i> {{ f.label }} <span>{{ f.value === 'ACTIVE' ? stats.total : stats.archived }}</span>
        </button>
      </div>
      <search class="wl-search">
        <label class="wl-sr" for="wl-keyword">{{ $t('m4996') }}</label>
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input id="wl-keyword" v-model.trim="keyword" type="search" autocomplete="off" :placeholder="$t('m4148')" @input="onKeyword">
      </search>
      <button type="button" class="btn-refresh" :title="$t('m4733')" :aria-label="$t('m4733')" @click="load"><i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }" aria-hidden="true"></i></button>
    </div>

    <p v-if="error" class="wl-error" role="alert">{{ error }}</p>

    <div v-if="records.length" class="table-view-card">
      <div class="table-responsive-wrapper">
        <table class="agent-table">
          <thead>
            <tr>
              <th scope="col" style="min-width: 280px;">{{ $t('m3792') }}</th>
              <th scope="col" style="min-width: 110px;">{{ $t('m0489') }}</th>
              <th scope="col" style="min-width: 150px;">{{ $t('m4526') }}</th>
              <th scope="col" style="min-width: 110px;">{{ $t('m4997') }}</th>
              <th scope="col" style="min-width: 140px;">{{ $t('m4998') }}</th>
              <th scope="col" style="min-width: 190px; text-align: right;">{{ $t('m1475') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in records" :key="row.id">
              <td>
                <div class="table-agent-meta">
                  <button type="button" class="wl-tile" :style="{ '--tile': iconOf(row.icon).color }" :title="$t('m4999')" :disabled="row.access === 'VIEW'" :aria-label="$t('m5000', { p0: row.name })" @click="openIcon(row)">
                    <i class="fa-solid" :class="iconOf(row.icon).icon" aria-hidden="true"></i>
                  </button>
                  <div class="table-agent-info">
                    <span class="wl-name-line"><RouterLink class="table-agent-title wl-name" :to="`/workflows/${row.id}`" :title="row.name">{{ row.name }}</RouterLink><span v-if="row.access !== 'OWNER'" class="spec-badge wl-shared">{{ row.access === 'EDIT' ? $t('m5001') : $t('m5002') }}</span></span>
                    <span class="wl-desc" :title="row.description">{{ row.description || $t('m5003') }}</span>
                  </div>
                </div>
              </td>
              <td><div class="table-owner-cell"><i class="fa-regular fa-user" aria-hidden="true"></i><span>{{ row.ownerName || '—' }}</span></div></td>
              <td>
                <span class="spec-badge">{{ row.latestVersion ? `v${row.latestVersion}` : $t('m5004') }}</span>
                <span v-if="row.latestVersion && row.unpublished" class="spec-badge wl-changed">{{ $t('m5005') }}</span>
              </td>
              <td>
                <div class="badge-status" :class="row.releaseState === 'ONLINE' ? 'badge-success' : row.releaseState === 'OFFLINE' ? 'badge-danger' : 'badge-warning'">
                  <span class="status-dot"></span>
                  <span>{{ row.releaseState === 'ONLINE' ? $t('m5006', { p0: row.onlineVersion }) : row.releaseState === 'OFFLINE' ? $t('m5007') : $t('m4252') }}</span>
                </div>
              </td>
              <td class="wl-num">{{ formatTime(row.updatedAt) }}</td>
              <td style="text-align: right; white-space: nowrap;">
                <div class="agent-actions" style="justify-content: flex-end; flex-wrap: nowrap;">
                  <RouterLink class="btn-card-action btn-chat-primary wl-open" :to="`/workflows/${row.id}`" :aria-label="$t('m5008', { p0: row.name })"><i class="fa-solid fa-pen-ruler" aria-hidden="true"></i><span>{{ $t('m5009') }}</span></RouterLink>
                  <RouterLink class="btn-card-action btn-action-icon wl-open" :title="$t('m0217')" :to="`/workflows/${row.id}/logs`" :aria-label="$t('m5010', { p0: row.name })"><i class="fa-solid fa-list-ul" aria-hidden="true"></i></RouterLink>
                  <button type="button" class="btn-card-action btn-action-icon" :title="$t('m5011')" :aria-label="$t('m5012', { p0: row.name })" aria-haspopup="menu" @click="openMore($event, row)"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else class="empty-state">
      <h4>{{ loading ? $t('m0597') : keyword ? $t('m5013') : status === 'ARCHIVED' ? $t('m5014') : $t('m4149') }}</h4>
      <p v-if="!loading && !keyword && status === 'ACTIVE'" class="wl-desc">{{ $t('m5015') }}</p>
    </div>

    <section class="pagination-container">
      <div class="page-summary">{{ $t('m0038') }} {{ total }} {{ $t('m5016') }} {{ page }} / {{ totalPages }} {{ $t('m0244') }}</div>
      <div class="pagination-controls">
        <label class="wl-sr" for="wl-size">{{ $t('m3359') }}</label>
        <select id="wl-size" v-model.number="size" class="status-select" @change="reload">
          <option :value="10">{{ $t('m0239') }}</option>
          <option :value="20">{{ $t('m0240') }}</option>
          <option :value="50">{{ $t('m0241') }}</option>
        </select>
        <button type="button" class="btn-page" :aria-label="$t('m0242')" :disabled="page <= 1" @click="go(page - 1)"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
        <button v-for="n in totalPages" :key="n" type="button" class="btn-page" :class="{ active: n === page }" :aria-current="n === page ? 'page' : undefined" @click="go(n)">{{ n }}</button>
        <button type="button" class="btn-page" :aria-label="$t('m0245')" :disabled="page >= totalPages" @click="go(page + 1)"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
      </div>
    </section>

    <WorkflowContextMenu ref="moreMenu" />
    <WorkflowImportDialog ref="importDialog" @imported="onImported" @failed="message => showToast(message, 'error')" />
    <WorkflowShareDialog ref="shareDialog" />

    <dialog ref="iconDialog" class="wl-dialog" aria-labelledby="wl-icon-title" closedby="any">
      <form class="wl-form" @submit.prevent="saveIcon">
        <h2 id="wl-icon-title">{{ $t('m4999') }}</h2>
        <fieldset class="wl-icons">
          <legend>{{ $t('m5017') }}</legend>
          <label v-for="(item, key) in WORKFLOW_ICONS" :key="key" class="wl-pick" :style="{ '--tile': item.color }" :title="item.label">
            <input v-model="iconDraft.icon" type="radio" name="edit-icon" :value="key" class="wl-sr">
            <span class="wl-tile"><i class="fa-solid" :class="item.icon" aria-hidden="true"></i></span>
            <small>{{ item.label }}</small>
          </label>
        </fieldset>
        <div class="wl-form-actions">
          <button type="button" class="wl-btn" @click="iconDialog.close()">{{ $t('m0175') }}</button>
          <button type="submit" class="wl-btn primary">{{ $t('m0382') }}</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, onActivated, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { http } from '../api/http'
import { confirmDialog } from '../composables/useConfirm'
import { useToast } from '../composables/useToast'
import { iconOf, WORKFLOW_ICONS } from '../utils/workflowIcons'
import { downloadWorkflow } from '../utils/workflowFile'
import WorkflowContextMenu from './WorkflowContextMenu.vue'
import WorkflowImportDialog from './WorkflowImportDialog.vue'
import WorkflowShareDialog from './WorkflowShareDialog.vue'

const props = defineProps({ active: Boolean })
const router = useRouter()
const { showToast } = useToast()

const records = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const keyword = ref('')
const status = ref('ACTIVE')
const FILTERS = [{ value: 'ACTIVE', get label() { return t('m5018') }, icon: 'fa-circle-play' }, { value: 'ARCHIVED', get label() { return t('m4995') }, icon: 'fa-box-archive' }]
const stats = reactive({ total: 0, online: 0, changed: 0, archived: 0 })

function setStatus(value) {
  status.value = value
  reload()
}
const loading = ref(false)
const error = ref('')
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / size.value)))

let sequence = 0
let timer = null

async function load() {
  const mine = ++sequence
  loading.value = true
  error.value = ''
  http.get('/api/workflows/stats').then(r => { if (r.success) Object.assign(stats, r.data) })
  const res = await http.get('/api/workflows', { keyword: keyword.value, status: status.value, page: page.value, size: size.value })
  if (mine !== sequence) return
  loading.value = false
  if (!res.success) {
    error.value = res.message || t('m1570')
    return
  }
  records.value = res.data.records
  total.value = res.data.total
  if (!records.value.length && page.value > 1) go(page.value - 1)
}

function reload() {
  page.value = 1
  load()
}

function onKeyword() {
  clearTimeout(timer)
  timer = setTimeout(reload, 300)
}

function go(next) {
  page.value = next
  load()
}

// 新建从模板库开始，空白流程也在里面
function openLibrary() {
  router.push({ query: { tab: 'workflow-templates' } })
}

const iconDialog = ref(null)
const iconDraft = reactive({ id: '', icon: 'flow' })

function openIcon(row) {
  Object.assign(iconDraft, { id: row.id, icon: row.icon || 'flow' })
  iconDialog.value.showModal()
}

async function saveIcon() {
  const res = await http.patch(`/api/workflows/${iconDraft.id}`, { icon: iconDraft.icon })
  iconDialog.value.close()
  if (!res.success) showToast(res.message || t('m0946'), 'error')
  else load()
}

async function remove(row) {
  if (!(await confirmDialog({ title: t('m5019'), message: t('m5020', { p0: row.name }), confirmText: t('m0327'), tone: 'danger' }))) return
  const res = await http.del(`/api/workflows/${row.id}`)
  if (!res.success) {
    showToast(res.message || t('m0433'), 'error')
    return
  }
  showToast(t('m2200'), 'success')
  load()
}

async function copy(row) {
  const res = await http.post(`/api/workflows/${row.id}/copy`)
  if (!res.success) {
    showToast(res.message || t('m0017'), 'error')
    return
  }
  showToast(t('m0007'), 'success')
  reload()
}

async function toggleArchive(row) {
  const archiving = row.status === 'ACTIVE'
  if (archiving && !(await confirmDialog({ title: t('m5021'), message: t('m5022', { p0: row.name }), confirmText: t('m5023'), tone: 'warning' }))) return
  const res = await http.patch(`/api/workflows/${row.id}`, { status: archiving ? 'ARCHIVED' : 'ACTIVE' })
  if (!res.success) {
    showToast(res.message || t('m0946'), 'error')
    return
  }
  load()
}

const moreMenu = ref(null)
const importDialog = ref(null)
const shareDialog = ref(null)
const fileInput = ref(null)

function openMore(event, row) {
  const box = event.currentTarget.getBoundingClientRect()
  const owner = row.access === 'OWNER'
  moreMenu.value.open({ clientX: box.right - 220, clientY: box.bottom + 6 }, row.name, [
    { label: t('m0035'), icon: 'fa-copy', run: () => copy(row) },
    { label: t('m5024'), icon: 'fa-file-export', run: () => exportRow(row) },
    { label: t('m5025'), icon: 'fa-user-group', disabled: !owner, run: () => shareDialog.value.open(row) },
    { divider: true },
    { label: row.status === 'ACTIVE' ? t('m5023') : t('m4570'), icon: row.status === 'ACTIVE' ? 'fa-box-archive' : 'fa-box-open', disabled: !owner, run: () => toggleArchive(row) },
    { label: t('m0327'), icon: 'fa-trash-can', danger: true, disabled: !owner, run: () => remove(row) }
  ])
}

async function exportRow(row) {
  const res = await downloadWorkflow(row.id, row.name)
  if (!res.success) showToast(res.message || t('m2197'), 'error')
}

function onFile(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (file) importDialog.value.open(file)
}

function onImported(detail) {
  showToast(t('m4558'), 'success')
  router.push(`/workflows/${detail.id}`)
}

function formatTime(value) {
  return value ? String(value).replace('T', ' ').slice(0, 16) : '—'
}

watch(() => props.active, active => { if (active) load() }, { immediate: true })

// 工作台页面是缓存的：从编辑器返回时重新拉列表
onActivated(() => { if (props.active && !loading.value) load() })

defineExpose({ load })
</script>

<style scoped>
.wl { display: flex; flex-direction: column; gap: 20px; }
.wl .dashboard-header-bar, .wl .stats-grid { margin-block-end: 0; }
.wl-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.wl-tabs { display: inline-flex; gap: 4px; padding: 4px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.wl-tabs button { display: inline-flex; align-items: center; gap: 7px; padding: 7px 14px; border: 0; border-radius: 9px; background: transparent; color: var(--text-secondary); font: inherit; font-size: 13px; cursor: pointer; transition: background .15s, color .15s; }
.wl-tabs button:hover { color: var(--text-primary); }
.wl-tabs button.on { background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-weight: 600; }
.wl-tabs span { min-inline-size: 20px; padding: 0 6px; border-radius: 999px; background: color-mix(in srgb, currentColor 12%, transparent); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.wl-search { display: flex; align-items: center; gap: 8px; margin-inline-start: auto; inline-size: min(300px, 100%); padding-inline: 12px; block-size: 42px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); color: var(--text-muted); transition: border-color .15s, box-shadow .15s; }
.wl-search:focus-within { border-color: var(--accent-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 18%, transparent); }
.wl-search input { flex: 1; min-inline-size: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font: inherit; font-size: 13px; }
.wl-bar .btn-refresh { block-size: 42px; inline-size: 42px; }
.wl-tabs button:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wl .pagination-controls { align-items: center; gap: 8px; }
.wl .agent-table { min-width: 960px; }
.wl-head-actions { display: flex; align-items: center; gap: 10px; }
.wl-btn.wl-import { padding-block: 10px; border-radius: 10px; }
.wl-name-line { display: flex; align-items: center; gap: 8px; }
.wl-shared { flex-shrink: 0; }
.wl-name { color: var(--text-primary); text-decoration: none; }
.wl-name:hover { color: var(--accent-blue); }
.wl-desc { display: block; max-inline-size: 360px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--text-muted); }
.wl-num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.wl-changed { margin-inline-start: 6px; color: var(--accent-amber); }
.wl-open { text-decoration: none; }
.wl-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; cursor: pointer; }
.wl-btn.primary { background: var(--accent-blue); border-color: transparent; color: #fff; }
.wl-btn:disabled { opacity: .5; cursor: not-allowed; }
.wl-btn:focus-visible, .wl-link:focus-visible, .wl-table a:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wl-tile { flex: none; display: grid; place-items: center; inline-size: 38px; block-size: 38px; border: 0; border-radius: 11px; font-size: 16px; color: var(--tile); background: color-mix(in srgb, var(--tile) 15%, transparent); }
button.wl-tile { cursor: pointer; transition: background .15s; }
button.wl-tile:hover { background: color-mix(in srgb, var(--tile) 26%, transparent); }
button.wl-tile:focus-visible, .wl-pick:has(:focus-visible) { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wl-form .wl-icons { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.wl-pick { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 2px; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.wl-pick:has(:checked) { border-color: var(--tile); background: color-mix(in srgb, var(--tile) 8%, transparent); }
.wl-pick small { font-size: 11px; color: var(--text-muted); }
.wl-error { margin: 0; font-size: 13px; color: var(--accent-rose); }
.wl-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.wl-dialog { margin: auto; width: min(480px, 92vw); padding: 0; border: 1px solid var(--border-color); border-radius: var(--radius-lg); background: var(--bg-secondary); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.wl-dialog::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.wl-form { display: flex; flex-direction: column; gap: 8px; padding: 20px; font-size: 13px; }
.wl-form h2 { margin: 0 0 6px; font-size: 16px; }
.wl-form fieldset { margin: 6px 0 0; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); display: flex; flex-direction: column; gap: 8px; }
.wl-radio { display: flex; gap: 8px; align-items: center; }
.wl-form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
</style>
