<template>
  <div class="modal-backdrop" :class="{ open }">
    <div class="modal-dialog fbi-dialog" role="dialog" :aria-label="$t('m0970')">
      <div class="modal-header">
        <h3>{{ $t('m0970') }}</h3>
        <button type="button" class="btn-modal-close" :disabled="busy" @click="close"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="modal-body">
        <ol class="fbi-steps">
          <li :class="{ active: step === 1, done: step > 1 }">{{ $t('m0971') }}</li>
          <li :class="{ active: step === 2, done: step > 2 }">{{ $t('m0972') }}</li>
          <li :class="{ active: step === 3 }">{{ $t('m0973') }}</li>
        </ol>

        <!-- 第 1 步：上传 -->
        <template v-if="step === 1">
          <p class="fbi-hint">
            {{ $t('m0974') }}
          </p>
          <button type="button" class="fbi-link" :disabled="busy" @click="downloadTemplate">
            <i class="fa-solid fa-file-arrow-down"></i> {{ $t('m0975') }}
          </button>
          <label class="fbi-drop" :class="{ dragging }" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop">
            <input type="file" accept=".xlsx,.csv" class="fbi-file" :disabled="busy" @change="onPick">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-cloud-arrow-up'"></i>
            <span>{{ busy ? $t('m0976') : $t('m0977') }}</span>
          </label>
        </template>

        <!-- 第 2 步：预览 -->
        <template v-else-if="step === 2 && preview">
          <div class="fbi-stats">
            <span class="fbi-stat new">{{ $t('m0351') }} {{ preview.newCount }}</span>
            <span class="fbi-stat dup">{{ $t('m0978') }} {{ preview.duplicateCount }}</span>
            <span class="fbi-stat skip">{{ $t('m0979') }} {{ preview.duplicateInFileCount }}</span>
            <span class="fbi-stat err">{{ $t('m0730') }} {{ preview.errorCount }}</span>
            <span class="fbi-file-name" :title="preview.fileName">{{ preview.fileName }}</span>
          </div>
          <p v-for="w in preview.warnings" :key="w" class="fbi-warn"><i class="fa-solid fa-circle-info"></i> {{ w }}</p>

          <div v-if="preview.duplicateCount > 0" class="fbi-mode">
            <span class="fbi-mode-label">{{ $t('m0980') }} {{ preview.duplicateCount }} {{ $t('m0981') }}</span>
            <label><input v-model="mode" type="radio" value="SKIP"> {{ $t('m0752') }}</label>
            <label><input v-model="mode" type="radio" value="OVERWRITE"> {{ $t('m0982') }}</label>
            <label><input v-model="mode" type="radio" value="ADD"> {{ $t('m0983') }}</label>
          </div>

          <div v-if="preview.hasAliasColumn && preview.aliasTotal > 0" class="fbi-mode">
            <span class="fbi-mode-label">{{ $t('m0984') }} {{ preview.aliasTotal }} {{ $t('m0985') }}</span>
            <label><input v-model="aliasMode" type="radio" value="MERGE"> {{ $t('m0986') }}</label>
            <label><input v-model="aliasMode" type="radio" value="REPLACE"> {{ $t('m0987') }}</label>
          </div>

          <div class="fbi-filter">
            <button v-for="f in FILTERS" :key="f.value" type="button" :class="{ active: filter === f.value }" @click="filter = f.value">
              {{ f.label }}
            </button>
            <button v-if="preview.errorCount + preview.duplicateInFileCount > 0" type="button" class="fbi-link fbi-right" @click="downloadErrors">
              <i class="fa-solid fa-file-arrow-down"></i> {{ $t('m0988') }}
            </button>
          </div>
          <div class="fbi-table-wrap">
            <table class="fbi-table">
              <thead>
                <tr><th>{{ $t('m0989') }}</th><th>{{ $t('m0045') }}</th><th>{{ $t('m0293') }}</th><th>{{ $t('m0990') }}</th><th>{{ $t('m0991') }}</th><th>{{ $t('m0085') }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="r in visibleRows" :key="r.rowNo" :class="`fbi-row-${r.status.toLowerCase()}`">
                  <td>{{ r.rowNo }}</td>
                  <td><span class="fbi-badge" :class="r.status.toLowerCase()">{{ STATUS[r.status] }}</span></td>
                  <td class="fbi-q">{{ r.question }}</td>
                  <td class="fbi-a">{{ r.answerPreview }}</td>
                  <td>{{ r.category }}</td>
                  <td class="fbi-msg">
                    <template v-if="r.status === 'DUPLICATE'">{{ $t('m0992') }}{{ r.duplicateAnswerPreview }}</template>
                    <template v-else>{{ r.message || rowNote(r) }}</template>
                  </td>
                </tr>
                <tr v-if="!visibleRows.length"><td colspan="6" class="fbi-empty">{{ $t('m0993') }}</td></tr>
              </tbody>
            </table>
          </div>
          <p class="fbi-hint">{{ $t('m0994') }} <strong>{{ willWrite }}</strong> {{ $t('m0995') }} {{ preview.expiresInMinutes }} {{ $t('m0996') }}</p>
        </template>

        <!-- 第 3 步：结果 -->
        <template v-else-if="step === 3 && result">
          <div class="fbi-done">
            <i class="fa-solid fa-circle-check"></i>
            <div>
              <strong>{{ $t('m0997') }} {{ result.added }} {{ $t('m0998') }} {{ result.overwritten }} {{ $t('m0999') }} {{ result.skipped }} {{ $t('m0562') }}</strong>
              <p v-if="result.rejected">{{ $t('m1000') }} {{ result.rejected }} {{ $t('m1001') }}</p>
              <p v-if="result.aliases">{{ $t('m1002') }} {{ result.aliases }} {{ $t('m1003') }}{{ result.aliasMode === 'REPLACE' ? $t('m1004') : $t('m1005') }}）。</p>
              <p>{{ result.pending }} {{ $t('m1006') }}</p>
            </div>
          </div>
        </template>
      </div>

      <div class="modal-footer">
        <template v-if="step === 2">
          <button type="button" class="btn-secondary" :disabled="busy" @click="reset">{{ $t('m1007') }}</button>
          <button type="button" class="btn-create-agent" :disabled="busy || willWrite === 0" @click="commit">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
            <span>{{ $t('m1008') }} {{ willWrite }} {{ $t('m0562') }}</span>
          </button>
        </template>
        <button v-else type="button" class="btn-secondary" :disabled="busy" @click="close">{{ step === 3 ? $t('m1009') : $t('m0175') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { downloadFile } from '../utils/download'

const props = defineProps({
  open: { type: Boolean, default: false },
  kbId: { type: String, default: '' }
})
const emit = defineEmits(['close', 'imported'])
const { showToast } = useToast()

const STATUS = { get NEW() { return t('m0351') }, get DUPLICATE() { return t('m0978') }, get DUPLICATE_IN_FILE() { return t('m0979') }, get ERROR() { return t('m0730') } }
const FILTERS = [
  { value: 'ALL', get label() { return t('m0223') } },
  { value: 'NEW', get label() { return t('m0351') } },
  { value: 'DUPLICATE', get label() { return t('m0978') } },
  { value: 'PROBLEM', get label() { return t('m1010') } }
]

const step = ref(1)
const busy = ref(false)
const dragging = ref(false)
const preview = ref(null)
const result = ref(null)
const mode = ref('SKIP')
const aliasMode = ref('MERGE')
const filter = ref('ALL')

function rowNote(r) {
  const parts = []
  if (r.imageCount || r.videoCount) parts.push(t('m1011', { p0: r.imageCount, p1: r.videoCount }))
  const n = preview.value?.aliasCounts?.[r.rowNo]
  if (n) parts.push(t('m1012', { p0: n }))
  return parts.join('；')
}

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/faqs`)
const visibleRows = computed(() => {
  const rows = preview.value?.rows || []
  if (filter.value === 'ALL') return rows
  if (filter.value === 'PROBLEM') return rows.filter(r => r.status === 'ERROR' || r.status === 'DUPLICATE_IN_FILE')
  return rows.filter(r => r.status === filter.value)
})
const willWrite = computed(() => {
  if (!preview.value) return 0
  return preview.value.newCount + (mode.value === 'SKIP' ? 0 : preview.value.duplicateCount)
})

watch(() => props.open, (v) => { if (v) reset() })

function reset() {
  step.value = 1
  preview.value = null
  result.value = null
  mode.value = 'SKIP'
  aliasMode.value = 'MERGE'
  filter.value = 'ALL'
  busy.value = false
}

function close() {
  if (busy.value) return
  emit('close')
}

function onPick(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (file) upload(file)
}

function onDrop(e) {
  dragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) upload(file)
}

async function upload(file) {
  const name = file.name.toLowerCase()
  if (!name.endsWith('.xlsx') && !name.endsWith('.csv')) {
    showToast(t('m1013'), 'error')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast(t('m1014'), 'error')
    return
  }
  busy.value = true
  const form = new FormData()
  form.append('file', file)
  const res = await http.upload(`${base.value}/import/preview`, form)
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m1015'), 'error', 6000)
    return
  }
  preview.value = res.data
  filter.value = res.data.errorCount + res.data.duplicateInFileCount > 0 ? 'PROBLEM' : 'ALL'
  step.value = 2
}

async function commit() {
  busy.value = true
  const res = await http.post(`${base.value}/import/${preview.value.previewId}/commit`, { mode: mode.value, aliasMode: aliasMode.value })
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m0440'), 'error', 6000)
    if ((res.message || '').includes(t('m1016'))) reset()
    return
  }
  result.value = res.data
  step.value = 3
  emit('imported', res.data)
}

async function downloadTemplate() {
  const ok = await downloadFile(`${base.value}/import-template`, t('m1017'))
  if (!ok) showToast(t('m1018'), 'error')
}

async function downloadErrors() {
  const ok = await downloadFile(`${base.value}/import/${preview.value.previewId}/errors`, t('m1019'))
  if (!ok) showToast(t('m1020'), 'error')
}
</script>

<style scoped>
.fbi-dialog { max-width: 920px; width: 100%; }
.fbi-steps { display: flex; gap: 8px; margin: 0 0 14px; padding: 0; list-style: none; font-size: 12px; color: var(--text-muted); }
.fbi-steps li { padding: 4px 12px; border-radius: 999px; border: 1px solid var(--border-color); }
.fbi-steps li.active { color: var(--accent-blue); border-color: var(--accent-blue); font-weight: 600; }
.fbi-steps li.done { color: var(--accent-emerald); border-color: rgba(16, 185, 129, 0.4); }
.fbi-hint { margin: 0 0 10px; font-size: 13px; line-height: 1.6; color: var(--text-secondary); }
.fbi-warn { margin: 0 0 8px; font-size: 12px; color: var(--accent-amber); }
.fbi-link { display: inline-flex; align-items: center; gap: 6px; padding: 0; font: inherit; font-size: 13px; color: var(--accent-blue); background: none; border: none; cursor: pointer; }
.fbi-link:disabled { opacity: 0.5; cursor: not-allowed; }
.fbi-drop {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; margin-top: 12px;
  min-height: 150px; font-size: 14px; color: var(--text-secondary); cursor: pointer;
  border: 2px dashed var(--border-color); border-radius: 12px; background: var(--bg-input);
}
.fbi-drop i { font-size: 28px; color: var(--accent-blue); }
.fbi-drop.dragging, .fbi-drop:hover { border-color: var(--accent-blue); }
.fbi-file { display: none; }
.fbi-stats { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.fbi-stat { padding: 3px 10px; font-size: 12px; font-weight: 600; border-radius: 999px; }
.fbi-stat.new { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.fbi-stat.dup { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.fbi-stat.skip { color: var(--text-secondary); background: var(--bg-input); }
.fbi-stat.err { color: var(--accent-rose); background: rgba(244, 63, 94, 0.1); }
.fbi-file-name { margin-left: auto; font-size: 12px; color: var(--text-muted); max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fbi-mode { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin-bottom: 10px; padding: 8px 12px; font-size: 13px; background: rgba(59, 130, 246, 0.06); border: 1px solid rgba(59, 130, 246, 0.2); border-radius: 8px; }
.fbi-mode-label { font-weight: 600; color: var(--text-primary); }
.fbi-mode label { display: inline-flex; align-items: center; gap: 4px; color: var(--text-secondary); cursor: pointer; }
.fbi-filter { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.fbi-filter button:not(.fbi-link) { padding: 3px 12px; font: inherit; font-size: 12px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer; }
.fbi-filter button.active { color: var(--accent-blue); border-color: var(--accent-blue); font-weight: 600; }
.fbi-right { margin-left: auto; }
.fbi-table-wrap { max-height: 360px; overflow: auto; border: 1px solid var(--border-color); border-radius: 8px; margin-bottom: 10px; }
.fbi-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.fbi-table th { position: sticky; top: 0; z-index: 1; padding: 6px 8px; text-align: left; font-weight: 600; color: var(--text-muted); background: var(--bg-input); border-bottom: 1px solid var(--border-color); white-space: nowrap; }
.fbi-table td { padding: 6px 8px; vertical-align: top; color: var(--text-primary); border-bottom: 1px solid var(--border-color); }
.fbi-q { max-width: 220px; word-break: break-word; }
.fbi-a, .fbi-msg { max-width: 240px; color: var(--text-secondary); word-break: break-word; }
.fbi-row-error .fbi-msg { color: var(--accent-rose); }
.fbi-badge { padding: 1px 8px; font-size: 11px; font-weight: 600; border-radius: 999px; white-space: nowrap; }
.fbi-badge.new { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.fbi-badge.duplicate { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }
.fbi-badge.duplicate_in_file { color: var(--text-secondary); background: var(--bg-input); }
.fbi-badge.error { color: var(--accent-rose); background: rgba(244, 63, 94, 0.1); }
.fbi-empty { text-align: center; color: var(--text-muted); padding: 20px; }
.fbi-done { display: flex; gap: 12px; padding: 16px; font-size: 13px; line-height: 1.7; color: var(--text-secondary); background: rgba(16, 185, 129, 0.06); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 10px; }
.fbi-done i { font-size: 24px; color: var(--accent-emerald); }
.fbi-done strong { color: var(--text-primary); }
.fbi-done p { margin: 4px 0 0; }
</style>
