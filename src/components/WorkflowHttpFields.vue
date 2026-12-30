<template>
  <div class="wh">
    <label class="wh-field">请求地址
      <div class="wh-url">
        <select :value="config.method || 'GET'" aria-label="请求方法" @change="config.method = $event.target.value">
          <option v-for="m in ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']" :key="m">{{ m }}</option>
        </select>
        <input v-model.trim="config.url" type="text" maxlength="2000" autocomplete="off" placeholder="https://api.example.com/...">
      </div>
    </label>

    <fieldset class="wh-group">
      <legend>请求头</legend>
      <div v-for="(h, i) in config.headers || []" :key="i" class="wh-header">
        <input v-model.trim="h.name" type="text" placeholder="名称" aria-label="请求头名称" autocomplete="off">
        <input v-model="h.value" type="text" placeholder="值" aria-label="请求头的值" autocomplete="off">
        <button type="button" aria-label="移除请求头" @click="config.headers.splice(i, 1)"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </div>
      <button type="button" class="wh-add" @click="addHeader">＋ 请求头</button>
    </fieldset>

    <label v-if="(config.method || 'GET') !== 'GET'" class="wh-field">请求体
      <textarea v-model="config.body" rows="4" maxlength="4000" spellcheck="false" placeholder='{"q": "{{start.message}}"}'></textarea>
    </label>

    <label class="wh-field">最长等几秒（1～30）
      <input :value="config.timeout ?? 10" type="number" min="1" max="30" inputmode="numeric" @change="config.timeout = Number($event.target.value) || 10">
    </label>
    <p class="wh-hint">用 <code v-pre>{{env.名字}}</code> 放地址前缀和密钥。密钥只在这里能用，响应里回显会打码。不能访问本机和内网地址。</p>
  </div>
</template>

<script setup>
const props = defineProps({ config: { type: Object, required: true } })

function addHeader() {
  props.config.headers ||= []
  props.config.headers.push({ name: '', value: '' })
}
</script>

<style scoped>
.wh { display: flex; flex-direction: column; gap: 10px; }
.wh-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-secondary); }
.wh-url { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px; }
.wh-group { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 8px 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); min-width: 0; }
.wh-group legend { padding: 0 4px; font-size: 12px; color: var(--text-secondary); }
.wh-header { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) auto; gap: 6px; }
.wh input, .wh select, .wh textarea { min-width: 0; padding: 7px 9px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; }
.wh textarea { font-family: ui-monospace, Consolas, monospace; font-size: 12px; resize: vertical; }
.wh-header button { border: 0; background: none; color: var(--text-muted); cursor: pointer; }
.wh-add { align-self: flex-start; border: 0; background: none; padding: 2px 0; color: var(--accent-blue); font-size: 12px; cursor: pointer; }
.wh-hint { margin: 0; font-size: 12px; color: var(--text-muted); }
.wh :focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 1px; }
</style>
