<template>
  <div class="modal-backdrop" :class="{ open }" @click.self="close">
    <div class="modal-dialog lcd-dialog" role="dialog" aria-label="纠错">
      <div class="modal-header">
        <h3>纠错这轮回答</h3>
        <button type="button" class="btn-modal-close" :disabled="busy" @click="close"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div v-if="loading" class="modal-body lcd-empty"><i class="fa-solid fa-spinner fa-spin"></i> 加载中…</div>

      <div v-else-if="ctx && done" class="modal-body lcd-done">
        <i class="fa-solid" :class="done.status === 'APPLIED' ? 'fa-circle-check is-ok' : 'fa-circle-info'"></i>
        <h4>{{ STATUS_TEXT[done.status] }}</h4>
        <p class="lcd-muted">{{ doneHint }}</p>
        <div v-if="done.status === 'APPLIED'" class="lcd-retest">
          <button type="button" class="btn-secondary" :disabled="busy" @click="retest">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-rotate'"></i> 立即复测
          </button>
          <RetestResult v-if="retestResult" :result="retestResult" />
        </div>
      </div>

      <div v-else-if="ctx" class="modal-body lcd-body">
        <!-- 左：这轮问答和当时的情况 -->
        <section class="lcd-left">
          <div class="lcd-block">
            <span class="lcd-label">用户问题</span>
            <div class="lcd-q">{{ ctx.question }}</div>
          </div>
          <div class="lcd-block">
            <span class="lcd-label">当时的回答<template v-if="ctx.model"> · {{ ctx.model }}</template></span>
            <div class="lcd-reply">{{ ctx.reply }}</div>
          </div>
          <div class="lcd-block">
            <span class="lcd-label">当时的情况</span>
            <dl class="lcd-evidence">
              <dt>知识库</dt>
              <dd>{{ ctx.knowledgeBasesRecorded ? kbSourceText : '未记录（旧日志）' }}</dd>
              <dt>FAQ 直答</dt><dd>{{ ctx.evidence?.faqDirect || '未记录' }}</dd>
              <dt>知识检索</dt><dd>{{ ctx.evidence?.retrieve || '未记录' }}</dd>
              <template v-if="ctx.evidence?.error"><dt>错误</dt><dd class="lcd-bad">{{ ctx.evidence.error }}</dd></template>
            </dl>
          </div>
          <div v-if="ctx.corrections?.length" class="lcd-block">
            <span class="lcd-label">这轮的纠错记录</span>
            <div v-for="c in ctx.corrections" :key="c.id" class="lcd-history">
              <span class="lcd-chip" :class="'is-' + c.status.toLowerCase()">{{ STATUS_TEXT[c.status] }}</span>
              <span>{{ KIND_TEXT[c.kind] }}</span>
              <button v-if="c.status === 'IGNORED'" type="button" class="lcd-link" :disabled="busy" @click="reopen(c)">重新打开</button>
            </div>
          </div>
        </section>

        <!-- 右：处理方式 -->
        <section class="lcd-right">
          <p v-if="activeCorrection" class="lcd-warn">
            <i class="fa-solid fa-circle-info"></i>
            这轮已经{{ STATUS_TEXT[activeCorrection.status] }}（{{ KIND_TEXT[activeCorrection.kind] }}）。
            <template v-if="activeCorrection.status === 'IGNORED'">点左边「重新打开」后可以重新处理。</template>
            <template v-else>到知识库「知识审核 → 日志纠错」里处理。</template>
          </p>
          <template v-else>
            <div class="lcd-seg">
              <button v-for="k in KINDS" :key="k.value" type="button" :class="{ active: kind === k.value }" @click="kind = k.value">
                <i :class="k.icon"></i>{{ k.label }}
              </button>
            </div>

            <label v-if="kind !== 'IGNORE'" class="lcd-field">
              <span>写入知识库</span>
              <select v-model="kbId">
                <option value="" disabled>{{ ctx.knowledgeBases.length ? '请选择' : '没有可写入的自建知识库' }}</option>
                <option v-for="kb in ctx.knowledgeBases" :key="kb.id" :value="kb.id">
                  {{ kb.name }}{{ kb.canManage ? '' : '（需负责人审核）' }}
                </option>
              </select>
            </label>
            <p v-if="kind !== 'IGNORE' && !ctx.knowledgeBasesRecorded" class="lcd-muted lcd-tip">
              这条旧日志没记下当时用的知识库，下拉里是智能体现在绑定的库，请确认写对了库。
            </p>

            <!-- 关联已有 FAQ / 修正答案：选 FAQ -->
            <template v-if="kind === 'LINK_FAQ' || kind === 'FIX_ANSWER'">
              <label v-if="kind === 'LINK_FAQ'" class="lcd-field">
                <span>加为相似问法</span>
                <input v-model="aliasText" maxlength="200">
              </label>
              <div class="lcd-field">
                <span>选择 FAQ</span>
                <div class="lcd-search">
                  <i class="fa-solid fa-magnifying-glass"></i>
                  <input v-model="keyword" placeholder="搜索这个库的 FAQ（不搜就用下面的推荐）" @input="searchLater">
                </div>
              </div>
              <div class="lcd-faqs">
                <div v-if="searching" class="lcd-muted"><i class="fa-solid fa-spinner fa-spin"></i> 搜索中…</div>
                <div v-else-if="!faqOptions.length" class="lcd-muted">没有找到 FAQ，可以换个词搜，或改用「新建 FAQ」。</div>
                <label v-for="f in faqOptions" :key="f.faqId" class="lcd-faq" :class="{ active: faqId === f.faqId }">
                  <input v-model="faqId" type="radio" :value="f.faqId">
                  <div class="lcd-faq-main">
                    <div class="lcd-faq-q">
                      {{ f.question }}
                      <span v-if="f.score != null" class="lcd-score">相似度 {{ f.score.toFixed(2) }}</span>
                      <span v-if="f.hit" class="lcd-score is-hit">当时直答命中</span>
                    </div>
                    <div class="lcd-faq-a">{{ f.answer }}</div>
                  </div>
                </label>
              </div>
            </template>

            <template v-if="kind === 'FIX_ANSWER' && selectedFaq">
              <p class="lcd-muted lcd-tip">
                这条 FAQ 有 {{ selectedFaq.aliasCount ?? 0 }} 个相似问法，改答案后它们一起生效。
              </p>
              <label class="lcd-field lcd-col">
                <span>修正后的答案</span>
                <textarea v-model="answer" rows="5" placeholder="填写正确的完整答案"></textarea>
              </label>
            </template>

            <template v-if="kind === 'NEW_FAQ'">
              <label class="lcd-field"><span>问题</span><input v-model="newQuestion" maxlength="200"></label>
              <label class="lcd-field lcd-col">
                <span>正确答案</span>
                <textarea v-model="answer" rows="5" placeholder="当时的回答只供对照，这里填正确答案"></textarea>
              </label>
              <label class="lcd-field"><span>分类</span><input v-model="category" placeholder="留空用「通用问答」" maxlength="100"></label>
            </template>

            <template v-if="kind === 'IGNORE'">
              <div class="lcd-field">
                <span>原因</span>
                <div class="lcd-radios">
                  <label v-for="r in REASONS" :key="r.value"><input v-model="reason" type="radio" :value="r.value"> {{ r.label }}</label>
                </div>
              </div>
              <label class="lcd-field"><span>备注</span><input v-model="note" maxlength="500" placeholder="可不填"></label>
            </template>
          </template>
        </section>
      </div>

      <div class="modal-footer">
        <template v-if="ctx && !done && !activeCorrection">
          <label v-if="kind !== 'IGNORE' && canManageSelected" class="lcd-apply">
            <input v-model="applyNow" type="checkbox"> 直接生效
          </label>
          <span v-else-if="kind !== 'IGNORE' && kbId" class="lcd-muted lcd-apply">你没有这个库的修改权限，提交后由负责人审核</span>
          <button type="button" class="btn-secondary" :disabled="busy" @click="close">取消</button>
          <button type="button" class="btn-create-agent" :disabled="!canSubmit" @click="submit">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
            <span>{{ submitText }}</span>
          </button>
        </template>
        <button v-else type="button" class="btn-secondary" :disabled="busy" @click="close">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, defineComponent, h, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'

