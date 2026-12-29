<template>
  <div class="tlp" :class="{ 'is-dirty': dirty }">
    <div class="tlp-row">
      <div class="tlp-label">
        <span id="tlp-mode-label" class="tlp-title">工具加载</span>
        <i
          class="fa-regular fa-circle-question tlp-help"
          title="全量加载：已启用的工具每次都发给模型（和以前一样）。智能加载：按问题从已启用的工具里挑出相关的，和问题无关时一个都不带，小上下文模型能给知识库留出空间。只是决定发不发工具说明，不会替模型调用工具。"
        ></i>
        <span v-if="dirty" class="tlp-pill" title="只在本页调试生效，点「发布上线」后线上才生效">未发布</span>
        <button v-if="dirty" type="button" class="tlp-link" title="恢复为已发布的设置" @click="$emit('revert')">撤销</button>
      </div>
      <div class="tlp-seg" role="radiogroup" aria-labelledby="tlp-mode-label">
        <button
          v-for="opt in MODES"
          :key="opt.value"
          type="button"
          role="radio"
          class="tlp-seg-btn"
          :class="{ active: model.mode === opt.value }"
          :aria-checked="model.mode === opt.value"
          :title="opt.tip"
          @click="update({ mode: opt.value })"
        >{{ opt.label }}</button>
      </div>
    </div>

    <template v-if="model.mode === 'AUTO'">
      <div class="tlp-summary">
        <span>始终加载 <b>{{ pinnedActive.length }}</b> 个</span>
        <span>按问题最多 <b>{{ model.maxDynamic }}</b> 个</span>
        <span>示例 <b>{{ exampleCount }}</b> 条</span>
        <button type="button" class="tlp-btn" @click="openSettings">
          <i class="fa-solid fa-sliders" aria-hidden="true"></i> 加载设置
        </button>
      </div>
      <p v-for="w in warnings" :key="w" class="tlp-warn" role="status">
        <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> {{ w }}
      </p>
      <form class="tlp-try" @submit.prevent="tryRoute">
        <label for="tlp-try-input" class="tlp-sr">试路由的问题</label>
        <input
          id="tlp-try-input"
          v-model.trim="tryText"
          type="text"
          name="message"
          maxlength="500"
          placeholder="试路由：输入一个问题，看会加载哪些工具"
          enterkeyhint="go"
          autocomplete="off"
        >
        <button type="submit" class="tlp-btn primary" :disabled="!tryText || trying">
          {{ trying ? '计算中…' : '试路由' }}
        </button>
      </form>
      <div v-if="tryResult" class="tlp-result" aria-live="polite">
        <div class="tlp-result-head">
          <b>{{ tryResult.loadedNames?.length ? `本轮加载 ${tryResult.loadedNames.length} 个` : '本轮不加载工具' }}</b>
          <span>工具说明约 {{ tryResult.sentToolTokens }} / {{ tryResult.allToolTokens }} Token</span>
          <span v-if="tryResult.noToolScore">「不需要工具」{{ tryResult.noToolScore }}</span>
          <span v-if="tryResult.routeMs != null">{{ tryResult.routeMs }} ms</span>
        </div>
        <p v-if="tryResult.fallback" class="tlp-warn">{{ tryResult.fallback }}</p>
        <ul class="tlp-list">
          <li v-for="t in tryResult.loadedTools || []" :key="t" class="on">{{ label(t) }}</li>
          <li v-for="t in tryResult.skippedTools || []" :key="t" class="off">{{ label(t) }}</li>
        </ul>
        <p class="tlp-note">用的是本页的草稿设置，会调用一次向量模型；不调用对话模型、不执行工具。本会话状态为空，「先调用过才加载」的工具按未满足显示。</p>
      </div>
      <p v-else-if="tryError" class="tlp-warn" role="alert">{{ tryError }}</p>
    </template>

    <dialog ref="dialogEl" class="tlp-dialog" aria-labelledby="tlp-dialog-title" @click="onBackdrop" @close="settingsOpen = false">
      <form v-if="settingsOpen" method="dialog" class="tlp-dialog-body" @submit.prevent="saveSettings">
        <header class="tlp-dialog-head">
          <h2 id="tlp-dialog-title">工具加载设置</h2>
          <button type="button" class="tlp-close" aria-label="关闭" @click="closeSettings">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </header>
        <div class="tlp-cols">
          <div class="tlp-col">
            <div class="tlp-field">
              <label for="tlp-max">按问题最多加载</label>
              <input id="tlp-max" v-model.number="edit.maxDynamic" type="number" name="maxDynamic" min="0" max="8" step="1" inputmode="numeric" required>
              <small>只算按问题挑的工具，不含始终加载的；不要求凑满。</small>
            </div>
            <fieldset class="tlp-field">
              <legend>始终加载</legend>
              <small>和问题无关也每次都带；只对已启用的工具生效。</small>
              <div class="tlp-checks">
                <label v-for="t in activeTools" :key="t.key" class="tlp-check">
                  <input v-model="edit.pinned" type="checkbox" name="pinned" :value="t.key">
                  <span>{{ t.title }}</span>
                </label>
              </div>
            </fieldset>
            <div class="tlp-field">
              <label for="tlp-notool">不需要工具的说法</label>
              <textarea id="tlp-notool" v-model="edit.noToolText" name="noTool" rows="5" aria-describedby="tlp-notool-help"></textarea>
              <small id="tlp-notool-help">一行一条，写本业务常见的普通咨询（如「会员积分怎么算」）。平台已带寒暄、规则、价格这类通用说法。</small>
            </div>
            <details class="tlp-adv">
              <summary>高级设置</summary>
              <div class="tlp-grid2">
                <div class="tlp-field">
                  <label for="tlp-min">最低相关度</label>
                  <input id="tlp-min" v-model.number="edit.minScore" type="number" name="minScore" min="0" max="1" step="0.01" inputmode="decimal" required>
                </div>
                <div class="tlp-field">
                  <label for="tlp-margin">领先「不需要工具」</label>
                  <input id="tlp-margin" v-model.number="edit.margin" type="number" name="margin" min="0" max="0.5" step="0.01" inputmode="decimal" required>
                </div>
                <div class="tlp-field">
                  <label for="tlp-timeout">向量超时（毫秒）</label>
                  <input id="tlp-timeout" v-model.number="edit.timeoutMs" type="number" name="timeoutMs" min="300" max="20000" step="100" inputmode="numeric" required>
                </div>
              </div>
              <fieldset class="tlp-field">
                <legend>向量服务不可用时</legend>
                <label class="tlp-check"><input v-model="edit.onError" type="radio" name="onError" value="NONE"><span>不带可选工具（推荐）</span></label>
                <label class="tlp-check"><input v-model="edit.onError" type="radio" name="onError" value="ALL"><span>全部带上（上下文不够时先让给知识库）</span></label>
              </fieldset>
              <small>分数是相似度，不是概率。默认值按板卡向量模型校准，换模型后用「试路由」核对。</small>
              <button type="button" class="tlp-link" @click="resetAdvanced">恢复平台默认</button>
            </details>
          </div>
          <div class="tlp-col tlp-tools">
            <p class="tlp-col-title">每个工具</p>
            <p v-if="!activeTools.length" class="tlp-note">还没有启用的工具。</p>
            <section v-for="t in activeTools" :key="t.key" class="tlp-tool" :aria-labelledby="`tlp-t-${t.key}`">
              <h3 :id="`tlp-t-${t.key}`">{{ t.title }} <code>{{ t.key }}</code></h3>
              <label :for="`tlp-ex-${t.key}`">语义示例</label>
              <textarea :id="`tlp-ex-${t.key}`" v-model="edit.examplesText[t.key]" rows="3" :name="`examples-${t.key}`"
                        placeholder="一行一条，写用户会怎么说，建议 3～8 条"></textarea>
              <label :for="`tlp-neg-${t.key}`">易混淆的说法</label>
              <textarea :id="`tlp-neg-${t.key}`" v-model="edit.negativesText[t.key]" rows="2" :name="`negatives-${t.key}`"
                        placeholder="可选。一行一条，像它但不该用它的说法"></textarea>
              <div v-if="activeTools.length > 1" class="tlp-rel">
                <fieldset>
                  <legend>选中时一起加载</legend>
                  <label v-for="o in others(t.key)" :key="o.key" class="tlp-check">
                    <input v-model="edit.requires[t.key]" type="checkbox" :value="o.key"><span>{{ o.title }}</span>
                  </label>
                </fieldset>
                <fieldset>
                  <legend>本会话先调用过才加载</legend>
                  <label v-for="o in others(t.key)" :key="o.key" class="tlp-check">
                    <input v-model="edit.after[t.key]" type="checkbox" :value="o.key"><span>{{ o.title }}</span>
                  </label>
                </fieldset>
              </div>
            </section>
          </div>
        </div>
        <p v-if="editError" class="tlp-warn" role="alert">{{ editError }}</p>
        <footer class="tlp-dialog-foot">
          <button type="button" class="tlp-btn" @click="closeSettings">取消</button>
          <button type="submit" class="tlp-btn primary">应用到草稿</button>
        </footer>
      </form>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { http } from '../api/http'
