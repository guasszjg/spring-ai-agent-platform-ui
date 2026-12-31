<template>
  <div class="we">
    <section class="logs-table-card we-card">
      <div class="we-bar">
        <label class="we-inline">跑哪个版本
          <select v-model="target">
            <option value="">当前草稿</option>
            <option v-for="v in versions" :key="v.id" :value="v.id">v{{ v.version }}{{ v.online ? '（线上）' : '' }}</option>
          </select>
        </label>
        <button type="button" class="we-btn primary" :disabled="!!running || !cases.length" @click="start">
          <i class="fa-solid" :class="running ? 'fa-spinner fa-spin' : 'fa-play'" aria-hidden="true"></i>
          {{ running ? '评测中…' : '开始评测' }}
        </button>
        <form class="we-gate" @submit.prevent="saveGate">
          <label class="we-inline"><input v-model="gate.enabled" type="checkbox" @change="saveGate"> 上线门禁</label>
          <label class="we-inline">通过率至少 <input v-model.number="gate.minPassRate" class="we-num" type="number" min="1" max="100" required :disabled="!gate.enabled" @change="saveGate"> %</label>
        </form>
      </div>
      <p class="we-hint">工具和 HTTP 请求用模拟结果。开了门禁：新版本评测不达标就不能上线；回滚到上过线的版本不拦。</p>
      <p v-if="error" class="we-error" role="alert">{{ error }}</p>
    </section>

    <section class="logs-table-card we-card">
      <div class="we-head">
        <h3>评测记录</h3>
      </div>
      <table class="logs-table">
        <thead><tr><th scope="col">时间</th><th scope="col">版本</th><th scope="col">通过</th><th scope="col">状态</th><th scope="col">操作人</th><th scope="col">操作</th></tr></thead>
        <tbody>
          <tr v-if="!runs.length"><td colspan="6" class="we-empty">还没有评测过</td></tr>
          <tr v-for="r in runs.slice(0, 5)" :key="r.id">
            <td>{{ time(r.createdAt) }}</td>
            <td>{{ versionName(r.version) }}</td>
            <td><b :class="rateTone(r)">{{ rate(r) }}%</b> <span class="we-muted">{{ r.passed }}/{{ r.total }}</span></td>
            <td :title="r.error">{{ STATUS[r.status] || r.status }}</td>
            <td>{{ r.createdBy }}</td>
            <td><button type="button" class="we-link" @click="openRun(r)">看结果</button></td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="logs-table-card we-card">
      <div class="we-head">
        <h3>题目 <span class="we-muted">{{ cases.length }} / 200</span></h3>
        <div class="we-actions">
          <label class="we-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input v-model="query" type="search" placeholder="搜题目" aria-label="搜题目"></label>
          <button type="button" class="we-btn" @click="openBulk">批量导入</button>
          <button type="button" class="we-btn primary" @click="edit()"><i class="fa-solid fa-plus" aria-hidden="true"></i> 加题</button>
        </div>
      </div>
      <table class="logs-table">
        <thead><tr><th scope="col">问题</th><th scope="col">怎样算对</th><th scope="col">操作</th></tr></thead>
        <tbody>
          <tr v-if="!paged.length"><td colspan="3" class="we-empty">{{ cases.length ? '没有匹配的题目' : '还没有题目。点「加题」，或在日志详情里点「加入评测」。' }}</td></tr>
          <tr v-for="c in paged" :key="c.id">
            <td><span class="we-clip" :title="c.question">{{ c.question }}</span></td>
            <td><span class="we-clip we-muted" :title="rules(c)">{{ rules(c) }}</span></td>
            <td class="we-ops"><button type="button" class="we-link" @click="edit(c)">编辑</button><button type="button" class="we-link danger" @click="removeCase(c)">删除</button></td>
          </tr>
        </tbody>
      </table>
      <div class="we-pager">
        <span>共 {{ filtered.length }} 条</span>
        <select v-model.number="size" aria-label="每页条数"><option v-for="n in [10, 20, 50]" :key="n" :value="n">{{ n }} 条/页</option></select>
        <button type="button" class="we-btn" :disabled="page <= 1" @click="page--">上一页</button>
        <span>{{ page }} / {{ pages }}</span>
        <button type="button" class="we-btn" :disabled="page >= pages" @click="page++">下一页</button>
      </div>
    </section>

    <dialog ref="caseDialog" class="we-dialog" aria-labelledby="we-case-title" closedby="closerequest">
      <form @submit.prevent="saveCase">
        <h2 id="we-case-title">{{ form.id ? '编辑题目' : '加题' }}</h2>
        <label>问题<input v-model.trim="form.question" type="text" maxlength="1000" required autofocus></label>
        <div class="we-two">
          <label>回答里要有<textarea v-model="form.mustContain" rows="3" maxlength="1000" placeholder="一行一个词"></textarea></label>
          <label>回答里不能有<textarea v-model="form.mustExclude" rows="3" maxlength="1000" placeholder="一行一个词"></textarea></label>
        </div>
        <label>必须走到的节点（可不填）
          <select v-model="form.expectedNode">
            <option value="">不限</option>
            <option v-for="n in nodes" :key="n.id" :value="n.id">{{ n.label }}</option>
          </select>
        </label>
        <label>参考答案（可不填，填了由大模型打分）<textarea v-model="form.referenceAnswer" rows="3" maxlength="2000"></textarea></label>
        <p v-if="formError" class="we-error" role="alert">{{ formError }}</p>
        <div class="we-foot"><button type="button" class="we-btn" @click="caseDialog.close()">取消</button><button type="submit" class="we-btn primary" :disabled="busy">保存</button></div>
      </form>
    </dialog>

    <dialog ref="bulkDialog" class="we-dialog" aria-labelledby="we-bulk-title" closedby="closerequest">
      <form @submit.prevent="saveBulk">
        <h2 id="we-bulk-title">批量导入</h2>
        <label>一行一题：问题 | 要有的词 | 不能有的词
          <textarea v-model="bulk" rows="10" required autofocus placeholder="停车怎么收费 | 免费;小时&#10;星巴克在几楼 | 3 楼 | 不知道"></textarea>
        </label>
        <p class="we-hint">多个词用分号隔开。后两列可以不写。表格里复制过来的制表符分隔也行。</p>
        <p v-if="formError" class="we-error" role="alert">{{ formError }}</p>
        <div class="we-foot"><button type="button" class="we-btn" @click="bulkDialog.close()">取消</button><button type="submit" class="we-btn primary" :disabled="busy">导入</button></div>
      </form>
    </dialog>

    <dialog ref="runDialog" class="we-dialog wide" aria-labelledby="we-run-title" closedby="any">
      <div v-if="detail" class="we-run">
        <header>
          <h2 id="we-run-title">{{ versionName(detail.run.version) }} · 通过 {{ detail.run.passed }}/{{ detail.run.total }}</h2>
          <button type="button" class="we-x" aria-label="关闭" @click="runDialog.close()"><i class="fa-solid fa-xmark"></i></button>
        </header>
        <div class="we-bar tight">
          <label class="we-inline">和哪次比
            <select v-model="baseId" @change="loadBase">
              <option value="">不比较</option>
              <option v-for="r in others" :key="r.id" :value="r.id">{{ time(r.createdAt) }} · {{ versionName(r.version) }} · {{ rate(r) }}%</option>
            </select>
          </label>
          <div class="we-chips" role="group" aria-label="筛选">
            <button v-for="f in filters" :key="f.key" type="button" :class="{ active: show === f.key }" :aria-pressed="show === f.key" @click="show = f.key">{{ f.label }} {{ f.count }}</button>
          </div>
        </div>
        <ul>
          <li v-for="r in shown" :key="r.caseId" :class="{ bad: !r.pass }">
            <div class="we-line">
              <i class="fa-solid" :class="r.pass ? 'fa-circle-check ok' : 'fa-circle-xmark no'" :aria-label="r.pass ? '通过' : '没通过'"></i>
              <b>{{ r.question }}</b>
              <span v-if="change(r)" class="we-tag" :class="change(r)">{{ change(r) === 'better' ? '变好' : '变差' }}</span>
              <span class="we-muted">{{ r.ms }} ms</span>
            </div>
            <p v-if="r.reason" class="we-reason">{{ r.reason }}</p>
            <p class="we-reply">{{ r.reply || '—' }}</p>
            <p v-if="r.path.length" class="we-path">{{ r.path.join(' → ') }}</p>
          </li>
          <li v-if="!shown.length" class="we-empty">没有这类结果</li>
        </ul>
      </div>
    </dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { confirmDialog } from '../composables/useConfirm'