const props = defineProps({
  open: { type: Boolean, default: false },
  agentId: { type: String, default: '' },
  conversationId: { type: String, default: '' },
  messageId: { type: String, default: '' }
})
const emit = defineEmits(['close', 'changed'])
const { showToast } = useToast()

const KINDS = [
  { value: 'LINK_FAQ', label: '关联已有 FAQ', icon: 'fa-solid fa-link' },
  { value: 'NEW_FAQ', label: '新建 FAQ', icon: 'fa-solid fa-plus' },
  { value: 'FIX_ANSWER', label: '修正答案', icon: 'fa-solid fa-pen' },
  { value: 'IGNORE', label: '无需处理', icon: 'fa-solid fa-ban' }
]
const KIND_TEXT = { LINK_FAQ: '关联已有 FAQ', NEW_FAQ: '新建 FAQ', FIX_ANSWER: '修正答案', IGNORE: '无需处理' }
const STATUS_TEXT = { PENDING: '待审核', APPLIED: '已生效', REJECTED: '已驳回', IGNORED: '已忽略', REVERTED: '已撤销', REOPENED: '已重新打开' }
const REASONS = [
  { value: 'CHITCHAT', label: '闲聊' },
  { value: 'NOISE', label: '噪声 / 误触' },
  { value: 'IRRELEVANT', label: '和业务无关' },
  { value: 'OTHER', label: '其他' }
]

