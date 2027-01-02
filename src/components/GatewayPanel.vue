<template>
  <div class="gateway-page">
    <!-- 页头卡片：每个子页面一种主题色，右侧是淡化的大图标装饰 -->
    <header class="gw-head" :class="'gw-tone-' + meta.key">
      <div class="gw-head-icon">
        <component :is="meta.icon" :size="22" :stroke-width="1.75" />
      </div>
      <div class="gw-head-text">
        <div class="gw-crumb">{{ $t('m1547') }}<ChevronRight :size="12" :stroke-width="2" /><span>{{ meta.title }}</span></div>
        <div class="gw-title-row">
          <h2>{{ meta.title }}</h2>
          <span v-if="status[section]" class="gw-head-status" :class="'is-' + status[section].state" :title="status[section].text">
            <span class="gw-dot"></span>{{ status[section].text }}
          </span>
        </div>
        <p>{{ meta.desc }}</p>
      </div>
      <div class="gw-head-art" aria-hidden="true">
        <component :is="meta.icon" :size="112" :stroke-width="1.1" />
      </div>
    </header>

    <!-- 子页面都常驻挂载：切换无需重新加载，侧边栏也能一直显示各自的状态 -->
    <GatewayLlmSection v-show="section === 'llm'" ref="llmRef" @status="report('llm', $event)" />
    <GatewayEmbeddingSection v-show="section === 'embedding'" ref="embeddingRef" @status="report('embedding', $event)" />
    <GatewayRerankSection v-show="section === 'rerank'" ref="rerankRef" @status="report('rerank', $event)" />
    <GatewayOcrSection v-show="section === 'ocr'" ref="ocrRef" @status="report('ocr', $event)" />
    <GatewayVisionSection v-show="section === 'vision'" ref="visionRef" @status="report('vision', $event)" />
    <GatewayDifySection v-show="section === 'dify'" ref="difyRef" @status="report('dify', $event)" />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import GatewayLlmSection from './gateway/GatewayLlmSection.vue'
import GatewayEmbeddingSection from './gateway/GatewayEmbeddingSection.vue'
import GatewayRerankSection from './gateway/GatewayRerankSection.vue'
import GatewayOcrSection from './gateway/GatewayOcrSection.vue'
import GatewayVisionSection from './gateway/GatewayVisionSection.vue'
import GatewayDifySection from './gateway/GatewayDifySection.vue'
import { GATEWAY_SECTIONS } from './gateway/sections'

const props = defineProps({
  section: { type: String, default: 'llm' }
})
const emit = defineEmits(['status'])

const meta = computed(() => GATEWAY_SECTIONS.find((s) => s.key === props.section) || GATEWAY_SECTIONS[0])

// 各子页面上报的状态，汇总后交给侧边栏显示状态点
const status = reactive({})
function report(key, value) {
  status[key] = value
  emit('status', { ...status })
}

const llmRef = ref(null)
const embeddingRef = ref(null)
const rerankRef = ref(null)
const ocrRef = ref(null)
const visionRef = ref(null)
const difyRef = ref(null)
const refs = { llm: llmRef, embedding: embeddingRef, rerank: rerankRef, ocr: ocrRef, vision: visionRef, dify: difyRef }

function refreshSection(key) {
  return refs[key]?.value?.refresh?.()
}

function refreshAll() {
  return Promise.all(Object.keys(refs).map(refreshSection))
}

async function applyAssistantUiEffect(effect) {
  if (effect.kind === 'console_form') return refs[props.section]?.value?.applyAssistantUiEffect?.(effect)
  await refreshSection(props.section)
  return true
}

defineExpose({ refreshSection, refreshAll, applyAssistantUiEffect })
</script>

<style scoped>
.gateway-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.gw-head {
  /* 主题色：默认用品牌色，各子页面在下面覆盖 */
  --gw-tone: var(--brand-text, #c2410c);
  --gw-tone-soft: color-mix(in srgb, var(--gw-tone) 10%, transparent);
  --gw-tone-line: color-mix(in srgb, var(--gw-tone) 28%, transparent);
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px 24px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg, 16px);
  background:
    radial-gradient(120% 140% at 100% 0%, var(--gw-tone-soft) 0%, transparent 55%),
    var(--bg-card);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

/* 左侧主题色细条 */
.gw-head::before {
  content: '';
  position: absolute;
  left: 0;
  top: 18px;
  bottom: 18px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--gw-tone);
}

.gw-tone-llm { --gw-tone: var(--brand-text, #c2410c); }
.gw-tone-embedding { --gw-tone: var(--accent-purple, #8b5cf6); }
.gw-tone-rerank { --gw-tone: var(--accent-cyan, #0891b2); }
.gw-tone-ocr { --gw-tone: var(--accent-amber, #d97706); }
.gw-tone-vision { --gw-tone: var(--accent-emerald, #059669); }
.gw-tone-dify { --gw-tone: var(--accent-blue, #2563eb); }

.gw-head-icon {
  position: relative;
  z-index: 1;
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: linear-gradient(145deg, var(--gw-tone-soft), color-mix(in srgb, var(--gw-tone) 18%, transparent));
  border: 1px solid var(--gw-tone-line);
  color: var(--gw-tone);
  box-shadow: 0 6px 16px -8px var(--gw-tone);
}

.gw-head-text {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
}

.gw-crumb {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.gw-crumb span {
  color: var(--gw-tone);
  font-weight: 500;
}

.gw-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 6px;
}

.gw-head h2 {
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--text-primary);
  margin: 0;
}

.gw-head p {
  font-size: 13px;
  line-height: 1.65;
  color: var(--text-secondary);
  margin: 0;
  max-width: 820px;
}

.gw-head-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 340px;
  padding: 3px 11px;
  border-radius: 999px;
  border: 1px solid var(--border-color);
  background: var(--surface-subtle, var(--bg-input));
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gw-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  background: var(--text-muted);
}

.gw-head-status.is-ok {
  color: var(--accent-emerald);
  border-color: color-mix(in srgb, var(--accent-emerald) 30%, transparent);
  background: color-mix(in srgb, var(--accent-emerald) 8%, transparent);
}

.is-ok .gw-dot {
  background: var(--accent-emerald);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-emerald) 20%, transparent);
}

.gw-head-status.is-warn {
  color: var(--accent-amber);
  border-color: color-mix(in srgb, var(--accent-amber) 35%, transparent);
  background: color-mix(in srgb, var(--accent-amber) 8%, transparent);
}

.is-warn .gw-dot { background: var(--accent-amber); }

/* 右侧淡化的大图标装饰，不挡内容、不响应鼠标 */
.gw-head-art {
  position: absolute;
  right: 18px;
  top: 50%;
  transform: translateY(-50%) rotate(-8deg);
  color: var(--gw-tone);
  opacity: 0.08;
  pointer-events: none;
}

@media (max-width: 720px) {
  .gw-head {
    align-items: flex-start;
    padding: 16px 18px;
  }

  .gw-head-icon {
    width: 44px;
    height: 44px;
  }

  .gw-head-art {
    display: none;
  }

  .gw-head-status {
    max-width: 100%;
  }
}
</style>
