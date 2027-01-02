<template>
  <div class="tp">
    <header class="tp-hero">
      <div>
        <h2>{{ $t('m5103') }}</h2>
        <p>{{ $t('m5104') }}</p>
      </div>
      <search>
        <label class="tp-sr" for="tp-keyword">{{ $t('m5105') }}</label>
        <input id="tp-keyword" v-model.trim="keyword" type="search" :placeholder="$t('m5105')" autocomplete="off">
      </search>
    </header>

    <div class="tp-pills" role="group" :aria-label="$t('m5106')">
      <button v-for="c in CATEGORIES" :key="c" type="button" :class="{ on: category === c }" :aria-pressed="category === c" @click="category = c">{{ c }}</button>
    </div>

    <p v-if="error" class="tp-error" role="alert">{{ error }}</p>

    <ul v-if="shown.length" class="tp-grid">
      <li v-for="t in shown" :key="t.id" class="tp-card" :style="{ '--tone': iconOf(t.icon).color }">
        <button type="button" class="tp-preview" :aria-label="$t('m5107', { p0: t.name })" @click="openPreview(t)">
          <WorkflowThumbnail :definition="t.definition" />
        </button>
        <div class="tp-body">
          <div class="tp-title">
            <span class="tp-icon"><i class="fa-solid" :class="iconOf(t.icon).icon" aria-hidden="true"></i></span>
            <h3>{{ t.name }}</h3>
          </div>
          <p class="tp-desc">{{ t.description || $t('m4958') }}</p>
          <ul class="tp-tags">
            <li>{{ t.definition.nodes.length }} {{ $t('m0767') }}</li>
            <li v-if="needs(t, 'knowledge')" class="need">{{ $t('m5108') }}</li>
            <li v-if="needs(t, 'tool')" class="need">{{ $t('m5109') }}</li>
            <li v-if="needs(t, 'agent')" class="need">{{ $t('m5110') }}</li>
            <li v-if="needs(t, 'workflow')" class="need">{{ $t('m5111') }}</li>
            <li v-if="t.envs?.length" class="need">{{ $t('m5112') }}</li>
          </ul>
          <div class="tp-foot">
            <button type="button" class="tp-link" @click="openPreview(t)">{{ $t('m2033') }}</button>
            <button v-if="!t.builtin" type="button" class="tp-link danger" @click="remove(t)">{{ $t('m0327') }}</button>
            <button type="button" class="tp-btn primary" @click="openUse(t)">{{ $t('m5113') }}</button>
          </div>
        </div>
      </li>
    </ul>
    <p v-else class="tp-empty">{{ loading ? $t('m0597') : category === '我的模板' ? $t('m5114') : $t('m5115') }}</p>

    <dialog ref="previewDialog" class="tp-drawer" aria-labelledby="tp-preview-title" closedby="any">
      <template v-if="current">
        <header class="tp-drawer-head">
          <h3 id="tp-preview-title">{{ current.name }}</h3>
          <button type="button" class="tp-link" @click="previewDialog.close()">{{ $t('m0381') }}</button>
        </header>
        <div class="tp-drawer-body">
          <p class="tp-desc">{{ current.description }}</p>
          <div class="tp-big"><WorkflowThumbnail :definition="current.definition" detailed /></div>
          <section v-if="current.slots.length" aria-labelledby="tp-need">
            <h4 id="tp-need">{{ $t('m5116') }}</h4>
            <ul class="tp-list"><li v-for="s in current.slots" :key="s.key">{{ s.label }}</li></ul>
          </section>
          <section v-if="current.guide?.length || current.envs?.length" aria-labelledby="tp-guide">
            <h4 id="tp-guide">{{ $t('m5117') }}</h4>
            <ol class="tp-list">
              <li v-for="(g, i) in current.guide" :key="i">{{ g }}</li>
              <li v-if="current.envs?.length && !current.guide?.some(g => g.includes($t('m4898')))">{{ $t('m5118') }}{{ current.envs.join('、') }}</li>
            </ol>
          </section>
          <section aria-labelledby="tp-steps">
            <h4 id="tp-steps">{{ $t('m5119') }}</h4>
            <ol class="tp-list"><li v-for="n in current.definition.nodes" :key="n.id">{{ describe(n) }}</li></ol>
          </section>
        </div>
        <footer class="tp-drawer-foot">
          <button type="button" class="tp-btn primary" @click="openUse(current)">{{ $t('m5120') }}</button>
        </footer>
      </template>
    </dialog>

    <dialog ref="useDialog" class="tp-dialog" aria-labelledby="tp-use-title" closedby="any">
      <form v-if="current" class="tp-form" @submit.prevent="submit">
        <h3 id="tp-use-title">{{ $t('m5121') }}{{ current.name }}」</h3>

        <template v-if="step === 1">
          <fieldset v-for="s in current.slots" :key="s.key">
            <legend>{{ s.label }}</legend>
            <KnowledgePicker v-if="s.kind === 'knowledge'" v-model="values[s.key]" :items="resources.knowledgeBases" :label="s.label" />
            <WorkflowToolPicker v-else-if="s.kind === 'agent'" v-model="values[s.key]" :tools="agentChoices" :by-kind="false" :noun="$t('e009')" icon="fa-robot" :label="s.label" :empty="$t('e013')" />
            <WorkflowToolPicker v-else-if="s.kind === 'workflow'" v-model="values[s.key]" :tools="workflowChoices" :by-kind="false" :noun="$t('e010')" icon="fa-diagram-project" :label="s.label" :empty="$t('e014')" />
            <WorkflowToolPicker v-else v-model="values[s.key]" :tools="resources.tools" :label="s.label" />
          </fieldset>
          <p v-if="current.envs?.length" class="tp-hint">{{ $t('m5122') }}{{ current.envs.join('、') }}</p>
        </template>

        <template v-else>
          <label class="tp-field">{{ $t('m0042') }}<input v-model.trim="name" type="text" maxlength="100" required autocomplete="off"></label>
          <fieldset class="tp-icons">
            <legend>{{ $t('m5017') }}</legend>
            <label v-for="(item, key) in WORKFLOW_ICONS" :key="key" :style="{ '--tone': item.color }" :title="item.label">
              <input v-model="icon" type="radio" name="tp-icon" :value="key" class="tp-sr">
              <span class="tp-icon"><i class="fa-solid" :class="item.icon" aria-hidden="true"></i></span>
              <span class="tp-sr">{{ item.label }}</span>
            </label>
          </fieldset>
        </template>

        <p v-if="useError" class="tp-error" role="alert">{{ useError }}</p>
        <div class="tp-actions">
          <button type="button" class="tp-btn" @click="useDialog.close()">{{ $t('m0175') }}</button>
          <button v-if="step === 2 && current.slots.length" type="button" class="tp-btn" @click="step = 1">{{ $t('m5123') }}</button>
          <button type="submit" class="tp-btn primary" :disabled="busy">{{ step === 1 ? $t('m5124') : busy ? $t('m5125') : $t('m4464') }}</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import WorkflowToolPicker from './WorkflowToolPicker.vue'
