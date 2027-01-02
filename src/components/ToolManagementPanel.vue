<template>
  <div class="tools-mgmt-page">
    <div class="tools-mgmt-header">
      <div class="tools-mgmt-heading">
        <h2>{{ $t('m4594') }}</h2>
        <span class="tools-count">{{ allTools.length || pageResult.total || 0 }}</span>
      </div>
      <div class="tools-mgmt-header-right">
        <div class="tools-meta-line">
          <span>{{ $t('m1827') }} {{ enabledCount }}</span>
          <span class="tools-meta-sep"></span>
          <span>{{ $t('m1352') }} {{ customCount }}</span>
          <span class="tools-meta-sep"></span>
          <span :class="bochaReady ? 'ok' : ''">{{ $t('m4595') }} {{ bochaReady ? $t('m4596') : $t('m4597') }}</span>
        </div>
        <button
          v-if="canManage && tab === 'tools'"
          type="button"
          class="btn-create-agent btn-tool-add"
          @click="openCreate"
        >
          <i class="fa-solid fa-plus"></i>
          <span>{{ $t('m4598') }}</span>
        </button>
      </div>
    </div>

    <div v-if="isSuperAdmin" class="tools-tabs">
      <button type="button" class="tools-tab" :class="{ active: tab === 'tools' }" @click="tab = 'tools'">
        <i class="fa-solid fa-toolbox"></i> {{ $t('m4599') }}
      </button>
      <button type="button" class="tools-tab" :class="{ active: tab === 'mcp' }" @click="tab = 'mcp'">
        <i class="fa-solid fa-plug"></i> {{ $t('m2996') }}
        <span v-if="mcpPending" class="tools-tab-badge" :title="$t('m4600')">{{ mcpPending }}</span>
      </button>
    </div>

    <McpServersPanel v-if="isSuperAdmin && tab === 'mcp'" ref="mcpPanelRef" @changed="onMcpChanged" />

    <div v-show="tab === 'tools'">
    <div class="tools-settings-bar">
      <div class="tools-setting-item">
        <label class="tools-setting-label" for="max-tool-rounds">{{ $t('m4601') }}</label>
        <select
          id="max-tool-rounds"
          v-model.number="maxToolRounds"
          class="tools-setting-select"
          :disabled="!isSuperAdmin || savingRounds"
          :title="isSuperAdmin ? '' : $t('m4602')"
          @change="saveMaxToolRounds"
        >
          <option v-for="n in roundOptions" :key="n" :value="n">{{ n }} {{ $t('m2851') }}{{ n === defaultRounds ? $t('m2326') : '' }}</option>
        </select>
        <span class="tools-setting-hint">
          {{ $t('m4603') }}<b>{{ $t('m4604') }}</b>{{ $t('m4605') }}
        </span>
      </div>
      <div v-if="isSuperAdmin" class="tools-setting-item">
        <label class="tools-setting-label" for="share-public-enabled">{{ $t('m4606') }}</label>
        <label class="switch">
          <input id="share-public-enabled" v-model="sharePublicEnabled" type="checkbox" :disabled="savingShare" @change="saveSharePublic">
          <span class="slider-toggle"></span>
        </label>
        <span class="tools-setting-hint">
          {{ $t('m4607') }}
        </span>
      </div>
      <div v-if="isSuperAdmin" class="tools-setting-item">
        <label class="tools-setting-label" for="open-api-trace-enabled">{{ $t('m4608') }}</label>
        <label class="switch">
          <input id="open-api-trace-enabled" v-model="openApiTraceEnabled" type="checkbox" :disabled="savingOpenApiTrace" @change="saveOpenApiTrace">
          <span class="slider-toggle"></span>
        </label>
        <span class="tools-setting-hint">
          {{ $t('m4609') }}
        </span>
      </div>
      <div class="tools-usage-total" :title="$t('m4610')">
        <i class="fa-solid fa-chart-column"></i>
        {{ $t('m4611') }} <b>{{ monthTotalCalls }}</b> {{ $t('m4612') }} <b>¥{{ monthTotalCost }}</b>
      </div>
    </div>

    <div class="tools-mgmt-toolbar">
      <div class="tools-search-box">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input
          v-model="keyword"
          type="search"
          autocomplete="off"
          :placeholder="$t('m4516')"
        >
      </div>
      <div class="tools-filter-pills">
        <button
          v-for="chip in categoryChips"
          :key="chip.id"
          type="button"
          class="btn-filter-pill"
          :class="{ active: category === chip.id }"
          @click="category = chip.id"
        >{{ chip.label }}</button>
      </div>
      <div class="tools-toolbar-end">
        <div class="view-mode-group" :title="$t('m4613')">
          <button type="button" class="btn-view-mode" :class="{ active: viewMode === 'card' }" @click="setViewMode('card')">
            <i class="fa-solid fa-table-cells-large"></i>
          </button>
          <button type="button" class="btn-view-mode" :class="{ active: viewMode === 'list' }" @click="setViewMode('list')">
            <i class="fa-solid fa-list-ul"></i>
          </button>
        </div>
        <button type="button" class="btn-refresh" :disabled="loading" :title="$t('m0006')" @click="reloadAll">
          <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }"></i>
        </button>
      </div>
    </div>

    <div v-if="loading && !tools.length" class="tools-mgmt-empty">
      <i class="fa-solid fa-circle-notch fa-spin"></i>
      <span>{{ $t('m4614') }}</span>
    </div>
    <div v-else-if="!tools.length" class="tools-mgmt-empty">
      <i class="fa-solid fa-toolbox"></i>
      <span>{{ $t('m4615') }}</span>
    </div>
    <div v-else-if="viewMode === 'card'" class="tools-mgmt-grid">
      <article
        v-for="tool in tools" :data-http-tool-id="tool.id"
        :key="tool.id"
        class="tools-mgmt-card"
        :class="{ disabled: !tool.enabled }"
        @click="canManage && openEditor(tool)"
      >
        <div class="tools-mgmt-card-top">
          <ToolGlyph :code="tool.code" :icon="tool.icon" :icon-class="tool.iconClass" :custom-icon="tool.customIcon" />
          <div class="tools-mgmt-card-heading">
            <div class="tools-mgmt-title-row">
              <h4>{{ tool.title }}</h4>
              <span class="tools-prefix-badge">{{ tool.prefix }}</span>
            </div>
            <p class="tools-mgmt-help">{{ tool.help || tool.description }}</p>
          </div>
        </div>
        <div class="tools-mgmt-preview">{{ configPreview(tool) }}</div>
        <button type="button" class="tools-usage-line" :title="$t('m4616')" @click.stop="openUsage(tool)">
          <i class="fa-solid fa-chart-simple"></i>
          <span>{{ $t('m3016') }} <b>{{ usageOf(tool).month }}</b> {{ $t('m0273') }}</span>
          <span class="tools-usage-sep"></span>
          <span>{{ $t('m3735') }} {{ usageOf(tool).today }}</span>
          <template v-if="Number(tool.unitPrice) > 0">
            <span class="tools-usage-sep"></span>
            <span>{{ $t('m4617') }}{{ formatMoney(usageOf(tool).monthCost) }}</span>
          </template>
          <i class="fa-solid fa-chevron-right tools-usage-more"></i>
        </button>
        <div class="tools-mgmt-card-foot">
          <div class="tools-mgmt-tags">
            <span class="tools-cat-tag">{{ categoryLabel(tool.category) }}</span>
            <span v-if="tool.builtin" class="tools-cat-tag muted">{{ $t('m4618') }}</span>
            <span v-if="isBocha(tool)" class="tools-cat-tag" :class="(tool.hasApiKey || tool.hasFallbackKey) ? 'ok' : 'warn'">
              {{ (tool.hasApiKey || tool.hasFallbackKey) ? $t('m4619') : $t('m4620') }}
            </span>
          </div>
          <div class="tools-mgmt-actions" @click.stop>
            <label class="switch" :title="canManage ? (tool.enabled ? $t('m4621') : $t('m4622')) : $t('m4623')">
              <input
                type="checkbox"
                :checked="tool.enabled"
                :disabled="!canManage || toggling === tool.id"
                @change="toggleEnabled(tool, $event.target.checked)"
              >
              <span class="slider-toggle"></span>
            </label>
            <button
              v-if="!tool.builtin"
              type="button"
              class="btn-tool-icon-danger"
              :disabled="!canManage || deleting === tool.id"
              :title="$t('m4624')"
              @click="removeTool(tool)"
            >
              <i class="fa-regular fa-trash-can"></i>
            </button>
            <button
              type="button"
              class="btn-create-agent btn-tool-config"
              :disabled="!canManage"
              @click="openEditor(tool)"
            >
              <i class="fa-solid fa-sliders"></i>
              <span>{{ $t('m1272') }}</span>
            </button>
          </div>
        </div>
      </article>
    </div>
    <div v-else class="table-view-card gateway-table-card">
      <table class="agent-table">
        <thead>
          <tr>
            <th style="min-width: 220px;">{{ $t('m0796') }}</th>
            <th style="min-width: 100px;">{{ $t('m0991') }}</th>
            <th style="min-width: 220px;">{{ $t('m4625') }}</th>
            <th style="min-width: 130px;">{{ $t('m4611') }}</th>
            <th style="min-width: 90px;">{{ $t('m0045') }}</th>
            <th style="min-width: 200px; text-align:right;">{{ $t('m1475') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="tool in tools" :data-http-tool-id="tool.id" :key="tool.id" :class="{ 'row-disabled': !tool.enabled }">
            <td>
              <div class="table-agent-meta">
                <ToolGlyph :code="tool.code" :icon="tool.icon" :icon-class="tool.iconClass" :custom-icon="tool.customIcon" />
                <div>
                  <div class="table-agent-title">{{ tool.title }}</div>
                  <div class="table-agent-code">{{ tool.prefix }} · {{ tool.help }}</div>
                </div>
              </div>
            </td>
            <td>
              <span class="tools-cat-tag">{{ categoryLabel(tool.category) }}</span>
            </td>
            <td>
              <span class="tools-mgmt-preview">{{ configPreview(tool) }}</span>
            </td>
            <td>
              <button type="button" class="tools-usage-link" :title="$t('m4616')" @click="openUsage(tool)">
                {{ usageOf(tool).month }} {{ $t('m0273') }}<template v-if="Number(tool.unitPrice) > 0"> · ¥{{ formatMoney(usageOf(tool).monthCost) }}</template>
              </button>
            </td>
            <td>
              <div class="badge-status" :class="tool.enabled ? 'badge-success' : 'badge-warning'">
                <span class="status-dot"></span>
                <span>{{ tool.enabled ? $t('m1827') : $t('m0185') }}</span>
              </div>
            </td>
            <td style="text-align:right;">
              <div class="agent-actions" style="justify-content:flex-end;">
                <label class="switch" :title="canManage ? (tool.enabled ? $t('m1373') : $t('m0187')) : $t('m4623')">
                  <input
                    type="checkbox"
                    :checked="tool.enabled"
                    :disabled="!canManage || toggling === tool.id"
                    @change="toggleEnabled(tool, $event.target.checked)"
                  >
                  <span class="slider-toggle"></span>
                </label>
                <button
                  v-if="!tool.builtin"
                  type="button"
                  class="btn-tool-icon-danger"
                  :disabled="!canManage || deleting === tool.id"
                  :title="$t('m0327')"
                  @click="removeTool(tool)"
                >
                  <i class="fa-regular fa-trash-can"></i>
                </button>
                <button
                  type="button"
                  class="btn-create-agent btn-tool-config"
                  :disabled="!canManage"
                  @click="openEditor(tool)"
                >
                  <i class="fa-solid fa-sliders"></i>
                  <span>{{ $t('m1272') }}</span>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <GatewayPagination
      :page="page"
      :page-size="pageSize"
      :total="pageResult.total || 0"
      :total-pages="totalPages"
      :size-options="TOOL_PAGE_SIZES"
      :unit="$t('m3004')"
      @update:page="goPage"
      @update:page-size="setPageSize"
    />
    </div>

    <div v-if="usageOpen" class="tool-modal-backdrop" @click.self="usageOpen = false">
      <div class="tool-modal-dialog tools-usage-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <ToolGlyph :code="usageTool?.code" :icon="usageTool?.icon" :icon-class="usageTool?.iconClass" :custom-icon="usageTool?.customIcon" />
            <span>{{ $t('m4626') }} {{ usageTool?.title }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="usageOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <div v-if="usageLoading" class="tools-mgmt-empty"><i class="fa-solid fa-circle-notch fa-spin"></i><span>{{ $t('m0597') }}</span></div>
          <template v-else-if="usageDetail">
            <div class="usage-stat-grid">
              <div class="usage-stat"><span>{{ $t('m3735') }}</span><b>{{ usageDetail.today }}</b></div>
              <div class="usage-stat"><span>{{ $t('m3016') }}</span><b>{{ usageDetail.month }}</b></div>
              <div class="usage-stat"><span>{{ $t('m4627') }}</span><b>{{ usageDetail.total }}</b></div>
              <div class="usage-stat"><span>{{ $t('m4628') }}</span><b>{{ formatRate(usageDetail.monthSuccessRate) }}</b></div>
              <div class="usage-stat"><span>{{ $t('m2480') }}</span><b>{{ usageDetail.monthAvgLatencyMs == null ? '—' : usageDetail.monthAvgLatencyMs + ' ms' }}</b></div>
              <div class="usage-stat">
                <span>{{ $t('m4629') }}</span>
                <b>¥{{ formatMoney(usageDetail.monthCost) }}</b>
                <small>{{ $t('m4630') }} {{ Number(usageDetail.unitPrice) > 0 ? '¥' + Number(usageDetail.unitPrice) + $t('m4631') : $t('m1072') }}</small>
              </div>
            </div>

            <div class="usage-section-title">{{ $t('m4632') }}</div>
            <div class="usage-bars">
              <div v-for="d in usageDetail.daily" :key="d.date" class="usage-bar-col" :title="$t('m4633', { p0: d.date, p1: d.calls })">
                <div class="usage-bar-track">
                  <div class="usage-bar-fill" :style="{ height: barHeight(d.calls) }"></div>
                </div>
                <span class="usage-bar-label">{{ d.date.slice(5) }}</span>
              </div>
            </div>

            <div class="usage-section-title">{{ $t('m4634') }}</div>
            <div v-if="!usageDetail.byAgent.length" class="usage-empty">{{ $t('m4635') }}</div>
            <table v-else class="usage-agent-table">
              <thead><tr><th>{{ $t('m0251') }}</th><th>{{ $t('m0272') }}</th><th>{{ $t('m0412') }}</th><th>{{ $t('m4636') }}</th></tr></thead>
              <tbody>
                <tr v-for="row in usageDetail.byAgent" :key="row.agentId">
                  <td>{{ row.agentName }}</td>
                  <td>{{ row.calls }}</td>
                  <td :class="{ 'usage-fail': row.failures > 0 }">{{ row.failures }}</td>
                  <td>¥{{ formatMoney(row.cost) }}</td>
                </tr>
              </tbody>
            </table>
            <p class="usage-note">{{ $t('m4637') }}</p>
          </template>
        </div>
      </div>
    </div>

    <div v-if="editorOpen" class="tool-modal-backdrop" @click.self="editorOpen = false">
      <div class="tool-modal-dialog">
        <div class="tool-modal-header">
          <div class="tool-modal-title">
            <ToolGlyph :code="editing?.code" :icon="editing?.icon || 'fa-solid fa-plug'" :icon-class="editing?.iconClass || 'icon-orange'" :custom-icon="editing?.customIcon" />
            <span>{{ creating ? $t('m4638') : $t('m4639', { p0: editing?.prefix, p1: editing?.title }) }}</span>
          </div>
          <button type="button" class="btn-modal-close" @click="editorOpen = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="tool-modal-body">
          <p class="tools-mgmt-editor-tip">{{ editorTip }}</p>
          <template v-if="creating || isHttp(editing)">
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m0872') }}</span></label>
              <input v-model="form.name" class="tool-form-input" maxlength="40" :placeholder="$t('m4640')">
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4641') }}</span></label>
              <select v-model="form.method" class="tool-form-select">
                <option value="POST">POST</option>
                <option value="GET">GET</option>
              </select>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4642') }}</span></label>
              <input v-model="form.url" class="tool-form-input" placeholder="https://api.example.com/tools/query">
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label">
                <span>{{ $t('m1402') }}</span>
                <span class="label-sub">({{ form.timeoutSeconds }} {{ $t('m3045') }}</span>
              </label>
              <div class="tool-range-row">
                <input v-model.number="form.timeoutSeconds" type="range" min="3" max="30" class="tool-range-slider">
                <input v-model.number="form.timeoutSeconds" type="number" min="3" max="30" class="tool-form-input tool-range-num">
              </div>
            </div>
            <div class="tool-form-group">
              <div class="tool-label-row">
                <label class="tool-form-label">
                  <span>{{ $t('m4643') }}</span>
                  <span v-if="editing?.hasApiKey" class="badge-saved-encrypted">
                    <i class="fa-solid fa-shield-halved"></i> {{ $t('m3775') }}
                  </span>
                  <span v-else class="label-sub">{{ $t('m4644') }}</span>
                </label>
              </div>
              <div class="tool-key-input-row">
                <div class="tool-input-wrapper">
                  <input
                    v-model="form.apiKey"
                    class="tool-form-input tool-key-input"
                    :type="showApiKey ? 'text' : 'password'"
                    autocomplete="new-password"
                    :placeholder="editing?.hasApiKey ? $t('m4645') : $t('m0087')"
                  >
                  <button type="button" class="btn-key-eye" @click="showApiKey = !showApiKey">
                    <i :class="showApiKey ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                  </button>
                </div>
              </div>
              <CredentialTestSelector v-if="!creating" v-model="testSource" :active="activeSource(editing)"
                :choices="testChoices" :testing="testing" :hint="testHint" @test="testConnection" />
              <div
                v-if="testResult"
                class="tool-test-banner"
                :class="testResult.success ? 'test-banner-success' : 'test-banner-error'"
              >
                <div class="test-banner-left">
                  <i :class="testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'"></i>
                  <div class="test-banner-text">
                    <div class="test-banner-msg">{{ testResult.message }}</div>
                  </div>
                </div>
              </div>
            </div>
          </template>
          <template v-else-if="editing.code === 'hot_list'">
            <div class="tool-form-group">
              <label class="tool-form-label" for="hot-list-limit">{{ $t('m4646') }} {{ form.count }} {{ $t('m0562') }}</label>
              <input id="hot-list-limit" v-model.number="form.count" type="range" min="1" max="10" class="tool-range-slider">
            </div>
            <button type="button" class="btn-tool-test" :disabled="testing" @click="testConnection">
              {{ testing ? $t('m0967') : $t('m4647') }}
            </button>
            <div v-if="testResult" class="tool-test-banner" role="status" :class="testResult.success ? 'test-banner-success' : 'test-banner-error'">
              {{ testResult.message }}
            </div>
          </template>
          <template v-else-if="isDeepSeek(editing)">
            <div class="tool-form-group">
              <div class="tool-label-row">
                <label class="tool-form-label">
                  <span>DeepSeek API Key</span>
                  <span v-if="editing.hasApiKey" class="badge-saved-encrypted">
                    <i class="fa-solid fa-shield-halved"></i> {{ $t('m4648') }}
                  </span>
                  <span v-else class="label-sub">{{ $t('m4649') }}</span>
                </label>
              </div>
              <div class="tool-key-input-row">
                <div class="tool-input-wrapper">
                  <input
                    v-model="form.apiKey"
                    class="tool-form-input tool-key-input"
                    :type="showApiKey ? 'text' : 'password'"
                    autocomplete="new-password"
                    :placeholder="editing.hasApiKey ? $t('m4650') : $t('m4651')"
                  >
                  <button type="button" class="btn-key-eye" @click="showApiKey = !showApiKey">
                    <i :class="showApiKey ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                  </button>
                </div>
              </div>
              <CredentialTestSelector v-if="!creating" v-model="testSource" :active="activeSource(editing)"
                :choices="testChoices" :testing="testing" :hint="testHint" @test="testConnection" />
              <div
                v-if="testResult"
                class="tool-test-banner"
                :class="testResult.success ? 'test-banner-success' : 'test-banner-error'"
              >
                <div class="test-banner-left">
                  <i :class="testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'"></i>
                  <div class="test-banner-text">
                    <div class="test-banner-msg">{{ testResult.message }}</div>
                  </div>
                </div>
              </div>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label">
                <span>{{ $t('m4652') }}</span>
                <span class="label-sub">({{ form.count }} {{ $t('m4653') }}</span>
              </label>
              <div class="tool-range-row">
                <input v-model.number="form.count" type="range" min="1" max="10" class="tool-range-slider">
                <input v-model.number="form.count" type="number" min="1" max="10" class="tool-form-input tool-range-num">
              </div>
            </div>
          </template>
          <template v-else-if="isBocha(editing)">
            <div class="tool-form-group">
              <div class="tool-label-row">
                <label class="tool-form-label">
                  <span>{{ $t('m4654') }}</span>
                  <span v-if="editing.hasApiKey" class="badge-saved-encrypted">
                    <i class="fa-solid fa-shield-halved"></i> {{ $t('m4655') }}
                  </span>
                  <span v-else class="label-sub">{{ $t('m4656') }}</span>
                </label>
              </div>
              <div class="tool-key-input-row">
                <div class="tool-input-wrapper">
                  <input
                    v-model="form.apiKey"
                    class="tool-form-input tool-key-input"
                    :type="showApiKey ? 'text' : 'password'"
                    autocomplete="new-password"
                    :placeholder="editing.hasApiKey ? $t('m4650') : 'sk-********************************'"
                  >
                  <button type="button" class="btn-key-eye" @click="showApiKey = !showApiKey">
                    <i :class="showApiKey ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                  </button>
                </div>
              </div>
              <CredentialTestSelector v-if="!creating" v-model="testSource" :active="activeSource(editing)"
                :choices="testChoices" :testing="testing" :hint="testHint" @test="testConnection" />
              <div
                v-if="testResult"
                class="tool-test-banner"
                :class="testResult.success ? 'test-banner-success' : 'test-banner-error'"
              >
                <div class="test-banner-left">
                  <i :class="testResult.success ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'"></i>
                  <div class="test-banner-text">
                    <div class="test-banner-msg">{{ testResult.message }}</div>
                  </div>
                </div>
              </div>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label">
                <span>{{ $t('m4652') }}</span>
                <span class="label-sub">({{ form.count }} {{ $t('m4079') }}</span>
              </label>
              <div class="tool-range-row">
                <input v-model.number="form.count" type="range" min="1" max="10" class="tool-range-slider">
                <input v-model.number="form.count" type="number" min="1" max="10" class="tool-form-input tool-range-num">
              </div>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4657') }}</span></label>
              <select v-model="form.freshness" class="tool-form-select">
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
                <input v-model="form.summary" type="checkbox">
                <span class="slider-toggle"></span>
              </label>
            </div>
          </template>
          <template v-else>
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4665') }}</span></label>
              <select v-model="form.timezone" class="tool-form-select">
                <option value="Asia/Shanghai">{{ $t('m4666') }}</option>
                <option value="UTC">{{ $t('m4667') }}</option>
                <option value="America/New_York">{{ $t('m4668') }}</option>
                <option value="Europe/London">{{ $t('m4669') }}</option>
                <option value="Asia/Tokyo">{{ $t('m4670') }}</option>
              </select>
            </div>
            <div class="tool-form-group">
              <label class="tool-form-label"><span>{{ $t('m4671') }}</span></label>
              <select v-model="form.format" class="tool-form-select">
                <option value="yyyy-MM-dd HH:mm:ss">yyyy-MM-dd HH:mm:ss</option>
                <option value="yyyy年MM月dd日 HH:mm:ss">{{ $t('m4672') }}</option>
                <option value="yyyy-MM-dd">yyyy-MM-dd</option>
                <option value="ISO-8601">{{ $t('m4673') }}</option>
              </select>
            </div>
          </template>
          <div class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m4674') }}</span>
              <span class="label-sub">{{ $t('m4675') }}</span>
            </label>
            <input v-model="form.unitPrice" type="number" min="0" step="0.001" class="tool-form-input" placeholder="0">
          </div>
          <div class="tool-form-group">
            <label class="tool-form-label">
              <span>{{ $t('m4676') }}</span>
              <span class="label-sub">{{ $t('m4677') }}</span>
            </label>
            <textarea v-model="form.description" class="tool-form-textarea" rows="4" :placeholder="$t('m4678')"></textarea>
          </div>
        </div>
        <div class="tool-modal-footer">
          <button type="button" class="btn-modal-cancel" @click="editorOpen = false">{{ $t('m0175') }}</button>
          <button type="button" class="btn-modal-save" :disabled="saving" @click="saveEditor">
            {{ saving ? $t('m3050') : (creating ? $t('m4679') : $t('m4680')) }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { confirmDialog } from '../composables/useConfirm'
import { findAssistantResource, fillAssistantDraft } from '../composables/useAssistantUiBridge'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { categoryLabel, FALLBACK_PLATFORM_TOOLS, freshnessLabel, timezoneLabel } from '../composables/platformTools'
import {
  animateFieldType,
  animateTextInput,
  finishCopilotHud,
  highlightFieldStep,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement
} from '../composables/useAssistantUiBridge'
import ToolGlyph from './ToolGlyph.vue'
import McpServersPanel from './McpServersPanel.vue'
import CredentialTestSelector from './CredentialTestSelector.vue'
import { useTestSource } from '../composables/useTestSource'
import { useConnectionTest } from '../composables/useConnectionTest'
import GatewayPagination from './gateway/GatewayPagination.vue'

const props = defineProps({
  canManage: { type: Boolean, default: true },
  isSuperAdmin: { type: Boolean, default: false }
})

const { showToast } = useToast()
const VIEW_MODE_KEY = 'toolsViewMode'
const tab = ref('tools')
const mcpPanelRef = ref(null)
const mcpPending = ref(0)

function onMcpChanged(servers) {
  mcpPending.value = (servers || []).reduce((sum, s) => sum + (s.pendingToolCount || 0), 0)
}
const tools = ref([])
const allTools = ref([])
const loading = ref(false)
const keyword = ref('')
const category = ref('ALL')
const page = ref(1)
// 每页条数记在本机，和其他列表一致
const TOOL_PAGE_SIZES = [6, 12, 24, 48]
const TOOL_PAGE_SIZE_KEY = 'toolsPageSize'
const pageSize = ref((() => {
  const saved = Number(localStorage.getItem(TOOL_PAGE_SIZE_KEY))
  return TOOL_PAGE_SIZES.includes(saved) ? saved : 6
})())
const pageResult = ref({ total: 0, page: 1, size: 6, totalPages: 1 })
const viewMode = ref(localStorage.getItem(VIEW_MODE_KEY) === 'list' ? 'list' : 'card')
const toggling = ref('')
const deleting = ref('')
const editorOpen = ref(false)
const creating = ref(false)
const editing = ref(null)
const saving = ref(false)
const showApiKey = ref(false)
const form = reactive({
  name: '',
  apiKey: '',
  count: 5,
  freshness: 'noLimit',
  summary: true,
  timezone: 'Asia/Shanghai',
  format: 'yyyy-MM-dd HH:mm:ss',
  description: '',
  method: 'POST',
  url: '',
  timeoutSeconds: 8,
  unitPrice: ''
})

// ==================== 调用统计与轮数设置 ====================
const usageRows = ref([])
const usageOpen = ref(false)
const usageLoading = ref(false)
const usageTool = ref(null)
const usageDetail = ref(null)
const maxToolRounds = ref(5)
const defaultRounds = ref(5)
const roundOptions = ref([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
const savingRounds = ref(false)
const sharePublicEnabled = ref(false)
const savingShare = ref(false)
const openApiTraceEnabled = ref(false)
const savingOpenApiTrace = ref(false)
const EMPTY_USAGE = { today: 0, month: 0, total: 0, monthCost: 0 }

const monthTotalCalls = computed(() => usageRows.value.reduce((sum, r) => sum + (r.month || 0), 0))
const monthTotalCost = computed(() => formatMoney(usageRows.value.reduce((sum, r) => sum + Number(r.monthCost || 0), 0)))

function usageOf(tool) {
  return usageRows.value.find(r => r.toolId === tool.id || r.toolCode === tool.code) || EMPTY_USAGE
}

function formatMoney(value) {
  return Number(value || 0).toFixed(2)
}

function formatRate(rate) {
  return rate == null ? '—' : `${(rate * 100).toFixed(1)}%`
}

function barHeight(calls) {
  const max = Math.max(1, ...(usageDetail.value?.daily || []).map(d => d.calls))
  return calls ? `${Math.max(6, Math.round(calls / max * 100))}%` : '0'
}

async function loadUsage() {
  try {
    const res = await http.get('/api/platform-tools/usage')
    if (res.success && Array.isArray(res.data)) usageRows.value = res.data
  } catch {}
}

async function loadSettings() {
  try {
    const res = await http.get('/api/platform-tools/settings')
    if (res.success && res.data) {
      maxToolRounds.value = res.data.maxToolRounds
      defaultRounds.value = res.data.default
      sharePublicEnabled.value = !!res.data.sharePublicEnabled
      openApiTraceEnabled.value = !!res.data.openApiTraceEnabled
      const options = []
      for (let n = res.data.min; n <= res.data.max; n++) options.push(n)
      roundOptions.value = options
    }
  } catch {}
}

async function saveMaxToolRounds() {
  savingRounds.value = true
  const res = await http.put('/api/platform-tools/settings', { maxToolRounds: maxToolRounds.value })
  savingRounds.value = false
  if (res.success) {
    showToast(res.message || t('m1528'), 'success', 2000)
  } else {
    showToast(res.message || t('m0181'), 'error')
    await loadSettings()
  }
}

async function saveSharePublic() {
  if (!sharePublicEnabled.value) {
    if (!await confirmDialog(t('m4681'))) {
      sharePublicEnabled.value = true
      return
    }
  }
  savingShare.value = true
  const res = await http.put('/api/platform-tools/settings', { sharePublicEnabled: sharePublicEnabled.value })
  savingShare.value = false
  if (res.success) {
    showToast(sharePublicEnabled.value ? t('m4682') : t('m4683'), 'success', 2000)
  } else {
    showToast(res.message || t('m0181'), 'error')
    await loadSettings()
  }
}

async function saveOpenApiTrace() {
  savingOpenApiTrace.value = true
  const res = await http.put('/api/platform-tools/settings', { openApiTraceEnabled: openApiTraceEnabled.value })
  savingOpenApiTrace.value = false
  if (res.success) {
    showToast(openApiTraceEnabled.value ? t('m4684') : t('m4685'), 'success', 2000)
  } else {
    showToast(res.message || t('m0181'), 'error')
    await loadSettings()
  }
}

async function openUsage(tool) {
  usageTool.value = tool
  usageDetail.value = null
  usageOpen.value = true
  usageLoading.value = true
  try {
    const res = await http.get(`/api/platform-tools/${tool.id}/usage`)
    if (res.success) usageDetail.value = res.data
    else showToast(res.message || t('m4686'), 'error')
  } finally {
    usageLoading.value = false
  }
}

const categoryChips = [
  { id: 'ALL', get label() { return t('m0223') } },
  { id: 'TIME', get label() { return t('m2470') } },
  { id: 'SEARCH', get label() { return t('m4284') } },
  { id: 'CUSTOM', get label() { return t('m1352') } }
]

const enabledCount = computed(() => allTools.value.filter(t => t.enabled).length)
const customCount = computed(() => allTools.value.filter(t => isHttp(t)).length)
const bochaReady = computed(() => allTools.value.some(t => isBocha(t) && (t.hasApiKey || t.hasFallbackKey) && t.enabled))
const totalPages = computed(() => Math.max(1, pageResult.value.totalPages || 1))
const editorTip = computed(() => {
  if (creating.value || isHttp(editing.value)) {
    return t('m4687')
  }
  if (editing.value?.code === 'hot_list') {
    return t('m4688')
  }
  if (isBocha(editing.value)) {
    return t('m4689')
  }
  if (isDeepSeek(editing.value)) {
    return t('m4690')
  }
  return t('m4691')
})

function isBocha(tool) {
  return !!tool && (tool.customIcon === 'bocha' || tool.prefix === 'bocha' || tool.code === 'bocha_web_search')
}

function isDeepSeek(tool) {
  return !!tool && (tool.customIcon === 'deepseek' || tool.code === 'deepseek_web_search')
}

function isHttp(tool) {
  if (!tool) return false
  return tool.category === 'CUSTOM' || tool.prefix === 'http' || !!tool.config?.url
}

function configPreview(tool) {
  if (tool.code === 'hot_list') return t('m4692') + (tool.config?.count || 5) + t('m4693')
  if (isHttp(tool)) {
    const method = tool.config?.method || 'POST'
    const url = tool.config?.url || t('m4694')
    return `${method} · ${url}`
  }
  if (isDeepSeek(tool)) {
    return t('m4695', { p0: activeSource(tool), p1: tool.config?.count || 5 })
  }
  if (isBocha(tool)) {
    const count = tool.config?.count || 5
    return t('m4696', { p0: activeSource(tool), p1: count, p2: freshnessLabel(tool.config?.freshness) })
  }
  return `${timezoneLabel(tool.config?.timezone)} · ${tool.config?.format || 'yyyy-MM-dd HH:mm:ss'}`
}

function setViewMode(mode) {
  viewMode.value = mode === 'list' ? 'list' : 'card'
}

function applyAllRows(rows) {
  allTools.value = Array.isArray(rows) && rows.length ? rows : FALLBACK_PLATFORM_TOOLS
}

function extractRows(res) {
  if (Array.isArray(res?.data)) return res.data
  return res?.data?.records || res?.data?.items || []
}

async function loadStats() {
  try {
    const res = await http.get('/api/platform-tools')
    const rows = extractRows(res)
    if (res.success && rows.length) {
      applyAllRows(rows)
      return
    }
  } catch {}
  applyAllRows(FALLBACK_PLATFORM_TOOLS)
}

async function loadTools() {
  loading.value = true
  try {
    const res = await http.get('/api/platform-tools', {
      page: page.value,
      size: pageSize.value,
      keyword: keyword.value,
      category: category.value === 'ALL' ? '' : category.value
    })
    const data = res?.data
    const rows = extractRows(res)
    if (res.success && data && !Array.isArray(data) && typeof data.total === 'number') {
      pageResult.value = {
        total: data.total,
        page: data.page || page.value,
        size: data.size || pageSize.value,
        totalPages: data.totalPages || Math.max(1, Math.ceil((data.total || 0) / pageSize.value))
      }
      if (pageResult.value.totalPages && page.value > pageResult.value.totalPages) {
        page.value = pageResult.value.totalPages
        loading.value = false
        return loadTools()
      }
      tools.value = rows
    } else if (res.success && rows.length) {
      paginateLocal(rows)
    } else {
      paginateLocal(FALLBACK_PLATFORM_TOOLS)
    }
  } catch (e) {
    paginateLocal(FALLBACK_PLATFORM_TOOLS)
    showToast(t('m4697'), 'warning')
  } finally {
    loading.value = false
  }
}

function paginateLocal(source) {
  const q = keyword.value.trim().toLowerCase()
  const filtered = source.filter(t => {
    if (category.value !== 'ALL' && t.category !== category.value) return false
    if (!q) return true
    return [t.name, t.title, t.prefix, t.code, t.help, t.description]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(q))
  })
  const total = filtered.length
  const pages = Math.max(1, Math.ceil(total / pageSize.value) || 1)
  if (page.value > pages) page.value = pages
  const from = (page.value - 1) * pageSize.value
  tools.value = filtered.slice(from, from + pageSize.value)
  pageResult.value = { total, page: page.value, size: pageSize.value, totalPages: pages }
  applyAllRows(source)
}

async function reloadAll() {
  await Promise.all([loadTools(), loadStats(), loadUsage(), loadSettings()])
}

function goPage(n) {
  page.value = n
  loadTools()
}

function onPageSizeChange() {
  page.value = 1
  loadTools()
}
function setPageSize(size) {
  pageSize.value = size
  try { localStorage.setItem(TOOL_PAGE_SIZE_KEY, String(size)) } catch { /* ignore */ }
  onPageSizeChange()
}

async function toggleEnabled(tool, enabled) {
  if (!props.canManage) return
  toggling.value = tool.id
  const res = await http.patch(`/api/platform-tools/${tool.id}/enabled`, { enabled })
  toggling.value = ''
  if (res.success && res.data) {
    const idx = tools.value.findIndex(t => t.id === tool.id)
    if (idx >= 0) tools.value[idx] = res.data
    const allIdx = allTools.value.findIndex(t => t.id === tool.id)
    if (allIdx >= 0) allTools.value[allIdx] = res.data
    showToast(res.message || (enabled ? t('m1827') : t('m0185')), 'success', 1800)
  } else {
    showToast(res.message || t('m4342'), 'error')
    await reloadAll()
  }
  return res.success
}

async function removeTool(tool) {
  if (!props.canManage || tool.builtin) return
  if (!await confirmDialog(t('m4698', { p0: tool.title || tool.name }))) return
  deleting.value = tool.id
  const res = await http.del(`/api/platform-tools/${tool.id}`)
  deleting.value = ''
  if (res.success) {
    showToast(res.message || t('m2200'), 'success', 1800)
    await reloadAll()
  } else {
    showToast(res.message || t('m0433'), 'error')
  }
}

function resetForm() {
  form.name = ''
  form.apiKey = ''
  form.count = 5
  form.freshness = 'noLimit'
  form.summary = true
  form.timezone = 'Asia/Shanghai'
  form.format = 'yyyy-MM-dd HH:mm:ss'
  form.description = ''
  form.method = 'POST'
  form.url = ''
  form.timeoutSeconds = 8
  form.unitPrice = ''
}

function openCreate() {
  creating.value = true
  editing.value = {
    icon: 'fa-solid fa-plug',
    iconClass: 'icon-orange',
    prefix: 'http',
    title: t('m4699'),
    category: 'CUSTOM',
    hasApiKey: false
  }
  showApiKey.value = false
  testResult.value = null
  resetForm()
  form.description = t('m4700')
  editorOpen.value = true
}

function openEditor(tool) {
  creating.value = false
  editing.value = tool
  showApiKey.value = false
  testResult.value = null
  resetForm()
  form.name = tool.name || tool.title || ''
  form.count = Number(tool.config?.count || 5)
  form.freshness = tool.config?.freshness || 'noLimit'
  form.summary = tool.config?.summary ?? true
  form.timezone = tool.config?.timezone || 'Asia/Shanghai'
  form.format = tool.config?.format || 'yyyy-MM-dd HH:mm:ss'
  form.description = tool.description || ''
  form.method = tool.config?.method || 'POST'
  form.url = tool.config?.url || ''
  form.timeoutSeconds = Number(tool.config?.timeoutSeconds || 8)
  form.unitPrice = tool.unitPrice == null ? '' : Number(tool.unitPrice)
  editorOpen.value = true
}

function activeSource(tool) {
  if (tool.hasApiKey) return t('m4701')
  if (isHttp(tool)) return t('m4702')
  if (!tool.hasFallbackKey) return t('m4703')
  return isDeepSeek(tool) ? t('m4704') : t('m4705')
}

const testChoices = computed(() => {
  const tool = editing.value
  const choices = [
    { id: 'SAVED', label: t('m4706'), available: tool?.hasApiKey, reason: t('m2338') },
    { id: 'DRAFT', label: t('m4707'), available: !!form.apiKey.trim(), reason: t('m3070') }
  ]
  if (isHttp(tool)) choices.push({ id: 'NONE', label: t('m4708'), available: true })
  else if (isDeepSeek(tool) || isBocha(tool)) {
    choices.push({
      id: isDeepSeek(tool) ? 'GATEWAY' : 'SYSTEM',
      label: isDeepSeek(tool) ? t('m4704') : t('m4705'),
      available: tool.hasFallbackKey, reason: t('m1264')
    })
  }
  return choices
})
const testSource = useTestSource(editorOpen, editing, testChoices)
const testHint = computed(() => {
  const httpHint = isHttp(editing.value) ? t('m4709') : ''
  return httpHint + (form.apiKey.trim() ? t('m4710') : '')
})
const { testing, testResult, runTest } = useConnectionTest([
  editorOpen, editing, testSource, () => form.apiKey, () => form.url, () => form.method, () => form.timeoutSeconds
])

async function testConnection() {
  if (!editing.value || creating.value) return
  const body = {}
  if (editing.value.code !== 'hot_list') {
    if (!testChoices.value.some(c => c.available && c.id === testSource.value)) return
    body.keySource = testSource.value
    if (body.keySource === 'DRAFT') body.apiKey = form.apiKey.trim()
  }
  const result = await runTest(() => http.post(`/api/platform-tools/${editing.value.id}/test-connection`, body))
  if (result) showToast(result.message, result.success ? 'success' : 'error', 2500)
}

function unitPricePayload() {
  if (form.unitPrice === '' || form.unitPrice == null) return undefined
  const price = Number(form.unitPrice)
  return Number.isFinite(price) && price >= 0 ? price : undefined
}

function buildPayload() {
  const payload = buildConfigPayload()
  const price = unitPricePayload()
  if (price !== undefined) payload.unitPrice = price
  return payload
}

function buildConfigPayload() {
  if (creating.value || isHttp(editing.value)) {
    const payload = {
      name: form.name.trim(),
      title: form.name.trim(),
      description: form.description,
      config: {
        method: form.method,
        url: form.url.trim(),
        timeoutSeconds: form.timeoutSeconds
      }
    }
    if (form.apiKey && form.apiKey.trim()) {
      payload.apiKey = form.apiKey.trim()
    }
    return payload
  }
  const payload = {
    description: form.description,
    config: isBocha(editing.value)
      ? { count: form.count, freshness: form.freshness, summary: form.summary }
      : (isDeepSeek(editing.value) || editing.value.code === 'hot_list')
        ? { count: form.count }
        : { timezone: form.timezone, format: form.format }
  }
  if (form.apiKey && form.apiKey.trim()) {
    payload.apiKey = form.apiKey.trim()
  }
  return payload
}

async function saveEditor() {
  if (saving.value) return
  if (saving.value) return
  if ((creating.value || isHttp(editing.value)) && !form.name.trim()) {
    showToast(t('m4711'), 'error')
    return
  }
  if ((creating.value || isHttp(editing.value)) && !form.url.trim()) {
    showToast(t('m4712'), 'error')
    return
  }
  if (!form.description.trim()) {
    showToast(t('m4713'), 'error')
    return
  }
  saving.value = true
  const payload = buildPayload()
  const res = creating.value
    ? await http.post('/api/platform-tools', payload)
    : await http.put(`/api/platform-tools/${editing.value.id}`, payload)
  saving.value = false
  if (res.success && res.data) {
    editorOpen.value = false
    showToast(res.message || t('m4714'), 'success', 2200)
    if (creating.value) {
      category.value = 'CUSTOM'
      page.value = 1
    }
    await reloadAll()
  } else {
    showToast(res.message || t('m0181'), 'error')
  }
}

async function applyAssistantUiEffect(effect) {
  if (!effect) return
  if (effect.kind === 'console_form' && effect.subTab !== 'mcp') {
    if (editorOpen.value) return false
    const { operation, resourceRef, formData } = effect
    tab.value = 'tools'
    if (operation === 'http_create') {
      if (!props.canManage) return false
      openCreate()
    } else {
      if (!resourceRef) return false
      const response = await http.get('/api/platform-tools')
      if (!response?.success || !Array.isArray(response.data)) return false
      const tool = findAssistantResource(response.data.filter(isHttp), resourceRef, t => t.title || t.name)
      if (!tool) return false
      if (operation === 'http_focus') {
        category.value = 'ALL'
        page.value = 1
        keyword.value = tool.title || tool.name
        await loadTools()
        await nextTick()
        return !!spotlightElement(`[data-http-tool-id="${CSS.escape(String(tool.id))}"]`)
      }
      if (operation === 'http_enable' || operation === 'http_disable') {
        const enabled = operation === 'http_enable'
        if (!props.canManage || tool.builtin || !!tool.enabled === enabled) return false
        if (!await confirmDialog(t('m3077', { p0: enabled ? t('m0187') : t('m1373'), p1: tool.title || tool.name }))) return true
        return toggleEnabled(tool, enabled)
      }
      if (operation !== 'http_edit' || !props.canManage || tool.builtin) return false
      openEditor(tool)
    }
    fillAssistantDraft(form, formData, ['name', 'description'])
    return true
  }
  if (effect.subTab === 'mcp') {
    if (!props.isSuperAdmin || editorOpen.value) return false
    tab.value = 'mcp'
    await nextTick()
    if (mcpPanelRef.value?.applyAssistantUiEffect) {
      return mcpPanelRef.value.applyAssistantUiEffect(effect)
    }
    spotlightElement('.tools-tabs, .mcp-panel', { durationMs: 2000, scroll: false, variant: 'flash' })
    finishCopilotHud(effect.label || t('m4715'))
    return
  }
  tab.value = 'tools'
  await nextTick()
  if (effect.kind === 'search') {
    category.value = 'ALL'
    page.value = 1
    spotlightElement('.tools-toolbar .search-box-wrapper, .tools-toolbar input', { durationMs: 1800, scroll: false, variant: 'pulse' })
    if (effect.keyword) {
      animateTextInput('tools-search', (v) => { keyword.value = v }, effect.keyword, {
        durationMs: 400,
        async onDone() {
          await loadTools()
          await nextTick()
          spotlightElement('.tool-card, .tools-table tbody tr', { durationMs: 2200, variant: 'flash' })
          finishCopilotHud(t('m4716', { p0: effect.keyword }))
        }
      })
      return
    }
    keyword.value = ''
    await loadTools()
    finishCopilotHud(t('m4717'))
    return
  }
  if (effect.kind === 'resource_created' && effect.formData) {
    const fd = effect.formData
    showCopilotHud(t('m4718'), 'running', 12000)
    await pressElement('.tools-header .btn-create-agent, .btn-create-agent', 320)
    creating.value = true
    editing.value = null
    Object.assign(form, {
      name: '', apiKey: '', count: 5, freshness: 'noLimit', summary: true,
      timezone: 'Asia/Shanghai', format: 'yyyy-MM-dd HH:mm:ss', description: '',
      method: 'POST', url: '', timeoutSeconds: 8, unitPrice: ''
    })
    editorOpen.value = true
    await nextTick()
    await sleep(240)
    try {
      const dlg = '.tool-modal-dialog'
      const inputs = document.querySelectorAll(`${dlg} input[type="text"], ${dlg} input[type="url"], ${dlg} input:not([type])`)
      if (fd.title || fd.name) {
        showCopilotHud(t('m4719', { p0: fd.title || fd.name }), 'running', 12000)
        await animateFieldType('tool-name', (v) => { form.name = v }, inputs[0], fd.title || fd.name, 400)
      }
      if (fd.method) {
        await highlightFieldStep(`${dlg} select`, () => { form.method = fd.method })
      }
      if (fd.url) {
        showCopilotHud(t('m4720'), 'running', 12000)
        await animateFieldType('tool-url', (v) => { form.url = v }, inputs[1], fd.url, 440)
      }
      if (fd.description) {
        showCopilotHud(t('m4721'), 'running', 12000)
        await animateFieldType('tool-desc', (v) => { form.description = v }, document.querySelector(`${dlg} textarea`), fd.description, 520)
      }
      showCopilotHud(t('m4722'), 'running', 10000)
      await pressElement(`${dlg} .btn-modal-save`, 400)
    } finally {
      editorOpen.value = false
    }
  }
  await reloadAll()
  await nextTick()
  spotlightElement('.tool-card, .tools-table tbody tr', { durationMs: 2200, variant: 'flash' })
  finishCopilotHud(effect.label || t('m4723'))
}

defineExpose({ loadTools: reloadAll, applyAssistantUiEffect })

watch(viewMode, (mode) => {
  localStorage.setItem(VIEW_MODE_KEY, mode)
})

watch([keyword, category], () => {
  page.value = 1
  loadTools()
})

onMounted(() => {
  reloadAll()
})
</script>

<style scoped>
.tool-key-input-row .tool-input-wrapper,
.tool-key-input-row .tool-key-input {
  min-width: 0;
}


.tools-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--border-color);
}

.tools-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: none;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  margin-bottom: -1px;
}

.tools-tab:hover {
  color: var(--text-primary);
}

.tools-tab.active {
  color: var(--accent-blue);
  border-bottom-color: var(--accent-blue);
}

.tools-tab-badge {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.15);
  color: var(--accent-amber);
  font-size: 11px;
  line-height: 18px;
  text-align: center;
}

.tools-settings-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  padding: 10px 14px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-card);
}

.tools-setting-item {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
}

.tools-setting-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.tools-setting-select {
  height: 30px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 12.5px;
}

.tools-setting-hint {
  font-size: 12px;
  color: var(--text-muted);
}

.tools-usage-total {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.tools-usage-total b {
  color: var(--text-primary);
}

.tools-usage-line {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-top: 8px;
  padding: 6px 10px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--surface-subtle, transparent);
  color: var(--text-secondary);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.tools-usage-line:hover {
  border-color: var(--border-hover);
  color: var(--text-primary);
}

.tools-usage-line b {
  color: var(--text-primary);
}

.tools-usage-sep {
  width: 1px;
  height: 10px;
  background: var(--border-color);
}

.tools-usage-more {
  margin-left: auto;
  font-size: 10px;
  color: var(--text-muted);
}

.tools-usage-link {
  border: none;
  background: none;
  padding: 0;
  color: var(--accent-blue);
  font-size: 12.5px;
  cursor: pointer;
}

.tools-usage-dialog {
  max-width: 640px;
}

.usage-stat-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.usage-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
}

.usage-stat span {
  font-size: 12px;
  color: var(--text-muted);
}

.usage-stat b {
  font-size: 18px;
  color: var(--text-primary);
}

.usage-stat small {
  font-size: 11px;
  color: var(--text-muted);
}

.usage-section-title {
  margin: 18px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.usage-bars {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 110px;
}

.usage-bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  height: 100%;
}

.usage-bar-track {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
}

.usage-bar-fill {
  width: 100%;
  border-radius: 3px 3px 0 0;
  background: var(--brand, var(--accent-blue));
  opacity: 0.85;
}

.usage-bar-label {
  font-size: 10px;
  color: var(--text-muted);
}

.usage-agent-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.usage-agent-table th,
.usage-agent-table td {
  padding: 7px 8px;
  text-align: left;
  border-bottom: 1px solid var(--border-color);
}

.usage-agent-table th {
  font-weight: 500;
  color: var(--text-muted);
}

.usage-fail {
  color: var(--accent-amber);
}

.usage-empty,
.usage-note {
  font-size: 12px;
  color: var(--text-muted);
}

.usage-note {
  margin-top: 12px;
}

@media (max-width: 720px) {
  .usage-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