const loading = ref(false)
const busy = ref(false)
const ctx = ref(null)
const done = ref(null)
const retestResult = ref(null)
const kind = ref('LINK_FAQ')
const kbId = ref('')
const faqId = ref('')
const aliasText = ref('')
const newQuestion = ref('')
const answer = ref('')
const category = ref('')
const reason = ref('CHITCHAT')
const note = ref('')
const applyNow = ref(true)
const keyword = ref('')
const searchResults = ref(null)
const searching = ref(false)
const faqDetail = ref(null)
let searchTimer = null

const activeCorrection = computed(() => (ctx.value?.corrections || []).find(c => ['PENDING', 'APPLIED', 'IGNORED'].includes(c.status)))
const canManageSelected = computed(() => !!ctx.value?.knowledgeBases?.find(k => k.id === kbId.value)?.canManage)
const kbSourceText = computed(() => {
  const names = (ctx.value?.knowledgeBases || []).map(k => k.name).join('、') || '无可见的自建库'
  const src = { override: '本次请求指定', draft: '调试草稿', agent: '智能体绑定' }[ctx.value?.evidence?.knowledgeBaseSource] || ''
  return src ? `${names}（${src}）` : names
})
const faqOptions = computed(() => {
  if (searchResults.value) return searchResults.value
  const list = []
  const hit = ctx.value?.hitFaq
  if (hit && hit.knowledgeBaseId === kbId.value) list.push({ ...hit, hit: true })
  for (const s of ctx.value?.suggestions || []) {
    if (s.knowledgeBaseId === kbId.value && !list.some(x => x.faqId === s.faqId)) list.push(s)
  }
  return list
})
const selectedFaq = computed(() => faqDetail.value && faqDetail.value.id === faqId.value
  ? { aliasCount: (faqDetail.value.aliases || []).length } : null)
