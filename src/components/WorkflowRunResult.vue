<template>
  <div class="rr">
    <div class="rr-tabs" role="tablist" :aria-label="$t('m5033')" @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)">
      <button v-for="t in tabs" :key="t.key" type="button" role="tab" :aria-selected="tab === t.key" :tabindex="tab === t.key ? 0 : -1" @click="tab = t.key">
        <i class="fa-solid" :class="t.icon" aria-hidden="true"></i> {{ t.label }}
        <small v-if="t.count">{{ t.count }}</small>
      </button>
    </div>

    <div v-show="tab === 'answer'" class="rr-pane" role="tabpanel" :aria-label="$t('m0742')">
      <div class="rr-answer">
        <div v-if="result.reply" class="rr-md" v-html="html"></div>
        <p v-else class="rr-muted">{{ $t('m5034') }}</p>
        <FaqMediaGallery v-if="result.images?.length || result.videos?.length" :images="result.images" :videos="result.videos" />
        <ReferenceFigures v-if="result.figures?.length" :attachments="result.figures" />
      </div>
      <div v-if="result.options?.length && !collapsed" class="rr-options" role="group" :aria-label="$t('m4887')">
        <button v-for="o in result.options" :key="o" type="button" @click="emit('choose', o)">{{ o }}</button>
      </div>
      <form v-if="result.fields?.length && !collapsed" class="rr-form" @submit.prevent="submitForm">
        <label v-for="f in result.fields" :key="f.name">{{ f.label }}
          <select v-if="f.kind === 'choice'" v-model="filled[f.name]" required>
            <option value="" disabled>{{ $t('m2952') }}</option>
            <option v-for="c in f.choices" :key="c" :value="c">{{ c }}</option>
          </select>
          <input v-else v-model.trim="filled[f.name]" :type="INPUT_TYPES[f.kind] || 'text'" required autocomplete="off">
        </label>
        <div class="rr-form-actions">
          <button type="submit">{{ $t('m5035') }}</button>
          <button type="button" class="ghost" @click="emit('choose', $t('m0175'))">{{ $t('m0175') }}</button>
        </div>
      </form>
      <footer class="rr-foot">
        <button v-if="result.reply" type="button" class="rr-copy" :title="copied ? $t('m0007') : $t('m0628')" :aria-label="$t('m0628')" @click="copy">
          <i :class="copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'" aria-hidden="true"></i>
        </button>
        <time v-if="at" :datetime="at.toISOString()" :title="at.toLocaleString()">{{ clock(at) }}</time>
        <span class="rr-meta" :title="tokens ? $t('m5036', { p0: result.promptTokens, p1: result.completionTokens }) : ''">
          <span>{{ duration(elapsed) }}</span>
          <span v-if="tokens">{{ tokens.toLocaleString() }} token</span>
          <span v-if="result.model" class="rr-model" :title="result.model">{{ result.model }}</span>
        </span>
      </footer>
    </div>

    <div v-if="tab === 'steps'" class="rr-pane rr-path" role="tabpanel" :aria-label="$t('m5037')">
      <ol>
        <li v-for="(step, i) in result.path" :key="i" :class="{ bad: step.port === 'error' }" :style="{ '--tone': NODE_TONES[step.type] || 'var(--text-muted)' }">
          <span class="rr-dot" aria-hidden="true"><i class="fa-solid" :class="NODE_TYPES[step.type]?.icon"></i></span>
          <div class="rr-step">
            <div class="rr-line">
              <button type="button" class="rr-node" :title="$t('m5038')" @click="emit('focus', step.nodeId)">{{ NODE_TYPES[step.type]?.label || step.type }}</button>
              <code>{{ step.nodeId }}</code>
              <span v-if="step.port && step.port !== 'next'" class="rr-port">{{ portLabel(step.type, step.port) }}</span>
              <span class="rr-ms">{{ duration(step.ms) }}</span>
            </div>
            <p v-if="step.detail">{{ step.detail }}</p>
          </div>
        </li>
      </ol>
    </div>

    <div v-if="trace" v-show="tab === 'trace'" class="rr-pane" role="tabpanel" :aria-label="$t('m5039')">
      <WorkflowTracePanel :trace="trace" embedded @focus="id => emit('focus', id)" />
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { computed, reactive, ref, watch } from 'vue'
import WorkflowTracePanel from './WorkflowTracePanel.vue'
import FaqMediaGallery from './FaqMediaGallery.vue'
import ReferenceFigures from './ReferenceFigures.vue'
import { copyToClipboard } from '../utils/clipboard'
import { clock } from '../utils/clock'
import { markdownToPlainText, renderMarkdown } from '../utils/markdown'
import { NODE_TONES, NODE_TYPES, portLabel } from '../utils/workflowGraph'

