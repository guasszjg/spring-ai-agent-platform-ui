<template>
  <section class="debug-workspace api-workspace">
    <!-- Top Heading -->
    <div class="workspace-heading">
      <div class="heading-badge-row">
        <h2>{{ $t('m0018') }}</h2>
        <span class="api-version-tag">RESTful & SSE v1</span>
      </div>
      <p>
        {{ $t('m0019') }}
        <a class="workspace-more" href="javascript:void(0)" @click="activeDetailTab = 'docs'">
          {{ $t('m0020') }} <i class="fa-solid fa-arrow-up-right-from-square"></i>
        </a>
      </p>
    </div>

    <!-- Top Summary Cards (3 Cards: Base URL, Agent Status, API Key) -->
    <div class="api-summary-grid">
      <!-- Card 1: Base URL -->
      <div class="api-stat-card card-url">
        <div class="card-top-row">
          <div class="card-icon icon-blue">
            <i class="fa-solid fa-server"></i>
          </div>
          <span class="card-badge badge-blue">{{ $t('m0021') }}</span>
        </div>
        <div class="card-title">{{ $t('m0022') }}</div>
        <div class="card-val-row">
          <code class="code-url">{{ apiBaseUrl }}</code>
          <button
            type="button"
            class="btn-icon-action"
            :title="$t('m0023')"
            @click="copyText(apiBaseUrl, $t('m0024'))"
          >
            <i class="fa-regular fa-copy"></i>
          </button>
        </div>
        <div class="card-footer-tip">
          <i class="fa-solid fa-circle-check" style="color: var(--accent-emerald);"></i>
          <span>{{ $t('m0025') }}</span>
        </div>
      </div>

      <!-- Card 2: Agent Status -->
      <div class="api-stat-card card-status">
        <div class="card-top-row">
          <div class="card-icon icon-emerald">
            <i class="fa-solid fa-robot"></i>
          </div>
          <span class="status-indicator" :class="statusClass">
            <span class="status-dot"></span>
            {{ statusLabel }}
          </span>
        </div>
        <div class="card-title">{{ $t('m0026') }}</div>
        <div class="card-val-row">
          <span class="agent-model-name" :title="$t('m0027', { p0: effectiveRouteLabel })">
            {{ effectiveRouteLabel }}
          </span>
          <router-link
            to="/dashboard?tab=gateway-llm"
            class="btn-icon-action"
            :title="$t('m0028')"
          >
            <i class="fa-solid fa-arrow-up-right-from-square"></i>
          </router-link>
        </div>
        <div class="card-footer-tip">
          <i class="fa-solid fa-fingerprint" style="color: var(--accent-blue);"></i>
          <span>Agent ID: <code>{{ agent?.id }}</code></span>
        </div>
      </div>

      <!-- Card 3: API Key -->
      <div class="api-stat-card card-key">
        <div class="card-top-row">
          <div class="card-icon icon-purple">
            <i class="fa-solid fa-key"></i>
          </div>
          <button
            type="button"
            class="btn-regen-key"
            :title="$t('m0029')"
            @click="openRegenModal"
          >
            <i class="fa-solid fa-arrows-rotate"></i>
            <span>{{ $t('m0030') }}</span>
          </button>
        </div>
        <div class="card-title">{{ $t('m0031') }}</div>
        <div class="card-val-row">
          <code class="code-key">{{ showKey ? (sessionPlaintext || $t('m0032')) : maskedKey }}</code>
          <button
            type="button"
            class="btn-icon-action"
            :title="showKey ? $t('m0033') : $t('m0034')"
            @click="showKey = !showKey"
          >
            <i :class="showKey ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
          </button>
          <button
            type="button"
            class="btn-icon-action"
            :title="$t('m0035')"
            @click="copyText(sessionPlaintext, sessionPlaintext ? $t('m0036') : $t('m0037'))"
          >
            <i class="fa-regular fa-copy"></i>
          </button>
        </div>
        <div class="card-footer-tip" :class="{ 'tip-warn': !primaryCredential && !sessionPlaintext }">
          <i class="fa-solid fa-shield-halved"></i>
          <span>{{ keyPrefixHint }}</span>
          <button
            v-if="credentials.length"
            type="button"
            class="btn-cred-toggle"
            @click="credentialsOpen = !credentialsOpen"
          >
            {{ $t('m0038') }} {{ credentials.length }} {{ $t('m0039') }}
            <i class="fa-solid" :class="credentialsOpen ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- 能调用当前智能体的全部开放凭证（专属 + 不限智能体） -->
    <div v-if="credentialsOpen && credentials.length" class="cred-list-card">
      <div class="cred-list-head">
        <span>{{ $t('m0040') }}</span>
        <router-link to="/dashboard?tab=security&sec=keys" class="cred-manage-link">
          {{ $t('m0041') }} <i class="fa-solid fa-arrow-right"></i>
        </router-link>
      </div>
      <table class="cred-table">
        <thead>
          <tr>
            <th>{{ $t('m0042') }}</th>
            <th>{{ $t('m0043') }}</th>
            <th>{{ $t('m0044') }}</th>
            <th>{{ $t('m0045') }}</th>
            <th>{{ $t('m0046') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in credentials" :key="c.id" :class="{ 'cred-primary': primaryCredential && c.id === primaryCredential.id }">
            <td>
              <span class="cred-name">{{ c.name }}</span>
              <span v-if="primaryCredential && c.id === primaryCredential.id" class="cred-tag">{{ $t('m0047') }}</span>
            </td>
            <td><code>{{ c.keyPrefix }}…</code></td>
            <td>{{ c.binding === 'DEDICATED' ? $t('m0048') : $t('m0049') }}</td>
            <td><span class="cred-status" :class="'st-' + credentialState(c).tone">{{ credentialState(c).label }}</span></td>
            <td class="cred-muted">{{ c.lastUsedAt ? formatTime(c.lastUsedAt) : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 接口能力开关：允许调用方按次覆盖提示词 -->
    <div class="api-capability-card">
      <div class="cap-text">
        <div class="cap-title">
          <i class="fa-solid fa-wand-magic-sparkles"></i>
          <span>{{ $t('m0050') }}</span>
          <span class="cap-state" :class="{ on: promptOverrideEnabled }">{{ promptOverrideEnabled ? $t('m0051') : $t('m0052') }}</span>
        </div>
        <p class="cap-desc">
          {{ $t('m0053') }} <code>system_prompt</code>{{ $t('m0054') }}
          <code>prompt_mode</code> {{ $t('m0055') }} <code>replace</code>{{ $t('m0056') }} <code>append</code>{{ $t('m0057') }} <code>403 prompt_override_disabled</code>{{ $t('m0058') }}
        </p>
      </div>
      <label class="cap-switch" :class="{ busy: savingPromptOverride }" :title="promptOverrideEnabled ? $t('m0059') : $t('m0060')">
        <input
          type="checkbox"
          :checked="promptOverrideEnabled"
          :disabled="savingPromptOverride"
          @change="togglePromptOverride($event.target.checked)"
        >
        <span class="cap-slider"></span>
      </label>
    </div>

    <!-- Main Content Layout: Sidebar + Detail Pane -->
    <div class="api-main-layout">
      <!-- Left Sidebar: Endpoints Catalog -->
      <aside class="api-sidebar-panel">
        <div class="sidebar-group-title">
          <i class="fa-solid fa-layer-group"></i>
          <span>{{ $t('m0061') }}</span>
        </div>

        <div class="endpoint-nav-list">
          <button
            type="button"
            class="endpoint-nav-item active"
          >
            <span class="method-tag method-post">POST</span>
            <div class="endpoint-nav-info">
              <span class="endpoint-path">/chat-messages</span>
              <span class="endpoint-name">{{ $t('m0062') }}</span>
            </div>
            <span class="nav-state-dot active" :title="$t('m0063')"></span>
          </button>
        </div>

        <div class="sidebar-group-title future-group">
          <i class="fa-solid fa-clock-rotate-left"></i>
          <span>{{ $t('m0064') }}</span>
        </div>

        <div class="endpoint-nav-list future-list">
          <div class="endpoint-nav-item disabled">
            <span class="method-tag method-post tag-disabled">POST</span>
            <div class="endpoint-nav-info">
              <span class="endpoint-path">/chat-messages/:id/stop</span>
              <span class="endpoint-name">{{ $t('m0065') }}</span>
            </div>
            <span class="plan-tag">{{ $t('m0066') }}</span>
          </div>

          <div class="endpoint-nav-item disabled">
            <span class="method-tag method-get tag-disabled">GET</span>
            <div class="endpoint-nav-info">
              <span class="endpoint-path">/conversations</span>
              <span class="endpoint-name">{{ $t('m0067') }}</span>
            </div>
            <span class="plan-tag">{{ $t('m0066') }}</span>
          </div>

          <div class="endpoint-nav-item disabled">
            <span class="method-tag method-get tag-disabled">GET</span>
            <div class="endpoint-nav-info">
              <span class="endpoint-path">/messages</span>
              <span class="endpoint-name">{{ $t('m0068') }}</span>
            </div>
            <span class="plan-tag">{{ $t('m0066') }}</span>
          </div>

          <div class="endpoint-nav-item disabled">
            <span class="method-tag method-post tag-disabled">POST</span>
            <div class="endpoint-nav-info">
              <span class="endpoint-path">/audio-to-text</span>
              <span class="endpoint-name">{{ $t('m0069') }}</span>
            </div>
            <span class="plan-tag">{{ $t('m0066') }}</span>
          </div>
        </div>
      </aside>

      <!-- Right Detail Pane -->
      <section class="api-detail-panel">
        <!-- Sub Tabs: Document vs Online Playground -->
        <div class="detail-subtabs-row">
          <div class="detail-subtabs">
            <button
              type="button"
              class="subtab-btn"
              :class="{ active: activeDetailTab === 'docs' }"
              @click="activeDetailTab = 'docs'"
            >
              <i class="fa-solid fa-book-bookmark"></i>
              <span>{{ $t('m0070') }}</span>
            </button>
            <button
              type="button"
              class="subtab-btn"
              :class="{ active: activeDetailTab === 'playground' }"
              @click="activeDetailTab = 'playground'"
            >
              <i class="fa-solid fa-flask-vial"></i>
              <span>{{ $t('m0071') }}</span>
            </button>
          </div>

          <div class="endpoint-meta-badge">
            <span class="method-tag method-post">POST</span>
            <code class="meta-endpoint-uri">/open/v1/chat-messages</code>
          </div>
        </div>

        <!-- TAB 1: API DOCUMENTATION -->
        <div v-show="activeDetailTab === 'docs'" class="api-doc-view">
          <!-- Overview Banner -->
          <div class="doc-section-card">
            <div class="doc-sec-header">
              <div class="doc-sec-title">
                <i class="fa-solid fa-info-circle" style="color: var(--accent-blue);"></i>
                <span>{{ $t('m0072') }}</span>
              </div>
            </div>
            <div class="doc-endpoint-banner">
              <span class="method-badge-lg">POST</span>
              <code class="full-url-code">{{ apiBaseUrl }}/chat-messages</code>
              <button
                type="button"
                class="btn-copy-sm"
                @click="copyText(`${apiBaseUrl}/chat-messages`, $t('m0073'))"
              >
                <i class="fa-regular fa-copy"></i> {{ $t('m0035') }}
              </button>
            </div>
            <p class="doc-desc-text">
              {{ $t('m0074') }}
              <b>{{ $t('m0075') }}</b> {{ $t('m0076') }}
              <b>{{ $t('m0077') }}</b> {{ $t('m0078') }}
            </p>

            <div class="headers-spec-grid">
              <div class="header-spec-item">
                <span class="header-name">Authorization</span>
                <span class="header-type">{{ $t('m0079') }}</span>
            <code class="header-val">Bearer {{ sessionPlaintext ? (showKey ? sessionPlaintext : maskedKey) : 'sk-live-&lt;YOUR_API_KEY&gt;' }}</code>
              </div>
              <div class="header-spec-item">
                <span class="header-name">Content-Type</span>
                <span class="header-type">{{ $t('m0079') }}</span>
                <code class="header-val">application/json</code>
              </div>
            </div>
          </div>

          <!-- Request Parameters Table -->
          <div class="doc-section-card">
            <div class="doc-sec-header">
              <div class="doc-sec-title">
                <i class="fa-solid fa-sliders" style="color: var(--accent-purple);"></i>
                <span>{{ $t('m0080') }}</span>
              </div>
            </div>

            <div class="api-table-wrapper">
              <table class="api-spec-table">
                <thead>
                  <tr>
                    <th>{{ $t('m0081') }}</th>
                    <th>{{ $t('m0082') }}</th>
                    <th>{{ $t('m0083') }}</th>
                    <th>{{ $t('m0084') }}</th>
                    <th>{{ $t('m0085') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code class="param-name">message</code></td>
                    <td><span class="type-pill">string</span></td>
                    <td><span class="req-tag required">{{ $t('m0083') }}</span></td>
                    <td>-</td>
                    <td>{{ $t('m0086') }}</td>
                  </tr>
                  <tr>
                    <td><code class="param-name">response_mode</code></td>
                    <td><span class="type-pill">string</span></td>
                    <td><span class="req-tag optional">{{ $t('m0087') }}</span></td>
                    <td><code>streaming</code></td>
                    <td>
                      {{ $t('m0088') }}<br>
                      • <code>streaming</code>{{ $t('m0089') }}<br>
                      • <code>blocking</code>{{ $t('m0090') }}
                    </td>
                  </tr>
                  <tr>
                    <td><code class="param-name">conversation_id</code></td>
                    <td><span class="type-pill">string</span></td>
                    <td><span class="req-tag optional">{{ $t('m0087') }}</span></td>
                    <td>-</td>
                    <td>
                      {{ $t('m0091') }} <code>conversation_id</code>{{ $t('m0092') }}
                    </td>
                  </tr>
                  <tr>
                    <td><code class="param-name">user</code></td>
                    <td><span class="type-pill">string</span></td>
                    <td><span class="req-tag optional">{{ $t('m0087') }}</span></td>
                    <td><code>API-Caller</code></td>
                    <td>{{ $t('m0093') }}</td>
                  </tr>
                  <tr>
                    <td><code class="param-name">device_id</code></td>
                    <td><span class="type-pill">string</span></td>
                    <td><span class="req-tag optional">{{ $t('m0087') }}</span></td>
                    <td>{{ $t('m0094') }}</td>
                    <td>{{ $t('m0095') }} <code>data.navigation</code> {{ $t('m0096') }} <code>message_end.navigation</code>{{ $t('m0097') }} <code>map_url</code> {{ $t('m0098') }}</td>
                  </tr>
                  <tr>
                    <td><code class="param-name">knowledge_base_ids</code></td>
                    <td><span class="type-pill">array</span></td>
                    <td><span class="req-tag optional">{{ $t('m0087') }}</span></td>
                    <td>{{ $t('m0099') }}</td>
                    <td>{{ $t('m0100') }}<code>[]</code> {{ $t('m0101') }} <code>kb:read</code>。</td>
                  </tr>
                  <tr>
                    <td><code class="param-name">system_prompt</code></td>
                    <td><span class="type-pill">string</span></td>
                    <td><span class="req-tag optional">{{ $t('m0087') }}</span></td>
                    <td>{{ $t('m0102') }}</td>
                    <td>
                      {{ $t('m0103') }}
                      <code>403 prompt_override_disabled</code>{{ $t('m0104') }}
                    </td>
                  </tr>
                  <tr>
                    <td><code class="param-name">prompt_mode</code></td>
                    <td><span class="type-pill">string</span></td>
                    <td><span class="req-tag optional">{{ $t('m0087') }}</span></td>
                    <td><code>replace</code></td>
                    <td>
                      <code>replace</code>{{ $t('m0105') }} <code>system_prompt</code> {{ $t('m0106') }}
                      <code>append</code>{{ $t('m0107') }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Code Samples Section -->
          <div class="doc-section-card">
            <div class="doc-sec-header">
              <div class="doc-sec-title">
                <i class="fa-solid fa-code" style="color: var(--accent-cyan);"></i>
                <span>{{ $t('m0108') }}</span>
              </div>
              <div class="code-tab-pills">
                <button
                  type="button"
                  class="code-tab-pill"
                  :class="{ active: codeLang === 'curl-stream' }"
                  @click="codeLang = 'curl-stream'"
                >
                  {{ $t('m0109') }}
                </button>
                <button
                  type="button"
                  class="code-tab-pill"
                  :class="{ active: codeLang === 'curl-block' }"
                  @click="codeLang = 'curl-block'"
                >
                  {{ $t('m0110') }}
                </button>
                <button
                  type="button"
                  class="code-tab-pill"
                  :class="{ active: codeLang === 'python' }"
                  @click="codeLang = 'python'"
                >
                  Python
                </button>
                <button
                  type="button"
                  class="code-tab-pill"
                  :class="{ active: codeLang === 'javascript' }"
                  @click="codeLang = 'javascript'"
                >
                  JavaScript (Fetch)
                </button>
              </div>
            </div>

            <div class="code-display-box">
              <div class="code-box-header">
                <span class="code-lang-tag">{{ codeLangLabel }}</span>
                <button
                  type="button"
                  class="btn-copy-code"
                  @click="copyText(activeCodeSnippet, $t('m0111'))"
                >
                  <i class="fa-regular fa-copy"></i> {{ $t('m0112') }}
                </button>
              </div>
              <pre class="code-content"><code>{{ activeCodeSnippet }}</code></pre>
            </div>
          </div>

          <!-- Response Samples Section -->
          <div class="doc-section-card">
            <div class="doc-sec-header">
              <div class="doc-sec-title">
                <i class="fa-solid fa-reply-all" style="color: var(--accent-emerald);"></i>
                <span>{{ $t('m0113') }}</span>
              </div>
              <div class="code-tab-pills">
                <button
                  type="button"
                  class="code-tab-pill"
                  :class="{ active: respSampleMode === 'stream' }"
                  @click="respSampleMode = 'stream'"
                >
                  {{ $t('m0114') }}
                </button>
                <button
                  type="button"
                  class="code-tab-pill"
                  :class="{ active: respSampleMode === 'block' }"
                  @click="respSampleMode = 'block'"
                >
                  {{ $t('m0115') }}
                </button>
              </div>
            </div>

            <div class="code-display-box">
              <div class="code-box-header">
                <span class="code-lang-tag">{{ respSampleMode === 'stream' ? 'SSE Events Stream' : 'JSON Object' }}</span>
                <button
                  type="button"
                  class="btn-copy-code"
                  @click="copyText(activeRespSnippet, $t('m0116'))"
                >
                  <i class="fa-regular fa-copy"></i> {{ $t('m0117') }}
                </button>
              </div>
              <pre class="code-content response-pre"><code>{{ activeRespSnippet }}</code></pre>
            </div>
          </div>

          <!-- Error Codes Section -->
          <div class="doc-section-card">
            <div class="doc-sec-header">
              <div class="doc-sec-title">
                <i class="fa-solid fa-triangle-exclamation" style="color: var(--accent-amber);"></i>
                <span>{{ $t('m0118') }}</span>
              </div>
            </div>
            <div class="api-table-wrapper">
              <table class="api-spec-table">
                <thead>
                  <tr>
                    <th>{{ $t('m0119') }}</th>
                    <th>{{ $t('m0120') }}</th>
                    <th>{{ $t('m0121') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><span class="code-status-tag status-200">200 OK</span></td>
                    <td>{{ $t('m0122') }}</td>
                    <td>{{ $t('m0123') }}</td>
                  </tr>
                  <tr>
                    <td><span class="code-status-tag status-400">400 Bad Request</span></td>
                    <td>{{ $t('m0124') }}</td>
                    <td>{{ $t('m0125') }} <code>message</code> {{ $t('m0126') }}</td>
                  </tr>
                  <tr>
                    <td><span class="code-status-tag status-401">401 Unauthorized</span></td>
                    <td>{{ $t('m0127') }}</td>
                    <td>{{ $t('m0128') }} <code>Authorization: Bearer &lt;key&gt;</code>{{ $t('m0129') }}</td>
                  </tr>
                  <tr>
                    <td><span class="code-status-tag status-404">404 Not Found</span></td>
                    <td>{{ $t('m0130') }}</td>
                    <td>{{ $t('m0131') }}</td>
                  </tr>
                  <tr>
                    <td><span class="code-status-tag status-500">500 Internal Error</span></td>
                    <td>{{ $t('m0132') }}</td>
                    <td>{{ $t('m0133') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- TAB 2: ONLINE PLAYGROUND -->
        <div v-show="activeDetailTab === 'playground'" class="api-playground-view">
          <!-- Playground Form -->
          <div class="playground-control-card">
            <div class="pg-card-header">
              <div class="pg-title">
                <i class="fa-solid fa-play" style="color: var(--accent-blue);"></i>
                <span>{{ $t('m0134') }}</span>
              </div>
              <div class="pg-mode-selector">
                <label
                  class="mode-pill"
                  :class="{ active: playParams.response_mode === 'streaming' }"
                >
                  <input
                    v-model="playParams.response_mode"
                    type="radio"
                    value="streaming"
                  >
                  <i class="fa-solid fa-bolt"></i> {{ $t('m0135') }}
                </label>
                <label
                  class="mode-pill"
                  :class="{ active: playParams.response_mode === 'blocking' }"
                >
                  <input
                    v-model="playParams.response_mode"
                    type="radio"
                    value="blocking"
                  >
                  <i class="fa-solid fa-cube"></i> {{ $t('m0136') }}
                </label>
              </div>
            </div>

            <div class="pg-grid-inputs">
              <div class="pg-input-item">
                <label class="pg-label">
                  <span>{{ $t('m0137') }}</span>
                  <span class="pg-hint">{{ $t('m0138') }}</span>
                </label>
                <input
                  v-model="playParams.user"
                  type="text"
                  class="pg-text-input"
                  :placeholder="$t('m0139')"
                >
              </div>
              <div class="pg-input-item">
                <label class="pg-label">
                  <span>{{ $t('m0140') }}</span>
                  <span class="pg-hint">{{ $t('m0141') }}</span>
                </label>
                <div class="pg-input-with-action">
                  <input
                    v-model="playParams.conversation_id"
                    type="text"
                    class="pg-text-input"
                    :placeholder="$t('m0142')"
                  >
                  <button
                    v-if="playParams.conversation_id"
                    type="button"
                    class="btn-clear-id"
                    :title="$t('m0143')"
                    @click="playParams.conversation_id = ''"
                  >
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                </div>
              </div>
            </div>

            <div class="pg-input-item message-input-box">
              <label class="pg-label">
                <span>{{ $t('m0144') }} <span style="color: var(--accent-rose);">*</span></span>
                <span class="pg-hint">{{ $t('m0145') }}</span>
              </label>
              <textarea
                v-model="playParams.message"
                class="pg-textarea"
                rows="3"
                :placeholder="$t('m0146')"
              ></textarea>
            </div>

            <div class="pg-action-bar">
              <div class="pg-preset-row">
                <span class="preset-tag" @click="playParams.message = $t('m0147')">{{ $t('m0148') }}</span>
                <span class="preset-tag" @click="playParams.message = $t('m0149')">{{ $t('m0150') }}</span>
                <span class="preset-tag" @click="playParams.message = $t('m0151')">{{ $t('m0152') }}</span>
              </div>
              <button
                type="button"
                class="btn-send-play"
                :disabled="playLoading || !playParams.message.trim()"
                @click="executePlaygroundRequest"
              >
                <i v-if="playLoading" class="fa-solid fa-circle-notch fa-spin"></i>
                <i v-else class="fa-solid fa-paper-plane"></i>
                <span>{{ playLoading ? $t('m0153') : $t('m0154') }}</span>
              </button>
            </div>
          </div>

          <!-- Playground Console Output -->
          <div class="playground-console-card">
            <div class="console-header">
              <div class="console-title-group">
                <div class="console-title">
                  <i class="fa-solid fa-terminal"></i>
                  <span>{{ $t('m0155') }}</span>
                </div>
                <div v-if="playStatus" class="console-badges">
                  <span
                    class="badge-code"
                    :class="playStatus.success ? 'status-ok' : 'status-err'"
                  >
                    HTTP {{ playStatus.code }}
                  </span>
                  <span v-if="playStatus.latencyMs" class="badge-meta">
                    <i class="fa-regular fa-clock"></i> {{ playStatus.latencyMs }}ms
                  </span>
                  <span v-if="playStatus.tokens" class="badge-meta">
                    <i class="fa-solid fa-ticket"></i> {{ playStatus.tokens }} Tokens
                  </span>
                </div>
              </div>

              <div class="console-actions">
                <button
                  type="button"
                  class="btn-console-tool"
                  :class="{ active: playViewMode === 'formatted' }"
                  @click="playViewMode = 'formatted'"
                >
                  {{ playParams.response_mode === 'streaming' ? $t('m0156') : $t('m0157') }}
                </button>
                <button
                  type="button"
                  class="btn-console-tool"
                  :class="{ active: playViewMode === 'raw' }"
                  @click="playViewMode = 'raw'"
                >
                  {{ $t('m0158') }}
                </button>
                <button
                  v-if="playResponseText"
                  type="button"
                  class="btn-console-tool"
                  :title="$t('m0159')"
                  @click="copyText(playResponseText, $t('m0160'))"
                >
                  <i class="fa-regular fa-copy"></i>
                </button>
                <button
                  type="button"
                  class="btn-console-tool"
                  :title="$t('m0161')"
                  @click="clearConsole"
                >
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </div>

            <!-- Console Body -->
            <div class="console-body" ref="consoleBodyRef">
              <div v-if="!playLoading && !playResponseText && !playRawStream.length" class="console-empty">
                <i class="fa-solid fa-terminal console-empty-icon"></i>
                <p>{{ $t('m0162') }}</p>
              </div>

              <!-- Stream Text View -->
              <div
                v-else-if="playViewMode === 'formatted' && playParams.response_mode === 'streaming'"
                class="stream-formatted-view"
              >
                <div class="stream-text-content">
                  {{ playStreamAccumulated }}
                  <span v-if="playLoading" class="typing-cursor"></span>
                </div>
                <div v-if="playStreamMeta" class="stream-meta-footer">
                  <div class="meta-item"><i class="fa-solid fa-microchip"></i> {{ $t('m0163') }} {{ playStreamMeta.model || effectiveModel }}</div>
                  <div class="meta-item"><i class="fa-regular fa-clock"></i> {{ $t('m0164') }} {{ playStreamMeta.latency_ms || playStatus?.latencyMs || 0 }}ms</div>
                  <div class="meta-item"><i class="fa-solid fa-ticket"></i> Token: {{ playStreamMeta.tokens_used || 0 }}</div>
                  <div v-if="playParams.conversation_id" class="meta-item"><i class="fa-solid fa-comments"></i> {{ $t('m0165') }} {{ playParams.conversation_id }}</div>
                </div>
              </div>

              <!-- Formatted JSON View -->
              <pre
                v-else-if="playViewMode === 'formatted' && playParams.response_mode === 'blocking'"
                class="console-code-block"
              ><code>{{ playResponseText }}</code></pre>

              <!-- Raw Stream Chunks View -->
              <div v-else class="raw-stream-view">
                <div
                  v-for="(chunk, idx) in playRawStream"
                  :key="idx"
                  class="raw-chunk-row"
                >
                  <span class="chunk-idx">#{{ idx + 1 }}</span>
                  <span class="chunk-event">{{ chunk.event || 'message' }}</span>
                  <code class="chunk-payload">{{ chunk.payload }}</code>
                </div>
                <pre v-if="playParams.response_mode === 'blocking'" class="console-code-block"><code>{{ playResponseText }}</code></pre>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Regenerate API Key Confirmation Modal -->
    <div v-if="regenModalOpen" class="tool-modal-backdrop" @click.self="regenModalOpen = false">
      <div class="tool-modal-dialog regen-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <i class="fa-solid fa-triangle-exclamation" style="color: var(--accent-amber);"></i>
            <span>{{ rotateTarget ? $t('m0166') : $t('m0167') }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="regenModalOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <div class="regen-warning-card">
            <p v-if="rotateTarget">
              {{ $t('m0168') }}{{ rotateTarget.name }}」：<b>{{ $t('m0169') }}</b>{{ $t('m0170') }}
            </p>
            <p v-else>
              {{ $t('m0171') }}<b>{{ $t('m0172') }}</b>{{ $t('m0173') }}
            </p>
            <div v-if="rotateTarget" class="regen-current-key-row">
              <span class="label">{{ $t('m0174') }}</span>
              <code>{{ rotateTarget.keyPrefix }}…</code>
            </div>
          </div>
        </div>
        <div class="tool-modal-footer">
          <button type="button" class="btn-modal-cancel" @click="regenModalOpen = false">{{ $t('m0175') }}</button>
          <button
            type="button"
            class="btn-regen-confirm"
            :disabled="regening"
            @click="confirmRegenerateKey"
          >
            <i v-if="regening" class="fa-solid fa-circle-notch fa-spin"></i>
            <i v-else class="fa-solid fa-arrows-rotate"></i>
            <span>{{ regening ? $t('m0176') : (rotateTarget ? $t('m0177') : $t('m0178')) }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import {t, getCurrentLocale } from '../i18n'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'

const props = defineProps({
  agent: {
    type: Object,
    required: true
  },
  routedChannel: {
    type: String,
    default: ''
  },
  routedModel: {
    type: String,
    default: ''
  },
  routedLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['agent-updated'])
const { showToast } = useToast()

// ==================== 允许接口覆盖提示词 ====================
const promptOverrideEnabled = computed(() => !!props.agent?.apiPromptOverride)
const savingPromptOverride = ref(false)

async function togglePromptOverride(enabled) {
  if (!props.agent?.id || savingPromptOverride.value) return
  savingPromptOverride.value = true
  try {
    const res = await http.patch(`/api/agents/${props.agent.id}/api-prompt-override`, { enabled })
    if (res?.success) {
      emit('agent-updated', { apiPromptOverride: !!res.data?.apiPromptOverride })
      showToast(res.message || (enabled ? t('m0179') : t('m0180')), 'success')
    } else {
      showToast(res?.message || t('m0181'), 'error')
    }
  } catch (e) {
    showToast(e?.message || t('m0181'), 'error')
  } finally {
    savingPromptOverride.value = false
  }
}

const localGatewayRoute = ref({ channel: '', model: '', label: '' })

async function fetchGatewayRoute() {
  try {
    const res = await http.get('/api/model-gateway/active-route')
    if (res.success && res.data) {
      const ch = res.data.channel || ''
      const mo = res.data.model || ''
      localGatewayRoute.value = {
        channel: ch,
        model: mo,
        label: ch && mo ? `${ch} · ${mo}` : (mo || ch || t('m0182'))
      }
    }
  } catch {}
}

onMounted(() => {
  fetchGatewayRoute()
  loadBoundKey()
})

watch(() => props.agent?.id, () => {
  fetchGatewayRoute()
  loadBoundKey()
})

async function loadBoundKey(keepPlaintext = false) {
  if (!keepPlaintext) sessionPlaintext.value = ''
  credentials.value = []
  if (!props.agent?.id) return
  const res = await http.get(`/api/agents/${props.agent.id}/credentials`)
  if (res.success) credentials.value = res.data || []
}

// 卡片上显示的凭证：优先专属于此智能体的启用凭证，其次不限智能体的；都没有就不显示（不再拿别的智能体的凭证凑数）
const primaryCredential = computed(() => {
  const usable = credentials.value.filter(c => c.usable && c.status === 'ACTIVE')
  return usable.find(c => c.binding === 'DEDICATED') || usable.find(c => c.binding === 'ALL_AGENTS') || null
})

// 「重新生成」会轮换的凭证：专属于此智能体的启用凭证；没有时改为签发新凭证
const rotateTarget = computed(() =>
  credentials.value.find(c => c.binding === 'DEDICATED' && c.status === 'ACTIVE' && c.usable) || null)

function credentialState(c) {
  if (c.status === 'ROTATING') {
    if (!c.usable) return { label: t('m0183'), tone: 'off' }
    const hours = Math.max(1, Math.ceil((new Date(c.graceExpiresAt) - Date.now()) / 3600000))
    return { label: t('m0184', { p0: hours }), tone: 'warn' }
  }
  if (c.status === 'DISABLED') return { label: t('m0185'), tone: 'off' }
  if (!c.usable) return { label: t('m0186'), tone: 'off' }
  return { label: t('m0187'), tone: 'ok' }
}

function formatTime(value) {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(getCurrentLocale(), { hour12: false })
}

const effectiveChannel = computed(() => {
  return props.routedChannel || localGatewayRoute.value.channel || ''
})

const effectiveModel = computed(() => {
  return props.routedModel || localGatewayRoute.value.model || props.agent?.modelName || t('m0182')
})

const effectiveRouteLabel = computed(() => {
  if (props.routedLabel && props.routedLabel !== '未配置网关') return props.routedLabel
  if (localGatewayRoute.value.label) return localGatewayRoute.value.label
  if (effectiveChannel.value && effectiveModel.value) {
    return `${effectiveChannel.value} · ${effectiveModel.value}`
  }
  return effectiveModel.value || props.agent?.modelName || t('m0182')
})

// View states
const activeDetailTab = ref('docs')
const showKey = ref(false)
const codeLang = ref('curl-stream')
const respSampleMode = ref('stream')
const regenModalOpen = ref(false)
const regening = ref(false)

// Playground states
const playParams = ref({
  message: t('m0188'),
  response_mode: 'streaming',
  conversation_id: '',
  user: 'developer-tester'
})
const playLoading = ref(false)
const playStatus = ref(null)
const playResponseText = ref('')
const playStreamAccumulated = ref('')
const playStreamMeta = ref(null)
const playRawStream = ref([])
const playViewMode = ref('formatted')
const consoleBodyRef = ref(null)

// Computed
const apiBaseUrl = computed(() => {
  return `${window.location.origin}/open/v1`
})

const sessionPlaintext = ref('')
const credentials = ref([])
const credentialsOpen = ref(false)
const boundKeyPrefix = computed(() => primaryCredential.value?.keyPrefix || '')

const maskedKey = computed(() => {
  if (sessionPlaintext.value) {
    const key = sessionPlaintext.value
    return key.substring(0, 12) + '••••••••' + key.substring(key.length - 4)
  }
  if (boundKeyPrefix.value) return boundKeyPrefix.value + '••••••••'
  return 'sk-live-••••••••'
})

const keyPrefixHint = computed(() => {
  if (sessionPlaintext.value) return t('m0189')
  const c = primaryCredential.value
  if (c) return t('m0190', { p0: c.name, p1: c.binding === 'DEDICATED' ? t('m0048') : t('m0049') })
  return t('m0191')
})

const statusLabel = computed(() => {
  const s = (props.agent?.status || '').toUpperCase()
  if (s === 'RUNNING') return t('m0192')
  if (s === 'STOPPED') return t('m0185')
  return t('m0193')
})

const statusClass = computed(() => {
  const s = (props.agent?.status || '').toUpperCase()
  if (s === 'RUNNING') return 'status-running'
  if (s === 'STOPPED') return 'status-stopped'
  return 'status-draft'
})

const codeLangLabel = computed(() => {
  switch (codeLang.value) {
    case 'curl-stream': return t('m0194')
    case 'curl-block': return t('m0195')
    case 'python': return t('m0196')
    case 'javascript': return 'JavaScript (Fetch API)'
    default: return 'Code'
  }
})

const activeCodeSnippet = computed(() => {
  const url = `${apiBaseUrl.value}/chat-messages`
  const key = sessionPlaintext.value || 'sk-live-<YOUR_API_KEY>'

  if (codeLang.value === 'curl-stream') {
    return t('m0197', { p0: url, p1: key })
  }

  if (codeLang.value === 'curl-block') {
    return t('m0198', { p0: url, p1: key })
  }

  if (codeLang.value === 'python') {
    return t('m0199', { p0: url, p1: key })
  }

  if (codeLang.value === 'javascript') {
    return t('m0200', { p0: url, p1: key })
  }

  return ''
})

const activeRespSnippet = computed(() => {
  const currentModel = effectiveModel.value || 'deepseek-flash'
  if (respSampleMode.value === 'stream') {
    return t('m0201', { p0: currentModel })
  }

  return t('m0202', { p0: currentModel })
})

// Methods
function copyText(text, successMsg) {
  if (!text) {
    showToast(t('m0203'), 'warning')
    return
  }
  navigator.clipboard.writeText(text).then(() => {
    showToast(successMsg || t('m0204'), 'success')
  }).catch(() => {
    // Fallback
    const input = document.createElement('textarea')
    input.value = text
    document.body.appendChild(input)
    input.select()
    document.execCommand('copy')
    document.body.removeChild(input)
    showToast(successMsg || t('m0204'), 'success')
  })
}

function openRegenModal() {
  regenModalOpen.value = true
}

async function confirmRegenerateKey() {
  if (!props.agent?.id) return
  regening.value = true
  try {
    const res = await http.post(`/api/agents/${props.agent.id}/regenerate-api-key`)
    if (res.success && (res.data?.plaintext || res.data?.apiKey)) {
      const plaintext = res.data.plaintext || res.data.apiKey
      sessionPlaintext.value = plaintext
      await loadBoundKey(true)
      showToast(res.message || t('m0205'), 'success', 3000)
      emit('agent-updated', { ...props.agent })
      regenModalOpen.value = false
    } else {
      showToast(res.message || t('m0206'), 'error')
    }
  } catch (err) {
    showToast(err.message || t('m0207'), 'error')
  } finally {
    regening.value = false
  }
}

function clearConsole() {
  playResponseText.value = ''
  playStreamAccumulated.value = ''
  playStreamMeta.value = null
  playRawStream.value = []
  playStatus.value = null
}

async function executePlaygroundRequest() {
  if (!playParams.value.message.trim()) {
    showToast(t('m0208'), 'warning')
    return
  }

  const startTime = Date.now()
  playLoading.value = true
  playStatus.value = null
  playResponseText.value = ''
  playStreamAccumulated.value = ''
  playStreamMeta.value = null
  playRawStream.value = []

  const isStreaming = playParams.value.response_mode === 'streaming'
  const endpoint = `${apiBaseUrl.value}/chat-messages`
  const key = sessionPlaintext.value || ''

  if (!key) {
    showToast(t('m0209'), 'warning')
    playLoading.value = false
    return
  }

  const payload = {
    agent_id: props.agent?.id,
    message: playParams.value.message.trim(),
    response_mode: isStreaming ? 'streaming' : 'blocking',
    conversation_id: playParams.value.conversation_id || undefined,
    user: playParams.value.user || undefined
  }

  if (isStreaming) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify(payload)
      })

      playStatus.value = {
        code: resp.status,
        success: resp.ok,
        latencyMs: Date.now() - startTime,
        tokens: 0
      }

      if (!resp.ok) {
        const errText = await resp.text()
        playResponseText.value = errText
        showToast(t('m0210', { p0: resp.status }), 'error')
        playLoading.value = false
        return
      }

      const reader = resp.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let streamBuffer = ''

      while (true) {
        const { value, done } = await reader.read()
        if (done) break

        const chunkText = decoder.decode(value, { stream: true })
        streamBuffer += chunkText
        const lines = streamBuffer.split('\n')
        streamBuffer = lines.pop()

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed) continue

          if (trimmed.startsWith('data:')) {
            const jsonStr = trimmed.slice(5).trim()
            try {
              const data = JSON.parse(jsonStr)
              playRawStream.value.push({ event: data.event, payload: jsonStr })

              if (data.event === 'message') {
                playStreamAccumulated.value += (data.answer || '')
                if (data.conversation_id && !playParams.value.conversation_id) {
                  playParams.value.conversation_id = data.conversation_id
                }
              } else if (data.event === 'message_end') {
                playStreamMeta.value = data.metadata || {}
                if (playStatus.value && data.metadata?.tokens_used) {
                  playStatus.value.tokens = data.metadata.tokens_used
                }
              }
            } catch (e) {
              playRawStream.value.push({ event: 'raw', payload: jsonStr })
            }
          }
        }
        await nextTick()
        if (consoleBodyRef.value) {
          consoleBodyRef.value.scrollTop = consoleBodyRef.value.scrollHeight
        }
      }

      playStatus.value.latencyMs = Date.now() - startTime
      showToast(t('m0211'), 'success', 1500)
    } catch (err) {
      playStatus.value = {
        code: 500,
        success: false,
        latencyMs: Date.now() - startTime,
        tokens: 0
      }
      playResponseText.value = t('m0212', { p0: err.message })
      showToast(t('m0213') + err.message, 'error')
    } finally {
      playLoading.value = false
    }
  } else {
    // Blocking mode
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify(payload)
      })
      const json = await res.json()
      const latency = Date.now() - startTime
      playStatus.value = {
        code: res.status,
        success: json.success,
        latencyMs: json.data?.latency_ms || latency,
        tokens: json.data?.tokens_used || 0
      }
      playResponseText.value = JSON.stringify(json, null, 2)

      if (json.success && json.data?.conversation_id) {
        playParams.value.conversation_id = json.data.conversation_id
      }
      showToast(json.success ? t('m0214') : (json.message || t('m0215')), json.success ? 'success' : 'error')
    } catch (err) {
      playStatus.value = {
        code: 500,
        success: false,
        latencyMs: Date.now() - startTime,
        tokens: 0
      }
      playResponseText.value = JSON.stringify(err, null, 2)
      showToast(t('m0216'), 'error')
    } finally {
      playLoading.value = false
    }
  }
}
</script>

<style scoped>
.api-capability-card {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 20px;
  padding: 16px 20px;
  border: 1px solid var(--border-color, rgba(148, 163, 184, 0.25));
  border-radius: 12px;
  background: var(--bg-card, rgba(255, 255, 255, 0.03));
}
.cap-text { flex: 1; min-width: 0; }
.cap-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 14px;
}
.cap-title i { color: var(--accent-purple, #a78bfa); }
.cap-state {
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  background: rgba(148, 163, 184, 0.15);
  color: var(--text-secondary, #94a3b8);
}
.cap-state.on { background: rgba(16, 185, 129, 0.15); color: var(--accent-emerald, #10b981); }
.cap-desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--text-secondary, #94a3b8);
}
.cap-desc code { font-size: 12px; }
.cap-switch {
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 24px;
  cursor: pointer;
}
.cap-switch input { opacity: 0; width: 0; height: 0; }
.cap-slider {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.35);
  transition: background 0.2s;
}
.cap-slider::before {
  content: '';
  position: absolute;
  left: 3px;
  top: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.2s;
}
.cap-switch input:checked + .cap-slider { background: var(--brand-strong); }
.cap-switch input:checked + .cap-slider::before { transform: translateX(20px); }
.cap-switch.busy { opacity: 0.6; cursor: progress; }
.api-workspace {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.heading-badge-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.api-version-tag {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(59, 130, 246, 0.15);
  color: var(--accent-blue);
  border: 1px solid rgba(59, 130, 246, 0.3);
  letter-spacing: 0.5px;
}

/* 3 Top Summary Cards */
.api-summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
}

.api-stat-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: var(--shadow-card);
  transition: all 0.2s ease;
}

.api-stat-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
}

.card-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.icon-blue {
  background: rgba(59, 130, 246, 0.15);
  color: var(--accent-blue);
}

.icon-emerald {
  background: rgba(16, 185, 129, 0.15);
  color: var(--accent-emerald);
}

.icon-purple {
  background: rgba(139, 92, 246, 0.15);
  color: var(--accent-purple);
}

.card-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
}

.badge-blue {
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  border: 1px solid rgba(59, 130, 246, 0.25);
}

.status-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 14px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.status-running {
  background: rgba(16, 185, 129, 0.12);
  color: var(--accent-emerald);
  border: 1px solid rgba(16, 185, 129, 0.3);
}
.status-running .status-dot {
  background: var(--accent-emerald);
  box-shadow: 0 0 6px var(--accent-emerald);
}

.status-stopped {
  background: rgba(156, 163, 175, 0.12);
  color: var(--text-muted);
  border: 1px solid var(--border-color);
}
.status-stopped .status-dot {
  background: var(--text-muted);
}

.status-draft {
  background: rgba(245, 158, 11, 0.12);
  color: var(--accent-amber);
  border: 1px solid rgba(245, 158, 11, 0.3);
}
.status-draft .status-dot {
  background: var(--accent-amber);
}

.card-title {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-secondary);
}

.card-val-row {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  padding: 7px 12px;
}

.code-url, .code-key {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
  color: var(--text-primary);
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.agent-model-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  flex: 1;
}

.btn-icon-action {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  font-size: 13px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-icon-action:hover {
  color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.12);
}

.btn-regen-key {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--accent-purple);
  background: rgba(139, 92, 246, 0.12);
  border: 1px solid rgba(139, 92, 246, 0.3);
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-regen-key:hover {
  background: rgba(139, 92, 246, 0.25);
  transform: translateY(-1px);
}

.card-footer-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-muted);
}

.card-footer-tip.tip-warn {
  color: var(--accent-amber);
}

.btn-cred-toggle {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: none;
  color: var(--accent-blue);
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
}

.btn-cred-toggle:hover {
  text-decoration: underline;
}

/* 能调用此智能体的凭证列表 */
.cred-list-card {
  margin-top: -8px;
  margin-bottom: 20px;
  padding: 14px 18px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg, 12px);
  background: var(--bg-card);
}