const submitText = computed(() => kind.value === 'IGNORE' ? '标记无需处理'
  : (canManageSelected.value && applyNow.value ? '保存并生效' : '提交审核'))
const canSubmit = computed(() => {
  if (busy.value) return false
  if (kind.value === 'IGNORE') return !!reason.value
  if (!kbId.value) return false
  if (kind.value === 'LINK_FAQ') return !!faqId.value && aliasText.value.trim().length >= 2
  if (kind.value === 'FIX_ANSWER') return !!faqId.value && !!answer.value.trim()
  return !!newQuestion.value.trim() && !!answer.value.trim()
})
const doneHint = computed(() => {
  const d = done.value
  if (!d) return ''
  if (d.status === 'IGNORED') return '这轮问答标记为无需处理，以后可以在这里重新打开。'
  if (d.status === 'PENDING') return '已提交，知识库负责人在「知识审核 → 日志纠错」里审核后才生效。'
  return { LINK_FAQ: `已把「${d.aliasText}」加为相似问法。`, NEW_FAQ: '已新建 FAQ。', FIX_ANSWER: '已更新 FAQ 的答案。' }[d.kind] || ''
})

async function load() {
  loading.value = true
  done.value = null
  retestResult.value = null
  searchResults.value = null
  keyword.value = ''
  const res = await http.get(`/api/agents/${encodeURIComponent(props.agentId)}/logs/${encodeURIComponent(props.conversationId)}/messages/${encodeURIComponent(props.messageId)}/correction-context`)
  loading.value = false
  if (!res.success) {
    showToast(res.message || '加载失败', 'error')
    emit('close')
    return
  }
  const c = res.data
  ctx.value = c
  kind.value = c.defaultKind || 'LINK_FAQ'
  const kbs = c.knowledgeBases || []
  kbId.value = c.hitFaq?.knowledgeBaseId || (c.knowledgeBasesRecorded && kbs.length === 1 ? kbs[0].id : '')
  aliasText.value = c.question || ''
  newQuestion.value = c.question || ''
  answer.value = ''
  category.value = ''
  note.value = ''
  reason.value = 'CHITCHAT'
  applyNow.value = true
  faqId.value = c.hitFaq?.faqId || (kind.value === 'LINK_FAQ' ? (c.suggestions || []).find(s => s.knowledgeBaseId === kbId.value)?.faqId || '' : '')
}

watch(() => props.open, v => { if (v) load() })
watch(kbId, () => {
  searchResults.value = null
  keyword.value = ''
  if (!faqOptions.value.some(f => f.faqId === faqId.value)) faqId.value = ''
})
watch(faqId, async (id) => {
  faqDetail.value = null
  if (!id || !kbId.value) return
  const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kbId.value)}/faqs/${encodeURIComponent(id)}`)
  if (res.success && faqId.value === id) {
    faqDetail.value = res.data
    if (kind.value === 'FIX_ANSWER' && !answer.value.trim()) answer.value = res.data.answer || ''
  }
})
watch(kind, k => {
  if (k === 'FIX_ANSWER' && faqDetail.value && !answer.value.trim()) answer.value = faqDetail.value.answer || ''
  if (k === 'NEW_FAQ' && faqDetail.value && answer.value === faqDetail.value.answer) answer.value = ''
})

function searchLater() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(search, 300)
}

async function search() {
  const kw = keyword.value.trim()
  if (!kw || !kbId.value) {
    searchResults.value = null
    return
  }
  searching.value = true
  const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kbId.value)}/faqs`, { keyword: kw, page: 1, size: 8 })
  searching.value = false
  searchResults.value = res.success
    ? (res.data?.records || []).map(f => ({ faqId: f.id, question: f.question, answer: f.answer, knowledgeBaseId: kbId.value }))
    : []
}

