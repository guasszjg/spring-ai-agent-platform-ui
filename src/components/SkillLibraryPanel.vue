<template>
  <div class="tools-mgmt-page skill-page">
    <div class="tools-mgmt-header">
      <div class="tools-mgmt-heading">
        <h2>{{ $t('m4512') }}</h2>
        <span class="tools-count">{{ skills.length }}</span>
      </div>
      <div class="tools-mgmt-header-right">
        <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="load">
          <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
        </button>
        <template v-if="canManage">
          <button type="button" class="skill-btn" @click="openImport">
            <i class="fa-solid fa-file-import"></i>
            <span>{{ $t('m4513') }}</span>
          </button>
          <button type="button" class="btn-create-agent btn-tool-add" @click="openCreate">
            <i class="fa-solid fa-plus"></i>
            <span>{{ $t('m4514') }}</span>
          </button>
        </template>
      </div>
    </div>

    <div class="skill-intro">
      {{ $t('m4515') }}
    </div>

    <div class="tools-mgmt-toolbar">
      <div class="tools-search-box">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input v-model="keyword" type="search" autocomplete="off" :placeholder="$t('m4516')">
      </div>
      <div class="tools-filter-pills">
        <button
          v-for="chip in scopeChips"
          :key="chip.id"
          type="button"
          class="btn-filter-pill"
          :class="{ active: scope === chip.id }"
          @click="scope = chip.id"
        >
          {{ chip.label }}
        </button>
      </div>
    </div>

    <div v-if="loading && !skills.length" class="tools-mgmt-empty">
      <i class="fa-solid fa-circle-notch fa-spin"></i>
      <span>{{ $t('m4517') }}</span>
    </div>
    <div v-else-if="!filtered.length" class="tools-mgmt-empty">
      <i class="fa-solid fa-wand-magic-sparkles"></i>
      <span>{{ skills.length ? $t('m4518') : $t('m4519') }}</span>
    </div>

    <div class="skill-grid">
      <article v-for="skill in pagedSkills" :data-skill-id="skill.id" :key="skill.id" class="skill-card" :class="{ off: !skill.enabled }">
        <header class="skill-card-head">
          <div class="skill-card-title">
            <i class="fa-solid fa-wand-magic-sparkles skill-icon"></i>
            <h4 :title="skill.name">{{ skill.name }}</h4>
            <span v-if="skill.isSystem" class="tools-cat-tag ok">{{ $t('m4520') }}</span>
            <span v-if="!skill.enabled" class="tools-cat-tag muted">{{ $t('m0185') }}</span>
            <span class="tools-cat-tag muted">v{{ skill.version }}</span>
          </div>
          <label v-if="skill.canManage" class="switch" :title="skill.enabled ? $t('m4521') : $t('m0187')">
            <input type="checkbox" :checked="skill.enabled" :disabled="busy === skill.id" @change="toggle(skill, $event.target.checked)">
            <span class="slider-toggle"></span>
          </label>
        </header>
        <p class="skill-desc">{{ skill.description }}</p>
        <div class="skill-meta">
          <span :class="{ warn: skill.contentLength > limits.softContentChars }">{{ $t('m0801') }} {{ skill.contentLength }} {{ $t('m1954') }}</span>
          <span v-if="skill.requiredTools.length" :title="skill.requiredTools.join('\n')">{{ $t('m4522') }} {{ skill.requiredTools.length }} {{ $t('m3004') }}</span>
          <span>{{ skill.agentCount }} {{ $t('m4523') }}</span>
          <span>{{ $t('m4524') }} {{ skill.loadCount }} {{ $t('m0273') }}<template v-if="skill.lastLoadedAt"> {{ $t('m4525') }} {{ formatTime(skill.lastLoadedAt) }}</template></span>
          <span v-if="!skill.isSystem && skill.ownerUsername">{{ skill.ownerUsername }}</span>
        </div>
        <footer class="skill-card-actions">
          <button type="button" class="skill-btn" @click="openEdit(skill)">
            <i :class="skill.canManage ? 'fa-solid fa-pen' : 'fa-regular fa-eye'"></i>
            <span>{{ skill.canManage ? $t('m1484') : $t('m4439') }}</span>
          </button>
          <button type="button" class="skill-btn" @click="openVersions(skill)">
            <i class="fa-solid fa-clock-rotate-left"></i>
            <span>{{ $t('m4526') }}</span>
          </button>
          <button type="button" class="skill-btn" @click="exportSkill(skill)">
            <i class="fa-solid fa-file-export"></i>
            <span>{{ $t('m0304') }}</span>
          </button>
          <button v-if="skill.canManage" type="button" class="btn-tool-icon-danger" :disabled="busy === skill.id" :title="$t('m4527')" @click="remove(skill)">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </footer>
      </article>
    </div>
    <GatewayPagination
      v-model:page="skillPage"
      v-model:page-size="skillPageSize"
      :total="skillTotal"
      :total-pages="skillTotalPages"
      :size-options="skillSizeOptions"
      :unit="$t('m4528')"
    />

    <!-- 新建 / 编辑 -->
    <div v-if="editorOpen" class="tool-modal-backdrop" @click.self="closeEditor">
      <div class="tool-modal-dialog skill-editor-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-wand-magic-sparkles skill-icon"></i>
            <span>{{ form.id ? (readonly ? $t('m4529', { p0: form.name }) : $t('m4530', { p0: form.name })) : $t('m4514') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="closeEditor">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body skill-editor-body">
          <div class="skill-form-row">
            <div class="tool-form-group">
              <label class="tool-form-label">
                <span>{{ $t('m0042') }}</span>
                <span class="label-sub">{{ $t('m4531') }}</span>
              </label>
              <input v-model="form.name" class="tool-form-input" maxlength="64" :disabled="readonly" :placeholder="$t('m4532')">
            </div>
            <div v-if="isSuperAdmin" class="tool-form-group skill-system-toggle">
              <label class="skill-check">
                <input v-model="form.isSystem" type="checkbox" :disabled="readonly">
                <span>{{ $t('m4533') }}</span>
              </label>
            </div>
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m4534') }}</span>
              <span class="label-sub">{{ $t('m4535') }}</span>
            </label>
            <textarea v-model="form.description" class="tool-form-input skill-desc-input" maxlength="1024" rows="2" :disabled="readonly"
              :placeholder="$t('m4536')"></textarea>
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m4537') }}</span>
              <span class="label-sub">{{ $t('m4538') }}</span>
            </label>
            <div class="skill-tool-chips">
              <span v-for="code in form.requiredTools" :key="code" class="skill-tool-chip">
                {{ toolLabel(code) }}
                <button v-if="!readonly" type="button" :title="$t('m1485')" @click="removeTool(code)"><i class="fa-solid fa-xmark"></i></button>
              </span>
              <select v-if="!readonly" class="tool-form-select skill-tool-select" value="" @change="addTool($event)">
                <option value="">{{ $t('m4539') }}</option>
                <option v-for="t in toolOptions" :key="t.code" :value="t.code" :disabled="form.requiredTools.includes(t.code)">
                  {{ t.label }}（{{ t.code }}）
                </option>
              </select>
              <span v-if="readonly && !form.requiredTools.length" class="label-sub">{{ $t('m4540') }}</span>
            </div>
          </div>
          <div class="tool-form-group skill-content-group">
            <label class="tool-form-label">
              <span>{{ $t('m4541') }}</span>
              <span class="label-sub" :class="contentLevel">
                {{ form.content.length }} / {{ limits.maxContentChars }} {{ $t('m1954') }}<template v-if="contentLevel === 'warn'">{{ $t('m4542') }}</template><template v-else-if="contentLevel === 'error'">{{ $t('m4543') }}</template>
              </span>
            </label>
            <div class="skill-split">
              <textarea v-model="form.content" class="skill-md-input" :disabled="readonly" spellcheck="false"
                :placeholder="$t('m4544')"></textarea>
              <div v-if="form.content.trim()" class="skill-md-preview md-body" v-html="preview"></div>
              <div v-else class="skill-md-preview skill-md-empty">{{ $t('m4545') }}</div>
            </div>
          </div>
          <div v-if="form.id && !readonly" class="tool-form-group">
            <label class="tool-form-label"><span>{{ $t('m4546') }}</span><span class="label-sub">{{ $t('m4547') }}</span></label>
            <input v-model="form.changeNote" class="tool-form-input" maxlength="200" :placeholder="$t('m4548')">
          </div>
        </div>
        <div class="tool-modal-footer">
          <span class="label-sub">{{ form.id ? $t('m4549', { p0: form.version }) : '' }}</span>
          <div class="skill-footer-buttons">
            <button type="button" class="btn-modal-cancel" @click="closeEditor">{{ readonly ? $t('m0381') : $t('m0175') }}</button>
            <button v-if="!readonly" type="button" class="btn-modal-save" :disabled="saving || contentLevel === 'error'" @click="save">
              {{ saving ? $t('m3050') : $t('m0382') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 导入 -->
    <div v-if="importOpen" class="tool-modal-backdrop" @click.self="importOpen = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-file-import skill-icon"></i>
            <span>{{ $t('m4550') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="importOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <label class="skill-picker" :class="{ selected: importFile }">
            <input ref="fileInput" type="file" accept=".md,.zip,text/markdown,application/zip"
              :disabled="importing" :title="importFile?.name || $t('m4551')"
              :aria-label="importFile ? $t('m4552') : $t('m4551')"
              @change="onPickFile">
            <component :is="importFile ? FileText : CloudUpload" :size="25" aria-hidden="true" />
            <span class="skill-picker-info" aria-live="polite">
              <strong>{{ importFile?.name || $t('m4553') }}</strong>
              <span>{{ importFile ? importFileSize : $t('m4554') }}</span>
            </span>
            <span class="skill-picker-action">{{ importFile ? $t('m4555') : $t('m1682') }}</span>
          </label>
          <p class="skill-import-hint">{{ $t('m4556') }}</p>
          <label class="skill-check">
            <input v-model="importOverwrite" type="checkbox">
            <span>{{ $t('m4557') }}</span>
          </label>
          <div v-if="importResult" class="skill-import-result">
            <div class="ok"><i class="fa-solid fa-circle-check"></i> {{ importResult.updated ? $t('m3074') : $t('m4558') }}「{{ importResult.skill.name }}」</div>
            <ul v-if="importResult.warnings.length">
              <li v-for="w in importResult.warnings" :key="w">{{ w }}</li>
            </ul>
          </div>
        </div>
        <div class="tool-modal-footer">
          <span></span>
          <div class="skill-footer-buttons">
            <button type="button" class="btn-modal-cancel" @click="importOpen = false">{{ $t('m1009') }}</button>
            <button type="button" class="btn-modal-save" :disabled="!importFile || importing" @click="doImport">
              {{ importing ? $t('m4559') : $t('m4560') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 版本记录 -->
    <div v-if="versionsOpen" class="tool-modal-backdrop" @click.self="versionsOpen = false">
      <div class="tool-modal-dialog pv-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-clock-rotate-left skill-icon"></i>
            <span>{{ $t('m4561') }} {{ versionsSkill?.name }}</span>
            <span class="pv-count">{{ versions.length }} {{ $t('m4562') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="versionsOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="skill-versions-body">
          <div class="skill-versions-list">
            <div v-if="!versions.length" class="pv-empty">{{ $t('m0597') }}</div>
            <button
              v-for="v in versions"
              :key="v.id"
              type="button"
              class="skill-version-item"
              :class="{ active: selectedVersion?.id === v.id }"
              @click="selectedVersion = v"
            >
              <div><b>v{{ v.version }}</b> <span class="tools-cat-tag muted">{{ sourceLabel(v.source) }}</span>
                <span v-if="v.version === versionsSkill?.version" class="tools-cat-tag ok">{{ $t('m4563') }}</span></div>
              <div class="skill-version-sub">{{ formatTime(v.createdAt) }} · {{ v.createdBy || '—' }}</div>
              <div v-if="v.note" class="skill-version-sub">{{ v.note }}</div>
            </button>
          </div>
          <div class="skill-version-view">
            <template v-if="selectedVersion">
              <div class="skill-version-head">
                <div>
                  <div class="skill-version-desc"><b>{{ $t('m4564') }}</b>{{ selectedVersion.description }}</div>
                  <div v-if="selectedVersion.requiredTools?.length" class="skill-version-desc"><b>{{ $t('m4565') }}</b>{{ selectedVersion.requiredTools.join('、') }}</div>
                </div>
                <button
                  v-if="versionsSkill?.canManage && selectedVersion.version !== versionsSkill?.version"
                  type="button"
                  class="skill-btn"
                  :disabled="restoring"
                  @click="restore(selectedVersion)"
                >
                  <i class="fa-solid fa-rotate-left"></i><span>{{ $t('m4566') }}</span>
                </button>
              </div>
              <div class="skill-md-preview md-body" v-html="renderMd(selectedVersion.content)"></div>
            </template>
            <div v-else class="pv-empty">{{ $t('m4567') }}</div>
          </div>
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
import { CloudUpload, FileText } from 'lucide-vue-next'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { renderMarkdown } from '../utils/markdown'
import { useClientPagination } from '../composables/useClientPagination'
import GatewayPagination from './gateway/GatewayPagination.vue'
import {
  animateFieldType,
  animateTextInput,
  finishCopilotHud,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement
} from '../composables/useAssistantUiBridge'

const props = defineProps({
  canManage: { type: Boolean, default: false },
  isSuperAdmin: { type: Boolean, default: false },
  active: { type: Boolean, default: false }
})

const { showToast } = useToast()

const skills = ref([])
const loading = ref(false)
const busy = ref('')
const keyword = ref('')
const scope = ref('all')
const limits = reactive({ maxContentChars: 20000, softContentChars: 6000, maxSkillsPerAgent: 20 })
const toolCatalog = ref([])

const scopeChips = computed(() => [
  { id: 'all', label: t('m0223') },
  { id: 'mine', label: t('m4568') },
  { id: 'system', label: t('m4520') }
])

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return skills.value.filter(s => {
    if (scope.value === 'mine' && !s.canManage) return false
    if (scope.value === 'system' && !s.isSystem) return false
    if (!kw) return true
    return s.name.toLowerCase().includes(kw) || (s.description || '').toLowerCase().includes(kw)
  })
})

// 分页：每页条数记在本机；换搜索词或范围时回到第一页
const {
  page: skillPage,
  pageSize: skillPageSize,
  sizeOptions: skillSizeOptions,
  total: skillTotal,
  totalPages: skillTotalPages,
  pagedItems: pagedSkills
} = useClientPagination(filtered, { storageKey: 'skillLibraryPageSize', defaultSize: 12, sizeOptions: [6, 12, 24, 48] })
watch([keyword, scope], () => { skillPage.value = 1 })

/** 翻到某个技能所在的页，AI 助手定位卡片时用 */
function showSkillPage(skill) {
  const index = filtered.value.findIndex(s => s.id === skill.id)
  if (index >= 0) skillPage.value = Math.floor(index / skillPageSize.value) + 1
}

async function load() {
  loading.value = true
  const res = await http.get('/api/skills')
  loading.value = false
  if (res.success) skills.value = res.data || []
  else showToast(res.message || t('m4569'), 'error')
}

async function loadLimits() {
  const res = await http.get('/api/skills/limits')
  if (res.success && res.data) Object.assign(limits, res.data)
}

async function loadToolCatalog() {
  const [platform, mcp] = await Promise.all([
    http.get('/api/platform-tools'),
    http.get('/api/mcp-servers/available-tools')
  ])
  const rows = Array.isArray(platform?.data) ? platform.data : (platform?.data?.records || [])
  const list = rows.filter(t => t.code).map(t => ({ code: t.code, label: t.name || t.code }))
  if (mcp?.success && Array.isArray(mcp.data)) {
    mcp.data.forEach(t => list.push({ code: t.functionName, label: `MCP ${t.serverName} · ${t.title || t.toolName}` }))
  }
  toolCatalog.value = list
}

const toolOptions = computed(() => toolCatalog.value)

function toolLabel(code) {
  const t = toolCatalog.value.find(item => item.code === code)
  return t ? t.label : code
}

function formatTime(value) {
  if (!value) return ''
  return String(value).replace('T', ' ').slice(0, 16)
}

function sourceLabel(source) {
  return { CREATE: t('m0683'), EDIT: t('m1484'), IMPORT: t('m4560'), RESTORE: t('m4570') }[source] || source || t('m1484')
}

function renderMd(text) {
  return renderMarkdown(text || '')
}

// ---------- 编辑 ----------
const editorOpen = ref(false)
const saving = ref(false)
const readonly = ref(false)
const form = reactive(emptyForm())
let formSnapshot = ''

function emptyForm() {
  return { id: '', name: '', description: '', content: '', requiredTools: [], isSystem: false, version: 1, changeNote: '' }
}

const preview = computed(() => renderMd(form.content))
const contentLevel = computed(() => {
  if (form.content.length > limits.maxContentChars) return 'error'
  if (form.content.length > limits.softContentChars) return 'warn'
  return ''
})

function snapshot() {
  return JSON.stringify([form.name, form.description, form.content, form.requiredTools, form.isSystem])
}

async function openCreate() {
  Object.assign(form, emptyForm())
  readonly.value = false
  formSnapshot = snapshot()
  editorOpen.value = true
  if (!toolCatalog.value.length) loadToolCatalog()
}

async function openEdit(skill) {
  const res = await http.get(`/api/skills/${skill.id}`)
  if (!res.success) {
    showToast(res.message || t('m4569'), 'error')
    return
  }
  const s = res.data
  Object.assign(form, {
    id: s.id, name: s.name, description: s.description, content: s.content || '',
    requiredTools: [...(s.requiredTools || [])], isSystem: s.isSystem, version: s.version, changeNote: ''
  })
  readonly.value = !s.canManage
  formSnapshot = snapshot()
  editorOpen.value = true
  if (!toolCatalog.value.length) loadToolCatalog()
}

async function closeEditor() {
  if (!readonly.value && snapshot() !== formSnapshot && !await confirmDialog(t('m4571'))) return
  editorOpen.value = false
}

function addTool(event) {
  const code = event.target.value
  event.target.value = ''
  if (code && !form.requiredTools.includes(code)) form.requiredTools.push(code)
}

function removeTool(code) {
  form.requiredTools = form.requiredTools.filter(c => c !== code)
}

async function save() {
  if (saving.value) return
  saving.value = true
  const body = {
    name: form.name,
    description: form.description,
    content: form.content,
    requiredTools: form.requiredTools,
    isSystem: form.isSystem,
    changeNote: form.changeNote
  }
  const res = form.id ? await http.put(`/api/skills/${form.id}`, body) : await http.post('/api/skills', body)
  saving.value = false
  if (!res.success) {
    showToast(res.message || t('m0181'), 'error')
    return
  }
  showToast(res.message || t('m1528'), 'success', 2000)
  editorOpen.value = false
  load()
}

async function toggle(skill, enabled) {
  busy.value = skill.id
  const res = await http.patch(`/api/skills/${skill.id}/enabled`, { enabled })
  busy.value = ''
  if (res.success) {
    showToast(res.message, 'success', 2000)
  } else {
    showToast(res.message || t('m0946'), 'error')
  }
  await load()
  return res.success
}

async function remove(skill) {
  const usage = skill.agentCount ? t('m4572', { p0: skill.agentCount }) : ''
  if (!await confirmDialog(t('m4573', { p0: skill.name, p1: usage }))) return
  busy.value = skill.id
  const res = await http.del(`/api/skills/${skill.id}`)
  busy.value = ''
  if (res.success) {
    showToast(t('m4574'), 'success', 2000)
    load()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

async function exportSkill(skill) {
  try {
    const res = await fetch(`/api/skills/${skill.id}/export`, { credentials: 'include' })
    if (!res.ok) {
      showToast(t('m4575', { p0: res.status }), 'error')
      return
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${skill.name}-SKILL.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  } catch (err) {
    showToast(t('m4576') + err.message, 'error')
  }
}

// ---------- 导入 ----------
const importOpen = ref(false)
const importFile = ref(null)
const importFileSize = computed(() => {
  const bytes = importFile.value?.size ?? 0
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
})
const importOverwrite = ref(false)
const importing = ref(false)
const importResult = ref(null)
const fileInput = ref(null)

function openImport() {
  importFile.value = null
  importResult.value = null
  importOverwrite.value = false
  importOpen.value = true
}

function onPickFile(event) {
  importFile.value = event.target.files?.[0] || null
  importResult.value = null
}

async function doImport() {
  if (!importFile.value) return
  importing.value = true
  const fd = new FormData()
  fd.append('file', importFile.value)
  const res = await http.upload(`/api/skills/import?overwrite=${importOverwrite.value}`, fd)
  importing.value = false
  if (!res.success) {
    showToast(res.message || t('m0440'), 'error')
    return
  }
  importResult.value = res.data
  importFile.value = null
  if (fileInput.value) fileInput.value.value = ''
  load()
}

// ---------- 版本 ----------
const versionsOpen = ref(false)
const versionsSkill = ref(null)
const versions = ref([])
const selectedVersion = ref(null)
const restoring = ref(false)

async function openVersions(skill) {
  versionsSkill.value = skill
  versions.value = []
  selectedVersion.value = null
  versionsOpen.value = true
  const res = await http.get(`/api/skills/${skill.id}/versions`)
  if (res.success) {
    versions.value = res.data || []
    selectedVersion.value = versions.value[0] || null
  } else {
    showToast(res.message || t('m4577'), 'error')
  }
}

async function restore(v) {
  if (!await confirmDialog(t('m4578', { p0: versionsSkill.value.name, p1: v.version }))) return
  restoring.value = true
  const res = await http.post(`/api/skills/${versionsSkill.value.id}/versions/${v.version}/restore`)
  restoring.value = false
  if (!res.success) {
    showToast(res.message || t('m4579'), 'error')
    return
  }
  showToast(res.message, 'success', 2000)
  versionsSkill.value = { ...versionsSkill.value, version: res.data.version }
  load()
  const list = await http.get(`/api/skills/${versionsSkill.value.id}/versions`)
  if (list.success) {
    versions.value = list.data || []
    selectedVersion.value = versions.value[0] || null
  }
}

watch(() => props.active, (active) => {
  if (active) load()
})

onMounted(() => {
  loadLimits()
  if (props.active) load()
})

async function applyAssistantUiEffect(effect) {
  if (!effect) return
  if (effect.kind === 'console_form') {
    if (editorOpen.value) return false
    const { operation, resourceRef, formData } = effect
    if (operation === 'skill_create') {
      if (!props.canManage) return false
      await openCreate()
    } else {
      await load()
      const skill = findAssistantResource(skills.value, resourceRef)
      if (!skill) return false
      if (operation === 'skill_focus') {
        scope.value = 'all'
        keyword.value = ''
        await nextTick()
        showSkillPage(skill)
        await nextTick()
        return !!spotlightElement(`[data-skill-id="${CSS.escape(String(skill.id))}"]`)
      }
      if (operation === 'skill_enable' || operation === 'skill_disable') {
        const enabled = operation === 'skill_enable'
        if (!skill.canManage || !!skill.enabled === enabled) return false
        if (!await confirmDialog(t('m3077', { p0: enabled ? t('m0187') : t('m1373'), p1: skill.name }))) return true
        return toggle(skill, enabled)
      }
      if (operation !== 'skill_edit' || !skill.canManage) return false
      await openEdit(skill)
      if (!editorOpen.value || readonly.value) return false
    }
    fillAssistantDraft(form, formData, ['name', 'description', 'content', 'changeNote'])
    return true
  }
  await load()
  await nextTick()
  if (effect.kind === 'search') {
    scope.value = 'all'
    spotlightElement('.skill-search, .skills-panel input, .skill-toolbar input', { durationMs: 1800, scroll: false, variant: 'pulse' })
    if (effect.keyword) {
      animateTextInput('skills-search', (v) => { keyword.value = v }, effect.keyword, {
        durationMs: 400,
        async onDone() {
          await nextTick()
          spotlightElement('.skill-card, .skill-item', { durationMs: 2200, variant: 'flash' })
          finishCopilotHud(t('m4580', { p0: effect.keyword }))
        }
      })
      return
    }
    keyword.value = ''
    finishCopilotHud(t('m4581'))
    return
  }
  if (effect.kind === 'resource_created' && effect.formData) {
    const fd = effect.formData
    showCopilotHud(t('m4582'), 'running', 12000)
    await pressElement('.skill-header .btn-create-agent, .btn-create-agent', 320)
    Object.assign(form, emptyForm())
    readonly.value = false
    editorOpen.value = true
    await nextTick()
    await sleep(240)
    try {
      const dlg = '.tool-modal-dialog'
      if (fd.name) {
        showCopilotHud(t('m4583', { p0: fd.name }), 'running', 12000)
        await animateFieldType('skill-name', (v) => { form.name = v }, document.querySelector(`${dlg} input`), fd.name, 400)
      }
      if (fd.description) {
        const inputs = document.querySelectorAll(`${dlg} input`)
        await animateFieldType('skill-desc', (v) => { form.description = v }, inputs[1], fd.description, 380)
      }
      if (fd.content) {
        showCopilotHud(t('m4584'), 'running', 12000)
        await animateFieldType('skill-content', (v) => { form.content = v }, document.querySelector(`${dlg} textarea`), fd.content, 650)
      }
      showCopilotHud(t('m4585'), 'running', 10000)
      await pressElement(`${dlg} .btn-modal-save`, 400)
    } finally {
      editorOpen.value = false
    }
    await load()
    await nextTick()
  }
  spotlightElement('.skill-card, .skill-item', { durationMs: 2200, variant: 'flash' })
  finishCopilotHud(effect.label || t('m4586'))
}

defineExpose({ load, applyAssistantUiEffect })
</script>

<style scoped>
.skill-intro {
  margin: 4px 0 14px;
  padding: 10px 14px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-card);
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.skill-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.skill-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-card);
  min-width: 0;
}

.skill-card.off {
  opacity: 0.62;
}

.skill-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.skill-card-title {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}

.skill-card-title h4 {
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.skill-icon {
  color: #8b5cf6;
}

.skill-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.9em;
}

.skill-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.skill-meta .warn {
  color: #f59e0b;
}

.skill-card-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--border-color);
}

.skill-card-actions .btn-tool-icon-danger {
  margin-left: auto;
}

.skill-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12.5px;
  cursor: pointer;
}

.skill-btn:hover:not(:disabled) {
  color: var(--text-primary);
  border-color: var(--accent-blue);
}

.skill-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.tools-mgmt-header-right {
  gap: 8px;
}

.skill-editor-dialog {
  max-width: 1080px;
  width: 94%;
  height: min(860px, 92vh);
}

/* 弹窗固定高度，正文区填满剩余空间；步骤编辑区随弹窗伸缩，不再被底部按钮栏盖住 */
.skill-editor-body {
  flex: 1;
  min-height: 0;
  max-height: none;
  overflow-y: auto;
}

.skill-editor-body .tool-form-label {
  flex-wrap: wrap;
  row-gap: 2px;
}

.skill-content-group {
  flex: 1;
  min-height: 260px;
}

.skill-form-row {
  display: flex;
  gap: 16px;
  align-items: flex-end;
}

.skill-form-row > .tool-form-group:first-child {
  flex: 1;
}

.skill-system-toggle {
  padding-bottom: 8px;
}

.skill-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-secondary);
  cursor: pointer;
}

.skill-desc-input {
  resize: vertical;
  min-height: 52px;
  font-family: inherit;
  line-height: 1.5;
}

.skill-tool-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.skill-tool-chip {
  display: inline-flex;
  line-height: 20px;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(139, 92, 246, 0.12);
  color: #8b5cf6;
  font-size: 12px;
}

.skill-tool-chip button {
  border: none;
  background: none;
  color: inherit;
  cursor: pointer;
  padding: 0 2px;
  font-size: 11px;
}

.skill-tool-select {
  width: auto;
  min-width: 180px;
  height: 34px;
  padding: 0 10px;
  line-height: 32px;
  font-size: 13px;
}

.label-sub.warn {
  color: #f59e0b;
}

.label-sub.error {
  color: #ef4444;
}

.skill-split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  flex: 1;
  min-height: 220px;
}

.skill-md-input {
  width: 100%;
  height: 100%;
  resize: none;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-input, var(--bg-main));
  color: var(--text-primary);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  outline: none;
  box-sizing: border-box;
}

.skill-md-input:focus {
  border-color: var(--accent-blue);
}

.skill-md-preview {
  height: 100%;
  overflow-y: auto;
  padding: 10px 14px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--text-primary);
  box-sizing: border-box;
}

.skill-md-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 12.5px;
}