const props = defineProps({
  result: { type: Object, required: true },
  elapsed: { type: Number, default: 0 },
  collapsed: Boolean,
  at: { type: Date, default: null },
  // 打开了调用链分析时传进来，和执行过程分两个页签
  trace: { type: Object, default: null }
})
const emit = defineEmits(['focus', 'choose'])

// 默认只看回答，想看过程和链路再切过去
const tab = ref('answer')
const tabs = computed(() => [
  { key: 'answer', label: t('m0742'), icon: 'fa-comment-dots' },
  { key: 'steps', label: t('m5037'), icon: 'fa-list-ul', count: props.result.path.length },
  ...(props.trace ? [{ key: 'trace', label: t('m5039'), icon: 'fa-chart-gantt' }] : [])
])
// 关掉调用链分析开关时，停在那个页签上的回到回答
watch(() => props.trace, value => { if (!value && tab.value === 'trace') tab.value = 'answer' })
function step(by) {
  const keys = tabs.value.map(t => t.key)
  tab.value = keys[(keys.indexOf(tab.value) + by + keys.length) % keys.length]
}
const html = computed(() => renderMarkdown(props.result.reply))
const INPUT_TYPES = { number: 'number', phone: 'tel', date: 'date' }
const filled = reactive({})
// 按「名称：值」发回去，和在聊天里手打一样
const submitForm = () => emit('choose', props.result.fields.map(f => `${f.label}：${filled[f.name] ?? ''}`).join('\n'))
const tokens = computed(() => (props.result.promptTokens || 0) + (props.result.completionTokens || 0))
const duration = ms => ms < 1000 ? `${Math.round(ms)} ms` : t('m0757', { p0: (ms / 1000).toFixed(1) })

const copied = ref(false)
async function copy() {
  copied.value = await copyToClipboard(markdownToPlainText(props.result.reply))
  setTimeout(() => { copied.value = false }, 1500)
}
</script>

