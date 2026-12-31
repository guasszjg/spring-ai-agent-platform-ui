<template>
  <dialog ref="dialog" class="wg" aria-labelledby="wg-title" closedby="any">
    <header>
      <h2 id="wg-title">协作者 · {{ workflow?.name }}</h2>
      <button type="button" class="wg-x" aria-label="关闭" @click="dialog.close()"><i class="fa-solid fa-xmark"></i></button>
    </header>
    <p class="wg-hint">可编辑：改流程、发布版本、试运行、看日志、评测。可查看：只看流程、版本和评测结果。上线、下线、删除、渠道和密钥只有负责人能动。</p>
    <label class="wg-search">
      <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
      <input v-model.trim="query" type="search" autocomplete="off" placeholder="搜开发者账号来添加" aria-label="搜开发者账号" @input="onQuery">
    </label>
    <ul v-if="found.length" class="wg-found">
      <li v-for="u in found" :key="u.id">
        <span>{{ u.nickname }} <small>{{ u.username }}</small></span>
        <button type="button" class="wg-btn" @click="save(u.id, 'VIEW')">可查看</button>
        <button type="button" class="wg-btn primary" @click="save(u.id, 'EDIT')">可编辑</button>
      </li>
    </ul>
    <p v-else-if="query" class="wg-hint">没有可添加的开发者账号</p>
    <p v-if="error" class="wg-error" role="alert">{{ error }}</p>
    <h3>已添加 {{ list.length }} 人</h3>
    <ul class="wg-list">
      <li v-for="c in list" :key="c.userId">
        <span>{{ c.username }}</span>
        <select :value="c.level" :aria-label="`${c.username} 的权限`" @change="save(c.userId, $event.target.value)">
          <option value="VIEW">可查看</option>
          <option value="EDIT">可编辑</option>
        </select>
        <button type="button" class="wg-link" @click="remove(c)">移除</button>
      </li>
      <li v-if="!list.length" class="wg-empty">只有你自己</li>
    </ul>
  </dialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { http } from '../api/http'

const dialog = ref(null)
const workflow = ref(null)
const list = ref([])
const query = ref('')
const candidates = ref([])
const error = ref('')
let timer = null

const found = computed(() => query.value ? candidates.value.filter(u => u.role === 'DEVELOPER' && !list.value.some(c => c.userId === u.id)) : [])

async function open(row) {
  workflow.value = row
  list.value = []
  query.value = ''
  candidates.value = []
  error.value = ''
  dialog.value.showModal()
  const res = await http.get(`/api/workflows/${row.id}/collaborators`)
  if (res.success) list.value = res.data
  else error.value = res.message || '加载失败'
}

function onQuery() {
  clearTimeout(timer)
  timer = setTimeout(async () => {
    const res = await http.get('/api/share-candidates', { q: query.value })
    if (res.success) candidates.value = res.data
  }, 250)
}

async function apply(request) {
  error.value = ''
  const res = await request
  if (res.success) list.value = res.data
  else error.value = res.message || '操作失败'
}

const save = (userId, level) => apply(http.put(`/api/workflows/${workflow.value.id}/collaborators/${userId}`, { level }))
const remove = c => apply(http.del(`/api/workflows/${workflow.value.id}/collaborators/${c.userId}`))

defineExpose({ open })
</script>

<style scoped>
.wg { margin: auto; width: min(520px, 94vw); max-height: 88dvh; padding: 18px 22px; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-panel); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.wg::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.wg header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.wg h2 { margin: 0; font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wg h3 { margin: 16px 0 6px; font-size: 13px; }
.wg-x { width: 30px; height: 30px; flex-shrink: 0; border: 0; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.wg-hint { margin: 8px 0; font-size: 12px; line-height: 1.6; color: var(--text-muted); }
.wg-search { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; border: 1px solid var(--border-color); border-radius: 9px; background: var(--bg-input); color: var(--text-muted); }
.wg-search:focus-within { border-color: var(--accent-blue); }
.wg-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font-size: 13px; }
.wg ul { margin: 0; padding: 0; list-style: none; }
.wg-found { margin-top: 6px !important; border: 1px solid var(--border-color) !important; border-radius: 10px; }
.wg li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; font-size: 13px; }
.wg li + li { border-top: 1px solid var(--border-color); }
.wg li > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.wg small { color: var(--text-muted); }
.wg select { padding: 4px 8px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font-size: 12.5px; }
.wg-btn { border: 1px solid var(--border-color); border-radius: 8px; padding: 4px 12px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; cursor: pointer; }
.wg-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.wg-link { border: 0; background: none; color: var(--accent-rose); font-size: 12.5px; cursor: pointer; }
.wg-empty { color: var(--text-muted); }
.wg-error { margin: 8px 0 0; font-size: 12.5px; color: var(--accent-rose); }
</style>
