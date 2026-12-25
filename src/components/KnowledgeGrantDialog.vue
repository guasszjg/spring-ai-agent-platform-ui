<template>
  <div class="modal-backdrop" :class="{ open }" @click.self="$emit('close')">
    <div class="modal-dialog" style="max-width: 620px;">
      <div class="modal-header">
        <h3>授权 - {{ kb?.name }}</h3>
        <button class="btn-modal-close" @click="$emit('close')"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <p class="kg-hint">
          「可使用」：对方可以把这个知识库绑到自己的智能体，并在对话中检索；「只可查看」：只能浏览内容。
          对方的智能体绑了这个库却没有「可使用」授权时，调用会被拒绝。撤销授权后立即生效。
        </p>

        <div class="kg-add">
          <input v-model="keyword" class="form-control-styled" placeholder="搜索用户名或昵称" @input="searchLater">
          <select v-model="newLevel" class="form-control-styled kg-level">
            <option value="USE">可使用</option>
            <option value="VIEW">只可查看</option>
          </select>
        </div>
        <div v-if="keyword.trim()" class="kg-candidates">
          <div v-if="searching" class="kg-empty"><i class="fa-solid fa-spinner fa-spin"></i> 搜索中…</div>
          <div v-else-if="!candidateRows.length" class="kg-empty">没有找到可授权的用户</div>
          <div v-for="u in candidateRows" :key="u.id" class="kg-row">
            <span class="kg-user">{{ u.nickname || u.username }} <span class="kg-sub">{{ u.username }} · {{ roleLabel(u.role) }}</span></span>
            <button class="btn-create-agent kg-btn" :disabled="busy === u.id" @click="grant(u.id, newLevel)">授权</button>
          </div>
        </div>

        <div class="kg-title">已授权（{{ grants.length }}）</div>
        <div v-if="loading" class="kg-empty"><i class="fa-solid fa-spinner fa-spin"></i> 加载中…</div>
        <div v-else-if="!grants.length" class="kg-empty">还没有授权给任何人</div>
        <div v-for="g in grants" :key="g.granteeUserId" class="kg-row">
          <span class="kg-user">{{ g.granteeUsername || g.granteeUserId }}
            <span class="kg-sub">{{ g.grantedBy ? '由 ' + g.grantedBy + ' 授权' : '' }}{{ g.createdAt ? ' · ' + formatTime(g.createdAt) : '' }}</span>
          </span>
          <select :value="g.level" class="form-control-styled kg-level" :disabled="busy === g.granteeUserId"
                  @change="grant(g.granteeUserId, $event.target.value)">
            <option value="USE">可使用</option>
            <option value="VIEW">只可查看</option>
          </select>
          <button class="btn-secondary kg-btn" :disabled="busy === g.granteeUserId" @click="revoke(g)">撤销</button>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" @click="$emit('close')">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup>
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
    else showToast(res.message || '加载授权失败', 'error')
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
    if (!res.success) { showToast(res.message || '授权失败', 'error'); return }
    showToast(level === 'USE' ? '已授权「可使用」' : '已授权「只可查看」', 'success')
    await load()
    emit('changed')
  } finally {
    busy.value = ''
  }
}

async function revoke(g) {
  if (!await confirmDialog(`撤销 ${g.granteeUsername || g.granteeUserId} 的授权？对方绑了这个库的智能体会立即无法调用。`)) return
  busy.value = g.granteeUserId
  try {
    const res = await http.delete(`${base.value}/${encodeURIComponent(g.granteeUserId)}`)
    if (!res.success) { showToast(res.message || '撤销失败', 'error'); return }
    showToast('已撤销授权', 'success')
    await load()
    emit('changed')
  } finally {
    busy.value = ''
  }
}

function roleLabel(role) {
  return role === 'VIEWER' ? '只读成员' : role === 'SUPER_ADMIN' ? '超级管理员' : '开发者'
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