async function submit() {
  busy.value = true
  const body = { kind: kind.value, note: note.value || null, applyNow: applyNow.value }
  if (kind.value === 'IGNORE') {
    body.reason = reason.value
  } else {
    body.knowledgeBaseId = kbId.value
    if (kind.value === 'LINK_FAQ') Object.assign(body, { faqId: faqId.value, aliasText: aliasText.value.trim() })
    if (kind.value === 'FIX_ANSWER') Object.assign(body, { faqId: faqId.value, answer: answer.value.trim() })
    if (kind.value === 'NEW_FAQ') Object.assign(body, { question: newQuestion.value.trim(), answer: answer.value.trim(), category: category.value.trim() || null })
  }
  const res = await http.post(`/api/agents/${encodeURIComponent(props.agentId)}/logs/${encodeURIComponent(props.conversationId)}/messages/${encodeURIComponent(props.messageId)}/corrections`, body)
  busy.value = false
  if (!res.success) {
    showToast(res.message || '提交失败', 'error', 6000)
    return
  }
  done.value = res.data
  emit('changed')
}

async function retest() {
  busy.value = true
  const res = await http.post(`/api/corrections/${encodeURIComponent(done.value.id)}/retest`)
  busy.value = false
  if (!res.success) {
    showToast(res.message || '复测失败', 'error')
    return
  }
  retestResult.value = res.data
}

async function reopen(c) {
  busy.value = true
  const res = await http.post(`/api/corrections/${encodeURIComponent(c.id)}/reopen`)
  busy.value = false
  if (!res.success) {
    showToast(res.message || '操作失败', 'error')
    return
  }
  emit('changed')
  await load()
}

function close() {
  if (!busy.value) emit('close')
}

/** 复测结果：命中哪条 FAQ、是不是纠错的那条 */
const RetestResult = defineComponent({
  props: { result: { type: Object, required: true } },
  setup(p) {
    return () => {
      const r = p.result
      const head = r.hit
        ? (r.targetHit ? '命中纠错的 FAQ' : '命中了另一条 FAQ')
        : '没有直答命中'
      const cls = r.hit && r.targetHit ? 'is-ok' : 'is-warn'
      const lines = []
      if (r.hit) lines.push(h('div', `「${r.faqQuestion}」 · ${r.method === 'exact' ? '问题相同' : '相似度 ' + Number(r.similarity).toFixed(2)}`))
      else lines.push(h('div', r.reason || ''))
      if (!r.directEnabled) lines.push(h('div', { class: 'lcd-muted' }, '提示：这个智能体没有打开 FAQ 直答，线上仍由模型检索后回答。'))
      return h('div', { class: ['lcd-result', cls] }, [h('strong', head), ...lines])
    }
  }
})
</script>