.cred-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.cred-manage-link {
  font-size: 12px;
  font-weight: 500;
  color: var(--accent-blue);
  text-decoration: none;
}

.cred-manage-link:hover {
  text-decoration: underline;
}

.cred-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.cred-table th {
  text-align: left;
  font-weight: 500;
  font-size: 11.5px;
  color: var(--text-muted);
  padding: 6px 8px;
  border-bottom: 1px solid var(--border-color);
}

.cred-table td {
  padding: 8px;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-color);
}

.cred-table tr:last-child td {
  border-bottom: none;
}

.cred-table code {
  font-size: 12px;
}

.cred-name {
  color: var(--text-primary);
}

.cred-tag {
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10.5px;
  background: var(--surface-active, rgba(59, 130, 246, 0.12));
  color: var(--active-fg, var(--accent-blue));
}

.cred-muted {
  color: var(--text-muted);
}

.cred-status.st-ok { color: var(--accent-emerald); }
.cred-status.st-warn { color: var(--accent-amber); }
.cred-status.st-off { color: var(--text-muted); }

/* Split Layout */
.api-main-layout {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 20px;
  align-items: start;
}

/* Sidebar */
.api-sidebar-panel {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sidebar-group-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 4px 6px;
}

.future-group {
  margin-top: 14px;
}

