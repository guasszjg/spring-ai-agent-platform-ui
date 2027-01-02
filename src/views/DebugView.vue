<template>
  <div class="debug-page">
    <header class="debug-header">
      <div class="debug-header-left">
        <router-link :to="{ name: 'dashboard', query: { tab: 'agents' } }" class="btn-back-nav">
          <i class="fa-solid fa-arrow-left"></i>
          <span>{{ $t('m5606') }}</span>
        </router-link>
        <div class="header-agent-badge">
          <h2 class="header-agent-title">
            <AgentAvatar v-if="agent" :name="agent.name" :size="28" />
            <span>{{ agent ? agent.name : $t('m5607') }}</span>
            <span
              v-if="pageTab === 'orchestrate'"
              class="header-tag-pill"
              :class="draftDirty ? 'draft' : 'published'"
              :title="draftDirty ? $t('m5608') + dirtyItems.join('、') : $t('m5609')"
            >
              {{ draftDirty ? $t('m5004') : $t('m5610') }}
            </span>
          </h2>
          <div class="debug-tabs">
            <button type="button" class="debug-tab" :class="{ active: pageTab === 'orchestrate' }" @click="pageTab = 'orchestrate'">{{ $t('m5009') }}</button>
            <button type="button" class="debug-tab" :class="{ active: pageTab === 'logs' }" @click="pageTab = 'logs'">{{ $t('m0217') }}</button>
            <button type="button" class="debug-tab" :class="{ active: pageTab === 'monitor' }" @click="pageTab = 'monitor'">{{ $t('m0262') }}</button>
          <button type="button" class="debug-tab" :class="{ active: pageTab === 'ops' }" @click="pageTab = 'ops'">{{ $t('m2835') }}</button>
          <button type="button" class="debug-tab" :class="{ active: pageTab === 'eval' }" @click="pageTab = 'eval'">{{ $t('m0282') }}</button>
            <button type="button" class="debug-tab" :class="{ active: pageTab === 'api' }" @click="pageTab = 'api'">{{ $t('m5611') }}</button>
          </div>
        </div>
      </div>
      <div class="debug-header-right">
        <LanguageToggle />
        <button class="btn-theme-toggle" @click="toggleTheme">
          <i :class="theme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"></i>
        </button>
        <ModelRoutePicker
          :options="routeOptions"
          :draft="routeDraft"
          :published="publishedRoute"
          :loading="routeOptionsLoading"
          :can-manage-gateway="isSuperAdmin"
          @update:draft="onRouteDraftChange"
          @refresh="loadRouteOptions"
          @reset="resetRouteDraft"
        />
        <div v-if="pageTab === 'orchestrate'" class="model-settings-wrap" ref="settingsWrap">
          <button
            class="btn-model-settings"
            :class="{ 'is-dirty': modelSettingsDirty }"
            type="button"
            :title="modelSettingsDirty ? $t('m5612') : $t('m5613')"
            @click="toggleSettings"
          >
            <i class="fa-solid fa-sliders"></i>
            <span v-if="modelSettingsDirty" class="ms-dirty-dot"></span>
          </button>
          <div v-if="settingsOpen" class="model-settings-panel">
            <div class="ms-header">
              <span>{{ $t('m5613') }}</span>
              <div class="ms-header-actions">
                <button type="button" class="ms-save" @click="saveModelSettings">{{ $t('m2791') }}</button>
                <button type="button" class="ms-close" @click="discardAndClose">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>
            <div class="ms-body">
              <div class="ms-row">
                <label class="switch ms-switch">
                  <input v-model="settings.temperature.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m5614') }} <i class="fa-regular fa-circle-question" :title="$t('m5615')"></i></div>
                <input v-model.number="settings.temperature.value" class="ms-range" type="range" min="0" max="2" step="0.01">
                <input v-model.number="settings.temperature.value" class="ms-num" type="number" min="0" max="2" step="0.01">
              </div>
              <div class="ms-row">
                <label class="switch ms-switch">
                  <input v-model="settings.maxTokens.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m5616') }} <i class="fa-regular fa-circle-question" :title="$t('m5617')"></i></div>
                <input v-model.number="settings.maxTokens.value" class="ms-range" type="range" min="1" max="16384" step="1">
                <input v-model.number="settings.maxTokens.value" class="ms-num" type="number" min="1" max="32768" step="1">
              </div>
              <div class="ms-row">
                <label class="switch ms-switch">
                  <input v-model="settings.topP.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">Top P <i class="fa-regular fa-circle-question" :title="$t('m5618')"></i></div>
                <input v-model.number="settings.topP.value" class="ms-range" type="range" min="0" max="1" step="0.01">
                <input v-model.number="settings.topP.value" class="ms-num" type="number" min="0" max="1" step="0.01">
              </div>
              <div class="ms-row">
                <label class="switch ms-switch">
                  <input v-model="settings.n.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m5619') }} <i class="fa-regular fa-circle-question" :title="$t('m5620')"></i></div>
                <span class="ms-spacer"></span>
                <input v-model.number="settings.n.value" class="ms-num" type="number" min="0" max="8" step="1">
              </div>
              <div class="ms-row">
                <label class="switch ms-switch">
                  <input v-model="settings.frequencyPenalty.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m5621') }} <i class="fa-regular fa-circle-question" :title="$t('m5622')"></i></div>
                <input v-model.number="settings.frequencyPenalty.value" class="ms-range" type="range" min="0" max="2" step="0.01">
                <input v-model.number="settings.frequencyPenalty.value" class="ms-num" type="number" min="0" max="2" step="0.01">
              </div>
              <div class="ms-row">
                <label class="switch ms-switch">
                  <input v-model="settings.responseFormat.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m5623') }} <i class="fa-regular fa-circle-question" :title="$t('m5624')"></i></div>
                <select v-model="settings.responseFormat.value" class="ms-select">
                  <option value="text">{{ $t('m5625') }}</option>
                  <option value="json_object">JSON</option>
                </select>
              </div>
              <div class="ms-row">
                <label class="switch ms-switch">
                  <input v-model="settings.memory.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m3637') }} <i class="fa-regular fa-circle-question" :title="$t('m5626')"></i></div>
                <input v-model.number="settings.memory.value" class="ms-range" type="range" min="1" max="10" step="1" :disabled="!settings.memory.enabled">
                <span class="ms-flag ms-memory-flag">{{ settings.memory.enabled ? settings.memory.value + $t('m5627') : $t('m1828') }}</span>
              </div>
              <div v-if="settings.memory.enabled" class="ms-row ms-row-choice ms-row-sub">
                <label class="switch ms-switch">
                  <input v-model="settings.memoryCompression.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m5628') }} <i class="fa-regular fa-circle-question" :title="$t('m5629')"></i></div>
                <span class="ms-flag">{{ settings.memoryCompression.enabled ? $t('m5630') : $t('m1828') }}</span>
              </div>
              <div class="ms-row ms-row-choice">
                <!-- 通道已开启原生联网时开关锁定为开：这时调试与线上都会原生联网，关开关也没用 -->
                <label class="switch ms-switch" :class="{ 'ms-switch-locked': routedNativeWebSearch }" :title="routedNativeWebSearch ? nativeWebSearchLockedHint : ''">
                  <input v-if="routedNativeWebSearch" type="checkbox" checked disabled>
                  <input v-else v-model="settings.webSearch.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <div class="ms-label">{{ $t('m5631') }} <i class="fa-regular fa-circle-question" :title="routedNativeWebSearch ? nativeWebSearchLockedHint : nativeWebSearchDebugHint"></i></div>
                <span v-if="routedNativeWebSearch" class="ms-flag"><span class="ms-channel-on" :title="nativeWebSearchLockedHint">{{ $t('m5632') }}</span> {{ $t('m1657') }}</span>
                <span v-else class="ms-flag"><span class="ms-debug-only" :title="$t('m5633')">{{ $t('m5634') }}</span> {{ settings.webSearch.enabled ? $t('m1657') : $t('m1828') }}</span>
              </div>
              <div class="ms-row">
                <span class="ms-switch-spacer"></span>
                <div class="ms-label">{{ $t('m5635') }} <i class="fa-regular fa-circle-question" :title="$t('m5636')"></i></div>
                <select v-model="settings.thinking.value" class="ms-select">
                  <option value="OFF">{{ $t('m5637') }}</option>
                  <option value="ON">{{ $t('m5638') }}</option>
                  <option value="AUTO">{{ $t('m5639') }}</option>
                </select>
              </div>
              <div class="ms-row ms-row-headers">
                <label class="switch ms-switch">
                  <input v-model="settings.extraHeaders.enabled" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
                <input v-model="settings.extraHeaders.value" class="ms-text" type="text" autocomplete="off" :placeholder="$t('m5640')">
              </div>
            </div>
            <div class="ms-footer">
              <span class="ms-draft-tip">{{ $t('m5641') }}</span>
              <div class="ms-footer-btns">
                <button type="button" class="ms-cancel" @click="discardAndClose">{{ $t('m0175') }}</button>
                <button type="button" class="ms-save" @click="saveModelSettings">{{ $t('m2791') }}</button>
              </div>
            </div>
          </div>
        </div>
        <button
          v-if="pageTab === 'orchestrate' && draftDirty"
          type="button"
          class="btn-discard-draft"
          :title="$t('m5642') + dirtyItems.join('、') + $t('m5643')"
          @click="discardAllDrafts"
        >
          <span>{{ $t('m5644') }}</span>
        </button>
        <button
          v-if="pageTab === 'orchestrate'"
          class="btn-publish"
          :disabled="!agent || !draftDirty || !canEditAgent"
          :title="!canEditAgent ? $t('m5645') : (draftDirty ? $t('m5646') + dirtyItems.join('、') : $t('m5647'))"
          @click="openPublishDialog"
        >
          <span>{{ $t('m5648') }}</span>
        </button>
      </div>
    </header>

    <main v-show="pageTab === 'orchestrate'" class="debug-main-layout" ref="layoutRef">
      <section class="orchestration-pane" ref="leftPane" :style="leftWidth ? { width: leftWidth + 'px' } : {}">
        <div v-if="agent && !canEditAgent" class="readonly-agent-banner">
          <i class="fa-solid fa-lock"></i>
          <div class="readonly-agent-text">
            <strong>{{ agent.isSystem ? $t('m5649') : $t('m5650') }}{{ $t('m5651') }}</strong>
            <span>{{ $t('m5652') }}</span>
          </div>
          <button type="button" class="readonly-agent-copy" :disabled="copyingAgent" @click="copyToMyAgent">
            <i class="fa-regular fa-copy"></i> {{ copyingAgent ? $t('m5653') : $t('m5654') }}
          </button>
        </div>
        <div class="config-card-section prompt-editor-card">
          <div class="section-header-row">
            <div class="section-title">
              <span>{{ $t('m5655') }}</span>
              <span v-if="onlineVersion" class="pv-online-chip" :title="$t('m5656') + onlineVersion.versionNo">{{ $t('m5657') }}{{ onlineVersion.versionNo }}</span>
              <span v-if="promptDirty" class="pv-dirty-chip" :title="$t('m5658')">{{ $t('m5004') }}</span>
            </div>
            <div class="pv-header-actions">
              <button class="btn-section-action" :title="$t('m5659')" @click="openVersions"><i class="fa-solid fa-clock-rotate-left"></i><span>{{ $t('m4526') }}</span></button>
              <button class="btn-section-action" @click="optimizePrompt"><i class="fa-solid fa-wand-magic-sparkles"></i><span>{{ $t('m0389') }}</span></button>
            </div>
          </div>
          <div v-if="aiPromptState.active || aiPromptState.bannerVisible" class="ai-prompt-live-bar" :class="{ 'is-done': !aiPromptState.active }">
            <div class="ai-prompt-live-left">
              <span class="ai-copilot-hud-dot" :style="!aiPromptState.active ? { background: '#10b981', animation: 'none' } : undefined"></span>
              <span v-if="aiPromptState.active">
                {{ aiPromptState.phase === 'select' ? $t('m5660') : (aiPromptState.phase === 'clear' ? $t('m5661') : $t('m5662', { p0: aiPromptState.progress })) }}
              </span>
              <span v-else>{{ $t('m5663') }}</span>
            </div>
            <div v-if="!aiPromptState.active" class="ai-prompt-live-actions">
              <button v-if="aiPromptState.lastAiPrompt" type="button" class="ai-prompt-live-btn" @click="replayAiPromptDraft">{{ $t('m5664') }}</button>
              <button v-if="aiPromptState.prevDraft !== null" type="button" class="ai-prompt-live-btn" @click="revertAiPromptDraft">{{ $t('m5665') }}</button>
            </div>
            <div v-if="aiPromptState.active && aiPromptState.phase === 'type'" class="ai-prompt-live-progress" :style="{ width: aiPromptState.progress + '%' }"></div>
          </div>
          <textarea ref="promptTextareaRef" v-model="prompt" class="prompt-textarea" :placeholder="$t('m5666')"></textarea>
          <div class="prompt-footer">
            <span>{{ prompt.length }} {{ $t('m1954') }}</span>
            <span style="font-size: 11px;">{{ $t('m5667') }}</span>
          </div>
        </div>
        <div class="config-card-section" data-copilot-section="variables">
          <div class="section-header-row">
            <div class="section-title">
              <span>{{ $t('m5668') }}</span>
              <span v-if="variablesDirty" class="pv-dirty-chip" :title="$t('m5669')">{{ $t('m5004') }}</span>
            </div>
            <div class="section-tools-header-right">
              <span v-if="promptVariables.length" class="tools-count-badge">{{ promptVariables.length }} {{ $t('m5670') }}</span>
              <span v-if="promptVariables.length" class="tools-header-divider">|</span>
              <button ref="varAddBtnRef" type="button" class="btn-tools-add" @click="openAddVariableModal">
                <i class="fa-solid fa-plus"></i>
                <span>{{ $t('m1520') }}</span>
              </button>
            </div>
          </div>
          <p class="section-hint var-section-hint">{{ $t('m5671') }}</p>
          <div class="var-group-head">
            <span class="var-group-label">{{ $t('m5672') }}</span>
            <span class="var-group-note">{{ $t('m5673') }}</span>
          </div>
          <div class="var-builtin-grid">
            <button
              v-for="bv in BUILTIN_VARIABLES"
              :key="bv.key"
              type="button"
              class="var-builtin-card"
              :title="$t('m5674', { p0: bv.desc })"
              @click="insertVariableToPrompt(bv.key)"
            >
              <code class="var-builtin-token">{{ formatVarToken(bv.key) }}</code>
              <span class="var-builtin-label">{{ bv.label }}</span>
            </button>
          </div>
          <template v-if="promptVariables.length">
            <div class="var-group-head" style="margin-top: 12px;">
              <span class="var-group-label">{{ $t('m5675') }}</span>
            </div>
            <div class="custom-var-list">
              <div v-for="(v, idx) in promptVariables" :key="v.key" class="custom-var-row" :data-var-key="v.key">
                <button
                  type="button"
                  class="var-chip var-chip-clickable var-chip-custom"
                  :title="$t('m5676', { p0: v.key })"
                  @click="insertVariableToPrompt(v.key)"
                >
                  <span>{{ formatVarToken(v.key) }}</span>
                </button>
                <div class="custom-var-meta">
                  <span class="custom-var-name" :title="v.label">
                    {{ v.label || v.key }}
                    <span v-if="v.required" class="custom-var-req">{{ $t('m0083') }}</span>
                  </span>
                  <span class="custom-var-sub">
                    {{ variableTypeLabel(v.type) }}
                    <template v-if="v.defaultValue"> {{ $t('m5677') }}{{ v.defaultValue }}</template>
                  </span>
                </div>
                <div class="custom-var-actions">
                  <button type="button" class="var-icon-btn" :title="$t('m5678')" @click="openEditVariableModal(v, idx)">
                    <i class="fa-regular fa-pen-to-square"></i>
                  </button>
                  <button type="button" class="var-icon-btn danger" :title="$t('m4907')" @click="deleteVariable(idx)">
                    <i class="fa-regular fa-trash-can"></i>
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>
        <div class="config-card-section" data-copilot-section="kb">
          <div class="section-header-row">
            <div class="section-title">
              <span>{{ $t('m0385') }}</span>
              <span v-if="boundSource" class="kb-source-chip" :class="boundSource === 'DIFY' ? 'dify' : 'native'">{{ kbSourceLabel(boundSource) }}</span>
              <span v-if="kbDirty || kbModeDirty" class="pv-dirty-chip" :title="$t('m5679')">{{ $t('m5004') }}</span>
            </div>
            <div class="section-tools-header-right">
              <span class="tools-count-badge">{{ boundKnowledgeBases.length }} {{ $t('m2538') }}</span>
              <span class="tools-header-divider">|</span>
              <button type="button" class="btn-tools-add" @click="openAddKnowledgeModal">
                <i class="fa-solid fa-plus"></i>
                <span>{{ $t('m1520') }}</span>
              </button>
            </div>
          </div>
          <div v-if="agentActionPreview?.kind === 'agent_kb_preview'" class="config-card-section assistant-kb-preview" role="region" :aria-label="$t('m5680')">
            <strong>{{ agentActionPreview.operation === 'unbind' ? $t('m5681') : $t('m5682') }}</strong>
            <p class="section-hint">{{ agentActionPreview.kbName }}</p>
            <p v-if="agentActionPreviewError" role="alert">{{ agentActionPreviewError }}</p>
            <button type="button" class="btn-secondary" :disabled="agentActionPreviewBusy" @click="closeAgentActionPreview">{{ $t('m2043') }}</button>
            <button type="button" class="btn-tools-add" :disabled="agentActionPreviewBusy" @click="confirmAgentActionPreview">
              {{ agentActionPreviewBusy ? $t('m3050') : $t('m2045') }}
            </button>
          </div>
          <p v-if="!boundKnowledgeBases.length" class="section-hint">{{ $t('m5683') }}</p>
          <div v-else class="kb-bound-list">
            <div
              v-for="kb in boundKnowledgeBases"
              :key="kb.id"
              class="knowledge-item-card"
              :data-copilot-kb="kb.id"
            >
              <div class="knowledge-meta">
                <i class="fa-solid fa-book" style="color: #ec4899;"></i>
                <span>{{ kb.name }}</span>
              </div>
              <div class="tool-right">
                <span class="knowledge-badge">{{ knowledgeBadge(kb) }}</span>
                <button
                  type="button"
                  class="btn-tool-action btn-tool-delete"
                  :title="$t('m0909')"
                  @click.stop="unbindKnowledgeBase(kb)"
                >
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- 检索与 FAQ 直答策略面板 -->
          <div v-if="boundKnowledgeBases.length" class="kb-strategy-panel" :class="{ 'is-dirty': faqDirectDirty || kbModeDirty || policyDirty || visionDirty || entityModeDirty }">
            <!-- Row 1: 检索方式 -->
            <div class="kb-strategy-row">
              <div class="kb-strategy-label-group">
                <span class="kb-strategy-label">{{ $t('m0843') }}</span>
              </div>
              <div class="kb-seg-control">
                <button
                  type="button"
                  class="kb-seg-btn"
                  :class="{ active: knowledgeMode === 'PRE_RETRIEVE' }"
                  :title="$t('m5684')"
                  @click="setKnowledgeMode('PRE_RETRIEVE')"
                >{{ $t('m0422') }}</button>
                <button
                  type="button"
                  class="kb-seg-btn"
                  :class="{ active: knowledgeMode === 'AGENTIC' }"
                  :title="$t('m5685')"
                  @click="setKnowledgeMode('AGENTIC')"
                >{{ $t('m0423') }}</button>
                <button
                  type="button"
                  class="kb-seg-btn"
                  :class="{ active: knowledgeMode === 'VERIFIED' }"
                  :disabled="!deepFeature.enabled && knowledgeMode !== 'VERIFIED'"
                  @click="setKnowledgeMode('VERIFIED')"
                >{{ $t('deep.mode') }}<span v-if="!deepFeature.enabled" class="kb-pro-tag">{{ $t('deep.pro') }}</span></button>
                <i
                  v-if="!deepFeature.enabled"
                  class="fa-regular fa-circle-question kb-help-icon"
                  tabindex="0"
                  :title="$t('deep.proHint')"
                  :aria-label="$t('deep.proHint')"
                ></i>
              </div>
            </div>
            <p v-if="knowledgeMode === 'AGENTIC'" class="kb-strategy-note" :class="{ 'is-warn': !routedSupportsTools }">
              <template v-if="routedSupportsTools">{{ $t('m5686') }}</template>
              <template v-else><i class="fa-solid fa-circle-info"></i> {{ $t('m5687') }}</template>
            </p>

            <VerifiedPolicyPanel v-if="knowledgeMode === 'VERIFIED'" v-model="policyDraft" :agent-id="agent?.id || ''"
              :provider-id="routeDraft.primaryProviderId || ''" :model-name="routeDraft.primaryProviderId ? routeDraft.modelName || '' : ''" />

            <div class="kb-strategy-divider"></div>

            <!-- Row 2: FAQ 优先直答 -->
            <div class="kb-strategy-row">
              <div class="kb-strategy-label-group">
                <span class="kb-strategy-label is-strong">{{ $t('m5688') }}</span>
                <i
                  class="fa-regular fa-circle-question kb-help-icon"
                  :title="$t('m5689')"
                ></i>
                <span
                  v-if="faqDirectDirty"
                  class="faq-draft-pill"
                  :title="$t('m5690')"
                >{{ $t('m5004') }}</span>
                <button
                  v-if="faqDirectDirty"
                  type="button"
                  class="faq-draft-revert"
                  :title="$t('m5691')"
                  @click.prevent="revertFaqDraft"
                >{{ $t('m1241') }}</button>
              </div>
              <label class="switch switch-sm">
                <input v-model="faqDraft.faqDirectAnswer" type="checkbox">
                <span class="slider-toggle"></span>
              </label>
            </div>

            <!-- Expanded FAQ Sub-options -->
            <div v-if="faqDraft.faqDirectAnswer" class="faq-sub-settings">
              <div class="faq-sub-row">
                <div class="kb-strategy-label-group">
                  <span class="faq-sub-label">{{ $t('m2695') }}</span>
                  <i
                    class="fa-regular fa-circle-question kb-help-icon"
                    :title="$t('m5692')"
                  ></i>
                </div>
                <div class="faq-threshold-control">
                  <input
                    v-model.number="faqDraft.faqDirectThreshold"
                    type="range"
                    min="0.80"
                    max="0.99"
                    step="0.01"
                    class="faq-threshold-slider"
                    @change="clampFaqDraftThreshold"
                  >
                  <input
                    v-model.number="faqDraft.faqDirectThreshold"
                    type="number"
                    min="0.80"
                    max="0.99"
                    step="0.01"
                    class="faq-threshold-input"
                    @change="clampFaqDraftThreshold"
                  >
                </div>
              </div>

              <div class="faq-sub-row">
                <div class="kb-strategy-label-group">
                  <span class="faq-sub-label">{{ $t('m5693') }}</span>
                </div>
                <div class="kb-seg-control is-compact">
                  <button
                    type="button"
                    class="kb-seg-btn"
                    :class="{ active: faqDraft.faqDirectMissMode !== 'FIXED' }"
                    :title="$t('m5694')"
                    @click="faqDraft.faqDirectMissMode = 'FALLBACK'"
                  >{{ $t('m0431') }}</button>
                  <button
                    type="button"
                    class="kb-seg-btn"
                    :class="{ active: faqDraft.faqDirectMissMode === 'FIXED' }"
                    :title="$t('m5695')"
                    @click="faqDraft.faqDirectMissMode = 'FIXED'"
                  >{{ $t('m0430') }}</button>
                </div>
              </div>

              <div v-if="faqDraft.faqDirectMissMode === 'FIXED'" class="faq-miss-reply-box">
                <textarea
                  v-model="faqDraft.faqDirectMissReply"
                  rows="2"
                  maxlength="500"
                  class="faq-miss-textarea"
                  :placeholder="FAQ_MISS_DEFAULT_REPLY"
                ></textarea>
                <div class="faq-miss-footer">
                  <span :title="$t('m5696')">{{ $t('m5697') }}</span>
                  <span class="faq-miss-count">{{ (faqDraft.faqDirectMissReply || '').length }}/500</span>
                </div>
              </div>

              <div class="faq-sub-row">
                <div class="kb-strategy-label-group">
                  <span class="faq-sub-label">{{ $t('m5698') }}</span>
                  <i
                    class="fa-regular fa-circle-question kb-help-icon"
                    :title="$t('m5699')"
                  ></i>
                </div>
                <label class="switch switch-sm">
                  <input v-model="faqDraft.faqDirectSkipOnPrompt" type="checkbox">
                  <span class="slider-toggle"></span>
                </label>
              </div>

              <!-- 仅测试直答：只调用直答匹配，不调用模型，不写会话和命中统计 -->
              <div class="faq-test-box">
                <div class="faq-test-row">
                  <input
                    v-model="faqTestMessage"
                    class="faq-test-input"
                    maxlength="500"
                    :placeholder="$t('m5700')"
                    @keydown.enter.prevent="runFaqDirectTest"
                  >
                  <button
                    type="button"
                    class="kb-seg-btn faq-test-btn"
                    :title="$t('m5701')"
                    :disabled="faqTesting || !faqTestMessage.trim()"
                    @click="runFaqDirectTest"
                  >{{ faqTesting ? $t('m0967') : $t('m5702') }}</button>
                </div>
                <div v-if="faqTestError" class="faq-test-result is-miss">{{ faqTestError }}</div>
                <div v-else-if="faqTestResult" class="faq-test-result" :class="faqTestResult.hit ? 'is-hit' : 'is-miss'">
                  <div class="faq-test-head">
                    <template v-if="faqTestResult.hit">
                      {{ $t('m5703') }} {{ faqMethodLabel(faqTestResult.method) }}
                      <span v-if="faqTestResult.method !== 'exact'"> {{ $t('m0354') }} {{ faqTestResult.similarity }}</span>
                    </template>
                    <template v-else>{{ $t('m2843') }}{{ faqTestResult.technical ? $t('m5704') : '' }}</template>
                  </div>
                  <div v-if="faqTestResult.hit" class="faq-test-line">
                    {{ $t('m5705') }}{{ faqTestResult.standardQuestion }}」
                    <span v-if="faqTestResult.viaAlias"> {{ $t('m5706') }}{{ faqTestResult.matchedQuestion }}」</span>
                  </div>
                  <div class="faq-test-line">{{ faqTestResult.reason }}</div>
                  <div class="faq-test-stages">
                    {{ $t('m5707') }}{{ faqTestStage('exact') }} {{ $t('m5708') }}{{ faqTestStage('vector') }} {{ $t('m5709') }}{{ faqTestStage('lexical') }}
                  </div>
                  <div
                    v-for="(c, i) in (faqTestResult.diagnostics?.candidates || [])"
                    :key="c.faqId + i"
                    class="faq-test-cand"
                  >
                    {{ $t('m0243') }}{{ i + 1 }}{{ $t('m5710') }} {{ c.similarity }}「{{ c.standardQuestion }}」
                    <span v-if="c.alias">{{ $t('m5711') }}{{ c.matchedQuestion }}」）</span>
                    <span v-if="c.strictOnly">{{ $t('m5712') }}</span>
                  </div>
                  <div class="faq-test-meta">
                    {{ $t('m5713') }} {{ faqTestResult.diagnostics?.questionCount ?? 0 }} {{ $t('m5714') }} {{ faqTestResult.diagnostics?.aliasCount ?? 0 }} {{ $t('m5715') }}{{ faqTestResult.diagnostics?.vectorStatus || $t('m5716') }}
                    <span v-if="faqTestResult.diagnostics?.gap != null"> {{ $t('m5717') }} {{ faqTestResult.diagnostics.gap }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="kb-strategy-divider"></div>

            <!-- Row 3: 结构化名单的回答方式：草稿，发布上线后线上生效 -->
            <div class="kb-strategy-row">
              <div class="kb-strategy-label-group">
                <span class="kb-strategy-label is-strong">{{ $t('m5718') }}</span>
                <i
                  class="fa-regular fa-circle-question kb-help-icon"
                  :title="$t('m5719')"
                ></i>
                <span v-if="entityModeDirty" class="faq-draft-pill" :title="$t('m5690')">{{ $t('m5004') }}</span>
                <button
                  v-if="entityModeDirty"
                  type="button"
                  class="faq-draft-revert"
                  :title="$t('m5691')"
                  @click.prevent="entityModeDraft = entityModePublished"
                >{{ $t('m1241') }}</button>
              </div>
              <div class="kb-seg-control" role="radiogroup" :aria-label="$t('m5720')">
                <button
                  v-for="opt in ENTITY_MODE_OPTIONS"
                  :key="opt.value"
                  type="button"
                  role="radio"
                  class="kb-seg-btn"
                  :class="{ active: entityModeDraft === opt.value }"
                  :aria-checked="entityModeDraft === opt.value"
                  :title="opt.tip"
                  @click="entityModeDraft = opt.value"
                >{{ opt.label }}</button>
              </div>
            </div>

            <div class="kb-strategy-divider"></div>

            <!-- Row 4: 按需看图（M3）：和 FAQ 直答一样是草稿，发布上线后线上生效 -->
            <div class="kb-strategy-row">
              <div class="kb-strategy-label-group">
                <span id="vision-answer-label" class="kb-strategy-label is-strong">{{ $t('m5721') }}</span>
                <i
                  class="fa-regular fa-circle-question kb-help-icon"
                  :title="$t('m5722')"
                ></i>
                <span
                  v-if="visionDirty"
                  class="faq-draft-pill"
                  :title="$t('m5690')"
                >{{ $t('m5004') }}</span>
                <button
                  v-if="visionDirty"
                  type="button"
                  class="faq-draft-revert"
                  :title="$t('m5691')"
                  @click.prevent="revertVisionDraft"
                >{{ $t('m1241') }}</button>
              </div>
              <label class="switch switch-sm">
                <input
                  v-model="visionDraft.visionAnswer"
                  type="checkbox"
                  role="switch"
                  aria-labelledby="vision-answer-label"
                >
                <span class="slider-toggle"></span>
              </label>
            </div>
            <p v-if="visionAgenticWarn" class="kb-strategy-note is-warn">
              <i class="fa-solid fa-circle-info"></i> {{ $t('m5723') }}
            </p>
            <div v-if="visionDraft.visionAnswer" class="faq-sub-settings">
              <div class="faq-sub-row">
                <div class="kb-strategy-label-group">
                  <label class="faq-sub-label" for="vision-daily-limit">{{ $t('m5724') }}</label>
                  <i
                    class="fa-regular fa-circle-question kb-help-icon"
                    :title="$t('m5725')"
                  ></i>
                </div>
                <div class="faq-threshold-control">
                  <input
                    id="vision-daily-limit"
                    v-model.number="visionDraft.visionDailyLimit"
                    type="number"
                    min="1"
                    max="100000"
                    step="1"
                    inputmode="numeric"
                    class="faq-threshold-input vision-limit-input"
                    @change="clampVisionLimit"
                  >
                  <span class="faq-sub-label">{{ $t('m0273') }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="config-card-section" data-copilot-section="skills">
          <div class="section-header-row">
            <div class="section-title">
              <span>{{ $t('m5726') }}</span>
              <span v-if="skillsDirty" class="pv-dirty-chip" :title="$t('m5727')">{{ $t('m5004') }}</span>
            </div>
            <div class="section-tools-header-right">
              <span class="tools-count-badge">{{ boundSkills.length }} {{ $t('m2538') }}</span>
              <span class="tools-header-divider">|</span>
              <button type="button" class="btn-tools-add" @click="openAddSkillModal">
                <i class="fa-solid fa-plus"></i>
                <span>{{ $t('m1520') }}</span>
              </button>
            </div>
          </div>
          <p v-if="!boundSkills.length" class="section-hint">{{ $t('m5728') }}</p>
          <p v-else-if="!routedSupportsTools" class="section-hint tools-channel-hint">
            <i class="fa-solid fa-circle-info"></i> {{ $t('m5729') }}
          </p>
          <div v-for="skill in boundSkills" :key="skill.id" class="knowledge-item-card skill-item-card">
            <div class="knowledge-meta">
              <i class="fa-solid fa-wand-magic-sparkles" style="color: #8b5cf6;"></i>
              <span :title="skill.description">{{ skill.name }}</span>
              <span v-if="skill.missing" class="tool-unavailable-tag">{{ $t('m4574') }}</span>
              <span v-else-if="!skill.enabled" class="tool-unavailable-tag">{{ $t('m0185') }}</span>
            </div>
            <div class="tool-right">
              <span
                v-if="missingSkillTools(skill).length"
                class="skill-missing-tools"
                :title="$t('m5730') + missingSkillTools(skill).join('、')"
              >
                <i class="fa-solid fa-triangle-exclamation"></i> {{ $t('m5731') }} {{ missingSkillTools(skill).length }} {{ $t('m3004') }}
              </span>
              <button
                type="button"
                class="btn-tool-action btn-tool-delete"
                :title="$t('m0909')"
                @click.stop="unbindSkill(skill)"
              >
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>
          </div>
        </div>
        <div class="config-card-section" data-copilot-section="tools">
          <div class="section-header-row">
            <div class="section-title">
              <span>{{ $t('m0796') }}</span>
              <i class="fa-regular fa-circle-question section-title-help" :title="$t('m5732')"></i>
              <span v-if="toolsDirty" class="pv-dirty-chip" :title="$t('m5733')">{{ $t('m5004') }}</span>
            </div>
            <div class="section-tools-header-right">
              <span class="tools-count-badge">{{ enabledToolsCount }}/{{ tools.length }} {{ $t('m0187') }}</span>
              <span class="tools-header-divider">|</span>
              <button type="button" class="btn-tools-add" @click="openAddToolModal">
                <i class="fa-solid fa-plus"></i>
                <span>{{ $t('m1520') }}</span>
              </button>
            </div>
          </div>
          <p v-if="!routedSupportsTools && enabledToolsCount > 0" class="section-hint tools-channel-hint">
            <i class="fa-solid fa-circle-info"></i>
            {{ $t('m5734') }}{{ routedChannel || $t('m0720') }}{{ $t('m5735') }}
          </p>
          <p v-for="hint in duplicateToolHints" :key="hint" class="section-hint tools-channel-hint">
            <i class="fa-solid fa-triangle-exclamation"></i>
            {{ hint }}{{ $t('m5736') }}
          </p>
          <div v-if="agentActionPreview?.kind === 'agent_tools_preview'" class="config-card-section assistant-tool-preview" role="region" :aria-label="$t('m5737')">
            <strong>{{ $t('m5738') }}</strong>
            <p v-for="(change, index) in agentActionPreview.toolChanges" :key="change.code || change.id || index" class="section-hint">
              {{ change.title || change.name || change.code }} · {{ change.before ? $t('m5638') : $t('m0381') }} → {{ change.after ? $t('m5638') : $t('m0381') }}
            </p>
            <p v-if="agentActionPreviewError" role="alert">{{ agentActionPreviewError }}</p>
            <button type="button" class="btn-secondary" :disabled="agentActionPreviewBusy" @click="closeAgentActionPreview">{{ $t('m2043') }}</button>
            <button type="button" class="btn-tools-add" :disabled="agentActionPreviewBusy" @click="confirmAgentActionPreview">
              {{ agentActionPreviewBusy ? $t('m3050') : $t('m2045') }}
            </button>
          </div>
          <div class="tools-grid">
            <div
              v-for="tool in tools"
              :key="tool.id || tool.code || tool.name"
              class="tool-item-card"
              :data-copilot-tool="tool.code || tool.name"
              :class="{ 'tool-disabled': !tool.enabled || tool.unavailable }"
              :title="tool.unavailable ? $t('m5739') : ''"
            >
              <div class="tool-left">
                <ToolGlyph :code="tool.code" :icon="tool.icon" :icon-class="tool.iconClass" :custom-icon="tool.customIcon" />
                <div class="tool-info-text">
                  <span class="tool-prefix">{{ tool.prefix }}</span>
                  <span class="tool-title">{{ tool.title }}</span>
                  <span v-if="boundParamCount(tool)" class="tool-bound-tag" :title="boundParamTitle(tool)">{{ $t('m5668') }} {{ boundParamCount(tool) }}</span>
                  <span v-if="tool.unavailable" class="tool-unavailable-tag">{{ $t('m2341') }}</span>
                  <i v-else-if="tool.help" class="fa-regular fa-circle-question tool-help-icon" :title="tool.help"></i>
                </div>
              </div>
              <div class="tool-right">
                <div class="tool-hover-actions">
                  <button
                    v-if="tool.code !== 'hot_list' && (tool.category !== 'MCP' || !tool.unavailable)"
                    type="button"
                    class="btn-tool-action btn-tool-sliders"
                    :title="tool.category === 'MCP' ? $t('m5740') : $t('m5741')"
                    @click.stop="openToolSettings(tool)"
                  >
                    <i class="fa-solid fa-sliders"></i>
                  </button>
                  <button
                    type="button"
                    class="btn-tool-action btn-tool-delete"
                    :title="$t('m5742')"
                    @click.stop="deleteTool(tool)"
                  >
                    <i class="fa-regular fa-trash-can"></i>
                  </button>
                </div>
                <label class="switch" @click.stop>
                  <input
                    v-model="tool.enabled"
                    type="checkbox"
                    @change="toggleToolEnabled(tool)"
                  >
                  <span class="slider-toggle"></span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="resize-divider" @mousedown.prevent="startDrag"></div>

      <section class="preview-pane">
        <div class="preview-header">
          <div class="preview-header-left">
            <div class="preview-subtabs" role="tablist">
              <button
                type="button"
                role="tab"
                class="preview-subtab"
                :class="{ active: previewTab === 'chat' }"
                @click="previewTab = 'chat'"
              >
                <i class="fa-regular fa-comments"></i> {{ $t('m5743') }}
              </button>
              <button
                type="button"
                role="tab"
                class="preview-subtab"
                :class="{ active: previewTab === 'trace' }"
                @click="previewTab = 'trace'"
              >
                <i class="fa-solid fa-diagram-project"></i> {{ $t('m5744') }}
                <span v-if="sending && activeLiveTrace" class="subtab-dot live" :title="$t('m5745')"></span>
                <span v-else-if="selectedTrace?.status === 'error'" class="subtab-dot error" :title="$t('m5746')"></span>
                <span v-else-if="traceTurns.length" class="subtab-count">{{ traceTurns.length }}</span>
              </button>
            </div>
            <p class="preview-hint">
              {{ draftDirty ? ($t('m5747') + dirtyItems.join('、') + '）') : $t('m5748') }}
            </p>
          </div>
          <div class="preview-header-actions">
            <button
              type="button"
              class="memory-chip"
              :class="{ off: !traceEnabled }"
              :title="traceEnabled ? $t('m5749') : $t('m5750')"
              @click="toggleTraceEnabled"
            >
              <i class="fa-solid fa-diagram-project"></i>
              {{ traceEnabled ? $t('m5751') : $t('m5752') }}
            </button>
            <button
              type="button"
              class="memory-chip"
              :class="{ off: !streamMode }"
              :title="streamMode ? $t('m5753') : $t('m5754')"
              @click="toggleStreamMode"
            >
              <i class="fa-solid fa-bolt"></i>
              {{ streamMode ? $t('m5755') : $t('m5756') }}
            </button>
            <button
              type="button"
              class="memory-chip"
              :class="{ off: !memoryTurns }"
              :title="memoryTurns ? (memoryCompressionEnabled ? $t('m5757', { p0: memoryTurns }) : $t('m5758', { p0: memoryTurns })) : $t('m5759')"
              @click="openSettings"
            >
              <i class="fa-solid fa-clock-rotate-left"></i>
              {{ memoryTurns ? (memoryCompressionEnabled ? $t('m5760', { p0: memoryTurns }) : $t('m5761', { p0: memoryTurns })) : $t('m5762') }}
            </button>
            <button class="btn-icon-round" :title="$t('m5162')" @click="resetChat"><i class="fa-solid fa-rotate-right"></i></button>
          </div>
        </div>
        <div v-if="previewTab === 'trace'" class="trace-pane-scroll">
          <div v-if="!traceEnabled" class="trace-off-banner">
            <span><i class="fa-solid fa-circle-info"></i> {{ $t('m5763') }}</span>
            <button type="button" class="trace-enable-btn" @click="toggleTraceEnabled">{{ $t('m5764') }}</button>
          </div>
          <div v-if="traceTurns.length > 1" class="trace-turn-bar">
            <label class="trace-turn-label">{{ $t('m5765') }}</label>
            <select v-model="selectedTraceTurnId" class="trace-turn-select">
              <option v-for="t in traceTurns" :key="t.id" :value="t.id">
                {{ $t('m0243') }} {{ t.round }} {{ $t('m4478') }} {{ t.questionPreview }} ({{ t.status === 'running' ? $t('m0781') : (t.status === 'error' ? $t('m0323') : t.durationText) }})
              </option>
            </select>
            <button type="button" class="trace-back-btn" @click="previewTab = 'chat'">
              <i class="fa-solid fa-arrow-left"></i> {{ $t('m5766') }}
            </button>
          </div>
          <CallTracePanel :trace="selectedTrace" :live="isSelectedTraceLive" />
        </div>
        <div v-if="previewTab === 'chat' && promptVariables.length" class="debug-vars-panel" :class="{ open: debugVarsOpen, warn: missingRequiredVars.length }">
          <div class="debug-vars-head" @click="debugVarsOpen = !debugVarsOpen">
            <div class="debug-vars-title">
              <i class="fa-solid fa-sliders"></i>
              <span>{{ $t('m5767') }}</span>
              <span class="debug-vars-count">{{ promptVariables.length }}</span>
              <span v-if="missingRequiredVars.length" class="debug-vars-warn-badge">
                <i class="fa-solid fa-circle-exclamation"></i> {{ missingRequiredVars.length }} {{ $t('m5768') }}
              </span>
              <span v-else-if="!debugVarsOpen && filledVarSummary" class="debug-vars-summary" :title="filledVarSummary">
                {{ filledVarSummary }}
              </span>
            </div>
            <div class="debug-vars-head-actions" @click.stop>
              <button v-if="debugVarsOpen" type="button" class="debug-vars-reset" :title="$t('m5769')" @click="resetVariableValues">
                <i class="fa-solid fa-rotate-left"></i> {{ $t('m5770') }}
              </button>
              <button type="button" class="debug-vars-toggle" @click="debugVarsOpen = !debugVarsOpen">
                <i :class="debugVarsOpen ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'"></i>
              </button>
            </div>
          </div>
          <div v-if="debugVarsOpen" class="debug-vars-grid">
            <div v-for="v in promptVariables" :key="v.key" class="debug-var-field" :class="{ full: v.type === 'paragraph' }">
              <label class="debug-var-label">
                <span>{{ v.label || v.key }}</span>
                <span v-if="v.required" class="debug-var-req">*</span>
                <code>{{ formatVarToken(v.key) }}</code>
              </label>
              <select v-if="v.type === 'select'" v-model="variableValues[v.key]" class="debug-var-input">
                <option value="">{{ v.placeholder || $t('m5771') }}</option>
                <option v-for="opt in (v.options || [])" :key="opt" :value="opt">{{ opt }}</option>
              </select>
              <textarea
                v-else-if="v.type === 'paragraph'"
                v-model="variableValues[v.key]"
                class="debug-var-input debug-var-textarea"
                rows="2"
                :placeholder="v.placeholder || (v.defaultValue ? $t('m5772', { p0: v.defaultValue }) : $t('m5773', { p0: v.label || v.key }))"
              ></textarea>
              <input
                v-else
                v-model="variableValues[v.key]"
                :type="v.type === 'number' ? 'number' : 'text'"
                class="debug-var-input"
                :placeholder="v.placeholder || (v.defaultValue ? $t('m5772', { p0: v.defaultValue }) : $t('m5773', { p0: v.label || v.key }))"
              >
            </div>
          </div>
        </div>
        <div v-show="previewTab === 'chat'" class="chat-history-scroll" ref="streamRef">
          <div v-if="!messages.length && !sending" class="chat-empty chat-empty-mascot">
            <AgentMascot :size="56" animated />
            <strong>{{ agent?.name || $t('m0251') }}</strong>
            <span>{{ $t('m5774') }}</span>
          </div>
          <div v-for="(msg, i) in messages" :key="i" class="chat-msg-row" :class="msg.role === 'user' ? 'chat-msg-user' : 'chat-msg-bot'">
            <div class="msg-avatar" :class="msg.role === 'user' ? 'msg-avatar-user' : 'msg-avatar-bot'">
              <User v-if="msg.role === 'user'" :size="15" :stroke-width="1.75" />
              <AgentMascot v-else :size="22" />
            </div>
            <div class="msg-content-wrapper">
              <div v-if="msg.searches && msg.searches.length" class="msg-tool-chip msg-search-chip" :title="msg.searches.join('\n')"><i class="fa-solid fa-book-open"></i> {{ $t('m5775') }}{{ msg.searches.length }}：{{ msg.searches.join(' / ') }}</div>
              <div v-if="msg.skills && msg.skills.length" class="msg-tool-chip msg-skill-chip"><i class="fa-solid fa-wand-magic-sparkles"></i> {{ $t('m5776') }} {{ msg.skills.join('、') }}</div>
              <div v-if="msg.meta && msg.meta.source === 'FAQ'" class="msg-tool-chip msg-faq-direct-chip" :title="'FAQ ID: ' + (msg.meta.faqId || '')"><i class="fa-solid fa-bolt"></i> {{ $t('m2943') }}{{ msg.meta.faqMatch === 'exact' ? $t('m5777') : ((msg.meta.faqMatch === 'lexical' ? $t('m5778') : '') + (msg.meta.faqSimilarity != null ? $t('m5779') + Number(msg.meta.faqSimilarity).toFixed(2) : '')) }}{{ $t('m5780') }}</div>
              <div v-if="msg.meta && msg.meta.source === 'FAQ_MISS'" class="msg-tool-chip msg-faq-direct-chip"><i class="fa-solid fa-circle-minus"></i> {{ $t('m5781') }}</div>
              <div v-if="toolTextWithoutSkills(msg.tool)" class="msg-tool-chip"><i class="fa-solid fa-circle-check" style="color: var(--accent-emerald);"></i> {{ $t('m5782') }} {{ toolTextWithoutSkills(msg.tool) }}</div>
              <div class="msg-bubble" :class="{ 'md-body': msg.role === 'assistant' }" v-html="msg.html"></div>
              <NavigationMap v-if="msg.navigation" :route="msg.navigation" @loaded="scrollToBottom" />
              <FaqMediaGallery
                v-if="(msg.images && msg.images.length) || (msg.videos && msg.videos.length)"
                :images="msg.images"
                :videos="msg.videos"
              />
              <ReferenceFigures v-if="msg.attachments && msg.attachments.length" :attachments="msg.attachments" />
              <DeepSummary v-if="msg.role === 'assistant' && msg.trace" :trace="msg.trace" />
              <div v-if="msg.streaming && streamWaitSec" class="msg-stream-wait">
                <i class="fa-solid fa-circle-notch fa-spin"></i> {{ $t('m5783') }} {{ streamWaitSec }}{{ $t('m5784') }}
              </div>
              <div v-if="msg.meta && msg.meta.routeNotice" class="msg-failover-note">
                <i class="fa-solid fa-triangle-exclamation"></i> {{ msg.meta.routeNotice }}
              </div>
              <div v-if="msg.meta && msg.meta.failoverFrom" class="msg-failover-note">
                <i class="fa-solid fa-triangle-exclamation"></i> {{ $t('m5785') }}{{ msg.meta.failoverFrom }}{{ $t('m5786') }}{{ msg.meta.model }}{{ $t('m5787') }}
              </div>
              <div class="msg-footer">
                <time class="msg-timestamp" :datetime="msg.createdAt">{{ formatLocalTime(msg.createdAt) }}</time>
                <button
                  v-if="msg.copyText && !msg.streaming"
                  type="button"
                  class="msg-copy-btn"
                  :class="{ copied: copiedIndex === i }"
                  :title="msg.role === 'user' ? $t('m5166') : $t('m0628')"
                  :aria-label="msg.role === 'user' ? $t('m5166') : $t('m0628')"
                  @click="copyMessage(msg, i)"
                >
                  <Check v-if="copiedIndex === i" :size="13" :stroke-width="2" />
                  <Copy v-else :size="13" :stroke-width="1.75" />
                  <span v-if="copiedIndex === i">{{ $t('m0007') }}</span>
                </button>
                <div v-if="msg.meta" class="msg-meta-info">
                  <span :title="msg.meta.channel ? $t('m5788') + msg.meta.channel : ''"><i class="fa-solid fa-microchip"></i> {{ msg.meta.model }}</span>
                  <span v-if="msg.meta.firstTokenMs != null" :title="$t('m5789')"><i class="fa-solid fa-bolt"></i> {{ $t('m5790') }} {{ msg.meta.firstTokenMs }}ms</span>
                  <span :title="$t('m5791')"><i class="fa-regular fa-clock"></i> {{ msg.meta.latencyMs }}ms</span>
                  <span><i class="fa-solid fa-ticket"></i> {{ msg.meta.tokensUsed }} Tokens</span>
                  <span v-if="msg.meta.cachedPromptTokens" :title="$t('m5792')"><i class="fa-solid fa-bolt"></i> {{ $t('m0791') }} {{ msg.meta.cachedPromptTokens }}</span>
                </div>
                <button
                  v-if="msg.role === 'assistant' && msg.trace"
                  type="button"
                  class="msg-trace-btn"
                  :class="{ error: msg.trace.status === 'error' }"
                  :title="$t('m5793')"
                  @click="openMessageTrace(msg)"
                >
                  <i class="fa-solid fa-diagram-project"></i>
                  <span>{{ $t('m5744') }}</span>
                </button>
              </div>
            </div>
          </div>
          <div v-if="sending && !streamingActive" class="chat-msg-row chat-msg-bot">
            <div class="msg-avatar msg-avatar-bot"><AgentMascot :size="22" animated /></div>
            <div class="msg-content-wrapper">
              <div class="msg-bubble">
                <i class="fa-solid fa-circle-notch fa-spin" style="color: var(--accent-blue);"></i>
                {{ currentLiveStepText || (appliedSettings.thinking.value !== 'OFF' ? $t('m5794') : $t('m5795')) }}
                <span v-if="streamWaitSec" class="msg-wait-sec"> {{ streamWaitSec }}s</span>
              </div>
              <div v-if="activeLiveTrace && activeLiveTrace.steps.length" class="live-trace-ticker">
                <span
                  v-for="s in activeLiveTrace.steps"
                  :key="s.id"
                  class="live-step-pill"
                  :class="'live-' + s.status"
                  :title="s.summary || s.name"
                >
                  <i :class="s.status === 'running' ? 'fa-solid fa-circle-notch fa-spin' : (s.status === 'error' ? 'fa-solid fa-xmark' : 'fa-solid fa-check')"></i>
                  {{ s.name }}<template v-if="s.durationMs != null"> {{ s.durationMs >= 1000 ? (s.durationMs / 1000).toFixed(1) + 's' : s.durationMs + 'ms' }}</template>
                </span>
                <button type="button" class="live-trace-jump" @click="previewTab = 'trace'">
                  {{ $t('m5796') }} <i class="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
        <div v-show="previewTab === 'chat'" class="preview-input-container">
          <form class="input-bar-wrapper" @submit.prevent="sendChat">
            <input v-model="inputText" class="main-chat-input" :placeholder="$t('m5797')" autocomplete="off">
            <button type="submit" class="btn-input-send" :disabled="sending"><i class="fa-solid fa-paper-plane"></i></button>
          </form>
        </div>
      </section>
    </main>

    <AgentLogsPanel ref="agentLogsPanel" v-if="pageTab === 'logs' && agent" :agent-id="agent.id" />
    <AgentMonitorPanel v-if="pageTab === 'monitor' && agent" :agent-id="agent.id" />
    <KnowledgeOpsPanel v-if="pageTab === 'ops' && agent" :agent-id="agent.id" />
    <AgentQaEvalPanel v-if="pageTab === 'eval' && agent" :agent="agent" :can-manage="canEditAgent" />
    <div v-if="pageTab === 'api' && agent" class="publish-hub">
      <aside class="publish-hub-nav" :aria-label="$t('m5798')">
        <div class="publish-nav-group">
          <button type="button" class="publish-nav-group-head" @click="nativeGroupOpen = !nativeGroupOpen">
            <span>{{ $t('m5799') }}</span>
            <i class="fa-solid" :class="nativeGroupOpen ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
          </button>
          <div v-show="nativeGroupOpen" class="publish-nav-items">
            <button type="button" class="publish-nav-item" :class="{ active: accessTab === 'web' }" @click="accessTab = 'web'">
              <span class="publish-nav-native-icon icon-web"><i class="fa-solid fa-link"></i></span>
              <span class="publish-nav-label">{{ $t('m5800') }}</span>
            </button>
            <button type="button" class="publish-nav-item" :class="{ active: accessTab === 'api' }" @click="accessTab = 'api'">
              <span class="publish-nav-native-icon icon-api"><i class="fa-solid fa-code"></i></span>
              <span class="publish-nav-label">{{ $t('m4857') }}</span>
            </button>
          </div>
        </div>

        <div class="publish-nav-group">
          <button type="button" class="publish-nav-group-head" @click="thirdPartyGroupOpen = !thirdPartyGroupOpen">
            <span>{{ $t('m5801') }}</span>
            <i class="fa-solid" :class="thirdPartyGroupOpen ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
          </button>
          <div v-show="thirdPartyGroupOpen" class="publish-nav-items">
            <button
              v-for="ch in PUBLISH_CHANNELS"
              :key="ch.type"
              type="button"
              class="publish-nav-item"
              :class="{ active: accessTab === ch.type }"
              @click="accessTab = ch.type"
            >
              <img :src="ch.icon" :alt="ch.name" class="publish-nav-brand-icon">
              <span class="publish-nav-label">{{ ch.name }}</span>
              <span v-if="publishSummary.byType?.[ch.type] > 0" class="publish-nav-count">
                {{ publishSummary.byType[ch.type] }}
              </span>
            </button>
          </div>
        </div>
      </aside>

      <div class="publish-hub-main">
        <section v-if="accessTab === 'web'" class="publish-hub-pane">
          <ShareLinksPanel ref="shareLinksPanel" :agent="agent" :can-manage="canEditAgent" :debug-inputs="debugVariableInputs" />
        </section>
        <AgentApiPanel
          v-else-if="accessTab === 'api'"
          class="publish-hub-api-pane"
          :agent="agent"
          :routed-channel="publishedRouteInfo.primary ? publishedRouteInfo.primary.name : ''"
          :routed-model="publishedRouteInfo.model"
          :routed-label="publishedRouteInfo.primary ? publishedRouteInfo.primary.name + (publishedRouteInfo.model ? ' · ' + publishedRouteInfo.model : '') : ''"
          @agent-updated="onAgentUpdated"
        />
        <section v-else class="publish-hub-pane">
          <PublishChannelsPanel
            :agent="agent"
            :channel-type="accessTab"
            :can-manage="canEditAgent"
            @changed="loadPublishSummary"
          />
        </section>
      </div>
    </div>

    <!-- Tool Settings Modal -->
    <div v-if="toolSettingsModalOpen" class="tool-modal-backdrop" @click.self="toolSettingsModalOpen = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <ToolGlyph :code="editingTool?.code" :icon="editingTool?.icon" :icon-class="editingTool?.iconClass" :custom-icon="editingTool?.customIcon" />
            <span>{{ $t('m5802') }} {{ editingTool?.prefix }} {{ editingTool?.title }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="toolSettingsModalOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <template v-if="editingTool?.customIcon === 'bocha'">
            <div class="tool-form-group">
              <div class="tool-label-row">
                <label class="tool-form-label">
                  <span>{{ $t('m4654') }}</span>
                  <span v-if="bochaDbConfigured" class="badge-saved-encrypted" :class="{ 'badge-inherited': bochaDbInherited }" :title="bochaDbInherited ? $t('m5803') : $t('m5804')">
                    <i class="fa-solid fa-shield-halved"></i> {{ bochaDbInherited ? $t('m5805') : $t('m5806') }}
                  </span>
                  <span v-else class="label-sub">{{ $t('m5807') }}</span>
                </label>
                <span class="tool-tip-pill" :title="$t('m5808')">
                  <i class="fa-solid fa-circle-info"></i> {{ $t('m5809') }}
                </span>
              </div>
              <div class="tool-key-input-row">
                <div class="tool-input-wrapper">
                  <input
                    v-model="editingToolConfig.apiKey"
                    class="tool-form-input tool-key-input"
                    :type="showApiKey ? 'text' : 'password'"
                    autocomplete="new-password"
                    :placeholder="bochaDbConfigured ? (bochaDbInherited ? $t('m5810') : $t('m5811')) : 'sk-********************************'"
                    @input="testResult = null"
                  >
                  <button
                    type="button"
                    class="btn-key-eye"
                    @click="showApiKey = !showApiKey"
                    :title="showApiKey ? $t('m5812') : $t('m5813')"
                  >
                    <i :class="showApiKey ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                  </button>
                </div>
                <button
                  type="button"
                  class="btn-tool-test"
                  :disabled="testingConnection"
                  @click="testBochaConnection"
                  :title="bochaDbConfigured && !editingToolConfig.apiKey ? $t('m5814') : $t('m5815')"
                >
                  <i v-if="testingConnection" class="fa-solid fa-circle-notch fa-spin"></i>
                  <i v-else class="fa-solid fa-bolt"></i>
                  <span>{{ testingConnection ? $t('m1116') : $t('m0968') }}</span>
                </button>
              </div>

              <!-- Test Result Alert Banner -->
              <div
                v-if="testResult"
                class="tool-test-banner"
                :class="testResult.success ? 'test-banner-success' : 'test-banner-error'"
              >
                <div class="test-banner-left">
                  <i :class="testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'"></i>
                  <div class="test-banner-text">
                    <div class="test-banner-msg">{{ testResult.message }}</div>
                    <div v-if="testResult.latencyMs" class="test-banner-meta">
                      {{ $t('m0164') }} <span>{{ testResult.latencyMs }}ms</span> {{ $t('m5816') }} {{ testResult.success ? $t('m5817') : $t('m0323') }}
                    </div>
                  </div>
                </div>
                <button type="button" class="btn-banner-close" @click="testResult = null">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label">
                <span>{{ $t('m4652') }}</span>
                <span class="label-sub">({{ editingToolConfig.count }} {{ $t('m4079') }}</span>
              </label>
              <div class="tool-range-row">
                <input
                  v-model.number="editingToolConfig.count"
                  type="range"
                  min="1"
                  max="10"
                  class="tool-range-slider"
                >
                <input
                  v-model.number="editingToolConfig.count"
                  type="number"
                  min="1"
                  max="10"
                  class="tool-form-input tool-range-num"
                >
              </div>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4657') }}</span></label>
              <select v-model="editingToolConfig.freshness" class="tool-form-select">
                <option value="noLimit">{{ $t('m4658') }}</option>
                <option value="oneDay">{{ $t('m4659') }}</option>
                <option value="oneWeek">{{ $t('m4660') }}</option>
                <option value="oneMonth">{{ $t('m4661') }}</option>
                <option value="oneYear">{{ $t('m4662') }}</option>
              </select>
            </div>
            <div class="tool-switch-row">
              <div class="tool-form-label">
                <span>{{ $t('m4663') }}</span>
                <span class="label-sub">{{ $t('m4664') }}</span>
              </div>
              <label class="switch">
                <input v-model="editingToolConfig.summary" type="checkbox">
                <span class="slider-toggle"></span>
              </label>
            </div>
          </template>

          <template v-else-if="editingTool?.customIcon === 'deepseek'">
            <div class="tool-form-group">
              <div class="tool-ds-note">
                <i class="fa-solid fa-key"></i>
                <div>
                  <div>{{ $t('m5818') }}</div>
                  <div class="label-sub">{{ $t('m5819') }}</div>
                </div>
              </div>
            </div>
          </template>

          <template v-else-if="editingTool?.prefix === 'time'">
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4665') }}</span></label>
              <select v-model="editingToolConfig.timezone" class="tool-form-select">
                <option value="Asia/Shanghai">{{ $t('m4666') }}</option>
                <option value="UTC">{{ $t('m4667') }}</option>
                <option value="America/New_York">{{ $t('m4668') }}</option>
                <option value="Europe/London">{{ $t('m4669') }}</option>
                <option value="Asia/Tokyo">{{ $t('m4670') }}</option>
              </select>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4671') }}</span></label>
              <select v-model="editingToolConfig.format" class="tool-form-select">
                <option value="yyyy-MM-dd HH:mm:ss">yyyy-MM-dd HH:mm:ss</option>
                <option value="yyyy年MM月dd日 HH:mm:ss">{{ $t('m4672') }}</option>
                <option value="yyyy-MM-dd">yyyy-MM-dd</option>
                <option value="ISO-8601">{{ $t('m4673') }}</option>
              </select>
            </div>
          </template>

          <template v-if="editingTool?.category === 'MCP'">
            <div class="tool-form-group">
              <label class="tool-form-label">
                <span>{{ $t('m5740') }}</span>
                <span class="label-sub">{{ $t('m5820') }}</span>
              </label>
              <div v-if="!editingToolParams.length" class="section-hint">{{ $t('m5821') }}</div>
              <div v-for="param in editingToolParams" :key="param.name" class="param-binding-row">
                <div>
                  <span class="param-binding-name">{{ param.name }}</span>
                  <span v-if="param.required" class="label-sub"> {{ $t('m0083') }}</span>
                  <span class="param-binding-desc" :title="param.description">{{ param.description || param.type }}</span>
                </div>
                <select v-model="editingParamBindings[param.name]" class="tool-form-select">
                  <option value="">{{ $t('m5822') }}</option>
                  <option v-for="v in promptVariables" :key="v.key" :value="v.key">{{ v.label || v.key }}（{{ v.key }}）</option>
                </select>
              </div>
              <div v-if="!promptVariables.length" class="param-binding-warn">{{ $t('m5823') }}</div>
              <div v-for="key in missingBoundVariables" :key="key" class="param-binding-warn">{{ $t('m5824') }}{{ key }}{{ $t('m5825') }}</div>
            </div>
          </template>

          <div v-if="editingTool?.category !== 'MCP'" class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m5826') }}</span>
              <span class="label-sub">{{ $t('m5827') }}</span>
            </label>
            <textarea
              v-model="editingToolConfig.description"
              class="tool-form-textarea"
              :placeholder="$t('m5828')"
            ></textarea>
          </div>
        </div>
        <div class="tool-modal-footer">
          <button type="button" class="btn-modal-reset" @click="resetToolSettings">{{ $t('m5770') }}</button>
          <div class="tool-footer-right">
            <button type="button" class="btn-modal-cancel" @click="toolSettingsModalOpen = false">{{ $t('m0175') }}</button>
            <button type="button" class="btn-modal-save" @click="saveToolSettings">{{ $t('m1209') }}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Tool Modal -->
    <div v-if="addToolModalOpen" class="tool-modal-backdrop" @click.self="addToolModalOpen = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-puzzle-piece" style="color: var(--accent-blue);"></i>
            <span>{{ $t('m5829') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="addToolModalOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <div class="tool-catalog-section">
            <div class="tool-catalog-search">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input v-model="toolCatalogKeyword" type="search" autocomplete="off" :placeholder="$t('m5830')">
            </div>
            <h4 class="catalog-section-title">{{ $t('m5831') }}{{ filteredToolCatalog.length }}/{{ standardToolCatalog.length }})</h4>
            <p v-if="!standardToolCatalog.length" class="section-hint">{{ $t('m5832') }}</p>
            <p v-else-if="!filteredToolCatalog.length" class="section-hint">{{ $t('m5833') }}</p>
            <div class="tool-catalog-list">
              <div v-for="catTool in filteredToolCatalog" :key="catTool.id || catTool.name" class="catalog-item-card">
                <div class="catalog-item-left">
                  <ToolGlyph :code="catTool.code" :icon="catTool.icon" :icon-class="catTool.iconClass" :custom-icon="catTool.customIcon" />
                  <div>
                    <div class="tool-info-text">
                      <span class="tool-prefix">{{ catTool.prefix }}</span>
                      <span class="tool-title">{{ catTool.title }}</span>
                    </div>
                    <div class="catalog-item-desc">{{ catTool.help || catTool.description }}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn-catalog-add"
                  :disabled="isToolAttached(catTool)"
                  @click="addToolFromCatalog(catTool)"
                >
                  <i :class="isToolAttached(catTool) ? 'fa-solid fa-check' : 'fa-solid fa-plus'"></i>
                  {{ isToolAttached(catTool) ? $t('m1531') : $t('m1520') }}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="tool-modal-footer">
          <span class="label-sub">{{ $t('m5834') }}</span>
          <button type="button" class="btn-modal-cancel" @click="addToolModalOpen = false">{{ $t('m1009') }}</button>
        </div>
      </div>
    </div>

    <div v-if="addKnowledgeModalOpen" class="tool-modal-backdrop" @click.self="addKnowledgeModalOpen = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-book" style="color: #ec4899;"></i>
            <span>{{ $t('m5835') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="addKnowledgeModalOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <div class="tool-catalog-section">
            <!-- 知识来源：一个智能体只能使用一种来源，已绑定后另一种来源锁定 -->
            <div v-if="showSourceSwitch" class="kb-source-switch">
              <button
                v-for="opt in KB_SOURCES"
                :key="opt.value"
                type="button"
                class="kb-source-option"
                :class="{ active: kbSource === opt.value }"
                :disabled="!!boundSource && boundSource !== opt.value"
                :title="boundSource && boundSource !== opt.value ? $t('m5836') + kbSourceLabel(boundSource) + $t('m5837') : ''"
                @click="kbSource = opt.value"
              >
                {{ opt.label }}
              </button>
            </div>
            <p v-if="boundSource && showSourceSwitch" class="section-hint">
              {{ $t('m5838') }}{{ kbSourceLabel(boundSource) }}{{ $t('m5839') }}
            </p>
            <h4 class="catalog-section-title">{{ kbSourceLabel(kbSource) }} {{ $t('m5840') }} {{ sourceCatalog.length }} {{ $t('m5841') }}</h4>
            <p v-if="!sourceCatalog.length" class="section-hint">
              {{ kbSource === 'DIFY' ? $t('m5842') : $t('m5843') }}
            </p>
            <div class="tool-catalog-list">
              <div v-for="kb in sourceCatalog" :key="kb.id" class="catalog-item-card">
                <div class="catalog-item-left">
                  <div class="tool-icon icon-orange">
                    <i class="fa-solid fa-book"></i>
                  </div>
                  <div>
                    <div class="tool-info-text">
                      <span class="tool-title">{{ kb.name }}</span>
                    </div>
                    <div class="catalog-item-desc">{{ knowledgeBadge(kb) }}{{ kb.description ? ' · ' + kb.description : '' }}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn-catalog-add"
                  :disabled="boundKbIds.includes(kb.id) || (!!boundSource && boundSource !== kbSourceOf(kb))"
                  @click="bindKnowledgeBase(kb)"
                >
                  <i :class="boundKbIds.includes(kb.id) ? 'fa-solid fa-check' : 'fa-solid fa-plus'"></i>
                  {{ boundKbIds.includes(kb.id) ? $t('m2538') : $t('m1520') }}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="tool-modal-footer">
          <span></span>
          <button type="button" class="btn-modal-cancel" @click="addKnowledgeModalOpen = false">{{ $t('m1009') }}</button>
        </div>
      </div>
    </div>

    <div v-if="addSkillModalOpen" class="tool-modal-backdrop" @click.self="addSkillModalOpen = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-wand-magic-sparkles" style="color: #8b5cf6;"></i>
            <span>{{ $t('m5844') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="addSkillModalOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <div class="tool-catalog-section">
            <h4 class="catalog-section-title">{{ $t('m5845') }} {{ skillCatalog.length }} {{ $t('m5846') }} {{ MAX_AGENT_SKILLS }} {{ $t('m5847') }}</h4>
            <p v-if="!skillCatalog.length" class="section-hint">{{ $t('m5848') }}</p>
            <div class="tool-catalog-list">
              <div v-for="skill in skillCatalog" :key="skill.id" class="catalog-item-card">
                <div class="catalog-item-left">
                  <div class="tool-icon skill-catalog-icon">
                    <i class="fa-solid fa-wand-magic-sparkles"></i>
                  </div>
                  <div>
                    <div class="tool-info-text">
                      <span class="tool-title">{{ skill.name }}</span>
                      <span v-if="skill.isSystem" class="skill-system-tag">{{ $t('m4520') }}</span>
                    </div>
                    <div class="catalog-item-desc">{{ skill.description }}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn-catalog-add"
                  :disabled="boundSkillIds.includes(skill.id) || boundSkillIds.length >= MAX_AGENT_SKILLS"
                  @click="bindSkill(skill)"
                >
                  <i :class="boundSkillIds.includes(skill.id) ? 'fa-solid fa-check' : 'fa-solid fa-plus'"></i>
                  {{ boundSkillIds.includes(skill.id) ? $t('m2538') : $t('m1520') }}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="tool-modal-footer">
          <span class="label-sub">{{ $t('m5849') }}</span>
          <button type="button" class="btn-modal-cancel" @click="addSkillModalOpen = false">{{ $t('m1009') }}</button>
        </div>
      </div>
    </div>

    <!-- 系统提示词版本：列表、查看、与草稿对比、载入草稿、回滚 -->
    <div v-if="versionsOpen" class="tool-modal-backdrop" @click.self="versionsOpen = false">
      <div class="tool-modal-dialog pv-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-clock-rotate-left" style="color: var(--accent-blue);"></i>
            <span>{{ $t('m5850') }}</span>
            <span class="pv-count">{{ promptVersions.length }} {{ $t('m4562') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="versionsOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="pv-body">
          <div class="pv-list">
            <div v-if="versionsLoading" class="pv-empty">{{ $t('m0597') }}</div>
            <div v-else-if="!promptVersions.length" class="pv-empty">
              {{ $t('m5851') }}<br>{{ $t('m5852') }}
            </div>
            <button
              v-for="v in promptVersions"
              :key="v.id"
              type="button"
              class="pv-item"
              :class="{ active: selectedVersion && selectedVersion.id === v.id }"
              @click="selectVersion(v)"
            >
              <div class="pv-item-head">
                <strong>v{{ v.versionNo }}</strong>
                <span v-if="v.current" class="pv-online-chip">{{ $t('m5221') }}</span>
                <span class="pv-source">{{ v.sourceLabel }}</span>
              </div>
              <div v-if="v.note" class="pv-item-note">{{ v.note }}</div>
              <div class="pv-item-meta">{{ formatLocalTime(v.createdAt) }}<template v-if="v.createdBy"> · {{ v.createdBy }}</template> · {{ v.length }} {{ $t('m1954') }}</div>
            </button>
          </div>
          <div class="pv-detail">
            <template v-if="selectedVersion">
              <div class="pv-detail-head">
                <div class="pv-detail-title">
                  <strong>v{{ selectedVersion.versionNo }}</strong>
                  <span class="pv-source">{{ selectedVersion.sourceLabel }}</span>
                  <span class="pv-item-meta">{{ formatLocalTime(selectedVersion.createdAt) }}<template v-if="selectedVersion.createdBy"> · {{ selectedVersion.createdBy }}</template></span>
                </div>
                <div class="pv-tabs">
                  <button type="button" :class="{ on: versionView === 'content' }" @click="versionView = 'content'">{{ $t('m3613') }}</button>
                  <button type="button" :class="{ on: versionView === 'diff' }" @click="versionView = 'diff'">{{ $t('m5853') }}</button>
                </div>
              </div>
              <p v-if="selectedVersion.note" class="pv-detail-note">{{ selectedVersion.note }}</p>
              <pre v-if="versionView === 'content'" class="pv-content">{{ selectedVersion.systemPrompt || $t('m0611') }}</pre>
              <div v-else class="pv-diff">
                <div v-if="versionDiffStats.same" class="pv-empty">{{ $t('m5854') }}</div>
                <template v-else>
                  <div class="pv-diff-legend">
                    <span class="del">− {{ versionDiffStats.removed }} {{ $t('m5855') }}{{ selectedVersion.versionNo }}</span>
                    <span class="add">+ {{ versionDiffStats.added }} {{ $t('m5856') }}</span>
                  </div>
                  <div v-for="(line, i) in versionDiff" :key="i" class="pv-diff-line" :class="line.type">
                    <span class="pv-diff-mark">{{ line.type === 'add' ? '+' : line.type === 'del' ? '−' : ' ' }}</span>
                    <span class="pv-diff-text">{{ line.text || ' ' }}</span>
                  </div>
                </template>
              </div>
            </template>
            <div v-else-if="!versionsLoading" class="pv-empty">{{ $t('m4567') }}</div>
          </div>
        </div>
        <div class="tool-modal-footer pv-footer">
          <span class="pv-hint">{{ $t('m5857') }}</span>
          <div class="tool-footer-right">
            <button type="button" class="btn-modal-cancel" :disabled="!selectedVersion" @click="loadVersionToDraft">{{ $t('m5858') }}</button>
            <button
              type="button"
              class="btn-modal-save"
              :disabled="!selectedVersion || selectedVersion.current || versionBusy"
              :title="selectedVersion && selectedVersion.current ? $t('m5859') : ''"
              @click="openRollbackDialog"
            >{{ $t('m5860') }}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 新增 / 编辑自定义变量弹窗 -->
    <div v-if="variableModalOpen" class="tool-modal-backdrop" @click.self="variableModalOpen = false">
      <div class="tool-modal-dialog var-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-sliders" style="color: var(--accent-blue);"></i>
            <span>{{ editingVariableIndex >= 0 ? $t('m5678') : $t('m5861') }}</span>
            <span v-if="aiFillingVariable" class="ai-modal-badge">
              <span class="ai-copilot-hud-dot"></span> {{ $t('m5862') }}
            </span>
          </div>
          <button type="button" class="btn-modal-close" @click="variableModalOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body var-modal-body">
          <div class="var-modal-grid">
            <div class="tool-form-group">
              <div class="var-label-between">
                <label class="tool-form-label">{{ $t('m5863') }} <span class="var-req-star">*</span></label>
                <code class="var-key-preview">{{ formatVarToken(variableForm.key.trim() || 'store_name') }}</code>
              </div>
              <input
                ref="varKeyInputRef"
                v-model="variableForm.key"
                type="text"
                class="tool-form-input var-control-h"
                :placeholder="$t('m5864')"
                maxlength="32"
              >
              <span class="var-field-help">{{ $t('m5865') }}</span>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label">{{ $t('m1510') }}</label>
              <input
                ref="varLabelInputRef"
                v-model="variableForm.label"
                type="text"
                class="tool-form-input var-control-h"
                :placeholder="$t('m5866')"
                maxlength="40"
              >
              <span class="var-field-help">{{ $t('m5867') }}</span>
            </div>
          </div>

          <div class="var-modal-grid">
            <div class="tool-form-group">
              <label class="tool-form-label">{{ $t('m5868') }}</label>
              <select ref="varTypeSelectRef" v-model="variableForm.type" class="tool-form-select var-control-h">
                <option value="text">{{ $t('m5869') }}</option>
                <option value="paragraph">{{ $t('m5870') }}</option>
                <option value="select">{{ $t('m5871') }}</option>
                <option value="number">{{ $t('m5872') }}</option>
              </select>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label">{{ $t('m5873') }}</label>
              <label ref="varReqLabelRef" class="var-required-toggle" :title="$t('m5874')">
                <input v-model="variableForm.required" type="checkbox">
                <span>{{ $t('m5875') }}</span>
                <span class="var-required-note">{{ $t('m5876') }}</span>
              </label>
            </div>
          </div>

          <div v-if="variableForm.type === 'select'" class="tool-form-group">
            <label class="tool-form-label">{{ $t('m5877') }} <span class="var-req-star">*</span> <span class="label-sub">{{ $t('m5878') }}</span></label>
            <textarea
              ref="varOptionsInputRef"
              v-model="variableForm.optionsText"
              class="tool-form-textarea"
              rows="3"
              :placeholder="$t('m5879')"
            ></textarea>
          </div>

          <div class="var-modal-grid">
            <div class="tool-form-group">
              <label class="tool-form-label">{{ $t('m0084') }} <span class="label-sub">{{ $t('m0087') }}</span></label>
              <select v-if="variableForm.type === 'select'" ref="varDefaultSelectRef" v-model="variableForm.defaultValue" class="tool-form-select var-control-h">
                <option value="">{{ $t('m5880') }}</option>
                <option v-for="opt in parsedSelectOptions" :key="opt" :value="opt">{{ opt }}</option>
              </select>
              <input
                v-else
                ref="varDefaultInputRef"
                v-model="variableForm.defaultValue"
                :type="variableForm.type === 'number' ? 'number' : 'text'"
                class="tool-form-input var-control-h"
                :placeholder="$t('m5881')"
                maxlength="500"
              >
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label">{{ $t('m5882') }} <span class="label-sub">{{ $t('m0087') }}</span></label>
              <input
                ref="varPlaceholderInputRef"
                v-model="variableForm.placeholder"
                type="text"
                class="tool-form-input var-control-h"
                :placeholder="$t('m5883')"
                maxlength="100"
              >
            </div>
          </div>
        </div>
        <div class="tool-modal-footer">
          <button type="button" class="btn-modal-cancel" @click="variableModalOpen = false">{{ $t('m0175') }}</button>
          <button ref="varSaveBtnRef" type="button" class="btn-modal-save" :disabled="savingVariables" @click="saveVariableForm">
            {{ savingVariables ? $t('m0524') : $t('m5884') }}
          </button>
        </div>
      </div>
    </div>

    <!-- 发布 / 回滚确认：填写版本说明 -->
    <div v-if="publishDialog.open" class="tool-modal-backdrop" @click.self="publishDialog.open = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i :class="publishDialog.mode === 'rollback' ? 'fa-solid fa-rotate-left' : 'fa-solid fa-rocket'" style="color: var(--accent-blue);"></i>
            <span>{{ publishDialog.mode === 'rollback' ? $t('m5885') + publishDialog.version.versionNo : $t('m5648') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="publishDialog.open = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <p class="pv-publish-tip">
            <template v-if="publishDialog.mode === 'rollback'">
              {{ $t('m5886') }}{{ publishDialog.version.versionNo }} {{ $t('m5887') }}{{ nextVersionNo }}。
              <span v-if="promptDirty" class="pv-warn">{{ $t('m5888') }}</span>
            </template>
            <template v-else>
              <template v-if="promptDirty">{{ $t('m5889') }}{{ nextVersionNo }}{{ $t('m5890') }}</template>
              <template v-else>{{ $t('m5891') }}</template>
              <div v-if="dirtyItems.length" class="pv-publish-changes">
                <span class="pv-publish-changes-label">{{ $t('m5892') }}</span>
                <span v-for="item in dirtyItems" :key="item" class="pv-change-pill">{{ item }}</span>
              </div>
              <span v-if="routeDirty" class="pv-route-change">
                {{ $t('m5893') }}{{ routeSummary(draftRouteInfo) }}{{ $t('m5894') }}{{ routeSummary(publishedRouteInfo) }}）。
              </span>
            </template>
          </p>
          <div class="tool-form-group">
            <label class="tool-form-label">{{ $t('m5895') }} <span class="label-sub">{{ $t('m5896') }}</span></label>
            <input
              ref="noteInputRef"
              v-model="publishDialog.note"
              class="pv-note-input"
              maxlength="200"
              :placeholder="$t('m5897')"
              @keydown.enter.prevent="confirmPublishDialog"
            >
          </div>
        </div>
        <div class="tool-modal-footer">
          <span></span>
          <div class="tool-footer-right">
            <button type="button" class="btn-modal-cancel" @click="publishDialog.open = false">{{ $t('m0175') }}</button>
            <button type="button" class="btn-modal-save" :disabled="versionBusy" @click="confirmPublishDialog">
              {{ publishDialog.mode === 'rollback' ? $t('m5898') : $t('m5899') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { confirmDialog } from '../composables/useConfirm'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { http } from '../api/http'
import LanguageToggle from '../components/LanguageToggle.vue'
import { useToast } from '../composables/useToast'
import AgentLogsPanel from '../components/AgentLogsPanel.vue'
import AgentQaEvalPanel from '../components/AgentQaEvalPanel.vue'
import VerifiedPolicyPanel from '../components/VerifiedPolicyPanel.vue'
import DeepSummary from '../components/DeepSummary.vue'
import KnowledgeOpsPanel from '../components/KnowledgeOpsPanel.vue'
import AgentMonitorPanel from '../components/AgentMonitorPanel.vue'
import { markdownToPlainText, renderMarkdown } from '../utils/markdown'
import AgentApiPanel from '../components/AgentApiPanel.vue'
import ToolGlyph from '../components/ToolGlyph.vue'
import AgentMascot from '../components/AgentMascot.vue'
import AgentAvatar from '../components/AgentAvatar.vue'
import ModelRoutePicker from '../components/ModelRoutePicker.vue'
import ShareLinksPanel from '../components/ShareLinksPanel.vue'
import PublishChannelsPanel from '../components/PublishChannelsPanel.vue'
import { PUBLISH_CHANNELS } from '../components/publishChannelsMeta'
import NavigationMap from '../components/NavigationMap.vue'
import FaqMediaGallery from '../components/FaqMediaGallery.vue'
import ReferenceFigures from '../components/ReferenceFigures.vue'
import CallTracePanel from '../components/CallTracePanel.vue'
import { describeRoute, modelOn, routeChoiceFromAgent, sameRouteChoice, emptyRouteChoice } from '../utils/chatRoute'
import { clearAssistantResource, setAssistantPage, setAssistantResource } from '../composables/useAssistantContext'
import {
  animateFieldType,
  animateReplaceText,
  applyPendingUiEffects,
  assistantPreview,
  finishCopilotHud,
  highlightFieldStep,
  onAssistantUiEffect,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement,
  submitAssistantCard
} from '../composables/useAssistantUiBridge'
import { copyToClipboard } from '../utils/clipboard'
import { Check, Copy, User } from 'lucide-vue-next'
import { FALLBACK_PLATFORM_TOOLS, matchSavedTool, mcpToDebugTool, mcpToolParams, toDebugTool } from '../composables/platformTools'

const route = useRoute()
const { showToast } = useToast()
const promptTextareaRef = ref(null)
const varAddBtnRef = ref(null)
const varKeyInputRef = ref(null)
const varLabelInputRef = ref(null)
const varTypeSelectRef = ref(null)
const varReqLabelRef = ref(null)
const varOptionsInputRef = ref(null)
const varDefaultInputRef = ref(null)
const varDefaultSelectRef = ref(null)
const varPlaceholderInputRef = ref(null)
const varSaveBtnRef = ref(null)
const aiFillingVariable = ref(false)
const aiPromptState = reactive({
  active: false,
  phase: '',
  progress: 0,
  bannerVisible: false,
  prevDraft: null,
  lastAiPrompt: ''
})
const BUILTIN_VARIABLES = [
  { key: 'input', get label() { return t('m5900') }, icon: 'fa-solid fa-code', color: 'var(--accent-blue)', get desc() { return t('m5901') } },
  { key: 'system_time', get label() { return t('m5902') }, icon: 'fa-solid fa-clock', color: 'var(--accent-amber)', get desc() { return t('m5903') } },
  { key: 'today', get label() { return t('m5904') }, icon: 'fa-regular fa-calendar', color: 'var(--accent-emerald)', get desc() { return t('m5905') } },
  { key: 'date', get label() { return t('m5906') }, icon: 'fa-regular fa-calendar-days', color: '#8b5cf6', get desc() { return t('m5907') } }
]
const RESERVED_VAR_KEYS = new Set(['input', 'system_time', 'sys.time', 'time', 'sys.date', 'date', 'today'])
const VAR_KEY_RE = /^[a-zA-Z][a-zA-Z0-9_]{0,31}$/

const promptVariables = ref([])
const variableValues = reactive({})
const debugVarsOpen = ref(false)
const variableModalOpen = ref(false)
const editingVariableIndex = ref(-1)
const savingVariables = ref(false)
const variableForm = reactive({
  key: '',
  label: '',
  type: 'text',
  required: false,
  defaultValue: '',
  optionsText: '',
  placeholder: ''
})

function formatVarToken(key) {
  return `{{${key}}}`
}

function variableTypeLabel(type) {
  switch (type) {
    case 'paragraph': return t('m5908')
    case 'select': return t('m5877')
    case 'number': return t('m5909')
    default: return t('m5910')
  }
}

const parsedSelectOptions = computed(() => {
  const seen = new Set()
  const out = []
  String(variableForm.optionsText || '').split(/\r?\n/).forEach(line => {
    const t = line.trim()
    if (t && !seen.has(t)) {
      seen.add(t)
      out.push(t)
    }
  })
  return out
})

const missingRequiredVars = computed(() =>
  promptVariables.value.filter(v => {
    if (!v.required) return false
    const val = String(variableValues[v.key] ?? '').trim()
    const def = String(v.defaultValue ?? '').trim()
    return !val && !def
  })
)

const filledVarSummary = computed(() => {
  const parts = []
  for (const v of promptVariables.value) {
    const val = String(variableValues[v.key] ?? '').trim() || String(v.defaultValue ?? '').trim()
    if (val) parts.push(`${v.label || v.key}=${val}`)
  }
  return parts.join(' · ')
})

function syncVariableValuesFromDefs(defs, preserveExisting = true) {
  const nextKeys = new Set()
  ;(defs || []).forEach(v => {
    if (!v?.key) return
    nextKeys.add(v.key)
    if (!preserveExisting || variableValues[v.key] === undefined) {
      variableValues[v.key] = v.defaultValue ?? ''
    }
  })
  Object.keys(variableValues).forEach(k => {
    if (!nextKeys.has(k)) delete variableValues[k]
  })
  if (missingRequiredVars.value.length) {
    debugVarsOpen.value = true
  }
}

function resetVariableValues() {
  promptVariables.value.forEach(v => {
    variableValues[v.key] = v.defaultValue ?? ''
  })
  showToast(t('m5911'), 'info', 1500)
}

function buildVariableInputsPayload() {
  if (!promptVariables.value.length) return undefined
  const out = {}
  promptVariables.value.forEach(v => {
    const val = variableValues[v.key]
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      out[v.key] = String(val).trim()
    }
  })
  return out
}

// 分享链接按调试页当前填写的变量值固定
const debugVariableInputs = computed(() => buildVariableInputsPayload() || {})

function insertVariableToPrompt(key) {
  const token = `{{${key}}}`
  const el = promptTextareaRef.value
  const current = prompt.value || ''
  if (el && typeof el.selectionStart === 'number') {
    const start = el.selectionStart
    const end = el.selectionEnd ?? start
    prompt.value = current.slice(0, start) + token + current.slice(end)
    nextTick(() => {
      el.focus()
      const pos = start + token.length
      el.setSelectionRange(pos, pos)
    })
  } else {
    prompt.value = current + (current && !current.endsWith(' ') && !current.endsWith('\n') ? ' ' : '') + token
  }
  showToast(t('m5912', { p0: token }), 'info', 1400)
}

function openAddVariableModal() {
  editingVariableIndex.value = -1
  Object.assign(variableForm, {
    key: '',
    label: '',
    type: 'text',
    required: false,
    defaultValue: '',
    optionsText: '',
    placeholder: ''
  })
  variableModalOpen.value = true
}

function openEditVariableModal(v, idx) {
  editingVariableIndex.value = idx
  Object.assign(variableForm, {
    key: v.key || '',
    label: v.label || '',
    type: v.type || 'text',
    required: !!v.required,
    defaultValue: v.defaultValue || '',
    optionsText: Array.isArray(v.options) ? v.options.join('\n') : '',
    placeholder: v.placeholder || ''
  })
  variableModalOpen.value = true
}

async function persistPromptVariables(nextList) {
  promptVariables.value = nextList
  syncVariableValuesFromDefs(nextList, true)
  return true
}

async function saveVariableForm() {
  const key = variableForm.key.trim()
  if (!key) {
    showToast(t('m5913'), 'error')
    return
  }
  if (!VAR_KEY_RE.test(key)) {
    showToast(t('m5914'), 'error')
    return
  }
  if (RESERVED_VAR_KEYS.has(key.toLowerCase())) {
    showToast(t('m5915', { p0: key }), 'error')
    return
  }
  const dup = promptVariables.value.findIndex((v, i) => v.key === key && i !== editingVariableIndex.value)
  if (dup >= 0) {
    showToast(t('m5916', { p0: key }), 'error')
    return
  }
  const options = variableForm.type === 'select' ? parsedSelectOptions.value : []
  if (variableForm.type === 'select' && !options.length) {
    showToast(t('m5917'), 'error')
    return
  }
  let defVal = String(variableForm.defaultValue ?? '').trim()
  if (variableForm.type === 'select' && defVal && !options.includes(defVal)) {
    defVal = options[0]
  }
  const item = {
    key,
    label: variableForm.label.trim() || key,
    type: variableForm.type,
    required: !!variableForm.required,
    defaultValue: defVal,
    options,
    placeholder: variableForm.placeholder.trim()
  }
  const nextList = promptVariables.value.map(v => ({ ...v, options: Array.isArray(v.options) ? [...v.options] : [] }))
  const isEdit = editingVariableIndex.value >= 0
  if (isEdit) {
    const oldKey = nextList[editingVariableIndex.value]?.key
    nextList[editingVariableIndex.value] = item
    if (oldKey && oldKey !== key) {
      variableValues[key] = variableValues[oldKey] ?? item.defaultValue
      delete variableValues[oldKey]
    } else if (!variableValues[key] && item.defaultValue) {
      variableValues[key] = item.defaultValue
    }
  } else {
    nextList.push(item)
    variableValues[key] = item.defaultValue
  }
  const ok = await persistPromptVariables(nextList)
  if (ok) {
    variableModalOpen.value = false
    debugVarsOpen.value = true
    showToast(isEdit ? t('m5918', { p0: key }) : t('m5919', { p0: key }), 'success', 2200)
  }
}

async function deleteVariable(idx) {
  const target = promptVariables.value[idx]
  if (!target) return
  const nextList = promptVariables.value.filter((_, i) => i !== idx)
  const ok = await persistPromptVariables(nextList)
  if (ok) {
    showToast(t('m5920', { p0: target.key }), 'info', 2200)
  }
}
const pageTab = ref('orchestrate')
// 「访问入口」里的渠道：web（Web 分享应用）/ api（开放服务 API）/ 5 个第三方发布渠道
const accessTab = ref('web')
const nativeGroupOpen = ref(true)
const thirdPartyGroupOpen = ref(true)
const publishSummary = ref({ total: 0, byType: {}, activeByType: {} })
const agent = ref(null)

async function loadPublishSummary() {
  if (!agent.value?.id) return
  try {
    const res = await http.get(`/api/agents/${encodeURIComponent(agent.value.id)}/publish-channels/summary`)
    if (res.success && res.data) {
      publishSummary.value = res.data
    }
  } catch {
    // 汇总角标非阻断项，失败静默忽略
  }
}

watch(() => [pageTab.value, agent.value?.id], ([tab, id]) => {
  if (tab === 'api' && id) {
    loadPublishSummary()
  }
})

// 与后端 ResourceAuthorizationService.canManageAgent 一致：超管可改全部；系统公共智能体只有超管能改；其余只能改自己的
const currentUser = (() => {
  try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
})()
const canEditAgent = computed(() => {
  const a = agent.value
  if (!a) return false
  const role = currentUser.role
  if (role === 'SUPER_ADMIN' || role === 'System Admin' || currentUser.username === 'admin') return true
  if (role === 'VIEWER' || a.isSystem) return false
  if (a.ownerId && currentUser.id) return a.ownerId === currentUser.id
  if (a.ownerUsername && currentUser.username) return a.ownerUsername === currentUser.username
  return false
})
const copyingAgent = ref(false)

async function copyToMyAgent() {
  if (!agent.value?.id || copyingAgent.value) return
  copyingAgent.value = true
  try {
    const res = await http.post(`/api/agents/${agent.value.id}/copy`)
    if (!res.success || !res.data?.id) {
      showToast(res.message || t('m5586'), 'error')
      return
    }
    // 把当前页面上的所有草稿配置一并带到副本上
    const draft = routeDraft.value
    await http.put(`/api/agents/${res.data.id}`, {
      ...res.data,
      primaryProviderId: draft.primaryProviderId || '',
      fallbackProviderId: draft.fallbackProviderId || '',
      modelName: draft.primaryProviderId ? draft.modelName : res.data.modelName,
      systemPrompt: prompt.value,
      temperature: Number(appliedSettings.temperature.value),
      topP: Number(appliedSettings.topP.value),
      maxTokens: Number(appliedSettings.maxTokens.value),
      memoryTurns: memoryTurns.value,
      memoryCompression: memoryCompressionEnabled.value,
      thinkingMode: appliedSettings.thinking.value,
      toolsConfig: JSON.stringify(tools),
      promptVariables: promptVariables.value,
      knowledgeBaseIds: [...boundKbIds.value],
      knowledgeMode: knowledgeMode.value,
      verifiedPolicy: policyDraft.value,
      skillIds: [...boundSkillIds.value],
      ...faqDraftPayload(),
      ...visionDraftPayload()
    })
    showToast(t('m5921', { p0: res.data.name }), 'success', 1800)
    window.location.assign(`/debug/${res.data.id}`)
  } finally {
    copyingAgent.value = false
  }
}

function onAgentUpdated(updatedAgent) {
  if (updatedAgent) {
    agent.value = { ...agent.value, ...updatedAgent }
  }
}
const prompt = ref('')
const publishedPrompt = ref('')
const promptDirty = computed(() => prompt.value !== publishedPrompt.value)

// ==================== 模型通道（主通道 / 备用通道） ====================
// routeDraft 是本窗口的选择，只随调试请求发送；publishedRoute 是智能体已发布的设置。
// 刷新或重新进入页面时草稿回到已发布的设置，点「发布上线」才保存。
const isSuperAdmin = currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'System Admin' || currentUser.username === 'admin'
const routeOptions = ref({ channels: [], platform: null })
const routeOptionsLoading = ref(false)
const routeDraft = ref(emptyRouteChoice())
const publishedRoute = ref(emptyRouteChoice())
const routeDirty = computed(() => !sameRouteChoice(routeDraft.value, publishedRoute.value))

// ==================== 统一草稿基线与脏检测 ====================
// 调试页全部编排配置（提示词、模型通道、模型设置、变量、知识库、检索方式、FAQ 优先直答、技能、工具）
// 均为草稿态：修改仅在本页调试生效，点击「发布上线」后统一持久化并对线上生效。
function normalizeVariablesSnapshot(list) {
  const arr = Array.isArray(list) ? list : []
  return JSON.stringify(arr.map(v => ({
    key: String(v?.key || '').trim(),
    label: String(v?.label || '').trim(),
    type: String(v?.type || 'text').trim(),
    required: !!v?.required,
    defaultValue: String(v?.defaultValue ?? '').trim(),
    options: Array.isArray(v?.options) ? v.options.map(o => String(o ?? '').trim()).filter(Boolean) : [],
    placeholder: String(v?.placeholder || '').trim()
  })))
}

function serializeToolsSnapshot(list) {
  const arr = Array.isArray(list) ? list : []
  return JSON.stringify(arr.map(t => ({
    id: t?.id || '',
    code: t?.code || '',
    name: t?.name || '',
    enabled: !!t?.enabled,
    description: t?.description || '',
    config: toolConfigSnapshot(t?.config)
  })))
}

/**
 * 工具配置快照：MCP 工具的配置只有参数绑定（按参数名排序，改了绑定就算草稿）；
 * 其他工具比较搜索条数、时区等，也带上参数绑定。没有任何设置时为 null，空配置和没配置算一样。
 */
function toolConfigSnapshot(config) {
  const entries = Object.entries(config?.paramBindings || {}).filter(([, v]) => v).sort(([a], [b]) => a.localeCompare(b))
  const bindings = entries.length ? Object.fromEntries(entries) : null
  const others = Object.keys(config || {}).filter(k => k !== 'paramBindings')
  if (!others.length) return bindings ? { paramBindings: bindings } : null
  return {
    count: config.count ?? 5,
    freshness: config.freshness || 'noLimit',
    summary: config.summary ?? true,
    timezone: config.timezone || 'Asia/Shanghai',
    format: config.format || 'yyyy-MM-dd HH:mm:ss',
    paramBindings: bindings
  }
}

function modelSettingsFromAgent(data) {
  const turns = data?.memoryTurns ?? 0
  return {
    temperature: Number(data?.temperature ?? 1),
    topP: Number(data?.topP ?? 1),
    maxTokens: Number(data?.maxTokens ?? 4096),
    memoryTurns: turns,
    memoryCompression: turns > 0 && !!data?.memoryCompression,
    thinkingMode: data?.thinkingMode || 'OFF'
  }
}

const publishedPromptVariables = ref([])
const publishedKbIds = ref([])
const publishedKnowledgeMode = ref('PRE_RETRIEVE')
const knowledgeMode = ref('PRE_RETRIEVE')
const publishedSkillIds = ref([])
const deepFeature = ref({ enabled: false })
http.get('/api/features').then(res => { if (res.success) deepFeature.value = res.data.deep_retrieval || { enabled: false } })
const normalizeKbMode = (mode) => (mode === 'AGENTIC' || mode === 'VERIFIED' ? mode : 'PRE_RETRIEVE')
const policyFrom = (data) => ({
  schemaVersion: 1,
  profile: data?.verifiedPolicy?.profile || 'AUTO',
  missingReply: data?.verifiedPolicy?.missingReply || '这部分暂时无法确认，请咨询工作人员。',
  showGaps: data?.verifiedPolicy?.showGaps !== false,
  limits: data?.verifiedPolicy?.limits || null
})
const publishedPolicy = ref(policyFrom(null))
const publishedPolicyRevision = ref(0)
const policyDraft = ref(policyFrom(null))
const policyDirty = computed(() => knowledgeMode.value === 'VERIFIED' && JSON.stringify(policyDraft.value) !== JSON.stringify(publishedPolicy.value))
function syncPublishedPolicy(data) {
  publishedPolicy.value = policyFrom(data)
  publishedPolicyRevision.value = data?.verifiedPolicyRevision || 0
}
// 只在改过时带上，免得没动过的智能体产生新版本
const policyPayload = () => (policyDirty.value
  ? { verifiedPolicy: policyDraft.value, verifiedPolicyRevision: publishedPolicyRevision.value }
  : {})
const publishedToolsSnapshot = ref('')
const publishedModelSettings = ref(null)
const pendingBochaApiKey = ref(null)
const pendingBochaApiKeyCleared = ref(false)

const variablesDirty = computed(() =>
  normalizeVariablesSnapshot(promptVariables.value) !== normalizeVariablesSnapshot(publishedPromptVariables.value)
)
const kbDirty = computed(() => JSON.stringify(boundKbIds.value) !== JSON.stringify(publishedKbIds.value))
const kbModeDirty = computed(() => knowledgeMode.value !== publishedKnowledgeMode.value)
const skillsDirty = computed(() => JSON.stringify(boundSkillIds.value) !== JSON.stringify(publishedSkillIds.value))
const toolsDirty = computed(() => {
  if (pendingBochaApiKey.value !== null || pendingBochaApiKeyCleared.value) return true
  return !!publishedToolsSnapshot.value && serializeToolsSnapshot(tools) !== publishedToolsSnapshot.value
})
const modelSettingsDirty = computed(() => {
  if (!publishedModelSettings.value) return false
  const current = {
    temperature: Number(appliedSettings.temperature.value),
    topP: Number(appliedSettings.topP.value),
    maxTokens: Number(appliedSettings.maxTokens.value),
    memoryTurns: memoryTurns.value,
    memoryCompression: memoryCompressionEnabled.value,
    thinkingMode: appliedSettings.thinking.value || 'OFF'
  }
  return JSON.stringify(current) !== JSON.stringify(publishedModelSettings.value)
})
const dirtyItems = computed(() => {
  const items = []
  if (promptDirty.value) items.push(t('m0492'))
  if (routeDirty.value) items.push(t('m1228'))
  if (modelSettingsDirty.value) items.push(t('m5613'))
  if (variablesDirty.value) items.push(t('m5675'))
  if (kbDirty.value) items.push(t('m5922'))
  if (kbModeDirty.value || policyDirty.value) items.push(t('m0843'))
  if (faqDirectDirty.value) items.push(t('m5688'))
  if (visionDirty.value) items.push(t('m5721'))
  if (entityModeDirty.value) items.push(t('m5718'))
  if (skillsDirty.value) items.push(t('m5726'))
  if (toolsDirty.value) items.push(t('m0796'))
  return items
})
const draftDirty = computed(() => dirtyItems.value.length > 0)

function syncAllPublishedSnapshots(data, { syncDrafts = true } = {}) {
  if (!data) return
  publishedPrompt.value = data.systemPrompt || ''
  publishedPromptVariables.value = Array.isArray(data.promptVariables)
    ? data.promptVariables.map(v => ({ ...v, options: Array.isArray(v.options) ? [...v.options] : [] }))
    : []
  publishedKbIds.value = Array.isArray(data.knowledgeBaseIds) ? [...data.knowledgeBaseIds] : []
  publishedKnowledgeMode.value = normalizeKbMode(data.knowledgeMode)
  syncPublishedPolicy(data)
  publishedSkillIds.value = Array.isArray(data.skillIds) ? [...data.skillIds] : []
  publishedModelSettings.value = modelSettingsFromAgent(data)
  if (syncDrafts) {
    prompt.value = publishedPrompt.value
    syncRouteFromAgent(data)
    Object.assign(faqDraft, faqSettingsFrom(data))
    Object.assign(visionDraft, visionSettingsFrom(data))
    entityModeDraft.value = entityModeFrom(data)
    promptVariables.value = publishedPromptVariables.value.map(v => ({ ...v, options: [...v.options] }))
    syncVariableValuesFromDefs(promptVariables.value, true)
    boundKbIds.value = [...publishedKbIds.value]
    knowledgeMode.value = publishedKnowledgeMode.value
    policyDraft.value = policyFrom(data)
    boundSkillIds.value = [...publishedSkillIds.value]
    applyAgentSettings(data)
    loadPersistedTools(data)
    publishedToolsSnapshot.value = serializeToolsSnapshot(tools)
    pendingBochaApiKey.value = null
    pendingBochaApiKeyCleared.value = false
    aiPromptState.bannerVisible = false
    aiPromptState.prevDraft = null
  }
}

async function discardAllDrafts() {
  if (!agent.value || !draftDirty.value) return
  if (!await confirmDialog(t('m5923', { p0: dirtyItems.value.join('、') }))) return
  syncAllPublishedSnapshots(agent.value, { syncDrafts: true })
  showToast(t('m5924'), 'info', 2200)
}
const draftRouteInfo = computed(() => describeRoute(routeOptions.value, routeDraft.value))
const publishedRouteInfo = computed(() => describeRoute(routeOptions.value, publishedRoute.value))
const routedChannel = computed(() => draftRouteInfo.value.primary?.name || '')
const routedModel = computed(() => draftRouteInfo.value.model || '')
const routedSupportsTools = computed(() => draftRouteInfo.value.supportsTools)
// 原生联网：通道在模型网关里开启后，调试与线上都会联网，调试页开关锁定为开
const routedNativeWebSearch = computed(() => draftRouteInfo.value.nativeWebSearch)
const nativeWebSearchLockedHint = computed(() =>
  t('m5925', { p0: routedChannel.value || t('m0720') }))
const nativeWebSearchDebugHint = computed(() =>
  t('m5926', { p0: draftRouteInfo.value.fallbackNativeWebSearch ? t('m5927') : '' }))
const routedLabel = computed(() => {
  if (routedChannel.value && routedModel.value) return `${routedChannel.value} · ${routedModel.value}`
  return routedChannel.value || routedModel.value || t('m5553')
})

function routeSummary(info) {
  const primary = info.primary ? `${info.primary.name}${info.model ? ' · ' + info.model : ''}` : t('m0740')
  const fallback = info.fallback ? info.fallback.name : t('m5928')
  return t('m5929', { p0: info.followPlatform ? t('m5930') : '', p1: primary, p2: info.fallbackFollow && info.fallback ? t('m5931') : '', p3: fallback })
}

// 智能体选了主通道时，模型不在通道列表里就按通道默认模型显示，草稿和已发布用同一个值，避免一进页面就显示「未发布」
function normalizedChoice(choice) {
  const c = { ...choice }
  if (c.primaryProviderId) {
    const channel = routeOptions.value.channels.find(x => x.id === c.primaryProviderId)
    if (channel && channel.selectable) c.modelName = modelOn(channel, c.modelName)
  }
  return c
}

async function loadRouteOptions() {
  routeOptionsLoading.value = true
  try {
    const res = await http.get('/api/model-gateway/chat-route-options')
    if (res.success && res.data) {
      routeOptions.value = { channels: res.data.channels || [], platform: res.data.platform || null }
    } else if (res.message) {
      showToast(res.message, 'error')
    }
  } finally {
    routeOptionsLoading.value = false
  }
}

function syncRouteFromAgent(a) {
  const saved = normalizedChoice(routeChoiceFromAgent(a))
  publishedRoute.value = saved
  routeDraft.value = { ...saved }
}

function onRouteDraftChange(next) {
  routeDraft.value = next
}

function resetRouteDraft() {
  routeDraft.value = { ...publishedRoute.value }
}

// 随调试请求发送的通道草稿；跟随平台默认时模型沿用智能体已发布的模型名
function routeDraftPayload() {
  const d = routeDraft.value
  return {
    primaryProviderId: d.primaryProviderId || null,
    fallbackProviderId: d.fallbackProviderId || null,
    modelName: d.primaryProviderId ? d.modelName : (agent.value?.modelName || null)
  }
}

watch(pageTab, (newTab) => {
  if (newTab === 'api') loadRouteOptions()
})
const inputText = ref('')
const sending = ref(false)
const conversationId = ref('')
const messages = ref([])
const history = ref([])
const speedText = ref('↑ 0 K/s  ↓ 2 K/s')
const theme = ref(localStorage.getItem('theme') || 'dark')
const leftWidth = ref(Number(localStorage.getItem('debugPaneWidth') || 0) || null)
const layoutRef = ref(null)
const leftPane = ref(null)
const streamRef = ref(null)
const settingsWrap = ref(null)
const settingsOpen = ref(false)
const settings = reactive(createDefaultSettings())
const appliedSettings = reactive(createDefaultSettings())
const drag = reactive({ active: false, startX: 0, startWidth: 0 })

const tools = reactive([])

const enabledToolsCount = computed(() => tools.filter(t => t.enabled).length)
const removedTools = ref([])
const boundKbIds = ref([])
const MAX_AGENT_SKILLS = 20
const boundSkillIds = ref([])
const skillOptions = ref([])
const skillOptionsLoaded = ref(false)
const addSkillModalOpen = ref(false)
const boundSkills = computed(() => boundSkillIds.value.map(id => {
  const found = skillOptions.value.find(s => s.id === id)
  return found || { id, name: id, description: '', requiredTools: [], enabled: true, missing: skillOptionsLoaded.value }
}))
// 添加弹窗里只列出启用的技能
const skillCatalog = computed(() => skillOptions.value.filter(s => s.enabled))
const knowledgeCatalog = ref([])
const addKnowledgeModalOpen = ref(false)
const boundKnowledgeBases = computed(() => {
  const catalog = knowledgeCatalog.value
  return boundKbIds.value
    .map(id => catalog.find(kb => kb.id === id) || { id, name: id, searchMethod: 'hybrid_search', indexingTechnique: 'high_quality' })
})

// 知识来源：通用知识库与 Dify 知识库分开使用，一个智能体只能绑定其中一种（后端同样校验）
const KB_SOURCES = [
  { value: 'SPRING_AI', get label() { return t('m2074') } },
  { value: 'DIFY', get label() { return t('m2073') } }
]
const kbSource = ref('SPRING_AI')
// 缺失 provider 的历史数据按 Dify 处理，与后端一致
function kbSourceOf(kb) {
  return kb?.provider === 'SPRING_AI' ? 'SPRING_AI' : 'DIFY'
}
function kbSourceLabel(source) {
  return source === 'DIFY' ? t('m2073') : t('m2074')
}
const boundSource = computed(() => {
  const kb = boundKnowledgeBases.value.find(item => item.provider)
  return kb ? kbSourceOf(kb) : null
})
const sourceCatalog = computed(() => knowledgeCatalog.value.filter(kb => kbSourceOf(kb) === kbSource.value))
// 没有任何 Dify 知识库时不显示来源切换，界面与只用通用知识库时一致
const showSourceSwitch = computed(() => boundSource.value === 'DIFY' || knowledgeCatalog.value.some(kb => kbSourceOf(kb) === 'DIFY'))

const toolSettingsModalOpen = ref(false)
const editingTool = ref(null)
const bochaDbConfigured = ref(false)
const bochaDbInherited = ref(false)
const showApiKey = ref(false)
const testingConnection = ref(false)
const testResult = ref(null)
const editingToolConfig = reactive({
  apiKey: '',
  count: 5,
  freshness: 'noLimit',
  summary: true,
  timezone: 'Asia/Shanghai',
  format: 'yyyy-MM-dd HH:mm:ss',
  description: ''
})

async function testBochaConnection() {
  if (testingConnection.value) return
  testingConnection.value = true
  testResult.value = null
  try {
    const res = await http.post('/api/tools/bocha/test', {
      apiKey: editingToolConfig.apiKey ? editingToolConfig.apiKey.trim() : undefined,
      agentId: agent.value?.id
    })
    if (res.success && res.data) {
      testResult.value = {
        success: true,
        message: res.message || t('m5932'),
        latencyMs: res.data.latencyMs,
        code: res.data.code
      }
      showToast(t('m5933'), 'success', 2500)
    } else {
      testResult.value = {
        success: false,
        message: res.message || t('m5934'),
        latencyMs: res.data?.latencyMs,
        code: res.data?.code
      }
      showToast(res.message || t('m5935'), 'error', 3500)
    }
  } catch (err) {
    testResult.value = {
      success: false,
      message: t('m5936') + (err.message || t('m5937'))
    }
    showToast(t('m5936') + (err.message || t('m5938')), 'error', 3500)
  } finally {
    testingConnection.value = false
  }
}

const GLOBAL_BOCHA_KEY = 'global-bocha-api-key'
function openToolSettings(tool) {
  editingTool.value = tool
  showApiKey.value = false
  testingConnection.value = false
  testResult.value = null
  let currentKey = tool.config?.apiKey || ''
  if (tool.customIcon === 'bocha') {
    bochaDbConfigured.value = false
    bochaDbInherited.value = false
    if (!currentKey) {
      currentKey = localStorage.getItem(GLOBAL_BOCHA_KEY) || ''
    }
    if (agent.value?.id) {
      http.get(`/api/agents/${agent.value.id}/tool-secrets/bocha`).then(res => {
        if (res.success && res.data?.configured) {
          bochaDbConfigured.value = true
          bochaDbInherited.value = !!res.data.inherited
        }
      }).catch(() => {})
    }
  }
  editingToolConfig.apiKey = currentKey
  editingToolConfig.count = tool.config?.count || 5
  editingToolConfig.freshness = tool.config?.freshness || 'noLimit'
  editingToolConfig.summary = tool.config?.summary ?? true
  editingToolConfig.timezone = tool.config?.timezone || 'Asia/Shanghai'
  editingToolConfig.format = tool.config?.format || 'yyyy-MM-dd HH:mm:ss'
  editingToolConfig.description = tool.description || ''
  const saved = tool.config?.paramBindings || {}
  editingParamBindings.value = Object.fromEntries(editingToolParamsOf(tool).map(p => [p.name, saved[p.name] || '']))
  toolSettingsModalOpen.value = true
}
// MCP 工具「参数绑定变量」：{ 参数名: 变量 key }，空字符串表示由模型填写
const mcpToolParamMap = ref({})
const editingParamBindings = ref({})
function editingToolParamsOf(tool) {
  return tool?.category === 'MCP' ? (mcpToolParamMap.value[tool.name] || []) : []
}
const editingToolParams = computed(() => editingToolParamsOf(editingTool.value))
const missingBoundVariables = computed(() => {
  const keys = new Set(promptVariables.value.map(v => v.key))
  return [...new Set(Object.values(editingParamBindings.value).filter(k => k && !keys.has(k)))]
})
function boundParamCount(tool) {
  return Object.keys(tool?.config?.paramBindings || {}).length
}
function boundParamTitle(tool) {
  return Object.entries(tool?.config?.paramBindings || {}).map(([p, v]) => t('m5939', { p0: p, p1: v })).join('\n')
}
function toolParamBindingsPayload() {
  const result = {}
  tools.filter(t => t.enabled && boundParamCount(t)).forEach(t => { result[t.name] = { ...t.config.paramBindings } })
  return result
}

function saveToolSettings() {
  if (editingTool.value?.category === 'MCP') {
    const bindings = Object.fromEntries(Object.entries(editingParamBindings.value).filter(([, v]) => v))
    const config = { ...(editingTool.value.config || {}) }
    if (Object.keys(bindings).length) config.paramBindings = bindings
    else delete config.paramBindings
    editingTool.value.config = config
    showToast(t('m5940', { p0: editingTool.value.prefix, p1: editingTool.value.title }), 'success', 2200)
    toolSettingsModalOpen.value = false
    return
  }
  if (editingTool.value) {
    editingTool.value.config = {
      apiKey: editingToolConfig.apiKey,
      count: editingToolConfig.count,
      freshness: editingToolConfig.freshness,
      summary: editingToolConfig.summary,
      timezone: editingToolConfig.timezone,
      format: editingToolConfig.format
    }
    editingTool.value.description = editingToolConfig.description

    // Bocha Key 先暂存到草稿与本地缓存，供本页调试立即可用；点「发布上线」时再写入后端加密存储
    if (editingTool.value.customIcon === 'bocha') {
      if (editingToolConfig.apiKey && editingToolConfig.apiKey.trim()) {
        const trimmedKey = editingToolConfig.apiKey.trim()
        localStorage.setItem(GLOBAL_BOCHA_KEY, trimmedKey)
        pendingBochaApiKey.value = trimmedKey
        pendingBochaApiKeyCleared.value = false
      }
    }

    syncToolsConfig()
    showToast(t('m5940', { p0: editingTool.value.prefix, p1: editingTool.value.title }), 'success', 2200)
  }
  toolSettingsModalOpen.value = false
}

function resetToolSettings() {
  if (editingTool.value?.category === 'MCP') {
    editingParamBindings.value = Object.fromEntries(Object.keys(editingParamBindings.value).map(k => [k, '']))
    showToast(t('m5941'), 'info', 1800)
    return
  }
  if (editingTool.value?.customIcon === 'bocha') {
    editingToolConfig.apiKey = ''
    editingToolConfig.count = 5
    editingToolConfig.freshness = 'noLimit'
    editingToolConfig.summary = true
    pendingBochaApiKey.value = null
    pendingBochaApiKeyCleared.value = true
  } else {
    editingToolConfig.timezone = 'Asia/Shanghai'
    editingToolConfig.format = 'yyyy-MM-dd HH:mm:ss'
  }
  editingToolConfig.description = editingTool.value?.description || ''
  showToast(t('m5942'), 'info', 1800)
}

// 工具配置统一走草稿态：本页修改只影响当前调试，点击「发布上线」才写入智能体
function syncToolsConfig() {
  // no-op: reactive tools array drives both draft preview and publish payload
}

function toggleToolEnabled(tool) {
  showToast(t('m5943', { p0: tool.prefix, p1: tool.title, p2: tool.enabled ? t('m0187') : t('m4762') }), 'info', 1800)
}

function deleteTool(tool) {
  const idx = tools.findIndex(t => t.name === tool.name)
  if (idx !== -1) {
    tools.splice(idx, 1)
    showToast(t('m5944', { p0: tool.prefix, p1: tool.title }), 'info', 2500)
  }
}

const addToolModalOpen = ref(false)
const toolCatalogKeyword = ref('')
const standardToolCatalog = ref([])

const filteredToolCatalog = computed(() => {
  const q = toolCatalogKeyword.value.trim().toLowerCase()
  if (!q) return standardToolCatalog.value
  return standardToolCatalog.value.filter(t =>
    [t.name, t.title, t.prefix, t.code, t.help, t.description]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(q))
  )
})

function isToolAttached(catTool) {
  return tools.some(t =>
    (catTool.id && t.id === catTool.id)
    || (catTool.code && t.code === catTool.code)
    || t.name === catTool.name
  )
}

async function loadPlatformCatalog() {
  const [res, mcpRes] = await Promise.all([
    http.get('/api/platform-tools'),
    http.get('/api/mcp-servers/available-tools')
  ])
  const rows = Array.isArray(res?.data) ? res.data : (res?.data?.records || [])
  const catalog = res?.success ? rows : FALLBACK_PLATFORM_TOOLS
  const mcpTools = (mcpRes?.success && Array.isArray(mcpRes.data)) ? mcpRes.data.map(mcpToDebugTool) : []
  // 参数定义单独存放，不写进智能体的工具配置
  mcpToolParamMap.value = (mcpRes?.success && Array.isArray(mcpRes.data))
    ? Object.fromEntries(mcpRes.data.map(v => [v.functionName, mcpToolParams(v)]))
    : {}
  standardToolCatalog.value = catalog
    .filter(t => t.enabled !== false)
    .map(toDebugTool)
    .concat(mcpTools)
}

// 同一类工具（如两个联网检索）同时启用时，模型选哪个不稳定，还可能重复计费
const DUPLICATE_CATEGORY_LABELS = { get SEARCH() { return t('m3052') }, get MAP() { return t('m3053') }, get DATABASE() { return t('m3054') }, get FILE() { return t('m3055') } }
const duplicateToolHints = computed(() => {
  const groups = {}
  tools.filter(t => t.enabled && !t.unavailable).forEach(t => {
    const cat = t.category === 'MCP' ? t.mcpCategory : t.category
    if (t.code === 'hot_list' || !DUPLICATE_CATEGORY_LABELS[cat]) return
    ;(groups[cat] ||= []).push(t.title || t.name)
  })
  return Object.entries(groups)
    .filter(([, names]) => names.length > 1)
    .map(([cat, names]) => t('m5945', { p0: DUPLICATE_CATEGORY_LABELS[cat], p1: names.length, p2: names.join('、') }))
})

function knowledgeBadge(kb) {
  const quality = kb?.indexingTechnique === 'economy' ? t('m5946') : t('m5947')
  const method = kb?.searchMethod
  let methodLabel = t('m1820')
  if (method === 'semantic_search') methodLabel = t('m1821')
  else if (method === 'full_text_search') methodLabel = t('m1822')
  return `${quality} · ${methodLabel}`
}

async function loadKnowledgeCatalog() {
  const res = await http.get('/api/knowledge-bases', { page: 1, size: 100 })
  if (res.success && res.data) {
    knowledgeCatalog.value = res.data.records || []
  }
}

async function openAddKnowledgeModal() {
  await loadKnowledgeCatalog()
  kbSource.value = boundSource.value || 'SPRING_AI'
  addKnowledgeModalOpen.value = true
}

function bindKnowledgeBase(kb) {
  if (!kb?.id || boundKbIds.value.includes(kb.id)) return
  boundKbIds.value = [...boundKbIds.value, kb.id]
  showToast(t('m5948', { p0: kb.name }), 'success', 2200)
}

function unbindKnowledgeBase(kb) {
  boundKbIds.value = boundKbIds.value.filter(id => id !== kb.id)
  showToast(t('m5949', { p0: kb.name }), 'info', 2200)
}

// 知识库使用方式（草稿态）：先检索后回答（默认）/ 模型自主检索
function setKnowledgeMode(mode) {
  if (!agent.value?.id || knowledgeMode.value === mode) return
  knowledgeMode.value = mode
  const label = mode === 'VERIFIED' ? t('deep.switched') : (mode === 'AGENTIC' ? t('m5950') : t('m5951'))
  showToast(label + t('m5952'), 'success', 2200)
}

// FAQ 优先直答：和提示词、模型通道一样是草稿——在本页修改只随调试请求生效，「发布上线」后才写入智能体，线上才生效
const FAQ_MISS_DEFAULT_REPLY = t('m5953')
function faqSettingsFrom(a) {
  const t = Number(a?.faqDirectThreshold)
  return {
    faqDirectAnswer: !!a?.faqDirectAnswer,
    faqDirectThreshold: Number.isFinite(t) && t > 0 ? t : 0.92,
    faqDirectSkipOnPrompt: !!a?.faqDirectSkipOnPrompt,
    faqDirectMissMode: a?.faqDirectMissMode === 'FIXED' ? 'FIXED' : 'FALLBACK',
    faqDirectMissReply: a?.faqDirectMissReply || ''
  }
}
function sameFaqSettings(x, y) {
  return x.faqDirectAnswer === y.faqDirectAnswer
    && Number(x.faqDirectThreshold) === Number(y.faqDirectThreshold)
    && x.faqDirectSkipOnPrompt === y.faqDirectSkipOnPrompt
    && x.faqDirectMissMode === y.faqDirectMissMode
    && (x.faqDirectMissReply || '').trim() === (y.faqDirectMissReply || '').trim()
}
const faqPublished = computed(() => faqSettingsFrom(agent.value))
const faqDraft = reactive(faqSettingsFrom(null))
const faqDirectDirty = computed(() => !sameFaqSettings(faqDraft, faqPublished.value))
let faqDraftAgentId = null
// 换了智能体，或草稿没改过时已发布的设置变了（发布、其他页面修改后），草稿跟着已发布的走；改过的草稿保留
watch(faqPublished, (pub, old) => {
  const id = agent.value?.id || null
  if (id !== faqDraftAgentId || !old || sameFaqSettings(faqDraft, old)) {
    Object.assign(faqDraft, pub)
  }
  faqDraftAgentId = id
}, { immediate: true })

// 按需看图（M3）：和 FAQ 直答一样是草稿——本页修改只随调试请求生效，「发布上线」后才写入智能体
const VISION_DEFAULT_LIMIT = 200
function visionSettingsFrom(a) {
  const n = Number(a?.visionDailyLimit)
  return {
    visionAnswer: !!a?.visionAnswer,
    visionDailyLimit: Number.isFinite(n) && n >= 1 ? n : VISION_DEFAULT_LIMIT
  }
}
function sameVisionSettings(x, y) {
  return x.visionAnswer === y.visionAnswer && Number(x.visionDailyLimit) === Number(y.visionDailyLimit)
}
const visionPublished = computed(() => visionSettingsFrom(agent.value))
const visionDraft = reactive(visionSettingsFrom(null))
const visionDirty = computed(() => !sameVisionSettings(visionDraft, visionPublished.value))
const visionAgenticWarn = computed(() => visionDraft.visionAnswer && knowledgeMode.value === 'AGENTIC' && routedSupportsTools.value)
let visionDraftAgentId = null
watch(visionPublished, (pub, old) => {
  const id = agent.value?.id || null
  if (id !== visionDraftAgentId || !old || sameVisionSettings(visionDraft, old)) {
    Object.assign(visionDraft, pub)
  }
  visionDraftAgentId = id
}, { immediate: true })

function revertVisionDraft() {
  Object.assign(visionDraft, visionPublished.value)
}

function clampVisionLimit() {
  const v = Math.round(Number(visionDraft.visionDailyLimit))
  visionDraft.visionDailyLimit = Number.isFinite(v) ? Math.min(100000, Math.max(1, v)) : VISION_DEFAULT_LIMIT
}

function visionDraftPayload() {
  return {
    visionAnswer: visionDraft.visionAnswer,
    visionDailyLimit: Number(visionDraft.visionDailyLimit),
    entityAnswerMode: entityModeDraft.value
  }
}

// 结构化名单的回答方式：没设置过的老智能体按「模型整理」
const ENTITY_MODE_OPTIONS = [
  { value: 'MODEL', get label() { return t('m5954') }, get tip() { return t('m5955') } },
  { value: 'AUTO', get label() { return t('m5956') }, get tip() { return t('m5957') } },
  { value: 'DIRECT', get label() { return t('m2402') }, get tip() { return t('m5958') } }
]
function entityModeFrom(a) {
  const m = String(a?.entityAnswerMode || '').toUpperCase()
  return m === 'AUTO' || m === 'DIRECT' ? m : 'MODEL'
}
const entityModePublished = computed(() => entityModeFrom(agent.value))
const entityModeDraft = ref('MODEL')
const entityModeDirty = computed(() => entityModeDraft.value !== entityModePublished.value)
let entityModeAgentId = null
watch(entityModePublished, (pub, old) => {
  const id = agent.value?.id || null
  if (id !== entityModeAgentId || !old || entityModeDraft.value === old) entityModeDraft.value = pub
  entityModeAgentId = id
}, { immediate: true })

function revertFaqDraft() {
  Object.assign(faqDraft, faqPublished.value)
}

function clampFaqDraftThreshold() {
  const v = Number(faqDraft.faqDirectThreshold)
  faqDraft.faqDirectThreshold = Number.isFinite(v) ? Math.min(0.99, Math.max(0.8, Math.round(v * 100) / 100)) : 0.92
}

// 仅测试直答：调用同一个匹配服务，不调用模型、不写会话和命中统计
const faqTestMessage = ref('')
const faqTesting = ref(false)
const faqTestResult = ref(null)
const faqTestError = ref('')

function faqMethodLabel(method) {
  return method === 'exact' ? t('m2993') : method === 'lexical' ? t('m5959') : t('m5960')
}

function faqTestStage(key) {
  return faqTestResult.value?.diagnostics?.[key] || t('m5716')
}

async function runFaqDirectTest() {
  const message = faqTestMessage.value.trim()
  if (!message || faqTesting.value) return
  const ids = boundKnowledgeBases.value.map(kb => kb.id)
  if (!ids.length) {
    faqTestError.value = t('m5961')
    faqTestResult.value = null
    return
  }
  faqTesting.value = true
  faqTestError.value = ''
  try {
    const res = await http.post('/api/knowledge-bases/faq-direct/test', {
      knowledgeBaseIds: ids,
      message,
      threshold: Number(faqDraft.faqDirectThreshold)
    })
    if (res?.success) {
      faqTestResult.value = res.data
    } else {
      faqTestResult.value = null
      faqTestError.value = res?.message || t('m1118')
    }
  } finally {
    faqTesting.value = false
  }
}

// 随调试请求发送的草稿；发布时写入智能体（固定回答传空字符串表示清空、用默认话术）
function faqDraftPayload() {
  return {
    faqDirectAnswer: faqDraft.faqDirectAnswer,
    faqDirectThreshold: Number(faqDraft.faqDirectThreshold),
    faqDirectSkipOnPrompt: faqDraft.faqDirectSkipOnPrompt,
    faqDirectMissMode: faqDraft.faqDirectMissMode,
    faqDirectMissReply: (faqDraft.faqDirectMissReply || '').trim()
  }
}

async function loadSkillOptions() {
  const res = await http.get('/api/skills')
  if (res.success && Array.isArray(res.data)) {
    skillOptions.value = res.data
    skillOptionsLoaded.value = true
  }
}

// 技能需要、但当前智能体没有启用的工具（按函数名比较）
function missingSkillTools(skill) {
  const required = skill?.requiredTools || []
  if (!required.length) return []
  const enabled = new Set(tools.filter(t => t.enabled && !t.unavailable)
    .flatMap(t => [t.code, t.name]).filter(Boolean).map(v => String(v).toLowerCase()))
  return required.filter(code => !enabled.has(String(code).toLowerCase()))
}

// 工具调用摘要里去掉加载技能那几条，技能单独显示
function toolTextWithoutSkills(text) {
  if (!text) return ''
  return text.split(' | ').filter(part => !part.startsWith(t('m5962')) && !part.startsWith(t('m0855'))).join(' | ')
}

async function openAddSkillModal() {
  await loadSkillOptions()
  addSkillModalOpen.value = true
}

function bindSkill(skill) {
  if (!skill?.id || boundSkillIds.value.includes(skill.id)) return
  if (boundSkillIds.value.length >= MAX_AGENT_SKILLS) {
    showToast(t('m5963', { p0: MAX_AGENT_SKILLS }), 'warning', 2200)
    return
  }
  boundSkillIds.value = [...boundSkillIds.value, skill.id]
  showToast(t('m5964', { p0: skill.name }), 'success', 2200)
}

function unbindSkill(skill) {
  boundSkillIds.value = boundSkillIds.value.filter(id => id !== skill.id)
  showToast(t('m5949', { p0: skill.name }), 'info', 2200)
}

async function openAddToolModal() {
  toolCatalogKeyword.value = ''
  await loadPlatformCatalog()
  addToolModalOpen.value = true
}

function addToolFromCatalog(toolItem) {
  if (isToolAttached(toolItem)) {
    showToast(t('m5965', { p0: toolItem.title }), 'warning', 2000)
    return
  }
  const newTool = JSON.parse(JSON.stringify(toolItem))
  newTool.enabled = true
  if (newTool.customIcon === 'bocha') {
    const savedGlobalKey = localStorage.getItem(GLOBAL_BOCHA_KEY)
    if (savedGlobalKey) {
      if (!newTool.config) newTool.config = {}
      newTool.config.apiKey = savedGlobalKey
    }
  }
  tools.push(newTool)
  showToast(t('m5966', { p0: toolItem.prefix, p1: toolItem.title }), 'success', 2200)
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 去掉回答里的引用角标；页面显示和复制都用这份文字 */
function cleanAnswer(content) {
  return String(content || '')
    .replace(/\[\d+\]/g, '')
    .replace(/【\d+】/g, '')
    .replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+/g, '')
    .trim()
}

function formatHtml(content, isUser) {
  if (!content) return ''
  return isUser ? escapeHtml(content) : renderMarkdown(cleanAnswer(content))
}

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', theme.value)
  localStorage.setItem('theme', theme.value)
}

function resetChat() {
  conversationId.value = ''
  history.value = []
  messages.value = []
  copiedIndex.value = null
  activeLiveTrace.value = null
  selectedTraceTurnId.value = ''
  previewTab.value = 'chat'
}

// ==================== 调用链路（实时 + 历史轮次 + 开关，默认关闭，按需开启） ====================
const TRACE_ENABLED_KEY = 'debug-trace-enabled'
const traceEnabled = ref((() => {
  try { return localStorage.getItem(TRACE_ENABLED_KEY) === 'true' } catch { return false }
})())
const previewTab = ref('chat') // 'chat' | 'trace'
const activeLiveTrace = ref(null)
const selectedTraceTurnId = ref('')

function toggleTraceEnabled() {
  traceEnabled.value = !traceEnabled.value
  try { localStorage.setItem(TRACE_ENABLED_KEY, String(traceEnabled.value)) } catch {}
  showToast(traceEnabled.value ? t('m5967') : t('m5968'), 'success', 1800)
}

const traceTurns = computed(() => {
  const list = []
  let round = 0
  let lastUserText = ''
  for (const m of messages.value) {
    if (m.role === 'user') {
      lastUserText = m.copyText || ''
    } else if (m.role === 'assistant' && m.trace) {
      round += 1
      const dur = m.trace.totalDurationMs
      list.push({
        id: m.traceId || m.trace.traceId || `turn-${round}`,
        round,
        questionPreview: lastUserText ? (lastUserText.length > 18 ? lastUserText.slice(0, 18) + '…' : lastUserText) : t('m5969', { p0: round }),
        status: m.streaming ? 'running' : (m.trace.status || 'ok'),
        durationText: dur != null ? (dur >= 1000 ? `${(dur / 1000).toFixed(2)}s` : `${dur}ms`) : '-',
        trace: m.trace,
        live: !!m.streaming
      })
    }
  }
  if (sending.value && activeLiveTrace.value && !list.some(t => t.trace === activeLiveTrace.value)) {
    round += 1
    list.push({
      id: activeLiveTrace.value.traceId || `live-${round}`,
      round,
      questionPreview: lastUserText ? (lastUserText.length > 18 ? lastUserText.slice(0, 18) + '…' : lastUserText) : t('m5970'),
      status: 'running',
      durationText: t('m0781'),
      trace: activeLiveTrace.value,
      live: true
    })
  }
  return list
})

const selectedTraceEntry = computed(() => {
  if (!traceTurns.value.length) return null
  if (selectedTraceTurnId.value) {
    const matched = traceTurns.value.find(t => t.id === selectedTraceTurnId.value)
    if (matched) return matched
  }
  return traceTurns.value[traceTurns.value.length - 1]
})

const selectedTrace = computed(() => selectedTraceEntry.value?.trace || null)
const isSelectedTraceLive = computed(() => !!selectedTraceEntry.value?.live)

const currentLiveStepText = computed(() => {
  const steps = activeLiveTrace.value?.steps || []
  if (!steps.length) return ''
  const running = [...steps].reverse().find(s => s.status === 'running')
  if (!running) return ''
  return `${running.name}${running.summary ? ' · ' + running.summary : '...'}`
})

function openMessageTrace(msg) {
  if (!msg?.trace) return
  selectedTraceTurnId.value = msg.traceId || msg.trace.traceId || ''
  previewTab.value = 'trace'
}

function upsertLiveTraceStep(traceId, step) {
  if (!activeLiveTrace.value) {
    activeLiveTrace.value = {
      traceId: traceId || `live-${Date.now()}`,
      status: 'running',
      startedAt: Date.now(),
      steps: []
    }
  }
  if (traceId && !activeLiveTrace.value.traceId) {
    activeLiveTrace.value.traceId = traceId
  }
  const idx = activeLiveTrace.value.steps.findIndex(s => s.id === step.id)
  if (idx >= 0) {
    activeLiveTrace.value.steps[idx] = step
  } else {
    activeLiveTrace.value.steps.push(step)
  }
}

// 同一时间只有一条消息显示“已复制”
const copiedIndex = ref(null)
let copiedTimer = null

async function copyMessage(msg, index) {
  if (!(await copyToClipboard(msg.copyText))) {
    showToast(t('m2167'), 'error')
    return
  }
  copiedIndex.value = index
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => { copiedIndex.value = null }, 1500)
}

function appendChatMessage(message) {
  const count = messages.value.push({ ...message, createdAt: new Date().toISOString() })
  return messages.value[count - 1]
}

async function sendChat() {
  if (!agent.value || !inputText.value.trim() || sending.value) return
  if (missingRequiredVars.value.length) {
    debugVarsOpen.value = true
    const first = missingRequiredVars.value[0]
    showToast(t('m5971', { p0: first.label || first.key }), 'error', 2800)
    return
  }
  const text = inputText.value.trim()
  inputText.value = ''
  // 只带本次问题之前的最近 N 轮（本次问题单独作为 message 发送）
  const priorHistory = memoryTurns.value ? history.value.slice(-memoryTurns.value * 2) : []
  appendChatMessage({ role: 'user', html: escapeHtml(text), copyText: text })
  history.value.push({ role: 'user', content: text })
  sending.value = true
  await nextTick()
  if (streamRef.value) streamRef.value.scrollTop = streamRef.value.scrollHeight

  const user = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
  })()

  const enabledToolNames = tools.filter(t => t.enabled).map(t => t.name)
  const bochaApiKey = tools.find(t => t.customIcon === 'bocha')?.config?.apiKey || localStorage.getItem(GLOBAL_BOCHA_KEY) || undefined

  const payload = {
    message: text,
    prompt: prompt.value,
    routeDraft: routeDraftPayload(),
    faqDirectDraft: faqDraftPayload(),
    visionAnswerDraft: visionDraft.visionAnswer,
    visionDailyLimitDraft: Number(visionDraft.visionDailyLimit),
    entityAnswerModeDraft: entityModeDraft.value,
    knowledgeBaseIdsDraft: [...boundKbIds.value],
    knowledgeModeDraft: knowledgeMode.value,
    verifiedPolicyDraft: knowledgeMode.value === 'VERIFIED' ? policyDraft.value : undefined,
    skillIdsDraft: [...boundSkillIds.value],
    promptVariablesDraft: promptVariables.value,
    toolParamBindingsDraft: toolParamBindingsPayload(),
    memoryTurnsDraft: memoryTurns.value,
    memoryCompressionDraft: memoryCompressionEnabled.value,
    history: priorHistory,
    generation: buildGeneration(appliedSettings),
    conversationId: conversationId.value || undefined,
    account: user.username || user.nickname || undefined,
    enabledTools: enabledToolNames,
    inputs: buildVariableInputsPayload(),
    traceEnabled: traceEnabled.value,
    toolConfigs: {
      bochaApiKey
    }
  }
  if (streamMode.value) {
    await sendStreaming(payload)
    return
  }

  const res = await http.post(`/api/agents/${agent.value.id}/messages`, payload)
  sending.value = false
  if (res.success && res.data) {
    if (res.data.conversationId) conversationId.value = res.data.conversationId
    const reply = res.data.reply
    const tool = res.data.toolCalled || null
    const trace = res.data.trace || null
    appendChatMessage({
      role: 'assistant',
      html: formatHtml(reply, false),
      copyText: markdownToPlainText(cleanAnswer(reply)),
      tool,
      skills: res.data.skillsLoaded || [],
      searches: res.data.knowledgeSearches || [],
      navigation: res.data.navigation,
      images: res.data.images || [],
      videos: res.data.videos || [],
      attachments: res.data.attachments || [],
      traceId: trace?.traceId || '',
      trace,
      meta: { model: res.data.model || routedModel.value, latencyMs: res.data.latencyMs || 240, tokensUsed: res.data.tokensUsed || 150, cachedPromptTokens: res.data.cachedPromptTokens || 0, failoverFrom: res.data.failoverFrom || '', channel: res.data.channel || '', routeNotice: res.data.routeNotice || '', source: res.data.source || '', faqId: res.data.faqId || '', faqMatch: res.data.faqMatch || '', faqSimilarity: res.data.faqSimilarity ?? null }
    })
    if (trace?.traceId) selectedTraceTurnId.value = trace.traceId
    history.value.push({ role: 'assistant', content: reply })
    speedText.value = `↑ 0.1 K/s  ↓ ${(Math.random() * 2.2 + 1.1).toFixed(1)} K/s`
  } else {
    const failure = t('m5972', { p0: res.message || t('m0786') })
    appendChatMessage({ role: 'assistant', html: escapeHtml(failure), copyText: failure })
  }
  await nextTick()
  if (streamRef.value) streamRef.value.scrollTop = streamRef.value.scrollHeight
}

// 流式输出：回答边生成边显示；开关按浏览器记住，默认开启
const STREAM_MODE_KEY = 'debug-stream-mode'
const streamMode = ref((() => {
  try { return localStorage.getItem(STREAM_MODE_KEY) !== 'false' } catch { return true }
})())
const streamingActive = ref(false)
// 流式输出时距上一次收到内容的秒数（≥3 秒才显示），让用户知道还在等，而不是卡死
const streamWaitSec = ref(0)

function toggleStreamMode() {
  streamMode.value = !streamMode.value
  try { localStorage.setItem(STREAM_MODE_KEY, String(streamMode.value)) } catch {}
  showToast(streamMode.value ? t('m5973') : t('m5974'), 'success', 1600)
}

function scrollToBottom() {
  nextTick(() => {
    if (streamRef.value) streamRef.value.scrollTop = streamRef.value.scrollHeight
  })
}

async function sendStreaming(payload) {
  const started = performance.now()
  let msg = null
  let answer = ''
  let firstTokenMs = null
  let finished = false
  let errorMessage = ''
  let errorTrace = null

  if (traceEnabled.value) {
    activeLiveTrace.value = {
      traceId: `live-${Date.now()}`,
      status: 'running',
      startedAt: Date.now(),
      steps: []
    }
    selectedTraceTurnId.value = activeLiveTrace.value.traceId
  } else {
    activeLiveTrace.value = null
  }

  const ensureMessage = () => {
    if (!msg) {
      msg = appendChatMessage({
        role: 'assistant',
        html: '',
        tool: null,
        meta: null,
        streaming: true,
        traceId: activeLiveTrace.value?.traceId || '',
        trace: activeLiveTrace.value
      })
      streamingActive.value = true
    }
    return msg
  }

  let lastOutputAt = started
  streamWaitSec.value = 0
  const waitTimer = setInterval(() => {
    const sec = Math.floor((performance.now() - lastOutputAt) / 1000)
    streamWaitSec.value = sec >= 3 ? sec : 0
  }, 500)

  const res = await http.stream(`/api/agents/${agent.value.id}/messages/stream`, payload, {
    onEvent: (event, data) => {
      if (event === 'trace_step' && data?.step) {
        upsertLiveTraceStep(data.traceId, data.step)
        if (data.traceId) selectedTraceTurnId.value = data.traceId
        if (msg) {
          msg.traceId = activeLiveTrace.value?.traceId || msg.traceId
          msg.trace = activeLiveTrace.value
        }
      } else if (event === 'message') {
        lastOutputAt = performance.now()
        streamWaitSec.value = 0
        if (firstTokenMs == null) firstTokenMs = Math.round(performance.now() - started)
        answer += data?.answer || ''
        const current = ensureMessage()
        current.html = formatHtml(answer, false)
        current.copyText = markdownToPlainText(cleanAnswer(answer))
        scrollToBottom()
      } else if (event === 'message_end') {
        const reply = data?.reply || answer
        const m = ensureMessage()
        m.html = formatHtml(reply, false)
        m.copyText = markdownToPlainText(cleanAnswer(reply))
        m.tool = data?.toolCalled || null
        m.skills = data?.skillsLoaded || []
        m.searches = data?.knowledgeSearches || []
        m.navigation = data?.navigation
        m.images = data?.images || []
        m.videos = data?.videos || []
        m.attachments = data?.attachments || []
        if (data?.trace) {
          m.trace = data.trace
          m.traceId = data.trace.traceId || m.traceId
          selectedTraceTurnId.value = m.traceId
        }
        m.meta = {
          model: data?.model || routedModel.value,
          latencyMs: data?.latencyMs ?? Math.round(performance.now() - started),
          tokensUsed: data?.tokensUsed ?? 0,
          cachedPromptTokens: data?.cachedPromptTokens ?? 0,
          firstTokenMs,
          failoverFrom: data?.failoverFrom || '',
          channel: data?.channel || '',
          routeNotice: data?.routeNotice || '',
          source: data?.source || '',
          faqId: data?.faqId || '',
          faqMatch: data?.faqMatch || '',
          faqSimilarity: data?.faqSimilarity ?? null
        }
        if (data?.conversationId) conversationId.value = data.conversationId
        history.value.push({ role: 'assistant', content: reply })
        finished = true
      } else if (event === 'error') {
        errorMessage = data?.message || t('m5975')
        if (data?.trace) {
          errorTrace = data.trace
        }
      }
    }
  })

  clearInterval(waitTimer)
  streamWaitSec.value = 0
  if (msg) msg.streaming = false
  sending.value = false
  streamingActive.value = false
  if (!finished) {
    const reason = errorMessage || res.message || t('m0003')
    const finalErrorTrace = errorTrace || (activeLiveTrace.value ? {
      ...activeLiveTrace.value,
      status: 'error',
      error: reason,
      totalDurationMs: Math.max(0, Date.now() - activeLiveTrace.value.startedAt)
    } : null)
    if (msg && answer) {
      msg.html = formatHtml(answer, false) + t('m5976', { p0: escapeHtml(reason) })
      if (finalErrorTrace) {
        msg.trace = finalErrorTrace
        msg.traceId = finalErrorTrace.traceId || msg.traceId
      }
    } else {
      appendChatMessage({
        role: 'assistant',
        html: t('m5972', { p0: escapeHtml(reason) }),
        copyText: t('m5972', { p0: reason }),
        traceId: finalErrorTrace?.traceId || '',
        trace: finalErrorTrace
      })
    }
    if (finalErrorTrace?.traceId) selectedTraceTurnId.value = finalErrorTrace.traceId
  }
  activeLiveTrace.value = null
  scrollToBottom()
}

function optimizePrompt() {
  prompt.value = t('m5977')
  showToast(t('m5978'), 'success', 2500)
}

async function publish(note) {
  if (!agent.value) return false
  const draft = routeDraft.value
  const res = await http.put(`/api/agents/${agent.value.id}`, {
    ...agent.value,
    promptChangeSource: 'PUBLISH',
    promptChangeNote: note || undefined,
    // 空字符串表示改回跟随平台默认；跟随平台时不改智能体的模型名
    primaryProviderId: draft.primaryProviderId || '',
    fallbackProviderId: draft.fallbackProviderId || '',
    modelName: draft.primaryProviderId ? draft.modelName : agent.value.modelName,
    systemPrompt: prompt.value,
    temperature: Number(appliedSettings.temperature.value),
    topP: Number(appliedSettings.topP.value),
    maxTokens: Number(appliedSettings.maxTokens.value),
    memoryTurns: memoryTurns.value,
    memoryCompression: memoryCompressionEnabled.value,
    thinkingMode: appliedSettings.thinking.value,
    toolsConfig: JSON.stringify(tools),
    promptVariables: promptVariables.value,
    knowledgeBaseIds: [...boundKbIds.value],
    knowledgeMode: knowledgeMode.value,
    ...policyPayload(),
    skillIds: [...boundSkillIds.value],
    ...faqDraftPayload(),
    ...visionDraftPayload()
  })
  if (res.success && res.data) {
    // 同步待发布的 Bocha 密钥草稿
    if (pendingBochaApiKey.value) {
      await http.put(`/api/agents/${agent.value.id}/tool-secrets/bocha`, { apiKey: pendingBochaApiKey.value })
        .then(() => {
          bochaDbConfigured.value = true
          bochaDbInherited.value = false
        })
        .catch(err => console.warn('Sync bocha secret on publish failed:', err))
    } else if (pendingBochaApiKeyCleared.value) {
      await http.delete(`/api/agents/${agent.value.id}/tool-secrets/bocha`).catch(() => {})
      bochaDbConfigured.value = false
      bochaDbInherited.value = false
    }
    agent.value = res.data
    syncAllPublishedSnapshots(res.data, { syncDrafts: true })
    showToast(t('m5979'), 'success', 2500)
    loadPromptVersions()
    return true
  }
  showToast(res.message || t('m5980'), 'error')
  return false
}

// ==================== 系统提示词版本 ====================
const promptVersions = ref([])
const versionsOpen = ref(false)
const versionsLoading = ref(false)
const selectedVersion = ref(null) // 含全文的版本详情
const versionView = ref('content') // content | diff
const versionBusy = ref(false)
const publishDialog = reactive({ open: false, mode: 'publish', note: '', version: null })
const noteInputRef = ref(null)

const onlineVersion = computed(() => promptVersions.value.find(v => v.current) || null)
const nextVersionNo = computed(() => {
  if (promptVersions.value.length) return promptVersions.value[0].versionNo + 1
  // 还没有版本的旧智能体：首次发布会先补记修改前的提示词为 v1
  return publishedPrompt.value.trim() ? 2 : 1
})

async function loadPromptVersions() {
  if (!agent.value) return
  const res = await http.get(`/api/agents/${agent.value.id}/prompt-versions`)
  promptVersions.value = res.success && Array.isArray(res.data) ? res.data : []
}

async function openVersions() {
  if (!agent.value) return
  versionsOpen.value = true
  versionsLoading.value = true
  await loadPromptVersions()
  versionsLoading.value = false
  const first = onlineVersion.value || promptVersions.value[0]
  if (first) await selectVersion(first)
  else selectedVersion.value = null
}

async function selectVersion(v) {
  const res = await http.get(`/api/agents/${agent.value.id}/prompt-versions/${v.id}`)
  if (res.success && res.data) {
    selectedVersion.value = { ...res.data, current: v.current }
  } else {
    showToast(res.message || t('m5981'), 'error')
  }
}

async function loadVersionToDraft() {
  const v = selectedVersion.value
  if (!v) return
  if (promptDirty.value && prompt.value !== v.systemPrompt && !await confirmDialog(t('m5982'))) return
  prompt.value = v.systemPrompt || ''
  versionsOpen.value = false
  showToast(t('m5983', { p0: v.versionNo }), 'success', 2500)
}

function openPublishDialog() {
  if (!agent.value || !draftDirty.value) return
  Object.assign(publishDialog, { open: true, mode: 'publish', note: '', version: null })
  nextTick(() => noteInputRef.value && noteInputRef.value.focus())
}

function openRollbackDialog() {
  const v = selectedVersion.value
  if (!v || v.current) return
  Object.assign(publishDialog, { open: true, mode: 'rollback', note: t('m5984', { p0: v.versionNo }), version: v })
  nextTick(() => noteInputRef.value && noteInputRef.value.select())
}

async function confirmPublishDialog() {
  if (versionBusy.value) return
  versionBusy.value = true
  try {
    if (publishDialog.mode === 'rollback') {
      await rollbackTo(publishDialog.version, publishDialog.note.trim())
    } else if (await publish(publishDialog.note.trim())) {
      publishDialog.open = false
    }
  } finally {
    versionBusy.value = false
  }
}

// 回滚只改系统提示词：以当前已保存的智能体为基础提交，不带上草稿中的工具与参数修改
async function rollbackTo(v, note) {
  const res = await http.put(`/api/agents/${agent.value.id}`, {
    ...agent.value,
    systemPrompt: v.systemPrompt || '',
    promptChangeSource: 'ROLLBACK',
    promptChangeNote: note || t('m5984', { p0: v.versionNo })
  })
  if (!res.success) {
    showToast(res.message || t('m5985'), 'error')
    return
  }
  agent.value = res.data
  prompt.value = v.systemPrompt || ''
  publishedPrompt.value = prompt.value
  publishDialog.open = false
  await loadPromptVersions()
  const latest = promptVersions.value[0]
  if (versionsOpen.value && latest) await selectVersion(latest)
  showToast(latest ? t('m5986', { p0: latest.versionNo }) : t('m5987'), 'success', 2500)
}

// 行级对比：所选版本（旧）→ 当前草稿（新）
const versionDiff = computed(() => {
  if (!selectedVersion.value || versionView.value !== 'diff') return []
  return diffLines(selectedVersion.value.systemPrompt || '', prompt.value || '')
})
const versionDiffStats = computed(() => {
  const lines = versionDiff.value
  const added = lines.filter(l => l.type === 'add').length
  const removed = lines.filter(l => l.type === 'del').length
  return { added, removed, same: added === 0 && removed === 0 }
})

function diffLines(oldText, newText) {
  const a = oldText.replace(/\r\n/g, '\n').split('\n')
  const b = newText.replace(/\r\n/g, '\n').split('\n')
  const n = a.length
  const m = b.length
  // 提示词最多几千字，行数有限；极端情况下退化为整段替换
  if (n * m > 1000000) {
    return [...a.map(text => ({ type: 'del', text })), ...b.map(text => ({ type: 'add', text }))]
  }
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const out = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: 'same', text: a[i] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', text: a[i++] })
    } else {
      out.push({ type: 'add', text: b[j++] })
    }
  }
  while (i < n) out.push({ type: 'del', text: a[i++] })
  while (j < m) out.push({ type: 'add', text: b[j++] })
  return out
}

function formatLocalTime(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const pad = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function startDrag(e) {
  drag.active = true
  drag.startX = e.clientX
  drag.startWidth = leftPane.value.getBoundingClientRect().width
  document.body.style.cursor = 'col-resize'
}

function onMove(e) {
  if (!drag.active || !layoutRef.value) return
  const total = layoutRef.value.getBoundingClientRect().width
  const min = Math.max(360, total * 0.25)
  const max = Math.min(total - 360, total * 0.75)
  let width = drag.startWidth + (e.clientX - drag.startX)
  width = Math.min(max, Math.max(min, width))
  leftWidth.value = width
}

function onUp() {
  if (!drag.active) return
  drag.active = false
  document.body.style.cursor = ''
  if (leftWidth.value) localStorage.setItem('debugPaneWidth', String(leftWidth.value))
}

function createDefaultSettings() {
  return {
    temperature: { enabled: false, value: 1 },
    maxTokens: { enabled: false, value: 4096 },
    topP: { enabled: false, value: 1 },
    n: { enabled: false, value: 0 },
    frequencyPenalty: { enabled: false, value: 0 },
    responseFormat: { enabled: false, value: 'text' },
    // 上下文记忆与记忆压缩保存在智能体上（开放接口也按它走），不走本地缓存
    memory: { enabled: false, value: 3 },
    memoryCompression: { enabled: false },
    webSearch: { enabled: false },
    // 思考模式保存在智能体上（AUTO / ON / OFF），线上调用也按它走，不走本地缓存
    thinking: { value: 'OFF' },
    extraHeaders: { enabled: false, value: '' }
  }
}

function copySettings(from, to) {
  Object.keys(to).forEach((key) => {
    if (from[key]) Object.assign(to[key], from[key])
  })
}

function settingsKey(id) {
  return 'debug-model-settings:' + id
}

function applyAgentSettings(data) {
  settings.temperature.value = data.temperature ?? 1
  settings.maxTokens.value = data.maxTokens ?? 4096
  settings.topP.value = data.topP ?? 1
  // 智能体保存过的生成参数默认生效，调试和线上用同一组值
  settings.temperature.enabled = data.temperature != null
  settings.maxTokens.enabled = data.maxTokens != null
  settings.topP.enabled = data.topP != null
  ;['temperature', 'maxTokens', 'topP'].forEach((key) => Object.assign(appliedSettings[key], settings[key]))
  const turns = data.memoryTurns ?? 0
  settings.memory.enabled = turns > 0
  settings.memory.value = turns > 0 ? turns : 3
  Object.assign(appliedSettings.memory, settings.memory)
  settings.memoryCompression.enabled = !!data.memoryCompression
  appliedSettings.memoryCompression.enabled = settings.memoryCompression.enabled
  settings.thinking.value = data.thinkingMode || 'OFF'
  appliedSettings.thinking.value = settings.thinking.value
  publishedModelSettings.value = modelSettingsFromAgent(data)
}

function loadPersistedSettings(agentId) {
  try {
    const raw = localStorage.getItem(settingsKey(agentId))
    if (!raw) return
    const parsed = JSON.parse(raw)
    // 仅恢复纯调试开关与未落库的高级参数；会随「发布上线」落库的字段一律以服务端线上值为准，避免刚进页面就标为草稿
    // 温度、最大标记、Top P 以智能体保存的为准，不从本地缓存恢复
    ;['n', 'frequencyPenalty', 'responseFormat', 'webSearch', 'extraHeaders'].forEach((key) => {
      if (parsed[key]) {
        Object.assign(appliedSettings[key], parsed[key])
        Object.assign(settings[key], parsed[key])
      }
    })
  } catch {
    // ignore broken local cache
  }
}

// 当前生效的记忆轮数，0 = 关闭
const memoryTurns = computed(() => appliedSettings.memory.enabled
  ? Math.min(10, Math.max(1, Number(appliedSettings.memory.value) || 3))
  : 0)
const memoryCompressionEnabled = computed(() => memoryTurns.value > 0 && !!appliedSettings.memoryCompression.enabled)

function openSettings() {
  if (pageTab.value !== 'orchestrate') pageTab.value = 'orchestrate'
  if (!settingsOpen.value) toggleSettings()
}

function buildGeneration(source) {
  const generation = {
    webSearch: !!source.webSearch.enabled
  }
  // 跟随模型默认时不传，与线上调用一致
  if (source.thinking.value === 'ON') generation.thinking = true
  if (source.thinking.value === 'OFF') generation.thinking = false
  if (source.temperature.enabled) generation.temperature = Number(source.temperature.value)
  if (source.maxTokens.enabled) generation.maxTokens = Number(source.maxTokens.value)
  if (source.topP.enabled) generation.topP = Number(source.topP.value)
  if (source.n.enabled) generation.n = Number(source.n.value)
  if (source.frequencyPenalty.enabled) generation.frequencyPenalty = Number(source.frequencyPenalty.value)
  if (source.responseFormat.enabled) generation.responseFormat = source.responseFormat.value
  if (source.extraHeaders.enabled) generation.extraHeaders = source.extraHeaders.value
  return generation
}

function toggleSettings() {
  if (settingsOpen.value) {
    discardAndClose()
    return
  }
  copySettings(appliedSettings, settings)
  settingsOpen.value = true
}

function discardAndClose() {
  copySettings(appliedSettings, settings)
  settingsOpen.value = false
}

function saveModelSettings() {
  copySettings(settings, appliedSettings)
  if (agent.value?.id) {
    localStorage.setItem(settingsKey(agent.value.id), JSON.stringify(appliedSettings))
  }
  settingsOpen.value = false
  showToast(
    modelSettingsDirty.value ? t('m5988') : t('m5989'),
    'success',
    2200
  )
}

function loadPersistedTools(agentData) {
  try {
    let saved = null
    if (agentData?.toolsConfig) {
      try {
        saved = JSON.parse(agentData.toolsConfig)
      } catch {}
    }
    // 保存过的配置（包括全部删掉后的空列表）按原样加载；只有从没保存过才默认带上内置工具
    if (Array.isArray(saved)) {
      const hasCatalog = standardToolCatalog.value.length > 0
      const loadedList = []
      saved.forEach(st => {
        const standard = matchSavedTool(st, standardToolCatalog.value)
        if (standard) {
          loadedList.push({
            ...standard,
            ...st,
            unavailable: false,
            config: { ...standard.config, ...(st.config || {}) }
          })
        } else if (st.category === 'MCP') {
          // 保存过的 MCP 工具已经不在可用列表里：被管理员停用、上游有变化待重新审核，或服务已删除
          loadedList.push({ ...st, unavailable: true })
        } else if (!hasCatalog) {
          // 仅在平台工具目录拉取失败时回退保留原记录；目录正常加载时，在「工具管理」已停用/删除的工具直接隐藏
          loadedList.push(st)
        }
      })
      tools.splice(0, tools.length, ...loadedList)
    } else if (standardToolCatalog.value.length) {
      // 热榜和 MCP 需要智能体明确添加。
      tools.splice(0, tools.length, ...standardToolCatalog.value
        .filter(t => t.category !== 'MCP' && t.code !== 'hot_list')
        .map(t => ({ ...t, config: { ...(t.config || {}) } })))
    }
    const bocha = tools.find(t => t.customIcon === 'bocha')
    if (bocha) {
      if (!bocha.config) bocha.config = {}
      if (!bocha.config.apiKey) {
        const globalKey = localStorage.getItem(GLOBAL_BOCHA_KEY)
        if (globalKey) bocha.config.apiKey = globalKey
      }
    }
  } catch (err) {
    console.warn('Failed to load persisted tools:', err)
  }
}

function onDocClick(e) {
  if (!settingsOpen.value) return
  if (settingsWrap.value && !settingsWrap.value.contains(e.target)) {
    discardAndClose()
  }
}

let stopAssistantUiBridge = null

async function runCinemaPromptReplace(nextPrompt, { isDraft = true } = {}) {
  pageTab.value = 'orchestrate'
  await nextTick()
  spotlightElement('.prompt-editor-card', { durationMs: 4200, variant: 'pulse' })
  if (isDraft && !aiPromptState.bannerVisible) {
    aiPromptState.prevDraft = prompt.value
  }
  aiPromptState.lastAiPrompt = nextPrompt || ''
  aiPromptState.active = true
  aiPromptState.phase = 'select'
  aiPromptState.progress = 0

  const completed = await animateReplaceText('debug-prompt', {
    getCurrent: () => prompt.value,
    setValue: (v) => { prompt.value = v },
    getEl: () => promptTextareaRef.value,
    targetText: nextPrompt || '',
    onPhase: (phase) => {
      aiPromptState.phase = phase
      if (phase === 'select') showCopilotHud(t('m5990'), 'running', 8000)
      else if (phase === 'clear') showCopilotHud(t('m5991'), 'running', 8000)
      else if (phase === 'type') showCopilotHud(t('m5992'), 'running', 8000)
    },
    onProgress: (pct) => {
      aiPromptState.progress = pct
    }
  })
  aiPromptState.active = false
  if (!completed) return false
  aiPromptState.bannerVisible = isDraft
  spotlightElement('.prompt-editor-card', { durationMs: 2000, scroll: false, variant: 'flash' })
  return true
}

function replayAiPromptDraft() {
  if (!aiPromptState.lastAiPrompt || aiPromptState.active) return
  if (aiPromptState.prevDraft !== null) {
    prompt.value = aiPromptState.prevDraft
  }
  runCinemaPromptReplace(aiPromptState.lastAiPrompt, { isDraft: true }).then((ok) => {
    if (ok) finishCopilotHud(t('m5993'))
  })
}

function revertAiPromptDraft() {
  if (aiPromptState.prevDraft === null || aiPromptState.active) return
  prompt.value = aiPromptState.prevDraft
  aiPromptState.bannerVisible = false
  aiPromptState.prevDraft = null
  showToast(t('m5994'), 'info', 2000)
}

async function runVariableModalChoreography(effect) {
  pageTab.value = 'orchestrate'
  await nextTick()
  const op = String(effect.operation || 'add').toLowerCase()
  const v = effect.variable || {}
  const key = String(v.key || '').trim()

  spotlightElement('[data-copilot-section="variables"]', { durationMs: 2600, variant: 'pulse' })

  if (op === 'delete') {
    if (key) {
      spotlightElement(`[data-var-key="${CSS.escape(key)}"]`, { durationMs: 1400, variant: 'pulse' })
    }
    await sleep(520)
    const res = await http.get(`/api/agents/${agent.value.id}`)
    if (res?.success && res.data) {
      agent.value = res.data
      const savedVars = Array.isArray(res.data.promptVariables) ? res.data.promptVariables : []
      publishedPromptVariables.value = savedVars.map(item => ({ ...item, options: Array.isArray(item.options) ? [...item.options] : [] }))
      promptVariables.value = savedVars.map(item => ({ ...item, options: Array.isArray(item.options) ? [...item.options] : [] }))
      syncVariableValuesFromDefs(promptVariables.value, true)
    }
    finishCopilotHud(key ? t('m5995', { p0: key }) : t('m5996'))
    return
  }

  // 1. 高亮并模拟点击「+ 添加」按钮（或编辑现有变量）
  if (op === 'add' && varAddBtnRef.value) {
    varAddBtnRef.value.classList.add('ai-copilot-btn-press')
    showCopilotHud(t('m5997'), 'running', 10000)
    await sleep(360)
    varAddBtnRef.value.classList.remove('ai-copilot-btn-press')
  }

  // 2. 真正打开「添加 / 编辑自定义变量」弹窗并清空/准备表单
  const existingIdx = promptVariables.value.findIndex(item => item.key === key)
  editingVariableIndex.value = op === 'update' && existingIdx >= 0 ? existingIdx : -1
  Object.assign(variableForm, {
    key: '',
    label: '',
    type: 'text',
    required: false,
    defaultValue: '',
    optionsText: '',
    placeholder: ''
  })
  aiFillingVariable.value = true
  variableModalOpen.value = true
  await nextTick()
  await sleep(260)

  try {
    // 3. 逐项高亮焦点并光标流畅键入字段
    if (key) {
      showCopilotHud(t('m5998', { p0: key }), 'running', 10000)
      await animateFieldType('var-key', (val) => { variableForm.key = val }, varKeyInputRef.value, key, 440)
    }
    const labelText = String(v.label || key)
    if (labelText) {
      showCopilotHud(t('m5999', { p0: labelText }), 'running', 10000)
      await animateFieldType('var-label', (val) => { variableForm.label = val }, varLabelInputRef.value, labelText, 440)
    }

    const typeVal = String(v.type || 'text').toLowerCase()
    if (typeVal && typeVal !== 'text') {
      showCopilotHud(t('m6000', { p0: variableTypeLabel(typeVal) }), 'running', 10000)
      if (varTypeSelectRef.value) varTypeSelectRef.value.classList.add('ai-copilot-field-active')
      await sleep(220)
      variableForm.type = typeVal
      await nextTick()
      await sleep(260)
      if (varTypeSelectRef.value) varTypeSelectRef.value.classList.remove('ai-copilot-field-active')
    }

    if (v.required) {
      showCopilotHud(t('m6001'), 'running', 10000)
      if (varReqLabelRef.value) varReqLabelRef.value.classList.add('ai-copilot-field-active')
      await sleep(180)
      variableForm.required = true
      await sleep(260)
      if (varReqLabelRef.value) varReqLabelRef.value.classList.remove('ai-copilot-field-active')
    }

    if (typeVal === 'select' && Array.isArray(v.options) && v.options.length) {
      showCopilotHud(t('m6002'), 'running', 10000)
      await nextTick()
      await animateFieldType('var-opts', (val) => { variableForm.optionsText = val }, varOptionsInputRef.value, v.options.join('\n'), 540)
    }

    const defVal = String(v.defaultValue || '')
    if (defVal) {
      showCopilotHud(t('m6003'), 'running', 10000)
      await nextTick()
      if (typeVal === 'select') {
        if (varDefaultSelectRef.value) varDefaultSelectRef.value.classList.add('ai-copilot-field-active')
        await sleep(200)
        variableForm.defaultValue = defVal
        await sleep(240)
        if (varDefaultSelectRef.value) varDefaultSelectRef.value.classList.remove('ai-copilot-field-active')
      } else {
        await animateFieldType('var-def', (val) => { variableForm.defaultValue = val }, varDefaultInputRef.value, defVal, 380)
      }
    }

    const phVal = String(v.placeholder || '')
    if (phVal) {
      showCopilotHud(t('m6004'), 'running', 10000)
      await animateFieldType('var-ph', (val) => { variableForm.placeholder = val }, varPlaceholderInputRef.value, phVal, 380)
    }

    // 4. 模拟按下「保存变量」按钮
    showCopilotHud(t('m6005'), 'running', 10000)
    if (varSaveBtnRef.value) {
      varSaveBtnRef.value.classList.add('ai-copilot-btn-press')
      await sleep(420)
      varSaveBtnRef.value.classList.remove('ai-copilot-btn-press')
    }
  } finally {
    variableModalOpen.value = false
    aiFillingVariable.value = false
  }

  // 5. 拉取服务端已落库的最新变量列表，绿闪定位新变量 + 自动展开右侧变量表单
  const res = await http.get(`/api/agents/${agent.value.id}`)
  if (res?.success && res.data) {
    agent.value = res.data
    const savedVars = Array.isArray(res.data.promptVariables) ? res.data.promptVariables : []
    publishedPromptVariables.value = savedVars.map(item => ({ ...item, options: Array.isArray(item.options) ? [...item.options] : [] }))
    promptVariables.value = savedVars.map(item => ({ ...item, options: Array.isArray(item.options) ? [...item.options] : [] }))
    syncVariableValuesFromDefs(promptVariables.value, true)
  }
  debugVarsOpen.value = true
  await nextTick()
  if (key) {
    spotlightElement(`[data-var-key="${CSS.escape(key)}"]`, { durationMs: 2600, variant: 'flash' })
  }
  spotlightElement('.debug-vars-panel', { durationMs: 2400, scroll: false, variant: 'flash' })
  showToast(op === 'update' ? t('m6006', { p0: key }) : t('m6007', { p0: key }), 'success', 2600)
  finishCopilotHud(t('m6008', { p0: key }))
}

const agentActionPreview = ref(null)
const agentActionPreviewBusy = ref(false)
const agentActionPreviewError = ref('')

function closeAgentActionPreview() {
  if (assistantPreview.actionId === agentActionPreview.value?.actionId) assistantPreview.actionId = null
  agentActionPreview.value = null
  agentActionPreviewError.value = ''
}

function spotlightToolChanges(changes) {
  for (const change of changes || []) {
    const key = change.code || change.name
    if (!key) continue
    const target = document.querySelector('[data-copilot-tool="' + CSS.escape(key) + '"]')
    if (target) spotlightElement(target, { durationMs: 2400, variant: 'flash' })
  }
}

async function confirmAgentActionPreview() {
  if (!agentActionPreview.value || agentActionPreviewBusy.value) return
  agentActionPreviewBusy.value = true
  try {
    const result = await submitAssistantCard(agentActionPreview.value.actionId)
    if (result.ok) closeAgentActionPreview()
    else agentActionPreviewError.value = result.message
  } finally {
    agentActionPreviewBusy.value = false
  }
}

const shareLinksPanel = ref(null)

const agentLogsPanel = ref(null)
async function prepareDebugAction(effect) {
  if (effect.operation === 'agent_logs') {
    pageTab.value = 'logs'
    await nextTick()
    return agentLogsPanel.value?.applyAssistantUiEffect?.(effect)
  }
  if (!canEditAgent.value) return false
  if (effect.operation?.startsWith('share_')) {
    pageTab.value = 'api'
    accessTab.value = 'web'
    await nextTick()
    return shareLinksPanel.value?.prepareAssistantAction(effect)
  }
  if (draftDirty.value || publishDialog.open) {
    showToast(t('m6009'), 'warning')
    return false
  }
  const fields = effect.formData || {}
  pageTab.value = 'orchestrate'
  if (effect.operation === 'prompt_publish') {
    if (typeof fields.systemPrompt !== 'string' || !fields.systemPrompt.trim()
        || fields.systemPrompt === publishedPrompt.value) return false
    const complete = await runCinemaPromptReplace(fields.systemPrompt, { isDraft: true })
    if (!complete) return false
    openPublishDialog()
    finishCopilotHud(t('m6010'))
    return true
  }
  if (effect.operation !== 'route_edit') return false
  const agentId = agent.value.id
  await loadRouteOptions()
  if (draftDirty.value || publishDialog.open || agent.value?.id !== agentId) return false
  const draft = { ...publishedRoute.value }
  for (const key of ['primaryProviderId', 'fallbackProviderId', 'modelName']) {
    if (typeof fields[key] === 'string') draft[key] = fields[key]
  }
  const allowed = routeOptions.value.channels.filter(channel => channel.selectable)
  const primary = allowed.find(channel => channel.id === draft.primaryProviderId)
  if ((draft.primaryProviderId && !primary)
      || (draft.fallbackProviderId && !allowed.some(channel => channel.id === draft.fallbackProviderId))
      || (draft.primaryProviderId && draft.primaryProviderId === draft.fallbackProviderId)) {
    showToast(t('m6011'), 'error')
    return false
  }
  if (primary && fields.modelName && modelOn(primary, fields.modelName).toLowerCase() !== fields.modelName.toLowerCase()) {
    showToast(t('m6012'), 'error')
    return false
  }
  routeDraft.value = normalizedChoice(draft)
  if (!routeDirty.value) return false
  await nextTick()
  openPublishDialog()
  finishCopilotHud(t('m6013'))
  return true
}

async function handleAssistantUiEffect(effect) {
  if (!effect || !agent.value?.id) return
  if (effect.agentId && effect.agentId !== agent.value.id) return

  if (effect.kind === 'console_form') return prepareDebugAction(effect)

  if (effect.kind === 'agent_kb_preview') {
    if (!canEditAgent.value || assistantPreview.actionId !== effect.actionId) return false
    const res = await http.get('/api/knowledge-bases/' + encodeURIComponent(effect.kbId))
    if (!res?.success || res.data?.id !== effect.kbId || assistantPreview.actionId !== effect.actionId) {
      return false
    }
    agentActionPreview.value = { ...effect, kbName: res.data.name }
    pageTab.value = 'orchestrate'
    await nextTick()
    spotlightElement('.assistant-kb-preview', { durationMs: 2200, variant: 'pulse' })
    finishCopilotHud(t('m6014'))
    return true
  }

  if (effect.kind === 'agent_tools_preview') {
    if (!canEditAgent.value || assistantPreview.actionId !== effect.actionId) return false
    agentActionPreview.value = effect
    pageTab.value = 'orchestrate'
    await nextTick()
    spotlightElement('.assistant-tool-preview', { durationMs: 2200, variant: 'pulse' })
    spotlightToolChanges(effect.toolChanges)
    finishCopilotHud(t('m6015'))
    return true
  }

  if (effect.kind === 'agent_prompt_draft') {
    const ok = await runCinemaPromptReplace(effect.systemPrompt || '', { isDraft: true })
    if (ok) {
      showToast(t('m6016'), 'success', 3000)
      finishCopilotHud(t('m6017'))
    }
    return
  }

  if (effect.kind === 'agent_prompt_updated') {
    pageTab.value = 'orchestrate'
    await nextTick()
    const res = await http.get(`/api/agents/${agent.value.id}`)
    const latestAgent = res?.success && res.data ? res.data : null
    const nextPrompt = latestAgent && latestAgent.systemPrompt != null
      ? latestAgent.systemPrompt
      : (effect.systemPrompt ?? prompt.value)

    if (prompt.value === nextPrompt) {
      // 草稿已由 AI 提前实时写入：直接闪绿确认上线并刷新版本号，避免重复清空重写
      aiPromptState.bannerVisible = false
      aiPromptState.prevDraft = null
      if (latestAgent) {
        agent.value = latestAgent
        publishedPrompt.value = latestAgent.systemPrompt || ''
      } else {
        publishedPrompt.value = nextPrompt
      }
      await loadPromptVersions()
      await nextTick()
      spotlightElement('.prompt-editor-card', { durationMs: 2200, variant: 'flash' })
      spotlightElement('.pv-online-chip', { durationMs: 2200, scroll: false, variant: 'flash' })
      showToast(t('m6018'), 'success', 2400)
      finishCopilotHud(t('m6018'))
      return
    }

    const ok = await runCinemaPromptReplace(nextPrompt, { isDraft: false })
    if (ok) {
      if (latestAgent) {
        agent.value = latestAgent
        publishedPrompt.value = latestAgent.systemPrompt || ''
      } else {
        publishedPrompt.value = nextPrompt
      }
      aiPromptState.bannerVisible = false
      aiPromptState.prevDraft = null
      await loadPromptVersions()
      showToast(t('m6019'), 'success', 2400)
      finishCopilotHud(t('m6020'))
    }
    return
  }

  if (effect.kind === 'agent_variable_mutated') {
    await runVariableModalChoreography(effect)
    return
  }

  if (effect.kind === 'agent_settings_updated') {
    const agentId = agent.value.id
    pageTab.value = 'orchestrate'
    await nextTick()
    const fd = effect.formData || {}
    const hasPopoverChange = ['temperature', 'maxTokens', 'topP', 'memoryTurns', 'memoryCompression', 'thinkingMode']
      .some((k) => fd[k] !== undefined && fd[k] !== null)

    if (hasPopoverChange) {
      showCopilotHud(t('m6021'), 'running', 10000)
      await pressElement('.btn-model-settings', 320)
      copySettings(appliedSettings, settings)
      settingsOpen.value = true
      await nextTick()
      await sleep(220)
      try {
        if (fd.temperature != null) {
          showCopilotHud(t('m6022', { p0: fd.temperature }), 'running', 10000)
          await highlightFieldStep('.model-settings-panel .ms-row:nth-child(1)', () => {
            settings.temperature.enabled = true
            settings.temperature.value = Number(fd.temperature)
          })
        }
        if (fd.maxTokens != null) {
          showCopilotHud(t('m6023', { p0: fd.maxTokens }), 'running', 10000)
          await highlightFieldStep('.model-settings-panel .ms-row:nth-child(2)', () => {
            settings.maxTokens.enabled = true
            settings.maxTokens.value = Number(fd.maxTokens)
          })
        }
        if (fd.topP != null) {
          showCopilotHud(t('m6024', { p0: fd.topP }), 'running', 10000)
          await highlightFieldStep('.model-settings-panel .ms-row:nth-child(3)', () => {
            settings.topP.enabled = true
            settings.topP.value = Number(fd.topP)
          })
        }
        if (fd.memoryTurns != null) {
          const turns = Number(fd.memoryTurns)
          showCopilotHud(turns > 0 ? t('m6025', { p0: turns }) : t('m6026'), 'running', 10000)
          await highlightFieldStep('.model-settings-panel .ms-row:nth-child(7)', () => {
            settings.memory.enabled = turns > 0
            if (turns > 0) settings.memory.value = turns
          })
          await nextTick()
        }
        if (fd.memoryCompression != null && settings.memory.enabled) {
          showCopilotHud(fd.memoryCompression ? t('m6027') : t('m6028'), 'running', 10000)
          await highlightFieldStep('.model-settings-panel .ms-row-sub', () => {
            settings.memoryCompression.enabled = !!fd.memoryCompression
          })
        }
        if (fd.thinkingMode != null) {
          showCopilotHud(t('m6029', { p0: fd.thinkingMode }), 'running', 10000)
          await highlightFieldStep('.model-settings-panel select.ms-select:last-of-type', () => {
            settings.thinking.value = String(fd.thinkingMode)
          })
        }
        showCopilotHud(t('m6030'), 'running', 8000)
        await pressElement('.model-settings-panel .ms-footer .ms-save', 380)
      } finally {
        settingsOpen.value = false
      }
    }

    const [res] = await Promise.all([http.get('/api/agents/' + agentId), loadRouteOptions()])
    if (agent.value?.id !== agentId) return
    if (!res?.success || !res.data) {
      const message = t('m6031')
      showToast(message, 'error', 3800)
      showCopilotHud(message, 'error', 3800)
      return
    }
    const routeWasEdited = routeDirty.value
    const unsavedRoute = routeDraft.value
    agent.value = res.data
    setAssistantResource('AGENT', res.data.id, res.data.name)
    applyAgentSettings(res.data)
    syncRouteFromAgent(res.data)
    if (routeWasEdited) routeDraft.value = unsavedRoute
    publishedSkillIds.value = Array.isArray(res.data.skillIds) ? [...res.data.skillIds] : []
    boundSkillIds.value = [...publishedSkillIds.value]
    publishedKnowledgeMode.value = normalizeKbMode(res.data.knowledgeMode)
    syncPublishedPolicy(res.data)
    policyDraft.value = policyFrom(res.data)
    knowledgeMode.value = publishedKnowledgeMode.value
    loadPersistedTools(res.data)
    publishedToolsSnapshot.value = serializeToolsSnapshot(tools)
    await nextTick()
    if (effect.toolsChanged) {
      if (effect.toolChanges?.length) spotlightToolChanges(effect.toolChanges)
      else spotlightElement('[data-copilot-section="tools"]', { durationMs: 2600, variant: 'flash' })
    } else if (effect.skillsChanged) {
      spotlightElement('[data-copilot-section="skills"]', { durationMs: 2600, variant: 'flash' })
    } else {
      spotlightElement('.model-settings-wrap', { durationMs: 2400, scroll: false, variant: 'flash' })
    }
    const updated = [effect.toolsChanged && t('m6032'), effect.skillsChanged && t('m5844'),
      (hasPopoverChange || !effect.toolsChanged && !effect.skillsChanged) && t('m6033')]
      .filter(Boolean).join('、')
    showToast(t('m6034') + updated, 'success', 2200)
    finishCopilotHud(t('m4372') + updated)
    return
  }

  if (effect.kind === 'agent_kb_updated') {
    const agentId = agent.value.id
    const [res] = await Promise.all([http.get('/api/agents/' + encodeURIComponent(agentId)), loadKnowledgeCatalog()])
    if (agent.value?.id !== agentId) return false
    if (!res?.success || !res.data) {
      showCopilotHud(t('m6035'), 'error', 3800)
      return false
    }
    const ids = Array.isArray(res.data.knowledgeBaseIds) ? res.data.knowledgeBaseIds : []
    const unbind = effect.operation === 'unbind'
    if (effect.kbId && ids.includes(effect.kbId) === unbind) {
      showCopilotHud(t('m6036'), 'error', 3800)
      return false
    }
    if (!unbind && effect.kbId && !knowledgeCatalog.value.some(kb => kb.id === effect.kbId)) {
      const kb = await http.get('/api/knowledge-bases/' + encodeURIComponent(effect.kbId))
      if (agent.value?.id !== agentId) return false
      if (kb?.success && kb.data) knowledgeCatalog.value = [...knowledgeCatalog.value, kb.data]
    }
    agent.value = res.data
    publishedKbIds.value = [...ids]
    boundKbIds.value = [...ids]
    pageTab.value = 'orchestrate'
    await nextTick()
    const row = !unbind && effect.kbId
      ? document.querySelector('[data-copilot-kb="' + CSS.escape(effect.kbId) + '"]')
      : null
    spotlightElement(row || '[data-copilot-section="kb"]', { durationMs: 2400, variant: 'flash' })
    finishCopilotHud(unbind ? t('m6037') : t('m6038'))
    return true
  }

  if (effect.kind === 'agent_share_updated') {
    pageTab.value = 'api'
    accessTab.value = 'web'
    await nextTick()
    const loaded = await shareLinksPanel.value?.load()
    if (loaded === false) {
      showCopilotHud(t('m6039'), 'error', 3800)
      return false
    }
    await shareLinksPanel.value?.focusShareLink(effect.linkId)
    finishCopilotHud(t('m6040'))
    return true
  }

  if (effect.kind === 'agent_status_updated') {
    const res = await http.get(`/api/agents/${agent.value.id}`)
    if (res?.success && res.data) {
      agent.value = res.data
      await nextTick()
      spotlightElement('.header-agent-badge', { durationMs: 2200, scroll: false, variant: 'flash' })
    }
    finishCopilotHud(t('m6041'))
    return
  }

  if (effect.kind === 'navigate' && effect.target === 'agent_debug') {
    const sub = String(effect.subTab || '').toLowerCase()
    if (sub === 'logs') pageTab.value = 'logs'
    else if (sub === 'monitor') pageTab.value = 'monitor'
    else if (sub === 'eval') pageTab.value = 'eval'
    else if (sub === 'ops') pageTab.value = 'ops'
    else if (sub === 'api' || sub === 'access') pageTab.value = 'api'
    else pageTab.value = 'orchestrate'
    await nextTick()
    spotlightElement(pageTab.value === 'orchestrate' ? '.prompt-editor-card' : '.debug-tabs', { durationMs: 2000, scroll: false, variant: 'flash' })
    finishCopilotHud(effect.label ? effect.label.replace(t('m6042'), t('m6043')) : t('m6044', { p0: agent.value.name }))
    return
  }

  if (effect.kind === 'focus_agent' && effect.openTab === 'logs') {
    pageTab.value = 'logs'
    await nextTick()
    finishCopilotHud(t('m6045'))
  }
}

onMounted(async () => {
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
  document.addEventListener('mousedown', onDocClick)
  stopAssistantUiBridge = onAssistantUiEffect(handleAssistantUiEffect)
  setAssistantPage('debug')
  const [res] = await Promise.all([http.get(`/api/agents/${route.params.id}`), loadRouteOptions()])
  if (res.success && res.data) {
    agent.value = res.data
    setAssistantResource('AGENT', res.data.id, res.data.name)
    loadPromptVersions()
    await loadPlatformCatalog()
    syncAllPublishedSnapshots(res.data, { syncDrafts: true })
    loadPersistedSettings(res.data.id)
    syncVariableValuesFromDefs(promptVariables.value, false)
    await loadKnowledgeCatalog()
    if (boundSkillIds.value.length) loadSkillOptions()
    resetChat()
    // 支持通过 URL 参数直接打开指定子页签（如 ?tab=access / logs / monitor / api）
    if (route.query.tab === 'access' || route.query.tab === 'api') {
      pageTab.value = 'api'
      accessTab.value = 'web'
    } else if (route.query.tab === 'logs' || route.query.tab === 'monitor' || route.query.tab === 'eval' || route.query.tab === 'ops') {
      pageTab.value = route.query.tab
    }
    await nextTick()
    await applyPendingUiEffects((e) => e.target === 'agent_debug' && (!e.agentId || e.agentId === res.data.id),
      handleAssistantUiEffect)
  } else {
    showToast(t('m6046'), 'error')
  }
})

onUnmounted(() => {
  closeAgentActionPreview()
  if (stopAssistantUiBridge) {
    stopAssistantUiBridge()
    stopAssistantUiBridge = null
  }
  clearAssistantResource()
  document.removeEventListener('mousemove', onMove)
  document.removeEventListener('mouseup', onUp)
  document.removeEventListener('mousedown', onDocClick)
})
</script>

<style scoped>
.kb-pro-tag { margin-left: 4px; padding: 0 5px; border-radius: 999px; font-size: 10px; background: #d97706; color: #fff; }
.kb-seg-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.preview-header-left {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.preview-subtabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 9px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  align-self: flex-start;
}

.preview-subtab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;
  white-space: nowrap;
}

.preview-subtab:hover {
  color: var(--text-primary);
}

.preview-subtab.active {
  background: var(--bg-card);
  color: var(--accent-blue);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

.subtab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.subtab-dot.live {
  background: var(--accent-blue);
  animation: trace-pulse 1.2s infinite ease-in-out;
}

.subtab-dot.error {
  background: #f43f5e;
}

@keyframes trace-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}

.subtab-count {
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  font-size: 10.5px;
  font-weight: 700;
}

.trace-pane-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.trace-off-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(100, 116, 139, 0.1);
  border: 1px solid var(--border-color);
  font-size: 12px;
  color: var(--text-secondary);
}

.trace-enable-btn {
  padding: 3px 10px;
  border-radius: 6px;
  border: 1px solid rgba(59, 130, 246, 0.4);
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.trace-enable-btn:hover {
  background: rgba(59, 130, 246, 0.18);
}

.trace-turn-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  flex-wrap: wrap;
}

.trace-turn-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}

.trace-turn-select {
  flex: 1;
  min-width: 160px;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 12px;
}

.trace-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
}

.trace-back-btn:hover {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.msg-trace-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.msg-trace-btn:hover {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.msg-trace-btn.error {
  border-color: rgba(244, 63, 94, 0.35);
  color: #f43f5e;
  background: rgba(244, 63, 94, 0.08);
}

.live-trace-ticker {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.live-step-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-secondary);
}

.live-step-pill.live-ok {
  border-color: rgba(16, 185, 129, 0.3);
  color: #059669;
}

.live-step-pill.live-running {
  border-color: rgba(59, 130, 246, 0.4);
  background: rgba(59, 130, 246, 0.08);
  color: var(--accent-blue);
  font-weight: 600;
}

.live-step-pill.live-error {
  border-color: rgba(244, 63, 94, 0.35);
  color: #f43f5e;
}

.live-trace-jump {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  border: none;
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.live-trace-jump:hover {
  background: rgba(59, 130, 246, 0.2);
}

/* 变量编排与调试表单 */
.var-section-hint {
  margin-bottom: 10px;
}

.var-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
}

.var-group-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.var-group-note {
  font-size: 11px;
  color: var(--text-muted);
}

.var-builtin-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.var-builtin-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  cursor: pointer;
  min-width: 0;
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.12s ease;
}

.var-builtin-card:hover {
  border-color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.06);
}

.var-builtin-card:active {
  transform: scale(0.985);
}

.var-builtin-token {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.var-builtin-card:hover .var-builtin-token {
  color: var(--accent-blue);
}

.var-builtin-label {
  font-size: 11.5px;
  color: var(--text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.var-chip-clickable {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.12s ease;
}

.var-chip-clickable:hover {
  border-color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.08);
  color: var(--accent-blue);
}

.var-chip-clickable:active {
  transform: scale(0.97);
}

.var-chip-custom {
  color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.06);
  border-color: rgba(59, 130, 246, 0.28);
  flex-shrink: 0;
}

.custom-var-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.custom-var-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
}

.custom-var-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.custom-var-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.custom-var-req {
  padding: 0 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  color: #f43f5e;
  background: rgba(244, 63, 94, 0.1);
}

.custom-var-sub {
  font-size: 11px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.custom-var-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.var-icon-btn {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.15s ease;
}

.var-icon-btn:hover {
  background: var(--bg-card);
  border-color: var(--border-color);
  color: var(--accent-blue);
}

.var-icon-btn.danger:hover {
  color: #f43f5e;
  border-color: rgba(244, 63, 94, 0.35);
}

.var-modal-dialog {
  max-width: 560px;
}

.var-modal-body {
  gap: 14px;
}

.var-modal-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 14px;
  align-items: start;
}

.var-label-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.var-req-star {
  color: #f43f5e;
}

.var-key-preview {
  padding: 1px 6px;
  border-radius: 5px;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 11px;
  color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.08);
  max-width: 145px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.var-control-h {
  height: 38px;
  box-sizing: border-box;
}

.var-field-help {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--text-muted);
}

.var-required-toggle {
  height: 38px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 11px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  font-size: 12.5px;
  color: var(--text-primary);
  cursor: pointer;
  white-space: nowrap;
}

.var-required-toggle input[type="checkbox"] {
  margin: 0;
  flex-shrink: 0;
}

.var-required-note {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-muted);
}

/* 右侧调试变量表单 */
.debug-vars-panel {
  flex-shrink: 0;
  margin: 10px 16px 0;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-card);
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.debug-vars-panel.warn {
  border-color: rgba(245, 158, 11, 0.55);
}

.debug-vars-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  user-select: none;
  background: var(--bg-input);
}

.debug-vars-title {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.debug-vars-title > i {
  color: var(--accent-blue);
}

.debug-vars-count {
  padding: 0 6px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
}

.debug-vars-warn-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #d97706;
  background: rgba(245, 158, 11, 0.14);
  white-space: nowrap;
}

.debug-vars-summary {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.debug-vars-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.debug-vars-reset {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
}

.debug-vars-reset:hover {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.debug-vars-toggle {
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.debug-vars-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 12px;
  padding: 10px 12px 12px;
  border-top: 1px solid var(--border-color);
  max-height: 220px;
  overflow-y: auto;
}

.debug-var-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.debug-var-field.full {
  grid-column: 1 / -1;
}

.debug-var-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.debug-var-label code {
  margin-left: auto;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--text-muted);
  font-family: ui-monospace, Consolas, monospace;
}

.debug-var-req {
  color: #f43f5e;
}

.debug-var-input {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 9px;
  border-radius: 7px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
}

.debug-var-input:focus {
  border-color: var(--accent-blue);
}

.debug-var-textarea {
  resize: vertical;
  min-height: 48px;
}

.ms-row-sub {
  padding-left: 16px;
  border-left: 2px solid rgba(59, 130, 246, 0.28);
  margin-left: 8px;
}

.btn-model-settings {
  position: relative;
}

.btn-model-settings.is-dirty {
  border-color: rgba(217, 119, 6, 0.55);
  color: #d97706;
}

.ms-dirty-dot {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #d97706;
}

.ms-footer {
  justify-content: space-between;
  align-items: center;
}

.ms-draft-tip {
  font-size: 11px;
  color: var(--text-muted);
}

.ms-footer-btns {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn-discard-draft {
  height: 36px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.16s ease;
  white-space: nowrap;
}

.btn-discard-draft:hover {
  border-color: rgba(217, 119, 6, 0.45);
  color: #d97706;
  background: rgba(217, 119, 6, 0.06);
}

.pv-publish-changes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.pv-publish-changes-label {
  font-size: 12px;
  color: var(--text-muted);
}

.pv-change-pill {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  color: #d97706;
  background: rgba(217, 119, 6, 0.1);
  border: 1px solid rgba(217, 119, 6, 0.28);
}

/* 访问入口 · 全宽贴边双分组发布工作台 */
</style>
