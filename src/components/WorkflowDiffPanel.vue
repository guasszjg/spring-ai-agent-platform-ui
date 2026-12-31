<template>
  <div class="wd">
    <div class="wd-pick">
      <label>从
        <select v-model="from" @change="load"><option value="">当前草稿</option><option v-for="v in versions" :key="v.id" :value="v.id">v{{ v.version }}{{ v.online ? '（线上）' : '' }}</option></select>
      </label>
      <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      <label>到
        <select v-model="to" @change="load"><option value="">当前草稿</option><option v-for="v in versions" :key="v.id" :value="v.id">v{{ v.version }}{{ v.online ? '（线上）' : '' }}</option></select>
      </label>
    </div>
    <p v-if="error" class="wd-empty" role="alert">{{ error }}</p>
    <p v-else-if="!diff" class="wd-empty">加载中…</p>
    <p v-else-if="same" class="wd-empty">两边一样（只挪位置不算改动）</p>
    <ul v-else class="wd-list">
      <li v-for="n in diff.added" :key="'a' + n.id"><span class="wd-tag add">新增</span><b>{{ label(n.type) }}</b> <code>{{ n.id }}</code></li>
      <li v-for="n in diff.removed" :key="'r' + n.id"><span class="wd-tag del">删除</span><b>{{ label(n.type) }}</b> <code>{{ n.id }}</code></li>
      <li v-for="n in diff.changed" :key="'c' + n.id">
        <span class="wd-tag mod">修改</span><b>{{ label(n.type) }}</b> <code>{{ n.id }}</code>
        <dl>
          <template v-for="f in n.fields" :key="f.key">
            <dt>{{ FIELDS[f.key] || f.key }}</dt>
            <dd><span class="old">{{ text(f.before) }}</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i><span>{{ text(f.after) }}</span></dd>
          </template>
        </dl>
      </li>
      <li v-for="(e, i) in diff.edgesAdded" :key="'ea' + i"><span class="wd-tag add">连线</span><code>{{ e.from }}</code> —{{ e.port }}→ <code>{{ e.to }}</code></li>
      <li v-for="(e, i) in diff.edgesRemoved" :key="'er' + i"><span class="wd-tag del">断开</span><code>{{ e.from }}</code> —{{ e.port }}→ <code>{{ e.to }}</code></li>
    </ul>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { http } from '../api/http'
import { NODE_TYPES } from '../utils/workflowGraph'

const props = defineProps({
  workflowId: { type: String, required: true },
  versions: { type: Array, default: () => [] },
  start: { type: Object, default: () => ({ from: '', to: '' }) }
})

const FIELDS = { text: '文字', prompt: '提示词', knowledgeBaseIds: '知识库', tool: '工具', args: '参数', providerId: '模型通道', model: '模型', intents: '意图', cases: '条件', options: '选项', url: '地址', method: '请求方式', body: '请求体', headers: '请求头', webhook: '机器人地址', fields: '要取的内容', threshold: '匹配门槛', useHistory: '带历史', evidence: '资料来源', inputs: '输入变量', outputs: '结果', from: '回答来源', images: '图片' }
const from = ref('')
const to = ref('')
const diff = ref(null)
const error = ref('')

const same = computed(() => diff.value && ['added', 'removed', 'changed', 'edgesAdded', 'edgesRemoved'].every(k => !diff.value[k].length))
const label = type => NODE_TYPES[type]?.label || type
const text = v => v === undefined || v === null || v === '' ? '（空）' : typeof v === 'string' ? v : JSON.stringify(v)

async function load() {
  diff.value = null
  error.value = ''
  const res = await http.get(`/api/workflows/${props.workflowId}/diff`, { from: from.value, to: to.value })
  if (res.success) diff.value = res.data
  else error.value = res.message || '对比失败'
}

watch(() => props.start, s => {
  from.value = s.from
  to.value = s.to
  load()
}, { immediate: true })
</script>

<style scoped>
.wd { padding: 12px 0; }
.wd-pick { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; font-size: 13px; color: var(--text-secondary); }
.wd-pick select { margin-left: 6px; padding: 5px 10px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font-size: 13px; }
.wd-empty { padding: 48px 0; margin: 0; text-align: center; color: var(--text-muted); font-size: 13px; }
.wd-list { margin: 12px 0 0; padding: 0; list-style: none; }
.wd-list li { margin-bottom: 8px; padding: 9px 12px; border: 1px solid var(--border-color); border-radius: 10px; font-size: 13px; }
.wd-tag { display: inline-block; margin-right: 8px; padding: 0 8px; border-radius: 999px; font-size: 11px; }
.wd-tag.add { background: color-mix(in srgb, var(--accent-emerald) 18%, transparent); color: var(--accent-emerald); }
.wd-tag.del { background: color-mix(in srgb, var(--accent-rose) 16%, transparent); color: var(--accent-rose); }
.wd-tag.mod { background: color-mix(in srgb, var(--accent-amber) 18%, transparent); color: var(--accent-amber); }
.wd code { color: var(--text-muted); font-size: 12px; }
.wd dl { margin: 8px 0 0; display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; font-size: 12.5px; }
.wd dt { color: var(--text-muted); }
.wd dd { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; margin: 0; overflow-wrap: anywhere; }
.wd dd .old { color: var(--text-muted); text-decoration: line-through; }
</style>
