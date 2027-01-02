<template>
  <div class="templates-view-container">
    <!-- Top Hero Section -->
    <div class="templates-hero-header">
      <div class="hero-text-group">
        <div class="hero-title-row">
          <div class="hero-icon-box">
            <i class="fa-solid fa-shapes"></i>
          </div>
          <div>
            <h2 class="hero-title">{{ $t('m0460') }}</h2>
            <p class="hero-desc">
              {{ $t('m0461') }}
            </p>
          </div>
        </div>
      </div>
      <button type="button" class="btn-primary-create" @click="openCreateModal">
        <i class="fa-solid fa-plus"></i>
        <span>{{ $t('m0462') }}</span>
      </button>
    </div>

    <!-- Toolbar: Categories Filter & Search -->
    <div class="templates-toolbar">
      <div class="category-pills-row">
        <button
          v-for="cat in categoryList"
          :key="cat"
          type="button"
          class="cat-filter-pill"
          :class="{ active: currentCategory === cat }"
          @click="selectCategory(cat)"
        >
          {{ cat }}
        </button>
      </div>

      <div class="toolbar-right">
        <div class="search-input-wrap">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input
            v-model="searchKeyword"
            type="search"
            autocomplete="off"
            class="template-search-input"
            :placeholder="$t('m0463')"
            @input="debounceSearch"
          >
          <button
            v-if="searchKeyword"
            type="button"
            class="btn-search-clear"
            @click="clearSearch"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="view-mode-group">
          <button
            type="button"
            class="btn-view-mode"
            :class="{ active: viewMode === 'card' }"
            :title="$t('m0464')"
            @click="viewMode = 'card'"
          >
            <i class="fa-solid fa-table-cells-large"></i>
          </button>
          <button
            type="button"
            class="btn-view-mode"
            :class="{ active: viewMode === 'list' }"
            :title="$t('m0465')"
            @click="viewMode = 'list'"
          >
            <i class="fa-solid fa-list-ul"></i>
          </button>
        </div>
        <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0466')" @click="loadTemplates">
          <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
        </button>
      </div>
    </div>

    <!-- Templates Cards Grid -->
    <div v-if="loading" class="templates-loading">
      <i class="fa-solid fa-circle-notch fa-spin"></i>
      <span>{{ $t('m0467') }}</span>
    </div>

    <div v-else-if="!templates.length" class="templates-empty">
      <div class="empty-icon"><i class="fa-solid fa-shapes"></i></div>
      <h3>{{ searchKeyword || currentCategory !== '全部' ? $t('m0468') : $t('m0469') }}</h3>
      <p>{{ searchKeyword || currentCategory !== '全部' ? $t('m0470') : $t('m0471') }}</p>
      <div class="empty-actions" style="display: flex; gap: 10px; justify-content: center; margin-top: 16px; flex-wrap: wrap;">
        <button v-if="searchKeyword || currentCategory !== '全部'" type="button" class="btn-secondary" @click="resetTemplates(true)">
          <i class="fa-solid fa-filter-circle-xmark"></i>
          <span>{{ $t('m0472') }}</span>
        </button>
        <button type="button" class="btn-primary-create" @click="openCreateModal">
          <i class="fa-solid fa-plus"></i>
          <span>{{ $t('m0462') }}</span>
        </button>
      </div>
    </div>

    <div v-else-if="viewMode === 'card'" class="templates-grid">
      <div
        v-for="tpl in templates" :data-template-id="tpl.id"
        :key="tpl.id"
        class="template-card"
      >
        <div class="tpl-card-header">
          <SceneIcon :category="tpl.category" :size="40" />
          <div class="tpl-header-meta">
            <div class="tpl-title-row">
              <h3 class="tpl-name" :title="tpl.name">{{ tpl.name }}</h3>
              <span v-if="tpl.isBuiltin" class="tpl-badge builtin-badge">
                <i class="fa-solid fa-sparkles"></i> {{ $t('m0473') }}
              </span>
              <span v-else class="tpl-badge custom-badge">
                {{ accountLabel(tpl) }}
              </span>
            </div>
            <span class="tpl-category-tag">{{ tpl.category || $t('m0474') }}</span>
          </div>
        </div>

        <p class="tpl-desc" :title="tpl.description">
          {{ tpl.description || $t('m0475') }}
        </p>

        <!-- System Prompt Box -->
        <div class="tpl-prompt-box">
          <div class="tpl-prompt-bar">
            <div class="prompt-bar-left">
              <i class="fa-solid fa-terminal"></i>
              <span>{{ $t('m0476') }}</span>
              <span class="prompt-len">({{ (tpl.systemPrompt || '').length }} {{ $t('m0477') }}</span>
            </div>
            <button
              type="button"
              class="btn-copy-prompt"
              :title="$t('m0478')"
              @click.stop="copyText(tpl.systemPrompt, $t('m0479'))"
            >
              <i class="fa-regular fa-copy"></i>
            </button>
          </div>
          <div
            class="tpl-prompt-content"
            :class="{ expanded: expandedPrompts[tpl.id] }"
            @click="togglePromptExpand(tpl.id)"
          >
            {{ tpl.systemPrompt }}
          </div>
          <div
            v-if="(tpl.systemPrompt || '').length > 90"
            class="tpl-prompt-toggle"
            @click="togglePromptExpand(tpl.id)"
          >
            <span>{{ expandedPrompts[tpl.id] ? $t('m0480') : $t('m0481') }}</span>
            <i :class="expandedPrompts[tpl.id] ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'"></i>
          </div>
        </div>

        <!-- Tags Row -->
        <div v-if="tpl.tags && tpl.tags.length" class="tpl-tags-row">
          <span
            v-for="tag in getTagArray(tpl.tags)"
            :key="tag"
            class="tpl-tag-chip"
          >
            #{{ tag }}
          </span>
        </div>

        <!-- Card Footer -->
        <div class="tpl-card-footer">
          <div class="tpl-meta-info">
            <span class="meta-temp" :title="$t('m0482', { p0: tpl.temperature != null ? tpl.temperature : 0.7 })">
              <i class="fa-solid fa-temperature-half"></i>
              {{ $t('m0483') }} {{ tpl.temperature != null ? tpl.temperature : 0.7 }}
            </span>
          </div>

          <div class="tpl-card-actions">
            <button
              type="button"
              class="btn-action-icon"
              :title="$t('m0484')"
              @click.stop="openEditModal(tpl)"
            >
              <i class="fa-regular fa-pen-to-square"></i>
            </button>
            <button
              type="button"
              class="btn-action-icon btn-action-danger"
              :title="$t('m0485')"
              @click.stop="openDeleteModal(tpl)"
            >
              <i class="fa-regular fa-trash-can"></i>
            </button>
            <button
              type="button"
              class="btn-use-tpl"
              :title="$t('m0486')"
              @click="useTemplateToCreate(tpl)"
            >
              <i class="fa-solid fa-wand-magic-sparkles"></i>
              <span>{{ $t('m0487') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table / List View -->
    <div v-else class="table-view-card">
      <table class="agent-table template-table">
        <thead>
          <tr>
            <th style="min-width: 190px;">{{ $t('m0488') }}</th>
            <th style="min-width: 110px;">{{ $t('m0489') }}</th>
            <th style="min-width: 110px;">{{ $t('m0490') }}</th>
            <th style="min-width: 170px;">{{ $t('m0491') }}</th>
            <th style="min-width: 200px;">{{ $t('m0492') }}</th>
            <th style="min-width: 95px;">{{ $t('m0493') }}</th>
            <th style="min-width: 170px;">{{ $t('m0494') }}</th>
            <th style="min-width: 210px; text-align: right;">{{ $t('m0495') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="tpl in templates" :data-template-id="tpl.id" :key="tpl.id">
            <td>
              <div class="table-agent-meta">
                <SceneIcon :category="tpl.category" :size="30" />
                <div>
                  <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <span class="table-agent-title">{{ tpl.name }}</span>
                    <span v-if="tpl.isBuiltin" class="tpl-badge builtin-badge" style="font-size: 10px; padding: 1px 6px; white-space: nowrap;">{{ $t('m0496') }}</span>
                    <span v-else class="tpl-badge custom-badge" style="font-size: 10px; padding: 1px 6px; white-space: nowrap;">{{ accountLabel(tpl) }}</span>
                  </div>
                  <div class="table-agent-code">{{ $t('m0497') }} {{ tpl.sortOrder || 0 }}</div>
                </div>
              </div>
            </td>
            <td>{{ tpl.isBuiltin ? $t('m0498') : accountLabel(tpl) }}</td>
            <td class="col-category">
              <span class="spec-badge"><i class="fa-solid fa-tag"></i> {{ tpl.category || $t('m0474') }}</span>
            </td>
            <td class="col-desc">
              <div class="table-desc-cell" :title="tpl.description">
                {{ tpl.description || $t('m0475') }}
              </div>
            </td>
            <td class="col-prompt">
              <div class="table-prompt-cell" :title="tpl.systemPrompt">
                {{ tpl.systemPrompt || $t('m0499') }}
              </div>
            </td>
            <td class="col-temp">
              <span class="spec-badge">
                <i class="fa-solid fa-temperature-half"></i>
                T:{{ tpl.temperature != null ? tpl.temperature : 0.7 }}
              </span>
            </td>
            <td class="col-tags">
              <div class="table-tags-box">
                <span v-for="t in getTagArray(tpl.tags).slice(0, 2)" :key="t" class="table-tag-item">#{{ t }}</span>
                <span v-if="getTagArray(tpl.tags).length > 2" class="table-tag-more">+{{ getTagArray(tpl.tags).length - 2 }}</span>
              </div>
            </td>
            <td class="col-actions">
              <div class="agent-actions" style="justify-content: flex-end; flex-wrap: nowrap;">
                <button
                  type="button"
                  class="btn-card-action btn-chat-primary btn-use-tpl-table"
                  :title="$t('m0486')"
                  @click="useTemplateToCreate(tpl)"
                >
                  <i class="fa-solid fa-wand-magic-sparkles"></i>
                  <span>{{ $t('m0487') }}</span>
                </button>
                <button
                  type="button"
                  class="btn-card-action btn-action-icon"
                  style="flex-shrink: 0;"
                  :title="$t('m0500')"
                  @click.stop="copyText(tpl.systemPrompt, $t('m0479'))"
                >
                  <i class="fa-regular fa-copy"></i>
                </button>
                <button
                  type="button"
                  class="btn-card-action btn-action-icon"
                  style="flex-shrink: 0;"
                  :title="$t('m0484')"
                  @click.stop="openEditModal(tpl)"
                >
                  <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button
                  type="button"
                  class="btn-card-action btn-action-icon btn-action-danger"
                  style="flex-shrink: 0;"
                  :title="$t('m0485')"
                  @click.stop="openDeleteModal(tpl)"
                >
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination Section -->
    <section v-if="total > 0" class="pagination-container">
      <div class="page-summary">
        {{ $t('m0038') }} {{ total }} {{ $t('m0501') }} {{ page }} / {{ totalPages }} {{ $t('m0244') }}
        <select v-model.number="pageSize" class="status-select" style="margin-left: 12px; padding: 4px 8px; font-size: 12px;" @change="onPageSizeChange">
          <option :value="6">{{ $t('m0502') }}</option>
          <option :value="12">{{ $t('m0503') }}</option>
          <option :value="24">{{ $t('m0504') }}</option>
        </select>
      </div>
      <div class="pagination-controls">
        <button
          type="button"
          class="btn-page"
          :disabled="page <= 1"
          :title="$t('m0242')"
          @click="changePage(-1)"
        >
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <button
          v-for="n in totalPages"
          :key="n"
          type="button"
          class="btn-page"
          :class="{ active: n === page }"
          @click="goToPage(n)"
        >
          {{ n }}
        </button>
        <button
          type="button"
          class="btn-page"
          :disabled="page >= totalPages"
          :title="$t('m0245')"
          @click="changePage(1)"
        >
          <i class="fa-solid fa-chevron-right"></i>
        </button>
      </div>
    </section>

    <!-- Create / Edit Template Modal -->
    <div v-if="modalOpen" class="modal-backdrop" :class="{ open: modalOpen }">
      <div class="modal-dialog template-modal-dialog">
        <div class="modal-header">
          <h3>
            <i :class="editingId ? 'fa-regular fa-pen-to-square' : 'fa-solid fa-shapes'" style="color: var(--accent-blue);"></i>
            <span>{{ editingId ? $t('m0505') : $t('m0506') }}</span>
          </h3>
          <button type="button" class="btn-modal-close" @click="closeModal">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <form @submit.prevent="saveTemplate">
          <div class="modal-body">
            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">{{ $t('m0507') }} <span class="required-star">*</span></label>
                <input
                  v-model="form.name"
                  type="text"
                  class="form-control-styled"
                  :placeholder="$t('m0508')"
                  required
                >
              </div>
              <div class="form-group">
                <label class="form-label">{{ $t('m0509') }} <span class="required-star">*</span></label>
                <select v-model="form.category" class="form-control-styled category-select" required>
                  <option disabled value="">{{ $t('m0510') }}</option>
                  <option v-for="cat in industryCategories" :key="cat" :value="cat">{{ cat }}</option>
                  <option
                    v-if="form.category && !industryCategories.includes(form.category)"
                    :value="form.category"
                  >{{ form.category }}</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m0511') }}</label>
              <div class="emoji-selector-list">
                <button
                  v-for="e in emojiCatalog"
                  :key="e"
                  type="button"
                  class="emoji-btn"
                  :class="{ active: form.avatar === e }"
                  @click="form.avatar = e"
                >
                  {{ e }}
                </button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">
                <span>{{ $t('m0512') }}</span>
                <span class="temp-hint">
                  {{ form.temperature <= 0.3 ? $t('m0513') : form.temperature >= 0.8 ? $t('m0514') : $t('m0515') }}
                </span>
              </label>
              <div class="slider-wrapper">
                <input
                  v-model.number="form.temperature"
                  type="range"
                  class="range-slider"
                  min="0"
                  max="2"
                  step="0.05"
                >
                <span class="slider-value-pill">{{ form.temperature }}</span>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">{{ $t('m0491') }}</label>
              <textarea
                v-model="form.description"
                class="form-control-styled"
                rows="2"
                :placeholder="$t('m0516')"
              ></textarea>
            </div>

            <div class="form-group">
              <div class="label-with-action">
                <label class="form-label">{{ $t('m0517') }} <span class="required-star">*</span></label>
                <button
                  type="button"
                  class="btn-text-action"
                  @click="insertPromptTemplate"
                >
                  <i class="fa-solid fa-wand-magic-sparkles"></i> {{ $t('m0518') }}
                </button>
              </div>
              <textarea
                v-model="form.systemPrompt"
                class="form-control-styled prompt-input-area"
                rows="6"
                :placeholder="$t('m0519')"
                required
              ></textarea>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">{{ $t('m0520') }}</label>
                <input
                  v-model="form.tagsText"
                  type="text"
                  class="form-control-styled"
                  :placeholder="$t('m0521')"
                >
              </div>
              <div class="form-group">
                <label class="form-label">{{ $t('m0522') }}</label>
                <input
                  v-model.number="form.sortOrder"
                  type="number"
                  class="form-control-styled"
                  :placeholder="$t('m0523')"
                >
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="closeModal">{{ $t('m0175') }}</button>
            <button type="submit" class="btn-create-agent" :disabled="saving">
              <i v-if="saving" class="fa-solid fa-spinner fa-spin"></i>
              <i v-else :class="editingId ? 'fa-solid fa-floppy-disk' : 'fa-solid fa-check'"></i>
              <span>{{ saving ? $t('m0524') : (editingId ? $t('m0525') : $t('m0526')) }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="deleteModalOpen" class="modal-backdrop" :class="{ open: deleteModalOpen }">
      <div class="modal-dialog" style="max-width: 440px;">
        <div class="modal-header">
          <h3 style="color: var(--accent-rose);">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>{{ $t('m0527') }}</span>
          </h3>
          <button type="button" class="btn-modal-close" @click="deleteModalOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-body" style="padding: 20px 24px;">
          <p style="font-size: 14px; line-height: 1.6; color: var(--text-secondary);">
            {{ $t('m0528') }} <strong>{{ pendingDelete?.name }}</strong> {{ $t('m0529') }}
          </p>
          <p v-if="pendingDelete?.isBuiltin" style="margin-top: 8px; font-size: 12px; color: var(--accent-amber);">
            {{ $t('m0530') }}
          </p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="deleteModalOpen = false">{{ $t('m0175') }}</button>
          <button
            type="button"
            class="btn-danger-confirm"
            :disabled="deleting"
            @click="confirmDelete"
          >
            <i v-if="deleting" class="fa-solid fa-circle-notch fa-spin"></i>
            <span v-else>{{ $t('m0531') }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { fillAssistantDraft } from '../composables/useAssistantUiBridge'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { accountLabel } from '../composables/useAccountOptions'
import {
  animateFieldType,
  animateTextInput,
  finishCopilotHud,
  highlightFieldStep,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement
} from '../composables/useAssistantUiBridge'
import SceneIcon from './SceneIcon.vue'

const props = defineProps({
  isSuperAdmin: { type: Boolean, default: false }
})
const emit = defineEmits(['use-template', 'templates-updated'])
const { showToast } = useToast()

const industryCategories = [t('m0532'), t('m0533'), t('m0534'), t('m0535'), t('m0536'), t('m0474'), t('m0537'), t('m0538')]
const categoryList = [t('m0223'), ...industryCategories]
const emojiCatalog = ['💻', '📚', '📊', '🎧', '⚖️', '🚀', '🤖', '🎯', '💡', '🛡️', '🔍', '📝', '🎨', '💼', '🔬', '🌐']

const currentCategory = ref('全部')
const searchKeyword = ref('')
const templates = ref([])
const loading = ref(false)
const saving = ref(false)
const deleting = ref(false)
const expandedPrompts = reactive({})

// View Mode ('card' | 'list')
const viewMode = ref(localStorage.getItem('templateViewMode') || 'card')
watch(viewMode, (v) => localStorage.setItem('templateViewMode', v))

// Pagination
const page = ref(1)
const pageSize = ref(Number(localStorage.getItem('templatePageSize')) || 6)
const total = ref(0)
const totalPages = ref(1)

// Modal States
const modalOpen = ref(false)
const editingId = ref(null)
const deleteModalOpen = ref(false)
const pendingDelete = ref(null)

let searchDebounceTimer = null

const form = reactive({
  name: '',
  category: '通用智能',
  avatar: '🤖',
  description: '',
  systemPrompt: '',
  temperature: 0.7,
  tagsText: '',
  sortOrder: 1
})

function getTagArray(tags) {
  if (!tags) return []
  if (Array.isArray(tags)) return tags
  return String(tags).split(/[,，]/).map(t => t.trim()).filter(Boolean)
}

function selectCategory(cat) {
  currentCategory.value = cat
  page.value = 1
  loadTemplates()
}

function debounceSearch() {
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(() => {
    page.value = 1
    loadTemplates()
  }, 300)
}

function clearSearch() {
  searchKeyword.value = ''
  page.value = 1
  loadTemplates()
}

function changePage(delta) {
  const target = page.value + delta
  if (target >= 1 && target <= totalPages.value) {
    page.value = target
    loadTemplates()
  }
}

function goToPage(n) {
  if (n >= 1 && n <= totalPages.value) {
    page.value = n
    loadTemplates()
  }
}

function onPageSizeChange() {
  localStorage.setItem('templatePageSize', String(pageSize.value))
  page.value = 1
  loadTemplates()
}

function togglePromptExpand(id) {
  expandedPrompts[id] = !expandedPrompts[id]
}

function copyText(text, msg) {
  if (!text) return
  navigator.clipboard.writeText(text).then(() => {
    showToast(msg || t('m0539'), 'success')
  }).catch(() => {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    showToast(msg || t('m0539'), 'success')
  })
}

async function loadTemplates() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      size: pageSize.value
    }
    if (searchKeyword.value.trim()) {
      params.keyword = searchKeyword.value.trim()
    }
    if (currentCategory.value && currentCategory.value !== '全部') {
      params.category = currentCategory.value
    }
    const res = await http.get('/api/agent-templates', params)
    if (res.success && res.data) {
      if (res.data.records !== undefined) {
        templates.value = res.data.records || []
        total.value = res.data.total || 0
        totalPages.value = Math.max(1, res.data.totalPages || 1)
        page.value = res.data.page || 1
      } else if (Array.isArray(res.data)) {
        templates.value = res.data
        total.value = res.data.length
        totalPages.value = 1
        page.value = 1
      }
    } else {
      templates.value = []
      total.value = 0
      totalPages.value = 1
    }
  } catch (err) {
    showToast(t('m0540') + (err.message || t('m0541')), 'error')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  editingId.value = null
  Object.assign(form, {
    name: '',
    category: currentCategory.value !== '全部' ? currentCategory.value : t('m0474'),
    avatar: '🤖',
    description: '',
    systemPrompt: '',
    temperature: 0.7,
    tagsText: '',
    sortOrder: (templates.value.length || 0) + 1
  })
}

function openCreateModal() {
  resetForm()
  modalOpen.value = true
}

function openEditModal(tpl) {
  editingId.value = tpl.id
  Object.assign(form, {
    name: tpl.name || '',
    category: tpl.category || t('m0474'),
    avatar: tpl.avatar || '🤖',
    description: tpl.description || '',
    systemPrompt: tpl.systemPrompt || '',
    temperature: tpl.temperature != null ? tpl.temperature : 0.7,
    tagsText: Array.isArray(tpl.tags) ? tpl.tags.join(', ') : (tpl.tags || ''),
    sortOrder: tpl.sortOrder || 1
  })
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
}

function insertPromptTemplate() {
  form.systemPrompt = t('m0542', { p0: form.name || t('m0543'), p1: form.category || t('m0544') })
}

async function saveTemplate() {
  if (saving.value) return
  if (!form.name.trim() || !form.systemPrompt.trim()) {
    showToast(t('m0545'), 'warning')
    return
  }

  saving.value = true
  const payload = {
    name: form.name.trim(),
    category: form.category.trim(),
    avatar: form.avatar,
    description: form.description.trim(),
    systemPrompt: form.systemPrompt.trim(),
    temperature: Number(form.temperature),
    tags: form.tagsText.split(/[,，]/).map(t => t.trim()).filter(Boolean).join(', '),
    sortOrder: Number(form.sortOrder || 0),
    isBuiltin: false
  }

  try {
    let res
    if (editingId.value) {
      res = await http.put(`/api/agent-templates/${editingId.value}`, payload)
    } else {
      res = await http.post('/api/agent-templates', payload)
    }

    if (res.success) {
      showToast(editingId.value ? t('m0546') : t('m0547'), 'success')
      closeModal()
      if (!editingId.value) {
        page.value = 1
      }
      await loadTemplates()
      emit('templates-updated')
    } else {
      showToast(res.message || t('m0548'), 'error')
    }
  } catch (err) {
    showToast(t('m0549') + err.message, 'error')
  } finally {
    saving.value = false
  }
}

function openDeleteModal(tpl) {
  pendingDelete.value = tpl
  deleteModalOpen.value = true
}

async function confirmDelete() {
  if (!pendingDelete.value?.id) return
  deleting.value = true
  try {
    const res = await http.del(`/api/agent-templates/${pendingDelete.value.id}`)
    if (res.success) {
      showToast(t('m0550'), 'success')
      deleteModalOpen.value = false
      if (templates.value.length === 1 && page.value > 1) {
        page.value -= 1
      }
      await loadTemplates()
      emit('templates-updated')
    } else {
      showToast(res.message || t('m0433'), 'error')
    }
  } catch (err) {
    showToast(t('m0551') + err.message, 'error')
  } finally {
    deleting.value = false
  }
}

function useTemplateToCreate(tpl) {
  emit('use-template', tpl)
}

function resetTemplates(forceReload = true) {
  searchKeyword.value = ''
  currentCategory.value = t('m0223')
  page.value = 1
  if (forceReload) {
    loadTemplates()
  }
}

async function applyAssistantUiEffect(effect) {
  if (!effect) return
  if (effect.kind === 'console_form') {
    if (modalOpen.value || deleteModalOpen.value) return false
    const { operation, resourceRef, formData } = effect
    if (operation === 'template_create') openCreateModal()
    else {
      if (!resourceRef) return false
      const response = await http.get('/api/agent-templates/' + encodeURIComponent(resourceRef))
      const template = response?.success ? response.data : null
      if (!template) return false
      if (operation === 'template_focus') {
        currentCategory.value = t('m0223')
        searchKeyword.value = template.name
        page.value = 1
        await loadTemplates()
        await nextTick()
        return !!spotlightElement(`[data-template-id="${CSS.escape(String(template.id))}"]`)
      }
      if (template.isBuiltin && !props.isSuperAdmin) return false
      if (operation === 'template_delete') { openDeleteModal(template); return true }
      if (operation !== 'template_edit') return false
      openEditModal(template)
    }
    fillAssistantDraft(form, formData, ['name', 'category', 'description', 'systemPrompt', 'temperature'])
    return true
  }
  if (effect.kind === 'search') {
    currentCategory.value = t('m0223')
    page.value = 1
    spotlightElement('.templates-view-container .search-box-wrapper, .templates-view-container input[type="search"], .templates-view-container input', { durationMs: 1800, scroll: false, variant: 'pulse' })
    if (effect.keyword) {
      animateTextInput('templates-search', (v) => { searchKeyword.value = v }, effect.keyword, {
        durationMs: 400,
        async onDone() {
          await loadTemplates()
          await nextTick()
          spotlightElement('.templates-view-container .template-card, .templates-view-container tbody tr', { durationMs: 2200, variant: 'flash' })
          finishCopilotHud(t('m0552', { p0: effect.keyword }))
        }
      })
      return
    }
    searchKeyword.value = ''
    await loadTemplates()
    await nextTick()
    finishCopilotHud(t('m0553'))
    return
  }
  if (effect.kind === 'resource_created' && effect.formData) {
    const fd = effect.formData
    showCopilotHud(t('m0554'), 'running', 12000)
    await pressElement('.templates-view-container .btn-create-agent', 320)
    editingId.value = null
    Object.assign(form, {
      name: '', category: '通用智能', avatar: '🤖', description: '', systemPrompt: '', temperature: 0.7, tagsText: '', sortOrder: 1
    })
    modalOpen.value = true
    await nextTick()
    await sleep(240)
    try {
      const dlg = '.templates-view-container .modal-backdrop.open .modal-dialog'
      if (fd.name) {
        showCopilotHud(t('m0555', { p0: fd.name }), 'running', 12000)
        await animateFieldType('tpl-name', (v) => { form.name = v }, document.querySelector(`${dlg} input[required]`), fd.name, 400)
      }
      if (fd.category) {
        await highlightFieldStep(`${dlg} select`, () => { form.category = fd.category })
      }
      if (fd.description) {
        const inputs = document.querySelectorAll(`${dlg} input.form-control-styled`)
        await animateFieldType('tpl-desc', (v) => { form.description = v }, inputs[1], fd.description, 360)
      }
      if (fd.systemPrompt) {
        showCopilotHud(t('m0556'), 'running', 12000)
        await animateFieldType('tpl-prompt', (v) => { form.systemPrompt = v }, document.querySelector(`${dlg} textarea`), fd.systemPrompt, 600)
      }
      showCopilotHud(t('m0557'), 'running', 10000)
      await pressElement(`${dlg} button[type="submit"]`, 400)
    } finally {
      modalOpen.value = false
    }
  }
  await loadTemplates()
  await nextTick()
  spotlightElement('.templates-view-container .template-card, .templates-view-container tbody tr', { durationMs: 2200, variant: 'flash' })
  finishCopilotHud(effect.label || t('m0558'))
}

defineExpose({
  resetTemplates,
  loadTemplates,
  applyAssistantUiEffect
})

onMounted(() => {
  resetTemplates(true)
})
</script>

<style scoped>
.templates-view-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-bottom: 0;
}

.templates-view-container > .pagination-container {
  margin-top: -8px;
}

/* Hero Header */
.templates-hero-header {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 24px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: var(--shadow-card);
  backdrop-filter: blur(12px);
}

.hero-title-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.hero-icon-box {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%);
  border: 1px solid rgba(59, 130, 246, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: var(--accent-blue);
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.2);
}

.hero-title {
  font-size: 20px;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.4px;
}

.hero-desc {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
  line-height: 1.5;
}

.btn-primary-create {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--accent-blue) 0%, #4f46e5 100%);
  border: none;
  color: white;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.35);
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-primary-create:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(59, 130, 246, 0.45);
}

/* Toolbar */
.templates-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.category-pills-row {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.cat-filter-pill {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.cat-filter-pill:hover {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.cat-filter-pill.active {
  background: var(--accent-blue);
  border-color: var(--accent-blue);
  color: white;
  box-shadow: 0 2px 10px rgba(59, 130, 246, 0.35);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.search-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 12px;
  color: var(--text-muted);
  font-size: 13px;
}

.template-search-input {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 8px 32px 8px 34px;
  font-size: 13px;
  color: var(--text-primary);
  width: 260px;
  outline: none;
  transition: all 0.2s;
}

.template-search-input:focus {
  border-color: var(--accent-blue);
  width: 300px;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.btn-search-clear {
  position: absolute;
  right: 10px;
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 2px;
}

.count-badge {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}

/* Loading & Empty States */
.templates-loading {
  padding: 80px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  color: var(--text-muted);
  font-size: 14px;
}

.templates-loading i {
  font-size: 28px;
  color: var(--accent-blue);
}

.templates-empty {
  padding: 80px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: var(--bg-card);
  border: 1px dashed var(--border-color);
  border-radius: var(--radius-md);
  text-align: center;
}

.templates-empty .empty-icon {
  font-size: 40px;
  color: var(--text-muted);
  opacity: 0.4;
}

.templates-empty h3 {
  font-size: 16px;
  color: var(--text-primary);
}

.templates-empty p {
  font-size: 13px;
  color: var(--text-muted);
  max-width: 440px;
  margin-bottom: 10px;
}

/* Grid & Cards */
.templates-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 20px;
}

.template-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-shadow: var(--shadow-card);
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  overflow: hidden;
}

.template-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-3px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
}

.tpl-card-header {
  display: flex;
  align-items: center;
  gap: 14px;
}

.tpl-avatar-box {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}

.tpl-header-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.tpl-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tpl-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tpl-badge {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 6px;
  white-space: nowrap;
  flex-shrink: 0;
}

.builtin-badge {
  background: rgba(139, 92, 246, 0.15);
  color: var(--accent-purple);
  border: 1px solid rgba(139, 92, 246, 0.3);
}

.custom-badge {
  background: rgba(16, 185, 129, 0.15);
  color: var(--accent-emerald);
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.tpl-category-tag {
  font-size: 11.5px;
  color: var(--accent-blue);
  font-weight: 500;
}

.tpl-desc {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.55;
  min-height: 40px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Prompt Box */
.tpl-prompt-box {
  background: #080c14;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.tpl-prompt-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-muted);
}

.prompt-bar-left {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.prompt-len {
  font-weight: 400;
  opacity: 0.7;
}

.btn-copy-prompt {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 2px;
  font-size: 11.5px;
  transition: color 0.2s;
}

.btn-copy-prompt:hover {
  color: var(--accent-blue);
}

.tpl-prompt-content {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.55;
  color: #cbd5e1;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  cursor: pointer;
  white-space: pre-wrap;
  word-break: break-word;
}

.tpl-prompt-content.expanded {
  display: block;
  max-height: 240px;
  overflow-y: auto;
}

.tpl-prompt-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 11px;
  color: var(--accent-blue);
  cursor: pointer;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}

/* Tags */
.tpl-tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tpl-tag-chip {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--bg-input);
  color: var(--text-muted);
}

/* Footer */
.tpl-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--border-color);
  padding-top: 14px;
  margin-top: auto;
}

.tpl-meta-info {
  font-size: 11.5px;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
}

.tpl-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-action-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-action-icon:hover {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.btn-action-danger:hover {
  border-color: var(--accent-rose);
  color: var(--accent-rose);
}

.btn-use-tpl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 8px;
  background: var(--accent-blue);
  border: none;
  color: white;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-use-tpl:hover {
  background: var(--accent-blue-hover);
  transform: translateY(-1px);
}

/* Modal Custom Styles */
.template-modal-dialog {
  max-width: 640px;
}

.category-select {
  cursor: pointer;
  appearance: auto;
  -webkit-appearance: menulist;
}

.required-star {
  color: var(--accent-rose);
}

.temp-hint {
  font-size: 11px;
  color: var(--accent-blue);
  font-weight: 500;
}

.label-with-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.btn-text-action {
  background: transparent;
  border: none;
  color: var(--accent-blue);
  font-size: 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.btn-text-action:hover {
  text-decoration: underline;
}

.prompt-input-area {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
}

.table-view-card {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.template-table {
  min-width: 1080px;
  width: 100%;
}

.col-category .spec-badge,
.col-temp .spec-badge {
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.table-desc-cell {
  max-width: 220px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-secondary);
  font-size: 12.5px;
}

.table-prompt-cell {
  max-width: 240px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-muted);
  font-size: 12px;
}

.table-tags-box {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.table-tag-item {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue);
  white-space: nowrap;
  flex-shrink: 0;
  line-height: 1.4;
  word-break: keep-all;
}

.table-tag-more {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-muted);
  white-space: nowrap;
  flex-shrink: 0;
  line-height: 1.4;
}

.col-actions {
  white-space: nowrap;
}

.btn-use-tpl-table {
  white-space: nowrap;
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .templates-hero-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  .templates-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .toolbar-right {
    justify-content: space-between;
  }
  .template-search-input {
    width: 100%;
  }
  .template-search-input:focus {
    width: 100%;
  }
}
</style>