import { TOOL_LOADING_DEFAULTS, toolKey } from '../utils/toolLoading'

const props = defineProps({
  modelValue: { type: Object, required: true },
  dirty: { type: Boolean, default: false },
  tools: { type: Array, default: () => [] },
  agentId: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue', 'revert'])

const MODES = [
  { value: 'ALL', label: '全量加载', tip: '已启用的工具每次都发给模型' },
  { value: 'AUTO', label: '智能加载', tip: '按问题挑出相关的工具，允许一个都不带' }
]

const model = computed(() => props.modelValue)
const activeTools = computed(() => props.tools
  .filter(t => t.enabled && !t.unavailable)
  .map(t => ({ key: toolKey(t), title: [t.prefix, t.title].filter(Boolean).join(' ') || toolKey(t) })))
const activeKeys = computed(() => new Set(activeTools.value.map(t => t.key)))
const titleOf = computed(() => Object.fromEntries(activeTools.value.map(t => [t.key, t.title])))
const pinnedActive = computed(() => (model.value.pinned || []).filter(k => activeKeys.value.has(k)))
const exampleCount = computed(() => Object.entries(model.value.examples || {})
  .filter(([k]) => activeKeys.value.has(k)).reduce((n, [, v]) => n + (v?.length || 0), 0))

const warnings = computed(() => {
  const out = []
  const m = model.value
  const stale = (m.pinned || []).filter(k => !activeKeys.value.has(k))
  if (stale.length) out.push(`始终加载里有 ${stale.length} 个工具没启用或已移除，不会生效`)
  for (const [k, deps] of Object.entries(m.requires || {})) {
    if (!activeKeys.value.has(k)) continue
    const miss = (deps || []).filter(d => !activeKeys.value.has(d))
    if (miss.length) out.push(`「${titleOf.value[k]}」要一起加载的 ${miss.join('、')} 没启用`)
  }
  for (const [k, deps] of Object.entries(m.after || {})) {
    if (!activeKeys.value.has(k)) continue
    if ((deps || []).length && (deps || []).every(d => !activeKeys.value.has(d))) {
      out.push(`「${titleOf.value[k]}」要求先调用的工具都没启用，它不会被加载`)
    }
  }
  const noExample = activeTools.value.filter(t => !(m.examples?.[t.key]?.length) && !pinnedActive.value.includes(t.key))
  if (noExample.length) out.push(`${noExample.length} 个工具还没有语义示例，只按工具说明判断，容易漏选`)
  return out
})

function update(patch) {
  emit('update:modelValue', { ...props.modelValue, ...patch })
}

function label(s) {
  const name = String(s).split('（')[0]
  const t = titleOf.value[name]
  return t ? s.replace(name, t) : s
}

// ---------- 试路由 ----------
const tryText = ref('')
const trying = ref(false)
const tryResult = ref(null)
const tryError = ref('')

async function tryRoute() {
  if (!tryText.value || !props.agentId) return
  trying.value = true
  tryError.value = ''
  tryResult.value = null
  try {
    const res = await http.post(`/api/agents/${props.agentId}/tool-route/preview`, {
      message: tryText.value,
      enabledTools: props.tools.filter(t => t.enabled).map(t => t.name),
      toolLoading: JSON.stringify(props.modelValue)
    })
    if (res?.success) tryResult.value = res.data
    else tryError.value = res?.message || '试路由失败'
  } catch (e) {
    tryError.value = e?.message || '试路由失败'
  } finally {
    trying.value = false
  }
}

// ---------- 设置弹窗 ----------
const dialogEl = ref(null)
const settingsOpen = ref(false)
const editError = ref('')
const edit = reactive({})

function lines(text) {
  return String(text || '').split('\n').map(s => s.trim()).filter(Boolean)
}

async function openSettings() {
  const m = props.modelValue
  const examplesText = {}
  const negativesText = {}
  const requires = {}
  const after = {}
  for (const t of activeTools.value) {
    examplesText[t.key] = (m.examples?.[t.key] || []).join('\n')
    negativesText[t.key] = (m.negatives?.[t.key] || []).join('\n')
    requires[t.key] = [...(m.requires?.[t.key] || [])]
    after[t.key] = [...(m.after?.[t.key] || [])]
  }
  Object.assign(edit, {
    maxDynamic: m.maxDynamic,
    pinned: [...(m.pinned || [])].filter(k => activeKeys.value.has(k)),
    noToolText: (m.noTool || []).join('\n'),
    minScore: m.minScore,
    margin: m.margin,
    timeoutMs: m.timeoutMs,
    onError: m.onError,
    examplesText,
    negativesText,
    requires,
    after
  })
  editError.value = ''
  settingsOpen.value = true
  await nextTick()
  dialogEl.value?.showModal()
}

function closeSettings() {
  dialogEl.value?.close()
}

function onBackdrop(e) {
  if (e.target === dialogEl.value) closeSettings()
}

function others(key) {
  return activeTools.value.filter(t => t.key !== key)
}

function resetAdvanced() {
  edit.minScore = TOOL_LOADING_DEFAULTS.minScore
  edit.margin = TOOL_LOADING_DEFAULTS.margin
  edit.timeoutMs = TOOL_LOADING_DEFAULTS.timeoutMs
  edit.onError = TOOL_LOADING_DEFAULTS.onError
}

function saveSettings() {
  const examples = {}
  for (const [k, text] of Object.entries(edit.examplesText)) {
    const list = lines(text)
    if (list.length > 12) { editError.value = `「${titleOf.value[k]}」的示例最多 12 条`; return }
    if (list.some(s => s.length > 80)) { editError.value = '每条示例不超过 80 字'; return }
    if (list.length) examples[k] = list
  }
  const negatives = {}
  for (const [k, text] of Object.entries(edit.negativesText)) {
    const list = lines(text)
    if (list.length > 12) { editError.value = `「${titleOf.value[k]}」的易混淆说法最多 12 条`; return }
    if (list.some(s => s.length > 80)) { editError.value = '每条不超过 80 字'; return }
    if (list.length) negatives[k] = list
  }
  const noTool = lines(edit.noToolText)
  if (noTool.length > 40) { editError.value = '不需要工具的说法最多 40 条'; return }
  const clean = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) => v?.length))
  // 只改本页草稿；保留未启用工具的旧设置，重新启用后还在
  const keep = (old, fresh) => ({ ...Object.fromEntries(Object.entries(old || {}).filter(([k]) => !activeKeys.value.has(k))), ...fresh })
  emit('update:modelValue', {
    ...props.modelValue,
    maxDynamic: Math.max(0, Math.min(8, Math.round(Number(edit.maxDynamic) || 0))),
    pinned: [...edit.pinned],
    noTool,
    minScore: Number(edit.minScore),
    margin: Number(edit.margin),
    timeoutMs: Math.round(Number(edit.timeoutMs)),
    onError: edit.onError,
    examples: keep(props.modelValue.examples, examples),
    negatives: keep(props.modelValue.negatives, negatives),
    requires: keep(props.modelValue.requires, clean(edit.requires)),
    after: keep(props.modelValue.after, clean(edit.after))
  })
  closeSettings()
}
</script>

