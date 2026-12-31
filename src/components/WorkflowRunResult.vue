<template>
  <div class="rr">
    <dl class="rr-stats">
      <div><dt>总耗时</dt><dd>{{ duration(elapsed) }}</dd></div>
      <div v-if="tokens"><dt>token</dt><dd :title="`提问 ${result.promptTokens} · 回答 ${result.completionTokens}`">{{ tokens.toLocaleString() }}</dd></div>
      <div v-if="result.model"><dt>模型</dt><dd class="rr-model" :title="result.model">{{ result.model }}</dd></div>
    </dl>

    <div class="rr-answer">
      <div v-if="result.reply" class="rr-md" v-html="html"></div>
      <p v-else class="rr-muted">没有回复内容。</p>
      <FaqMediaGallery v-if="result.images?.length || result.videos?.length" :images="result.images" :videos="result.videos" />
      <ReferenceFigures v-if="result.figures?.length" :attachments="result.figures" />
    </div>
    <div v-if="result.options?.length && !collapsed" class="rr-options" role="group" aria-label="选项">
      <button v-for="o in result.options" :key="o" type="button" @click="emit('choose', o)">{{ o }}</button>
    </div>
    <form v-if="result.fields?.length && !collapsed" class="rr-form" @submit.prevent="submitForm">
      <label v-for="f in result.fields" :key="f.name">{{ f.label }}
        <select v-if="f.kind === 'choice'" v-model="filled[f.name]" required>
          <option value="" disabled>请选择</option>
          <option v-for="c in f.choices" :key="c" :value="c">{{ c }}</option>
        </select>
        <input v-else v-model.trim="filled[f.name]" :type="INPUT_TYPES[f.kind] || 'text'" required autocomplete="off">
      </label>
      <div class="rr-form-actions">
        <button type="submit">提交</button>
        <button type="button" class="ghost" @click="emit('choose', '取消')">取消</button>
      </div>
    </form>
    <button v-if="result.reply" type="button" class="rr-copy" @click="copy">
      <i :class="copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'" aria-hidden="true"></i> {{ copied ? '已复制' : '复制回答' }}
    </button>

    <details class="rr-path" :open="!collapsed">
      <summary>执行过程 · {{ result.path.length }} 步</summary>
      <ol>
        <li v-for="(step, i) in result.path" :key="i" :class="{ bad: step.port === 'error' }" :style="{ '--tone': NODE_TONES[step.type] || 'var(--text-muted)' }">
          <span class="rr-dot" aria-hidden="true"><i class="fa-solid" :class="NODE_TYPES[step.type]?.icon"></i></span>
          <div class="rr-step">
            <div class="rr-line">
              <button type="button" class="rr-node" title="在画布上定位" @click="emit('focus', step.nodeId)">{{ NODE_TYPES[step.type]?.label || step.type }}</button>
              <code>{{ step.nodeId }}</code>
              <span v-if="step.port && step.port !== 'next'" class="rr-port">{{ portLabel(step.type, step.port) }}</span>
              <span class="rr-ms">{{ duration(step.ms) }}</span>
            </div>
            <p v-if="step.detail">{{ step.detail }}</p>
          </div>
        </li>
      </ol>
    </details>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import FaqMediaGallery from './FaqMediaGallery.vue'
import ReferenceFigures from './ReferenceFigures.vue'
import { copyToClipboard } from '../utils/clipboard'
import { markdownToPlainText, renderMarkdown } from '../utils/markdown'
import { NODE_TONES, NODE_TYPES, portLabel } from '../utils/workflowGraph'

const props = defineProps({
  result: { type: Object, required: true },
  elapsed: { type: Number, default: 0 },
  collapsed: Boolean
})
const emit = defineEmits(['focus', 'choose'])

const html = computed(() => renderMarkdown(props.result.reply))
const INPUT_TYPES = { number: 'number', phone: 'tel', date: 'date' }
const filled = reactive({})
// 按「名称：值」发回去，和在聊天里手打一样
const submitForm = () => emit('choose', props.result.fields.map(f => `${f.label}：${filled[f.name] ?? ''}`).join('\n'))
const tokens = computed(() => (props.result.promptTokens || 0) + (props.result.completionTokens || 0))
const duration = ms => ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} 秒`

const copied = ref(false)
async function copy() {
  copied.value = await copyToClipboard(markdownToPlainText(props.result.reply))
  setTimeout(() => { copied.value = false }, 1500)
}
</script>

<style scoped>
.rr { display: flex; flex-direction: column; gap: 10px; min-inline-size: 0; }
.rr-stats { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; }
.rr-stats div { display: flex; gap: 6px; align-items: baseline; padding: 3px 10px; border-radius: 999px; background: color-mix(in srgb, var(--accent-blue) 10%, transparent); font-size: 12px; min-inline-size: 0; }
.rr-stats dt { color: var(--text-muted); }
.rr-stats dd { margin: 0; color: var(--text-primary); font-weight: 600; font-variant-numeric: tabular-nums; }
.rr-model { max-inline-size: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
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
.rr-copy { align-self: flex-start; border: 0; background: none; padding: 2px 0; color: var(--accent-blue); font-size: 12px; cursor: pointer; }
.rr-path summary { cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--text-secondary); }
.rr-path ol { list-style: none; margin: 10px 0 0; padding: 0; }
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
.rr button:focus-visible, .rr summary:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
</style>
