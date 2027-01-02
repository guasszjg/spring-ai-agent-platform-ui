<template>
  <div class="about-page">
    <!-- 品牌与版本头卡 -->
    <div class="about-hero-card">
      <div class="about-hero-left">
        <AgentLogo :size="52" />
        <div class="about-brand-meta">
          <div class="about-brand-row">
            <h2>{{ systemVersion.name || 'AgentMatrix' }}</h2>
            <span class="about-version-badge">{{ versionLabel() || 'dev' }}</span>
            <span class="about-status-badge">
              <span class="about-status-dot"></span>
              {{ $t('m0004') }}
            </span>
          </div>
          <p class="about-brand-desc">{{ $t('m0005') }}</p>
        </div>
      </div>
      <div class="about-hero-actions">
        <button type="button" class="about-btn about-btn-ghost" :disabled="refreshing" @click="refresh">
          <RefreshCw :size="14" :class="{ 'about-spin': refreshing }" />
          <span>{{ $t('m0006') }}</span>
        </button>
        <button type="button" class="about-btn about-btn-primary" @click="copySummary">
          <Check v-if="copied" :size="14" />
          <Copy v-else :size="14" />
          <span>{{ copied ? $t('m0007') : $t('m0008') }}</span>
        </button>
      </div>
    </div>

    <!-- 构建与运行信息 -->
    <div class="about-section-block">
      <div class="about-section-head">
        <h3>{{ $t('m0009') }}</h3>
      </div>
      <div class="about-metrics-grid">
        <div class="about-metric-card">
          <span class="about-metric-icon icon-blue"><Tag :size="18" /></span>
          <div class="about-metric-body">
            <span class="about-metric-label">{{ $t('m0010') }}</span>
            <span class="about-metric-value about-mono">{{ versionLabel() || 'dev' }}</span>
          </div>
        </div>

        <div class="about-metric-card">
          <span class="about-metric-icon icon-brand"><Package :size="18" /></span>
          <div class="about-metric-body">
            <span class="about-metric-label">{{ $t('m0011') }}</span>
            <span class="about-metric-value about-mono" :title="systemVersion.buildTimeFormatted || ''">
              {{ systemVersion.buildTimeFormatted || $t('m0012') }}
            </span>
          </div>
        </div>

        <div class="about-metric-card">
          <span class="about-metric-icon icon-emerald"><Layers :size="18" /></span>
          <div class="about-metric-body">
            <span class="about-metric-label">{{ $t('m0013') }}</span>
            <span class="about-metric-value about-mono" :title="systemVersion.frontendBuildTime || ''">
              {{ systemVersion.frontendBuildTime || $t('m0014') }}
            </span>
          </div>
        </div>

        <div class="about-metric-card">
          <span class="about-metric-icon icon-amber"><Clock :size="18" /></span>
          <div class="about-metric-body">
            <span class="about-metric-label">{{ $t('m0015') }}</span>
            <span class="about-metric-value about-mono" :title="systemVersion.startedAtFormatted || ''">
              {{ systemVersion.startedAtFormatted || $t('m0012') }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { onMounted, onUnmounted, ref } from 'vue'
import { Check, Clock, Copy, Layers, Package, RefreshCw, Tag } from 'lucide-vue-next'
import AgentLogo from './AgentLogo.vue'
import { useToast } from '../composables/useToast'
import { useSystemVersion } from '../composables/useSystemVersion'
import { copyToClipboard } from '../utils/clipboard'

const { showToast } = useToast()
const { systemVersion, loadSystemVersion, versionLabel, formatCopySummary } = useSystemVersion()

const refreshing = ref(false)
const copied = ref(false)
let copiedTimer = null

async function refresh() {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await loadSystemVersion(true)
  } finally {
    refreshing.value = false
  }
}

async function copySummary() {
  const ok = await copyToClipboard(formatCopySummary())
  if (ok) {
    copied.value = true
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
      copiedTimer = null
    }, 1800)
    showToast(t('m0016'), 'success')
  } else {
    showToast(t('m0017'), 'error')
  }
}

onMounted(() => {
  loadSystemVersion(true)
})

onUnmounted(() => {
  if (copiedTimer) {
    clearTimeout(copiedTimer)
    copiedTimer = null
  }
})

defineExpose({ refresh })
</script>

<style scoped>
.about-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
}

.about-hero-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  padding: 24px 28px;
  border-radius: var(--radius-lg, 12px);
  background: var(--bg-card);
  border: 1px solid var(--border-color);
}

.about-hero-left {
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 0;
}

.about-brand-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.about-brand-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.about-brand-row h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.about-version-badge {
  padding: 2px 10px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--brand-text, var(--brand));
  background: var(--brand-soft, rgba(65, 115, 241, 0.08));
  border: 1px solid var(--brand-line, rgba(65, 115, 241, 0.32));
}

.about-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: var(--accent-emerald, #2f8a63);
  background: rgba(47, 138, 99, 0.1);
  border: 1px solid rgba(47, 138, 99, 0.24);
}

.about-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.about-brand-desc {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.45;
}

.about-hero-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.about-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: var(--radius-md, 8px);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease;
}

.about-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.about-btn-ghost {
  background: var(--bg-card);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
}

.about-btn-ghost:hover:not(:disabled) {
  border-color: var(--border-hover);
  color: var(--text-primary);
  background: var(--surface-subtle);
}

.about-btn-primary {
  background: var(--btn-primary-bg, var(--brand-strong));
  color: var(--btn-primary-fg, #fff);
  border: 1px solid transparent;
}

.about-btn-primary:hover {
  background: var(--btn-primary-hover, var(--brand-strong-hover));
}

.about-spin {
  animation: about-rotate 0.8s linear infinite;
}

@keyframes about-rotate {
  to { transform: rotate(360deg); }
}

.about-section-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.about-section-head {
  display: flex;
  align-items: center;
  padding: 0 2px;
}

.about-section-head h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.about-metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.about-metric-card {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 18px 20px;
  border-radius: var(--radius-lg, 12px);
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  transition: border-color 0.16s ease;
}

.about-metric-card:hover {
  border-color: var(--border-hover);
}

.about-metric-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.about-metric-icon.icon-blue {
  background: var(--brand-soft, rgba(65, 115, 241, 0.08));
  color: var(--brand-text, var(--brand));
}

.about-metric-icon.icon-brand {
  background: rgba(99, 102, 241, 0.1);
  color: #6366f1;
}

.about-metric-icon.icon-emerald {
  background: rgba(47, 138, 99, 0.1);
  color: var(--accent-emerald, #2f8a63);
}

.about-metric-icon.icon-amber {
  background: rgba(183, 121, 31, 0.1);
  color: var(--accent-amber, #b7791f);
}

.about-metric-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.about-metric-label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-muted);
  line-height: 1.3;
}

.about-metric-value {
  font-size: 16px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.015em;
  color: var(--text-primary);
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.about-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

@media (max-width: 1520px) {
  .about-metrics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .about-hero-card {
    padding: 20px;
  }

  .about-metrics-grid {
    grid-template-columns: 1fr;
  }
}
</style>