import KnowledgePicker from './KnowledgePicker.vue'
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { http } from '../api/http'
import { confirmDialog } from '../composables/useConfirm'
import { useToast } from '../composables/useToast'
import { NODE_TYPES } from '../utils/workflowGraph'
import { iconOf, WORKFLOW_ICONS } from '../utils/workflowIcons'
import WorkflowThumbnail from './WorkflowThumbnail.vue'

const props = defineProps({ active: Boolean })
const router = useRouter()
const { showToast } = useToast()

const CATEGORIES = [t('m0223'), t('m5126'), t('m5127'), t('m5128'), t('m5129'), t('m5130'), t('m5131'), t('m5132'), t('m5133'), t('m5134')]
const templates = ref([])
const category = ref('全部')
const keyword = ref('')
const loading = ref(false)
const error = ref('')
const resources = reactive({ knowledgeBases: [], tools: [], agents: [], workflows: [] })
const agentChoices = computed(() => resources.agents.map(a => ({ name: a.id, label: a.name, description: a.description || t('m4958'), source: a.tag })))
const workflowChoices = computed(() => resources.workflows.map(w => ({
  name: w.id, label: w.name, description: w.description || t('m4958'), source: w.online ? '' : t('m4252'), disabled: !w.online
})))

const shown = computed(() => templates.value.filter(t => {
  if (category.value === '我的模板' ? t.builtin : category.value !== '全部' && t.category !== category.value) return false
  const word = keyword.value.toLowerCase()
  return !word || `${t.name} ${t.description || ''}`.toLowerCase().includes(word)
}))

const needs = (t, kind) => t.slots.some(s => s.kind === kind)

