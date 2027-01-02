<template>
  <div class="gateway-section-content">
    <!-- 顶部：两个页签 + 一行概况 + 操作 -->
    <div class="gw-llm-head">
      <div class="gw-tabs" role="tablist">
        <button type="button" role="tab" class="gw-tab" :class="{ active: llmTab === 'channels' }" @click="llmTab = 'channels'">
          <i class="fa-solid fa-server"></i><span>{{ $t('m1228') }}</span><span class="gw-tab-count">{{ providers.length }}</span>
        </button>
        <button type="button" role="tab" class="gw-tab" :class="{ active: llmTab === 'routing' }" @click="llmTab = 'routing'">
          <i class="fa-solid fa-route"></i><span>{{ $t('m1229') }}</span>
          <span v-if="usageIssues > 0" class="gw-tab-dot" :title="usageIssues + $t('m1230')"></span>
        </button>
      </div>
      <div class="gw-llm-summary">
        <span class="gw-sum-item"><span class="gw-sum-dot" :class="readyProviders.length ? 'is-ok' : 'is-warn'"></span>{{ $t('m1088') }} {{ readyProviders.length }} / {{ providers.length }}</span>
        <span class="gw-sum-item">{{ $t('m1075') }} <strong :title="defaultName">{{ defaultName }}</strong></span>
      </div>
      <div class="gw-actions">
        <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="refresh">
          <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
        </button>
        <button v-show="llmTab === 'channels'" class="btn-create-agent" @click="openCreate">
          <i class="fa-solid fa-plus"></i><span>{{ $t('m1231') }}</span>
        </button>
      </div>
    </div>

    <!-- 页签二：路由与默认模型 -->
    <div v-show="llmTab === 'routing'" class="gw-routing">
      <div class="gateway-policy-bar gw-policy-card">
        <div class="gw-policy-head">
          <div class="gw-policy-title"><i class="fa-solid fa-comments"></i> {{ $t('m1232') }}</div>
          <span class="gw-policy-sub">{{ $t('m1233') }}</span>
        </div>
        <div class="gw-policy-grid gw-policy-grid-3">
          <label class="gw-policy-field">
            <span>{{ $t('m0720') }}</span>
            <select v-model="policy.defaultProviderId" :disabled="!readyProviders.length">
              <option v-if="!readyProviders.length" value="" disabled>{{ $t('m1234') }}</option>
              <option v-for="p in readyProviders" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <label class="gw-policy-field">
            <span>{{ $t('m1235') }}</span>
            <select v-model="policy.fallbackProviderId">
              <option value="">{{ $t('m1236') }}</option>
              <option v-for="p in readyProviders.filter(x => x.id !== policy.defaultProviderId)" :key="'fb-' + p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <div class="gw-policy-field">
            <span>{{ $t('m1237') }}</span>
            <label class="switch gw-policy-toggle" :title="$t('m1238')">
              <input v-model="policy.failoverEnabled" type="checkbox">
              <span class="slider-toggle"></span>
            </label>
          </div>
        </div>
        <div v-if="policyDirty || routingDraft" class="gw-policy-foot">
          <span class="gw-policy-dirty"><i class="fa-solid fa-circle-exclamation"></i> {{ $t('m1239') }}</span>
          <div class="gw-policy-buttons">
            <button v-if="routingDraft" class="btn-secondary" :disabled="savingPolicy" @click="cancelRoutingDraft">{{ $t('m1240') }}</button>
            <button v-else class="btn-secondary" :disabled="savingPolicy" @click="resetPolicy">{{ $t('m1241') }}</button>
            <button class="btn-create-agent" :disabled="savingPolicy || !policyDirty" @click="savePolicy">
              <i class="fa-solid fa-check"></i><span>{{ savingPolicy ? $t('m0524') : $t('m0382') }}</span>
            </button>
          </div>
        </div>
      </div>

      <GatewayUsageDefaults :providers="providers" :reload-key="usageReloadKey" @saved="load" @issues="usageIssues = $event" />
    </div>

    <!-- 页签一：模型通道 -->
    <div v-show="llmTab === 'channels'" class="gw-channels">
    <!-- 通道列表 -->
    <div class="gw-list-toolbar">
      <div class="gw-list-title">{{ $t('m1242') }} <span class="gw-list-badge">{{ providers.length }}</span></div>
      <div class="gw-search-box">
        <i class="fa-solid fa-magnifying-glass gw-search-icon"></i>
        <input v-model="llmKeyword" type="search" autocomplete="off" class="gw-search-input" :placeholder="$t('m1243')">
      </div>
      <span v-if="llmSearching" class="gw-list-count">{{ $t('m1142') }} {{ filteredProviders.length }} / {{ providers.length }}</span>
    </div>
    <div class="table-view-card gateway-table-card">
      <table class="agent-table">
        <thead>
          <tr>
            <th style="min-width: 220px;">{{ $t('m1244') }}</th>
            <th style="min-width: 180px;">{{ $t('m1245') }}</th>
            <th style="min-width: 150px;">{{ $t('m0182') }}</th>
            <th style="min-width: 100px;">{{ $t('m0045') }}</th>
            <th style="min-width: 90px;">{{ $t('m1246') }}</th>
            <th style="min-width: 160px; text-align:right;">{{ $t('m0495') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!providers.length">
            <td colspan="6" style="text-align:center; padding: 40px; color: var(--text-muted);">
              {{ $t('m1247') }}
            </td>
          </tr>
          <tr v-else-if="!filteredProviders.length">
            <td colspan="6" style="text-align:center; padding: 40px; color: var(--text-muted);">
              {{ $t('m1148') }}{{ llmKeyword.trim() }}{{ $t('m1248') }}
              <button type="button" class="btn-link-add" style="margin-left: 8px;" @click="llmKeyword = ''">{{ $t('m1150') }}</button>
            </td>
          </tr>
          <tr v-for="p in pagedProviders" :key="p.id">
            <td>
              <div class="gateway-name-cell">
                <div class="gateway-vendor-mark" :class="'mark-' + (p.vendor || '').toLowerCase()">
                  <img :src="vendorLogo(p)" :alt="vendorLabel(p.vendor)" class="gateway-vendor-logo">
                </div>
                <div>
                  <div class="gateway-channel-title">
                    <span class="table-agent-title">{{ p.name }}</span>
                    <span v-if="p.id === savedDefaultProviderId" class="gateway-route-tag gateway-route-primary">{{ $t('m0720') }}</span>
                    <span v-else-if="p.id === savedFallbackProviderId" class="gateway-route-tag gateway-route-fallback">{{ $t('m1235') }}</span>
                  </div>
                  <div class="table-agent-code">
                    <span>{{ vendorLabel(p.vendor) }}</span>
                    <span v-if="p.protocol === 'CUSTOM_HTTP'" class="gateway-proto-badge proto-custom">{{ $t('m1249') }}</span>
                    <span v-else-if="p.vendor === 'CUSTOM'" class="gateway-proto-badge proto-openai">{{ $t('m1250') }}</span>
                    <span v-if="p.protocol !== 'CUSTOM_HTTP' && !p.supportsTools" class="gateway-proto-badge proto-custom" :title="$t('m1251')">{{ $t('m1252') }}</span>
                    <span
                      v-if="p.protocol !== 'CUSTOM_HTTP' && p.modelSizeTier === 'SMALL_UNDER_7B'"
                      class="gateway-proto-badge proto-custom"
                      :title="$t('m1253')"
                    >{{ $t('m1254') }}</span>
                    <span
                      v-else-if="p.protocol !== 'CUSTOM_HTTP' && p.modelSizeTier === 'STANDARD_7B_PLUS'"
                      class="gateway-proto-badge proto-openai"
                      :title="$t('m1255')"
                    >≥7B</span>
                    <span
                      v-if="channelEval(p)"
                      class="gateway-proto-badge"
                      :class="(channelEval(p).belowThresholdCategories || []).length ? 'proto-custom' : 'proto-openai'"
                      :title="channelEvalTitle(channelEval(p))"
                    >{{ $t('m1256') }} {{ channelEval(p).passRate != null ? channelEval(p).passRate + '%' : '—' }}</span>
                    <span v-if="p.contextWindow" class="gateway-proto-badge proto-openai" :title="$t('m1257')">{{ $t('m1258') }} {{ formatWindow(p.contextWindow) }}</span>
              <span v-if="(p.visionModelList || []).length" class="gateway-proto-badge proto-openai" :title="$t('m1259') + p.visionModelList.join('、')">{{ $t('m1260') }}</span>
                  </div>
                </div>
              </div>
            </td>
            <td>
              <code v-if="p.protocol === 'CUSTOM_HTTP'" class="gateway-key-mask" :title="p.baseUrl || $t('m1261')">{{ p.baseUrl ? p.baseUrl : $t('m1262') }}</code>
              <code v-else-if="p.apiKeyMasked" class="gateway-key-mask">{{ p.apiKeyMasked }}</code>
              <code v-else class="gateway-key-mask">{{ p.configured ? $t('m1263') : $t('m1264') }}</code>
            </td>
            <td>
              <div class="gateway-model-cell">{{ p.defaultModel || '-' }}</div>
              <div class="table-agent-code">{{ (p.modelList || []).length ? p.modelList.length + $t('m1265') : '' }}</div>
            </td>
            <td>
              <div class="badge-status" :class="statusClass(p)">
                <span class="status-dot"></span><span>{{ statusLabel(p) }}</span>
              </div>
            </td>
            <td>
              <label class="switch" :title="p.configured ? $t('m1266') : $t('m1267')">
                <input type="checkbox" :checked="p.enabled" :disabled="toggling === p.id" @change="toggle(p, $event.target.checked)">
                <span class="slider-toggle"></span>
              </label>
            </td>
            <td style="text-align:right;">
              <div class="agent-actions" style="justify-content:flex-end;">
                <button
                  class="btn-card-action btn-action-icon"
                  :class="{
                    'probe-btn-success': p.lastProbeStatus === 'SUCCESS',
                    'probe-btn-fail': p.lastProbeStatus === 'FAILED'
                  }"
                  :title="p.lastProbeStatus === 'SUCCESS' ? $t('m1268') : (p.lastProbeStatus === 'FAILED' ? $t('m1269') : $t('m1119'))"
                  :disabled="probing === p.id || !p.configured"
                  @click="probe(p)"
                >
                  <i :class="probing === p.id ? 'fa-solid fa-spinner fa-spin' : (p.lastProbeStatus === 'SUCCESS' ? 'fa-solid fa-circle-check' : (p.lastProbeStatus === 'FAILED' ? 'fa-solid fa-circle-xmark' : 'fa-solid fa-plug-circle-check'))"></i>
                </button>
                <button
                  class="btn-card-action btn-action-icon"
                  :title="$t('m1270')"
                  :aria-label="$t('m1271')"
                  :disabled="!p.configured"
                  @click="capTarget = p"
                >
                  <i :class="checking === p.id ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-stethoscope'"></i>
                </button>
                <button class="btn-card-action btn-chat-primary" @click="openEdit(p)">
                  <i class="fa-solid fa-gear"></i><span>{{ $t('m1272') }}</span>
                </button>
                <button
                  v-if="!p.builtin"
                  class="btn-card-action btn-action-icon btn-action-danger"
                  :title="$t('m1273')"
                  @click="removeCustom(p)"
                >
                  <i class="fa-regular fa-trash-can"></i>
                </button>
                <button
                  v-else
                  class="btn-card-action btn-action-icon btn-action-locked"
                  disabled
                  :title="$t('m1274')"
                >
                  <i class="fa-solid fa-lock"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      v-model:page="llmPage"
      v-model:page-size="llmPageSize"
      :total="llmTotal"
      :total-pages="llmTotalPages"
      :size-options="llmSizeOptions"
      :unit="$t('m1275')"
    />
    </div>

    <!-- ======================================================== -->
    <!-- MODAL 1: LLM 模型通道配置弹窗                              -->
    <!-- ======================================================== -->
    <div class="modal-backdrop" :class="{ open: modalOpen }">
      <div class="modal-dialog gw-modal">
        <div class="modal-header">
          <h3>{{ form.id ? $t('m1276') : $t('m1277') }}</h3>
          <button class="btn-modal-close" @click="modalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="saveProvider">
          <div class="modal-body gw-modal-body">
            <div class="gw-cols">
            <!-- 左栏：连接配置（名称、协议、地址、鉴权、模型） -->
            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1278') }}</div>
            <div class="form-group">
              <label class="form-label">{{ $t('m0042') }}</label>
              <input v-model="form.name" class="form-control-styled" :placeholder="$t('m1279')" required>
            </div>

            <!-- 协议类型切换 (仅限 CUSTOM 供应商) -->
            <div v-if="form.vendor === 'CUSTOM'" class="form-group">
              <label class="form-label">{{ $t('m1280') }}</label>
              <div class="gateway-protocol-switch">
                <button
                  type="button"
                  class="protocol-tab-btn"
                  :class="{ active: form.protocol === 'OPENAI' }"
                  @click="form.protocol = 'OPENAI'"
                >
                  <img :src="logoCustomOpenAi" alt="OpenAI" class="protocol-tab-icon">
                  <span>{{ $t('m1281') }}</span>
                </button>
                <button
                  type="button"
                  class="protocol-tab-btn"
                  :class="{ active: form.protocol === 'OLLAMA' }"
                  @click="form.protocol = 'OLLAMA'"
                >
                  <span>{{ $t('m1282') }}</span>
                </button>
                <button
                  type="button"
                  class="protocol-tab-btn"
                  :class="{ active: form.protocol === 'CUSTOM_HTTP' }"
                  @click="form.protocol = 'CUSTOM_HTTP'"
                >
                  <img :src="logoCustomHttp" alt="Custom HTTP" class="protocol-tab-icon">
                  <span>{{ $t('m1283') }}</span>
                </button>
              </div>
            </div>

            <!-- 模式一：OpenAI 兼容协议 -->
            <template v-if="form.protocol !== 'CUSTOM_HTTP'">
              <p v-if="form.protocol === 'OLLAMA'" class="gateway-field-hint">
                {{ $t('m1284') }}
              </p>
              <div v-if="form.vendor === 'CUSTOM'" class="gateway-custom-toolbar" style="margin-bottom: 12px;">
                <span class="gateway-field-hint">{{ $t('m1285') }}</span>
                <button type="button" class="btn-sample-load" @click="loadSampleOpenAiHeaders">
                  <i class="fa-solid fa-wand-magic-sparkles"></i> {{ $t('m1286') }}
                </button>
              </div>

              <div class="form-group">
                <label class="form-label">{{ $t('m1287') }}</label>
                <input v-model="form.baseUrl" class="form-control-styled" :placeholder="$t('m1288')" required>
                <p class="gateway-field-hint">{{ $t('m1289') }}</p>
              </div>

              <div class="form-group">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <label class="form-label" style="margin: 0;">{{ $t('m1290') }}</label>
                  <span class="gateway-var-tag">{{ $t('m1291') }}</span>
                </div>
                <textarea
                  v-model="form.openAiHeaders"
                  class="form-control-styled code-textarea"
                  rows="3"
                  placeholder='{\n  "app_id": "your-app-id",\n  "device_mac": "your-device-mac"\n}'
                ></textarea>
                <p class="gateway-field-hint">{{ $t('m1292') }}</p>
              </div>

              <div class="form-group">
                <label class="form-label">{{ $t('m1293') }}</label>
                <div v-if="form.configured && form.apiKeyMasked && form.apiKeyMasked !== '[自定义Header鉴权]'" class="gateway-saved-key">
                  <span>{{ $t('m1294') }}</span>
                  <code>{{ form.apiKeyMasked }}</code>
                  <em>{{ $t('m1295') }}</em>
                </div>
                <input
                  v-model="form.apiKey"
                  class="form-control-styled"
                  type="password"
                  autocomplete="new-password"
                  :placeholder="form.openAiHeaders ? $t('m1296') : (form.configured ? $t('m1297') : 'sk-...')"
                >
              </div>

              <div class="form-group">
                <label class="form-label">{{ $t('m0182') }}</label>
                <div style="display: flex; gap: 8px;">
                  <input
                    v-model="form.defaultModel"
                    list="openAiModelOptions"
                    class="form-control-styled"
                    :placeholder="$t('m1298')"
                    required
                  >
                  <datalist id="openAiModelOptions">
                    <option v-for="m in modelOptions" :key="m" :value="m">{{ m }}</option>
                  </datalist>
                  <select
                    v-if="modelOptions.length"
                    class="form-control-styled"
                    style="width: 160px;"
                    @change="if ($event.target.value) { form.defaultModel = $event.target.value; $event.target.value = ''; }"
                  >
                    <option value="">{{ $t('m1299') }}</option>
                    <option v-for="m in modelOptions" :key="m" :value="m">{{ m }}</option>
                  </select>
                </div>
                <p class="gateway-field-hint">{{ $t('m1300') }}</p>
              </div>

            </template>

            <!-- 模式二：自定义 HTTP REST 接口 -->
            <template v-else>
              <div class="gateway-custom-toolbar">
                <span class="gateway-field-hint">{{ $t('m1301') }}</span>
                <button type="button" class="btn-sample-load" @click="loadSampleCustomConfig">
                  <i class="fa-solid fa-wand-magic-sparkles"></i> {{ $t('m1302') }}
                </button>
              </div>

              <div class="form-row" style="display: flex; gap: 12px;">
                <div class="form-group" style="width: 120px;">
                  <label class="form-label">{{ $t('m1303') }}</label>
                  <select v-model="form.customHttpMethod" class="form-control-styled">
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                  </select>
                </div>
                <div class="form-group" style="flex: 1;">
                  <label class="form-label">{{ $t('m1304') }}</label>
                  <input v-model="form.baseUrl" class="form-control-styled" placeholder="http://..." required>
                </div>
              </div>

              <div class="form-row" style="display: flex; gap: 12px;">
                <div class="form-group" style="flex: 1;">
                  <label class="form-label">{{ $t('m1305') }}</label>
                  <input v-model="form.defaultModel" class="form-control-styled" :placeholder="$t('m1306')" required>
                </div>
                <div class="form-group" style="width: 140px;">
                  <label class="form-label">{{ $t('m1307') }}</label>
                  <input v-model.number="form.timeoutMs" type="number" class="form-control-styled" placeholder="30000">
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">{{ $t('m1308') }}</label>
                <textarea v-model="form.customHeaders" class="form-control-styled code-textarea" rows="2" placeholder='{"Content-Type": "application/json;charset=utf-8"}'></textarea>
              </div>

              <div class="form-group">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <label class="form-label" style="margin: 0;">{{ $t('m1309') }}</label>
                  <span class="gateway-var-tag">{{ $t('m1310') }} <code>&#123;&#123;prompt&#125;&#125;</code></span>
                </div>
                <textarea v-model="form.customBodyTemplate" class="form-control-styled code-textarea" rows="5" placeholder='{\n  "prompt": "{{prompt}}"\n}' required></textarea>
              </div>

              <div class="form-row" style="display: flex; gap: 12px;">
                <div class="form-group" style="width: 120px;">
                  <label class="form-label">{{ $t('m1311') }}</label>
                  <input v-model.number="form.customSuccessCode" type="number" class="form-control-styled" placeholder="200" required>
                </div>
                <div class="form-group" style="flex: 1;">
                  <label class="form-label">{{ $t('m1312') }}</label>
                  <input v-model="form.customResultPath" class="form-control-styled" :placeholder="$t('m1313')" required>
                </div>
                <div class="form-group" style="width: 130px;">
                  <label class="form-label">{{ $t('m1314') }}</label>
                  <input v-model="form.customErrorMessagePath" class="form-control-styled" :placeholder="$t('m1315')" required>
                </div>
              </div>
            </template>
            </section>

            <!-- 右栏：能力与高级设置 -->
            <section class="gw-col">
            <div class="gw-col-title">{{ $t('m1316') }}</div>
            <template v-if="form.protocol !== 'CUSTOM_HTTP'">
              <label class="gateway-enable-row" style="margin-top: 10px; margin-bottom: 2px;">
                <input v-model="form.openAiWebSearch" type="checkbox">
                <span>{{ $t('m1317') }}</span>
              </label>
              <!-- 没勾时一行简要说明；勾选后展开完整的费用与限制提醒 -->
              <p v-if="!form.openAiWebSearch" class="gateway-field-hint" style="margin: 0 0 6px 24px;">
                {{ $t('m1318') }}
              </p>
              <p v-else class="gateway-field-hint gateway-websearch-warn" style="margin: 0 0 6px 24px;">
                {{ $t('m1319') }}<b>{{ $t('m1320') }}</b>{{ $t('m1321') }}
              </p>

              <label class="gateway-enable-row" style="margin-top: 4px; margin-bottom: 2px;">
                <input v-model="form.supportsTools" type="checkbox">
                <span>{{ $t('m1322') }}</span>
              </label>
              <p class="gateway-field-hint" style="margin-top: 0;">
                {{ $t('m1323') }}
              </p>

              <template v-if="form.supportsTools">
                <label class="gateway-enable-row" style="margin-top: 6px; margin-bottom: 2px;">
                  <input v-model="form.supportsToolChoiceRequired" type="checkbox">
                  <span>{{ $t('m1324') }}</span>
                </label>
                <p class="gateway-field-hint" style="margin-top: 0;">
                  {{ $t('m1325') }}
                </p>
              </template>

              <div class="form-group" style="margin-top: 10px;">
                <label class="form-label">{{ $t('m1326') }}</label>
                <select v-model="form.modelSizeTier" class="form-control-styled">
                  <option value="STANDARD_7B_PLUS">{{ $t('m1327') }}</option>
                  <option value="SMALL_UNDER_7B">{{ $t('m1328') }}</option>
                </select>
                <p class="gateway-field-hint">{{ $t('m1329') }}</p>
              </div>
            </template>

            <div class="form-group" style="margin-top: 10px;">
              <label class="form-label">{{ $t('m1330') }}</label>
              <input v-model.number="form.contextWindow" type="number" min="0" step="1024" class="form-control-styled" :placeholder="$t('m1331')">
              <p class="gateway-field-hint">
                {{ $t('m1332') }}
              </p>
            </div>

            <label class="gateway-enable-row">
              <input v-model="form.enabled" type="checkbox">
              <span>{{ $t('m1333') }}</span>
            </label>
            </section>
            </div>
          </div>
          <div class="modal-footer gw-modal-footer">
            <!-- 测试结果固定在底部，不用滚动就能看到 -->
            <div v-if="testResult" class="gateway-test-result gw-test-status" :class="testResult.success ? 'is-ok' : 'is-fail'" :title="testResult.message">
              <i :class="testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation'"></i>
              <span>{{ testResult.message }}</span>
            </div>
            <span v-else class="gw-test-status gw-test-idle">{{ $t('m1334') }}</span>
            <button type="button" class="btn-secondary" @click="modalOpen = false">{{ $t('m0175') }}</button>
            <button
              type="button"
              class="btn-secondary gateway-test-btn"
              :class="{
                'test-btn-success': testResult && testResult.success,
                'test-btn-fail': testResult && !testResult.success
              }"
              :disabled="testing"
              :title="testResult ? (testResult.success ? $t('m1335') : $t('m1336')) : $t('m1337')"
              @click="testInModal"
            >
              <i :class="testing ? 'fa-solid fa-spinner fa-spin' : (testResult ? (testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark') : 'fa-solid fa-plug-circle-check')"></i>
              <span>{{ testing ? $t('m1116') : (testResult ? $t('m1338') : $t('m1119')) }}</span>
            </button>
            <button type="submit" class="btn-create-agent" :disabled="saving">{{ saving ? $t('m0524') : $t('m0382') }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 能力检测：上次结果 + 重新检测 -->
    <div class="modal-backdrop" :class="{ open: !!capTarget }" @click.self="capTarget = null">
      <div v-if="capTarget" class="modal-dialog gw-cap-modal" role="dialog" aria-modal="true" aria-labelledby="gw-cap-title">
        <div class="modal-header">
          <h3 id="gw-cap-title"><i class="fa-solid fa-stethoscope"></i> {{ $t('m1339') }} {{ capTarget.name }}</h3>
          <button type="button" class="btn-modal-close" :aria-label="$t('m0381')" @click="capTarget = null"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body gw-cap-body">
          <section>
            <div class="gw-cap-head">
              <strong>{{ $t('m1340') }}</strong>
              <span v-if="capResult">{{ capResult.model }} · {{ capResult.at }}</span>
            </div>
            <p v-if="capResult && capTarget.capabilityStale" class="gw-cap-stale">
              <i class="fa-solid fa-triangle-exclamation"></i> {{ $t('m1341') }}
            </p>
            <ul v-if="capResult" class="gw-cap-list">
              <li v-for="it in capResult.items" :key="it.key" :class="it.ok ? 'ok' : 'no'">
                <i class="fa-solid" :class="it.ok ? 'fa-circle-check' : 'fa-circle-xmark'" aria-hidden="true"></i>
                <div>
                  <b>{{ it.label }}<em>{{ it.ok ? $t('m0321') : $t('m0322') }}</em></b>
                  <span>{{ it.detail }}</span>
                </div>
              </li>
            </ul>
            <p v-else class="gw-cap-empty">{{ $t('m1342') }}</p>
          </section>
          <section class="gw-cap-run">
            <div>
              <strong>{{ capResult ? $t('m1343') : $t('m1344') }}</strong>
              <span>{{ $t('m1345') }}</span>
            </div>
            <button type="button" class="btn-create-agent" :disabled="!!checking" @click="checkCapability(capTarget)">
              <i class="fa-solid" :class="checking === capTarget.id ? 'fa-spinner fa-spin' : 'fa-play'"></i>
              <span>{{ checking === capTarget.id ? $t('m1346') : (checking ? $t('m1347') : (capResult ? $t('m1343') : $t('m1344'))) }}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../../i18n'
import { confirmDialog } from '../../composables/useConfirm'
import { findAssistantResource, fillAssistantDraft, spotlightElement } from '../../composables/useAssistantUiBridge'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../../api/http'
import { useToast } from '../../composables/useToast'
import { useClientPagination } from '../../composables/useClientPagination'
import { useKeywordFilter } from '../../composables/useKeywordFilter'
import GatewayPagination from './GatewayPagination.vue'
import GatewayUsageDefaults from './GatewayUsageDefaults.vue'
import logoDeepseek from '../../assets/vendors/deepseek-color.svg'
import logoQwen from '../../assets/vendors/qwen-color.svg'
import logoHunyuan from '../../assets/vendors/hunyuan-color.svg'
import logoZhipu from '../../assets/vendors/zhipu-color.svg'
import logoDoubao from '../../assets/vendors/doubao-color.svg'
import logoCustomHttp from '../../assets/vendors/custom-http-color.svg'
import logoCustomOpenAi from '../../assets/vendors/custom-openai-color.svg'
import logoCustom from '../../assets/vendors/custom-color.svg'

const emit = defineEmits(['status'])
const { showToast } = useToast()

// ==========================================
// 模型通道与路由策略：数据
// ==========================================
const overview = ref({ providers: [], policy: {}, configuredCount: 0, enabledCount: 0, readyCount: 0 })
const catalog = ref([])
const modalOpen = ref(false)
const saving = ref(false)
const savingPolicy = ref(false)
const probing = ref('')
const toggling = ref('')
const testing = ref(false)
const testResult = ref(null)
const fetchedModels = ref([])
const routingDraft = ref(null)
const policy = reactive({
  defaultProviderId: '',
  fallbackProviderId: '',
  failoverEnabled: true,
  timeoutMs: 30000,
  maxRetries: 1,
  assistantProviderId: '',
  assistantModel: ''
})
const form = reactive({
  id: '', vendor: 'CUSTOM', protocol: 'OPENAI', name: '', baseUrl: '', apiKey: '', apiKeyMasked: '',
  defaultModel: '', models: '', timeoutMs: 30000, remark: '', enabled: false, configured: false,
  supportsTools: false, supportsToolChoiceRequired: false, modelSizeTier: 'STANDARD_7B_PLUS', contextWindow: '',
  visionModels: '',
  openAiHeaders: '',
  openAiWebSearch: false,
  customHttpMethod: 'POST',
  customHeaders: '{\n  "Content-Type": "application/json;charset=utf-8"\n}',
  customBodyTemplate: '{\n  "prompt": "{{prompt}}"\n}',
  customSuccessCode: 200,
  customResultPath: 'data.result',
  customErrorCodePath: 'code',
  customErrorMessagePath: 'msg'
})

const providers = computed(() => overview.value.providers || [])
// 列表搜索：名称、厂商、协议、默认模型与可用模型、接口地址、状态
const { keyword: llmKeyword, filtered: filteredProviders, searching: llmSearching } = useKeywordFilter(providers, p => [
  p.name,
  p.vendor,
  vendorLabel(p.vendor),
  p.protocol === 'CUSTOM_HTTP' ? t('m1249') : (p.vendor === 'CUSTOM' ? t('m1250') : ''),
  p.defaultModel,
  ...(p.modelList || []),
  p.baseUrl,
  statusLabel(p)
])
const {
  page: llmPage,
  pageSize: llmPageSize,
  sizeOptions: llmSizeOptions,
  total: llmTotal,
  totalPages: llmTotalPages,
  pagedItems: pagedProviders
} = useClientPagination(filteredProviders, { storageKey: 'gatewayLlmPageSize', defaultSize: 10 })
// 换关键词时回到第一页
watch(llmKeyword, () => { llmPage.value = 1 })
const savedDefaultProviderId = computed(() => {
  const id = overview.value.policy?.defaultProviderId
  return providers.value.find(p => p.id === id && p.enabled && p.configured)?.id
})
const savedFallbackProviderId = computed(() => {
  const savedPolicy = overview.value.policy
  const id = savedPolicy?.fallbackProviderId
  if (!savedPolicy?.failoverEnabled || id === savedDefaultProviderId.value) return
  return providers.value.find(p => p.id === id && p.enabled && p.configured)?.id
})
const readyProviders = computed(() =>
  providers.value.filter((p) => p.enabled && p.configured && p.lastProbeStatus === 'SUCCESS')
)
const defaultName = computed(() => {
  const found = readyProviders.value.find((p) => p.id === policy.defaultProviderId)
  return found ? found.name : (readyProviders.value[0]?.name || t('m0740'))
})
// 顶部概览：按已保存的路由策略显示（编辑中未保存的下拉选择不算）
const savedFallbackName = computed(() =>
  providers.value.find(p => p.id === savedFallbackProviderId.value)?.name || '')
const savedAssistantName = computed(() => {
  const id = overview.value.policy?.assistantProviderId
  return id ? (providers.value.find(p => p.id === id)?.name || '') : ''
})
// 路由策略下拉有没有改动（还没保存）
const policyDirty = computed(() => {
  const saved = overview.value.policy || {}
  return (policy.defaultProviderId || '') !== (saved.defaultProviderId || '')
    || (policy.fallbackProviderId || '') !== (saved.fallbackProviderId || '')
    || (policy.assistantProviderId || '') !== (saved.assistantProviderId || '')
    || (policy.assistantModel || '') !== (saved.assistantModel || '')
    || !!policy.failoverEnabled !== !!saved.failoverEnabled
})
const suggestionModels = computed(() => {
  const preset = catalog.value.find((item) => item.vendor === form.vendor)
  return preset?.models || []
})
const modelOptions = computed(() => fetchedModels.value.length ? fetchedModels.value : suggestionModels.value)

function vendorLogo(item) {
  if (!item) return logoCustom
  if (typeof item === 'string') {
    return {
      DEEPSEEK: logoDeepseek,
      QIANWEN: logoQwen,
      TENCENT: logoHunyuan,
      BYTEDANCE: logoDoubao,
      ZHIPU: logoZhipu,
      CUSTOM: logoCustom
    }[item] || logoCustom
  }
  if (item.vendor === 'CUSTOM') {
    return item.protocol === 'CUSTOM_HTTP' ? logoCustomHttp : logoCustomOpenAi
  }
  return {
    DEEPSEEK: logoDeepseek,
    QIANWEN: logoQwen,
    TENCENT: logoHunyuan,
    BYTEDANCE: logoDoubao,
    ZHIPU: logoZhipu
  }[item.vendor] || logoCustom
}

function vendorLabel(vendor) {
  return {
    DEEPSEEK: 'DeepSeek',
    QIANWEN: t('m1348'),
    TENCENT: t('m1349'),
    BYTEDANCE: t('m1350'),
    ZHIPU: t('m1351'),
    CUSTOM: t('m1352')
  }[vendor] || vendor
}

function statusLabel(p) {
  if (!p.configured) return t('m1264')
  if (!p.enabled) return t('m0185')
  if (p.lastProbeStatus === 'FAILED') return t('m1353')
  if (p.lastProbeStatus === 'SUCCESS') return t('m1088')
  return t('m1354')
}

function statusClass(p) {
  if (!p.configured) return 'badge-warning'
  if (!p.enabled) return 'badge-danger'
  if (p.lastProbeStatus === 'FAILED') return 'badge-danger'
  return 'badge-success'
}

// ==========================================
// 模型通道：加载、增改删、测试与路由策略保存
// ==========================================
const evalComparisons = ref([])

function channelEval(p) {
  if (!p || !evalComparisons.value.length) return null
  return evalComparisons.value.find(c => (c.channelId && c.channelId === p.id) || (c.channelName && c.channelName === p.name)) || null
}

function channelEvalTitle(ev) {
  if (!ev) return ''
  const warns = ev.belowThresholdCategories || []
  if (warns.length) {
    return t('m1355', { p0: ev.passRate, p1: warns.join('、') })
  }
  return t('m1356', { p0: ev.passRate, p1: ev.model || '-' })
}

const usageReloadKey = ref(0)
const usageIssues = ref(0)
// 页签：模型通道 / 路由与默认模型，记住上次停留的页签
const llmTab = ref(localStorage.getItem('gatewayLlmTab') === 'routing' ? 'routing' : 'channels')
watch(llmTab, v => localStorage.setItem('gatewayLlmTab', v))

function resetPolicy() {
  const p = overview.value.policy || {}
  policy.defaultProviderId = p.defaultProviderId || ''
  policy.fallbackProviderId = p.fallbackProviderId || ''
  policy.failoverEnabled = p.failoverEnabled !== false
  ensureDefaultProvider()
}

async function load() {
  const [ov, cat, cmp] = await Promise.all([
    http.get('/api/model-gateway'),
    http.get('/api/model-gateway/catalog'),
    http.get('/api/assistant/evals/compare').catch(() => null)
  ])
  if (cmp && cmp.success && Array.isArray(cmp.data)) {
    evalComparisons.value = cmp.data
  }
  if (ov.success) {
    overview.value = ov.data || {}
    usageReloadKey.value++
    const p = ov.data?.policy || {}
    if (!routingDraft.value) {
      policy.defaultProviderId = p.defaultProviderId || ''
      policy.fallbackProviderId = p.fallbackProviderId || ''
      policy.failoverEnabled = p.failoverEnabled !== false
      policy.timeoutMs = p.timeoutMs || 30000
      policy.maxRetries = p.maxRetries == null ? 1 : p.maxRetries
      policy.assistantProviderId = p.assistantProviderId || ''
      policy.assistantModel = p.assistantModel || ''
      ensureDefaultProvider()
    }
  }
  if (cat.success) catalog.value = cat.data || []
}

function ensureDefaultProvider() {
  const ready = readyProviders.value
  if (!ready.length) {
    policy.defaultProviderId = ''
    return
  }
  if (!ready.some((p) => p.id === policy.defaultProviderId)) {
    policy.defaultProviderId = ready[0].id
  }
}

function formatWindow(tokens) {
  if (tokens >= 1024 && tokens % 1024 === 0) return `${tokens / 1024}K`
  return String(tokens)
}

function openCreate() {
  const preset = catalog.value.find((item) => item.vendor === 'CUSTOM') || {}
  Object.assign(form, {
    id: '', vendor: 'CUSTOM', protocol: 'OPENAI', name: '自定义通道',
    baseUrl: preset.baseUrl || 'https://api.openai.com/v1',
    apiKey: '', apiKeyMasked: '', defaultModel: preset.defaultModel || '',
    models: (preset.models || []).join(', '),
    timeoutMs: 30000, remark: '', enabled: true, configured: false,
    supportsTools: false, supportsToolChoiceRequired: false, modelSizeTier: 'STANDARD_7B_PLUS', contextWindow: '',
    visionModels: '',
    openAiHeaders: '',
    openAiWebSearch: false,
    customHttpMethod: 'POST',
    customHeaders: '{\n  "Content-Type": "application/json;charset=utf-8"\n}',
    customBodyTemplate: '{\n  "prompt": "{{prompt}}"\n}',
    customSuccessCode: 200,
    customResultPath: 'data.result',
    customErrorCodePath: 'code',
    customErrorMessagePath: 'msg'
  })
  testResult.value = null
  fetchedModels.value = []
  modalOpen.value = true
}

function openEdit(provider) {
  let customCfg = {}
  if (provider.customConfig) {
    try {
      customCfg = JSON.parse(provider.customConfig)
    } catch (e) {
      console.warn('Failed to parse customConfig JSON:', e)
    }
  }
  const openAiHdrs = (provider.protocol !== 'CUSTOM_HTTP' && customCfg.headers)
    ? JSON.stringify(customCfg.headers, null, 2)
    : ''

  Object.assign(form, {
    id: provider.id,
    vendor: provider.vendor,
    protocol: provider.protocol || 'OPENAI',
    name: provider.name,
    baseUrl: provider.baseUrl,
    apiKey: '',
    apiKeyMasked: provider.apiKeyMasked || '',
    defaultModel: provider.defaultModel || '',
    models: provider.models || '',
    timeoutMs: provider.timeoutMs || 30000,
    remark: provider.remark || '',
    enabled: provider.enabled,
    configured: provider.configured,
    supportsTools: !!provider.supportsTools,
    supportsToolChoiceRequired: provider.supportsToolChoiceRequired != null
      ? !!provider.supportsToolChoiceRequired
      : (provider.protocol !== 'OLLAMA' && provider.protocol !== 'CUSTOM_HTTP'),
    modelSizeTier: provider.modelSizeTier || (provider.protocol === 'OLLAMA' ? 'SMALL_UNDER_7B' : 'STANDARD_7B_PLUS'),
    contextWindow: provider.contextWindow || '',
    openAiHeaders: openAiHdrs,
    openAiWebSearch: !!(customCfg.webSearch || customCfg.enable_search),
    customHttpMethod: customCfg.httpMethod || 'POST',
    customHeaders: customCfg.headers ? JSON.stringify(customCfg.headers, null, 2) : '{\n  "Content-Type": "application/json;charset=utf-8"\n}',
    customBodyTemplate: customCfg.bodyTemplate || '{\n  "prompt": "{{prompt}}"\n}',
    customSuccessCode: customCfg.successCode != null ? customCfg.successCode : 200,
    customResultPath: customCfg.resultPath || 'data.result',
    customErrorCodePath: customCfg.errorCodePath || 'code',
    customErrorMessagePath: customCfg.errorMessagePath || 'msg'
  })
  if (provider.lastProbeStatus === 'SUCCESS') {
    testResult.value = { success: true, message: provider.lastProbeMessage || t('m1124') }
  } else if (provider.lastProbeStatus === 'FAILED') {
    testResult.value = { success: false, message: provider.lastProbeMessage || t('m1125') }
  } else {
    testResult.value = null
  }
  fetchedModels.value = provider.modelList || []
  modalOpen.value = true
}

function loadSampleOpenAiHeaders() {
  if (form.name === '自定义通道' || !form.name) {
    form.name = t('m1358')
  }
  form.baseUrl = 'https://your-gateway.example.com/v1'
  form.openAiHeaders = JSON.stringify({
    "app_id": "your-app-id",
    "device_mac": "your-device-mac"
  }, null, 2)
  form.defaultModel = 'deepseek-flash'
  form.apiKey = ''
  form.openAiWebSearch = true
  showToast(t('m1359'), 'info', 2000)
}

function loadSampleCustomConfig() {
  if (form.name === '自定义通道' || !form.name) {
    form.name = t('m1360')
  }
  form.baseUrl = 'https://your-gateway.example.com/api/chat'
  form.customHttpMethod = 'POST'
  form.customHeaders = '{\n  "Content-Type": "application/json;charset=utf-8"\n}'
  form.customBodyTemplate = JSON.stringify({
    appId: "your-app-id",
    deviceMac: "your-device-mac",
    prompt: "{{prompt}}"
  }, null, 2)
  form.customSuccessCode = 200
  form.customResultPath = 'data.result'
  form.customErrorCodePath = 'code'
  form.customErrorMessagePath = 'msg'
  form.defaultModel = 'customer-llm'
  showToast(t('m1361'), 'info', 2000)
}

async function saveProvider() {
  if (saving.value) return
  if (form.protocol === 'CUSTOM_HTTP') {
    if (!form.baseUrl.trim()) {
      showToast(t('m1362'), 'error')
      return
    }
    if (!form.defaultModel.trim()) {
      showToast(t('m1363'), 'error')
      return
    }
    let headersObj = {}
    if (form.customHeaders && form.customHeaders.trim()) {
      try {
        headersObj = JSON.parse(form.customHeaders)
      } catch (e) {
        showToast(t('m1364'), 'error')
        return
      }
    }
    if (form.customBodyTemplate && form.customBodyTemplate.trim()) {
      try {
        JSON.parse(form.customBodyTemplate)
      } catch (e) {
        showToast(t('m1365'), 'error')
        return
      }
    }
    saving.value = true
    const customConfigObj = {
      endpointUrl: form.baseUrl.trim(),
      httpMethod: form.customHttpMethod || 'POST',
      headers: headersObj,
      bodyTemplate: form.customBodyTemplate,
      successCode: Number(form.customSuccessCode) || 200,
      resultPath: form.customResultPath.trim() || 'data.result',
      errorCodePath: form.customErrorCodePath.trim() || 'code',
      errorMessagePath: form.customErrorMessagePath.trim() || 'msg',
      modelName: form.defaultModel.trim() || 'custom-model'
    }
    const payload = {
      vendor: form.vendor,
      protocol: 'CUSTOM_HTTP',
      customConfig: JSON.stringify(customConfigObj, null, 2),
      name: form.name.trim(),
      baseUrl: form.baseUrl.trim(),
      defaultModel: form.defaultModel.trim(),
      models: form.defaultModel.trim(),
      timeoutMs: form.timeoutMs,
      contextWindow: Number(form.contextWindow) || 0,
      remark: form.remark.trim(),
      enabled: form.enabled
    }
    const res = form.id
      ? await http.put(`/api/model-gateway/providers/${form.id}`, payload)
      : await http.post('/api/model-gateway/providers', payload)
    saving.value = false
    if (res.success) {
      showToast(res.message || t('m1366'), 'success')
      modalOpen.value = false
      await load()
    } else {
      showToast(res.message || t('m0181'), 'error')
    }
    return
  }

  // OpenAI 兼容
  saving.value = true
  let headersObj = {}
  if (form.openAiHeaders && form.openAiHeaders.trim()) {
    try {
      headersObj = JSON.parse(form.openAiHeaders)
    } catch (e) {
      showToast(t('m1367'), 'error')
      saving.value = false
      return
    }
  }

  const customConfigObj = {
    headers: headersObj,
    webSearch: !!form.openAiWebSearch
  }

  const payload = {
    vendor: form.vendor,
    protocol: form.protocol,
    customConfig: JSON.stringify(customConfigObj, null, 2),
    name: form.name.trim(),
    baseUrl: form.baseUrl.trim(),
    apiKey: form.apiKey.trim(),
    defaultModel: form.defaultModel.trim(),
    models: form.models.trim(),
    timeoutMs: form.timeoutMs,
    supportsTools: !!form.supportsTools,
    supportsToolChoiceRequired: !!form.supportsTools && !!form.supportsToolChoiceRequired,
    modelSizeTier: form.modelSizeTier || (form.protocol === 'OLLAMA' ? 'SMALL_UNDER_7B' : 'STANDARD_7B_PLUS'),
    contextWindow: Number(form.contextWindow) || 0,
    remark: form.remark.trim(),
    enabled: form.enabled
  }

  const res = form.id
    ? await http.put(`/api/model-gateway/providers/${form.id}`, payload)
    : await http.post('/api/model-gateway/providers', payload)
  saving.value = false
  if (res.success) {
    showToast(res.message || t('m1366'), 'success')
    modalOpen.value = false
    await load()
  } else {
    showToast(res.message || t('m0181'), 'error')
  }
}

async function testInModal() {
  testing.value = true
  testResult.value = null
  let headersObj = {}
  if (form.protocol === 'CUSTOM_HTTP') {
    if (form.customHeaders && form.customHeaders.trim()) {
      try {
        headersObj = JSON.parse(form.customHeaders)
      } catch (e) {
        testResult.value = { success: false, message: t('m1368') }
        testing.value = false
        return
      }
    }
  } else if (form.openAiHeaders && form.openAiHeaders.trim()) {
    try {
      headersObj = JSON.parse(form.openAiHeaders)
    } catch (e) {
      testResult.value = { success: false, message: t('m1368') }
      testing.value = false
      return
    }
  }

  const payload = {
    // 编辑已有通道且没重新填 Key 时，后端按通道 ID 取已保存的密钥
    providerId: form.id || undefined,
    vendor: form.vendor,
    protocol: form.protocol,
    baseUrl: form.baseUrl.trim(),
    apiKey: form.apiKey.trim(),
    apiKeyMasked: form.apiKeyMasked,
    model: form.defaultModel.trim(),
    defaultModel: form.defaultModel.trim(),
    timeoutMs: form.timeoutMs,
    customConfig: form.protocol === 'CUSTOM_HTTP'
      ? JSON.stringify({
          endpointUrl: form.baseUrl.trim(),
          httpMethod: form.customHttpMethod || 'POST',
          headers: headersObj,
          bodyTemplate: form.customBodyTemplate,
          successCode: Number(form.customSuccessCode) || 200,
          resultPath: form.customResultPath.trim() || 'data.result',
          errorCodePath: form.customErrorCodePath.trim() || 'code',
          errorMessagePath: form.customErrorMessagePath.trim() || 'msg',
          modelName: form.defaultModel.trim() || 'custom-model'
        })
      : JSON.stringify({ headers: headersObj, webSearch: !!form.openAiWebSearch })
  }

  const res = await http.post('/api/model-gateway/probe', payload)
  testing.value = false
  if (res.success && res.data) {
    testResult.value = res.data
    if (res.data.discoveredModels && res.data.discoveredModels.length) {
      fetchedModels.value = res.data.discoveredModels
    }
  } else {
    testResult.value = { success: false, message: res.message || t('m1118') }
  }
}

const checking = ref('')
const capTarget = ref(null)
const capResult = computed(() => {
  const raw = capTarget.value?.capabilityProbe
  if (!raw) return null
  try {
    const d = JSON.parse(raw)
    return { model: d.model || '', at: (d.at || '').replace('T', ' '), items: d.items || [] }
  } catch {
    return null
  }
})
watch(capTarget, (value, _, onCleanup) => {
  if (!value) return
  const onKey = (e) => { if (e.key === 'Escape') capTarget.value = null }
  window.addEventListener('keydown', onKey)
  onCleanup(() => window.removeEventListener('keydown', onKey))
})
async function checkCapability(p) {
  checking.value = p.id
  try {
    const res = await http.post(`/api/model-gateway/providers/${p.id}/capability`)
    if (!res.success) {
      showToast(res.message || t('m1369'), 'error')
      return
    }
    Object.assign(p, res.data)
    showToast(t('m1370'), 'success')
  } finally {
    checking.value = ''
  }
}

async function probe(p) {
  probing.value = p.id
  const res = await http.post(`/api/model-gateway/providers/${p.id}/probe`)
  probing.value = ''
  if (res.success) {
    showToast(res.message || t('m1371'), 'success')
  } else {
    showToast(res.message || t('m1353'), 'error')
  }
  await load()
}

async function toggle(p, enabled) {
  toggling.value = p.id
  const res = await http.patch(`/api/model-gateway/providers/${p.id}/enabled`, { enabled })
  toggling.value = ''
  if (res.success) {
    p.enabled = enabled
    showToast(t('m1372', { p0: p.name, p1: enabled ? t('m0187') : t('m1373') }), 'success')
    await load()
  } else {
    showToast(res.message || t('m1374'), 'error')
  }
}

async function removeCustom(p) {
  if (!await confirmDialog(t('m1375', { p0: p.name }))) return
  const res = await http.delete(`/api/model-gateway/providers/${p.id}`)
  if (res.success) {
    showToast(t('m1376'), 'success')
    await load()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

function cancelRoutingDraft() {
  Object.assign(policy, routingDraft.value)
  routingDraft.value = null
}

async function savePolicy() {
  if (savingPolicy.value) return
  savingPolicy.value = true
  const res = await http.put('/api/model-gateway/policy', policy)
  savingPolicy.value = false
  if (res.success) {
    routingDraft.value = null
    showToast(t('m1377'), 'success')
    await load()
  } else {
    showToast(res.message || t('m1378'), 'error')
  }
}

// ==========================================
// 刷新与状态上报（侧边栏子菜单的状态点）
// ==========================================
const loading = ref(false)

async function refresh() {
  loading.value = true
  try {
    await load()
  } catch (err) {
    console.error('刷新失败:', err)
  } finally {
    loading.value = false
  }
}

const status = computed(() => {
  const ready = overview.value.readyCount || 0
  return ready > 0
    ? { state: 'ok', text: ready + t('m1379') }
    : { state: 'warn', text: t('m1380') }
})

watch(status, (value) => emit('status', value), { immediate: true })

async function applyAssistantUiEffect(effect) {
  if (modalOpen.value || savingPolicy.value || routingDraft.value) return false
  if (effect.operation === 'gateway_routing') {
    const draft = { ...policy }
    fillAssistantDraft(draft, effect.formData, ['defaultProviderId', 'fallbackProviderId', 'failoverEnabled'])
    for (const id of [draft.defaultProviderId, draft.fallbackProviderId]) {
      if (id && !readyProviders.value.some(provider => String(provider.id) === String(id))) return false
    }
    llmTab.value = 'routing'
    await nextTick()
    const el = spotlightElement('.gateway-policy-bar')
    if (!el) return false
    routingDraft.value = { ...policy }
    Object.assign(policy, draft)
    return true
  }
  await refresh()
  if (effect.operation === 'gateway_create') openCreate()
  else if (effect.operation === 'gateway_edit') {
    const item = findAssistantResource(providers.value, effect.resourceRef)
    if (!item) return false
    openEdit(item)
  } else return false
  fillAssistantDraft(form, effect.formData, ["name", "defaultModel", "timeoutMs"])
  return true
}

defineExpose({ refresh, applyAssistantUiEffect })

onMounted(refresh)
</script>

<style scoped src="../../assets/gateway.css"></style>

<style scoped>
/* 勾选原生联网后提示变成醒目的橙色：会产生供应商费用且不受设备管控限制 */
.gateway-websearch-warn {
  color: #d97706;
  line-height: 1.6;
}

.gateway-channel-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.gateway-route-tag {
  padding: 2px 7px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.4;
  white-space: nowrap;
}

.gateway-route-primary {
  background: #23734d;
  color: #fff;
}

.gateway-route-fallback {
  background: color-mix(in srgb, var(--accent-emerald) 16%, var(--bg-card));
  border-color: color-mix(in srgb, var(--accent-emerald) 38%, var(--bg-card));
  color: color-mix(in srgb, var(--accent-emerald) 60%, var(--text-primary));
}
.modal-dialog.gw-cap-modal { width: min(520px, 92vw); max-width: 520px; }
.gw-cap-body { display: flex; flex-direction: column; gap: 16px; }
.gw-cap-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 10px; }
.gw-cap-head span, .gw-cap-run div span, .gw-cap-list span, .gw-cap-empty { font-size: 12px; color: var(--text-muted); }
.gw-cap-stale { margin: 0 0 10px; font-size: 12px; color: #d97706; }
.gw-cap-list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--border-color); border-radius: 10px; }
.gw-cap-list li { display: flex; gap: 10px; align-items: flex-start; padding: 10px 14px; }
.gw-cap-list li + li { border-top: 1px solid var(--border-color); }
.gw-cap-list li > i { margin-top: 3px; }
.gw-cap-list li > div { flex: 1; min-width: 0; }
.gw-cap-list b { display: flex; justify-content: space-between; font-size: 13px; color: var(--text-primary); }
.gw-cap-list em { font-style: normal; font-weight: 600; font-size: 12px; }
.gw-cap-list span { display: block; margin-top: 2px; overflow-wrap: anywhere; }
.gw-cap-list .ok > i, .gw-cap-list .ok em { color: #059669; }
.gw-cap-list .no > i, .gw-cap-list .no em { color: var(--accent-rose, #e11d48); }
.gw-cap-empty { margin: 0; padding: 18px; text-align: center; border: 1px dashed var(--border-color); border-radius: 10px; }
.gw-cap-run { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-top: 14px; border-top: 1px solid var(--border-color); }
.gw-cap-run div { display: flex; flex-direction: column; gap: 2px; }
.gw-cap-run button { flex-shrink: 0; }
</style>
