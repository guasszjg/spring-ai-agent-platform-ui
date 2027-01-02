<template>
  <button
    type="button"
    class="lang-pill"
    :class="[`is-${variant}`, { 'is-en': isEn }]"
    :title="isEn ? t('i18n.switchToZh') : t('i18n.switchToEn')"
    :aria-label="isEn ? t('i18n.switchToZh') : t('i18n.switchToEn')"
    @click="toggleLocale"
  >
    <span class="lang-pill-icon" aria-hidden="true">
      <Globe :size="variant === 'compact' ? 13 : 14" :stroke-width="1.85" />
    </span>
    <span class="lang-pill-track" aria-hidden="true">
      <span class="lang-pill-thumb"></span>
      <span class="lang-pill-opt" :class="{ active: !isEn }">中</span>
      <span class="lang-pill-opt" :class="{ active: isEn }">EN</span>
    </span>
  </button>
</template>

<script setup>
import { Globe } from 'lucide-vue-next'
import { isEn, t, toggleLocale } from '../i18n'

defineProps({
  variant: {
    type: String,
    default: 'header'
  }
})
</script>

<style scoped>
.lang-pill {
  --lp-bg: color-mix(in srgb, var(--bg-input, #f1f5f9) 82%, transparent);
  --lp-border: var(--border-color, rgba(148, 163, 184, 0.28));
  --lp-border-hover: color-mix(in srgb, var(--accent-blue, #3b82f6) 55%, var(--border-color, rgba(148, 163, 184, 0.4)));
  --lp-thumb-bg: var(--bg-card, #ffffff);
  --lp-thumb-shadow: 0 1px 3px rgba(15, 23, 42, 0.14), 0 0 0 1px rgba(15, 23, 42, 0.04);
  --lp-text: var(--text-muted, #64748b);
  --lp-text-active: var(--text-primary, #0f172a);
  --lp-icon: var(--text-secondary, #475569);
  --lp-seg-w: 28px;
  --lp-seg-h: 24px;

  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 3px 4px 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--lp-border);
  background: var(--lp-bg);
  color: var(--lp-text);
  font-family: inherit;
  cursor: pointer;
  user-select: none;
  flex-shrink: 0;
  transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease, transform 0.12s ease;
}

.lang-pill:hover {
  border-color: var(--lp-border-hover);
  box-shadow: 0 2px 10px -2px rgba(59, 130, 246, 0.2);
}

.lang-pill:hover .lang-pill-icon {
  color: var(--accent-blue, #3b82f6);
}

.lang-pill:active {
  transform: scale(0.97);
}

.lang-pill:focus-visible {
  outline: 2px solid var(--accent-blue, #3b82f6);
  outline-offset: 2px;
}

.lang-pill-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--lp-icon);
  transition: color 0.2s ease;
}

.lang-pill-track {
  position: relative;
  display: inline-grid;
  grid-template-columns: repeat(2, var(--lp-seg-w));
  align-items: center;
  height: var(--lp-seg-h);
  border-radius: 999px;
}

.lang-pill-thumb {
  position: absolute;
  top: 0;
  left: 0;
  width: var(--lp-seg-w);
  height: var(--lp-seg-h);
  border-radius: 999px;
  background: var(--lp-thumb-bg);
  box-shadow: var(--lp-thumb-shadow);
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
  pointer-events: none;
}

.lang-pill.is-en .lang-pill-thumb {
  transform: translateX(var(--lp-seg-w));
}

.lang-pill-opt {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--lp-seg-w);
  height: var(--lp-seg-h);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--lp-text);
  transition: color 0.2s ease;
}

.lang-pill-opt.active {
  color: var(--lp-text-active);
}

/* Login glassmorphism variant */
.lang-pill.is-login {
  --lp-bg: linear-gradient(135deg, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.46));
  --lp-border: rgba(255, 255, 255, 0.85);
  --lp-border-hover: rgba(41, 95, 228, 0.42);
  --lp-thumb-bg: #ffffff;
  --lp-thumb-shadow: 0 2px 8px rgba(41, 95, 228, 0.18), 0 1px 2px rgba(16, 30, 54, 0.08);
  --lp-text: #5a6f8e;
  --lp-text-active: #295fe4;
  --lp-icon: #3c5680;
  --lp-seg-w: 32px;
  --lp-seg-h: 26px;

  height: 36px;
  padding: 4px 5px 4px 11px;
  background: var(--lp-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 6px 20px -8px rgba(41, 95, 228, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

/* Compact variant for workflow editor & share chat headers */
.lang-pill.is-compact {
  --lp-seg-w: 25px;
  --lp-seg-h: 22px;
  height: 28px;
  gap: 4px;
  padding: 2px 3px 2px 7px;
}

.lang-pill.is-compact .lang-pill-opt {
  font-size: 11px;
}

/* Dark theme refinement */
:global([data-theme="dark"]) .lang-pill {
  --lp-bg: rgba(15, 23, 42, 0.56);
  --lp-border: rgba(148, 163, 184, 0.2);
  --lp-border-hover: rgba(128, 172, 255, 0.48);
  --lp-thumb-bg: linear-gradient(180deg, rgba(59, 130, 246, 0.34), rgba(59, 130, 246, 0.2));
  --lp-thumb-shadow: 0 2px 8px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.16);
  --lp-text: #8fa3bf;
  --lp-text-active: #f1f5f9;
  --lp-icon: #94a3b8;
}

:global([data-theme="dark"]) .lang-pill.is-login {
  --lp-bg: linear-gradient(135deg, rgba(30, 46, 82, 0.72), rgba(16, 28, 54, 0.56));
  --lp-border: rgba(148, 184, 255, 0.24);
  --lp-thumb-bg: linear-gradient(180deg, rgba(128, 172, 255, 0.34), rgba(79, 132, 246, 0.24));
  --lp-text: #8ea5c9;
  --lp-text-active: #ffffff;
  --lp-icon: #a9c3ec;
  box-shadow: 0 8px 24px -8px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.12);
}
</style>
