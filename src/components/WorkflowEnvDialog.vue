<template>
  <dialog ref="dialog" class="env" aria-labelledby="env-title" closedby="any">
    <form @submit.prevent="save">
      <header>
        <h2 id="env-title">环境变量</h2>
        <button type="button" class="env-icon" aria-label="关闭" @click="dialog.close()"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </header>
      <div class="env-body">
        <p class="env-hint">放接口地址前缀和密钥，节点里写 <code v-pre>{{env.名字}}</code>。密钥加密保存、不回显，只能用在 HTTP 请求里，不进版本和模板。改了马上生效。</p>
        <div v-for="(v, i) in rows" :key="i" class="env-row">
          <input v-model.trim="v.name" type="text" maxlength="40" pattern="[A-Za-z0-9_]+" required placeholder="名字" aria-label="变量名" autocomplete="off">
          <input v-model="v.value" :type="v.secret ? 'password' : 'text'" maxlength="2000" :placeholder="v.secret && v.hasValue ? '已保存，留空不改' : '值'" aria-label="变量值" autocomplete="new-password">
          <label class="env-check"><input v-model="v.secret" type="checkbox"> 密钥</label>
          <button type="button" class="env-icon" aria-label="删除变量" @click="rows.splice(i, 1)"><i class="fa-regular fa-trash-can" aria-hidden="true"></i></button>
        </div>
        <p v-if="!rows.length" class="env-hint">还没有变量。</p>
        <button type="button" class="env-add" :disabled="rows.length >= 30" @click="rows.push({ name: '', value: '', secret: false })">＋ 添加变量</button>
        <p v-if="error" class="env-error" role="alert">{{ error }}</p>
      </div>
      <footer>
        <button type="button" class="env-btn" @click="dialog.close()">取消</button>
        <button type="submit" class="env-btn primary" :disabled="saving">{{ saving ? '保存中…' : '保存' }}</button>
      </footer>
    </form>
  </dialog>
</template>

<script setup>
import { ref } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'

const props = defineProps({ workflowId: { type: String, required: true } })
const emit = defineEmits(['saved'])
const { showToast } = useToast()
const dialog = ref(null)
const rows = ref([])
const error = ref('')
const saving = ref(false)

async function open() {
  error.value = ''
  const res = await http.get(`/api/workflows/${props.workflowId}/env`)
  if (!res.success) {
    showToast(res.message || '环境变量加载失败', 'error')
    return
  }
  rows.value = res.data.map(v => ({ ...v }))
  dialog.value.showModal()
}

async function save() {
  saving.value = true
  const res = await http.put(`/api/workflows/${props.workflowId}/env`, {
    variables: rows.value.map(({ name, value, secret }) => ({ name, value, secret }))
  })
  saving.value = false
  if (!res.success) {
    error.value = res.message || '保存失败'
    return
  }
  emit('saved', res.data)
  showToast('环境变量已保存', 'success')
  dialog.value.close()
}

defineExpose({ open })
</script>

<style scoped>
.env { inline-size: min(640px, calc(100vw - 32px)); max-block-size: calc(100dvh - 48px); margin: auto; padding: 0; border: 1px solid var(--border-color); border-radius: var(--radius-lg); background: var(--bg-secondary); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.env::backdrop { background: rgb(15 23 42 / .55); }
.env header, .env footer { display: flex; align-items: center; gap: 8px; padding: 14px 20px; }
.env header { justify-content: space-between; border-block-end: 1px solid var(--border-color); }
.env footer { justify-content: flex-end; border-block-start: 1px solid var(--border-color); }
.env h2 { margin: 0; font-size: 15px; }
.env-body { display: flex; flex-direction: column; gap: 10px; padding: 16px 20px; }
.env-hint { margin: 0; font-size: 12px; color: var(--text-muted); }
.env-row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) auto auto; gap: 8px; align-items: center; }
.env input[type="text"], .env input[type="password"] { min-width: 0; padding: 8px 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; }
.env input:user-invalid { border-color: var(--accent-rose); }
.env-check { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--text-secondary); white-space: nowrap; }
.env-icon { border: 0; background: none; color: var(--text-muted); cursor: pointer; }
.env-add { align-self: flex-start; border: 0; background: none; color: var(--accent-blue); font-size: 13px; cursor: pointer; }
.env-error { margin: 0; color: var(--accent-rose); font-size: 13px; }
.env-btn { padding: 8px 16px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; cursor: pointer; }
.env-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.env :focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
</style>