const props = defineProps({
  workflowId: { type: String, required: true },
  versions: { type: Array, default: () => [] },
  nodes: { type: Array, default: () => [] }
})

const STATUS = { RUNNING: '运行中', DONE: '完成', FAILED: '中断' }
const base = `/api/workflows/${props.workflowId}`
const cases = ref([])
const runs = ref([])
const target = ref('')
const gate = reactive({ enabled: false, minPassRate: 90 })
const error = ref('')
const query = ref('')
const page = ref(1)
const size = ref(10)
const busy = ref(false)

const running = computed(() => runs.value.find(r => r.status === 'RUNNING'))
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return q ? cases.value.filter(c => c.question.toLowerCase().includes(q)) : cases.value
})
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / size.value)))
const paged = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([query, size], () => { page.value = 1 })
watch(pages, n => { if (page.value > n) page.value = n })

const time = v => String(v || '').replace('T', ' ').slice(5, 16)
const versionName = v => v == null ? '草稿' : `v${v}`
const rate = r => r.total ? Math.floor(r.passed * 100 / r.total) : 0
const rateTone = r => rate(r) >= gate.minPassRate ? 'ok' : 'no'
function rules(c) {
  const parts = []
  if (c.mustContain) parts.push(`要有 ${c.mustContain.split(/[\n;；]+/).join('、')}`)
  if (c.mustExclude) parts.push(`不能有 ${c.mustExclude.split(/[\n;；]+/).join('、')}`)
  if (c.expectedNode) parts.push(`走到 ${c.expectedNode}`)
  if (c.referenceAnswer) parts.push('对照参考答案')
  return parts.join('；') || '有回答且不出错'
}

