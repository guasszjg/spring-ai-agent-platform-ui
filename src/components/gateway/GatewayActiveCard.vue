<template>
  <div class="gac">
    <div class="gac-icon"><i :class="icon"></i></div>

    <div class="gac-slots">
      <div class="gac-slot">
        <span class="gac-label is-primary"><span class="gac-dot"></span>{{ primaryLabel }}</span>
        <div v-if="primary" class="gac-main">
          <span class="gac-name" :title="primary.name">{{ primary.name }}</span>
          <code v-if="primary.model" class="gac-model" :title="primary.model">{{ primary.model }}</code>
        </div>
        <div v-else class="gac-empty">{{ emptyText }}</div>
        <div v-if="primary && primary.meta && primary.meta.length" class="gac-meta">
          <span v-for="(m, i) in primary.meta" :key="i" :title="m">{{ m }}</span>
        </div>
      </div>

      <div v-if="fallbackEnabled" class="gac-slot">
        <span class="gac-label is-fallback"><span class="gac-dot"></span>{{ fallbackLabel }}</span>
        <div v-if="fallback" class="gac-main">
          <span class="gac-name" :title="fallback.name">{{ fallback.name }}</span>
          <code v-if="fallback.model" class="gac-model" :title="fallback.model">{{ fallback.model }}</code>
          <button type="button" class="gac-x" :title="fallbackClearTitle" :disabled="busy" @click="$emit('clear-fallback')">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div v-else class="gac-empty">{{ $t('m1072') }}</div>
        <div class="gac-meta"><span>{{ fallback ? (fallbackActiveHint || $t('m1073')) : (fallbackEmptyHint || $t('m1074')) }}</span></div>
      </div>

      <div v-else-if="note" class="gac-slot gac-slot-note">
        <span class="gac-label"><i class="fa-solid fa-circle-info"></i> {{ $t('m0085') }}</span>
        <div class="gac-note">{{ note }}</div>
      </div>
    </div>

    <div class="gac-actions"><slot /></div>
  </div>
</template>

<script setup>
import { t } from '../../i18n'
defineProps({
  icon: { type: String, default: 'fa-solid fa-cube' },
  primaryLabel: { type: String, get default() { return t('m1075') } },
  primary: { type: Object, default: null },
  fallback: { type: Object, default: null },
  fallbackEnabled: { type: Boolean, default: true },
  fallbackLabel: { type: String, get default() { return t('m1076') } },
  fallbackActiveHint: { type: String, default: '' },
  fallbackEmptyHint: { type: String, default: '' },
  fallbackClearTitle: { type: String, get default() { return t('m1077') } },
  emptyText: { type: String, get default() { return t('m1072') } },
  note: { type: String, default: '' },
  busy: { type: Boolean, default: false }
})
defineEmits(['clear-fallback'])
</script>

<style scoped>
.gac {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 16px 20px;
  margin-bottom: 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg, 12px);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
}

.gac-icon {
  flex: none;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  border-radius: 12px;
  color: var(--brand-text, var(--accent-blue));
  background: color-mix(in srgb, var(--brand-text, #3b82f6) 10%, transparent);
}

.gac-slots {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.gac-slot {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 0 20px;
}

.gac-slot:first-child {
  padding-left: 0;
}

.gac-slot + .gac-slot {
  border-left: 1px solid var(--border-color);
}

.gac-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
}

.gac-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--text-muted);
}

.gac-label.is-primary .gac-dot {
  background: var(--accent-emerald);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-emerald) 18%, transparent);
}

.gac-label.is-fallback .gac-dot {
  background: var(--accent-blue);
}

.gac-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.gac-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 1;
}

.gac-model {
  padding: 1px 7px;
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--bg-input);
  border-radius: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.gac-x {
  flex: none;
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-size: 11px;
  color: var(--text-muted);
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
}

.gac-x:hover:not(:disabled) {
  color: var(--accent-rose, #f43f5e);
  background: var(--bg-input);
}

.gac-empty {
  font-size: 14px;
  color: var(--text-muted);
}

.gac-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 12px;
  color: var(--text-muted);
  min-width: 0;
}

.gac-meta span {
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gac-note {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.gac-actions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
}

@media (max-width: 900px) {
  .gac {
    flex-wrap: wrap;
  }
  .gac-slots {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .gac-slot {
    padding: 0;
  }
  .gac-slot + .gac-slot {
    border-left: none;
    border-top: 1px solid var(--border-color);
    padding-top: 12px;
  }
}
</style>