const DOES = {
  get START() { return t('m5135') }, get END() { return t('m5136') }, get BRANCH() { return t('m5137') }, get CLASSIFY() { return t('m5138') }, get EXTRACT() { return t('m5139') },
  get FAQ() { return t('m5140') }, get RETRIEVE() { return t('m5141') }, get LLM() { return t('m5142') }, get TEMPLATE() { return t('m5143') }, get TOOL() { return t('m0739') }, get SET() { return t('m5144') }, get REPLY() { return t('m5145') },
  get REWRITE() { return t('m5146') }, get ENTITY() { return t('m5147') }, get OPTIONS() { return t('m5148') }, get FORM() { return t('m5149') }, get HANDOFF() { return t('m5150') },
  get HTTP() { return t('m5151') }, get LOOP() { return t('m5152') }, get TRANSFORM() { return t('m5153') }, get SUBFLOW() { return t('m5154') }, get AGENT() { return t('m5155') }
}

function describe(n) {
  const extra = n.type === 'REPLY' && n.config?.text ? `：${n.config.text}` : ''
  return `${NODE_TYPES[n.type]?.label || n.type}　${DOES[n.type] || ''}${extra}`
}

async function load() {
  loading.value = true
  error.value = ''
  const [list, res] = await Promise.all([http.get('/api/workflows/templates'), http.get('/api/workflows/resources')])
  loading.value = false
  if (!list.success) error.value = list.message || t('m1570')
  else templates.value = list.data
  if (res.success) Object.assign(resources, res.data)
}

const current = ref(null)
const previewDialog = ref(null)
const useDialog = ref(null)
const step = ref(1)
const values = reactive({})
const name = ref('')
const icon = ref('flow')
const busy = ref(false)
const useError = ref('')

function openPreview(t) {
  current.value = t
  previewDialog.value.showModal()
}

function openUse(t) {
  previewDialog.value.close()
  current.value = t
  for (const key of Object.keys(values)) delete values[key]
  for (const s of t.slots) values[s.key] = s.kind === 'knowledge' ? [] : ''
  step.value = t.slots.length ? 1 : 2
  name.value = t.name
  icon.value = t.icon || 'flow'
  useError.value = ''
  useDialog.value.showModal()
}

async function submit() {
  useError.value = ''
  if (step.value === 1) {
    const missing = current.value.slots.find(s => !values[s.key]?.length)
    if (missing) useError.value = t('m5156', { p0: missing.label })
    else step.value = 2
    return
  }
  busy.value = true
  const res = await http.post(`/api/workflows/templates/${current.value.id}/create`, { name: name.value, icon: icon.value, values: { ...values } })
  busy.value = false
  if (!res.success) {
    useError.value = res.message || t('m4838')
    return
  }
  useDialog.value.close()
  router.push(`/workflows/${res.data.id}`)
}

async function remove(t) {
  if (!(await confirmDialog({ title: t('m0485'), message: t('m5157', { p0: t.name }), confirmText: t('m0327'), tone: 'danger' }))) return
  const res = await http.del(`/api/workflows/templates/${t.id}`)
  if (!res.success) showToast(res.message || t('m0433'), 'error')
  else load()
}

watch(() => props.active, active => { if (active) load() }, { immediate: true })

defineExpose({ load })
</script>