let timer = null
async function load() {
  const res = await http.get(`${base}/eval`)
  if (!res.success) {
    error.value = res.message || '加载失败'
    return
  }
  cases.value = res.data.cases
  runs.value = res.data.runs
  clearTimeout(timer)
  if (running.value) timer = setTimeout(load, 2000)
}

async function loadGate() {
  const res = await http.get(`${base}/release-rules`)
  if (res.success) Object.assign(gate, { enabled: res.data.gateEnabled, minPassRate: res.data.minPassRate })
}

async function saveGate() {
  if (!(gate.minPassRate >= 1 && gate.minPassRate <= 100)) return
  const res = await http.put(`${base}/release-rules/gate`, { ...gate })
  error.value = res.success ? '' : res.message || '保存失败'
}

async function start() {
  error.value = ''
  const res = await http.post(`${base}/eval/runs`, { versionId: target.value || null })
  if (!res.success) error.value = res.message || '开始失败'
  await load()
}

const caseDialog = ref(null)
const bulkDialog = ref(null)
const form = reactive({ id: '', question: '', mustContain: '', mustExclude: '', expectedNode: '', referenceAnswer: '' })
const formError = ref('')
const bulk = ref('')

function edit(c) {
  Object.assign(form, { id: c?.id || '', question: c?.question || '', mustContain: c?.mustContain || '', mustExclude: c?.mustExclude || '', expectedNode: c?.expectedNode || '', referenceAnswer: c?.referenceAnswer || '' })
  formError.value = ''
  caseDialog.value.showModal()
}

async function submit(request, dialog) {
  busy.value = true
  const res = await request
  busy.value = false
  if (!res.success) {
    formError.value = res.message || '保存失败'
    return
  }
  dialog.close()
  await load()
}

function saveCase() {
  const { id, ...body } = form
  submit(id ? http.put(`${base}/eval/cases/${id}`, body) : http.post(`${base}/eval/cases`, { cases: [body] }), caseDialog.value)
}

function openBulk() {
  bulk.value = ''
  formError.value = ''
  bulkDialog.value.showModal()
}

function saveBulk() {
  const list = bulk.value.split('\n').map(line => line.split(/\t|\|/).map(s => s.trim()))
    .filter(cols => cols[0])
    .map(([question, mustContain, mustExclude]) => ({ question, mustContain, mustExclude }))
  submit(http.post(`${base}/eval/cases`, { cases: list }), bulkDialog.value)
}

async function removeCase(c) {
  if (!await confirmDialog({ title: '删除题目', message: c.question, confirmText: '删除', tone: 'danger' })) return
  const res = await http.del(`${base}/eval/cases/${c.id}`)
  if (!res.success) error.value = res.message || '删除失败'
  await load()
}

// ---------- 结果和对比 ----------
const runDialog = ref(null)
const detail = ref(null)
const baseline = ref(null)
const baseId = ref('')
const show = ref('all')
const others = computed(() => runs.value.filter(r => r.id !== detail.value?.run.id && r.status === 'DONE'))
const before = computed(() => Object.fromEntries((baseline.value?.results || []).map(r => [r.caseId, r.pass])))
function change(r) {
  const was = before.value[r.caseId]
  if (was === undefined || was === r.pass) return ''
  return r.pass ? 'better' : 'worse'
}
const filters = computed(() => {
  const list = detail.value?.results || []
  const out = [{ key: 'all', label: '全部', count: list.length }, { key: 'bad', label: '没通过', count: list.filter(r => !r.pass).length }]
  if (baseline.value) out.push({ key: 'better', label: '变好', count: list.filter(r => change(r) === 'better').length }, { key: 'worse', label: '变差', count: list.filter(r => change(r) === 'worse').length })
  return out
})
const shown = computed(() => (detail.value?.results || []).filter(r => show.value === 'all' || (show.value === 'bad' ? !r.pass : change(r) === show.value)))

