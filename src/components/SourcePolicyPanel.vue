<template>
  <details class="sp" @toggle="open = $event.target.open">
    <summary><i class="fa-solid fa-scale-balanced" aria-hidden="true"></i> {{ $t('source.title') }}
      <span class="sp-hint">{{ $t('source.hint') }}</span></summary>
    <div v-if="form" class="sp-body">
      <label class="sp-check"><input v-model="form.usable" type="checkbox"> {{ $t('source.usable') }}</label>
      <label>{{ $t('source.authority') }}
        <input v-model.number="form.authority" type="number" min="0" max="100" step="1">
      </label>
      <label>{{ $t('source.validFrom') }}
        <input v-model="form.validFrom" type="datetime-local">
      </label>
      <label>{{ $t('source.validUntil') }}
        <input v-model="form.validUntil" type="datetime-local">
      </label>
      <button type="button" class="btn-secondary" :disabled="saving" @click="save">{{ $t('source.save') }}</button>
    </div>
  </details>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'

const props = defineProps({
  kbId: { type: String, required: true },
  kind: { type: String, required: true },
  sourceId: { type: String, required: true }
})
const { t } = useI18n()
const { showToast } = useToast()
const open = ref(false)
const form = ref(null)
const saving = ref(false)
const url = () => `/api/knowledge-bases/${props.kbId}/source-policies/${props.kind}/${props.sourceId}`
const toForm = (d) => ({
  usable: d.usable, authority: d.authority, revision: d.revision,
  validFrom: (d.validFrom || '').slice(0, 16), validUntil: (d.validUntil || '').slice(0, 16)
})

watch(() => [open.value, url()], async ([isOpen, target]) => {
  form.value = null
  if (!isOpen) return
  const res = await http.get(target)
  if (target !== url()) return
  if (res.success) form.value = toForm(res.data)
  else showToast(res.message, 'error')
})

async function save() {
  saving.value = true
  const res = await http.put(url(), {
    ...form.value,
    validFrom: form.value.validFrom || null,
    validUntil: form.value.validUntil || null
  })
  saving.value = false
  if (!res.success) {
    showToast(res.message, 'error')
    return
  }
  form.value = toForm(res.data)
  showToast(t('source.saved'), 'success')
}
</script>

<style scoped>
.sp { border: 1px solid var(--border-color); border-radius: 10px; padding: 8px 12px; margin: 10px 0; font-size: 13px; }
.sp summary { cursor: pointer; color: var(--text-primary); }
.sp-hint { margin-left: 8px; font-size: 12px; color: var(--text-muted); }
.sp-body { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin-top: 10px; }
.sp-body label { display: flex; flex-direction: column; gap: 4px; color: var(--text-primary); }
.sp-body label.sp-check { flex-direction: row; align-items: center; align-self: center; }
.sp-body input:not([type="checkbox"]) { background: var(--bg-card); color: var(--text-primary); border: 1px solid var(--border-color); border-radius: 6px; padding: 5px 8px; font-size: 13px; }
.sp-body input[type="number"] { width: 90px; }
</style>