<style scoped>
.tp { display: flex; flex-direction: column; gap: 16px; }
.tp-hero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 22px 24px; border: 1px solid var(--border-color); border-radius: var(--radius-lg); background: radial-gradient(circle at 90% 0%, color-mix(in srgb, #8b5cf6 18%, transparent), transparent 55%), linear-gradient(120deg, color-mix(in srgb, var(--accent-blue) 16%, var(--bg-card)), var(--bg-card) 65%); }
.tp-hero h2 { margin: 0; font-size: 20px; }
.tp-hero p { margin: 4px 0 0; color: var(--text-muted); font-size: 13px; }
.tp input[type="search"], .tp input[type="text"], .tp select { padding: 9px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; }
.tp-hero input { inline-size: min(280px, 70vw); }
.tp-pills { display: flex; flex-wrap: wrap; gap: 8px; }
.tp-pills button { padding: 6px 14px; border: 1px solid var(--border-color); border-radius: 999px; background: var(--bg-card); color: var(--text-secondary); font-size: 12.5px; cursor: pointer; }
.tp-pills button.on { background: var(--accent-blue); border-color: transparent; color: #fff; }
.tp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
.tp-card { display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--border-color); border-radius: var(--radius-lg); background: var(--bg-card); transition: border-color .2s, box-shadow .2s, translate .2s; }
.tp-card:hover, .tp-card:focus-within { border-color: var(--tone); box-shadow: 0 10px 30px -14px var(--tone); translate: 0 -2px; }
.tp-preview { display: block; block-size: 130px; padding: 8px; border: 0; border-block-end: 1px solid var(--border-color); background: radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--text-muted) 25%, transparent) 1px, transparent 0) 0 0 / 14px 14px, color-mix(in srgb, var(--tone) 6%, var(--bg-secondary)); cursor: pointer; }
.tp-body { display: flex; flex: 1; flex-direction: column; gap: 8px; padding: 14px; }
.tp-title { display: flex; align-items: center; gap: 10px; }
.tp-title h3 { margin: 0; font-size: 14.5px; }
.tp-icon { flex: none; display: grid; place-items: center; inline-size: 32px; block-size: 32px; border-radius: 10px; color: var(--tone); background: color-mix(in srgb, var(--tone) 16%, transparent); }
.tp-desc { margin: 0; color: var(--text-muted); font-size: 12.5px; line-height: 1.6; }
.tp-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.tp-tags li { padding: 2px 8px; border-radius: 6px; font-size: 11.5px; background: var(--bg-secondary); color: var(--text-muted); }
.tp-tags li.need { background: rgba(245, 158, 11, .14); color: var(--accent-amber); }
.tp-foot { display: flex; align-items: center; gap: 12px; margin-block-start: auto; }
.tp-foot .tp-btn { margin-inline-start: auto; }
.tp-btn { padding: 7px 16px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; cursor: pointer; }
.tp-btn.primary { background: var(--accent-blue); border-color: transparent; color: #fff; }
.tp-btn:disabled { opacity: .5; cursor: not-allowed; }
.tp-link { border: 0; background: none; padding: 0; font: inherit; font-size: 12.5px; color: var(--accent-blue); cursor: pointer; }
.tp-link.danger { color: var(--accent-rose); }
.tp button:focus-visible, .tp-icons label:has(:focus-visible) { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.tp-empty { margin: 0; padding: 40px; text-align: center; color: var(--text-muted); font-size: 13px; border: 1px dashed var(--border-color); border-radius: var(--radius-md); }
.tp-error { margin: 0; color: var(--accent-rose); font-size: 13px; }
.tp-hint { margin: 0; color: var(--text-muted); font-size: 12px; }
.tp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.tp-dialog, .tp-drawer { padding: 0; border: 1px solid var(--border-color); background: var(--bg-secondary); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.tp-dialog::backdrop, .tp-drawer::backdrop { background: rgba(15, 23, 42, .5); }
.tp-dialog { margin: auto; inline-size: min(480px, 92vw); border-radius: var(--radius-lg); }
.tp-drawer { margin-block: 0; margin-inline: auto 0; block-size: 100dvh; max-block-size: 100dvh; inline-size: min(720px, 94vw); border-block: 0; border-inline-end: 0; }
.tp-drawer[open] { display: flex; flex-direction: column; translate: 0; transition: translate .25s ease; @starting-style { translate: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .tp-drawer[open], .tp-card { transition: none; } }
.tp-drawer-head, .tp-drawer-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 20px; border-block-end: 1px solid var(--border-color); }
.tp-drawer-foot { justify-content: flex-end; border-block-end: 0; border-block-start: 1px solid var(--border-color); }
.tp-drawer-head h3 { margin: 0; font-size: 16px; }
.tp-drawer-body { flex: 1; overflow: auto; padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
.tp-big { flex: none; block-size: 300px; padding: 10px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); }
.tp-drawer-body h4 { margin: 0 0 6px; font-size: 13px; }
.tp-list { margin: 0; padding-inline-start: 20px; font-size: 12.5px; line-height: 1.9; color: var(--text-secondary); }
.tp-form { display: flex; flex-direction: column; gap: 10px; padding: 20px; font-size: 13px; }
.tp-form h3 { margin: 0; font-size: 16px; }
.tp-form fieldset { display: flex; flex-direction: column; gap: 8px; max-block-size: 220px; overflow: auto; margin: 0; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); }
.tp-form select { inline-size: 100%; }
.tp-field { display: flex; flex-direction: column; gap: 6px; }
.tp-check { display: flex; align-items: center; gap: 8px; }
.tp-form .tp-icons { display: grid; grid-template-columns: repeat(6, 1fr); }
.tp-icons label { display: grid; place-items: center; padding: 6px; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.tp-icons label:has(:checked) { border-color: var(--tone); background: color-mix(in srgb, var(--tone) 10%, transparent); }
.tp-actions { display: flex; justify-content: flex-end; gap: 8px; }
</style>