<style scoped>
.rr { display: flex; flex-direction: column; gap: 10px; min-inline-size: 0; }
.rr-answer { padding: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-input); font-size: 13.5px; line-height: 1.7; overflow-wrap: anywhere; }
.rr-md :deep(p) { margin: 0 0 8px; }
.rr-md :deep(> :last-child) { margin-block-end: 0; }
.rr-md :deep(h1), .rr-md :deep(h2), .rr-md :deep(h3), .rr-md :deep(h4) { margin: 10px 0 6px; font-size: 14px; }
.rr-md :deep(ul), .rr-md :deep(ol) { margin: 4px 0 8px; padding-inline-start: 20px; }
.rr-md :deep(pre) { overflow-x: auto; padding: 10px; border-radius: 8px; background: var(--bg-panel); font-size: 12.5px; }
.rr-md :deep(code) { font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; }
.rr-md :deep(table) { display: block; overflow-x: auto; border-collapse: collapse; }
.rr-md :deep(th), .rr-md :deep(td) { padding: 4px 8px; border: 1px solid var(--border-color); }
.rr-md :deep(a) { color: var(--accent-blue); }
.rr-muted { margin: 0; color: var(--text-muted); }
.rr-options { display: flex; flex-wrap: wrap; gap: 8px; }
.rr-options button { padding: 6px 14px; border: 1px solid color-mix(in srgb, var(--accent-blue) 45%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--accent-blue) 8%, transparent); color: var(--accent-blue); font-size: 13px; cursor: pointer; }
.rr-options button:hover { background: color-mix(in srgb, var(--accent-blue) 16%, transparent); }
.rr-form { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); }
.rr-form label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-secondary); }
.rr-form input, .rr-form select { padding: 7px 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font-size: 13px; }
.rr-form input:user-invalid, .rr-form select:user-invalid { border-color: var(--accent-rose); }
.rr-form-actions { display: flex; gap: 8px; }
.rr-form-actions button { padding: 6px 14px; border: 0; border-radius: var(--radius-sm); background: var(--accent-blue); color: #fff; font-size: 13px; cursor: pointer; }
.rr-form-actions button.ghost { background: none; color: var(--text-secondary); }
.rr-tabs { align-self: flex-start; display: flex; flex-wrap: wrap; gap: 2px; max-inline-size: 100%; padding: 3px; border-radius: 11px; background: color-mix(in srgb, var(--text-muted) 13%, transparent); }
.rr-tabs button { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border: 0; border-radius: 8px; background: none; color: var(--text-secondary); font-size: 12.5px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.rr-tabs button:hover { color: var(--text-primary); }
.rr-tabs button[aria-selected="true"] { background: var(--bg-card); color: var(--accent-blue); box-shadow: 0 1px 4px rgb(15 23 42 / .12); }
.rr-tabs small { padding: 0 6px; border-radius: 999px; font-size: 10.5px; background: color-mix(in srgb, currentColor 14%, transparent); }
.rr-pane { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.rr-foot { display: flex; align-items: center; gap: 10px; padding-inline: 2px; font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.rr-copy { display: grid; place-items: center; inline-size: 24px; block-size: 24px; border: 0; border-radius: 6px; background: none; color: inherit; cursor: pointer; }
.rr-copy:hover { color: var(--accent-blue); background: color-mix(in srgb, var(--accent-blue) 12%, transparent); }
.rr-meta { display: flex; flex-wrap: wrap; justify-content: flex-end; margin-inline-start: auto; min-inline-size: 0; }
.rr-meta > span + span::before { content: '·'; margin-inline: 6px; }
.rr-model { max-inline-size: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rr-path { border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); }
.rr-path ol { list-style: none; margin: 0; padding: 14px 14px 4px; }
.rr-path li { position: relative; display: flex; gap: 10px; padding-block-end: 10px; }
/* 步骤之间的连线 */
.rr-path li:not(:last-child)::before { content: ''; position: absolute; inset-inline-start: 11px; inset-block: 24px 0; inline-size: 2px; background: var(--border-color); }
.rr-dot { flex: none; display: grid; place-items: center; inline-size: 24px; block-size: 24px; border-radius: 7px; font-size: 11px; color: var(--tone); background: color-mix(in srgb, var(--tone) 15%, transparent); }
.rr-step { flex: 1; min-inline-size: 0; }
.rr-line { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-block-size: 24px; font-size: 12.5px; color: var(--text-primary); }
.rr-line code { color: var(--text-muted); font-size: 11.5px; }
.rr-port { padding: 0 7px; border-radius: 999px; font-size: 11px; color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
.rr-ms { margin-inline-start: auto; font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.rr-step p { margin: 2px 0 0; font-size: 12px; color: var(--text-muted); overflow-wrap: anywhere; }
.rr-node { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
.rr-node:hover { color: var(--accent-blue); text-decoration: underline; }
.rr-path li.bad .rr-dot, .rr-path li.bad .rr-node { color: var(--accent-rose); }
.rr button:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
</style>
