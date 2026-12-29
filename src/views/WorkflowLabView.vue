<template>
  <main class="wf">
    <header class="wf-top">
      <RouterLink class="wf-back" to="/dashboard"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> 返回</RouterLink>
      <h1>工作流 <span class="wf-tag">技术验证</span></h1>
      <p class="wf-state" role="status">{{ stateText }}</p>
      <div class="wf-actions">
        <button type="button" class="wf-btn" @click="load">重新加载</button>
        <button type="button" class="wf-btn" @click="validate">校验</button>
        <button type="button" class="wf-btn primary" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存草稿' }}</button>
      </div>
    </header>

    <p v-if="error" class="wf-error" role="alert">{{ error }}</p>

    <div class="wf-body">
      <nav class="wf-palette" aria-label="添加节点">
        <h2>节点</h2>
        <button v-for="type in ADDABLE" :key="type" type="button" class="wf-btn" @click="addNode(type)">
          <i class="fa-solid" :class="NODE_TYPES[type].icon" aria-hidden="true"></i> {{ NODE_TYPES[type].label }}
        </button>
        <p class="wf-hint">拖圆点连线，选中后按 Delete 删除。也可以在右侧选下一步。</p>
      </nav>

      <section class="wf-canvas" aria-label="流程画布">
        <VueFlow
          id="wf-canvas"
          v-model:nodes="nodes"
          v-model:edges="edges"
          :delete-key-code="'Delete'"
          :min-zoom="0.3"
          :max-zoom="1.6"
          @connect="onConnect"
          @node-click="({ node }) => (selectedId = node.id)"
          @pane-click="selectedId = ''"
        >
          <template #node-wf="{ id, data }">
            <div class="wf-node" :class="[`is-${data.type.toLowerCase()}`, { selected: id === selectedId, ran: ranIds.has(id), bad: badIds.has(id) }]">
              <Handle v-if="data.type !== 'START'" type="target" :position="Position.Left" />
              <div class="wf-node-head">
                <i class="fa-solid" :class="NODE_TYPES[data.type].icon" aria-hidden="true"></i>
                <span>{{ NODE_TYPES[data.type].label }}</span>
                <span v-if="ranIds.has(id)" class="wf-flag">已走过</span>
                <span v-else-if="badIds.has(id)" class="wf-flag">有问题</span>
              </div>
              <p class="wf-node-sub">{{ summary(data) }}</p>
              <div v-for="port in portsOf(data.type, data.config)" :key="port" class="wf-port">
                <span>{{ portLabel(data.type, port) }}</span>
                <Handle :id="port" type="source" :position="Position.Right" />
              </div>
            </div>
          </template>
          <Background :gap="18" />
          <Controls :show-interactive="false" />
        </VueFlow>
      </section>

      <aside class="wf-side" aria-label="节点设置和试运行">
        <section v-if="selected" class="wf-card">
          <div class="wf-card-head">
            <h2>{{ NODE_TYPES[selected.data.type].label }} <code>{{ selected.id }}</code></h2>
            <button v-if="selected.data.type !== 'START'" type="button" class="wf-link danger" @click="removeSelected">删除</button>
          </div>

          <template v-if="selected.data.type === 'START'">
            <fieldset v-for="(input, i) in selected.data.config.inputs" :key="i" class="wf-row">
              <legend>输入变量 {{ i + 1 }}</legend>
              <label>名称<input v-model.trim="input.name" type="text" maxlength="40" autocomplete="off"></label>
              <label>类型
                <select v-model="input.type">
                  <option value="string">文字</option>
                  <option value="number">数字</option>
                  <option value="boolean">是否</option>
                </select>
              </label>
              <label class="wf-check"><input v-model="input.required" type="checkbox"> 必填</label>
              <button type="button" class="wf-link danger" @click="selected.data.config.inputs.splice(i, 1)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" @click="addInput">添加输入变量</button>
          </template>

          <template v-else-if="selected.data.type === 'BRANCH'">
            <fieldset v-for="(c, i) in selected.data.config.cases" :key="i" class="wf-row">
              <legend>条件 {{ i + 1 }}（按顺序，先成立先走）</legend>
              <label>出口名<input :value="c.port" type="text" maxlength="40" autocomplete="off" @change="renamePort(c, $event)"></label>
              <label>变量
                <select v-model="c.left.field">
                  <option v-for="v in variables" :key="v.field" :value="v.field">{{ v.label }}</option>
                </select>
              </label>
              <label>比较
                <select v-model="c.op">
                  <option v-for="(text, op) in OPS" :key="op" :value="op">{{ text }}</option>
                </select>
              </label>
              <label v-if="c.op !== 'empty' && c.op !== 'notEmpty'">值<input v-model="c.right" type="text" autocomplete="off"></label>
              <button type="button" class="wf-link danger" @click="removeCase(i)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" @click="addCase">添加条件</button>
          </template>

          <label v-else-if="selected.data.type === 'REPLY'" class="wf-field">回复内容
            <textarea v-model="selected.data.config.text" rows="5" maxlength="4000"></textarea>
          </label>

          <label v-for="port in portsOf(selected.data.type, selected.data.config)" :key="port" class="wf-field">
            「{{ portLabel(selected.data.type, port) }}」的下一步
            <select :value="targetOf(selected.id, port)" @change="setTarget(selected.id, port, $event.target.value)">
              <option value="">未连接</option>
              <option v-for="n in targetsFor(selected.id)" :key="n.id" :value="n.id">{{ NODE_TYPES[n.data.type].label }} {{ n.id }}</option>
            </select>
          </label>
        </section>
        <p v-else class="wf-card wf-hint">点一个节点改设置。</p>

        <form class="wf-card" @submit.prevent="run">
          <h2>试运行</h2>
          <label class="wf-field">问题<input v-model.trim="message" type="text" required maxlength="4000" autocomplete="off" enterkeyhint="go"></label>
          <label v-for="input in declaredInputs" :key="input.name" class="wf-field">
            {{ input.name }}{{ input.required ? '（必填）' : '' }}
            <select v-if="input.type === 'boolean'" v-model="inputValues[input.name]">
              <option value="">不传</option>
              <option value="true">是</option>
              <option value="false">否</option>
            </select>
            <input v-else v-model="inputValues[input.name]" :type="input.type === 'number' ? 'number' : 'text'" step="any" autocomplete="off">
          </label>
          <button type="submit" class="wf-btn primary" :disabled="running">{{ running ? '运行中…' : '运行' }}</button>
          <p class="wf-hint">只跑开始、条件、固定回复、结束。不调用模型，不写会话。</p>
        </form>

        <section v-if="result" class="wf-card" aria-live="polite">
          <h2>结果</h2>
          <p class="wf-reply">{{ result.reply }}</p>
          <ol class="wf-path">
            <li v-for="step in result.path" :key="step.nodeId">
              {{ NODE_TYPES[step.type].label }} <code>{{ step.nodeId }}</code>
              <small v-if="step.detail">{{ step.detail }}</small>
            </li>
          </ol>
        </section>

        <section v-if="issues" class="wf-card" aria-live="polite">
          <h2>校验</h2>
          <p v-if="!issues.length" class="wf-ok">没有问题。</p>
          <ul v-else class="wf-path">
            <li v-for="(issue, i) in issues" :key="i">
              <button v-if="issue.nodeId" type="button" class="wf-link" @click="selectedId = issue.nodeId">{{ issue.nodeId }}</button>
              {{ issue.message }}
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </main>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { Handle, Position, useVueFlow, VueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'
import { http } from '../api/http'
import { edgeOf, flowNode, fromDefinition, NODE_TYPES, portsOf, SAMPLE_DEFINITION, toDefinition } from '../utils/workflowGraph'

const ADDABLE = ['BRANCH', 'REPLY', 'END']
const OPS = { eq: '等于', ne: '不等于', contains: '包含', gt: '大于', lt: '小于', empty: '为空', notEmpty: '不为空' }

// 节点量好尺寸后才能按内容缩放；加载是异步的，所以每次载入图时重新适应一次
const { fitView, getSelectedNodes, onNodesInitialized } = useVueFlow('wf-canvas')
let needFit = false
onNodesInitialized(() => {
  if (!needFit) return
  needFit = false
  fitView({ padding: 0.12, maxZoom: 1 })
})

const nodes = ref([])
const edges = ref([])
const selectedId = ref('')
const revision = ref(0)
const savedJson = ref('')
const saving = ref(false)
const running = ref(false)
const error = ref('')
const message = ref('你好')
const inputValues = reactive({})
const result = ref(null)
const issues = ref(null)

// 键盘选中节点（Tab 到节点后按回车）也要打开右侧设置
watch(() => getSelectedNodes.value[0]?.id, id => { if (id) selectedId.value = id })

const definition = computed(() => toDefinition(nodes.value, edges.value))
const dirty = computed(() => JSON.stringify(definition.value) !== savedJson.value)
const stateText = computed(() => (dirty.value ? '有改动未保存' : `已保存 · 修订 ${revision.value}`))
const selected = computed(() => nodes.value.find(n => n.id === selectedId.value))
const ranIds = computed(() => new Set((result.value?.path || []).map(s => s.nodeId)))
const badIds = computed(() => new Set((issues.value || []).map(i => i.nodeId).filter(Boolean)))
const declaredInputs = computed(() => nodes.value.find(n => n.data.type === 'START')?.data.config.inputs?.filter(i => i.name) || [])
const variables = computed(() => [
  { field: 'message', label: '问题' },
  ...declaredInputs.value.map(i => ({ field: `inputs.${i.name}`, label: i.name }))
])

function summary(data) {
  if (data.type === 'REPLY') return data.config.text || '（还没写内容）'
  if (data.type === 'BRANCH') return `${data.config.cases?.length || 0} 个条件`
  if (data.type === 'START') return `${data.config.inputs?.length || 0} 个输入变量`
  return '返回回复'
}

function portLabel(type, port) {
  if (type !== 'BRANCH') return '下一步'
  return port === 'default' ? '其他情况' : port
}

function startId() {
  return nodes.value.find(n => n.data.type === 'START')?.id || 'start'
}

function freeName(prefix, used) {
  let i = 1
  while (used.includes(`${prefix}${i}`)) i += 1
  return `${prefix}${i}`
}

function addNode(type) {
  const id = freeName(type.toLowerCase(), nodes.value.map(n => n.id))
  const config = type === 'REPLY' ? { text: '' }
    : type === 'BRANCH' ? { cases: [{ port: 'case1', left: { from: startId(), field: 'message' }, op: 'contains', right: '' }] }
      : {}
  const offset = nodes.value.length * 24
  nodes.value.push(flowNode(id, type, config, { x: 200 + offset, y: 80 + offset }))
  selectedId.value = id
}

function removeSelected() {
  const id = selectedId.value
  edges.value = edges.value.filter(e => e.source !== id && e.target !== id)
  nodes.value = nodes.value.filter(n => n.id !== id)
  selectedId.value = ''
}

function addInput() {
  const config = selected.value.data.config
  config.inputs ||= []
  config.inputs.push({ name: freeName('var', config.inputs.map(i => i.name)), type: 'string', required: false })
}

function addCase() {
  const cases = selected.value.data.config.cases
  cases.push({ port: freeName('case', cases.map(c => c.port)), left: { from: startId(), field: 'message' }, op: 'contains', right: '' })
}

function removeCase(i) {
  const [gone] = selected.value.data.config.cases.splice(i, 1)
  edges.value = edges.value.filter(e => !(e.source === selectedId.value && e.sourceHandle === gone.port))
}

function renamePort(c, event) {
  const name = event.target.value.trim()
  const taken = selected.value.data.config.cases.some(x => x !== c && x.port === name)
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(name) || name === 'default' || taken) {
    error.value = '出口名只能用字母、数字、下划线和横线，不能重复，不能叫 default。'
    event.target.value = c.port
    return
  }
  error.value = ''
  const id = selectedId.value
  edges.value = edges.value.map(e => (e.source === id && e.sourceHandle === c.port ? edgeOf(id, name, e.target) : e))
  c.port = name
}