.endpoint-nav-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.endpoint-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  text-align: left;
  cursor: pointer;
  transition: all 0.2s;
  width: 100%;
}

.endpoint-nav-item.active {
  background: rgba(59, 130, 246, 0.1);
  border-color: var(--accent-blue);
}

.endpoint-nav-item.disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: transparent;
  border-color: var(--border-color);
}

.endpoint-nav-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.endpoint-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.endpoint-name {
  font-size: 11px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.method-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 4px;
  flex-shrink: 0;
}

.method-post {
  background: rgba(59, 130, 246, 0.2);
  color: var(--accent-blue);
  border: 1px solid rgba(59, 130, 246, 0.35);
}

.method-get {
  background: rgba(16, 185, 129, 0.2);
  color: var(--accent-emerald);
  border: 1px solid rgba(16, 185, 129, 0.35);
}

.tag-disabled {
  background: rgba(156, 163, 175, 0.1);
  color: var(--text-muted);
  border: 1px solid var(--border-color);
}

.nav-state-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent-blue);
  box-shadow: 0 0 6px var(--accent-blue);
}

.plan-tag {
  font-size: 10px;
  color: var(--text-muted);
  background: var(--bg-input);
  padding: 1px 6px;
  border-radius: 4px;
}

/* Detail Panel */
.api-detail-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.detail-subtabs-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 8px 14px;
}

