<template>
  <div v-if="columns.some(c => c.items.length)" class="dsm">
    <div v-for="col in columns" :key="col.key" class="dsm-col" :class="col.key">
      <strong>{{ col.title }} {{ col.items.length }}</strong>
      <ul><li v-for="(text, i) in col.items" :key="i">{{ text }}</li></ul>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { t } from '../i18n'
import { gapText } from '../utils/deepTrace'

const props = defineProps({ trace: { type: Object, default: null } })
const result = computed(() => props.trace?.steps?.find(s => s.stage === 'DEEP_RESULT')?.detail || null)
const columns = computed(() => !result.value ? [] : [
  { key: 'is-ok', title: t('deepOps.confirmed'), items: (result.value.facts || []).map(f => `${gapText(f)}：${f.value}`) },
  { key: 'is-warn', title: t('deepOps.missing'), items: (result.value.missing || []).map(gapText) },
  { key: 'is-bad', title: t('deepOps.conflict'), items: (result.value.conflicts || []).map(gapText) }
])
</script>

<style scoped>
.dsm { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 8px; font-size: 12px; }
.dsm-col { border: 1px solid var(--border-color); border-radius: 8px; padding: 6px 10px; }
.dsm-col ul { margin: 4px 0 0; padding-left: 16px; color: var(--text-primary); overflow-wrap: anywhere; }
.is-ok strong { color: #059669; }
.is-warn strong { color: #d97706; }
.is-bad strong { color: var(--accent-rose, #e11d48); }
</style>
