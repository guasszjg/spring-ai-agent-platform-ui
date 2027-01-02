<template>
  <aside class="td" :style="{ inlineSize: width + 'px' }" aria-labelledby="td-title" @keydown.esc="emit('close')">
    <div class="td-grip" role="separator" aria-orientation="vertical" :aria-label="$t('m5158')" tabindex="0"
         :aria-valuenow="width" :aria-valuemin="MIN" :aria-valuemax="MAX"
         @pointerdown="startResize" @keydown.left.prevent="resize(width + 20)" @keydown.right.prevent="resize(width - 20)"></div>

    <header class="td-head">
      <h2 id="td-title"><i class="fa-solid fa-comments" aria-hidden="true"></i> {{ $t('m5159') }}</h2>
      <label class="td-switch" :title="$t('m5160')">
        <input v-model="tracing" type="checkbox" role="switch">
        <span aria-hidden="true"></span>
        {{ $t('m5039') }}
      </label>
      <button type="button" class="td-icon" :title="$t('m5161')" :aria-label="$t('m5162')" :disabled="!turns.length" @click="reset"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i></button>
      <button type="button" class="td-icon" :title="$t('m0381')" :aria-label="$t('m5163')" @click="emit('close')"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </header>

    <div ref="scroller" class="td-messages" aria-live="polite">
      <div v-if="!turns.length" class="td-empty">
        <span><i class="fa-regular fa-comment-dots" aria-hidden="true"></i></span>
        <p>{{ $t('m5164') }}</p>
        <p class="td-muted">{{ $t('m5165') }}</p>
      </div>
      <template v-for="(turn, i) in turns" :key="i">
        <div class="td-user">
          <div class="td-meta">
            <button type="button" class="td-copy" :title="turn.copied ? $t('m0007') : $t('m5166')" :aria-label="$t('m5166')" @click="copyQuestion(turn)">
              <i :class="turn.copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'" aria-hidden="true"></i>
            </button>
            <time :datetime="turn.askedAt.toISOString()" :title="turn.askedAt.toLocaleString()">{{ clock(turn.askedAt) }}</time>
          </div>
          <p>{{ turn.question }}</p>
        </div>
        <div class="td-bot">
          <div v-if="turn.pending && turn.partial" class="td-partial" v-html="renderMarkdown(turn.partial)"></div>
          <p v-else-if="turn.pending" class="td-typing" role="status"><i></i><i></i><i></i><span class="td-sr">{{ $t('m0192') }}</span></p>
          <p v-else-if="turn.error" class="td-error">{{ turn.error }}</p>
          <WorkflowRunResult v-else :result="turn.result" :elapsed="turn.elapsed" :collapsed="i < turns.length - 1" :at="turn.answeredAt" :trace="tracing && turn.trace?.steps.length ? turn.trace : null" @focus="id => emit('focus', id)" @choose="choose" />
          <p v-if="turn.error && turn.answeredAt" class="td-meta"><time :datetime="turn.answeredAt.toISOString()" :title="turn.answeredAt.toLocaleString()">{{ clock(turn.answeredAt) }}</time></p>
          <template v-if="tracing">
            <WorkflowTracePanel v-if="turn.error && turn.trace?.steps.length" class="td-trace" :trace="turn.trace" @focus="id => emit('focus', id)" />
            <p v-else-if="turn.result && !turn.trace" class="td-notrace">{{ $t('m5167') }}</p>
          </template>
        </div>
      </template>
    </div>

    <form class="td-composer" @submit.prevent="send">
      <details v-if="declaredInputs.length || hasTools" class="td-options">
        <summary>{{ $t('m5168') }}</summary>
        <label v-for="input in declaredInputs" :key="input.name" class="td-field">
          <span>{{ input.name }}{{ input.required ? $t('m5169') : '' }}</span>
          <select v-if="input.type === 'boolean'" v-model="values[input.name]">
            <option value="">{{ $t('m5170') }}</option>
            <option value="true">{{ $t('m0903') }}</option>
            <option value="false">{{ $t('m0904') }}</option>
          </select>
          <input v-else v-model="values[input.name]" :type="input.type === 'number' ? 'number' : 'text'" step="any" autocomplete="off">
        </label>
        <label v-if="hasTools" class="td-check"><input v-model="realTools" type="checkbox"> {{ $t('m5171') }}</label>
      </details>
      <div class="td-box">
        <label class="td-sr" for="td-message">{{ $t('m0293') }}</label>
        <textarea id="td-message" ref="box" v-model="draft" rows="1" maxlength="4000" :placeholder="$t('m5172')" enterkeyhint="send" @keydown.enter="onEnter"></textarea>
        <button type="submit" class="td-send" :disabled="running || !draft.trim()" :aria-label="$t('m0639')"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></button>
      </div>
    </form>
  </aside>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { renderMarkdown } from '../utils/markdown'