.detail-subtabs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.subtab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  border-radius: 8px;
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.subtab-btn:hover {
  color: var(--text-primary);
}

.subtab-btn.active {
  background: var(--bg-input);
  color: var(--accent-blue);
  border-color: var(--border-color);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

.endpoint-meta-badge {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meta-endpoint-uri {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  color: var(--text-muted);
}

/* Doc Cards */
.api-doc-view {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.doc-section-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.doc-sec-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.doc-sec-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
}

.doc-endpoint-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px 14px;
}

.method-badge-lg {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--accent-blue);
  color: white;
}

.full-url-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 13px;
  color: var(--text-primary);
  flex: 1;
}

.btn-copy-sm {
  background: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.btn-copy-sm:hover {
  color: var(--accent-blue);
  border-color: var(--accent-blue);
}

.doc-desc-text {
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.headers-spec-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.header-spec-item {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.header-name {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-primary);
}

.header-type {
  font-size: 11px;
  color: var(--text-muted);
}

.header-val {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: var(--accent-cyan);
}

/* API Tables */
.api-table-wrapper {
  overflow-x: auto;
}

.api-spec-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
  text-align: left;
}

.api-spec-table th {
  padding: 10px 14px;
  background: var(--bg-input);
  color: var(--text-secondary);
  font-weight: 600;
  border-bottom: 1px solid var(--border-color);
}

.api-spec-table td {
  padding: 12px 14px;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-secondary);
  line-height: 1.5;
}

