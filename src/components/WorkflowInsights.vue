<template>
  <div class="wi">
    <div v-if="stats.total" class="wi-grid">
      <section class="logs-table-card wi-card">
        <h3>满意度 <span>分享链接和开放接口里的点赞点踩</span></h3>
        <div v-if="rated" class="wi-rate">
          <div class="wi-score">{{ Math.round(stats.up / rated * 100) }}<small>%</small></div>
          <div class="wi-rate-bar" role="img" :aria-label="`好评 ${stats.up} 条，差评 ${stats.down} 条`">
            <span :style="{ flexGrow: stats.up }" class="up"></span><span :style="{ flexGrow: stats.down }" class="down"></span>
          </div>
          <p><i class="fa-regular fa-thumbs-up" aria-hidden="true"></i> {{ stats.up }} <i class="fa-regular fa-thumbs-down" aria-hidden="true"></i> {{ stats.down }}</p>
        </div>
        <p v-else class="wi-empty">还没有人评价</p>
      </section>
      <section class="logs-table-card wi-card">
        <h3>来源和版本</h3>
        <table class="logs-table">
          <thead><tr><th scope="col">分类</th><th scope="col">次数</th><th scope="col">出错</th><th scope="col">平均耗时</th></tr></thead>
          <tbody>
            <tr v-for="g in groups" :key="g.label"><td>{{ g.label }}</td><td class="num">{{ g.total }}</td><td class="num" :class="{ bad: g.failed }">{{ g.failed }}</td><td class="num">{{ seconds(g.avgMs) }}</td></tr>
          </tbody>
        </table>
      </section>
      <section class="logs-table-card wi-card">
        <h3>问得最多 <span>红色是出错或被点踩的次数</span></h3>
        <ol class="wi-list">
          <li v-for="q in stats.questions" :key="q.message"><span :title="q.message">{{ q.message }}</span><em v-if="q.bad">{{ q.bad }}</em><b>{{ q.total }}</b></li>
        </ol>
      </section>
      <section class="logs-table-card wi-card">
        <h3>最近差评</h3>
        <ul class="wi-list">
          <li v-for="c in stats.complaints" :key="c.id">
            <button type="button" @click="$emit('open', c.id)"><span>{{ c.message }}</span><small>{{ c.feedbackNote || '没写原因' }}</small></button>
          </li>
        </ul>
        <p v-if="!stats.complaints.length" class="wi-empty">没有差评</p>
      </section>
    </div>

    <section class="logs-table-card wi-card">
      <div class="wi-head">
        <h3>告警 <span>{{ alert?.enabled ? '已开启，每分钟检查一次' : '未开启' }}</span></h3>
        <button type="button" class="wi-btn" :disabled="!alert" @click="openSettings"><i class="fa-solid fa-gear" aria-hidden="true"></i> 设置</button>
      </div>
      <ul v-if="alert?.events.length" class="wi-events">
        <li v-for="(e, i) in alert.events" :key="i"><span class="wi-kind">{{ KINDS[e.kind] || e.kind }}</span><span>{{ e.message }}</span><time>{{ String(e.at).replace('T', ' ').slice(0, 16) }}</time></li>
      </ul>
      <p v-else class="wi-empty">没有告警记录</p>
    </section>

    <dialog ref="dialog" class="wi-dialog" aria-labelledby="wi-alert-title" closedby="any">
      <form @submit.prevent="save">
        <h2 id="wi-alert-title">告警设置</h2>
        <label class="wi-switch"><input v-model="form.enabled" type="checkbox"> 开启告警（工作流上线时才检查）</label>
        <div class="wi-fields">
          <label>出错率超过（%）<input v-model.number="form.errorRate" type="number" min="1" max="100" required></label>
          <label>95% 耗时超过（秒）<input v-model.number="form.slowSeconds" type="number" min="1" max="600" required></label>
          <label>节点连续出错（次）<input v-model.number="form.nodeErrors" type="number" min="1" max="100" required></label>
        </div>
        <p class="wi-hint">出错率和耗时看最近 10 分钟，至少 5 次调用。知识库或模型失效也会报。同一类 30 分钟报一次。</p>
        <label class="wi-wide">群机器人地址（可不填）
          <input v-model.trim="form.webhook" type="url" autocomplete="off" :placeholder="alert?.hasWebhook ? '已保存，留空不改' : '飞书、钉钉、企业微信的机器人地址'">
        </label>
        <label v-if="alert?.hasWebhook" class="wi-switch"><input v-model="form.clearWebhook" type="checkbox"> 删掉已保存的地址</label>
        <p v-if="formError" class="wi-error" role="alert">{{ formError }}</p>
        <div class="wi-actions">
          <button type="button" class="wi-btn" @click="dialog.close()">取消</button>
          <button type="submit" class="wi-btn primary" :disabled="saving">保存</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { http } from '../api/http'

const props = defineProps({
  workflowId: { type: String, required: true },
  stats: { type: Object, required: true },
  channels: { type: Object, required: true }
})
defineEmits(['open'])

