<template>
  <div class="dsd">
    <template v-if="step.stage === 'DEEP_ANALYZE'">
      <p v-for="q in detail.subQuestions || []" :key="q.id">{{ q.id }}. {{ q.question }}</p>
      <p v-if="detail.conditions?.length"><b>{{ $t('deepOps.conditions') }}</b>{{ detail.conditions.join('、') }}</p>
      <p v-for="n in detail.notes || []" :key="n" class="dsd-muted">{{ n }}</p>
    </template>
    <template v-else-if="step.stage === 'DEEP_ROUND'">
      <p><b>{{ $t('deepOps.query') }}</b>{{ detail.query }}</p>
      <p class="dsd-muted">{{ $t('deepOps.left', { retrievals: detail.retrievalsLeft, pages: detail.pagesLeft, requests: detail.requestsLeft }) }}</p>
      <details v-for="e in detail.newEvidence || []" :key="e.id">
        <summary>{{ e.id }} · {{ e.source }}</summary>
        <p class="dsd-text">{{ e.snippet }}</p>
      </details>
    </template>
    <template v-else-if="step.stage === 'DEEP_RESULT'">
      <p><b>{{ $t('deepOps.stopReason') }}</b>{{ stopText(detail.stopReason) }}</p>
      <p v-for="(f, i) in detail.facts || []" :key="'f' + i" class="dsd-ok">{{ gapText(f) }}：{{ f.value }}</p>
      <p v-for="(m, i) in detail.missing || []" :key="'m' + i" class="dsd-warn">{{ $t('deepOps.missing') }} {{ gapText(m) }}（{{ m.reason }}）</p>
      <p v-for="(c, i) in detail.conflicts || []" :key="'c' + i" class="dsd-bad">{{ $t('deepOps.conflict') }} {{ gapText(c) }}：{{ (c.values || []).join(' / ') }}（{{ (c.evidenceIds || []).join('、') }}）</p>
      <p v-for="(d, i) in detail.dropped || []" :key="'d' + i" class="dsd-muted">{{ $t('deepOps.dropped') }} {{ d.source }}：{{ d.reason }}</p>
    </template>
    <template v-else-if="step.stage === 'DEEP_ANSWER'">
      <p>{{ $t('deepOps.used') }}{{ (detail.evidenceIds || []).join('、') || '—' }}</p>
      <p class="dsd-muted">{{ $t('deepOps.calls', { retrievals: detail.retrievals, models: detail.modelRequests }) }}</p>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { stopText, gapText } from '../utils/deepTrace'

const props = defineProps({ step: { type: Object, required: true } })
const detail = computed(() => props.step.detail || {})
</script>

<style scoped>
.dsd { font-size: 12px; line-height: 1.7; color: var(--text-primary); }
.dsd p { margin: 2px 0; overflow-wrap: anywhere; }
.dsd b { margin-right: 6px; }
.dsd summary { cursor: pointer; }
.dsd-text { white-space: pre-wrap; color: var(--text-muted); padding-left: 14px; }
.dsd-muted { color: var(--text-muted); }
.dsd-ok { color: #059669; }
.dsd-warn { color: #d97706; }
.dsd-bad { color: var(--accent-rose, #e11d48); }
</style>