.api-spec-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.02);
}

.param-name {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 600;
  color: var(--accent-blue);
}

.type-pill {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--bg-input);
  color: var(--text-muted);
}

.req-tag {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
}

.req-tag.required {
  background: rgba(244, 63, 94, 0.12);
  color: var(--accent-rose);
}

.req-tag.optional {
  background: rgba(156, 163, 175, 0.12);
  color: var(--text-muted);
}

.code-status-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
}

.status-200 { background: rgba(16, 185, 129, 0.15); color: var(--accent-emerald); }
.status-400 { background: rgba(245, 158, 11, 0.15); color: var(--accent-amber); }
.status-401 { background: rgba(244, 63, 94, 0.15); color: var(--accent-rose); }
.status-404 { background: rgba(139, 92, 246, 0.15); color: var(--accent-purple); }
.status-500 { background: rgba(244, 63, 94, 0.15); color: var(--accent-rose); }

/* Code Blocks */
.code-tab-pills {
  display: flex;
  gap: 6px;
}

.code-tab-pill {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.code-tab-pill.active {
  background: var(--accent-blue);
  color: white;
  border-color: var(--accent-blue);
}

.code-display-box {
  background: #080c14;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
}

.code-box-header {
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid var(--border-color);
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.code-lang-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: var(--text-muted);
}

.btn-copy-code {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: color 0.2s;
}

.btn-copy-code:hover {
  color: var(--accent-blue);
}

.code-content {
  padding: 16px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  color: #e2e8f0;
  overflow-x: auto;
  white-space: pre;
}

.response-pre {
  color: #7dd3fc;
}

/* Playground View */
.api-playground-view {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.playground-control-card, .playground-console-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pg-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pg-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
}

.pg-mode-selector {
  display: flex;
  gap: 8px;
  background: var(--bg-input);
  padding: 3px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 6px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.mode-pill input {
  display: none;
}

.mode-pill.active {
  background: var(--bg-secondary);
  color: var(--accent-blue);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.pg-grid-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.pg-input-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pg-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.pg-hint {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 400;
}

.pg-text-input {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 9px 12px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
  transition: border-color 0.2s;
}

.pg-text-input:focus {
  border-color: var(--accent-blue);
}

.pg-input-with-action {
  position: relative;
  display: flex;
  align-items: center;
}

.pg-input-with-action .pg-text-input {
  width: 100%;
  padding-right: 32px;
}

.btn-clear-id {
  position: absolute;
  right: 8px;
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
}

.btn-clear-id:hover {
  color: var(--accent-rose);
}

.pg-textarea {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px 14px;
  color: var(--text-primary);
  font-size: 13.5px;
  line-height: 1.6;
  outline: none;
  resize: vertical;
  min-height: 80px;
  transition: border-color 0.2s;
}

.pg-textarea:focus {
  border-color: var(--accent-blue);
}

.pg-action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pg-preset-row {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
}

.preset-tag {
  font-size: 11.5px;
  padding: 4px 10px;
  border-radius: 12px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.preset-tag:hover {
  color: var(--accent-blue);
  border-color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.1);
}

.btn-send-play {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 22px;
  border-radius: 8px;
  background: var(--accent-blue);
  border: none;
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-send-play:hover:not(:disabled) {
  background: var(--accent-blue-hover);
  transform: translateY(-1px);
}

.btn-send-play:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Console Card */
.console-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 12px;
}

.console-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.console-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--text-primary);
}

.console-badges {
  display: flex;
  align-items: center;
  gap: 8px;
}

.badge-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 4px;
}