async function openRun(r) {
  const res = await http.get(`${base}/eval/runs/${r.id}`)
  if (!res.success) {
    error.value = res.message || '加载失败'
    return
  }
  detail.value = res.data
  baseline.value = null
  baseId.value = ''
  show.value = 'all'
  runDialog.value.showModal()
}

async function loadBase() {
  show.value = 'all'
  baseline.value = null
  if (!baseId.value) return
  const res = await http.get(`${base}/eval/runs/${baseId.value}`)
  if (res.success) baseline.value = res.data
}

onMounted(() => { load(); loadGate() })
onUnmounted(() => clearTimeout(timer))
</script>

<style scoped>
.we { display: flex; flex-direction: column; gap: 16px; }
.we-card { margin: 0; min-width: 0; }
.we-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 14px 18px 8px; }
.we-bar.tight { padding: 0 20px 12px; border-bottom: 1px solid var(--border-color); }
.we-gate { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-left: auto; }
.we-inline { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-secondary); }
.we select, .we-num, .we-dialog input, .we-dialog textarea { border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; padding: 6px 10px; }
.we-num { width: 72px; }
.we-hint { margin: 0; padding: 0 18px 12px; font-size: 12px; color: var(--text-muted); }
.we-dialog .we-hint { padding: 0; }
.we-error { margin: 0; padding: 0 18px 12px; color: var(--accent-rose); font-size: 13px; }
.we-dialog .we-error { padding: 0; }
.we-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 18px; }
.we-head h3 { margin: 0; font-size: 14px; color: var(--text-primary); }
.we-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.we-search { display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-muted); }
.we-search:focus-within { border-color: var(--accent-blue); }
.we-search input { width: 150px; border: 0; outline: 0; background: transparent; color: var(--text-primary); font-size: 13px; }
.we-btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--border-color); border-radius: 8px; padding: 6px 14px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.we-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.we-btn:disabled { opacity: .5; cursor: not-allowed; }
.we-link { border: 0; background: none; padding: 2px 8px; color: var(--accent-blue); font-size: 12.5px; cursor: pointer; }
.we-link.danger { color: var(--accent-rose); }
.we-ops { white-space: nowrap; }
.we-muted { color: var(--text-muted); font-weight: 400; font-size: 12px; }
.we-clip { display: inline-block; max-width: 380px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: bottom; }
.we-empty { padding: 28px; text-align: center; color: var(--text-muted); font-size: 13px; }
.ok { color: var(--accent-emerald); }
.no { color: var(--accent-rose); }
.we-pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 10px 18px; color: var(--text-muted); font-size: 12.5px; }
.we-pager > span:first-child { margin-right: auto; }
.we-dialog { margin: auto; width: min(600px, 94vw); max-height: 90dvh; padding: 0; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-panel); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.we-dialog.wide { width: min(820px, 94vw); height: min(680px, 90dvh); }
.we-dialog.wide[open] { display: flex; flex-direction: column; }
.we-dialog::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.we-dialog form { display: flex; flex-direction: column; gap: 14px; padding: 20px 22px; }
.we-dialog h2 { margin: 0; font-size: 16px; }
.we-dialog form label { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; color: var(--text-secondary); }
.we-two { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.we-foot { display: flex; justify-content: flex-end; gap: 10px; }
.we-run { display: flex; flex: 1; flex-direction: column; min-height: 0; }
.we-run header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 12px; }
.we-x { width: 30px; height: 30px; border: 0; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.we-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-left: auto; }
.we-chips button { border: 1px solid var(--border-color); border-radius: 999px; padding: 4px 12px; background: transparent; color: var(--text-secondary); font-size: 12px; cursor: pointer; }
.we-chips button.active { border-color: transparent; background: color-mix(in srgb, var(--accent-blue) 16%, transparent); color: var(--accent-blue); }
.we-run ul { flex: 1; min-height: 0; margin: 0; padding: 12px 20px; list-style: none; overflow-y: auto; overscroll-behavior: contain; }
.we-run li { margin-bottom: 10px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 10px; }
.we-run li.bad { border-color: color-mix(in srgb, var(--accent-rose) 40%, transparent); }
.we-line { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.we-line b { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.we-run p { margin: 6px 0 0; font-size: 12.5px; overflow-wrap: anywhere; white-space: pre-wrap; }
.we-reason { color: var(--accent-rose); }
.we-reply { color: var(--text-secondary); max-height: 7.5em; overflow: auto; }
.we-path { color: var(--text-muted); font-size: 11.5px !important; }
.we-tag { padding: 0 8px; border-radius: 999px; font-size: 11px; }
.we-tag.better { background: color-mix(in srgb, var(--accent-emerald) 18%, transparent); color: var(--accent-emerald); }
.we-tag.worse { background: color-mix(in srgb, var(--accent-rose) 16%, transparent); color: var(--accent-rose); }
</style>
