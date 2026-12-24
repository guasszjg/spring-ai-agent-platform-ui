<template>
  <div class="credential-test">
    <div class="source-line">
      <span>当前生效</span>
      <strong>{{ active }}</strong>
    </div>
    <div class="source-actions">
      <label>
        <span>本次测试</span>
        <select class="tool-form-select" :value="modelValue" :disabled="testing"
                @change="$emit('update:modelValue', $event.target.value)">
          <option v-if="!modelValue" disabled value="">请先填写凭证</option>
          <option v-for="choice in choices" :key="choice.id" :value="choice.id" :disabled="!choice.available">
            {{ choice.label }}{{ choice.available ? '' : '（' + choice.reason + '）' }}
          </option>
        </select>
      </label>
      <button type="button" class="btn-tool-test" :disabled="testing || !ready" @click="$emit('test')">
        <i :class="testing ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-bolt'"></i>
        {{ testing ? '测试中…' : '测试连接' }}
      </button>
    </div>
    <small>选择仅用于本次测试，不会更改已保存的配置。{{ hint }}</small>
  </div>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({
  active: String,
  modelValue: String,
  choices: Array,
  hint: String,
  testing: Boolean
})
defineEmits(['update:modelValue', 'test'])
const ready = computed(() => props.choices.some(c => c.available && c.id === props.modelValue))
</script>

<style scoped>
.credential-test {
  display: grid;
  gap: 9px;
  padding: 12px;
  border-radius: 10px;
  background: var(--brand-soft);
  font-size: 13px;
  color: var(--text-secondary);
}
.source-line, .source-actions, .source-actions label {
  display: flex;
  align-items: center;
  gap: 10px;
}
.source-line strong { color: var(--active-fg); font-weight: 600; }
.source-actions label, .source-actions select { flex: 1; min-width: 0; }
.source-actions span { white-space: nowrap; }
small { font-size: 12px; line-height: 1.5; }
@media (max-width: 480px) {
  .source-actions { flex-direction: column; align-items: stretch; }
  .btn-tool-test { justify-content: center; }
}
</style>