.status-ok { background: rgba(16, 185, 129, 0.15); color: var(--accent-emerald); }
.status-err { background: rgba(244, 63, 94, 0.15); color: var(--accent-rose); }

.badge-meta {
  font-size: 11px;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.console-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-console-tool {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-console-tool.active {
  color: var(--accent-blue);
  border-color: var(--accent-blue);
}

.btn-console-tool:hover {
  color: var(--text-primary);
}

.console-body {
  min-height: 220px;
  max-height: 480px;
  overflow-y: auto;
  background: #080c14;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 16px;
}

.console-empty {
  height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-muted);
  font-size: 13px;
}

.console-empty-icon {
  font-size: 32px;
  opacity: 0.3;
}

.stream-formatted-view {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stream-text-content {
  font-size: 13.5px;
  line-height: 1.7;
  color: #f1f5f9;
  white-space: pre-wrap;
  word-break: break-word;
}

.typing-cursor {
  display: inline-block;
  width: 8px;
  height: 15px;
  background: var(--accent-blue);
  margin-left: 4px;
  vertical-align: middle;
  animation: blink 0.9s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

.stream-meta-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 12px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.console-code-block {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  color: #38bdf8;
  white-space: pre-wrap;
  word-break: break-all;
}

.raw-stream-view {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.raw-chunk-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  padding: 3px 0;
  border-bottom: 1px dashed rgba(255, 255, 255, 0.05);
}

.chunk-idx {
  color: var(--text-muted);
  width: 32px;
  flex-shrink: 0;
}

.chunk-event {
  color: var(--accent-emerald);
  font-weight: 600;
  width: 90px;
  flex-shrink: 0;
}

.chunk-payload {
  color: #e2e8f0;
  word-break: break-all;
}

/* Regenerate Modal */
.regen-modal-dialog {
  max-width: 480px;
}

.regen-warning-card {
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.25);
  border-radius: 8px;
  padding: 14px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.regen-current-key-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.regen-current-key-row code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  color: var(--accent-amber);
}

.btn-regen-confirm {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: var(--accent-amber);
  color: #0f172a;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-regen-confirm:hover:not(:disabled) {
  background: #f59e0be6;
  transform: translateY(-1px);
}

.btn-regen-confirm:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 1024px) {
  .api-summary-grid {
    grid-template-columns: 1fr;
  }
  .api-main-layout {
    grid-template-columns: 1fr;
  }
}
</style>
