<template>
  <dialog ref="dialog" class="wm" aria-labelledby="wm-title" closedby="closerequest">
    <form v-if="preview" @submit.prevent="submit">
      <h2 id="wm-title">{{ $t('m4956') }}</h2>
      <label class="wm-field">{{ $t('m0042') }}<input v-model.trim="name" type="text" maxlength="100" required autocomplete="off" autofocus></label>
      <p class="wm-hint">{{ preview.definition.nodes.length }} {{ $t('m4957') }}</p>
      <fieldset v-for="s in preview.slots" :key="s.key">
        <legend>{{ s.label }}</legend>
        <KnowledgePicker v-if="s.kind === 'knowledge'" v-model="values[s.key]" :items="resources.knowledgeBases" :label="s.label" />
        <WorkflowToolPicker v-else-if="s.kind === 'agent'" v-model="values[s.key]" :tools="agentChoices" :by-kind="false" :noun="$t('e009')" icon="fa-robot" :label="s.label" :empty="$t('e011')" />
        <WorkflowToolPicker v-else-if="s.kind === 'workflow'" v-model="values[s.key]" :tools="workflowChoices" :by-kind="false" :noun="$t('e010')" icon="fa-diagram-project" :label="s.label" :empty="$t('e012')" />
        <WorkflowToolPicker v-else v-model="values[s.key]" :tools="resources.tools" :label="s.label" />
      </fieldset>
      <p v-if="error" class="wm-error" role="alert">{{ error }}</p>
      <div class="wm-foot">
        <button type="button" class="wm-btn" @click="dialog.close()">{{ $t('m0175') }}</button>
        <button type="submit" class="wm-btn primary" :disabled="busy">{{ busy ? $t('m4559') : $t('m4560') }}</button>
      </div>
    </form>
  </dialog>
</template>

<script setup>
import { t } from '../i18n'
import { computed, reactive, ref } from 'vue'
import { http } from '../api/http'
import WorkflowToolPicker from './WorkflowToolPicker.vue'
import KnowledgePicker from './KnowledgePicker.vue'

const emit = defineEmits(['imported', 'failed'])
const dialog = ref(null)
const preview = ref(null)
const name = ref('')
const values = reactive({})
const resources = reactive({ knowledgeBases: [], tools: [], agents: [], workflows: [] })
const agentChoices = computed(() => resources.agents.map(a => ({ name: a.id, label: a.name, description: a.description || t('m4958'), source: a.tag })))
const workflowChoices = computed(() => resources.workflows.map(w => ({
  name: w.id, label: w.name, description: w.description || t('m4958'), source: w.online ? '' : t('m4252'), disabled: !w.online
})))
const error = ref('')
const busy = ref(false)
let content = null

async function open(file) {
  if (file.size > 500_000) return emit('failed', t('m4959'))
  try {
    content = JSON.parse(await file.text())
  } catch {
    return emit('failed', t('m4960'))
  }
  const [res, options] = await Promise.all([
    http.post('/api/workflows/import/preview', { file: content }),
    http.get('/api/workflows/resources')
  ])
  if (!res.success) return emit('failed', res.message || t('m4961'))
  if (options.success) Object.assign(resources, options.data)
  for (const key of Object.keys(values)) delete values[key]
  for (const s of res.data.slots) values[s.key] = s.kind === 'knowledge' ? [] : ''
  preview.value = res.data
  name.value = res.data.name || t('m4962')
  error.value = ''
  dialog.value.showModal()
}

async function submit() {
  busy.value = true
  const chosen = Object.fromEntries(Object.entries(values).filter(([, v]) => v.length))
  const res = await http.post('/api/workflows/import', { file: content, name: name.value, values: chosen })
  busy.value = false
  if (!res.success) {
    error.value = res.message || t('m0440')
    return
  }
  dialog.value.close()
  emit('imported', res.data)
}

defineExpose({ open })
</script>

<style scoped>
.wm { margin: auto; width: min(560px, 94vw); max-height: 90dvh; padding: 0; border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-panel); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.wm::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.wm form { display: flex; flex-direction: column; gap: 14px; padding: 20px 22px; }
.wm h2 { margin: 0; font-size: 16px; }
.wm-field { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; color: var(--text-secondary); }
.wm-field input { height: 36px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font-size: 13px; }
.wm fieldset { margin: 0; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 10px; }
.wm legend { padding: 0 4px; font-size: 12.5px; color: var(--text-secondary); }
.wm-checks { display: flex; flex-direction: column; gap: 6px; max-height: 160px; overflow: auto; font-size: 13px; }
.wm-checks label { display: flex; align-items: center; gap: 8px; }
.wm-hint { margin: 0; font-size: 12px; color: var(--text-muted); }
.wm-error { margin: 0; font-size: 12.5px; color: var(--accent-rose); }
.wm-foot { display: flex; justify-content: flex-end; gap: 10px; }
.wm-btn { border: 1px solid var(--border-color); border-radius: 8px; padding: 7px 16px; background: var(--bg-panel); color: var(--text-primary); font-size: 13px; cursor: pointer; }
.wm-btn.primary { border-color: transparent; background: var(--accent-blue); color: #fff; }
.wm-btn:disabled { opacity: .5; }
</style>