.skill-footer-buttons {
  display: flex;
  gap: 8px;
}

.skill-import-hint {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.skill-picker {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 14px;
  border-radius: 12px;
  border: 1px dashed color-mix(in srgb, var(--brand) 55%, transparent);
  color: var(--active-fg);
  background: var(--brand-soft);
  transition: background .16s, border-color .16s;
}

.skill-picker.selected {
  border-style: solid;
}

.skill-picker:hover, .skill-picker:focus-within {
  border-color: var(--brand);
  background: var(--surface-active);
}

.skill-picker:focus-within {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

/* 保留原生文件控件的拖放和键盘操作。 */
.skill-picker input[type="file"] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.skill-picker input[type="file"]:disabled {
  cursor: wait;
}

.skill-picker-info {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  flex: 1;
  min-width: 0;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
}

.skill-picker-info strong {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-picker-action {
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--btn-primary-bg);
  color: var(--btn-primary-fg);
  font-size: 13px;
  white-space: nowrap;
}

@media (max-width: 480px) {
  .skill-picker {
    flex-wrap: wrap;
  }
  .skill-picker-action {
    width: 100%;
    text-align: center;
  }
}

.skill-import-result {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(16, 185, 129, 0.08);
  font-size: 12.5px;
  color: var(--text-secondary);
}

.skill-import-result .ok {
  color: var(--accent-emerald);
  font-weight: 600;
}

.skill-import-result ul {
  margin: 6px 0 0;
  padding-left: 18px;
  line-height: 1.6;
}

.skill-versions-body {
  display: grid;
  grid-template-columns: 240px 1fr;
  flex: 1;
  min-height: 0;
}

.skill-versions-list {
  border-right: 1px solid var(--border-color);
  overflow-y: auto;
  padding: 8px;
}

.skill-version-item {
  display: block;
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  margin-bottom: 4px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--text-primary);
  font-size: 12.5px;
  cursor: pointer;
}

.skill-version-item.active,
.skill-version-item:hover {
  border-color: var(--border-color);
  background: var(--bg-hover, rgba(148, 163, 184, 0.08));
}

.skill-version-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.skill-version-view {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  min-height: 0;
}

.skill-version-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.skill-version-desc {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.skill-version-view .skill-md-preview {
  flex: 1;
  height: auto;
}

@media (max-width: 760px) {
  .skill-split {
    grid-template-columns: 1fr;
    height: auto;
  }
  .skill-md-input,
  .skill-md-preview {
    height: 260px;
  }
  .skill-versions-body {
    grid-template-columns: 1fr;
  }
}
</style>
