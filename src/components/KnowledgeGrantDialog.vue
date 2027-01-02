<template>
  <div class="modal-backdrop" :class="{ open }" @click.self="$emit('close')">
    <div class="modal-dialog" style="max-width: 620px;">
      <div class="modal-header">
        <h3>{{ $t('m2754') }} {{ kb?.name }}</h3>
        <button class="btn-modal-close" @click="$emit('close')"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <p class="kg-hint">
          {{ $t('m2755') }}
        </p>

        <div class="kg-add">
          <input v-model="keyword" class="form-control-styled" :placeholder="$t('m2756')" @input="searchLater">
          <select v-model="newLevel" class="form-control-styled kg-level">
            <option value="USE">{{ $t('m2757') }}</option>
            <option value="VIEW">{{ $t('m2758') }}</option>
          </select>
        </div>
        <div v-if="keyword.trim()" class="kg-candidates">
          <div v-if="searching" class="kg-empty"><i class="fa-solid fa-spinner fa-spin"></i> {{ $t('m2759') }}</div>
          <div v-else-if="!candidateRows.length" class="kg-empty">{{ $t('m2760') }}</div>
          <div v-for="u in candidateRows" :key="u.id" class="kg-row">
            <span class="kg-user">{{ u.nickname || u.username }} <span class="kg-sub">{{ u.username }} · {{ roleLabel(u.role) }}</span></span>
            <button class="btn-create-agent kg-btn" :disabled="busy === u.id" @click="grant(u.id, newLevel)">{{ $t('m1659') }}</button>
          </div>
        </div>

        <div class="kg-title">{{ $t('m2761') }}{{ grants.length }}）</div>
        <div v-if="loading" class="kg-empty"><i class="fa-solid fa-spinner fa-spin"></i> {{ $t('m0597') }}</div>
        <div v-else-if="!grants.length" class="kg-empty">{{ $t('m2762') }}</div>
        <div v-for="g in grants" :key="g.granteeUserId" class="kg-row">
          <span class="kg-user">{{ g.granteeUsername || g.granteeUserId }}
            <span class="kg-sub">{{ g.grantedBy ? $t('m2763') + g.grantedBy + $t('m2764') : '' }}{{ g.createdAt ? ' · ' + formatTime(g.createdAt) : '' }}</span>
          </span>
          <select :value="g.level" class="form-control-styled kg-level" :disabled="busy === g.granteeUserId"
                  @change="grant(g.granteeUserId, $event.target.value)">
            <option value="USE">{{ $t('m2757') }}</option>
            <option value="VIEW">{{ $t('m2758') }}</option>
          </select>
          <button class="btn-secondary kg-btn" :disabled="busy === g.granteeUserId" @click="revoke(g)">{{ $t('m1241') }}</button>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" @click="$emit('close')">{{ $t('m0381') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { confirmDialog } from '../composables/useConfirm'
import { computed, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'

const props = defineProps({
  open: { type: Boolean, default: false },
  kb: { type: Object, default: null }
})
const emit = defineEmits(['close', 'changed'])
const { showToast } = useToast()

const grants = ref([])
const loading = ref(false)
const keyword = ref('')
const candidates = ref([])
const searching = ref(false)
const newLevel = ref('USE')
const busy = ref('')
let timer = null

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kb?.id || '')}/grants`)
// 已授权的人不再出现在搜索结果里；所有者自己也不出现
const candidateRows = computed(() => candidates.value.filter(u =>
  u.id !== props.kb?.ownerId && !grants.value.some(g => g.granteeUserId === u.id)))

watch(() => [props.open, props.kb?.id], ([open]) => {
  if (open && props.kb?.id) {
    keyword.value = ''
    candidates.value = []
    newLevel.value = 'USE'
    load()
  }
}, { immediate: true })

async function load() {
  loading.value = true
  try {
    const res = await http.get(base.value)
    if (res.success) grants.value = res.data || []
    else showToast(res.message || t('m2765'), 'error')
  } finally {
    loading.value = false
  }
}

function searchLater() {
  clearTimeout(timer)
  timer = setTimeout(search, 300)
}

async function search() {
  const q = keyword.value.trim()
  if (!q) { candidates.value = []; return }
  searching.value = true
  try {
    const res = await http.get('/api/share-candidates', { q })
    candidates.value = res.success ? (res.data || []) : []
  } finally {
    searching.value = false
  }
}

async function grant(userId, level) {
  busy.value = userId
  try {
    const res = await http.put(`${base.value}/${encodeURIComponent(userId)}`, { level })
    if (!res.success) { showToast(res.message || t('m2766'), 'error'); return }
    showToast(level === 'USE' ? t('m2767') : t('m2768'), 'success')
    await load()
    emit('changed')
  } finally {
    busy.value = ''
  }
}

async function revoke(g) {
  if (!await confirmDialog(t('m2769', { p0: g.granteeUsername || g.granteeUserId }))) return
  busy.value = g.granteeUserId
  try {
    const res = await http.delete(`${base.value}/${encodeURIComponent(g.granteeUserId)}`)
    if (!res.success) { showToast(res.message || t('m2259'), 'error'); return }
    showToast(t('m2770'), 'success')
    await load()
    emit('changed')
  } finally {
    busy.value = ''
  }
}

function roleLabel(role) {
  return role === 'VIEWER' ? t('m2771') : role === 'SUPER_ADMIN' ? t('m2772') : t('m0754')
}

function formatTime(t) {
  return String(t).replace('T', ' ').slice(0, 16)
}
</script>

<style scoped>
.kg-hint { font-size: 12px; color: var(--text-muted); line-height: 1.6; margin: 0 0 12px; }
.kg-add { display: flex; gap: 8px; }
.kg-add .form-control-styled:first-child { flex: 1; }
.kg-level { width: 120px; flex-shrink: 0; }
.kg-candidates { margin-top: 8px; border: 1px solid var(--border-color); border-radius: 8px; padding: 4px 10px; max-height: 200px; overflow-y: auto; }
.kg-title { margin: 16px 0 6px; font-size: 13px; font-weight: 600; }
.kg-row { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px dashed var(--border-color); }
.kg-row:last-child { border-bottom: none; }
.kg-user { flex: 1; min-width: 0; font-size: 13px; }
.kg-sub { font-size: 12px; color: var(--text-muted); margin-left: 4px; }
.kg-btn { padding: 4px 12px; flex-shrink: 0; }
.kg-empty { font-size: 12px; color: var(--text-muted); padding: 8px 0; }
</style>