<style scoped>
.tlp { margin: 10px 0 12px; padding: 12px 14px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-input, rgba(148, 163, 184, .06)); display: flex; flex-direction: column; gap: 10px; }
.tlp.is-dirty { border-color: rgba(245, 158, 11, .55); }
.tlp-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.tlp-label { display: flex; align-items: center; gap: 6px; }
.tlp-title { font-size: 13px; font-weight: 600; color: var(--text-primary, inherit); }
.tlp-help { color: var(--text-muted); font-size: 12px; cursor: help; }
.tlp-pill { padding: 1px 8px; border-radius: 999px; font-size: 11px; background: rgba(245, 158, 11, .15); color: #b45309; }
.tlp-link { border: 0; background: none; padding: 0; font-size: 12px; color: var(--accent-blue, #3b82f6); cursor: pointer; }
.tlp-link:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; border-radius: 4px; }
.tlp-seg { display: inline-flex; padding: 2px; border-radius: 9px; background: var(--bg-card, #fff); border: 1px solid var(--border-color); }
.tlp-seg-btn { border: 0; background: transparent; padding: 5px 12px; border-radius: 7px; font-size: 12.5px; color: var(--text-secondary, var(--text-muted)); cursor: pointer; transition: background .15s, color .15s; }
.tlp-seg-btn.active { background: var(--accent-blue, #3b82f6); color: #fff; }
.tlp-seg-btn:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 1px; }
.tlp-summary { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; font-size: 12.5px; color: var(--text-muted); }
.tlp-summary b { color: var(--text-primary, inherit); font-variant-numeric: tabular-nums; }
.tlp-summary .tlp-btn { margin-left: auto; }
.tlp-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); font-size: 12.5px; cursor: pointer; }
.tlp-btn.primary { background: var(--accent-blue, #3b82f6); border-color: transparent; color: #fff; }
.tlp-btn:disabled { opacity: .55; cursor: not-allowed; }
.tlp-btn:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.tlp-warn { margin: 0; font-size: 12px; color: #b45309; line-height: 1.6; }
.tlp-note { margin: 0; font-size: 11.5px; color: var(--text-muted); line-height: 1.6; }
.tlp-try { display: flex; gap: 8px; }
.tlp-try input { flex: 1; min-width: 0; padding: 7px 10px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); }
.tlp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.tlp-result { padding: 10px 12px; border-radius: 10px; background: var(--bg-card, #fff); border: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 6px; }
.tlp-result-head { display: flex; gap: 12px; flex-wrap: wrap; align-items: baseline; font-size: 12px; color: var(--text-muted); }
.tlp-result-head b { font-size: 13px; color: var(--text-primary, inherit); }
.tlp-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: 12px; line-height: 1.5; }
.tlp-list li { padding: 3px 8px; border-radius: 6px; }
.tlp-list li.on { background: rgba(16, 185, 129, .1); color: #047857; }
.tlp-list li.off { color: var(--text-muted); }

.tlp-dialog { width: min(980px, 94vw); max-height: 88vh; padding: 0; border: 0; border-radius: 16px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .28); }
.tlp-dialog::backdrop { background: rgba(15, 23, 42, .45); }
.tlp-dialog-body { display: flex; flex-direction: column; max-height: 88vh; }
.tlp-dialog-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--border-color); }
.tlp-dialog-head h2 { margin: 0; font-size: 15px; }
.tlp-close { border: 0; background: none; color: var(--text-muted); font-size: 16px; cursor: pointer; padding: 4px; border-radius: 6px; }
.tlp-close:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); }
.tlp-cols { display: grid; grid-template-columns: minmax(260px, 1fr) minmax(320px, 1.4fr); gap: 20px; padding: 16px 20px; overflow: auto; }
@media (width < 760px) { .tlp-cols { grid-template-columns: 1fr; } }
.tlp-col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.tlp-col-title { margin: 0; font-size: 13px; font-weight: 600; }
.tlp-field { display: flex; flex-direction: column; gap: 5px; margin: 0; padding: 0; border: 0; min-width: 0; }
.tlp-field > label, .tlp-field legend, .tlp-tool > label, .tlp-rel legend { font-size: 12.5px; font-weight: 600; color: var(--text-secondary, inherit); padding: 0; }
.tlp-field small, .tlp-adv > small { font-size: 11.5px; color: var(--text-muted); line-height: 1.5; }
.tlp-field input[type="number"], .tlp-cols textarea { padding: 7px 10px; border: 1px solid var(--border-color); border-radius: 8px; font: inherit; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.tlp-field input[type="number"] { width: 120px; }
.tlp-field input:user-invalid { border-color: #e11d48; }
.tlp-cols textarea { resize: vertical; min-height: 64px; line-height: 1.5; }
.tlp-checks { display: flex; flex-wrap: wrap; gap: 6px 14px; }
.tlp-check { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; cursor: pointer; }
.tlp-check input { accent-color: var(--accent-blue, #3b82f6); margin: 0; }
.tlp-adv { border-top: 1px dashed var(--border-color); padding-top: 10px; display: flex; flex-direction: column; gap: 10px; }
.tlp-adv summary { cursor: pointer; font-size: 12.5px; color: var(--accent-blue, #3b82f6); }
.tlp-adv[open] { gap: 12px; }
.tlp-grid2 { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; margin-top: 8px; }
.tlp-tools { gap: 12px; }
.tlp-tool { padding: 12px; border: 1px solid var(--border-color); border-radius: 12px; display: flex; flex-direction: column; gap: 6px; }
.tlp-tool h3 { margin: 0; font-size: 13px; display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
.tlp-tool code { font-size: 11px; color: var(--text-muted); font-weight: 400; }
.tlp-rel { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.tlp-rel fieldset { margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.tlp-dialog-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--border-color); }
.tlp-dialog .tlp-warn { padding: 0 20px; }
</style>