function targetOf(id, port) {
  return edges.value.find(e => e.source === id && e.sourceHandle === port)?.target || ''
}

function targetsFor(id) {
  return nodes.value.filter(n => n.id !== id && n.data.type !== 'START')
}

function setTarget(source, port, target) {
  const rest = edges.value.filter(e => !(e.source === source && e.sourceHandle === port))
  edges.value = target ? [...rest, edgeOf(source, port, target)] : rest
}

function onConnect(c) {
  if (c.source && c.target && c.source !== c.target) setTarget(c.source, c.sourceHandle || 'next', c.target)
}

function show(def) {
  const flow = fromDefinition(def)
  nodes.value = flow.nodes
  edges.value = flow.edges
  selectedId.value = ''
  result.value = null
  issues.value = null
  needFit = true
}

async function load() {
  if (savedJson.value && dirty.value && !window.confirm('当前改动还没保存，确定丢弃吗？')) return
  error.value = ''
  const res = await http.get('/api/workflow-lab/draft')
  if (!res.success) {
    error.value = res.message || '加载失败'
    return
  }
  revision.value = res.data.revision
  show(res.data.definition || SAMPLE_DEFINITION)
  savedJson.value = res.data.definition ? JSON.stringify(definition.value) : ''
}

async function save() {
  saving.value = true
  error.value = ''
  const body = JSON.stringify(definition.value)
  const res = await http.put('/api/workflow-lab/draft', { revision: revision.value, definition: JSON.parse(body) })
  saving.value = false
  if (!res.success) {
    error.value = res.message || '保存失败，改动还在页面上。'
    return
  }
  revision.value = res.data.revision
  savedJson.value = body
}