const KINDS = { ERROR_RATE: '出错率', SLOW: '变慢', NODE: '节点出错', DEPENDENCY: '依赖失效' }
const alert = ref(null)
const dialog = ref(null)
const form = reactive({ enabled: false, errorRate: 20, slowSeconds: 10, nodeErrors: 5, webhook: '', clearWebhook: false })
const formError = ref('')
const saving = ref(false)

const rated = computed(() => (props.stats.up || 0) + (props.stats.down || 0))
const groups = computed(() => [
  ...(props.stats.channels || []).map(g => ({ ...g, label: props.channels[g.key] || g.key })),
  ...(props.stats.versions || []).map(g => ({ ...g, label: g.key === '-' ? '无版本' : `版本 v${g.key}` }))
])
const seconds = ms => ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} 秒`

async function load() {
  const res = await http.get(`/api/workflows/${props.workflowId}/alerts`)
  if (res.success) alert.value = res.data
}

function openSettings() {
  const a = alert.value
  Object.assign(form, { enabled: a.enabled, errorRate: a.errorRate, slowSeconds: a.slowSeconds, nodeErrors: a.nodeErrors, webhook: '', clearWebhook: false })
  formError.value = ''
  dialog.value.showModal()
}

async function save() {
  saving.value = true
  const res = await http.put(`/api/workflows/${props.workflowId}/alerts`, { ...form })
  saving.value = false
  if (!res.success) {
    formError.value = res.message || '保存失败'
    return
  }
  alert.value = res.data
  dialog.value.close()
}

onMounted(load)
</script>

<style scoped>
.wi { display: flex; flex-direction: column; gap: 16px; }
.wi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 16px; }
.wi-card { padding: 0 0 8px; margin: 0; min-width: 0; }
.wi h3 { margin: 0; padding: 16px 18px 12px; font-size: 14px; color: var(--text-primary); }
.wi h3 span { margin-left: 6px; font-size: 12px; font-weight: 400; color: var(--text-muted); }
.wi-head { display: flex; align-items: center; justify-content: space-between; padding-right: 18px; }
.wi-empty { margin: 0; padding: 14px 18px 18px; font-size: 13px; color: var(--text-muted); }
.wi-rate { display: flex; flex-direction: column; gap: 10px; padding: 0 18px 12px; }
.wi-score { font-size: 34px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.wi-score small { margin-left: 2px; font-size: 16px; color: var(--text-muted); }
.wi-rate-bar { display: flex; gap: 2px; height: 10px; overflow: hidden; border-radius: 999px; }
.wi-rate-bar .up { background: var(--accent-emerald); }
.wi-rate-bar .down { background: var(--accent-rose); }
.wi-rate p { margin: 0; font-size: 13px; color: var(--text-secondary); }
.wi-rate p i + i, .wi-rate p .fa-thumbs-down { margin-left: 14px; }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.num.bad { color: var(--accent-rose); }
.wi-list { margin: 0; padding: 0 18px 8px; list-style: none; }
.wi-list li { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-top: 1px solid var(--border-color); font-size: 13px; }
.wi-list li > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wi-list em { padding: 0 7px; border-radius: 999px; background: color-mix(in srgb, var(--accent-rose) 16%, transparent); color: var(--accent-rose); font-style: normal; font-size: 11.5px; }
.wi-list b { min-width: 28px; text-align: right; font-variant-numeric: tabular-nums; }
.wi-list button { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; border: 0; padding: 0; background: none; color: var(--text-primary); text-align: left; font-size: 13px; cursor: pointer; }
.wi-list button span, .wi-list button small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.wi-list button small { color: var(--text-muted); }
.wi-events { margin: 0; padding: 0 18px 8px; list-style: none; }
.wi-events li { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--border-color); font-size: 13px; }
.wi-events time { margin-left: auto; color: var(--text-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.wi-kind { padding: 1px 8px; border-radius: 999px; background: color-mix(in srgb, var(--accent-amber) 16%, transparent); color: var(--accent-amber); font-size: 12px; }
.wi-btn { border: 1px solid var(--border-color); border-radius: 8px; padding: 6px 14px; background: var(--bg-panel); color: var(--text-primary); font-size: 12.5px; cursor: pointer; }
.wi-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.wi-btn:disabled { opacity: .5; }
.wi-dialog { margin: auto; width: min(620px, 94vw); padding: 0; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-panel); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.wi-dialog::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.wi-dialog form { display: flex; flex-direction: column; gap: 14px; padding: 20px 22px; }
.wi-dialog h2 { margin: 0; font-size: 16px; }
.wi-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
.wi-fields label, .wi-wide { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; color: var(--text-secondary); }
.wi-dialog input:not([type="checkbox"]) { height: 36px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font-size: 13px; }
.wi-switch { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.wi-hint { margin: 0; font-size: 12px; color: var(--text-muted); }
.wi-error { margin: 0; color: var(--accent-rose); font-size: 12.5px; }
.wi-actions { display: flex; justify-content: flex-end; gap: 10px; }
</style>
