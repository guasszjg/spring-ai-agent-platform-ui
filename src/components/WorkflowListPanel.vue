<template>
  <div class="wl">
    <div class="wl-bar">
      <search class="wl-filters">
        <label class="wl-sr" for="wl-keyword">按名称搜索</label>
        <input id="wl-keyword" v-model.trim="keyword" type="search" placeholder="按名称搜索" autocomplete="off" @input="onKeyword">
        <label class="wl-sr" for="wl-status">状态</label>
        <select id="wl-status" v-model="status" @change="reload">
          <option value="ACTIVE">使用中</option>
          <option value="ARCHIVED">已归档</option>
        </select>
      </search>
      <button type="button" class="wl-btn primary" @click="openCreate">
        <i class="fa-solid fa-plus" aria-hidden="true"></i> 新建工作流
      </button>
    </div>

    <p v-if="error" class="wl-error" role="alert">{{ error }}</p>

    <div v-if="records.length" class="wl-table-wrap">
      <table class="wl-table">
        <thead>
          <tr>
            <th scope="col">名称</th>
            <th scope="col">负责人</th>
            <th scope="col">版本</th>
            <th scope="col">绑定智能体</th>
            <th scope="col">最近更新</th>
            <th scope="col"><span class="wl-sr">操作</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in records" :key="row.id">
            <th scope="row">
              <div class="wl-title">
                <button type="button" class="wl-tile" :style="{ '--tile': iconOf(row.icon).color }" title="换图标" :aria-label="`换 ${row.name} 的图标`" @click="openIcon(row)">
                  <i class="fa-solid" :class="iconOf(row.icon).icon" aria-hidden="true"></i>
                </button>
                <div>
                  <RouterLink :to="`/workflows/${row.id}`">{{ row.name }}</RouterLink>
                  <small v-if="row.description">{{ row.description }}</small>
                </div>
              </div>
            </th>
            <td>{{ row.ownerName || '—' }}</td>
            <td>
              <span class="wl-chip">{{ row.latestVersion ? `v${row.latestVersion}` : '未发布' }}</span>
              <span v-if="row.latestVersion && row.unpublished" class="wl-chip warn">草稿有改动</span>
            </td>
            <td class="wl-num">{{ row.bindingCount }}</td>
            <td class="wl-num">{{ formatTime(row.updatedAt) }}</td>
            <td class="wl-ops">
              <RouterLink class="wl-link" :to="`/workflows/${row.id}`">打开<span class="wl-sr"> {{ row.name }}</span></RouterLink>
              <button type="button" class="wl-link" @click="copy(row)">复制<span class="wl-sr"> {{ row.name }}</span></button>
              <button type="button" class="wl-link" @click="toggleArchive(row)">
                {{ row.status === 'ACTIVE' ? '归档' : '恢复' }}<span class="wl-sr"> {{ row.name }}</span>
              </button>
              <button type="button" class="wl-link danger" @click="remove(row)">删除<span class="wl-sr"> {{ row.name }}</span></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="wl-empty">
      <i class="fa-solid fa-diagram-project" aria-hidden="true"></i>
      <p>{{ loading ? '加载中…' : keyword ? '没有找到匹配的工作流。' : status === 'ARCHIVED' ? '没有归档的工作流。' : '还没有工作流。点「新建工作流」开始。' }}</p>
    </div>

    <div v-if="total > 0" class="wl-pager">
      <span>共 {{ total }} 条</span>
      <label class="wl-sr" for="wl-size">每页条数</label>
      <select id="wl-size" v-model.number="size" @change="reload">
        <option :value="10">10 条/页</option>
        <option :value="20">20 条/页</option>
        <option :value="50">50 条/页</option>
      </select>
      <nav aria-label="分页">
        <button type="button" class="wl-btn" :disabled="page <= 1" @click="go(page - 1)">
          <i class="fa-solid fa-chevron-left" aria-hidden="true"></i> 上一页
        </button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button type="button" class="wl-btn" :disabled="page >= totalPages" @click="go(page + 1)">
          下一页 <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
        </button>
      </nav>
    </div>

    <dialog ref="createDialog" class="wl-dialog" aria-labelledby="wl-create-title" closedby="any">
      <form class="wl-form" @submit.prevent="create">
        <h2 id="wl-create-title">新建工作流</h2>
        <label for="wl-new-name">名称</label>
        <input id="wl-new-name" v-model.trim="draft.name" type="text" maxlength="100" required autocomplete="off" autofocus>
        <label for="wl-new-desc">说明（可不填）</label>
        <input id="wl-new-desc" v-model.trim="draft.description" type="text" maxlength="500" autocomplete="off">
        <fieldset class="wl-icons">
          <legend>图标</legend>
          <label v-for="(item, key) in WORKFLOW_ICONS" :key="key" class="wl-pick" :style="{ '--tile': item.color }" :title="item.label">
            <input v-model="draft.icon" type="radio" name="new-icon" :value="key" class="wl-sr">
            <span class="wl-tile"><i class="fa-solid" :class="item.icon" aria-hidden="true"></i></span>
            <small>{{ item.label }}</small>
          </label>
        </fieldset>
        <fieldset>
          <legend>从哪里开始</legend>
          <label class="wl-radio"><input v-model="draft.template" type="radio" value="BLANK"> 空白流程（只有开始和结束）</label>
          <label class="wl-radio"><input v-model="draft.template" type="radio" value="MEMBER"> 会员问答（FAQ → 知识库 → 模型）</label>
          <label class="wl-radio"><input v-model="draft.template" type="radio" value="NAVIGATION"> 问路与咨询（要先接好问路工具）</label>
          <label class="wl-radio"><input v-model="draft.template" type="radio" value="DEMO"> 示例流程（按条件回两种话）</label>
        </fieldset>
        <p v-if="createError" class="wl-error" role="alert">{{ createError }}</p>
        <div class="wl-form-actions">
          <button type="button" class="wl-btn" @click="createDialog.close()">取消</button>
          <button type="submit" class="wl-btn primary" :disabled="creating">{{ creating ? '创建中…' : '创建' }}</button>
        </div>
      </form>
    </dialog>

    <dialog ref="iconDialog" class="wl-dialog" aria-labelledby="wl-icon-title" closedby="any">
      <form class="wl-form" @submit.prevent="saveIcon">
        <h2 id="wl-icon-title">换图标</h2>
        <fieldset class="wl-icons">
          <legend>图标</legend>
          <label v-for="(item, key) in WORKFLOW_ICONS" :key="key" class="wl-pick" :style="{ '--tile': item.color }" :title="item.label">
            <input v-model="iconDraft.icon" type="radio" name="edit-icon" :value="key" class="wl-sr">
            <span class="wl-tile"><i class="fa-solid" :class="item.icon" aria-hidden="true"></i></span>
            <small>{{ item.label }}</small>
          </label>
        </fieldset>
        <div class="wl-form-actions">
          <button type="button" class="wl-btn" @click="iconDialog.close()">取消</button>
          <button type="submit" class="wl-btn primary">保存</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<script setup>