import { copyToClipboard } from '../utils/clipboard'
import { clock } from '../utils/clock'
import WorkflowRunResult from './WorkflowRunResult.vue'
import WorkflowTracePanel from './WorkflowTracePanel.vue'

const props = defineProps({
  workflowId: { type: String, required: true },
  definition: { type: Function, required: true },
  declaredInputs: { type: Array, default: () => [] },
  hasTools: Boolean
})
const emit = defineEmits(['close', 'result', 'focus', 'failed'])

const MIN = 340
const MAX = 760
const width = ref(Math.min(MAX, Math.max(MIN, Number(localStorage.getItem('workflowTestWidth')) || 440)))
function resize(value) {
  width.value = Math.min(MAX, Math.max(MIN, Math.round(value)))
  localStorage.setItem('workflowTestWidth', String(width.value))
}
function startResize(event) {
  const grip = event.currentTarget
  const right = grip.parentElement.getBoundingClientRect().right
  grip.setPointerCapture(event.pointerId)
  const move = e => resize(right - e.clientX)
  grip.addEventListener('pointermove', move)
  grip.addEventListener('lostpointercapture', () => grip.removeEventListener('pointermove', move), { once: true })
}

// 同一个会话号才能接着上一轮读会话变量
const newSession = () => `debug-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const session = ref(newSession())
const turns = ref([])
const draft = ref('')
const values = reactive({})
const realTools = ref(false)
// 调用链分析默认关，记住上次的选择
const tracing = ref(localStorage.getItem('workflowTestTrace') === '1')
watch(tracing, on => localStorage.setItem('workflowTestTrace', on ? '1' : '0'))
const scroller = ref(null)
const box = ref(null)
let controller = null
// 关掉抽屉时停止生成
onUnmounted(() => controller?.abort())
const running = computed(() => turns.value.some(t => t.pending))

function inputs() {
  const out = {}
  for (const input of props.declaredInputs) {
    const value = values[input.name]
    if (value === undefined || value === '') continue
    out[input.name] = input.type === 'boolean' ? value === 'true' : input.type === 'number' ? Number(value) : String(value)
  }
  return out
}

const toBottom = () => nextTick(() => { if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight })

async function copyQuestion(turn) {
  turn.copied = await copyToClipboard(turn.question)
  setTimeout(() => { turn.copied = false }, 1500)
}

function choose(label) {
  draft.value = label
  send()
}

function onEnter(event) {
  // 中文输入法选词时的回车不发送
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  send()
}

async function send() {
  const question = draft.value.trim()
  if (!question || running.value) return
  const history = turns.value.filter(t => t.result).slice(-10)
    .flatMap(t => [{ role: 'user', content: t.question }, { role: 'assistant', content: t.result.reply || '' }])
  const turn = reactive({ question, pending: true, partial: '', result: null, error: '', elapsed: 0, trace: null, askedAt: new Date(), answeredAt: null, copied: false })
  turns.value.push(turn)
  draft.value = ''
  emit('result', null)
  toBottom()
  const current = session.value
  const began = performance.now()
  let done = null
  let failure = ''
  controller = new AbortController()
  const res = await http.stream(`/api/workflows/${props.workflowId}/debug-runs/stream`, {
    definition: props.definition(), message: question, inputs: inputs(), realTools: realTools.value, session: current, history, trace: tracing.value
  }, {
    signal: controller.signal,
    onEvent(event, data) {
      if (event === 'delta') {
        turn.partial += data.text
        toBottom()
      } else if (event === 'step') addStep(turn, data)
      else if (event === 'trace') turn.trace = data
      else if (event === 'done') done = data
      else if (event === 'error') failure = data.message
    }
  })
  // 等回答时点了清空，这次结果就不要了
  if (current !== session.value) return
  turn.pending = false
  turn.elapsed = performance.now() - began
  turn.answeredAt = new Date()
  if (done) {
    turn.result = done
    emit('result', done)
  } else {
    turn.error = failure || res.message || t('m5173')
    emit('failed')
  }
  toBottom()
}

// 运行中收到的步骤先记下（同一步开始和结束各推一次），等结束再显示，避免发送时闪一下链路
function addStep(turn, step) {
  turn.trace ||= { steps: [] }
  const at = turn.trace.steps.findIndex(s => s.id === step.id)
  if (at < 0) turn.trace.steps.push(step)
  else turn.trace.steps[at] = step
}

function reset() {
  controller?.abort()
  session.value = newSession()
  turns.value = []
  emit('result', null)
  box.value?.focus()
}

onMounted(() => box.value?.focus())

// 单步调试要用同一份变量、会话和开关
defineExpose({
  inputs,
  session,
  realTools,
  lastQuestion: () => turns.value.at(-1)?.question || '',
  focus: () => box.value?.focus()
})
</script>

<style scoped>
.td { position: relative; display: flex; flex-direction: column; min-block-size: 0; min-inline-size: 0; max-inline-size: 100%; border-inline-start: 1px solid var(--border-color); background: var(--bg-secondary); box-shadow: -12px 0 32px rgb(15 23 42 / .08); }
.td-grip { position: absolute; inset-block: 0; inset-inline-start: -4px; inline-size: 8px; cursor: col-resize; touch-action: none; z-index: 2; }
.td-grip:hover, .td-grip:focus-visible, .td-grip:active { background: color-mix(in srgb, var(--accent-blue) 45%, transparent); outline: 0; }
.td-head { display: flex; align-items: center; gap: 4px; padding: 10px 12px 10px 16px; border-block-end: 1px solid var(--border-color); }
.td-head h2 { display: flex; align-items: center; gap: 8px; margin: 0; margin-inline-end: auto; font-size: 14px; color: var(--text-primary); }
.td-head h2 i { color: var(--accent-blue); }
.td-switch { display: inline-flex; align-items: center; gap: 6px; margin-inline-end: 6px; font-size: 12px; color: var(--text-secondary); cursor: pointer; white-space: nowrap; }
.td-switch input { position: absolute; opacity: 0; pointer-events: none; }
.td-switch span { position: relative; inline-size: 30px; block-size: 17px; border-radius: 999px; background: color-mix(in srgb, var(--text-muted) 40%, transparent); transition: background .2s; }
.td-switch span::after { content: ''; position: absolute; inset-block-start: 2px; inset-inline-start: 2px; inline-size: 13px; block-size: 13px; border-radius: 50%; background: #fff; transition: translate .2s; }
.td-switch input:checked + span { background: var(--accent-blue); }
.td-switch input:checked + span::after { translate: 13px 0; }
.td-switch input:focus-visible + span { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.td-trace { margin-block-start: 10px; }
.td-notrace { margin: 8px 0 0; font-size: 12px; color: var(--text-muted); }
.td-icon { display: grid; place-items: center; inline-size: 30px; block-size: 30px; border: 0; border-radius: var(--radius-sm); background: none; color: var(--text-secondary); cursor: pointer; }
.td-icon:hover:not(:disabled) { background: var(--bg-input); color: var(--text-primary); }
.td-icon:disabled { opacity: .35; cursor: default; }
.td-messages { flex: 1; min-block-size: 0; overflow: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 14px; padding: 16px; }
.td-empty { margin: auto; max-inline-size: 260px; text-align: center; color: var(--text-secondary); font-size: 13px; }
.td-empty span { display: inline-grid; place-items: center; inline-size: 48px; block-size: 48px; border-radius: 14px; font-size: 20px; color: var(--accent-blue); background: color-mix(in srgb, var(--accent-blue) 12%, transparent); }
.td-empty p { margin: 10px 0 0; }
.td-muted { color: var(--text-muted); font-size: 12px; }
.td-user { display: flex; justify-content: flex-end; align-items: flex-end; gap: 8px; }
.td-user .td-meta { flex: none; gap: 6px; padding-block-end: 2px; }
.td-copy { display: grid; place-items: center; inline-size: 24px; block-size: 24px; border-radius: 6px; }
.td-meta .td-copy:hover { background: color-mix(in srgb, var(--accent-blue) 12%, transparent); }
.td-user p { max-inline-size: 85%; margin: 0; padding: 9px 13px; border-radius: 14px 14px 4px 14px; background: var(--accent-blue); color: #fff; font-size: 13.5px; white-space: pre-wrap; overflow-wrap: anywhere; }
.td-bot { min-inline-size: 0; }
.td-meta { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.td-meta button { padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.td-meta button:hover { color: var(--accent-blue); }
p.td-meta { margin-block-start: 4px; }
.td-error { margin: 0; padding: 9px 13px; border-radius: var(--radius-md); background: color-mix(in srgb, var(--accent-rose) 12%, transparent); color: var(--accent-rose); font-size: 13px; }
.td-partial { padding: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-input); font-size: 13.5px; line-height: 1.7; color: var(--text-primary); overflow-wrap: anywhere; }
.td-partial :deep(p) { margin: 0 0 8px; }
.td-partial :deep(> :last-child) { margin-block-end: 0; }
.td-partial :deep(ul), .td-partial :deep(ol) { margin: 4px 0 8px; padding-inline-start: 20px; }
.td-typing { display: inline-flex; gap: 4px; margin: 0; padding: 12px 14px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-input); }
.td-typing i { inline-size: 6px; block-size: 6px; border-radius: 50%; background: var(--text-muted); animation: td-blink 1.2s infinite ease-in-out; }
.td-typing i:nth-child(2) { animation-delay: .15s; }
.td-typing i:nth-child(3) { animation-delay: .3s; }
@keyframes td-blink { 0%, 60%, 100% { opacity: .25; } 30% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .td-typing i { animation: none; } }
.td-composer { display: flex; flex-direction: column; gap: 8px; padding: 10px 14px 14px; border-block-start: 1px solid var(--border-color); }
.td-options summary { cursor: pointer; font-size: 12px; color: var(--text-secondary); }
.td-options[open] { max-block-size: 220px; overflow: auto; }
.td-field { display: flex; flex-direction: column; gap: 4px; margin-block-start: 8px; font-size: 12px; color: var(--text-secondary); }
.td-field input, .td-field select { padding: 6px 9px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; }
.td-check { display: flex; align-items: center; gap: 6px; margin-block-start: 8px; font-size: 12px; color: var(--text-secondary); }
.td-box { display: flex; align-items: flex-end; gap: 8px; padding: 6px 6px 6px 12px; border: 1px solid var(--border-color); border-radius: 14px; background: var(--bg-input); }
.td-box:focus-within { border-color: var(--accent-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 18%, transparent); }
.td-box textarea { flex: 1; min-inline-size: 0; max-block-size: 120px; field-sizing: content; resize: none; padding: 6px 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font: inherit; font-size: 13.5px; }
.td-send { display: grid; place-items: center; inline-size: 34px; block-size: 34px; border: 0; border-radius: 10px; background: var(--accent-blue); color: #fff; cursor: pointer; }
.td-send:disabled { opacity: .4; cursor: default; }
.td button:focus-visible, .td summary:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.td-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
