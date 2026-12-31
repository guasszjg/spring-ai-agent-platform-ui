<template>
  <section class="wa">
    <header class="wa-head">
      <div>
        <h3>开放服务 API</h3>
        <p>让你的系统用接口调用这个工作流。</p>
      </div>
      <div class="wa-actions">
        <RouterLink class="wa-btn" to="/dashboard?tab=security&sec=docs"><i class="fa-solid fa-book-open-reader" aria-hidden="true"></i> 接入文档</RouterLink>
        <RouterLink class="wa-btn primary" to="/dashboard?tab=security&sec=keys"><i class="fa-solid fa-key" aria-hidden="true"></i> 签发凭证</RouterLink>
      </div>
    </header>

    <p v-if="!online" class="wa-warn" role="status"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> 工作流还没上线，调用会返回 409。</p>

    <dl class="wa-facts">
      <div>
        <dt>接口地址</dt>
        <dd><code>{{ base }}</code><button type="button" aria-label="复制接口地址" title="复制" @click="copy(base)"><i class="fa-regular fa-copy" aria-hidden="true"></i></button></dd>
      </div>
      <div>
        <dt>工作流编号</dt>
        <dd><code>{{ workflowId }}</code><button type="button" aria-label="复制工作流编号" title="复制" @click="copy(workflowId)"><i class="fa-regular fa-copy" aria-hidden="true"></i></button></dd>
      </div>
    </dl>

    <ol class="wa-steps">
      <li>签发凭证时勾「调用工作流」，工作流范围选这一个。查历史会话另勾「读会话」。</li>
      <li>请求头带 <code>Authorization: Bearer sk-live-…</code>；开启终端管控时还要带 <code>X-Client-Id</code>。</li>
    </ol>

    <div class="wa-card">
      <div class="wa-card-head">
        <div class="wa-tabs" role="group" aria-label="示例类型">
          <button v-for="(label, k) in MODES" :key="k" type="button" :class="{ on: mode === k }" :aria-pressed="mode === k" @click="mode = k">{{ label }}</button>
        </div>
        <button type="button" class="wa-copy" @click="copy(example)"><i class="fa-regular fa-copy" aria-hidden="true"></i> 复制</button>
      </div>
      <pre><code>{{ example }}</code></pre>
    </div>

    <div class="wa-card">
      <div class="wa-card-head">
        <strong>接成 MCP 服务</strong>
        <button type="button" class="wa-copy" @click="copy(mcpConfig)"><i class="fa-regular fa-copy" aria-hidden="true"></i> 复制</button>
      </div>
      <pre><code>{{ mcpConfig }}</code></pre>
      <p class="wa-note">支持 Streamable HTTP 的客户端填上面的地址和凭证。凭证范围内已上线的工作流会列成工具。</p>
    </div>

    <div class="wa-card">
      <table>
        <thead><tr><th scope="col">方法</th><th scope="col">路径</th><th scope="col">权限</th><th scope="col">说明</th></tr></thead>
        <tbody>
          <tr v-for="e in ENDPOINTS" :key="e.method + e.path">
            <td><span class="wa-method" :data-method="e.method">{{ e.method }}</span></td>
            <td><code>{{ e.path }}</code></td>
            <td><code>{{ e.scope }}</code></td>
            <td>{{ e.name }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { copyToClipboard } from '../utils/clipboard'
import { useToast } from '../composables/useToast'
import { OPEN_API_GROUPS } from './openApiCatalog'

const props = defineProps({
  workflowId: { type: String, required: true },
  online: Boolean,
  inputs: { type: Array, default: () => [] }
})

const { showToast } = useToast()
const base = `${window.location.origin}/open/v1/workflows/${props.workflowId}`
const MODES = { blocking: '一次返回', streaming: '流式返回' }
const mode = ref('blocking')
// 接口清单和「接入文档」用同一份目录
const ENDPOINTS = OPEN_API_GROUPS.find(g => g.id === 'workflows').endpoints

const example = computed(() => {
  const inputs = Object.fromEntries(props.inputs.map(v => [v.key, '']))
  const body = JSON.stringify({ message: '停车场怎么收费？', inputs, response_mode: mode.value, user: 'device-SN001' })
  return [
    `curl ${mode.value === 'streaming' ? '-N ' : ''}-X POST '${base}/messages' \\`,
    `  -H 'Authorization: Bearer sk-live-你的密钥' \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -d '${body}'`
  ].join('\n')
})

const mcpConfig = JSON.stringify({
  mcpServers: {
    agentmatrix: { url: `${window.location.origin}/open/v1/mcp`, headers: { Authorization: 'Bearer sk-live-你的密钥' } }
  }
}, null, 2)

async function copy(text) {
  const done = await copyToClipboard(text)
  showToast(done ? '已复制' : '复制失败，请手动复制', done ? 'success' : 'error')
}
</script>

<style scoped>
.wa { display: flex; flex-direction: column; gap: 16px; color: var(--text-primary); }
.wa-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.wa-head h3 { margin: 0; font-size: 16px; }
.wa-head p { margin: 4px 0 0; font-size: 13px; color: var(--text-secondary); }
.wa-actions { display: flex; gap: 8px; }
.wa-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; text-decoration: none; }
.wa-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.wa-warn { margin: 0; padding: 10px 14px; border-radius: var(--radius-md); font-size: 13px; color: var(--accent-amber); background: color-mix(in srgb, var(--accent-amber) 12%, transparent); }
.wa-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr)); gap: 12px; margin: 0; }
.wa-facts div { min-inline-size: 0; padding: 12px 14px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); }
.wa-facts dt { font-size: 12px; color: var(--text-muted); }
.wa-facts dd { display: flex; align-items: center; gap: 8px; margin: 6px 0 0; }
.wa-facts code { min-inline-size: 0; overflow-wrap: anywhere; font-size: 13px; }
.wa-facts button { margin-inline-start: auto; border: 0; background: none; color: var(--text-secondary); cursor: pointer; }
.wa-steps { margin: 0; padding-inline-start: 20px; font-size: 13px; line-height: 1.9; color: var(--text-secondary); }
.wa-card { border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-card); overflow-x: auto; }
.wa-card-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border-block-end: 1px solid var(--border-color); }
.wa-tabs { display: inline-flex; gap: 4px; }
.wa-tabs button { border: 0; border-radius: 8px; padding: 6px 12px; background: none; color: var(--text-secondary); font-size: 13px; cursor: pointer; }
.wa-tabs button.on { background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); font-weight: 600; }
.wa-note { margin: 0; padding: 0 16px 12px; font-size: 12px; color: var(--text-muted); }
.wa-copy { border: 0; background: none; color: var(--accent-blue); font-size: 12px; cursor: pointer; }
.wa-card pre { margin: 0; padding: 14px 16px; overflow-x: auto; font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; line-height: 1.7; }
.wa table { inline-size: 100%; border-collapse: collapse; font-size: 12.5px; }
.wa th, .wa td { padding: 10px 14px; text-align: start; border-block-end: 1px solid var(--border-color); }
.wa th { font-weight: 600; color: var(--text-secondary); }
.wa tr:last-child td { border-block-end: 0; }
.wa-method { display: inline-block; min-inline-size: 52px; padding: 2px 6px; border-radius: 6px; text-align: center; font-size: 11px; font-weight: 700; --tone: var(--accent-emerald); color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
.wa-method[data-method="POST"] { --tone: var(--accent-blue); }
.wa-method[data-method="DELETE"] { --tone: var(--accent-rose); }
.wa :focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
</style>
