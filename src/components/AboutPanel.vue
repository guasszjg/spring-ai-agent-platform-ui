<template>
  <div class="about-page">
    <!-- 品牌与版本头卡 -->
    <div class="about-hero-card">
      <div class="about-hero-left">
        <div class="about-logo-box">
          <AgentLogo :size="44" />
        </div>
        <div class="about-brand-meta">
          <div class="about-brand-row">
            <h2>{{ systemVersion.name || 'AgentMatrix' }}</h2>
            <span class="about-version-badge">{{ versionLabel() || 'dev' }}</span>
            <span class="about-status-badge">
              <span class="about-status-dot"></span>
              运行正常
            </span>
          </div>
          <p class="about-brand-desc">企业级智能体编排、知识库检索与安全治理平台</p>
        </div>
      </div>
      <div class="about-hero-actions">
        <button type="button" class="about-btn about-btn-ghost" :disabled="refreshing" @click="refresh">
          <RefreshCw :size="14" :class="{ 'about-spin': refreshing }" />
          <span>刷新</span>
        </button>
        <button type="button" class="about-btn about-btn-primary" @click="copySummary">
          <Copy :size="14" />
          <span>复制版本信息</span>
        </button>
      </div>
    </div>

    <!-- 构建与运行信息 -->
    <div class="about-section-block">
      <div class="about-section-head">
        <h3>版本与构建信息</h3>
        <span class="about-section-hint">用于核对当前部署的 JAR 包版本、前后端编译同步状态与服务启动时间</span>
      </div>
      <div class="about-metrics-grid">
        <div class="about-metric-card">
          <div class="about-metric-head">
            <span class="about-metric-label">当前版本</span>
            <span class="about-metric-icon icon-blue"><Tag :size="15" /></span>
          </div>
          <div class="about-metric-value about-mono">{{ versionLabel() || 'dev' }}</div>
        </div>

        <div class="about-metric-card">
          <div class="about-metric-head">
            <span class="about-metric-label">后端编译时间</span>
            <span class="about-metric-icon icon-purple"><Package :size="15" /></span>
          </div>
          <div class="about-metric-value about-mono">{{ systemVersion.buildTimeFormatted || '加载中...' }}</div>
        </div>

        <div class="about-metric-card">
          <div class="about-metric-head">
            <span class="about-metric-label">前端构建时间</span>
            <span class="about-metric-icon icon-emerald"><Layers :size="15" /></span>
          </div>
          <div class="about-metric-value about-mono">{{ systemVersion.frontendBuildTime || '开发模式' }}</div>
        </div>

        <div class="about-metric-card">
          <div class="about-metric-head">
            <span class="about-metric-label">服务启动时间</span>
            <span class="about-metric-icon icon-amber"><Clock :size="15" /></span>
          </div>
          <div class="about-metric-value about-mono">{{ systemVersion.startedAtFormatted || '加载中...' }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { Clock, Copy, Layers, Package, RefreshCw, Tag } from 'lucide-vue-next'
import AgentLogo from './AgentLogo.vue'
import { useToast } from '../composables/useToast'
import { useSystemVersion } from '../composables/useSystemVersion'

const { showToast } = useToast()
const { systemVersion, loadSystemVersion, versionLabel, formatCopySummary } = useSystemVersion()

const refreshing = ref(false)

async function refresh() {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await loadSystemVersion(true)
  } finally {
    refreshing.value = false
  }
}

function copySummary() {
  const text = formatCopySummary()
  navigator.clipboard.writeText(text).then(() => {
    showToast('版本信息已复制到剪贴板', 'success')
  }).catch(() => {
    showToast('复制失败', 'error')
  })
}

onMounted(() => {
  loadSystemVersion(true)
})

defineExpose({ refresh })
</script>

<style scoped>
.about-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 1120px;
}

.about-hero-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  padding: 24px 28px;
  border-radius: 14px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm, 0 2px 10px rgba(0, 0, 0, 0.04));
}

.about-hero-left {
  display: flex;
  align-items: center;
  gap: 18px;
}

.about-logo-box {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.about-brand-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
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
  letter-spacing: -0.01em;
}

.about-version-badge {
  padding: 3px 10px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.12);
  border: 1px solid rgba(59, 130, 246, 0.28);
}

.about-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: var(--accent-emerald, #10b981);
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.25);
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
}

.about-hero-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.about-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.16s ease;
}

.about-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.about-btn-ghost {
  background: var(--bg-input);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.about-btn-ghost:hover:not(:disabled) {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.about-btn-primary {
  background: var(--btn-primary-bg, var(--accent-blue));
  color: var(--btn-primary-fg, #fff);
  border: 1px solid transparent;
}

.about-btn-primary:hover {
  opacity: 0.92;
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
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.about-section-head h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.about-section-hint {
  font-size: 12.5px;
  color: var(--text-muted);
}

.about-metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.about-metric-card {
  padding: 18px 20px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.about-metric-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.about-metric-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.about-metric-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.about-metric-icon.icon-blue {
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue, #3b82f6);
}

.about-metric-icon.icon-purple {
  background: rgba(139, 92, 246, 0.12);
  color: var(--accent-purple, #8b5cf6);
}

.about-metric-icon.icon-emerald {
  background: rgba(16, 185, 129, 0.12);
  color: var(--accent-emerald, #10b981);
}

.about-metric-icon.icon-amber {
  background: rgba(245, 158, 11, 0.12);
  color: #f59e0b;
}

.about-metric-value {
  font-size: 19px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.3;
}

.about-metric-sub {
  font-size: 12px;
  color: var(--text-muted);
}

.about-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

@media (max-width: 760px) {
  .about-metrics-grid {
    grid-template-columns: 1fr;
  }
}
</style>