async function validate() {
  error.value = ''
  const res = await http.post('/api/workflow-lab/validate', { definition: definition.value })
  if (res.success) issues.value = res.data
  else error.value = res.message || '校验失败'
}

async function run() {
  error.value = ''
  result.value = null
  const inputs = {}
  for (const input of declaredInputs.value) {
    const value = inputValues[input.name]
    if (value === undefined || value === '') continue
    inputs[input.name] = input.type === 'boolean' ? value === 'true' : input.type === 'number' ? Number(value) : String(value)
  }
  running.value = true
  const res = await http.post('/api/workflow-lab/run', { definition: definition.value, message: message.value, inputs })
  running.value = false
  if (res.success) {
    result.value = res.data
    issues.value = null
  } else {
    error.value = res.message || '运行失败'
    await validate()
    error.value = res.message || '运行失败'
  }
}

function warnUnsaved(event) {
  if (savedJson.value && dirty.value) event.preventDefault()
}

onMounted(() => {
  window.addEventListener('beforeunload', warnUnsaved)
  load()
})
onUnmounted(() => window.removeEventListener('beforeunload', warnUnsaved))
</script>

<style scoped>
.wf { display: flex; flex-direction: column; flex: 1; inline-size: 100%; min-inline-size: 0; block-size: 100dvh; background: var(--bg-primary); color: var(--text-primary); }
.wf-top { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; padding: 12px 18px; border-bottom: 1px solid var(--border-color); background: var(--bg-secondary); }
.wf-top h1 { margin: 0; font-size: 16px; display: flex; align-items: center; gap: 8px; }
.wf-tag { font-size: 11px; font-weight: 500; padding: 2px 8px; border-radius: 999px; background: rgba(245, 158, 11, .16); color: var(--accent-amber); }
.wf-back { color: var(--text-secondary); text-decoration: none; font-size: 13px; }
.wf-state { margin: 0; font-size: 12px; color: var(--text-muted); }
.wf-actions { margin-inline-start: auto; display: flex; gap: 8px; }
.wf-error { margin: 0; padding: 8px 18px; font-size: 13px; background: rgba(244, 63, 94, .14); color: var(--accent-rose); }
.wf-body { flex: 1; min-height: 0; display: grid; grid-template-columns: 180px minmax(0, 1fr) 320px; }
.wf-palette { display: flex; flex-direction: column; gap: 8px; padding: 14px; border-inline-end: 1px solid var(--border-color); overflow: auto; }
.wf-palette h2, .wf-card h2 { margin: 0; font-size: 13px; }
.wf-canvas { min-height: 0; min-width: 0; }
.wf-side { display: flex; flex-direction: column; gap: 12px; padding: 14px 14px 96px; border-inline-start: 1px solid var(--border-color); overflow: auto; }
@media (width < 900px) {
  .wf { block-size: auto; min-block-size: 100dvh; }
  .wf-body { grid-template-columns: 1fr; grid-template-rows: auto 60vh auto; }
  .wf-palette { flex-direction: row; flex-wrap: wrap; border-inline-end: 0; }
}
.wf-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; cursor: pointer; }
.wf-btn:hover { border-color: var(--border-hover); }
.wf-btn.primary { background: var(--accent-blue); border-color: transparent; color: #fff; }
.wf-btn:disabled { opacity: .6; cursor: not-allowed; }
.wf-btn:focus-visible, .wf-link:focus-visible, .wf-back:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wf-link { border: 0; background: none; padding: 2px 0; color: var(--accent-blue); font-size: 12px; cursor: pointer; }
.wf-link.danger { color: var(--accent-rose); align-self: flex-start; }
.wf-hint { margin: 0; font-size: 12px; line-height: 1.6; color: var(--text-muted); }
.wf-card { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-panel); }
.wf-card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.wf code { font-size: 11px; color: var(--text-muted); }
.wf-row { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); min-width: 0; }
.wf-row legend { font-size: 12px; color: var(--text-secondary); padding: 0 4px; }
.wf-field, .wf-row label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-secondary); }
.wf-row label.wf-check { flex-direction: row; align-items: center; }
.wf-side input:not([type="checkbox"]), .wf-side select, .wf-side textarea { padding: 7px 9px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; min-width: 0; }
.wf-side textarea { resize: vertical; }
.wf-reply { margin: 0; font-size: 14px; white-space: pre-wrap; }
.wf-path { margin: 0; padding-inline-start: 18px; font-size: 12.5px; line-height: 1.8; }
.wf-path small { display: block; color: var(--text-muted); }
.wf-ok { margin: 0; font-size: 13px; color: var(--accent-emerald); }