import { computed, onActivated, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { http } from '../api/http'
import { confirmDialog } from '../composables/useConfirm'
import { useToast } from '../composables/useToast'
import { iconOf, WORKFLOW_ICONS } from '../utils/workflowIcons'

const props = defineProps({ active: Boolean })
const router = useRouter()
const { showToast } = useToast()

const records = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const keyword = ref('')
const status = ref('ACTIVE')
const loading = ref(false)
const error = ref('')
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / size.value)))

const createDialog = ref(null)
const draft = reactive({ name: '', description: '', template: 'BLANK', icon: 'flow' })
const creating = ref(false)
const createError = ref('')

let sequence = 0
let timer = null

async function load() {
  const mine = ++sequence
  loading.value = true
  error.value = ''
  const res = await http.get('/api/workflows', { keyword: keyword.value, status: status.value, page: page.value, size: size.value })
  if (mine !== sequence) return
  loading.value = false
  if (!res.success) {
    error.value = res.message || '加载失败'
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

function openCreate() {
  Object.assign(draft, { name: '', description: '', template: 'BLANK', icon: 'flow' })
  createError.value = ''
  createDialog.value.showModal()
}

async function create() {
  creating.value = true
  const res = await http.post('/api/workflows', { ...draft })
  creating.value = false
  if (!res.success) {
    createError.value = res.message || '创建失败'
    return
  }
  createDialog.value.close()
  router.push(`/workflows/${res.data.id}`)
}

// 换模板时带出对应的默认图标，之后仍可自己改
const TEMPLATE_ICONS = { BLANK: 'flow', MEMBER: 'chat', NAVIGATION: 'route', DEMO: 'branch' }
watch(() => draft.template, template => { draft.icon = TEMPLATE_ICONS[template] })

const iconDialog = ref(null)
const iconDraft = reactive({ id: '', icon: 'flow' })

function openIcon(row) {
  Object.assign(iconDraft, { id: row.id, icon: row.icon || 'flow' })
  iconDialog.value.showModal()
}

async function saveIcon() {
  const res = await http.patch(`/api/workflows/${iconDraft.id}`, { icon: iconDraft.icon })
  iconDialog.value.close()
  if (!res.success) showToast(res.message || '操作失败', 'error')
  else load()
}

async function remove(row) {
  if (!(await confirmDialog({ title: '删除工作流', message: `删除「${row.name}」和它的所有版本，不能恢复。`, confirmText: '删除', tone: 'danger' }))) return
  const res = await http.del(`/api/workflows/${row.id}`)
  if (!res.success) {
    showToast(res.message || '删除失败', 'error')
    return
  }
  showToast('已删除', 'success')
  load()
}

async function copy(row) {
  const res = await http.post(`/api/workflows/${row.id}/copy`)
  if (!res.success) {
    showToast(res.message || '复制失败', 'error')
    return
  }
  showToast('已复制', 'success')
  reload()
}

async function toggleArchive(row) {
  const archiving = row.status === 'ACTIVE'
  if (archiving && !(await confirmDialog({ title: '归档工作流', message: `归档「${row.name}」后不能编辑和发布，可以随时恢复。`, confirmText: '归档', tone: 'warning' }))) return
  const res = await http.patch(`/api/workflows/${row.id}`, { status: archiving ? 'ARCHIVED' : 'ACTIVE' })
  if (!res.success) {
    showToast(res.message || '操作失败', 'error')
    return
  }
  load()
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
.wl { display: flex; flex-direction: column; gap: 14px; }
.wl-bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
.wl-filters { display: flex; flex-wrap: wrap; gap: 8px; }
.wl input[type="search"], .wl input[type="text"], .wl select { padding: 8px 11px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; }
.wl-filters input { inline-size: 240px; }
.wl-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; cursor: pointer; }
.wl-btn.primary { background: var(--accent-blue); border-color: transparent; color: #fff; }
.wl-btn:disabled { opacity: .5; cursor: not-allowed; }
.wl-btn:focus-visible, .wl-link:focus-visible, .wl-table a:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wl-table-wrap { overflow: auto; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); }
.wl-table { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
.wl-table thead th { padding: 10px 14px; text-align: start; font-size: 12px; font-weight: 600; color: var(--text-muted); white-space: nowrap; }
.wl-table td, .wl-table tbody th { padding: 12px 14px; border-top: 1px solid var(--border-color); text-align: start; vertical-align: middle; }
.wl-table tbody th { font-weight: 600; min-inline-size: 180px; }
.wl-table tbody th a { color: var(--text-primary); text-decoration: none; }
.wl-table tbody th a:hover { color: var(--accent-blue); }
.wl-title { display: flex; align-items: center; gap: 12px; }
.wl-tile { flex: none; display: grid; place-items: center; inline-size: 38px; block-size: 38px; border: 0; border-radius: 11px; font-size: 16px; color: var(--tile); background: color-mix(in srgb, var(--tile) 15%, transparent); }
button.wl-tile { cursor: pointer; transition: background .15s; }
button.wl-tile:hover { background: color-mix(in srgb, var(--tile) 26%, transparent); }
button.wl-tile:focus-visible, .wl-pick:has(:focus-visible) { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wl-form .wl-icons { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.wl-pick { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 2px; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.wl-pick:has(:checked) { border-color: var(--tile); background: color-mix(in srgb, var(--tile) 8%, transparent); }
.wl-pick small { font-size: 11px; color: var(--text-muted); }
.wl-table small { display: block; margin-top: 2px; font-weight: 400; color: var(--text-muted); }
.wl-num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.wl-chip { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; background: rgba(59, 130, 246, .12); color: var(--accent-blue); white-space: nowrap; }
.wl-chip + .wl-chip { margin-inline-start: 6px; }
.wl-chip.warn { background: rgba(245, 158, 11, .16); color: var(--accent-amber); }
.wl-ops { white-space: nowrap; text-align: end; }
.wl-link { margin-inline-start: 12px; border: 0; background: none; padding: 0; font: inherit; font-size: 12.5px; color: var(--accent-blue); text-decoration: none; cursor: pointer; }
.wl-link.danger { color: var(--accent-rose); }
.wl-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 46px 20px; border: 1px dashed var(--border-color); border-radius: var(--radius-md); color: var(--text-muted); font-size: 13px; }
.wl-empty i { font-size: 26px; opacity: .5; }
.wl-empty p { margin: 0; }
.wl-pager { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; font-size: 12.5px; color: var(--text-muted); }
.wl-pager nav { display: flex; align-items: center; gap: 10px; margin-inline-start: auto; }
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