<style scoped>
.lcd-dialog { width: min(980px, 96vw); max-width: 96vw; }
.lcd-empty { padding: 48px 0; text-align: center; color: var(--text-muted); }
.lcd-body { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: 20px; max-height: 68vh; overflow: auto; }
.lcd-left, .lcd-right { min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.lcd-left { padding-right: 20px; border-right: 1px solid var(--border-color); }
.lcd-block { display: flex; flex-direction: column; gap: 6px; }
.lcd-label { font-size: 12px; color: var(--text-muted); }
.lcd-q { font-size: 14px; font-weight: 600; color: var(--text-primary); line-height: 1.6; }
.lcd-reply { max-height: 180px; overflow: auto; padding: 10px 12px; font-size: 13px; line-height: 1.6; white-space: pre-wrap; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 10px; }
.lcd-evidence { display: grid; grid-template-columns: 64px 1fr; gap: 4px 10px; margin: 0; font-size: 12.5px; }
.lcd-evidence dt { color: var(--text-muted); }
.lcd-evidence dd { margin: 0; color: var(--text-secondary); word-break: break-word; }
.lcd-history { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text-secondary); }
.lcd-chip { padding: 0 8px; font-size: 11px; line-height: 18px; border-radius: 9px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); }
.lcd-chip.is-applied { color: var(--accent-emerald); border-color: transparent; background: rgba(16, 185, 129, 0.12); }
.lcd-chip.is-pending { color: var(--accent-blue); border-color: transparent; background: rgba(59, 130, 246, 0.12); }
.lcd-seg { display: flex; flex-wrap: wrap; gap: 2px; padding: 3px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); align-self: flex-start; }
.lcd-seg button { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; font: inherit; font-size: 13px; color: var(--text-secondary); background: transparent; border: none; border-radius: 8px; cursor: pointer; }
.lcd-seg button.active { color: var(--text-primary); font-weight: 600; background: var(--bg-card); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.lcd-field { display: flex; align-items: center; gap: 10px; font-size: 13px; }
.lcd-field > span { flex: none; width: 84px; color: var(--text-muted); }
.lcd-field.lcd-col { align-items: flex-start; }
.lcd-field input, .lcd-field select, .lcd-field textarea { flex: 1; min-width: 0; padding: 6px 10px; font: inherit; font-size: 13px; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; }
.lcd-field textarea { resize: vertical; line-height: 1.6; }
.lcd-search { flex: 1; display: flex; align-items: center; gap: 6px; padding: 0 10px; background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; color: var(--text-muted); }
.lcd-search input { flex: 1; border: none !important; background: transparent !important; padding: 6px 0 !important; }
.lcd-search input:focus { outline: none; }
.lcd-faqs { display: flex; flex-direction: column; gap: 6px; max-height: 240px; overflow: auto; }
.lcd-faq { display: flex; gap: 8px; padding: 8px 10px; border: 1px solid var(--border-color); border-radius: 10px; cursor: pointer; background: var(--bg-card); }
.lcd-faq.active { border-color: var(--brand, var(--accent-blue)); }
.lcd-faq-main { min-width: 0; flex: 1; }
.lcd-faq-q { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.lcd-faq-a { margin-top: 2px; font-size: 12px; line-height: 1.5; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
.lcd-score { margin-left: 6px; padding: 0 6px; font-size: 11px; font-weight: 500; border-radius: 8px; color: var(--text-muted); background: var(--bg-input); }
.lcd-score.is-hit { color: var(--accent-amber, #d97706); background: rgba(217, 119, 6, 0.12); }
.lcd-radios { display: flex; flex-wrap: wrap; gap: 6px 16px; }
.lcd-radios label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.lcd-muted { font-size: 12px; color: var(--text-muted); }
.lcd-tip { margin: -4px 0 0 94px; }
.lcd-warn { margin: 0; padding: 10px 12px; font-size: 13px; line-height: 1.6; color: var(--text-secondary); background: var(--bg-input); border-radius: 10px; }
.lcd-bad { color: var(--accent-rose, #f43f5e) !important; }
.lcd-link { padding: 0; font: inherit; font-size: 12px; color: var(--brand-text, var(--accent-blue)); background: none; border: none; cursor: pointer; }
.lcd-apply { margin-right: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-secondary); }
.lcd-done { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 28px 0; text-align: center; }
.lcd-done > i { font-size: 32px; color: var(--accent-blue); }
.lcd-done > i.is-ok { color: var(--accent-emerald); }
.lcd-done h4 { margin: 0; font-size: 16px; color: var(--text-primary); }
.lcd-retest { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 6px; width: min(520px, 100%); }
:deep(.lcd-result) { width: 100%; display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; font-size: 13px; text-align: left; color: var(--text-secondary); background: var(--bg-input); border-radius: 10px; border-left: 3px solid var(--accent-amber, #d97706); }
:deep(.lcd-result.is-ok) { border-left-color: var(--accent-emerald); }
:deep(.lcd-result strong) { color: var(--text-primary); }
@media (max-width: 860px) { .lcd-body { grid-template-columns: 1fr; } .lcd-left { padding-right: 0; border-right: none; } }
</style>