.wf-node { width: 200px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-secondary); color: var(--text-primary); box-shadow: 0 6px 18px rgba(0, 0, 0, .18); font-size: 12.5px; }
.wf-node.selected { outline: 2px solid var(--accent-blue); }
.wf-node.ran { border-color: var(--accent-emerald); box-shadow: 0 0 0 2px rgba(16, 185, 129, .35); }
.wf-node.bad { border-color: var(--accent-rose); }
.wf-node-head { display: flex; align-items: center; gap: 6px; padding: 8px 10px; font-weight: 600; border-bottom: 1px solid var(--border-color); }
.wf-flag { margin-inline-start: auto; font-size: 11px; font-weight: 500; color: var(--text-muted); }
.wf-node-sub { margin: 0; padding: 7px 10px; color: var(--text-muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.wf-port { position: relative; padding: 4px 12px; text-align: end; font-size: 11.5px; color: var(--text-secondary); }
.wf-node :deep(.vue-flow__handle) { width: 11px; height: 11px; background: var(--accent-blue); border: 2px solid var(--bg-secondary); }
.wf-canvas :deep(.vue-flow__controls-button) { background: var(--bg-panel); border-bottom: 1px solid var(--border-color); color: var(--text-primary); }
.wf-canvas :deep(.vue-flow__controls-button svg) { fill: currentColor; }
</style>
