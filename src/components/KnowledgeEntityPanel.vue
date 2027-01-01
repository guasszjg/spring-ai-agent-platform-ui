<template>
  <div class="kep">
    <div class="kep-intro">
      <i class="fa-solid fa-table-list" aria-hidden="true"></i>
      <p>
        文档里「【名称】分类：…；位置：…」这种固定格式的记录，入库后自动整理成结构化条目。
        问「有哪些火锅店」「C区3楼有几家餐厅」时，平台按条目整理名单：名称或分类里写明的算「可以确认」，
        只有合并分类（如「火锅/烤肉店」）或多家相同描述的只算「可能相关」，不计入确定数量。可以人工确认或排除，重新提取后保留。
      </p>
    </div>

    <div class="kep-bar">
      <label class="kep-switch">
        <input type="checkbox" role="switch" :checked="entityAnswer" :disabled="!canManage || saving" @change="toggleAnswer($event.target.checked)">
        <span><b>回答「有哪些」「多少家」时用结构化条目</b><small>关掉后照常按检索结果回答</small></span>
      </label>
      <div class="kep-stats">
        <span>共 <b>{{ allCount }}</b> 条</span>
        <span>参与回答 <b>{{ activeCount }}</b></span>
        <span v-if="templatedCount">有相同描述 <b>{{ templatedCount }}</b></span>
        <span v-if="decidedCount">人工处理 <b>{{ decidedCount }}</b></span>
        <span v-if="pendingDocuments">待提取文档 <b>{{ pendingDocuments }}</b></span>
      </div>
    </div>

    <form class="kep-alias" @submit.prevent="saveAliases(aliasDraft, null)">
      <label for="kep-alias-keys"><b>别名字段</b><small>字段名带这些词的，值算别名。用别名问也能查到</small></label>
      <div class="kep-alias-row">
        <input id="kep-alias-keys" v-model.trim="aliasDraft" type="text" maxlength="300" :disabled="!canManage || saving" autocomplete="off">
        <button v-if="canManage" type="submit" class="btn-secondary" :disabled="saving || aliasDraft === aliasKeys">保存</button>
      </div>
      <label class="kep-check">
        <input type="checkbox" :checked="typoSuggest" :disabled="!canManage || saving" @change="saveAliases(null, $event.target.checked)">
        名称只差一个字时，先反问「您是问××吗」
      </label>
    </form>

    <!-- 试一试：一个问题会整理出什么名单 -->
    <form class="kep-try" @submit.prevent="tryQuery">
      <label class="kep-sr" for="kep-try-input">试一试</label>
      <input id="kep-try-input" v-model.trim="tryText" type="search" maxlength="100" placeholder="试一个问题，如：商场有哪些火锅店？" autocomplete="off">
      <button type="submit" class="btn-secondary" :disabled="!tryText || trying">
        <i :class="trying ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-flask'" aria-hidden="true"></i> 试一试
      </button>
    </form>
    <div v-if="tryResult" class="kep-try-result" :class="{ miss: !tryResult.matched }" role="status" aria-live="polite">
      <template v-if="tryResult.matched">
        <b>{{ tryResult.intent === 'COUNT' ? '问数量' : '问名单' }}：</b>按「{{ (tryResult.usedTerms || []).join('、') }}」筛选
        <span v-if="tryResult.secondary" class="kep-tag">只在介绍里找到</span>
        <div v-for="g in tryGroups" :key="g.key" class="kep-group" :class="g.key">
          <div class="kep-group-head">{{ g.title }} <b>{{ g.items.length }}</b></div>
          <ul class="kep-names">
            <li v-for="(it, i) in g.items" :key="i" :title="it.field ? `${it.levelLabel}：${it.field}「${it.value}」` : it.levelLabel">
              {{ it.name }}<small v-if="it.location">{{ it.location }}</small><em>{{ it.levelLabel }}</em>
            </li>
          </ul>
        </div>
        <p v-if="tryResult.brandCount && tryResult.brandCount < tryResult.count" class="kep-note">{{ tryResult.count }} 个店铺，{{ tryResult.brandCount }} 个品牌</p>
        <details class="kep-block" open>
          <summary>平台直接回答</summary>
          <p>{{ tryResult.direct }}</p>
        </details>
        <details class="kep-block">
          <summary>交给模型的名单原文</summary>
          <p>{{ tryResult.block }}</p>
        </details>
      </template>
      <template v-else>{{ tryResult.reason }}</template>
    </div>

    <div class="kep-toolbar">
      <div class="kep-filters">
        <input v-model.trim="keyword" type="search" placeholder="搜索名称、分类、字段" aria-label="搜索条目" @keyup.enter="reload">
        <select v-model="status" aria-label="按状态筛选" @change="reload">
          <option value="">全部状态</option>
          <option value="ACTIVE">参与回答</option>
          <option value="DISABLED">已停用</option>
        </select>
        <select v-model="quality" aria-label="按质量筛选" @change="reload">
          <option value="">全部条目</option>
          <option value="TEMPLATE">有多家相同描述的</option>
          <option value="DECIDED">人工处理过的</option>
        </select>
      </div>
      <div class="kep-actions">
        <template v-if="canManage && selected.size">
          <span class="kep-sel">已选 {{ selected.size }} 条</span>
          <button type="button" class="btn-secondary" :disabled="saving" @click="setStatus(true)">启用</button>
          <button type="button" class="btn-secondary" :disabled="saving" @click="setStatus(false)">停用</button>
          <span class="kep-decide">
            <label class="kep-sr" for="kep-tag">标签</label>
            <input id="kep-tag" v-model.trim="tagText" type="text" maxlength="30" placeholder="标签，如 火锅" autocomplete="off">
            <button type="button" class="btn-secondary" :disabled="saving || !tagText" title="确认这些条目属于这个标签" @click="decide('CONFIRM')">确认是</button>
            <button type="button" class="btn-secondary" :disabled="saving || !tagText" title="确认这些条目不属于这个标签" @click="decide('EXCLUDE')">确认不是</button>
            <button type="button" class="btn-secondary" :disabled="saving || !tagText" title="撤销这个标签的人工决定" @click="decide('CLEAR')">撤销</button>
          </span>
        </template>
        <button type="button" class="btn-secondary" :disabled="loading" @click="load"><i class="fa-solid fa-rotate" aria-hidden="true"></i> 刷新</button>
        <button v-if="canManage" type="button" class="btn-primary" :disabled="saving" @click="reextract">
          <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> 重新提取
        </button>
      </div>
    </div>

    <div v-if="categoryList.length" class="kep-cats" role="group" aria-label="按分类筛选">
      <button
        v-for="c in categoryList"
        :key="c.name"
        type="button"
        class="kep-cat"
        :aria-pressed="keyword === c.name"
        @click="pickCategory(c.name)"
      >{{ c.name }}<span>{{ c.count }}</span></button>
    </div>

    <div v-if="!items.length && !loading" class="kep-empty">
      <i class="fa-regular fa-folder-open" aria-hidden="true"></i>
      <p v-if="allCount">没有符合筛选条件的条目。</p>
      <p v-else>还没有结构化条目。文档里有「【名称】字段：值；字段：值」格式的记录时，入库后会自动整理；已有文档可以点「重新提取」。</p>
    </div>

    <div v-else class="kep-table-wrap" tabindex="0" role="region" aria-labelledby="kep-caption">
      <table class="kep-table">
        <caption id="kep-caption" class="kep-sr">结构化条目列表</caption>
        <thead>
          <tr>
            <th v-if="canManage" scope="col" class="kep-col-check">
              <input type="checkbox" :checked="allOnPage" :indeterminate.prop="someOnPage" aria-label="选中本页全部" @change="toggleAll">
            </th>
            <th scope="col">名称</th>
            <th scope="col">分类</th>
            <th scope="col">位置</th>
            <th scope="col">人工标签</th>
            <th scope="col">其他字段</th>
            <th scope="col">来源文档</th>
            <th scope="col">状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in items" :key="e.id" :class="{ off: e.status !== 'ACTIVE' }">
            <td v-if="canManage" class="kep-col-check">
              <input type="checkbox" :checked="selected.has(e.id)" :aria-label="`选中 ${e.name}`" @change="toggleOne(e.id)">
            </td>
            <th scope="row" class="kep-name">{{ e.name }}<small v-if="e.aliases?.length" class="kep-aliases">{{ e.aliases.join('、') }}</small></th>
            <td class="kep-c-cat">{{ e.category || '—' }}</td>
            <td class="kep-c-loc">{{ e.location || '—' }}</td>
            <td class="kep-tags">
              <span v-for="t in e.tags" :key="'t' + t" class="kep-chip on" :title="decidedTitle(e)">是 {{ t }}</span>
              <span v-for="t in e.excludedTags" :key="'x' + t" class="kep-chip no" :title="decidedTitle(e)">不是 {{ t }}</span>
              <template v-if="!e.tags.length && !e.excludedTags.length">—</template>
            </td>
            <td class="kep-attrs" :title="otherFields(e)">
              <span v-if="Object.keys(e.templateFields || {}).length" class="kep-chip warn" :title="templateTitle(e)">相同描述</span>
              {{ otherFields(e) || '—' }}
            </td>
            <td class="kep-doc" :title="e.documentName">{{ e.documentName || '—' }}</td>
            <td><span class="kep-chip" :class="e.status === 'ACTIVE' ? 'on' : 'off'">{{ e.status === 'ACTIVE' ? '参与回答' : '已停用' }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      v-if="total"
      v-model:page="page"
      v-model:page-size="pageSize"
      :total="total"
      :total-pages="totalPages"
      :size-options="[10, 20, 50]"
      unit="条"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import GatewayPagination from './gateway/GatewayPagination.vue'

const props = defineProps({
  kbId: { type: String, required: true },
  canManage: { type: Boolean, default: false }
})
const { showToast } = useToast()

const base = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/entities`)
const items = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const keyword = ref('')
const status = ref('')
const quality = ref('')
const tagText = ref('')
const templatedCount = ref(0)
const decidedCount = ref(0)
const loading = ref(false)
const saving = ref(false)
const allCount = ref(0)
const activeCount = ref(0)
const pendingDocuments = ref(0)
const categories = ref({})
const entityAnswer = ref(true)
const aliasKeys = ref('')
const aliasDraft = ref('')
const typoSuggest = ref(false)
const selected = ref(new Set())
const tryText = ref('')
const trying = ref(false)
const tryResult = ref(null)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
const categoryList = computed(() => Object.entries(categories.value).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 24))
const allOnPage = computed(() => items.value.length > 0 && items.value.every(e => selected.value.has(e.id)))
const someOnPage = computed(() => !allOnPage.value && items.value.some(e => selected.value.has(e.id)))

const tryGroups = computed(() => {
  const r = tryResult.value
  if (!r?.matched) return []
  return [
    { key: 'confirmed', title: '可以确认', items: r.confirmed || [] },
    { key: 'possible', title: '可能相关，不计入确定数量', items: r.possible || [] },
    { key: 'excluded', title: '人工排除', items: r.excluded || [] }
  ].filter(g => g.items.length)
})

function decidedTitle(e) {
  return e.decidedBy ? `${e.decidedBy} · ${(e.decidedAt || '').replace('T', ' ').slice(0, 16)}` : '人工决定'
}

function templateTitle(e) {
  return Object.entries(e.templateFields || {}).map(([k, n]) => `「${k}」和另外 ${n - 1} 个条目一字不差，只算弱证据`).join('；')
}

const LOCATION_KEYS = ['位置', '楼层', '区域', '铺位号', '分类', '类别', '类型']
function otherFields(e) {
  return Object.entries(e.attributes || {})
    .filter(([k]) => !LOCATION_KEYS.includes(k))
    .map(([k, v]) => `${k}：${v}`)
    .join('；')
}

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ page: page.value, size: pageSize.value })
    if (keyword.value) params.set('keyword', keyword.value)
    if (status.value) params.set('status', status.value)
    if (quality.value) params.set('quality', quality.value)
    const res = await http.get(`${base.value}?${params}`)
    if (!res.success) {
      showToast(res.message || '加载结构化条目失败', 'error')
      return
    }
    const d = res.data || {}
    items.value = d.items || []
    total.value = d.total || 0
    allCount.value = d.allCount || 0
    activeCount.value = d.activeCount || 0
    pendingDocuments.value = d.pendingDocuments || 0
    templatedCount.value = d.templatedCount || 0
    decidedCount.value = d.decidedCount || 0
    categories.value = d.categories || {}
    entityAnswer.value = d.entityAnswer !== false
    // 正在改的内容不覆盖
    if (aliasDraft.value === aliasKeys.value) aliasDraft.value = d.aliasKeys || ''
    aliasKeys.value = d.aliasKeys || ''
    typoSuggest.value = !!d.typoSuggest
  } finally {
    loading.value = false
  }
}

function reload() {
  if (page.value !== 1) page.value = 1
  else load()
}

watch([page, pageSize], load)

function pickCategory(name) {
  keyword.value = keyword.value === name ? '' : name
  reload()
}

function toggleOne(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}

function toggleAll() {
  const s = new Set(selected.value)
  if (allOnPage.value) items.value.forEach(e => s.delete(e.id))
  else items.value.forEach(e => s.add(e.id))
  selected.value = s
}

async function decide(action) {
  if (!tagText.value || !selected.value.size) return
  saving.value = true
  try {
    const res = await http.post(`${base.value}/decide`, { ids: [...selected.value], tag: tagText.value, action })
    if (res.success) {
      const verb = { CONFIRM: '确认是', EXCLUDE: '确认不是', CLEAR: '撤销' }[action]
      showToast(`已把 ${res.data?.updated ?? 0} 条${verb}「${tagText.value}」，重新提取后也会保留`, 'success', 2600)
      selected.value = new Set()
      await load()
      if (tryResult.value && tryText.value) await tryQuery()
    } else {
      showToast(res.message || '操作失败', 'error')
    }
  } finally {
    saving.value = false
  }
}

async function setStatus(enabled) {
  saving.value = true
  try {
    const res = await http.post(`${base.value}/status`, { ids: [...selected.value], enabled })
    if (res.success) {
      showToast(`已${enabled ? '启用' : '停用'} ${res.data?.updated ?? 0} 条`, 'success')
      selected.value = new Set()
      await load()
    } else {
      showToast(res.message || '操作失败', 'error')
    }
  } finally {
    saving.value = false
  }
}

async function toggleAnswer(enabled) {
  saving.value = true
  try {
    const res = await http.put(`${base.value}/answer`, { enabled })
    if (res.success) {
      entityAnswer.value = enabled
      showToast(enabled ? '回答「有哪些」「多少家」时会用结构化条目' : '已关闭，照常按检索结果回答', 'success')
    } else {
      showToast(res.message || '保存失败', 'error')
    }
  } finally {
    saving.value = false
  }
}

async function saveAliases(keys, typo) {
  saving.value = true
  try {
    const res = await http.put(`${base.value}/aliases`, { aliasKeys: keys, typoSuggest: typo })
    if (!res.success) {
      showToast(res.message || '保存失败', 'error')
      return
    }
    if (keys !== null) aliasDraft.value = aliasKeys.value = res.data.aliasKeys
    typoSuggest.value = res.data.typoSuggest
    showToast('已保存', 'success')
    if (keys !== null) await load()
  } finally {
    saving.value = false
  }
}

async function reextract() {
  saving.value = true
  try {
    const res = await http.post(`${base.value}/reextract`)
    if (res.success) {
      showToast(`已开始重新提取 ${res.data?.documents ?? 0} 个文档，稍后点刷新查看`, 'success', 3000)
      setTimeout(load, 3000)
    } else {
      showToast(res.message || '重新提取失败', 'error')
    }
  } finally {
    saving.value = false
  }
}

async function tryQuery() {
  if (!tryText.value || trying.value) return
  trying.value = true
  try {
    const res = await http.post(`${base.value}/preview`, { query: tryText.value })
    tryResult.value = res.success ? res.data : { matched: false, reason: res.message || '试一试失败' }
  } finally {
    trying.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.kep { display: flex; flex-direction: column; gap: 12px; }
.kep-intro { display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: 12px; background: var(--bg-input, rgba(148, 163, 184, .1)); font-size: 12.5px; line-height: 1.7; color: var(--text-secondary, var(--text-muted)); }
.kep-intro i { color: var(--accent-blue, #3b82f6); margin-top: 4px; }
.kep-intro p { margin: 0; }
.kep-bar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.kep-switch { flex: 1 1 320px; display: flex; gap: 12px; align-items: flex-start; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 12px; cursor: pointer; }
.kep-switch b { display: block; font-size: 13px; }
.kep-switch small { display: block; font-size: 11.5px; color: var(--text-muted); margin-top: 2px; }
.kep-switch input { appearance: none; flex-shrink: 0; width: 32px; height: 18px; margin-top: 1px; border-radius: 999px; background: #cbd5e1; position: relative; cursor: inherit; transition: background .2s; }
.kep-switch input::before { content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: translate .2s; }
.kep-switch input:checked { background: var(--accent-blue, #3b82f6); }
.kep-switch input:checked::before { translate: 14px 0; }
.kep-switch input:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kep-stats { display: flex; gap: 14px; font-size: 12.5px; color: var(--text-muted); }
.kep-stats b { color: var(--text-primary, inherit); font-variant-numeric: tabular-nums; }
.kep-alias { display: flex; flex-direction: column; gap: 8px; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 12px; font-size: 13px; }
.kep-alias small { margin-left: 8px; color: var(--text-muted); font-size: 11.5px; }
.kep-alias-row { display: flex; gap: 8px; }
.kep-alias-row input { flex: 1; min-width: 0; padding: 7px 10px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.kep-check { display: flex; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; }
.kep-aliases { display: block; max-width: 220px; margin-top: 2px; font-weight: 400; font-size: 11.5px; color: var(--text-muted); }
.kep-try { display: flex; gap: 8px; }
.kep-try input, .kep-filters input, .kep-filters select { padding: 7px 10px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); min-width: 0; }
.kep-try input { flex: 1; }
.kep-try-result { padding: 10px 14px; border-radius: 12px; background: rgba(16, 185, 129, .08); font-size: 13px; line-height: 1.6; }
.kep-try-result.miss { background: var(--bg-input, rgba(148, 163, 184, .1)); color: var(--text-muted); }
.kep-tag { margin-left: 6px; padding: 1px 7px; border-radius: 999px; font-size: 11px; background: rgba(245, 158, 11, .15); color: #b45309; }
.kep-names { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.kep-names li { padding: 3px 9px; border-radius: 8px; background: var(--bg-card, #fff); border: 1px solid var(--border-color); font-size: 12.5px; }
.kep-names small { margin-left: 6px; color: var(--text-muted); }
.kep-names em { margin-left: 6px; font-style: normal; font-size: 11px; color: var(--text-muted); }
.kep-group { margin-top: 10px; }
.kep-group-head { font-size: 12px; color: var(--text-secondary, var(--text-muted)); }
.kep-group-head b { font-variant-numeric: tabular-nums; }
.kep-group.confirmed .kep-group-head { color: #047857; }
.kep-group.possible .kep-group-head { color: #b45309; }
.kep-group.excluded .kep-group-head { color: var(--text-muted); }
.kep-note { margin: 6px 0 0; font-size: 12px; color: var(--text-muted); }
.kep-decide { display: inline-flex; gap: 6px; align-items: center; padding-left: 8px; border-left: 1px solid var(--border-color); }
.kep-decide input { width: 120px; padding: 6px 9px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.kep-tags { white-space: nowrap; }
.kep-tags .kep-chip + .kep-chip { margin-left: 4px; }
.kep-chip.no { background: rgba(225, 29, 72, .1); color: #be123c; }
.kep-chip.warn { margin-right: 6px; background: rgba(245, 158, 11, .15); color: #b45309; }
.kep-block { margin-top: 8px; font-size: 12px; color: var(--text-secondary, var(--text-muted)); }
.kep-block summary { cursor: pointer; color: var(--accent-blue, #3b82f6); }
.kep-block p { margin: 6px 0 0; line-height: 1.7; white-space: pre-wrap; }
.kep-toolbar { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.kep-filters, .kep-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.kep-filters input { width: 240px; }
.kep-sel { font-size: 12.5px; color: var(--text-muted); }
.kep-cats { display: flex; flex-wrap: wrap; gap: 6px; }
.kep-cat { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border: 1px solid var(--border-color); border-radius: 999px; background: transparent; color: var(--text-secondary, var(--text-muted)); font-size: 12px; cursor: pointer; }
.kep-cat span { font-variant-numeric: tabular-nums; color: var(--text-muted); }
.kep-cat[aria-pressed="true"] { border-color: var(--accent-blue, #3b82f6); color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .07); }
.kep-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 20px; border: 1px dashed var(--border-color); border-radius: 12px; color: var(--text-muted); text-align: center; font-size: 13px; }
.kep-empty i { font-size: 26px; opacity: .5; }
.kep-empty p { margin: 0; max-width: 40em; }
.kep-table-wrap { overflow: auto; max-block-size: min(560px, 70vh); border: 1px solid var(--border-color); border-radius: 12px; container-type: inline-size; }
.kep-table-wrap:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.kep-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13px; }
.kep-table thead { position: sticky; inset-block-start: 0; z-index: 1; }
.kep-table thead th { background: var(--bg-input, #f1f5f9); color: var(--text-muted); font-weight: 600; font-size: 12px; text-align: start; padding: 9px 12px; white-space: nowrap; }
.kep-table td, .kep-table tbody th { padding: 9px 12px; border-top: 1px solid var(--border-color); text-align: start; vertical-align: top; }
.kep-table tbody th { font-weight: 600; background: var(--bg-card, #fff); }
.kep-table tr.off td, .kep-table tr.off th { opacity: .55; }
.kep-col-check { width: 36px; }
.kep-attrs, .kep-doc { max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary, var(--text-muted)); }
.kep-chip { display: inline-block; padding: 1px 8px; border-radius: 999px; font-size: 11.5px; white-space: nowrap; }
.kep-chip.on { background: rgba(16, 185, 129, .12); color: #047857; }
.kep-chip.off { background: rgba(148, 163, 184, .18); color: var(--text-muted); }
.kep-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@container (width < 640px) {
  .kep-table, .kep-table thead, .kep-table tbody, .kep-table tr, .kep-table th, .kep-table td { display: block; }
  .kep-table thead { display: none; }
  .kep-table tr { padding: 8px 0; border-top: 1px solid var(--border-color); }
  .kep-table td, .kep-table tbody th { border: none; padding: 3px 12px; }
  .kep-c-cat::before { content: "分类："; color: var(--text-muted); }
  .kep-c-loc::before { content: "位置："; color: var(--text-muted); }
  .kep-attrs, .kep-doc { max-width: none; white-space: normal; }
}
</style>
