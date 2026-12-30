<template>
  <div class="sec-page">
    <div class="users-header-row">
      <div class="users-title-group">
        <div class="users-title-badge-row">
          <h2>{{ headerTitle }}</h2>
          <span class="users-title-pill">OPEN &amp; GUARD</span>
        </div>
        <p class="users-subtitle">{{ headerSubtitle }}</p>
      </div>
      <div class="users-header-actions">
        <button class="btn-users-refresh" title="刷新" :disabled="loading" @click="loadAll">
          <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': loading }"></i>
        </button>
      </div>
    </div>

    <div class="sec-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="sec-tab"
        :class="{ active: innerTab === tab.id }"
        @click="innerTab = tab.id"
      >
        <i :class="tab.icon"></i>
        <span>{{ tab.name }}</span>
      </button>
    </div>

    <!-- Overview -->
    <section v-show="innerTab === 'overview'">
      <div class="users-metrics-grid">
        <div class="user-metric-card">
          <div class="metric-icon-box metric-icon-total"><i class="fa-solid fa-bolt"></i></div>
          <div class="metric-info">
            <span class="metric-label">今日开放调用</span>
            <span class="metric-value">{{ overview.openCallsToday || 0 }}</span>
          </div>
        </div>
        <div class="user-metric-card">
          <div class="metric-icon-box" style="background: rgba(244,63,94,.12); color: var(--accent-rose);">
            <i class="fa-solid fa-ban"></i>
          </div>
          <div class="metric-info">
            <span class="metric-label">今日拒绝</span>
            <span class="metric-value">{{ overview.deniedToday || 0 }}</span>
          </div>
        </div>
        <div class="user-metric-card">
          <div class="metric-icon-box metric-icon-admin"><i class="fa-solid fa-key"></i></div>
          <div class="metric-info">
            <span class="metric-label">有效凭证</span>
            <span class="metric-value">{{ overview.activeKeys || 0 }}</span>
          </div>
        </div>
        <div class="user-metric-card">
          <div class="metric-icon-box metric-icon-dev"><i class="fa-solid fa-mobile-screen"></i></div>
          <div class="metric-info">
            <span class="metric-label">活跃终端</span>
            <span class="metric-value">{{ overview.activeClients || 0 }}</span>
          </div>
        </div>
      </div>

      <div class="sec-split">
        <div class="table-view-card">
          <div class="sec-card-head">
            <h3><i class="fa-solid fa-triangle-exclamation" style="color: var(--accent-amber);"></i> 最近高风险事件</h3>
            <button class="btn-filter-pill" @click="innerTab = 'audit'">查看审计 →</button>
          </div>
          <div v-if="!(overview.recentHighRisk || []).length" class="sec-empty">暂无高风险事件</div>
          <div v-for="ev in (overview.recentHighRisk || []).slice(0, 8)" :key="ev.id" class="sec-event-row">
            <span class="sec-risk-dot high"></span>
            <div>
              <div class="sec-event-action">{{ ev.action }}</div>
              <div class="sec-event-meta">{{ ev.reasonCode || ev.result }} · {{ formatTime(ev.occurredAt) }}</div>
            </div>
          </div>
        </div>
        <div class="table-view-card sec-pad">
          <div class="sec-card-head" style="padding: 0;">
            <h3><i class="fa-solid fa-power-off" style="color: var(--accent-rose);"></i> 紧急停用</h3>
          </div>
          <p class="sec-help">开启后立即拒绝该范围下全部开放 API 调用，管理台不受影响。</p>
          <label class="sec-switch-row">
            <span>Kill Switch</span>
            <button type="button" class="sec-switch" :class="{ on: policy.killSwitch }" :disabled="isViewer" @click="toggleKillSwitch">
              <span class="sec-switch-knob"></span>
            </button>
          </label>
          <div class="sec-help" style="margin-top: 16px;">终端策略：{{ policyLabel(policy.clientPolicy) }}</div>
        </div>
      </div>
    </section>

    <!-- Keys -->
    <section v-show="innerTab === 'keys'" class="sec-block">
      <div class="users-toolbar">
        <div class="users-search-box">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input v-model="keyQuery" type="search" autocomplete="off" class="users-search-input" placeholder="搜索名称、前缀或账号...">
        </div>
        <div class="key-toolbar-actions">
          <button v-if="keys.length" type="button" class="btn-outline-action" :disabled="quotaRefreshing" @click="refreshQuota" title="刷新今日 Token 用量">
            <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': quotaRefreshing }"></i>
            <span>刷新用量</span>
          </button>
          <button v-if="!isViewer" class="btn-create-user" @click="openCreateKey">
            <i class="fa-solid fa-plus"></i><span>签发凭证</span>
          </button>
        </div>
      </div>
      <div class="table-view-card users-table-card key-table-card">
        <div v-if="keys.length" class="key-card-meta">
          <span class="key-reset-hint">
            <i class="fa-regular fa-clock"></i>
            <span>今日 Token 用量按凭证汇总 · {{ expiryText(keys[0].quotaResetAtMs) }} 重置（本地时间）</span>
          </span>
          <span class="key-total-pill">共 {{ filteredKeys.length }} 个凭证</span>
        </div>
        <div class="key-table-scroll">
          <div v-if="loading && !keys.length" class="users-loading-state">
            <i class="fa-solid fa-circle-notch fa-spin"></i>
            <span>加载开放凭证...</span>
          </div>
          <div v-else-if="!filteredKeys.length" class="users-empty-state">
            <div class="empty-icon-wrap"><i class="fa-solid fa-key"></i></div>
            <h4>{{ keys.length ? '没有匹配的开放凭证' : '还没有开放凭证' }}</h4>
            <p>{{ keys.length ? '可尝试更换名称、前缀或账号关键词' : '签发后第三方即可调用 /open/v1，明文仅显示一次' }}</p>
            <div v-if="keyQuery" class="empty-actions" style="margin-top: 12px;">
              <button type="button" class="btn-secondary" @click="keyQuery = ''; keyPage = 1">
                <i class="fa-solid fa-filter-circle-xmark"></i>
                <span>清空搜索条件并查看全部</span>
              </button>
            </div>
          </div>
          <table v-else class="agent-table key-grid">
            <thead>
              <tr>
                <th>凭证名称 / 前缀</th>
                <th>所属账号</th>
                <th>权限 / 智能体范围</th>
                <th>状态 / 有效期</th>
                <th>今日 Token / 日配额</th>
                <th>最近使用</th>
                <th v-if="!isViewer" class="key-end">操作管理</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="k in pagedKeys" :key="k.id">
                <td class="key-col-name">
                  <div class="key-name-title" :title="k.name">{{ k.name }}</div>
                  <div class="key-meta-line">
                    <code class="key-prefix-chip">{{ k.keyPrefix }}…</code>
                    <span class="key-origin-tag" :class="{ migrated: k.migrated }">{{ k.migrated ? '智能体迁入' : '开发者凭证' }}</span>
                  </div>
                </td>
                <td>
                  <span class="key-owner-pill" :title="accountLabel(k)">
                    <i class="fa-regular fa-user"></i>
                    <span>{{ accountLabel(k) }}</span>
                  </span>
                </td>
                <td class="key-col-scope">
                  <div class="key-scope-chips" :title="(k.scopes || []).map(scopeName).join('、')">
                    <span v-for="s in (k.scopes || []).slice(0, 2)" :key="s" class="key-scope-pill">{{ scopeName(s) }}</span>
                    <span v-if="!k.scopes?.length" class="key-limit">—</span>
                    <span v-if="k.scopes?.length > 2" class="key-scope-more">+{{ k.scopes.length - 2 }}</span>
                  </div>
                  <div class="key-sub key-agent-scope-line" :title="agentScopeTooltip(k)">
                    <i class="fa-solid fa-robot"></i>
                    <span>{{ k.agentScope?.length ? k.agentScope.length + ' 个指定智能体' : '全部可运行' }}<template v-if="k.scopes?.includes('workflows:run')"> · {{ k.workflowScope?.length ? k.workflowScope.length + ' 个工作流' : '全部工作流' }}</template></span>
                  </div>
                </td>
                <td>
                  <span class="key-state-pill" :class="expired(k) && ['ACTIVE','ROTATING'].includes(k.status) ? 'st-expired' : 'st-' + k.status?.toLowerCase()">
                    <span class="key-state-dot"></span>
                    <span>{{ expired(k) && ['ACTIVE','ROTATING'].includes(k.status) ? '已过期' : k.status === 'ROTATING' ? '轮换中' : statusLabel(k.status) }}</span>
                  </span>
                  <div class="key-sub key-expiry-line" :class="expiryTone(k)" :title="k.effectiveExpiryMs ? expiryText(k.effectiveExpiryMs) : ''">
                    <span>{{ k.effectiveExpiryMs ? expiryText(k.effectiveExpiryMs).slice(0,16) : k.status === 'REVOKED' ? '—' : '永久有效' }}</span>
                    <span v-if="expiryTone(k) === 'expiry-amber'" class="key-warn-tag">7 天内到期</span>
                  </div>
                </td>
                <td class="quota-cell" :class="quotaTone(k)">
                  <div class="quota-figures">
                    <b>{{ tokenCount(k.todayTokens) }}</b>
                    <span class="key-limit"> / {{ k.dailyTokenQuota > 0 ? tokenCount(k.dailyTokenQuota) : '不限' }}</span>
                  </div>
                  <div v-if="k.dailyTokenQuota > 0" class="quota-line">
                    <progress :value="Math.min(k.todayTokens || 0, k.dailyTokenQuota)" :max="k.dailyTokenQuota" aria-label="今日用量"></progress>
                    <span class="quota-pct">{{ quotaPercent(k) }}</span>
                    <span v-if="k.todayTokens >= k.dailyTokenQuota" class="quota-alert-tag">{{ k.todayTokens > k.dailyTokenQuota ? '已超额' : '已用完' }}</span>
                  </div>
                </td>
                <td class="key-col-time">
                  <template v-if="k.lastUsedAt">
                    <time class="key-date">{{ keyTime(k.lastUsedAt).slice(0,10) }}</time>
                    <div class="key-sub">{{ keyTime(k.lastUsedAt).slice(11) }}</div>
                  </template>
                  <span v-else class="key-limit">未使用</span>
                </td>
                <td v-if="!isViewer" class="key-end">
                  <div class="agent-actions key-actions">
                    <button
                      v-if="['ACTIVE','DISABLED'].includes(k.status)"
                      type="button"
                      class="btn-card-action btn-key-edit"
                      :aria-label="'编辑凭证 ' + k.name"
                      title="编辑名称、权限、智能体范围、配额与有效期"
                      @click="openEditKey(k)"
                    >
                      <i class="fa-solid fa-sliders"></i>
                      <span>编辑</span>
                    </button>
                    <button
                      v-if="k.status === 'ACTIVE'"
                      type="button"
                      class="btn-card-action btn-action-icon"
                      title="轮换凭证（生成新 Key，旧 Key 进入宽限期）"
                      :aria-label="'轮换凭证 ' + k.name"
                      @click="openRotateModal(k)"
                    >
                      <i class="fa-solid fa-arrows-rotate"></i>
                    </button>
                    <button
                      v-if="k.status === 'ACTIVE' || k.status === 'DISABLED'"
                      type="button"
                      class="btn-card-action btn-action-icon"
                      :class="{ 'btn-key-enable': k.status === 'DISABLED' }"
                      :title="k.status === 'ACTIVE' ? '停用凭证' : '启用凭证'"
                      :aria-label="(k.status === 'ACTIVE' ? '停用凭证 ' : '启用凭证 ') + k.name"
                      @click="setKeyStatus(k, k.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE')"
                    >
                      <i class="fa-solid fa-power-off"></i>
                    </button>
                    <button
                      v-if="k.status !== 'REVOKED'"
                      type="button"
                      class="btn-card-action btn-action-icon btn-action-danger"
                      title="吊销凭证（永久失效，不可恢复）"
                      :aria-label="'吊销凭证 ' + k.name"
                      @click="setKeyStatus(k, 'REVOKED')"
                    >
                      <i class="fa-solid fa-ban"></i>
                    </button>
                    <button
                      type="button"
                      class="btn-card-action btn-action-icon btn-action-danger"
                      title="删除凭证"
                      :aria-label="'删除凭证 ' + k.name"
                      @click="askDelete('key', k)"
                    >
                      <i class="fa-regular fa-trash-can"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <section v-if="filteredKeys.length" class="pagination-container">
        <div class="page-summary">共 {{ filteredKeys.length }} 个凭证 · 第 {{ keyPage }} / {{ keyTotalPages }} 页</div>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="keyPage <= 1" @click="keyPage--"><i class="fa-solid fa-chevron-left"></i></button>
          <button v-for="n in pageNumbers(keyTotalPages, keyPage)" :key="'k'+n" class="btn-page" :class="{ active: n === keyPage }" @click="keyPage = n">{{ n }}</button>
          <button class="btn-page" :disabled="keyPage >= keyTotalPages" @click="keyPage++"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
      </section>
    </section>

    <!-- Clients -->
    <section v-show="innerTab === 'clients'" class="sec-block">
      <div class="users-toolbar">
        <div class="users-search-box">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input v-model="clientQuery" type="search" autocomplete="off" class="users-search-input" placeholder="搜索标识、标签、类型或账号...">
        </div>
        <div class="users-filter-group">
          <select v-model="clientFilter" class="users-select-filter">
            <option value="">全部状态</option>
            <option value="ACTIVE">启用</option>
            <option value="PENDING">待审批</option>
            <option value="DISABLED">停用</option>
          </select>
          <button
            v-if="!isViewer"
            type="button"
            class="btn-outline-action"
            :disabled="selectedPendingClientIds.length === 0 || batchApproving"
            @click="batchApproveSelected"
            title="批量批准选中的待审批接入终端"
          >
            <i :class="batchApproving ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check-double'"></i>
            <span>批量批准 ({{ selectedPendingClientIds.length }})</span>
          </button>
          <button
            type="button"
            class="btn-outline-action"
            @click="exportCsv"
            title="导出全部接入终端清单为 CSV 表格"
          >
            <i class="fa-solid fa-file-export"></i>
            <span>导出 CSV</span>
          </button>
          <button
            v-if="!isViewer"
            type="button"
            class="btn-outline-action"
            @click="openImportCsvModal"
            title="批量导入接入终端"
          >
            <i class="fa-solid fa-file-import"></i>
            <span>导入 CSV</span>
          </button>
          <button v-if="!isViewer" class="btn-create-user" @click="openCreateClient">
            <i class="fa-solid fa-plus"></i><span>登记终端</span>
          </button>
        </div>
      </div>

      <!-- Selection Banner -->
      <div v-if="selectedClientIds.length > 0" class="sec-selection-banner">
        <div class="selection-banner-text">
          <i class="fa-solid fa-circle-check" style="color: var(--accent-blue);"></i>
          <span>已选中 <strong>{{ selectedClientIds.length }}</strong> 个终端</span>
          <span v-if="selectedPendingClientIds.length > 0" class="selection-pending-badge">
            含 {{ selectedPendingClientIds.length }} 个待审批
          </span>
        </div>
        <div class="selection-banner-actions">
          <button
            v-if="!isViewer && selectedPendingClientIds.length > 0"
            type="button"
            class="btn-chat-primary"
            style="padding: 4px 12px; font-size: 0.82rem;"
            :disabled="batchApproving"
            @click="batchApproveSelected"
          >
            <i :class="batchApproving ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
            <span>一键批准 ({{ selectedPendingClientIds.length }})</span>
          </button>
          <button
            type="button"
            class="btn-secondary"
            style="padding: 4px 12px; font-size: 0.82rem;"
            @click="selectedClientIds = []"
          >
            取消全选
          </button>
        </div>
      </div>

      <div class="table-view-card users-table-card">
        <div v-if="clientLoading && !clients.length" class="users-empty-state">
          <div class="empty-icon-wrap"><i class="fa-solid fa-spinner fa-spin"></i></div>
          <h4>正在加载接入终端…</h4>
          <p>请稍候，正在从服务端获取终端列表</p>
        </div>
        <div v-else-if="!clients.length" class="users-empty-state">
          <div class="empty-icon-wrap"><i class="fa-solid fa-mobile-screen"></i></div>
          <h4>{{ hasClientFilters ? '没有匹配的接入终端' : '尚未登记接入终端' }}</h4>
          <p>{{ hasClientFilters ? '可尝试更换关键词或状态筛选' : '护栏策略可设为强制校验 SN / MAC，未知设备将按策略拦截或待审批' }}</p>
          <div v-if="hasClientFilters" class="empty-actions" style="margin-top: 12px;">
            <button type="button" class="btn-secondary" @click="clearClientFilters">
              <i class="fa-solid fa-filter-circle-xmark"></i>
              <span>清空筛选条件并查看全部</span>
            </button>
          </div>
        </div>
        <table v-else class="agent-table" :class="{ 'is-table-loading': clientLoading }">
          <thead>
            <tr>
              <th style="width: 44px; text-align: center;">
                <input
                  type="checkbox"
                  class="custom-table-checkbox"
                  :checked="isAllCurrentPageSelected"
                  :indeterminate.prop="isPartialCurrentPageSelected"
                  @change="toggleSelectAllCurrentPage"
                >
              </th>
              <th>标识</th>
              <th>所属账号</th>
              <th>类型</th>
              <th>标签</th>
              <th>独立限流 / 日配额</th>
              <th>状态</th>
              <th>最近活跃</th>
              <th style="text-align:right;">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in clients"
              :key="c.id"
              :class="{ 'row-selected': selectedClientIds.includes(c.id) }"
            >
              <td style="text-align: center;">
                <input
                  type="checkbox"
                  class="custom-table-checkbox"
                  :value="c.id"
                  v-model="selectedClientIds"
                >
              </td>
              <td><code class="sec-code">{{ c.clientId }}</code></td>
              <td>{{ accountLabel(c) }}</td>
              <td><span class="sec-client-type-badge">{{ c.clientType }}</span></td>
              <td>{{ c.label || '—' }}</td>
              <td>
                <div v-if="hasClientControls(c)" class="sec-quota-badge-row">
                  <span v-if="c.rateLimitRpm" class="sec-chip" title="专属每分钟并发限流">{{ c.rateLimitRpm }} RPM</span>
                  <span v-if="c.dailyTokenQuota" class="sec-chip sec-chip-quota" title="专属单机每日Token额度">{{ c.dailyTokenQuota.toLocaleString() }} T/日</span>
                  <span v-if="c.chatDailyLimit" class="sec-chip" :class="{ 'sec-chip-full': (c.chatCallsToday || 0) >= c.chatDailyLimit }" title="今日对话次数：已用 / 每日上限（每天 00:00 重置）">今日 {{ c.chatCallsToday || 0 }}/{{ c.chatDailyLimit }} 次</span>
                  <span v-if="c.chatCallLimit" class="sec-chip" :class="{ 'sec-chip-full': (c.chatCallsUsed || 0) >= c.chatCallLimit }" title="累计对话次数：已用 / 总上限">总 {{ c.chatCallsUsed || 0 }}/{{ c.chatCallLimit }} 次</span>
                  <span v-if="c.webSearchDailyLimit" class="sec-chip" :class="{ 'sec-chip-full': (c.webSearchToday || 0) >= c.webSearchDailyLimit }" title="今日联网搜索次数：已用 / 每日上限（每天 00:00 重置）"><i class="fa-solid fa-globe"></i> 今日 {{ c.webSearchToday || 0 }}/{{ c.webSearchDailyLimit }}</span>
                  <span v-if="c.webSearchLimit" class="sec-chip" :class="{ 'sec-chip-full': (c.webSearchUsed || 0) >= c.webSearchLimit }" title="累计联网搜索次数：已用 / 总上限"><i class="fa-solid fa-globe"></i> 总 {{ c.webSearchUsed || 0 }}/{{ c.webSearchLimit }}</span>
                  <span v-if="c.allowedHours" class="sec-chip" title="允许调用时段">{{ c.allowedHours }}</span>
                  <span v-if="c.maxInputChars" class="sec-chip" title="单次最大输入字符">≤{{ c.maxInputChars }} 字</span>
                </div>
                <span v-else class="sec-muted" title="沿用全局护栏策略配置">全局策略</span>
              </td>
              <td><span class="sec-status" :class="'st-' + (c.status || '').toLowerCase()">{{ statusLabel(c.status) }}</span></td>
              <td>{{ c.lastSeenAt ? formatTime(c.lastSeenAt) : '—' }}</td>
              <td style="text-align:right;">
                <div v-if="!isViewer" class="agent-actions sec-row-actions">
                  <button v-if="c.status === 'PENDING'" class="btn-card-action btn-chat-primary" title="批准启用" @click="setClientStatus(c, 'ACTIVE')">批准</button>
                  <button v-if="c.status === 'ACTIVE'" class="btn-card-action btn-action-icon" title="停用" @click="setClientStatus(c, 'DISABLED')"><i class="fa-solid fa-pause"></i></button>
                  <button v-else-if="c.status === 'DISABLED'" class="btn-card-action btn-action-icon" title="启用" @click="setClientStatus(c, 'ACTIVE')"><i class="fa-solid fa-play"></i></button>
                  <button v-if="c.status === 'PENDING'" class="btn-card-action btn-action-icon" title="拒绝并停用" @click="setClientStatus(c, 'DISABLED')"><i class="fa-solid fa-ban"></i></button>
                  <button class="btn-card-action btn-action-icon" title="编辑限流与配额" @click="openEditClient(c)"><i class="fa-solid fa-pen"></i></button>
                  <button
                    class="btn-card-action btn-action-icon"
                    :disabled="c.status !== 'ACTIVE'"
                    :title="c.status === 'ACTIVE' ? '设备管控：限流、配额、时段与对话次数' : '只有已启用的终端可以设置设备管控'"
                    @click="openControls(c)"
                  ><i class="fa-solid fa-sliders"></i></button>
                  <button class="btn-card-action btn-action-icon btn-action-danger" title="删除终端" @click="askDelete('client', c)"><i class="fa-regular fa-trash-can"></i></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <section v-if="clientPageResult.total > 0" class="pagination-container">
        <div class="page-summary">共 {{ clientPageResult.total }} 个终端 · 第 {{ clientPage }} / {{ clientTotalPages }} 页</div>
        <div class="pagination-controls">
          <select v-model.number="clientPageSize" class="page-size-select" aria-label="每页显示条数" :disabled="clientLoading">
            <option :value="10">10 条/页</option>
            <option :value="20">20 条/页</option>
            <option :value="50">50 条/页</option>
          </select>
          <button class="btn-page" :disabled="clientPage <= 1 || clientLoading" @click="changeClientPage(-1)"><i class="fa-solid fa-chevron-left"></i></button>
          <button v-for="n in pageNumbers(clientTotalPages, clientPage)" :key="'c'+n" class="btn-page" :class="{ active: n === clientPage }" :disabled="clientLoading" @click="goClientPage(n)">{{ n }}</button>
          <button class="btn-page" :disabled="clientPage >= clientTotalPages || clientLoading" @click="changeClientPage(1)"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
      </section>
    </section>

    <!-- Policy -->
    <section v-show="innerTab === 'policy'">
      <div class="sec-policy-grid" :class="{ 'sec-readonly': isViewer }">
        <div class="table-view-card sec-pad">
          <h3 class="sec-block-title">终端管控</h3>
          <div class="role-selector-radios">
            <label v-for="opt in clientPolicyOptions" :key="opt.id" class="role-radio-card" :class="{ selected: policy.clientPolicy === opt.id }">
              <input v-model="policy.clientPolicy" type="radio" :value="opt.id" :disabled="isViewer">
              <div class="radio-card-content">
                <div class="radio-title-row"><span class="radio-title">{{ opt.name }}</span></div>
                <p class="radio-desc">{{ opt.desc }}</p>
              </div>
            </label>
          </div>
        </div>
        <div class="table-view-card sec-pad">
          <h3 class="sec-block-title">限流与配额熔断</h3>
          <div class="form-item">
            <label class="form-label">
              <span>默认并发限流 (RPM)</span>
              <span class="sec-muted-hint">基于 Bucket4j 令牌桶</span>
            </label>
            <input v-model.number="policy.defaultRpm" type="number" min="1" class="modal-input" :disabled="isViewer">
            <p class="form-field-tip">每分钟允许的最大请求数，超出返回 HTTP 429 <code>rate_limited</code> 并带 <code>X-RateLimit-*</code> 标头。</p>
          </div>
          <div class="form-item">
            <label class="form-label">
              <span>每日 Token 熔断上限（成本保护）</span>
              <span class="sec-muted-hint">留空表示不限制日用量</span>
            </label>
            <input v-model.number="policy.defaultDailyTokens" type="number" min="1000" step="1000" class="modal-input" placeholder="例如：500000（留空不限）" :disabled="isViewer">
            <p class="form-field-tip">开发者账号今日累计 Token 消耗达到该值时，网关自动熔断切断，返回 HTTP 429 <code>quota_exceeded</code>。</p>
          </div>
          <div class="form-item">
            <label class="form-label">最大输入字符</label>
            <input v-model.number="policy.maxInputChars" type="number" min="256" class="modal-input" :disabled="isViewer">
          </div>
          <div class="form-item">
            <label class="form-label">
              <span>允许调用时段（工作时间窗）</span>
              <span class="sec-muted-hint">留空表示 24 小时开放</span>
            </label>
            <input v-model="policy.allowedHours" class="modal-input" placeholder="例如：08:00-20:00 或 09:00-18:00" :disabled="isViewer">
            <p class="form-field-tip">格式为 <code>HH:mm-HH:mm</code>，非指定时段调用将被安全网关拦截并返回 HTTP 403 <code>outside_allowed_hours</code>。</p>
          </div>
        </div>
        <div class="table-view-card sec-pad">
          <h3 class="sec-block-title">内容护栏</h3>
          <label class="custom-checkbox-row"><input v-model="policy.piiMask" type="checkbox" :disabled="isViewer"><span class="checkbox-text">PII 脱敏</span></label>
          <label class="custom-checkbox-row"><input v-model="policy.outputGuard" type="checkbox" :disabled="isViewer"><span class="checkbox-text">输出复检</span></label>
          <div class="form-item" style="margin-top:12px;">
            <label class="form-label">敏感词（逗号分隔）</label>
            <textarea v-model="sensitiveText" class="modal-input" rows="3" placeholder="例如：违禁词A, 违禁词B" :disabled="isViewer"></textarea>
          </div>
          <div class="form-item">
            <label class="form-label">命中动作</label>
            <select v-model="policy.sensitiveAction" class="form-control-styled" :disabled="isViewer">
              <option value="BLOCK">拦截</option>
              <option value="MASK">脱敏</option>
              <option value="LOG">仅记录</option>
            </select>
          </div>
        </div>
      </div>
      <div v-if="!isViewer" class="sec-save-bar">
        <button type="button" class="btn-create-agent" :disabled="savingPolicy" @click="savePolicy">
          <i :class="savingPolicy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-floppy-disk'"></i>
          <span>{{ savingPolicy ? '保存中...' : '保存并立即生效' }}</span>
        </button>
      </div>
    </section>

    <!-- Audit -->
    <section v-show="innerTab === 'audit'" class="sec-block">
      <div class="audit-toolbar">
        <div class="audit-filter-group">
          <label class="audit-filter-item">
            <span class="audit-filter-label">风险等级</span>
            <select v-model="auditFilterRisk" class="filter-select-sm" @change="auditPage = 1; loadAudit()">
              <option value="">全部风险</option>
              <option value="HIGH">高危 (HIGH)</option>
              <option value="MEDIUM">中危 (MEDIUM)</option>
              <option value="LOW">低危 (LOW)</option>
            </select>
          </label>
          <label class="audit-filter-item">
            <span class="audit-filter-label">执行结果</span>
            <select v-model="auditFilterResult" class="filter-select-sm" @change="auditPage = 1; loadAudit()">
              <option value="">全部结果</option>
              <option value="SUCCESS">成功 (SUCCESS)</option>
              <option value="WARNING">告警 (WARNING)</option>
              <option value="DENIED">已拦截 (DENIED)</option>
              <option value="BLOCKED">内容阻断 (BLOCKED)</option>
              <option value="ERROR">执行异常 (ERROR)</option>
            </select>
          </label>
          <button
            v-if="auditFilterRisk || auditFilterResult"
            type="button"
            class="btn-outline-action audit-reset-btn"
            @click="auditFilterRisk = ''; auditFilterResult = ''; auditPage = 1; loadAudit()"
          >
            <i class="fa-solid fa-filter-circle-xmark"></i>
            <span>重置</span>
          </button>
        </div>
        <div class="audit-toolbar-actions">
          <button type="button" class="btn-outline-action" @click="exportAuditCsv">
            <i class="fa-solid fa-file-export"></i>
            <span>导出审计 CSV</span>
          </button>
          <button type="button" class="btn-outline-action" @click="loadAudit">
            <i class="fa-solid fa-rotate"></i>
            <span>刷新</span>
          </button>
        </div>
      </div>

      <div class="table-view-card users-table-card">
        <div v-if="!auditEvents.length" class="users-empty-state">
          <div class="empty-icon-wrap"><i class="fa-solid fa-clipboard-list"></i></div>
          <h4>暂无审计记录</h4>
          <p>开放调用、凭证签发、安全阻断与管理操作会按发生时间出现在这里</p>
        </div>
        <table v-else class="agent-table">
          <thead>
            <tr>
              <th>时间</th>
              <th>操作主体</th>
              <th>动作行为</th>
              <th>结果</th>
              <th>风险等级</th>
              <th>原因码</th>
              <th>关联资源</th>
              <th>IP / 请求ID</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ev in auditEvents" :key="ev.id">
              <td style="white-space: nowrap;">{{ formatTime(ev.occurredAt) }}</td>
              <td>
                <span class="badge-tag-mono" style="font-size: 11px;">{{ ev.actorType }}</span>
                <span v-if="ev.actorUserId" style="margin-left: 4px; font-size: 12px; color: var(--text-muted);">{{ ev.actorUserId }}</span>
              </td>
              <td><code style="font-size: 12px;">{{ ev.action }}</code></td>
              <td><span class="sec-status" :class="'st-' + (ev.result || '').toLowerCase()">{{ statusLabel(ev.result) }}</span></td>
              <td>
                <span v-if="ev.riskLevel === 'HIGH'" class="status-badge danger" style="font-size: 11px;">高危</span>
                <span v-else-if="ev.riskLevel === 'MEDIUM'" class="status-badge warning" style="font-size: 11px;">中危</span>
                <span v-else class="status-badge success" style="font-size: 11px;">低危</span>
              </td>
              <td><span style="font-size: 12px; color: var(--text-secondary);">{{ ev.reasonCode || '—' }}</span></td>
              <td>
                <span v-if="ev.resourceType" style="font-size: 12px;">{{ ev.resourceType }} <span v-if="ev.resourceId" style="color: var(--text-muted);">#{{ ev.resourceId }}</span></span>
                <span v-else style="color: var(--text-muted);">—</span>
              </td>
              <td style="font-size: 11px; color: var(--text-muted);">
                <div>{{ ev.clientIp || '127.0.0.1' }}</div>
                <div v-if="ev.requestId" style="font-family: monospace; font-size: 10px;">{{ ev.requestId }}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <section v-if="auditPageResult.total" class="pagination-container">
        <div class="page-summary">共 {{ auditPageResult.total }} 条 · 第 {{ auditPage }} / {{ Math.max(1, auditPageResult.totalPages || 1) }} 页</div>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="auditPage <= 1" @click="changeAuditPage(-1)"><i class="fa-solid fa-chevron-left"></i></button>
          <button v-for="n in pageNumbers(Math.max(1, auditPageResult.totalPages || 1), auditPage)" :key="'a'+n" class="btn-page" :class="{ active: n === auditPage }" @click="auditPage = n; loadAudit()">{{ n }}</button>
          <button class="btn-page" :disabled="auditPage >= (auditPageResult.totalPages || 1)" @click="changeAuditPage(1)"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
      </section>
    </section>

    <!-- Identity -->
    <section v-show="innerTab === 'identity'">
      <div class="sec-split">
        <div class="table-view-card" v-if="isSuperAdmin">
          <div class="sec-card-head">
            <h3>对接通道</h3>
            <button class="btn-create-user" @click="openProviderModal"><i class="fa-solid fa-plus"></i><span>新建</span></button>
          </div>
          <div v-if="!providers.length" class="users-empty-state">
            <div class="empty-icon-wrap"><i class="fa-solid fa-plug"></i></div>
            <h4>尚未配置第三方</h4>
            <p>创建开发者时可按通道出站开户或绑定</p>
          </div>
          <div v-for="p in providers" :key="p.id" class="sec-provider-row">
            <div>
              <div class="sec-name">{{ p.name }}</div>
              <div class="sec-muted">{{ p.code }} · {{ directionLabel(p.direction) }} · {{ p.enabled ? '启用' : '停用' }}</div>
            </div>
            <div class="agent-actions sec-row-actions">
              <button class="btn-card-action" @click="probeProvider(p)">探测</button>
              <button class="btn-card-action" @click="editProvider(p)">编辑</button>
              <button class="btn-card-action btn-action-icon btn-action-danger" title="删除通道" @click="askDelete('provider', p)"><i class="fa-regular fa-trash-can"></i></button>
            </div>
          </div>
        </div>
        <div class="table-view-card">
          <div class="sec-card-head">
            <h3>账号绑定</h3>
            <button v-if="!isViewer" class="btn-create-user" @click="openBindModal"><i class="fa-solid fa-link"></i><span>绑定</span></button>
          </div>
          <div v-if="!identities.length" class="users-empty-state">
            <div class="empty-icon-wrap"><i class="fa-solid fa-link"></i></div>
            <h4>还没有外部账号绑定</h4>
            <p>可手动登记，或在创建开发者时按通道自动开户</p>
          </div>
          <div v-for="item in identities" :key="item.id" class="sec-provider-row">
            <div>
              <div class="sec-name">{{ item.displayName || item.externalId }}</div>
              <div class="sec-muted">{{ item.providerCode }} · {{ item.bindSource }} · {{ statusLabel(item.status) }}</div>
              <div v-if="item.lastSyncError" class="sec-error">{{ item.lastSyncError }}</div>
            </div>
            <div class="agent-actions sec-row-actions">
              <button v-if="item.status !== 'ACTIVE'" class="btn-card-action" @click="syncIdentity(item)">同步</button>
              <button class="btn-card-action btn-action-danger" @click="askDelete('identity', item)">解绑</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Docs (API Reference & Interactive Explorer) -->
    <section v-show="innerTab === 'docs'" class="sec-block">
      <OpenApiDocExplorer
        :keys="keys"
        :clients="clients"
        :agents="agents"
        :workflows="pickerWorkflows"
        :policy="policy"
      />
    </section>

    <!-- Usage Metrics -->
    <section v-show="innerTab === 'usage'" class="sec-block">
      <!-- Toolbar / Time Range Selector -->
      <div class="users-toolbar">
        <div class="usage-title-row">
          <h3><i class="fa-solid fa-chart-line" style="color: var(--accent-blue);"></i> API 调用与 Token 消耗统计</h3>
          <span class="sec-muted">多维事实聚合记录与实时调用流水分析</span>
        </div>
        <div class="usage-toolbar-actions">
          <div class="overview-date-filter">
            <button type="button" class="btn-time-range" :class="{ active: usageRange === 'today' }" @click="changeUsageRange('today')">今日</button>
            <button type="button" class="btn-time-range" :class="{ active: usageRange === '7d' }" @click="changeUsageRange('7d')">近7天</button>
            <button type="button" class="btn-time-range" :class="{ active: usageRange === '30d' }" @click="changeUsageRange('30d')">近30天</button>
          </div>
          <button class="btn-users-refresh" title="刷新数据" :disabled="loadingUsage" @click="loadUsage">
            <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': loadingUsage }"></i>
          </button>
        </div>
      </div>

      <!-- Multi-dimensional Filter Bar: Agent ID, Terminal Type/Identifier, Date Range -->
      <form class="usage-filter-bar" @submit.prevent="applyUsageFilters">
        <div class="usage-filter-field">
          <label class="usage-filter-label">智能体 ID</label>
          <div class="usage-input-wrap">
            <i class="fa-solid fa-robot usage-input-icon"></i>
            <input
              v-model.trim="usageAgentId"
              type="search"
              autocomplete="off"
              class="usage-filter-input"
              placeholder="输入智能体 ID，如 agent-f699f346"
            >
          </div>
        </div>

        <div class="usage-filter-field usage-filter-type">
          <label class="usage-filter-label">终端类型</label>
          <select v-model="usageClientType" class="usage-filter-select" @change="applyUsageFilters">
            <option value="">全部类型</option>
            <option value="SN">SN</option>
            <option value="MAC">MAC</option>
            <option value="IMEI">IMEI</option>
            <option value="APP_ID">APP_ID</option>
            <option value="CUSTOM_KEY">CUSTOM_KEY</option>
          </select>
        </div>

        <div class="usage-filter-field">
          <label class="usage-filter-label">终端标识 / 标签</label>
          <div class="usage-input-wrap">
            <i class="fa-solid fa-microchip usage-input-icon"></i>
            <input
              v-model.trim="usageClientKeyword"
              type="search"
              autocomplete="off"
              class="usage-filter-input"
              :placeholder="usageClientPlaceholder"
            >
          </div>
        </div>

        <div class="usage-filter-field usage-filter-dates">
          <label class="usage-filter-label">日期跨度</label>
          <div class="usage-date-range">
            <input
              v-model="usageFrom"
              type="date"
              class="usage-date-input"
              :max="usageTo || undefined"
              @change="onCustomDateChange"
            >
            <span class="usage-date-sep">至</span>
            <input
              v-model="usageTo"
              type="date"
              class="usage-date-input"
              :min="usageFrom || undefined"
              @change="onCustomDateChange"
            >
          </div>
        </div>

        <div class="usage-filter-actions">
          <button type="submit" class="btn-create-user usage-btn-query" :disabled="loadingUsage">
            <i class="fa-solid fa-magnifying-glass"></i>
            <span>查询</span>
          </button>
          <button
            v-if="hasUsageFilters"
            type="button"
            class="btn-secondary usage-btn-reset"
            :disabled="loadingUsage"
            @click="resetUsageFilters"
          >
            <i class="fa-solid fa-rotate-left"></i>
            <span>重置</span>
          </button>
        </div>
      </form>

      <!-- Metric Cards Grid -->
      <div class="users-metrics-grid" style="grid-template-columns: repeat(5, 1fr);">
        <div class="user-metric-card">
          <div class="metric-icon-box metric-icon-total"><i class="fa-solid fa-bolt"></i></div>
          <div class="metric-info">
            <span class="metric-label">API 总调用量</span>
            <span class="metric-value">{{ usageSummary.calls || 0 }}</span>
          </div>
        </div>
        <div class="user-metric-card">
          <div class="metric-icon-box" style="background: rgba(59, 130, 246, 0.15); color: #60a5fa;">
            <i class="fa-regular fa-comments"></i>
          </div>
          <div class="metric-info">
            <span class="metric-label">对话请求 / 消息</span>
            <span class="metric-value">{{ usageSummary.chatCalls || 0 }} <small style="font-size: 0.72rem; color: var(--text-muted);">/ {{ usageSummary.messages || 0 }}条</small></span>
          </div>
        </div>
        <div class="user-metric-card">
          <div class="metric-icon-box metric-icon-admin"><i class="fa-solid fa-coins"></i></div>
          <div class="metric-info">
            <span class="metric-label">消耗 Tokens</span>
            <span class="metric-value">{{ ((usageSummary.promptTokens || 0) + (usageSummary.completionTokens || 0)).toLocaleString() }}</span>
            <span class="metric-sub-label">入: {{ (usageSummary.promptTokens || 0).toLocaleString() }} · 出: {{ (usageSummary.completionTokens || 0).toLocaleString() }}</span>
          </div>
        </div>
        <div class="user-metric-card">
          <div class="metric-icon-box" style="background: rgba(244, 63, 94, 0.12); color: var(--accent-rose);">
            <i class="fa-solid fa-shield-halved"></i>
          </div>
          <div class="metric-info">
            <span class="metric-label">护栏拦截 / 异常</span>
            <span class="metric-value" style="color: var(--accent-rose);">{{ usageSummary.denied || 0 }} <small style="font-size: 0.72rem; color: var(--text-muted);">/ {{ usageSummary.errors || 0 }}错</small></span>
          </div>
        </div>
        <div class="user-metric-card">
          <div class="metric-icon-box metric-icon-dev"><i class="fa-solid fa-stopwatch"></i></div>
          <div class="metric-info">
            <span class="metric-label">平均响应耗时</span>
            <span class="metric-value">{{ avgLatencyText }}</span>
          </div>
        </div>
      </div>

      <!-- Sub-Tab Switcher: Daily Fact Table vs Realtime Call Logs -->
      <div class="sec-sub-tabs-row">
        <div class="sec-sub-tabs">
          <button type="button" class="btn-sub-tab" :class="{ active: usageSubTab === 'daily' }" @click="usageSubTab = 'daily'">
            <i class="fa-solid fa-table-cells"></i> 按日聚合事实表 ({{ usageDailyList.length }}条)
          </button>
          <button type="button" class="btn-sub-tab" :class="{ active: usageSubTab === 'logs' }" @click="usageSubTab = 'logs'">
            <i class="fa-solid fa-list-ul"></i> 实时调用流水 (最新{{ usageLogsResult.total }}条)
          </button>
        </div>
      </div>

      <!-- Daily Fact Table View -->
      <div v-show="usageSubTab === 'daily'" class="table-view-card users-table-card">
        <div v-if="loadingUsage && !usageDailyList.length" class="users-loading-state">
          <i class="fa-solid fa-circle-notch fa-spin"></i>
          <span>加载用量统计数据...</span>
        </div>
        <div v-else-if="!usageDailyList.length" class="users-empty-state">
          <div class="empty-icon-wrap"><i class="fa-solid fa-chart-simple"></i></div>
          <h4>选定时间段内暂无调用数据</h4>
          <p>请按「接入文档」发起一次 API 对话或检索调用，系统将自动汇总事实记录</p>
        </div>
        <table v-else class="agent-table">
          <thead>
            <tr>
              <th>统计日期</th>
              <th>智能体 ID</th>
              <th>凭证 ID</th>
              <th>终端设备</th>
              <th>总调用量</th>
              <th>对话次数</th>
              <th>输入 Tokens</th>
              <th>输出 Tokens</th>
              <th>安全拦截</th>
              <th>异常数</th>
              <th>平均耗时</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in pagedUsageDailyList" :key="item.id">
              <td style="font-weight: 600;">{{ item.statDate }}</td>
              <td><code>{{ item.agentId || '—' }}</code></td>
              <td><code>{{ item.apiKeyId ? item.apiKeyId.slice(0, 10) + '...' : '—' }}</code></td>
              <td>
                <span v-if="item.clientCredentialId" class="sec-status st-success" :title="clientDisplayTitle(item.clientCredentialId)">
                  {{ formatClientDisplay(item.clientCredentialId) }}
                </span>
                <span v-else class="sec-muted">—</span>
              </td>
              <td style="font-weight: 700; color: var(--accent-blue);">{{ item.calls }}</td>
              <td>{{ item.chatCalls }}</td>
              <td>{{ (item.promptTokens || 0).toLocaleString() }}</td>
              <td>{{ (item.completionTokens || 0).toLocaleString() }}</td>
              <td>
                <span v-if="item.denied > 0" class="sec-status st-denied">{{ item.denied }}</span>
                <span v-else class="sec-muted">0</span>
              </td>
              <td>
                <span v-if="item.errors > 0" class="sec-status st-error">{{ item.errors }}</span>
                <span v-else class="sec-muted">0</span>
              </td>
              <td>{{ item.calls ? Math.round(item.latencySumMs / item.calls) + ' ms' : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <!-- Daily Fact Table Pager -->
      <section v-if="usageSubTab === 'daily' && usageDailyList.length" class="pagination-container">
        <div class="page-summary">共 {{ usageDailyList.length }} 条 · 第 {{ usageDailyPage }} / {{ usageDailyTotalPages }} 页</div>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="usageDailyPage <= 1" @click="usageDailyPage--"><i class="fa-solid fa-chevron-left"></i></button>
          <button v-for="n in pageNumbers(usageDailyTotalPages, usageDailyPage)" :key="'ud'+n" class="btn-page" :class="{ active: n === usageDailyPage }" @click="usageDailyPage = n">{{ n }}</button>
          <button class="btn-page" :disabled="usageDailyPage >= usageDailyTotalPages" @click="usageDailyPage++"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
      </section>

      <!-- Realtime Call Logs View -->
      <div v-show="usageSubTab === 'logs'" class="table-view-card users-table-card">
        <div v-if="!usageLogs.length" class="users-empty-state">
          <div class="empty-icon-wrap"><i class="fa-solid fa-clipboard-list"></i></div>
          <h4>暂无调用流水日志</h4>
          <p>每笔经过网关与鉴权链的请求明细均会实时保存于此处供排查分析</p>
        </div>
        <table v-else class="agent-table">
          <thead>
            <tr>
              <th>时间</th>
              <th>智能体 ID</th>
              <th>端点 (Endpoint)</th>
              <th>HTTP 状态</th>
              <th>耗时</th>
              <th>Tokens</th>
              <th>模型</th>
              <th>终端 / 用户</th>
              <th>拦截原因</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in usageLogs" :key="log.id">
              <td>{{ formatTime(log.ts) }}</td>
              <td><code>{{ log.agentId || '—' }}</code></td>
              <td><code>{{ log.endpoint }}</code></td>
              <td>
                <span class="sec-status" :class="httpStatusClass(log.httpStatus)">
                  {{ log.httpStatus }}
                </span>
              </td>
              <td>{{ log.latencyMs }} ms</td>
              <td>{{ ((log.promptTokens || 0) + (log.completionTokens || 0)).toLocaleString() }}</td>
              <td><span class="sec-muted">{{ log.model || '—' }}</span></td>
              <td>
                <div v-if="log.clientCredentialId || log.endUser">
                  <div v-if="log.clientCredentialId" class="sec-name" :title="clientDisplayTitle(log.clientCredentialId)">{{ formatClientDisplay(log.clientCredentialId) }}</div>
                  <div v-if="log.endUser" class="sec-muted">用户: {{ log.endUser }}</div>
                </div>
                <span v-else class="sec-muted">—</span>
              </td>
              <td>
                <span v-if="log.denyReason" class="sec-error">{{ log.denyReason }}</span>
                <span v-else class="sec-muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <!-- Logs Pager -->
      <section v-if="usageSubTab === 'logs' && usageLogsResult.total" class="pagination-container">
        <div class="page-summary">共 {{ usageLogsResult.total }} 条 · 第 {{ usageLogsPage }} / {{ Math.max(1, usageLogsResult.totalPages || 1) }} 页</div>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="usageLogsPage <= 1" @click="changeUsageLogsPage(-1)"><i class="fa-solid fa-chevron-left"></i></button>
          <button v-for="n in pageNumbers(Math.max(1, usageLogsResult.totalPages || 1), usageLogsPage)" :key="'ul'+n" class="btn-page" :class="{ active: n === usageLogsPage }" @click="setUsageLogsPage(n)">{{ n }}</button>
          <button class="btn-page" :disabled="usageLogsPage >= (usageLogsResult.totalPages || 1)" @click="changeUsageLogsPage(1)"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
      </section>
    </section>

    <!-- Alert Rules Section -->
    <section v-show="innerTab === 'alerts'" class="sec-block">
      <div class="sec-card-head" style="margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
        <div>
          <h3 style="margin: 0; font-size: 1.15rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
            <i class="fa-solid fa-bell" style="color: var(--accent-amber);"></i> 实时告警与通知规则
          </h3>
          <p class="sec-help" style="margin: 4px 0 0 0;">监控高危调用拦截、拒绝率激增与配额熔断，通过 Webhook 实时通知运营与安全团队</p>
        </div>
        <div style="display: flex; gap: 8px;">
          <button v-if="!isViewer" class="btn-create-agent" @click="openCreateAlertModal">
            <i class="fa-solid fa-plus"></i> 新建告警规则
          </button>
          <button class="btn-filter-pill" @click="loadAlertRules">
            <i class="fa-solid fa-rotate"></i> 刷新
          </button>
        </div>
      </div>

      <div class="table-view-card users-table-card">
        <div v-if="!alertRules.length" class="users-empty-state">
          <div class="empty-icon-wrap"><i class="fa-regular fa-bell-slash"></i></div>
          <h4>暂无告警规则</h4>
          <p>点击上方「新建告警规则」添加基于指标阈值的 Webhook 监控规则</p>
        </div>
        <table v-else class="agent-table">
          <thead>
            <tr>
              <th>规则名称</th>
              <th>监控指标</th>
              <th>触发阈值</th>
              <th>统计窗口</th>
              <th>Webhook 地址</th>
              <th>静默期</th>
              <th>上次触发</th>
              <th>启用状态</th>
              <th style="text-align: right;">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in alertRules" :key="r.id">
              <td style="font-weight: 600; color: var(--text-primary);">{{ r.name }}</td>
              <td>
                <span class="badge-tag-mono" style="font-size: 11px;">{{ alertMetricLabel(r.metric) }}</span>
              </td>
              <td>
                <span style="font-weight: 600; color: var(--accent-rose);">
                  {{ r.metric === 'CALL_DENIED_RATE' ? (r.threshold * 100).toFixed(0) + '%' : r.threshold }}
                </span>
              </td>
              <td>{{ r.timeWindowMinutes }} 分钟</td>
              <td style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" :title="r.webhookUrl">
                <code style="font-size: 11px;">{{ r.webhookUrl }}</code>
              </td>
              <td>{{ r.silenceMinutes }} 分钟</td>
              <td>{{ formatTime(r.lastTriggeredAt) }}</td>
              <td>
                <span class="sec-status" :class="r.enabled ? 'st-active' : 'st-disabled'">
                  {{ r.enabled ? '已启用' : '已停用' }}
                </span>
              </td>
              <td style="text-align: right;">
                <div v-if="!isViewer" class="agent-actions sec-row-actions">
                  <button class="btn-card-action btn-action-icon" title="测试 Webhook 发送" @click="testAlertWebhook(r)">
                    <i class="fa-solid fa-paper-plane"></i>
                  </button>
                  <button class="btn-card-action btn-action-icon" title="编辑" @click="editAlertRule(r)">
                    <i class="fa-solid fa-pen"></i>
                  </button>
                  <button class="btn-card-action btn-action-icon btn-action-danger" title="删除" @click="deleteAlertRule(r)">
                    <i class="fa-regular fa-trash-can"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- About (Super Admin Only) -->
    <section v-if="isSuperAdmin" v-show="innerTab === 'about'" class="sec-block">
      <AboutPanel ref="aboutPanelRef" />
    </section>
  </div>

  <!-- Create / Edit Key Modal -->
  <div v-if="keyModalOpen" class="modal-backdrop open" @click.self="!savingKey && (keyModalOpen = false)">
    <div class="modal-dialog key-modal-dialog">
      <form @submit.prevent="submitKeyForm">
        <div class="modal-header">
          <h3>
            <i :class="editingKey ? 'fa-solid fa-sliders' : 'fa-solid fa-key'"></i>
            {{ editingKey ? '编辑开放凭证' : '签发开放凭证' }}
          </h3>
          <button type="button" class="btn-modal-close" aria-label="关闭" @click="!savingKey && (keyModalOpen = false)"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body key-modal-body">
          <div class="key-modal-cols">
            <!-- 左栏：基本信息、配额有效期与权限范围 -->
            <section class="key-modal-col">
              <div class="key-col-title">基本信息与权限</div>
              <div v-if="editingKey" class="key-edit-summary">
                <div class="key-edit-summary-top">
                  <code class="key-prefix-chip">{{ editingKey.keyPrefix }}…</code>
                  <span class="key-owner-pill">
                    <i class="fa-regular fa-user"></i>
                    <span>{{ accountLabel(editingKey) }}</span>
                  </span>
                  <span class="key-state-pill" :class="expired(editingKey) && ['ACTIVE','ROTATING'].includes(editingKey.status) ? 'st-expired' : 'st-' + editingKey.status?.toLowerCase()">
                    <span class="key-state-dot"></span>
                    <span>{{ expired(editingKey) && ['ACTIVE','ROTATING'].includes(editingKey.status) ? '已过期' : statusLabel(editingKey.status) }}</span>
                  </span>
                  <span class="key-summary-usage">今日已用 <b>{{ tokenCount(editingKey.todayTokens) }}</b> Token</span>
                </div>
              </div>
              <div class="form-item">
                <label class="form-label" for="key-form-name">凭证名称</label>
                <input id="key-form-name" v-model="keyForm.name" class="modal-input" maxlength="100" required placeholder="例如：生产-设备网关">
              </div>
              <div class="key-form-row">
                <div class="form-item">
                  <label class="form-label" for="expiry-choice">有效期</label>
                  <select id="expiry-choice" v-model="expiryChoice" class="modal-input" required>
                    <option v-if="editingKey && editingKey.effectiveExpiryMs" value="keep">
                      保持不变（{{ expiryText(editingKey.effectiveExpiryMs).slice(0,16) }}）
                    </option>
                    <option value="permanent">永久有效</option>
                    <option v-for="days in [7,30,90]" :key="days" :value="String(days)">{{ editingKey?.effectiveExpiryMs > clockNow ? '顺延 ' : '设为 ' }}{{ days }} 天</option>
                    <option value="custom">自定义到期时间</option>
                  </select>
                  <input v-if="expiryChoice === 'custom'" v-model="expiryLocal" required type="datetime-local" step="1" class="modal-input" aria-label="自定义到期时间" style="margin-top:6px">
                  <div class="sec-muted key-field-hint" v-if="expiryChoice !== 'permanent' && expiryChoice !== 'keep'">
                    本地时间 · {{ expiryEnd ? expiryText(expiryEnd) : '请选择未来的日期和时间' }}
                  </div>
                  <div class="sec-muted key-field-hint" v-else-if="editingKey && expired(editingKey) && expiryChoice !== 'keep'">
                    保存后原 Key 将恢复有效{{ editingKey.status === 'DISABLED' ? '（仍为停用状态）' : '' }}
                  </div>
                </div>
                <div class="form-item">
                  <div class="key-label-between">
                    <label class="form-label" for="issue-quota">每日 Token 配额</label>
                    <label class="key-unlimited-check">
                      <input type="checkbox" v-model="keyQuotaUnlimited">
                      <span>不限制</span>
                    </label>
                  </div>
                  <input
                    v-if="!keyQuotaUnlimited"
                    id="issue-quota"
                    v-model.number="issueQuota"
                    class="modal-input"
                    type="number"
                    min="1"
                    step="1"
                    max="9007199254740991"
                    required
                    placeholder="请输入每日 Token 上限"
                  >
                  <div v-else class="key-unlimited-box">不限制此凭证的每日 Token 用量</div>
                  <p v-if="editingKey && !keyQuotaUnlimited && issueQuota > 0 && issueQuota <= (editingKey.todayTokens || 0)" class="expiry-red key-field-hint">
                    新额度已用完，保存后会被限额。
                  </p>
                </div>
              </div>
              <div class="form-item">
                <div class="key-label-between">
                  <label class="form-label">权限范围</label>
                  <span class="key-selected-badge">已选 {{ keyForm.scopes.length }} / {{ scopeOptions.length }}</span>
                </div>
                <p class="sec-muted key-col-hint">目前开放接口校验「对话」「调用工作流」和工作流的「读会话」，其余勾选视为预授权。</p>
                <div class="sec-scope-grid key-scope-grid">
                  <label
                    v-for="s in scopeOptions"
                    :key="s.id"
                    class="sec-scope-card key-scope-card"
                    :class="{ selected: keyForm.scopes.includes(s.id) }"
                    :title="s.desc"
                  >
                    <input type="checkbox" :value="s.id" v-model="keyForm.scopes">
                    <div class="key-scope-card-body">
                      <div class="sec-scope-name">{{ s.name }} <code>{{ s.id }}</code></div>
                      <div class="sec-muted key-scope-desc">{{ s.desc }}</div>
                    </div>
                  </label>
                </div>
              </div>
              <div v-if="keyForm.scopes.includes('workflows:run')" class="form-item">
                <div class="key-label-between">
                  <span class="form-label" id="key-wf-label">工作流范围{{ keyWorkflowScopeRequired ? '（必选）' : '' }}</span>
                  <span class="key-selected-badge">{{ keyForm.workflowScope.length ? '已选 ' + keyForm.workflowScope.length + ' 个' : (keyWorkflowScopeRequired ? '尚未选择' : '全部工作流') }}</span>
                </div>
                <div class="key-workflow-list" role="group" aria-labelledby="key-wf-label">
                  <label v-for="w in pickerWorkflows" :key="w.id" class="sec-agent-row" :class="{ selected: keyForm.workflowScope.includes(w.id) }">
                    <input type="checkbox" :value="w.id" v-model="keyForm.workflowScope">
                    <span class="sec-name">{{ w.name }}</span>
                    <span class="sec-muted">{{ w.releaseState === 'ONLINE' ? '已上线' : '未上线' }}</span>
                  </label>
                  <div v-if="!pickerWorkflows.length" class="sec-empty">还没有工作流</div>
                </div>
              </div>
            </section>

            <!-- 右栏：智能体范围 -->
            <section class="key-modal-col key-modal-col-right">
              <div class="key-label-between key-col-title-row">
                <span class="key-col-title">{{ keyAgentScopeRequired ? '智能体范围（必选）' : '智能体范围' }}</span>
                <span class="key-selected-badge">{{ keyForm.agentScope.length ? '已选 ' + keyForm.agentScope.length + ' 个' : (keyAgentScopeRequired ? '尚未选择' : '全部可运行') }}</span>
              </div>
              <p class="sec-muted key-col-hint">
                {{ keyAgentScopeRequired ? '超级管理员凭证必须指定第三方能调用的智能体。' : '不选则该开发者可运行的全部智能体都能使用这把 Key。' }}
              </p>
              <div class="sec-agent-picker key-agent-picker">
                <div class="sec-agent-toolbar">
                  <div class="users-search-box" style="width: auto; flex: 1;">
                    <i class="fa-solid fa-magnifying-glass search-icon"></i>
                    <input v-model="agentPickerQuery" class="users-search-input" placeholder="搜索名称或标识...">
                  </div>
                  <button type="button" class="btn-secondary" @click="selectFilteredAgents">全选筛选</button>
                  <button type="button" class="btn-secondary" @click="keyForm.agentScope = []">清空</button>
                </div>
                <div v-if="selectedAgents.length" class="sec-agent-chips">
                  <button
                    v-for="a in visibleSelectedAgents"
                    :key="a.id"
                    type="button"
                    class="sec-chip sec-chip-action"
                    :title="'移除 ' + a.name"
                    @click="toggleAgent(a.id)"
                  >
                    {{ a.name }} <i class="fa-solid fa-xmark"></i>
                  </button>
                  <span v-if="selectedAgents.length > 6" class="sec-muted">还有 {{ selectedAgents.length - 6 }} 个</span>
                </div>
                <div v-else class="sec-agent-empty-hint">{{ keyAgentScopeRequired ? '尚未选择智能体' : '未选择，将覆盖该开发者可运行的全部智能体' }}</div>
                <div class="sec-agent-list key-agent-list">
                  <label v-for="a in pagedPickerAgents" :key="a.id" class="sec-agent-row" :class="{ selected: keyForm.agentScope.includes(a.id) }">
                    <input type="checkbox" :value="a.id" v-model="keyForm.agentScope">
                    <span class="sec-name">{{ a.name }}</span>
                    <span class="sec-muted">{{ a.code || a.category || '' }}</span>
                  </label>
                  <div v-if="!filteredPickerAgents.length" class="sec-empty">没有匹配的智能体</div>
                </div>
                <div v-if="filteredPickerAgents.length" class="sec-agent-pager">
                  <span>共 {{ filteredPickerAgents.length }} 个 · 第 {{ agentPickerPage }} / {{ agentPickerTotalPages }} 页</span>
                  <div class="pagination-controls">
                    <button type="button" class="btn-page" :disabled="agentPickerPage <= 1" @click="agentPickerPage--"><i class="fa-solid fa-chevron-left"></i></button>
                    <button type="button" class="btn-page" :disabled="agentPickerPage >= agentPickerTotalPages" @click="agentPickerPage++"><i class="fa-solid fa-chevron-right"></i></button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
        <div class="modal-footer key-modal-footer">
          <span v-if="editingKey" class="key-footer-note">
            <i class="fa-regular fa-circle-check"></i> 保留原 Key，保存后立即生效且今日用量不清零
          </span>
          <span v-else class="key-footer-note">签发后明文密钥仅显示一次，请妥善保管</span>
          <div class="key-footer-actions">
            <button type="button" class="btn-secondary" :disabled="savingKey" @click="keyModalOpen = false">取消</button>
            <button type="submit" class="btn-create-agent" :disabled="savingKey">
              <i :class="savingKey ? 'fa-solid fa-spinner fa-spin' : (editingKey ? 'fa-solid fa-check' : 'fa-solid fa-key')"></i>
              <span>{{ savingKey ? (editingKey ? '保存中...' : '签发中...') : (editingKey ? '保存修改' : '确认签发') }}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>

  <div v-if="plaintextModal.open" class="modal-backdrop open">
    <div class="modal-dialog">
      <div class="modal-header">
        <h3><i class="fa-solid fa-lock"></i> 请立即保存密钥</h3>
      </div>
      <div class="modal-body">
        <p class="sec-help">明文只显示一次，关闭后无法再查看。</p>
        <code class="sec-plaintext">{{ plaintextModal.value }}</code>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" @click="plaintextModal.open = false">我已保存</button>
        <button type="button" class="btn-create-agent" @click="copyPlaintext">
          <i class="fa-regular fa-copy"></i>
          <span>复制密钥</span>
        </button>
      </div>
    </div>
  </div>

  <div v-if="clientModalOpen" class="modal-backdrop open" @click.self="clientModalOpen = false">
    <div class="modal-dialog" style="max-width: 520px;">
      <div class="modal-header">
        <h3><i class="fa-solid fa-mobile-screen"></i> {{ clientForm.id ? '编辑接入终端' : '登记接入终端' }}</h3>
        <button class="btn-modal-close" @click="clientModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form class="modal-body" @submit.prevent="saveClient">
        <div class="form-item">
          <label class="form-label">类型</label>
          <select v-model="clientForm.clientType" class="form-control-styled" :disabled="!!clientForm.id">
            <option>SN</option>
            <option>MAC</option>
            <option>IMEI</option>
            <option>APP_ID</option>
            <option>CUSTOM_KEY</option>
          </select>
        </div>
        <div class="form-item">
          <label class="form-label">标识 (Client ID)</label>
          <input v-model="clientForm.clientId" class="modal-input" required :disabled="!!clientForm.id" placeholder="例如：SN20260901-089">
        </div>
        <div class="form-item">
          <label class="form-label">标签 / 备注</label>
          <input v-model="clientForm.label" class="modal-input" placeholder="例如：深圳门店-3号广告机">
        </div>
        <div class="form-grid-2">
          <div class="form-item">
            <label class="form-label">专属限流 RPM (留空跟随策略)</label>
            <input v-model.number="clientForm.rateLimitRpm" type="number" min="1" class="modal-input" placeholder="例如：60">
          </div>
          <div class="form-item">
            <label class="form-label">专属每日 Token 额度 (留空不限)</label>
            <input v-model.number="clientForm.dailyTokenQuota" type="number" min="1000" step="1000" class="modal-input" placeholder="例如：50000">
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="clientModalOpen = false">取消</button>
          <button type="submit" class="btn-create-agent" :disabled="savingClient">
            <i class="fa-solid fa-check"></i>
            <span>{{ clientForm.id ? '保存修改' : '确认登记' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- 设备管控 Modal：头部和底部按钮固定，中间内容超出时滚动 -->
  <div v-if="controlsModal.open" class="modal-backdrop open" @click.self="controlsModal.open = false">
    <div class="modal-dialog dc-modal">
      <div class="modal-header">
        <h3>
          <i class="fa-solid fa-sliders"></i> 设备管控 · <code class="sec-code">{{ controlsModal.client?.clientId }}</code>
          <span v-if="controlsModal.client?.label" class="sec-muted" style="font-weight: 400; margin-left: 6px;">{{ controlsModal.client.label }}</span>
        </h3>
        <button class="btn-modal-close" @click="controlsModal.open = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form class="dc-form" @submit.prevent="saveControls">
        <div class="dc-body">
          <p class="sec-muted dc-intro">终端设置与护栏策略同时生效，只会更严格。留空表示跟随策略或不限。</p>

          <section class="dc-group">
            <div class="dc-group-head"><i class="fa-solid fa-gauge-high"></i> 流量与输入</div>
            <div class="dc-field-grid">
              <label class="dc-field">
                <span>每分钟请求数 RPM</span>
                <input v-model.number="controlsForm.rateLimitRpm" type="number" min="1" max="100000" class="modal-input" placeholder="跟随策略，例如 60">
              </label>
              <label class="dc-field">
                <span>每日 Token 上限</span>
                <input v-model.number="controlsForm.dailyTokenQuota" type="number" min="1" step="1000" class="modal-input" placeholder="不限，例如 50000">
              </label>
              <label class="dc-field">
                <span>单次最大输入字符</span>
                <input v-model.number="controlsForm.maxInputChars" type="number" min="1" max="100000" class="modal-input" placeholder="跟随策略，例如 2000">
              </label>
              <label class="dc-field">
                <span>允许调用时段</span>
                <input v-model.trim="controlsForm.allowedHours" class="modal-input" placeholder="24 小时，例如 08:00-22:00">
              </label>
            </div>
          </section>

          <section v-for="group in countGroups" :key="group.key" class="dc-group">
            <div class="dc-group-head">
              <i class="fa-solid" :class="group.icon"></i> {{ group.title }}
              <i class="fa-regular fa-circle-question dc-help" :title="group.footer"></i>
            </div>
            <div v-for="card in group.cards" :key="card.scope" class="dc-count-row" :class="{ 'is-full': card.full }">
              <span class="dc-count-label" :title="card.note">
                {{ card.title }}
                <small>{{ card.tag }}</small>
              </span>
              <input v-model.number="controlsForm[card.field]" type="number" min="1" class="modal-input dc-count-input" :placeholder="card.placeholder">
              <div class="dc-count-usage">
                <span>{{ card.usedLabel }} <b>{{ card.used }}</b><template v-if="card.limit"> / {{ card.limit }}</template> 次</span>
                <div class="dc-bar"><div class="dc-bar-fill" :style="{ width: card.percent + '%' }"></div></div>
              </div>
              <button type="button" class="dc-reset-btn" :title="card.resetLabel" :disabled="controlsModal.resetting || !card.used" @click="resetControlCalls(card.scope)">
                <i class="fa-solid fa-rotate-left"></i> 清零
              </button>
            </div>
            <div class="dc-rule" :class="{ 'is-warn': group.rule.warn }">
              <i class="fa-solid" :class="group.rule.warn ? 'fa-triangle-exclamation' : 'fa-circle-info'"></i>
              <span>{{ group.rule.text }}</span>
            </div>
            <p class="sec-muted dc-group-note">{{ group.footer }}</p>
          </section>
        </div>
        <div class="modal-footer dc-footer">
          <button type="button" class="btn-secondary" @click="controlsModal.open = false">取消</button>
          <button type="submit" class="btn-create-agent" :disabled="controlsModal.saving || !!invalidCountRule">
            <i class="fa-solid fa-check"></i>
            <span>保存管控</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- Import CSV Modal -->
  <div v-if="importModalOpen" class="modal-backdrop open" @click.self="importModalOpen = false">
    <div class="modal-dialog" style="max-width: 680px;">
      <div class="modal-header">
        <h3><i class="fa-solid fa-file-import" style="color: var(--accent-blue);"></i> 批量导入接入终端 (CSV)</h3>
        <button type="button" class="btn-modal-close" @click="importModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <div class="import-tips-box">
          <div class="import-tips-title"><i class="fa-solid fa-circle-info"></i> CSV 格式规范说明</div>
          <p>支持通过 Excel / 记事本导出的 <code>.csv</code> 文件或直接粘贴文本。首行为表头：</p>
          <code class="sec-code">终端类型,终端标识,标签名称,授权智能体,限流RPM,每日Token配额,最大输入字符,允许调用时段,总对话次数上限,每日对话次数上限,联网总次数上限,联网每日次数上限</code>
          <p style="margin-top: 6px;">后六列是设备管控设置，可整列省略；留空表示不限，允许调用时段格式为 <code>HH:mm-HH:mm</code>，每日次数上限不能大于对应的总次数上限。填写格式不对的行会导入失败并提示原因。</p>
          <p style="margin-top: 6px;">支持 <code>SN / MAC / IMEI / APP_ID / CUSTOM_KEY</code>，同时也完全兼容本平台导出的标准 CSV 表格。</p>
        </div>

        <div class="import-upload-row">
          <input
            type="file"
            ref="csvFileInputRef"
            accept=".csv,text/csv"
            style="display: none;"
            @change="handleCsvFileSelected"
          >
          <button type="button" class="btn-outline-action" @click="$refs.csvFileInputRef.click()">
            <i class="fa-solid fa-upload"></i><span>选择 CSV 文件...</span>
          </button>
          <button type="button" class="btn-outline-action" @click="downloadTemplateCsv">
            <i class="fa-solid fa-download"></i><span>下载导入模板</span>
          </button>
          <span v-if="importFileName" class="import-file-name"><i class="fa-solid fa-file-csv"></i> {{ importFileName }}</span>
        </div>

        <div class="form-item" style="margin-top: 14px;">
          <label class="form-label">或直接在此粘贴 CSV 文本内容：</label>
          <textarea
            v-model="importCsvText"
            rows="7"
            class="modal-input code-font"
            placeholder="SN,DEV-SN-001,车间测试机,,120,50000&#10;MAC,00:1A:2B:3C:4D:5E,前台迎宾屏,,60,20000"
          ></textarea>
        </div>

        <!-- Import Result Feedback -->
        <div v-if="importResult" class="import-result-summary" :class="{ 'has-errors': importResult.failed > 0 }">
          <div class="result-summary-head">
            <i :class="importResult.failed > 0 ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-circle-check'" :style="{ color: importResult.failed > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)' }"></i>
            <span>导入完成：共解析 {{ importResult.total }} 行，成功导入 <strong>{{ importResult.imported }}</strong> 条，失败 <strong>{{ importResult.failed }}</strong> 条</span>
          </div>
          <div v-if="importResult.errors && importResult.errors.length" class="result-error-list">
            <div v-for="(err, idx) in importResult.errors" :key="idx" class="result-error-item">
              <i class="fa-solid fa-xmark"></i> {{ err }}
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" @click="importModalOpen = false">关闭</button>
        <button
          type="button"
          class="btn-create-agent"
          :disabled="!importCsvText.trim() || importingCsv"
          @click="executeImportCsv"
        >
          <i :class="importingCsv ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-cloud-arrow-up'"></i>
          <span>{{ importingCsv ? '导入中...' : '开始导入' }}</span>
        </button>
      </div>
    </div>
  </div>

  <div v-if="providerModalOpen" class="modal-backdrop open" @click.self="providerModalOpen = false">
    <div class="modal-dialog" style="max-width: 640px;">
      <div class="modal-header">
        <h3>对接通道</h3>
        <button class="btn-modal-close" @click="providerModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form class="modal-body" @submit.prevent="saveProvider">
        <div class="form-item"><label class="form-label">Code</label><input v-model="providerForm.code" class="modal-input" required placeholder="iot_platform"></div>
        <div class="form-item"><label class="form-label">名称</label><input v-model="providerForm.name" class="modal-input" required></div>
        <div class="form-item"><label class="form-label">方向</label>
          <select v-model="providerForm.direction" class="form-control-styled">
            <option value="OUTBOUND">出站（我们调对方）</option>
            <option value="INBOUND">入站</option>
            <option value="BIDIRECTIONAL">双向</option>
          </select>
        </div>
        <div class="form-item"><label class="form-label">Base URL</label><input v-model="providerForm.baseUrl" class="modal-input" placeholder="https://partner.example.com"></div>
        <div class="form-item"><label class="form-label">调用密钥（只写）</label><input v-model="providerForm.credential" class="modal-input" type="password" autocomplete="new-password" placeholder="留空表示不修改"></div>
        <div class="form-item"><label class="form-label">创建用户时</label>
          <select v-model="providerForm.onUserCreated" class="form-control-styled">
            <option value="OFF">不自动同步</option>
            <option value="CREATE_REMOTE">在对方开户</option>
            <option value="BIND_EXISTING">绑定已有账号</option>
          </select>
        </div>
        <div class="form-item"><label class="form-label">操作模板 JSON</label>
          <textarea v-model="providerForm.operations" class="modal-input" rows="6" spellcheck="false"></textarea>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="providerModalOpen = false">取消</button>
          <button type="submit" class="btn-create-agent">
            <i class="fa-solid fa-check"></i>
            <span>保存</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <div v-if="bindModalOpen" class="modal-backdrop open" @click.self="bindModalOpen = false">
    <div class="modal-dialog">
      <div class="modal-header">
        <h3>绑定外部账号</h3>
        <button class="btn-modal-close" @click="bindModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form class="modal-body" @submit.prevent="bindIdentity">
        <div class="form-item">
          <label class="form-label">通道</label>
          <select v-if="providers.length" v-model="bindForm.provider" class="form-control-styled" required>
            <option v-for="p in providers" :key="p.id" :value="p.code">{{ p.name }}（{{ p.code }}）</option>
          </select>
          <input v-else v-model="bindForm.provider" class="modal-input" required placeholder="iot_platform 或已配置的 code">
        </div>
        <div class="form-item">
          <label class="form-label">方式</label>
          <select v-model="bindForm.mode" class="form-control-styled">
            <option value="MANUAL">仅登记</option>
            <option value="BIND_EXISTING">调用对方绑定</option>
            <option value="CREATE_REMOTE">调用对方开户</option>
          </select>
        </div>
        <div class="form-item" v-if="bindForm.mode !== 'CREATE_REMOTE'">
          <label class="form-label">对方账号 ID</label>
          <input v-model="bindForm.externalId" class="modal-input">
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="bindModalOpen = false">取消</button>
          <button type="submit" class="btn-create-agent">
            <i class="fa-solid fa-link"></i>
            <span>确定绑定</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <div v-if="deleteModal.open" class="modal-backdrop open" @click.self="deleteModal.open = false">
    <div class="modal-dialog" style="max-width: 420px;">
      <div class="modal-header">
        <h3 style="color: var(--accent-rose);"><i class="fa-solid fa-triangle-exclamation"></i> {{ deleteModal.title }}</h3>
        <button class="btn-modal-close" @click="deleteModal.open = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <p class="sec-help">{{ deleteModal.message }}</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" @click="deleteModal.open = false">取消</button>
        <button type="button" class="btn-danger-confirm" :disabled="deleteModal.saving" @click="confirmDelete">
          <i :class="deleteModal.saving ? 'fa-solid fa-spinner fa-spin' : 'fa-regular fa-trash-can'"></i>
          <span>{{ deleteModal.saving ? '处理中...' : '确认删除' }}</span>
        </button>
      </div>
    </div>
  </div>

    <!-- Rotate Key Modal -->
    <div v-if="rotateModal.open" class="modal-backdrop open" @click.self="rotateModal.open = false">
      <div class="modal-dialog" style="max-width: 460px;">
        <div class="modal-header">
          <h3 style="color: var(--accent-amber);"><i class="fa-solid fa-arrows-rotate"></i> 平滑轮换 API 凭证</h3>
          <button class="btn-modal-close" @click="rotateModal.open = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">
          <p style="font-size: 13px; line-height: 1.6; color: var(--text-secondary); margin-bottom: 16px;">
            轮换操作将为凭证 <strong>「{{ rotateModal.key?.name }}」</strong> 生成一把全新的密钥明文。<br>
            旧密钥不会立刻失效，而是进入 <strong style="color: #f59e0b;">24 小时平滑宽限期</strong>，宽限期内新旧两把密钥均可正常调用，确保线上业务无感平稳迁移。
          </p>
          <div class="form-group-styled">
            <label>宽限时长 (小时)</label>
            <input v-model.number="rotateModal.graceHours" type="number" class="form-control-styled" min="1" max="168">
            <span class="form-help-text">推荐 24 小时，超时后旧密钥将自动变为已失效 (REVOKED)</span>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="rotateModal.open = false">取消</button>
          <button type="button" class="btn-create-agent" :disabled="rotateModal.saving" @click="confirmRotateKey">
            <i :class="rotateModal.saving ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
            <span>{{ rotateModal.saving ? '正在轮换...' : '立即轮换并生成新密钥' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Alert Rule Create/Edit Modal -->
    <div v-if="alertModal.open" class="modal-backdrop open" @click.self="alertModal.open = false">
      <div class="modal-dialog" style="max-width: 520px;">
        <div class="modal-header">
          <h3><i class="fa-solid fa-bell"></i> {{ alertModal.id ? '编辑告警规则' : '新建告警规则' }}</h3>
          <button class="btn-modal-close" @click="alertModal.open = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="saveAlertRuleForm">
          <div class="modal-body">
            <div class="form-group-styled">
              <label>规则名称 *</label>
              <input v-model="alertModal.name" class="form-control-styled" placeholder="例如：高危调用激增告警" required>
            </div>
            <div class="form-group-styled">
              <label>监控指标 *</label>
              <select v-model="alertModal.metric" class="form-control-styled">
                <option value="CALL_DENIED_RATE">调用拒绝率超标 (CALL_DENIED_RATE)</option>
                <option value="HIGH_RISK_COUNT">高危拦截频发 (HIGH_RISK_COUNT)</option>
                <option value="QUOTA_EXCEEDED_COUNT">配额熔断频发 (QUOTA_EXCEEDED_COUNT)</option>
              </select>
            </div>
            <div class="sec-split" style="grid-template-columns: 1fr 1fr; gap: 14px;">
              <div class="form-group-styled">
                <label>触发阈值 * {{ alertModal.metric === 'CALL_DENIED_RATE' ? '(小数，如0.2=20%)' : '(次数)' }}</label>
                <input v-model.number="alertModal.threshold" type="number" step="0.01" class="form-control-styled" required>
              </div>
              <div class="form-group-styled">
                <label>统计窗口 (分钟)</label>
                <input v-model.number="alertModal.timeWindowMinutes" type="number" class="form-control-styled" min="1" max="1440" required>
              </div>
            </div>
            <div class="form-group-styled">
              <label>Webhook URL *</label>
              <input v-model="alertModal.webhookUrl" class="form-control-styled" placeholder="https://oapi.dingtalk.com/robot/send?..." required>
            </div>
            <div class="sec-split" style="grid-template-columns: 1fr 1fr; gap: 14px;">
              <div class="form-group-styled">
                <label>签名秘钥 (Secret，可选)</label>
                <input v-model="alertModal.webhookSecret" type="password" autocomplete="new-password" class="form-control-styled" placeholder="HMAC-SHA256 签名私钥">
              </div>
              <div class="form-group-styled">
                <label>静默防抖时长 (分钟)</label>
                <input v-model.number="alertModal.silenceMinutes" type="number" class="form-control-styled" min="1" max="1440" required>
              </div>
            </div>
            <div class="form-group-styled" style="display: flex; align-items: center; gap: 10px; margin-top: 8px;">
              <label style="margin: 0; cursor: pointer;">是否立即启用</label>
              <input v-model="alertModal.enabled" type="checkbox" style="width: 18px; height: 18px; cursor: pointer;">
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="alertModal.open = false">取消</button>
            <button type="submit" class="btn-create-agent" :disabled="alertModal.saving">
              <i :class="alertModal.saving ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
              <span>保存规则</span>
            </button>
          </div>
        </form>
      </div>
    </div>

</template>

<script setup>
import { confirmDialog } from '../composables/useConfirm'
import { findAssistantResource, fillAssistantDraft } from '../composables/useAssistantUiBridge'
import { computed, nextTick, onMounted, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { accountLabel } from '../composables/useAccountOptions'
import {
  animateFieldType,
  finishCopilotHud,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement
} from '../composables/useAssistantUiBridge'
import OpenApiDocExplorer from './OpenApiDocExplorer.vue'
import AboutPanel from './AboutPanel.vue'

const props = defineProps({
  user: { type: Object, default: () => ({}) },
  isSuperAdmin: { type: Boolean, default: false },
  initialTab: { type: String, default: 'overview' }
})

const { showToast } = useToast()
const innerTab = ref(props.initialTab || 'overview')
const isViewer = computed(() => (props.user?.role || '') === 'VIEWER')
const headerTitle = '开放与安全'
const headerSubtitle = '凭证、终端、护栏与审计 · 同一套开放调用边界，开发者只看自己的资产'
const loading = ref(false)
const aboutPanelRef = ref(null)

const baseTabs = [
  { id: 'overview', name: '风险总览', icon: 'fa-solid fa-gauge-high' },
  { id: 'docs', name: '接入文档', icon: 'fa-solid fa-book-open-reader' },
  { id: 'keys', name: '开放凭证', icon: 'fa-solid fa-key' },
  { id: 'clients', name: '接入终端', icon: 'fa-solid fa-mobile-screen' },
  { id: 'usage', name: '用量统计', icon: 'fa-solid fa-chart-simple' },
  { id: 'policy', name: '护栏策略', icon: 'fa-solid fa-shield-halved' },
  { id: 'audit', name: '审计日志', icon: 'fa-solid fa-list' },
  { id: 'identity', name: '账号对接', icon: 'fa-solid fa-link' },
  { id: 'alerts', name: '告警规则', icon: 'fa-solid fa-bell' }
]

const tabs = computed(() => (
  props.isSuperAdmin
    ? [...baseTabs, { id: 'about', name: '关于', icon: 'fa-solid fa-circle-info' }]
    : baseTabs
))

watch(() => props.initialTab, (v) => {
  if (v) innerTab.value = (v === 'about' && !props.isSuperAdmin) ? 'overview' : v
})

watch(() => props.isSuperAdmin, (admin) => {
  if (!admin && innerTab.value === 'about') innerTab.value = 'overview'
})

const overview = ref({})
const keys = ref([])
const keyQuery = ref('')
const keyPage = ref(1)
const clients = ref([])
const clientQuery = ref('')
const clientFilter = ref('')
const clientPage = ref(1)
const clientPageSize = ref(10)
const clientLoading = ref(false)
const clientPageResult = ref({ total: 0, page: 1, totalPages: 1, size: 10 })
const clientDirectory = ref(new Map())
let clientDirectoryHydrated = false
let clientRequestSeq = 0
let clientSearchTimer = null
let suppressClientWatch = false
const PAGE_SIZE = 10
const policy = reactive({
  clientPolicy: 'OFF',
  defaultRpm: 120,
  defaultDailyTokens: null,
  maxInputChars: 8000,
  allowedHours: '',
  piiMask: false,
  outputGuard: true,
  sensitiveAction: 'BLOCK',
  killSwitch: false,
  sensitiveWords: []
})
const sensitiveText = ref('')
const savingPolicy = ref(false)
const auditEvents = ref([])
const auditFilterRisk = ref('')
const auditFilterResult = ref('')
const auditPage = ref(1)
const auditPageResult = ref({ total: 0, page: 1, totalPages: 1, size: 10 })
const providers = ref([])
const identities = ref([])
const agents = ref([])
const deleteModal = reactive({ open: false, type: '', item: null, title: '', message: '', saving: false })

const keyModalOpen = ref(false)
const savingKey = ref(false)
const keyForm = reactive({ name: '', scopes: ['chat'], agentScope: [], workflowScope: [] })
const pickerWorkflows = ref([])
const agentPickerQuery = ref('')
const agentPickerPage = ref(1)
const PICKER_PAGE_SIZE = 8
const selectedAgents = computed(() => agents.value.filter(a => (keyForm.agentScope || []).includes(a.id)))
const visibleSelectedAgents = computed(() => selectedAgents.value.slice(0, 6))
const filteredPickerAgents = computed(() => {
  const q = agentPickerQuery.value.trim().toLowerCase()
  return agents.value.filter(a => !q || (a.name || '').toLowerCase().includes(q) || (a.code || '').toLowerCase().includes(q) || (a.category || '').toLowerCase().includes(q))
})
const agentPickerTotalPages = computed(() => Math.max(1, Math.ceil(filteredPickerAgents.value.length / PICKER_PAGE_SIZE)))
const pagedPickerAgents = computed(() => {
  const start = (agentPickerPage.value - 1) * PICKER_PAGE_SIZE
  return filteredPickerAgents.value.slice(start, start + PICKER_PAGE_SIZE)
})

watch(agentPickerQuery, () => { agentPickerPage.value = 1 })
watch(agentPickerTotalPages, (n) => { if (agentPickerPage.value > n) agentPickerPage.value = n })

function toggleAgent(id) {
  const list = keyForm.agentScope || []
  const idx = list.indexOf(id)
  if (idx >= 0) list.splice(idx, 1)
  else list.push(id)
}

function selectFilteredAgents() {
  const ids = new Set(keyForm.agentScope || [])
  filteredPickerAgents.value.forEach(a => ids.add(a.id))
  keyForm.agentScope = [...ids]
}
const scopeOptions = [
  { id: 'chat', name: '对话', desc: '调用智能体聊天，含多轮问答与 SSE 流式响应。' },
  { id: 'workflows:run', name: '调用工作流', desc: '运行已上线的工作流，含流式响应。' },
  { id: 'agents:read', name: '读智能体', desc: '查询授权智能体清单及脱敏配置。' },
  { id: 'agents:write', name: '写智能体', desc: '创建、修改、发布上线与暂停智能体。' },
  { id: 'kb:read', name: '读知识库', desc: '知识库列表、语义向量检索测试、文档明细。' },
  { id: 'kb:write', name: '写知识库', desc: '创建知识库、上传切片文档、录入精准 FAQ。' },
  { id: 'agents:bind_kb', name: '绑定知识库', desc: '为指定智能体关联或解绑私有知识库。' },
  { id: 'conversations:read', name: '读会话', desc: '拉取历史会话与上下文消息记录。' },
  { id: 'usage:read', name: '读用量', desc: '查询多维调用量、Token 消耗统计与审计事件。' },
  { id: 'clients:write', name: '管终端', desc: '通过 API 维护终端设备白名单与状态变更。' },
  { id: 'account:read', name: '读账号对接', desc: '查看调用凭证归属的开发者账号详情。' },
  { id: 'account:write', name: '写账号对接', desc: '入站登记与绑定外部第三方系统账号。' }
]

function keyTime(value) {
  const ms = new Date(value).getTime()
  return Number.isFinite(ms) ? expiryText(ms) : formatTime(value)
}

function agentScopeTooltip(k) {
  const ids = k?.agentScope || []
  if (!ids.length) return '可调用该账号权限内的全部智能体'
  return ids.map(id => agents.value.find(a => a.id === id)?.name || id).join('、')
}

function scopeName(id) {
  return scopeOptions.find(s => s.id === id)?.name || id
}

const plaintextModal = reactive({ open: false, value: '' })

const clientModalOpen = ref(false)
const savingClient = ref(false)
const clientForm = reactive({ id: '', clientType: 'SN', clientId: '', label: '', rateLimitRpm: null, dailyTokenQuota: null })
// 设备管控弹窗：只对已启用（ACTIVE）的终端开放
const controlsModal = reactive({ open: false, client: null, saving: false, resetting: false })
const controlsForm = reactive({ rateLimitRpm: null, dailyTokenQuota: null, maxInputChars: null, allowedHours: '', chatCallLimit: null, chatDailyLimit: null, webSearchLimit: null, webSearchDailyLimit: null })
const positiveOrNull = v => (Number(v) > 0 ? Number(v) : null)
// 对话次数、联网搜索次数各一组：每组「每日 / 总次数」两张卡片 + 叠加效果提示，输入框绑定 controlsForm，已用次数取自终端
const COUNT_GROUPS = [
  {
    key: 'chat', title: '智能体对话次数', icon: 'fa-comments', unit: '对话',
    dailyField: 'chatDailyLimit', totalField: 'chatCallLimit',
    dailyUsed: 'chatCallsToday', totalUsed: 'chatCallsUsed', resetAt: 'chatCallsResetAt',
    dailyScope: 'daily', totalScope: 'total',
    dailyNote: '用完后当天拦截，第二天自动恢复',
    totalNote: '用完后需管理员清零或调高上限',
    blockedText: '保存后该终端会立即被拦截',
    footer: '只统计对话接口，模型调用失败的那次不计。用完后返回 429：每日用完是 daily_call_limit_exceeded，总数用完是 call_limit_exceeded。'
  },
  {
    key: 'web', title: '联网搜索次数', icon: 'fa-globe', unit: '联网',
    dailyField: 'webSearchDailyLimit', totalField: 'webSearchLimit',
    dailyUsed: 'webSearchToday', totalUsed: 'webSearchUsed', resetAt: 'webSearchResetAt',
    dailyScope: 'web_daily', totalScope: 'web_total',
    dailyNote: '用完后当天不再联网，第二天自动恢复',
    totalNote: '用完后不再联网，需管理员清零或调高上限',
    blockedText: '保存后该终端的对话会立即停止联网',
    footer: '按对话计次：智能体启用了联网搜索工具（博查 / DeepSeek）且这次对话真正联网成功，计 1 次，一次对话里搜索多次也只算 1 次；没装或关闭了联网工具、这次的搜索全部失败、缺 Key 都不计。用完后对话照常回答，只是不再联网，响应里带 web_search_limited。'
  }
]
const countGroups = computed(() => {
  const c = controlsModal.client || {}
  return COUNT_GROUPS.map(g => {
    const card = (scope, field, used, extra) => {
      const limit = positiveOrNull(controlsForm[field])
      return {
        scope, field, used, limit,
        full: !!limit && used >= limit,
        percent: limit ? Math.min(100, Math.round((used / limit) * 100)) : 0,
        ...extra
      }
    }
    const dailyCard = card(g.dailyScope, g.dailyField, c[g.dailyUsed] || 0, {
      title: '每日次数', tag: '每天 00:00 自动重置', placeholder: '留空不限，例如 50',
      usedLabel: '今日已用', resetLabel: '清零今日', note: g.dailyNote
    })
    const totalCard = card(g.totalScope, g.totalField, c[g.totalUsed] || 0, {
      title: '总次数', tag: '累计，不自动重置', placeholder: '留空不限，例如 1000',
      usedLabel: '累计已用', resetLabel: '清零总数',
      note: c[g.resetAt] ? `上次清零 ${formatTime(c[g.resetAt])}` : g.totalNote
    })
    return { ...g, cards: [dailyCard, totalCard], rule: countRule(g, dailyCard, totalCard) }
  })
})
// 两个上限叠加时的实际效果，随输入实时提示；每日大于总数时不允许保存
function countRule(g, dailyCard, totalCard) {
  const daily = dailyCard.limit
  const total = totalCard.limit
  if (daily && total && daily > total) {
    return { warn: true, invalid: true, text: `${g.unit}每日上限（${daily}）不能大于总次数上限（${total}），请调小每日上限或调大总次数。` }
  }
  const full = [dailyCard.full && '今日次数', totalCard.full && '总次数'].filter(Boolean)
  const suffix = full.length ? `注意：${full.join('、')}已达到上限，${g.blockedText}。` : ''
  let text
  if (daily && total) text = `每天最多 ${daily} 次，累计最多 ${total} 次，先达到哪个就先限制。按每天用满计算，约 ${Math.ceil(total / daily)} 天用完总数。`
  else if (daily) text = `每天最多 ${daily} 次，不限总数。`
  else if (total) text = `累计最多 ${total} 次，不限每天的次数。`
  else text = `不限${g.unit}次数，仍会统计已用次数。`
  return { warn: !!suffix, invalid: false, text: suffix ? `${text} ${suffix}` : text }
}
const invalidCountRule = computed(() => countGroups.value.map(g => g.rule).find(r => r.invalid) || null)
const providerModalOpen = ref(false)
const providerForm = reactive({
  id: '',
  code: '',
  name: '',
  direction: 'BIDIRECTIONAL',
  baseUrl: '',
  credential: '',
  onUserCreated: 'OFF',
  operations: '{\n  "create_account": { "method": "POST", "path": "/v1/accounts", "body": { "name": "{{user.nickname}}", "login": "{{user.username}}" } }\n}'
})

const bindModalOpen = ref(false)
const bindForm = reactive({ provider: '', mode: 'MANUAL', externalId: '' })

const clientPolicyOptions = [
  { id: 'OFF', name: '关闭', desc: '不校验终端头' },
  { id: 'LOG_ONLY', name: '只记录', desc: '未知终端放行并记审计' },
  { id: 'ENFORCE', name: '强制', desc: '未登记则拒绝' },
  { id: 'ENFORCE_AUTO_REGISTER', name: '强制并登记', desc: '未知终端进入待审批' }
]

const filteredKeys = computed(() => {
  const q = keyQuery.value.trim().toLowerCase()
  const ownerQ = q.startsWith('@') ? q.slice(1) : q
  return keys.value.filter(k => !q
    || (k.name || '').toLowerCase().includes(q)
    || (k.keyPrefix || '').toLowerCase().includes(q)
    || (k.ownerUsername || '').toLowerCase().includes(ownerQ))
})
const keyTotalPages = computed(() => Math.max(1, Math.ceil(filteredKeys.value.length / PAGE_SIZE)))
const pagedKeys = computed(() => {
  const start = (keyPage.value - 1) * PAGE_SIZE
  return filteredKeys.value.slice(start, start + PAGE_SIZE)
})
const hasClientFilters = computed(() => Boolean(clientQuery.value.trim() || clientFilter.value))
const clientTotalPages = computed(() => Math.max(1, clientPageResult.value.totalPages || 1))

// Clients Selection & Batch Operations
const selectedClientIds = ref([])
const batchApproving = ref(false)

const selectedPendingClientIds = computed(() => {
  return clients.value
    .filter(c => selectedClientIds.value.includes(c.id) && c.status === 'PENDING')
    .map(c => c.id)
})

const isAllCurrentPageSelected = computed(() => {
  if (!clients.value.length) return false
  return clients.value.every(c => selectedClientIds.value.includes(c.id))
})

const isPartialCurrentPageSelected = computed(() => {
  if (!clients.value.length) return false
  const any = clients.value.some(c => selectedClientIds.value.includes(c.id))
  return any && !isAllCurrentPageSelected.value
})

function toggleSelectAllCurrentPage(e) {
  const checked = e.target.checked
  const pageIds = clients.value.map(c => c.id)
  if (checked) {
    const set = new Set([...selectedClientIds.value, ...pageIds])
    selectedClientIds.value = Array.from(set)
  } else {
    selectedClientIds.value = selectedClientIds.value.filter(id => !pageIds.includes(id))
  }
}

async function batchApproveSelected() {
  const ids = selectedPendingClientIds.value
  if (!ids.length) {
    showToast('所选终端中没有待审批设备', 'warning')
    return
  }
  batchApproving.value = true
  try {
    const res = await http.post('/api/security/clients/batch-approve', { ids })
    if (res.success) {
      const count = res.data?.approvedCount ?? ids.length
      showToast(`批量审批成功，已批准 ${count} 个终端`, 'success')
      selectedClientIds.value = []
      await loadAll()
    } else {
      showToast(res.message || '批量审批失败', 'error')
    }
  } catch (err) {
    showToast(err.message || '网络请求错误', 'error')
  } finally {
    batchApproving.value = false
  }
}

// CSV Export & Import
function exportCsv() {
  const link = document.createElement('a')
  link.href = '/api/security/clients/export-csv'
  link.setAttribute('download', `clients_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  showToast('正在导出并下载接入终端 CSV 文件', 'success')
}

const importModalOpen = ref(false)
const importCsvText = ref('')
const importFileName = ref('')
const importingCsv = ref(false)
const importResult = ref(null)

function openImportCsvModal() {
  importCsvText.value = ''
  importFileName.value = ''
  importResult.value = null
  importModalOpen.value = true
}

function handleCsvFileSelected(e) {
  const file = e.target.files?.[0]
  if (!file) return
  importFileName.value = file.name
  const reader = new FileReader()
  reader.onload = (evt) => {
    importCsvText.value = evt.target.result || ''
  }
  reader.readAsText(file, 'UTF-8')
}

function downloadTemplateCsv() {
  const template = '\uFEFF终端类型,终端标识,标签名称,授权智能体,限流RPM,每日Token配额,最大输入字符,允许调用时段,总对话次数上限,每日对话次数上限,联网总次数上限,联网每日次数上限\n' +
    'SN,DEV-SN-SAMPLE01,车间测试机1号,,120,50000,2000,08:00-22:00,1000,50,300,10\n' +
    'MAC,00:1A:2B:3C:4D:5E,前台迎宾屏,,60,20000,,,,100,,20\n' +
    'CUSTOM_KEY,dev_app_key_001,移动APP端,,120,,,,,,,\n'
  const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'clients_import_template.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

async function executeImportCsv() {
  if (!importCsvText.value.trim()) return
  importingCsv.value = true
  importResult.value = null
  try {
    const res = await http.post('/api/security/clients/import-csv', { csv: importCsvText.value })
    if (res.success) {
      importResult.value = res.data
      const failed = res.data?.failed || 0
      showToast(`导入完成：成功 ${res.data.imported} 条，失败 ${failed} 条`, failed > 0 ? 'warning' : 'success')
      await loadAll()
    } else {
      showToast(res.message || '导入失败', 'error')
    }
  } catch (err) {
    showToast(err.message || '导入请求出错', 'error')
  } finally {
    importingCsv.value = false
  }
}

watch(keyQuery, () => { keyPage.value = 1 })
watch(keyTotalPages, (n) => { if (keyPage.value > n) keyPage.value = n })
watch(clientQuery, () => {
  if (suppressClientWatch) return
  if (clientSearchTimer) clearTimeout(clientSearchTimer)
  clientSearchTimer = setTimeout(() => {
    clientPage.value = 1
    loadClients()
  }, 280)
})
watch(clientFilter, () => {
  if (suppressClientWatch) return
  clientPage.value = 1
  loadClients()
})
watch(clientPageSize, () => {
  if (suppressClientWatch) return
  clientPage.value = 1
  loadClients()
})

function mergeClientDirectory(list) {
  if (!Array.isArray(list) || !list.length) return
  const next = new Map(clientDirectory.value)
  for (const c of list) {
    if (c && c.id) next.set(c.id, c)
  }
  clientDirectory.value = next
}

async function loadClients() {
  const reqId = ++clientRequestSeq
  clientLoading.value = true
  selectedClientIds.value = []
  try {
    const params = {
      page: clientPage.value,
      size: clientPageSize.value
    }
    if (clientFilter.value) params.status = clientFilter.value
    const kw = clientQuery.value.trim()
    if (kw) params.keyword = kw
    const res = await http.get('/api/security/clients/page', params)
    if (reqId !== clientRequestSeq) return
    if (res.success) {
      const records = res.data?.records || res.data?.content || []
      const total = Number(res.data?.total || 0)
      const size = Number(res.data?.size || clientPageSize.value || 10)
      const totalPages = Math.max(1, Number(res.data?.totalPages || Math.ceil(total / size) || 1))
      if (total > 0 && clientPage.value > totalPages) {
        clientPage.value = totalPages
        return await loadClients()
      }
      clients.value = records
      clientPageResult.value = {
        total,
        page: clientPage.value,
        totalPages,
        size
      }
      mergeClientDirectory(records)
    }
  } finally {
    if (reqId === clientRequestSeq) {
      clientLoading.value = false
    }
  }
}

async function ensureClientDirectoryForUsage() {
  if (clientDirectoryHydrated) return
  if (clientPageResult.value.total > 0 && clientDirectory.value.size >= clientPageResult.value.total) {
    clientDirectoryHydrated = true
    return
  }
  clientDirectoryHydrated = true
  try {
    const res = await http.get('/api/security/clients')
    if (res.success && Array.isArray(res.data)) {
      mergeClientDirectory(res.data)
    }
  } catch {
    clientDirectoryHydrated = false
  }
}

function goClientPage(n) {
  const target = Math.min(Math.max(1, n), clientTotalPages.value)
  if (target === clientPage.value) return
  clientPage.value = target
  loadClients()
}

function changeClientPage(delta) {
  goClientPage(clientPage.value + delta)
}

function clearClientFilters() {
  if (clientSearchTimer) {
    clearTimeout(clientSearchTimer)
    clientSearchTimer = null
  }
  suppressClientWatch = true
  clientQuery.value = ''
  clientFilter.value = ''
  clientPage.value = 1
  nextTick(() => {
    suppressClientWatch = false
    loadClients()
  })
}

function pageNumbers(total, current) {
  const pages = []
  let start = Math.max(1, current - 3)
  const end = Math.min(total, start + 6)
  start = Math.max(1, end - 6)
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
}

function policyLabel(v) {
  return clientPolicyOptions.find(o => o.id === v)?.name || v || '关闭'
}

function directionLabel(v) {
  return ({ OUTBOUND: '出站', INBOUND: '入站', BIDIRECTIONAL: '双向' })[v] || v
}

function statusLabel(s) {
  return ({
    ACTIVE: '启用',
    DISABLED: '停用',
    REVOKED: '已吊销',
    PENDING: '待审批',
    SUCCESS: '成功',
    WARNING: '告警',
    DENIED: '拒绝',
    BLOCKED: '阻断',
    ERROR: '失败',
    PENDING_SYNC: '待同步',
    SYNC_FAILED: '同步失败'
  })[s] || s || '—'
}

function formatTime(v) {
  if (!v) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v).replace('T', ' ').slice(0, 19)
  return d.toLocaleString()
}

async function loadAll() {
  loadPickerWorkflows()
  loading.value = true
  try {
    const [ov, ks, pol, idp, ids, ag] = await Promise.all([
      http.get('/api/security/overview'),
      http.get('/api/open-api-keys'),
      http.get('/api/security/policy'),
      http.get('/api/security/identity-providers'),
      http.get('/api/security/identities'),
      http.get('/api/agents', { page: 1, size: 200 })
    ])
    if (ov.success) overview.value = ov.data || {}
    if (ks.success) keys.value = ks.data || []
    if (pol.success && pol.data) {
      Object.assign(policy, pol.data)
      sensitiveText.value = (pol.data.sensitiveWords || []).join(', ')
    }
    if (idp.success) providers.value = idp.data || []
    if (ids.success) identities.value = ids.data || []
    if (ag.success) agents.value = ag.data?.records || ag.data?.content || []
    await Promise.all([loadClients(), loadAudit(), loadUsage()])
  } finally {
    loading.value = false
  }
}

async function loadAudit() {
  const params = { page: auditPage.value, size: 10 }
  if (auditFilterRisk.value) params.riskLevel = auditFilterRisk.value
  if (auditFilterResult.value) params.result = auditFilterResult.value
  const res = await http.get('/api/security/audit-events', params)
  if (res.success) {
    auditEvents.value = res.data?.records || res.data?.content || []
    auditPageResult.value = {
      total: res.data?.total || 0,
      page: res.data?.page || auditPage.value,
      totalPages: res.data?.totalPages || 1,
      size: res.data?.size || 10
    }
  }
}

function exportAuditCsv() {
  const query = new URLSearchParams()
  if (auditFilterRisk.value) query.append('riskLevel', auditFilterRisk.value)
  if (auditFilterResult.value) query.append('result', auditFilterResult.value)
  const qs = query.toString() ? '?' + query.toString() : ''
  const link = document.createElement('a')
  link.href = '/api/security/audit-events/export-csv' + qs
  link.setAttribute('download', `audit_events_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  showToast('正在导出并下载审计日志 CSV', 'success')
}

function changeAuditPage(delta) {
  const next = auditPage.value + delta
  const max = Math.max(1, auditPageResult.value.totalPages || 1)
  if (next < 1 || next > max) return
  auditPage.value = next
  loadAudit()
}

async function toggleKillSwitch() {
  if (isViewer.value) return
  policy.killSwitch = !policy.killSwitch
  await savePolicy()
}

async function savePolicy() {
  savingPolicy.value = true
  policy.sensitiveWords = sensitiveText.value.split(/[,，]/).map(s => s.trim()).filter(Boolean)
  try {
    const res = await http.put('/api/security/policy', { ...policy })
    if (res.success) {
      showToast('策略已推送到运行时', 'success')
      if (res.data) Object.assign(policy, res.data)
    } else showToast(res.message || '保存失败', 'error')
  } finally {
    savingPolicy.value = false
  }
}

const issueQuota = ref('')
const keyQuotaUnlimited = ref(true)
const editingKey = ref(null)
const quotaRefreshing = ref(false)
const keyWorkflowScopeRequired = computed(() => keyOwnerIsSuperAdmin.value && keyForm.scopes.includes('workflows:run'))
// 只调工作流的凭证不需要限定智能体
const keyAgentScopeRequired = computed(() => keyOwnerIsSuperAdmin.value
  && !(keyForm.scopes.includes('workflows:run') && keyForm.scopes.every(x => x === 'workflows:run' || x === 'conversations:read')))
const keyOwnerIsSuperAdmin = computed(() => {
  if (!editingKey.value) return props.isSuperAdmin
  if (editingKey.value.ownerRole) return editingKey.value.ownerRole === 'SUPER_ADMIN'
  return props.isSuperAdmin && editingKey.value.ownerId === props.user?.id
})
const tokenCount = n => Number(n || 0).toLocaleString('zh-CN')
function quotaTone(k) {
  if (!(k.dailyTokenQuota > 0)) return ''
  if (k.todayTokens >= k.dailyTokenQuota) return 'expiry-red'
  return k.todayTokens >= k.dailyTokenQuota * 0.8 ? 'expiry-amber' : ''
}
function quotaPercent(k) {
  const n = (k.todayTokens || 0) / k.dailyTokenQuota * 100
  return (n > 0 && n < 0.1 ? '<0.1' : Math.floor(n * 10) / 10) + '%'
}
async function refreshQuota() {
  if (quotaRefreshing.value) return
  quotaRefreshing.value = true
  try {
    const res = await http.get('/api/open-api-keys')
    if (res.success) keys.value = res.data || []
    else showToast(res.message || '刷新用量失败', 'error')
  } catch (e) { showToast(e.message || '刷新用量失败', 'error') }
  finally { quotaRefreshing.value = false }
}

const expiryChoice = ref('permanent')
const expiryLocal = ref('')
const clockNow = ref(Date.now())
const dayMs = 86400000
let expiryTimer
onMounted(() => { expiryTimer = setInterval(() => { clockNow.value = Date.now() }, 15000) })
onBeforeUnmount(() => {
  clearInterval(expiryTimer)
  if (clientSearchTimer) clearTimeout(clientSearchTimer)
})
const expired = k => k.effectiveExpiryMs != null && k.effectiveExpiryMs <= clockNow.value
function expiryTone(k) {
  if (!k.effectiveExpiryMs || k.status === 'REVOKED') return ''
  if (expired(k)) return 'expiry-red'
  return k.effectiveExpiryMs - clockNow.value <= 7 * dayMs ? 'expiry-amber' : ''
}
function expiryText(ms) {
  if (!ms) return '永久有效'
  const d = new Date(ms)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,19).replace('T',' ')
}
const expiryEnd = computed(() => {
  if (expiryChoice.value === 'permanent' || expiryChoice.value === 'keep') return null
  if (expiryChoice.value === 'custom') return Date.parse(expiryLocal.value)
  return Math.max(clockNow.value, editingKey.value?.effectiveExpiryMs || 0) + Number(expiryChoice.value) * dayMs
})
function expiryPayload() {
  if (expiryChoice.value === 'keep') return 'keep'
  if (expiryChoice.value === 'permanent') return null
  if (!Number.isFinite(expiryEnd.value) || expiryEnd.value <= Date.now()) {
    showToast('请选择晚于当前时间的到期时间', 'warning')
    return false
  }
  return new Date(expiryEnd.value).toISOString()
}

function openCreateKey() {
  editingKey.value = null
  issueQuota.value = ''
  keyQuotaUnlimited.value = true
  clockNow.value = Date.now()
  expiryChoice.value = 'permanent'
  expiryLocal.value = ''
  keyForm.name = ''
  keyForm.scopes = ['chat']
  keyForm.agentScope = []
  keyForm.workflowScope = []
  agentPickerQuery.value = ''
  agentPickerPage.value = 1
  keyModalOpen.value = true
  loadPickerAgents()
}

function openEditKey(k) {
  editingKey.value = k
  clockNow.value = Date.now()
  keyForm.name = k.name || ''
  keyForm.scopes = Array.isArray(k.scopes) ? [...k.scopes] : []
  keyForm.agentScope = Array.isArray(k.agentScope) ? [...k.agentScope] : []
  keyForm.workflowScope = Array.isArray(k.workflowScope) ? [...k.workflowScope] : []
  keyQuotaUnlimited.value = !(k.dailyTokenQuota > 0)
  issueQuota.value = k.dailyTokenQuota > 0 ? Number(k.dailyTokenQuota) : ''
  expiryChoice.value = k.effectiveExpiryMs ? 'keep' : 'permanent'
  expiryLocal.value = k.effectiveExpiryMs && !expired(k) ? expiryText(k.effectiveExpiryMs).replace(' ', 'T') : ''
  agentPickerQuery.value = ''
  agentPickerPage.value = 1
  keyModalOpen.value = true
  loadPickerAgents()
}

function loadPickerWorkflows() {
  http.get('/api/workflows', { page: 1, size: 50 }).then(r => { if (r.success) pickerWorkflows.value = r.data.records })
}

async function loadPickerAgents() {
  loadPickerWorkflows()
  const res = await http.get('/api/agents', { page: 1, size: 200 })
  if (res.success) agents.value = res.data?.records || res.data?.content || agents.value
}

async function submitKeyForm() {
  if (!keyForm.name.trim()) {
    showToast('请填写凭证名称', 'warning')
    return
  }
  if (!(keyForm.scopes || []).length) {
    showToast('请至少选择一项权限范围', 'warning')
    return
  }
  if (keyAgentScopeRequired.value && !(keyForm.agentScope || []).length) {
    showToast('超级管理员凭证必须限定智能体范围', 'warning')
    return
  }
  if (keyWorkflowScopeRequired.value && !keyForm.workflowScope.length) {
    showToast('超级管理员凭证必须限定工作流范围', 'warning')
    return
  }
  if (!keyQuotaUnlimited.value && (!Number.isSafeInteger(issueQuota.value) || issueQuota.value < 1)) {
    showToast('请输入正整数每日 Token 配额', 'warning')
    return
  }
  const expiresAt = expiryPayload()
  if (expiresAt === false) return
  if (editingKey.value) {
    await updateKey(expiresAt)
  } else {
    await createKey(expiresAt)
  }
}

async function updateKey(expiresAt) {
  if (!editingKey.value || savingKey.value) return
  savingKey.value = true
  try {
    const res = await http.put('/api/open-api-keys/' + encodeURIComponent(editingKey.value.id), {
      name: keyForm.name.trim(),
      scopes: [...keyForm.scopes],
      agentScope: [...keyForm.agentScope],
      workflowScope: [...keyForm.workflowScope],
      dailyTokenQuota: keyQuotaUnlimited.value ? 0 : issueQuota.value,
      expiresAt: expiresAt ?? 'permanent'
    })
    if (res.success) {
      keyModalOpen.value = false
      editingKey.value = null
      showToast('凭证配置已更新，原 Key 保持不变', 'success')
      await loadAll()
    } else showToast(res.message || '更新失败', 'error')
  } finally {
    savingKey.value = false
  }
}

async function createKey(expiresAt) {
  savingKey.value = true
  try {
    const res = await http.post('/api/open-api-keys', {
      name: keyForm.name.trim(),
      scopes: [...keyForm.scopes],
      agentScope: [...keyForm.agentScope],
      workflowScope: [...keyForm.workflowScope],
      dailyTokenQuota: keyQuotaUnlimited.value ? null : issueQuota.value,
      expiresAt
    })
    if (res.success) {
      keyModalOpen.value = false
      const plaintext = res.data?.plaintext || ''
      plaintextModal.value = plaintext
      plaintextModal.open = true
      if (res.data?.key?.id && plaintext) {
        try {
          localStorage.setItem('open_key_plaintext_' + res.data.key.id, plaintext)
          localStorage.setItem('open_key_plaintext_last', plaintext)
          sessionStorage.setItem('open_api_debug_key', plaintext)
        } catch {}
      }
      await loadAll()
    } else showToast(res.message || '签发失败', 'error')
  } finally {
    savingKey.value = false
  }
}

async function setKeyStatus(key, status) {
  const res = await http.put(`/api/open-api-keys/${key.id}/status`, { status })
  if (res.success) {
    showToast('凭证状态已更新', 'success')
    await loadAll()
  } else showToast(res.message || '更新失败', 'error')
}

function copyPlaintext() {
  navigator.clipboard.writeText(plaintextModal.value)
  showToast('已复制', 'success')
}

function openCreateClient() {
  clientForm.id = ''
  clientForm.clientType = 'SN'
  clientForm.clientId = ''
  clientForm.label = ''
  clientForm.rateLimitRpm = null
  clientForm.dailyTokenQuota = null
  clientModalOpen.value = true
}

function openEditClient(c) {
  clientForm.id = c.id
  clientForm.clientType = c.clientType
  clientForm.clientId = c.clientId
  clientForm.label = c.label || ''
  clientForm.rateLimitRpm = c.rateLimitRpm || null
  clientForm.dailyTokenQuota = c.dailyTokenQuota || null
  clientModalOpen.value = true
}

async function saveClient() {
  if (savingClient.value) return
  const payload = {
    clientType: clientForm.clientType,
    clientId: clientForm.clientId,
    label: clientForm.label,
    rateLimitRpm: clientForm.rateLimitRpm || null,
    dailyTokenQuota: clientForm.dailyTokenQuota || null
  }
  if (clientForm.id) payload.id = clientForm.id
  savingClient.value = true
  try {
    const res = await http.post('/api/security/clients', payload)
    if (res.success) {
      clientModalOpen.value = false
      showToast(clientForm.id ? '终端配置已更新' : '终端已成功登记', 'success')
      await loadAll()
    } else showToast(res.message || '保存失败', 'error')
  } finally {
    savingClient.value = false
  }
}

function hasClientControls(c) {
  return !!(c.rateLimitRpm || c.dailyTokenQuota || c.chatCallLimit || c.chatDailyLimit || c.allowedHours || c.maxInputChars
    || c.webSearchLimit || c.webSearchDailyLimit)
}

function openControls(c) {
  if (c.status !== 'ACTIVE') {
    showToast('只有已启用的终端可以设置设备管控', 'warning')
    return
  }
  controlsModal.client = c
  controlsForm.rateLimitRpm = c.rateLimitRpm || null
  controlsForm.dailyTokenQuota = c.dailyTokenQuota || null
  controlsForm.maxInputChars = c.maxInputChars || null
  controlsForm.allowedHours = c.allowedHours || ''
  controlsForm.chatCallLimit = c.chatCallLimit || null
  controlsForm.chatDailyLimit = c.chatDailyLimit || null
  controlsForm.webSearchLimit = c.webSearchLimit || null
  controlsForm.webSearchDailyLimit = c.webSearchDailyLimit || null
  controlsModal.open = true
}

// 空输入框经 v-model.number 会变成 ''，统一按「不限」传 null
const numOrNull = v => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v))

async function saveControls() {
  if (controlsModal.saving || !controlsModal.client) return
  const hours = controlsForm.allowedHours || ''
  if (hours && !/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(hours)) {
    showToast('允许调用时段格式应为 HH:mm-HH:mm，例如 08:00-22:00', 'warning')
    return
  }
  const payload = {
    rateLimitRpm: numOrNull(controlsForm.rateLimitRpm),
    dailyTokenQuota: numOrNull(controlsForm.dailyTokenQuota),
    maxInputChars: numOrNull(controlsForm.maxInputChars),
    allowedHours: hours || null,
    chatCallLimit: numOrNull(controlsForm.chatCallLimit),
    chatDailyLimit: numOrNull(controlsForm.chatDailyLimit),
    webSearchLimit: numOrNull(controlsForm.webSearchLimit),
    webSearchDailyLimit: numOrNull(controlsForm.webSearchDailyLimit)
  }
  if (invalidCountRule.value) {
    showToast(invalidCountRule.value.text, 'warning')
    return
  }
  controlsModal.saving = true
  try {
    const res = await http.put(`/api/security/clients/${encodeURIComponent(controlsModal.client.id)}/controls`, payload)
    if (res.success) {
      controlsModal.open = false
      showToast('设备管控已保存', 'success')
      await loadAll()
    } else showToast(res.message || '保存失败', 'error')
  } finally {
    controlsModal.saving = false
  }
}

// scope: daily / total 是对话次数，web_daily / web_total 是联网搜索次数，各自清零互不影响
const RESET_SCOPES = {
  daily: { confirm: '确定清零该终端今日已用的对话次数吗？', patch: () => ({ chatCallsToday: 0 }) },
  total: { confirm: '确定清零该终端累计已用的对话次数吗？清零后无法恢复。', patch: d => ({ chatCallsUsed: 0, chatCallsResetAt: d?.chatCallsResetAt || new Date().toISOString() }) },
  web_daily: { confirm: '确定清零该终端今日已用的联网搜索次数吗？', patch: () => ({ webSearchToday: 0 }) },
  web_total: { confirm: '确定清零该终端累计已用的联网搜索次数吗？清零后无法恢复。', patch: d => ({ webSearchUsed: 0, webSearchResetAt: d?.webSearchResetAt || new Date().toISOString() }) }
}
async function resetControlCalls(scope) {
  const spec = RESET_SCOPES[scope]
  if (controlsModal.resetting || !controlsModal.client || !spec) return
  if (!await confirmDialog(spec.confirm)) return
  controlsModal.resetting = true
  try {
    const res = await http.post(`/api/security/clients/${encodeURIComponent(controlsModal.client.id)}/controls/reset-calls?scope=${scope}`)
    if (res.success) {
      controlsModal.client = { ...controlsModal.client, ...spec.patch(res.data) }
      showToast(res.message || '已清零', 'success')
      await loadAll()
    } else showToast(res.message || '清零失败', 'error')
  } finally {
    controlsModal.resetting = false
  }
}

async function setClientStatus(c, status) {
  const res = await http.put(`/api/security/clients/${c.id}/status`, { status })
  if (res.success) {
    const msg = status === 'ACTIVE' ? '终端已启用' : status === 'DISABLED' ? '终端已停用' : '状态已更新'
    showToast(msg, 'success')
    await loadAll()
  } else showToast(res.message || '更新失败', 'error')
}

async function removeClient(c) {
  const res = await http.del(`/api/security/clients/${c.id}`)
  if (res.success) {
    showToast('已删除', 'success')
    await loadAll()
  } else showToast(res.message || '删除失败', 'error')
}

function askDelete(type, item) {
  const copy = {
    key: {
      title: '确认删除凭证',
      message: `删除后密钥 ${item.keyPrefix || ''}… 立即失效，无法恢复。第三方调用将返回无效凭证。`
    },
    client: {
      title: '确认删除终端',
      message: `确定删除接入终端 ${item.clientId || ''} 吗？强制校验开启后，该设备将无法调用开放接口。`
    },
    provider: {
      title: '确认删除对接通道',
      message: `将同时解除该通道下的账号绑定。确定删除「${item.name || item.code}」吗？`
    },
    identity: {
      title: '确认解绑',
      message: `确定解除与 ${item.displayName || item.externalId || '外部账号'} 的绑定吗？`
    }
  }
  Object.assign(deleteModal, { open: true, type, item, saving: false, ...copy[type] })
}

async function confirmDelete() {
  const { type, item } = deleteModal
  if (!item) return
  deleteModal.saving = true
  try {
    if (type === 'key') {
      const res = await http.del(`/api/open-api-keys/${item.id}`)
      if (!res.success) {
        showToast(res.message || '删除失败', 'error')
        return
      }
      showToast('凭证已删除', 'success')
    } else if (type === 'client') {
      await removeClient(item)
      deleteModal.open = false
      return
    } else if (type === 'provider') {
      const res = await http.del(`/api/security/identity-providers/${item.id}`)
      if (!res.success) {
        showToast(res.message || '删除失败', 'error')
        return
      }
      showToast('对接通道已删除', 'success')
    } else if (type === 'identity') {
      await unbindIdentity(item)
      deleteModal.open = false
      return
    }
    deleteModal.open = false
    await loadAll()
  } finally {
    deleteModal.saving = false
  }
}

function openProviderModal() {
  providerForm.id = ''
  providerForm.code = ''
  providerForm.name = ''
  providerForm.credential = ''
  providerModalOpen.value = true
}

function editProvider(p) {
  providerForm.id = p.id
  providerForm.code = p.code
  providerForm.name = p.name
  providerForm.direction = p.direction
  providerForm.baseUrl = p.baseUrl || ''
  providerForm.onUserCreated = p.onUserCreated || 'OFF'
  providerForm.operations = p.operations || '{}'
  providerForm.credential = ''
  providerModalOpen.value = true
}

async function saveProvider() {
  const res = await http.post('/api/security/identity-providers', { ...providerForm })
  if (res.success) {
    providerModalOpen.value = false
    showToast('对接通道已保存', 'success')
    await loadAll()
  } else showToast(res.message || '保存失败', 'error')
}

async function probeProvider(p) {
  const res = await http.post(`/api/security/identity-providers/${p.id}/probe`)
  showToast(res.data?.message || res.message || '完成', res.data?.success ? 'success' : 'error')
}

function openBindModal() {
  bindForm.provider = providers.value[0]?.code || ''
  bindForm.mode = 'MANUAL'
  bindForm.externalId = ''
  bindModalOpen.value = true
}

async function bindIdentity() {
  const res = await http.post('/api/security/identities', { ...bindForm })
  if (res.success) {
    bindModalOpen.value = false
    showToast('绑定已提交', 'success')
    await loadAll()
  } else showToast(res.message || '绑定失败', 'error')
}

async function syncIdentity(item) {
  const res = await http.post(`/api/security/identities/${item.id}/sync`)
  if (res.success) {
    showToast('已同步', 'success')
    await loadAll()
  } else showToast(res.message || '同步失败', 'error')
}

async function unbindIdentity(item) {
  const res = await http.del(`/api/security/identities/${item.id}`)
  if (res.success) {
    showToast('已解绑', 'success')
    await loadAll()
  }
}

// Base URL & Copy Utility
const apiBaseUrl = computed(() => {
  if (typeof window === 'undefined') return '/open/v1'
  return `${window.location.origin}/open/v1`
})

function fallbackCopy(text, label) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  try {
    document.execCommand('copy')
    showToast(`已复制${label}到剪贴板`, 'success')
  } catch {
    showToast('复制失败，请手动选择复制', 'error')
  }
  document.body.removeChild(ta)
}

function copyText(text, label = '内容') {
  if (!text) return
  if (navigator?.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(`已复制${label}到剪贴板`, 'success')
    }).catch(() => {
      fallbackCopy(text, label)
    })
  } else {
    fallbackCopy(text, label)
  }
}



// Usage Metrics State
function formatLocalDate(d) {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function calcPresetDates(range) {
  const now = new Date()
  const to = formatLocalDate(now)
  if (range === 'today') return { from: to, to }
  const start = new Date(now)
  start.setDate(start.getDate() - (range === '7d' ? 7 : 30))
  return { from: formatLocalDate(start), to }
}

const initialUsageDates = calcPresetDates('30d')
const usageRange = ref('30d')
const usageFrom = ref(initialUsageDates.from)
const usageTo = ref(initialUsageDates.to)
const usageAgentId = ref('')
const usageClientType = ref('')
const usageClientKeyword = ref('')
const usageSubTab = ref('daily')
const usageSummary = ref({})
const usageDailyList = ref([])
const usageDailyPage = ref(1)
const usageDailyTotalPages = computed(() => Math.max(1, Math.ceil(usageDailyList.value.length / PAGE_SIZE)))
const pagedUsageDailyList = computed(() => {
  const start = (usageDailyPage.value - 1) * PAGE_SIZE
  return usageDailyList.value.slice(start, start + PAGE_SIZE)
})
const usageLogs = ref([])
const usageLogsPage = ref(1)
const usageLogsResult = ref({ total: 0, page: 1, totalPages: 1, size: 10 })
const loadingUsage = ref(false)

const clientMapById = computed(() => {
  const map = new Map(clientDirectory.value)
  for (const c of clients.value || []) {
    if (c && c.id) map.set(c.id, c)
  }
  return map
})

function formatClientDisplay(id) {
  if (!id) return '—'
  const c = clientMapById.value.get(id)
  if (!c) return id
  const typeTag = c.clientType ? `[${c.clientType}] ` : ''
  const main = c.clientId || c.id
  return c.label ? `${typeTag}${main} (${c.label})` : `${typeTag}${main}`
}

function clientDisplayTitle(id) {
  const c = clientMapById.value.get(id)
  if (!c) return id
  return `${c.clientType || ''} ${c.clientId || ''} ${c.label ? '· ' + c.label : ''} (${c.id})`.trim()
}

const usageClientPlaceholder = computed(() => {
  const map = {
    SN: '输入设备 SN 编号或标签',
    MAC: '输入 MAC 地址（可省略冒号）或标签',
    IMEI: '输入设备 IMEI 号或标签',
    APP_ID: '输入 APP_ID 或应用名称',
    CUSTOM_KEY: '输入自定义标识或标签'
  }
  return map[usageClientType.value] || '输入 SN / MAC / IMEI / APP_ID / 标签'
})

const hasUsageFilters = computed(() => (
  !!usageAgentId.value.trim()
  || !!usageClientType.value
  || !!usageClientKeyword.value.trim()
  || usageRange.value !== '30d'
))

watch(usageDailyTotalPages, (total) => {
  if (usageDailyPage.value > total) usageDailyPage.value = total
})

const avgLatencyText = computed(() => {
  const calls = usageSummary.value.calls || 0
  const sum = usageSummary.value.latencySumMs || 0
  if (!calls) return '0 ms'
  return `${Math.round(sum / calls)} ms`
})

function httpStatusClass(status) {
  if (status >= 200 && status < 300) return 'st-success'
  if (status === 403 || status === 422 || status === 429) return 'st-denied'
  return 'st-error'
}

function changeUsageRange(r) {
  usageRange.value = r
  const { from, to } = calcPresetDates(r)
  usageFrom.value = from
  usageTo.value = to
  usageDailyPage.value = 1
  usageLogsPage.value = 1
  loadUsage()
}

function onCustomDateChange() {
  usageRange.value = 'custom'
  usageDailyPage.value = 1
  usageLogsPage.value = 1
  loadUsage()
}

function applyUsageFilters() {
  usageDailyPage.value = 1
  usageLogsPage.value = 1
  loadUsage()
}

function resetUsageFilters() {
  usageAgentId.value = ''
  usageClientType.value = ''
  usageClientKeyword.value = ''
  changeUsageRange('30d')
}

function buildUsageQueryParams() {
  const params = {}
  if (usageFrom.value) params.from = usageFrom.value
  if (usageTo.value) params.to = usageTo.value
  if (usageAgentId.value.trim()) params.agentId = usageAgentId.value.trim()
  if (usageClientType.value) params.clientType = usageClientType.value
  if (usageClientKeyword.value.trim()) params.clientKeyword = usageClientKeyword.value.trim()
  return params
}

function changeUsageLogsPage(delta) {
  const next = usageLogsPage.value + delta
  const max = Math.max(1, usageLogsResult.value.totalPages || 1)
  if (next < 1 || next > max) return
  usageLogsPage.value = next
  loadUsageLogs()
}

function setUsageLogsPage(p) {
  usageLogsPage.value = p
  loadUsageLogs()
}

async function loadUsage() {
  loadingUsage.value = true
  try {
    const params = buildUsageQueryParams()
    const [sumRes, dailyRes] = await Promise.all([
      http.get('/api/security/usage/summary', params),
      http.get('/api/security/usage/daily', params)
    ])
    if (sumRes.success) usageSummary.value = sumRes.data || {}
    if (dailyRes.success) usageDailyList.value = dailyRes.data || []
    await loadUsageLogs()
  } finally {
    loadingUsage.value = false
  }
}

async function loadUsageLogs() {
  const params = {
    ...buildUsageQueryParams(),
    page: usageLogsPage.value,
    size: 10
  }
  const res = await http.get('/api/security/usage/logs', params)
  if (res.success) {
    usageLogs.value = res.data?.records || res.data?.content || []
    usageLogsResult.value = {
      total: res.data?.total || 0,
      page: res.data?.page || usageLogsPage.value,
      totalPages: res.data?.totalPages || 1,
      size: res.data?.size || 10
    }
  }
}

watch(innerTab, (tab) => {
  if (tab === 'usage') {
    ensureClientDirectoryForUsage()
    loadUsage()
  }
})


// Alert Rules State & Methods
const alertRules = ref([])
const alertModal = reactive({
  open: false,
  id: '',
  name: '',
  metric: 'CALL_DENIED_RATE',
  threshold: 0.2,
  timeWindowMinutes: 15,
  webhookUrl: '',
  webhookSecret: '',
  enabled: true,
  silenceMinutes: 30,
  saving: false
})

const rotateModal = reactive({
  open: false,
  key: null,
  graceHours: 24,
  saving: false
})

function alertMetricLabel(m) {
  return ({
    CALL_DENIED_RATE: '调用拒绝率超标',
    HIGH_RISK_COUNT: '高危拦截频发',
    QUOTA_EXCEEDED_COUNT: '配额熔断频发'
  })[m] || m
}

async function loadAlertRules() {
  const res = await http.get('/api/security/alerts/rules')
  if (res.success) {
    alertRules.value = res.data || []
  }
}

function openCreateAlertModal() {
  Object.assign(alertModal, {
    open: true,
    id: '',
    name: '',
    metric: 'CALL_DENIED_RATE',
    threshold: 0.2,
    timeWindowMinutes: 15,
    webhookUrl: '',
    webhookSecret: '',
    enabled: true,
    silenceMinutes: 30,
    saving: false
  })
}

function editAlertRule(r) {
  Object.assign(alertModal, {
    open: true,
    id: r.id,
    name: r.name,
    metric: r.metric,
    threshold: r.threshold,
    timeWindowMinutes: r.timeWindowMinutes || 15,
    webhookUrl: r.webhookUrl,
    webhookSecret: r.webhookSecret || '',
    enabled: r.enabled !== false,
    silenceMinutes: r.silenceMinutes || 30,
    saving: false
  })
}

async function saveAlertRuleForm() {
  if (alertModal.saving) return
  alertModal.saving = true
  try {
    const res = await http.post('/api/security/alerts/rules', {
      id: alertModal.id || undefined,
      name: alertModal.name,
      metric: alertModal.metric,
      threshold: alertModal.threshold,
      timeWindowMinutes: alertModal.timeWindowMinutes,
      webhookUrl: alertModal.webhookUrl,
      webhookSecret: alertModal.webhookSecret,
      enabled: alertModal.enabled,
      silenceMinutes: alertModal.silenceMinutes
    })
    if (res.success) {
      alertModal.open = false
      showToast('告警规则已保存', 'success')
      await loadAlertRules()
    } else {
      showToast(res.message || '保存失败', 'error')
    }
  } finally {
    alertModal.saving = false
  }
}

async function testAlertWebhook(r) {
  showToast('正在发送测试 Webhook...', 'info')
  const res = await http.post(`/api/security/alerts/rules/${r.id}/test`)
  if (res.success && res.data?.success) {
    showToast(`Webhook 测试发送成功 (HTTP ${res.data.statusCode}, ${res.data.latencyMs}ms)`, 'success')
  } else {
    showToast(res.data?.error || res.message || 'Webhook 测试失败', 'error')
  }
}

async function deleteAlertRule(r) {
  if (!await confirmDialog(`确定删除告警规则「${r.name}」吗？`)) return
  const res = await http.del(`/api/security/alerts/rules/${r.id}`)
  if (res.success) {
    showToast('告警规则已删除', 'success')
    await loadAlertRules()
  } else {
    showToast(res.message || '删除失败', 'error')
  }
}

// Key Graceful Rotation
function openRotateModal(k) {
  rotateModal.key = k
  rotateModal.graceHours = 24
  rotateModal.open = true
}

async function confirmRotateKey() {
  if (!rotateModal.key || rotateModal.saving) return
  rotateModal.saving = true
  try {
    const res = await http.post(`/api/open-api-keys/${rotateModal.key.id}/rotate`, {
      graceHours: rotateModal.graceHours || 24
    })
    if (res.success) {
      rotateModal.open = false
      const newPlaintext = res.data?.newPlaintext || ''
      plaintextModal.value = newPlaintext
      plaintextModal.open = true
      if (res.data?.newKey?.id && newPlaintext) {
        try {
          localStorage.setItem('open_key_plaintext_' + res.data.newKey.id, newPlaintext)
          localStorage.setItem('open_key_plaintext_last', newPlaintext)
          sessionStorage.setItem('open_api_debug_key', newPlaintext)
        } catch {}
      }
      showToast('凭证已平滑轮换，新密钥已生效并已自动记入本地调试器', 'success')
      await loadAll()
    } else {
      showToast(res.message || '轮换失败', 'error')
    }
  } finally {
    rotateModal.saving = false
  }
}

watch(innerTab, (tab) => {
  if (tab === 'alerts') loadAlertRules()
  if (tab === 'about' && props.isSuperAdmin) aboutPanelRef.value?.refresh?.()
})

function resetAndReload(forceReload = true) {
  if (clientSearchTimer) {
    clearTimeout(clientSearchTimer)
    clientSearchTimer = null
  }
  suppressClientWatch = true
  keyQuery.value = ''
  clientQuery.value = ''
  clientFilter.value = ''
  keyPage.value = 1
  clientPage.value = 1
  auditPage.value = 1
  auditFilterRisk.value = ''
  auditFilterResult.value = ''
  clientDirectoryHydrated = false
  nextTick(() => {
    suppressClientWatch = false
    if (forceReload) {
      loadAll()
    }
  })
}

async function applyAssistantUiEffect(effect) {
  if (!effect) return
  if (effect.kind === 'console_form') {
    if (isViewer.value || keyModalOpen.value || clientModalOpen.value || savingClient.value || alertModal.open || rotateModal.open) return false
    const { operation, resourceRef, formData } = effect
    if (operation === 'key_create' || operation === 'key_rotate') {
      innerTab.value = 'keys'
      if (operation === 'key_create') {
        openCreateKey()
        fillAssistantDraft(keyForm, formData, ['name'])
      } else {
        const res = await http.get('/api/open-api-keys')
        const key = res?.success && findAssistantResource(res.data || [], resourceRef)
        if (!key || key.status !== 'ACTIVE') return false
        openRotateModal(key)
      }
    } else {
      if (operation.startsWith('terminal_')) {
        innerTab.value = 'clients'
        if (operation === 'terminal_create') openCreateClient()
        else {
          const res = await http.get('/api/security/clients')
          const client = res?.success && findAssistantResource(res.data || [], resourceRef, row => row.clientId)
          if (!client) return false
          openEditClient(client)
        }
        fillAssistantDraft(clientForm, formData, ['label', 'rateLimitRpm', 'dailyTokenQuota'])
      } else if (operation.startsWith('alert_')) {
        innerTab.value = 'alerts'
        if (operation === 'alert_create') openCreateAlertModal()
        else {
          await loadAlertRules()
          const rule = findAssistantResource(alertRules.value, resourceRef)
          if (!rule) return false
          editAlertRule(rule)
        }
        fillAssistantDraft(alertModal, formData, ['name', 'threshold', 'timeWindowMinutes', 'silenceMinutes', 'enabled'])
      } else return false
    }
    return true
  }
  const tabMap = {
    api_key: 'keys',
    terminal: 'clients',
    audit_log: 'audit',
    alert_rule: 'alerts',
    policy: 'policy'
  }
  if (effect.subTab && tabMap[effect.subTab]) {
    innerTab.value = tabMap[effect.subTab]
  }
  await nextTick()
  if (effect.kind === 'resource_created' && effect.operation === 'create' && effect.formData) {
    const fd = effect.formData
    showCopilotHud('AI 助手正在打开「签发开放凭证」弹窗…', 'running', 12000)
    await pressElement('.sec-page .btn-create-agent, .sec-page .sec-btn-primary', 320)
    editingKey.value = null
    Object.assign(keyForm, { name: '', scopes: ['chat'], agentScope: fd.agentId ? [fd.agentId] : [], workflowScope: [] })
    keyQuotaUnlimited.value = true
    issueQuota.value = ''
    expiryChoice.value = 'permanent'
    keyModalOpen.value = true
    await nextTick()
    await sleep(240)
    try {
      const dlg = '.sec-page .modal-backdrop.open .modal-dialog, .modal-backdrop.open .modal-dialog'
      if (fd.name) {
        showCopilotHud(`AI 助手正在填写凭证名称「${fd.name}」…`, 'running', 12000)
        await animateFieldType('apikey-name', (v) => { keyForm.name = v }, document.querySelector(`${dlg} input`), fd.name, 420)
      }
      showCopilotHud('AI 助手正在签发凭证…', 'running', 10000)
      await pressElement(`${dlg} button[type="submit"], ${dlg} .btn-create-agent`, 400)
    } finally {
      keyModalOpen.value = false
    }
  } else if (effect.operation === 'policy') {
    await pressElement('.sec-page .sec-btn-primary, .sec-page button[type="submit"]', 380)
  }
  await loadAll()
  await nextTick()
  spotlightElement('.sec-page .sec-card, .sec-page .sec-table, .sec-page', { durationMs: 2200, scroll: false, variant: 'flash' })
  finishCopilotHud(effect.label || '开放与安全配置已刷新')
}

defineExpose({
  resetAndReload,
  loadAll,
  applyAssistantUiEffect
})

onMounted(() => {
  resetAndReload(true)
})
</script>

<style scoped>
.key-workflow-list { display: flex; flex-direction: column; gap: 4px; max-block-size: 180px; overflow: auto; padding: 6px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); }
.key-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.key-table-card {
  overflow: hidden;
}
.key-card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 18px;
  border-bottom: 1px solid var(--border-color);
  background: var(--surface-subtle, rgba(15, 23, 42, 0.02));
  font-size: 12px;
  color: var(--text-muted);
}
.key-reset-hint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.key-total-pill {
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.key-table-scroll {
  overflow-x: auto;
}
.key-grid {
  width: 100%;
  min-width: 1040px;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}
.key-grid th {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 0.01em;
  padding: 12px 16px;
  background: var(--surface-subtle, rgba(15, 23, 42, 0.02));
  border-bottom: 1px solid var(--border-color);
  white-space: nowrap;
  text-align: left;
}
.key-grid td {
  vertical-align: middle;
  text-align: left;
  padding: 15px 16px;
  border-bottom: 1px solid var(--border-color);
  white-space: nowrap;
}
.key-grid tbody tr:last-child td {
  border-bottom: none;
}
.key-grid tbody tr {
  transition: background-color 0.14s ease;
}
.key-grid tbody tr:hover {
  background: var(--surface-subtle, rgba(65, 115, 241, 0.03));
}
.key-grid .key-end {
  text-align: right;
  padding-right: 18px;
}
.key-col-name {
  min-width: 210px;
  max-width: 290px;
}
.key-name-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.35;
}
.key-meta-line {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 6px;
}
.key-prefix-chip {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--surface-subtle, rgba(120, 140, 170, 0.08));
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
}
.key-origin-tag {
  font-size: 11.5px;
  color: var(--text-muted);
}
.key-origin-tag.migrated {
  color: var(--brand-text, var(--brand));
}
.key-owner-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 130px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--surface-subtle, rgba(120, 140, 170, 0.08));
  border: 1px solid var(--border-color);
  font-size: 12px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
}
.key-owner-pill i {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}
.key-col-scope {
  min-width: 185px;
}
.key-scope-chips {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: nowrap;
}
.key-scope-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--brand-text, var(--brand));
  background: var(--brand-soft, rgba(65, 115, 241, 0.08));
  border: 1px solid rgba(65, 115, 241, 0.16);
  line-height: 1.4;
}
.key-scope-more {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  background: var(--surface-subtle, rgba(120, 140, 170, 0.12));
  border: 1px solid var(--border-color);
  line-height: 1.4;
}
.key-sub, .key-limit {
  color: var(--text-muted);
}
.key-sub {
  margin-top: 6px;
  line-height: 1.35;
  font-size: 12px;
}
.key-agent-scope-line {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.key-agent-scope-line i {
  font-size: 10.5px;
  opacity: 0.78;
}
.key-state-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  background: var(--surface-subtle, rgba(120, 140, 170, 0.12));
  border: 1px solid var(--border-color);
  line-height: 1.45;
}
.key-state-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.key-state-pill.st-active {
  color: var(--accent-emerald, #2f8a63);
  background: rgba(47, 138, 99, 0.1);
  border-color: rgba(47, 138, 99, 0.24);
}
.key-state-pill.st-rotating {
  color: var(--accent-amber, #b7791f);
  background: rgba(217, 119, 6, 0.1);
  border-color: rgba(217, 119, 6, 0.28);
}
.key-state-pill.st-expired,
.key-state-pill.st-revoked {
  color: var(--accent-rose, #c8453e);
  background: rgba(220, 38, 38, 0.08);
  border-color: rgba(220, 38, 38, 0.22);
}
.key-expiry-line {
  display: flex;
  align-items: center;
  gap: 6px;
}
.key-warn-tag {
  padding: 0 5px;
  border-radius: 4px;
  font-size: 10.5px;
  font-weight: 600;
  color: #b7791f;
  background: rgba(245, 158, 11, 0.14);
}
.quota-cell {
  min-width: 165px;
}
.quota-figures {
  font-size: 13px;
  line-height: 1.35;
}
.quota-figures b {
  font-weight: 600;
  color: var(--text-primary);
}
.quota-cell.expiry-red .quota-figures b,
.quota-cell.expiry-amber .quota-figures b {
  color: inherit;
}
.quota-line {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 6px;
  font-size: 11.5px;
  line-height: 1.3;
}
.quota-line progress {
  appearance: none;
  width: 84px;
  height: 5px;
  border: none;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(128, 145, 170, 0.18);
  color: var(--brand-strong, #4777f5);
}
.quota-line progress::-webkit-progress-bar { background: transparent; }
.quota-line progress::-webkit-progress-value { background: currentColor; border-radius: 999px; }
.quota-line progress::-moz-progress-bar { background: currentColor; border-radius: 999px; }
.quota-pct {
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.quota-alert-tag {
  padding: 0 5px;
  border-radius: 4px;
  font-size: 10.5px;
  font-weight: 600;
  background: rgba(220, 38, 38, 0.12);
  color: #dc2626;
}
.expiry-red progress,
.expiry-amber progress {
  color: inherit;
}
.key-col-time .key-date {
  font-size: 13px;
  color: var(--text-primary);
}
.key-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: 6px;
}
.btn-key-edit {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 11px;
  border-radius: 7px;
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}
.btn-key-edit i {
  font-size: 12px;
  color: var(--text-secondary);
}
.btn-key-edit:hover {
  border-color: var(--brand-line, var(--brand));
  color: var(--brand-text, var(--brand));
  background: var(--brand-soft, rgba(65, 115, 241, 0.06));
}
.btn-key-edit:hover i {
  color: inherit;
}
.btn-key-enable:hover {
  color: var(--accent-emerald, #2f8a63) !important;
  background: rgba(47, 138, 99, 0.1) !important;
}
.key-modal-dialog {
  max-width: 1120px;
  width: 94vw;
  max-height: 90vh;
}
.key-modal-body {
  padding: 18px 24px;
  gap: 0;
}
.key-modal-cols {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr);
  gap: 24px;
  align-items: stretch;
}
.key-modal-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.key-modal-col-right {
  border-left: 1px solid var(--border-color);
  padding-left: 24px;
}
.key-col-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}
.key-col-title-row {
  margin-bottom: 0;
}
.key-col-hint {
  margin: -4px 0 6px;
  font-size: 12px;
  line-height: 1.4;
}
.key-edit-summary {
  padding: 9px 12px;
  border-radius: 9px;
  background: var(--surface-subtle, rgba(15, 23, 42, 0.03));
  border: 1px solid var(--border-color);
}
.key-edit-summary-top {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.key-summary-usage {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.key-summary-usage b {
  color: var(--text-primary);
  font-weight: 600;
}
.sec-scope-grid.key-scope-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.sec-scope-card.key-scope-card {
  padding: 8px 10px;
  gap: 8px;
  border-radius: 8px;
  min-width: 0;
  overflow: hidden;
}
.key-scope-card-body {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}
.key-scope-card-body .sec-scope-name {
  min-width: 0;
  flex-wrap: nowrap;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.key-scope-card-body .sec-scope-name code {
  overflow: hidden;
  text-overflow: ellipsis;
}
.key-scope-desc {
  font-size: 11.5px;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.key-agent-picker {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
.key-agent-list {
  flex: 1;
  min-height: 220px;
  max-height: 360px;
  overflow-y: auto;
}
.key-modal-footer {
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.key-footer-note {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}
.key-footer-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}
.key-form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.key-label-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.key-label-between .form-label {
  margin-bottom: 0;
}
.key-unlimited-check {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
}
.key-unlimited-box {
  display: flex;
  align-items: center;
  height: 42px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px dashed var(--border-color);
  background: var(--surface-subtle, rgba(15, 23, 42, 0.02));
  color: var(--text-muted);
  font-size: 12.5px;
  box-sizing: border-box;
}
.key-selected-badge {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.key-field-hint {
  margin-top: 5px;
  font-size: 12px;
  line-height: 1.4;
}
@media (max-width: 1280px) {
  .key-grid th, .key-grid td { padding-inline: 11px; }
  .key-grid .key-end {
    position: sticky;
    right: 0;
    background: var(--bg-card, #fff);
    box-shadow: -6px 0 12px rgba(16, 37, 72, 0.06);
  }
}
@media (max-width: 960px) {
  .key-modal-cols {
    grid-template-columns: 1fr;
    gap: 18px;
  }
  .key-modal-col-right {
    border-left: none;
    padding-left: 0;
    border-top: 1px solid var(--border-color);
    padding-top: 16px;
  }
  .key-agent-list {
    max-height: 260px;
  }
}
@media (max-width: 680px) {
  .key-form-row {
    grid-template-columns: 1fr;
  }
}
.sec-page .expiry-red { color: #dc2626; }
.sec-page .expiry-amber { color: #c26a08; }

.sec-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.users-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.users-title-badge-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.users-title-badge-row h2 {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: -0.02em;
}

.users-title-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: var(--radius-full);
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(59, 130, 246, 0.22));
  color: #6ee7b7;
  border: 1px solid rgba(16, 185, 129, 0.35);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.users-subtitle {
  color: var(--text-secondary);
  font-size: 0.88rem;
  margin: 6px 0 0 0;
}

.users-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-create-user {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--accent-blue), var(--accent-blue-hover));
  color: #ffffff;
  font-weight: 600;
  font-size: 0.9rem;
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.35);
  transition: all 0.2s ease;
}

.btn-create-user:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(59, 130, 246, 0.45);
}

.users-metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.user-metric-card {
  background: var(--bg-card);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: var(--shadow-card);
  transition: all 0.2s ease;
}

.user-metric-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
}

.metric-icon-box {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
}

.metric-icon-total {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  border: 1px solid rgba(59, 130, 246, 0.25);
}

.metric-icon-admin {
  background: rgba(139, 92, 246, 0.15);
  color: #c084fc;
  border: 1px solid rgba(139, 92, 246, 0.25);
}

.metric-icon-dev {
  background: rgba(6, 182, 212, 0.15);
  color: #22d3ee;
  border: 1px solid rgba(6, 182, 212, 0.25);
}

.metric-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.metric-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.metric-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.2;
}

.users-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
}

.sec-block {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.users-search-box {
  display: flex;
  align-items: center;
  position: relative;
  width: 320px;
}

.search-icon {
  position: absolute;
  left: 14px;
  color: var(--text-muted);
  font-size: 0.88rem;
  pointer-events: none;
}

.users-search-input {
  width: 100%;
  padding: 9px 36px 9px 38px;
  border-radius: var(--radius-md);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  font-size: 0.88rem;
  outline: none;
  transition: all 0.2s ease;
}

.users-search-input:focus {
  border-color: var(--accent-blue);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.users-filter-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.users-select-filter {
  height: 38px;
  padding: 0 34px 0 12px;
  border-radius: var(--radius-md);
  background-color: var(--bg-card, var(--bg-input));
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2364748b' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 11px center;
  background-size: 12px 12px;
  appearance: none;
  -webkit-appearance: none;
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  font-size: 0.86rem;
  outline: none;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.users-select-filter:hover {
  border-color: var(--border-hover, var(--accent-blue));
}

.users-select-filter:focus {
  border-color: var(--accent-blue);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.14);
}

.btn-users-refresh {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-users-refresh:hover {
  border-color: var(--border-hover);
  color: var(--text-primary);
}

.users-table-card {
  padding: 0;
  overflow: hidden;
}

.users-loading-state,
.users-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 56px 20px;
  color: var(--text-muted);
  gap: 12px;
}

.users-loading-state i {
  font-size: 2rem;
  color: var(--accent-blue);
}

.empty-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: var(--text-muted);
}

.users-empty-state h4 {
  font-size: 1.05rem;
  color: var(--text-primary);
  margin: 0;
}

.users-empty-state p {
  font-size: 0.85rem;
  margin: 0;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.modal-input {
  width: 100%;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  font-size: 0.9rem;
  outline: none;
  box-sizing: border-box;
  font-family: inherit;
  resize: vertical;
}

.modal-input:focus {
  border-color: var(--accent-blue);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.custom-checkbox-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
  margin-right: 16px;
}

.custom-checkbox-row input {
  cursor: pointer;
  accent-color: var(--accent-blue);
  width: 15px;
  height: 15px;
}

.role-selector-radios {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.role-radio-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.2s ease;
}

.role-radio-card:hover {
  border-color: var(--border-hover);
}

.role-radio-card.selected {
  border-color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.08);
}

.role-radio-card input {
  margin-top: 4px;
  cursor: pointer;
}

.radio-card-content {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
}

.radio-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);
}

.radio-desc {
  font-size: 0.78rem;
  color: var(--text-muted);
  margin: 0;
  line-height: 1.4;
}

.sec-pad {
  padding: 18px;
}

.sec-row-actions {
  display: inline-flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.sec-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  padding: 6px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
}

.sec-tab {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  padding: 8px 14px;
  border-radius: 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  transition: background 0.15s ease, color 0.15s ease;
}

.sec-tab:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.04);
}

.sec-tab.active {
  background: rgba(59, 130, 246, 0.16);
  color: var(--text-primary);
  font-weight: 600;
}

.sec-split {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 16px;
}

.sec-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 18px 0;
  margin-bottom: 4px;
}

.sec-card-head h3,
.sec-block-title {
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px;
}

.sec-block-title {
  padding: 4px 0 0;
}

.sec-empty,
.sec-empty-cell {
  color: var(--text-muted);
  font-size: 13px;
  padding: 24px 8px;
  text-align: center;
}

.sec-event-row,
.sec-provider-row {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  border-bottom: 1px solid var(--border-color);
}

.sec-provider-row {
  justify-content: space-between;
}

.sec-risk-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent-rose);
  flex-shrink: 0;
}

.sec-event-action {
  font-size: 13px;
  font-weight: 600;
}

.sec-event-meta,
.sec-muted {
  font-size: 12px;
  color: var(--text-muted);
}

.sec-name {
  font-weight: 600;
}

.sec-help {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.sec-error {
  color: var(--accent-rose);
  font-size: 12px;
  margin-top: 4px;
}

.sec-code {
  font-size: 12px;
  background: var(--bg-input);
  padding: 2px 8px;
  border-radius: 6px;
}

.sec-chip {
  display: inline-block;
  font-size: 11px;
  padding: 2px 8px;
  margin: 0 4px 4px 0;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
}

.sec-status {
  font-size: 12px;
  font-weight: 600;
}

.st-active,
.st-success {
  color: var(--accent-emerald);
}

.st-disabled,
.st-pending,
.st-warning,
.st-pending_sync {
  color: var(--accent-amber);
}

.st-revoked,
.st-denied,
.st-blocked,
.st-error,
.st-sync_failed {
  color: var(--accent-rose);
}

.sec-switch-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
}

.sec-switch {
  width: 44px;
  height: 24px;
  border-radius: 999px;
  border: 0;
  background: #334155;
  position: relative;
  cursor: pointer;
}

.sec-switch:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.sec-switch.on {
  background: var(--accent-rose);
}

.sec-switch-knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  transition: left .2s;
}

.sec-switch.on .sec-switch-knob {
  left: 23px;
}

.sec-policy-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
}

.sec-readonly {
  opacity: 0.78;
  pointer-events: none;
}

.sec-save-bar {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.sec-scope-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.sec-scope-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  min-width: 0;
  overflow: hidden;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  cursor: pointer;
}

.sec-scope-card.selected {
  border-color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.08);
}

.sec-scope-card input {
  margin-top: 3px;
  accent-color: var(--accent-blue);
}

.sec-scope-name {
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.sec-scope-name code {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
}

.sec-agent-picker {
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-card);
  overflow: hidden;
}

.sec-agent-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-color);
}

.sec-agent-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 12px 0;
}

.sec-chip-action {
  cursor: pointer;
  border: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.sec-chip-action:hover {
  background: rgba(244, 63, 94, 0.15);
  color: var(--accent-rose);
}

.sec-agent-empty-hint {
  font-size: 12px;
  color: var(--text-muted);
  padding: 10px 12px 0;
}

.sec-agent-list {
  padding: 8px;
}

.sec-agent-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px 10px;
  border-top: 1px solid var(--border-color);
  font-size: 12px;
  color: var(--text-muted);
}

.sec-agent-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
}

.sec-agent-row:hover,
.sec-agent-row.selected {
  background: rgba(59, 130, 246, 0.08);
}

.sec-agent-row .sec-name {
  flex: 1;
}

.sec-agent-row input {
  accent-color: var(--accent-blue);
}

.sec-plaintext {
  display: block;
  word-break: break-all;
  padding: 14px;
  border-radius: 10px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  font-size: 14px;
}

.btn-danger-confirm {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

/* ================= Docs & Quickstart Styles ================= */
.sec-doc-hero {
  padding: 24px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.05), rgba(16, 185, 129, 0.04)), var(--bg-card);
}

.sec-doc-hero-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  flex-wrap: wrap;
}

.sec-doc-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: var(--radius-full);
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  border: 1px solid rgba(59, 130, 246, 0.25);
  letter-spacing: 0.04em;
  margin-bottom: 8px;
}

.sec-doc-title {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 6px 0;
}

.sec-doc-desc {
  font-size: 0.88rem;
  color: var(--text-secondary);
  margin: 0;
  max-width: 680px;
  line-height: 1.5;
}

.sec-doc-baseurl-box {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 320px;
}

.sec-doc-baseurl-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--text-muted);
  letter-spacing: 0.06em;
}

.sec-doc-baseurl-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sec-doc-baseurl-content code {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--accent-blue);
  word-break: break-all;
}

.btn-copy-doc {
  background: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  border-radius: 6px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-copy-doc:hover {
  color: var(--accent-blue);
  border-color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.08);
}

.sec-doc-headers-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--border-color);
}

.sec-doc-header-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.header-name {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-format code {
  font-size: 0.78rem;
  color: var(--accent-blue);
  background: var(--bg-input);
  padding: 2px 6px;
  border-radius: 4px;
}

.header-desc {
  font-size: 0.78rem;
  color: var(--text-secondary);
  line-height: 1.4;
}

.badge-req {
  font-size: 0.68rem;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(244, 63, 94, 0.15);
  color: var(--accent-rose);
  border: 1px solid rgba(244, 63, 94, 0.3);
}

.badge-opt {
  font-size: 0.68rem;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  border: 1px solid rgba(59, 130, 246, 0.25);
}

/* Code Playground */
.sec-code-card {
  padding: 18px;
}

.code-head-left {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.code-head-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.doc-scenario-tabs {
  display: flex;
  gap: 4px;
  background: var(--bg-input);
  padding: 3px;
  border-radius: 8px;
}

.btn-scenario {
  border: none;
  background: transparent;
  padding: 5px 12px;
  border-radius: 6px;
  font-size: 0.8rem;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-scenario.active {
  background: var(--accent-blue);
  color: #fff;
  font-weight: 600;
}

.doc-lang-tabs {
  display: flex;
  gap: 3px;
  background: var(--bg-input);
  padding: 3px;
  border-radius: 8px;
}

.btn-lang {
  border: none;
  background: transparent;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 0.78rem;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-lang.active {
  background: var(--bg-card);
  color: var(--accent-blue);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
}

.btn-copy-code {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 0.8rem;
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-copy-code:hover {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.sec-code-pre {
  background: #090d16;
  color: #d1d5db;
  padding: 18px;
  border-radius: 10px;
  margin: 14px 0 0 0;
  overflow-x: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-size: 0.84rem;
  line-height: 1.6;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

/* API Directory */
.sec-api-directory {
  padding: 20px;
}

.sec-api-groups {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 16px;
}

.api-group-item {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  overflow: hidden;
}

.api-group-title {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  font-weight: 700;
  font-size: 0.88rem;
  border-bottom: 1px solid var(--border-color);
  background: rgba(255, 255, 255, 0.02);
}

.api-endpoints-list {
  display: flex;
  flex-direction: column;
}

.endpoint-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-color);
  transition: background 0.15s ease;
}

.endpoint-row:last-child {
  border-bottom: none;
}

.endpoint-row:hover {
  background: rgba(59, 130, 246, 0.04);
}

.method-badge {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  width: 58px;
  text-align: center;
  letter-spacing: 0.03em;
  flex-shrink: 0;
}

.method-badge.get {
  background: rgba(2, 132, 199, 0.15);
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.3);
}

.method-badge.post {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  border: 1px solid rgba(52, 211, 153, 0.3);
}

.method-badge.put {
  background: rgba(245, 158, 11, 0.15);
  color: #fbbf24;
  border: 1px solid rgba(251, 191, 36, 0.3);
}

.method-badge.delete {
  background: rgba(244, 63, 94, 0.15);
  color: #fb7185;
  border: 1px solid rgba(251, 113, 133, 0.3);
}

.endpoint-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 600;
  font-size: 0.85rem;
  color: var(--text-primary);
  min-width: 260px;
  flex-shrink: 0;
}

.scope-tag {
  font-size: 0.72rem;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(139, 92, 246, 0.12);
  color: #c084fc;
  border: 1px solid rgba(139, 92, 246, 0.25);
  white-space: nowrap;
  flex-shrink: 0;
}

.endpoint-desc {
  font-size: 0.82rem;
  color: var(--text-secondary);
  flex: 1;
}

.sec-error-dict {
  padding: 20px;
}

.table-responsive {
  overflow-x: auto;
}

/* ================= Usage Styles ================= */
.usage-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.usage-title-row h3 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
}

.usage-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.metric-sub-label {
  font-size: 0.72rem;
  color: var(--text-muted);
}

.sec-sub-tabs-row {
  margin: 4px 0 0 0;
}

.sec-sub-tabs {
  display: inline-flex;
  gap: 6px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  padding: 4px;
  border-radius: 10px;
}

.btn-sub-tab {
  border: none;
  background: transparent;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.btn-sub-tab.active {
  background: var(--accent-blue);
  color: #fff;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
}

.btn-outline-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-card);
  color: var(--text-primary);
  font-weight: 500;
  font-size: 0.88rem;
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-outline-action:hover:not(:disabled) {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.06);
}

.btn-outline-action:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sec-selection-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.25);
  border-radius: var(--radius-md);
  font-size: 0.88rem;
  animation: fadeIn 0.2s ease;
}

.selection-banner-text {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-primary);
}

.selection-pending-badge {
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 999px;
  padding: 1px 8px;
  font-size: 0.76rem;
  font-weight: 600;
}

.selection-banner-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.custom-table-checkbox {
  accent-color: var(--accent-blue);
  width: 16px;
  height: 16px;
  cursor: pointer;
  vertical-align: middle;
}

.row-selected {
  background: rgba(59, 130, 246, 0.05) !important;
}

.sec-quota-badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.sec-chip-quota {
  background: rgba(168, 85, 247, 0.12) !important;
  color: #c084fc !important;
  border: 1px solid rgba(168, 85, 247, 0.25);
}

/* 对话次数已用满 */
.sec-chip-full {
  background: rgba(244, 63, 94, 0.12) !important;
  color: var(--accent-rose) !important;
}

/* 设备管控弹窗：头部、底部固定，中间滚动 */
.dc-modal {
  max-width: 760px;
}

.dc-form {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.dc-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 24px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dc-intro {
  margin: 0;
}

.dc-group {
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 10px 14px 12px;
}

.dc-group-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.dc-help {
  color: var(--text-muted);
  font-size: 12px;
  cursor: help;
}

.dc-field-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.dc-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  min-width: 0;
}

.dc-field .modal-input,
.dc-count-input {
  height: 34px;
  padding: 0 10px;
  font-size: 13px;
}

/* 每行：名称 | 上限输入 | 已用 + 进度条 | 清零 */
.dc-count-row {
  display: grid;
  grid-template-columns: 118px 170px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
}

.dc-count-row + .dc-count-row {
  border-top: 1px dashed var(--border-color);
}

.dc-count-label {
  display: flex;
  flex-direction: column;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.dc-count-label small {
  font-size: 11px;
  font-weight: 400;
  color: var(--text-muted);
}

.dc-count-usage {
  font-size: 12px;
  color: var(--text-secondary);
  min-width: 0;
}

.dc-count-row.is-full .dc-count-usage {
  color: var(--accent-rose);
}

.dc-reset-btn {
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  border-radius: 6px;
  padding: 3px 10px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}

.dc-reset-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.dc-bar {
  height: 4px;
  border-radius: 2px;
  background: var(--border-color);
  margin-top: 5px;
  overflow: hidden;
}

.dc-bar-fill {
  height: 100%;
  background: var(--progress-fill);
  transition: width 0.3s;
}

.dc-count-row.is-full .dc-bar-fill {
  background: var(--accent-rose);
}

.dc-rule {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin-top: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  background: rgba(59, 130, 246, 0.08);
  color: var(--text-secondary);
}

.dc-rule.is-warn {
  background: rgba(244, 63, 94, 0.08);
  color: var(--accent-rose);
}

.dc-rule i {
  margin-top: 3px;
}

.dc-group-note {
  margin: 6px 0 0;
  line-height: 1.6;
}

.dc-footer {
  padding: 12px 24px;
}

@media (max-width: 720px) {
  .dc-field-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dc-count-row {
    grid-template-columns: 96px minmax(0, 1fr) auto;
  }

  .dc-count-usage {
    grid-column: 1 / -1;
    order: 3;
  }
}

.sec-client-type-badge {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-field-tip {
  font-size: 0.76rem;
  color: var(--text-muted);
  margin: 4px 0 0 0;
  line-height: 1.4;
}

.sec-muted-hint {
  font-size: 0.76rem;
  color: var(--text-muted);
  margin-left: 6px;
  font-weight: normal;
}

.import-tips-box {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 12px;
  font-size: 0.82rem;
  color: var(--text-secondary);
  line-height: 1.5;
}

.import-tips-title {
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.import-upload-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.import-file-name {
  font-size: 0.82rem;
  color: var(--accent-blue);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.import-result-summary {
  margin-top: 12px;
  padding: 12px;
  border-radius: 8px;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  font-size: 0.85rem;
}

.import-result-summary.has-errors {
  background: rgba(245, 158, 11, 0.1);
  border-color: rgba(245, 158, 11, 0.3);
}

.result-summary-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: var(--text-primary);
}

.result-error-list {
  margin-top: 8px;
  max-height: 120px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.result-error-item {
  font-size: 0.78rem;
  color: var(--accent-rose);
  background: rgba(244, 63, 94, 0.08);
  padding: 4px 8px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.code-font {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.usage-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
  padding: 14px 16px;
  margin-bottom: 16px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
}

.usage-filter-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 185px;
  flex: 1 1 190px;
}

.usage-filter-type {
  min-width: 130px;
  flex: 0 0 140px;
}

.usage-filter-dates {
  min-width: 270px;
  flex: 0 0 auto;
}

.usage-filter-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 0.02em;
}

.usage-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.usage-input-icon {
  position: absolute;
  left: 10px;
  font-size: 12px;
  color: var(--text-muted);
  pointer-events: none;
}

.usage-filter-input,
.usage-filter-select,
.usage-date-input {
  width: 100%;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 13px;
  padding: 0 10px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.usage-filter-input {
  padding-left: 30px;
}

.usage-filter-input:focus,
.usage-filter-select:focus,
.usage-date-input:focus {
  outline: none;
  border-color: var(--border-glow, var(--accent-blue));
  box-shadow: 0 0 0 2px var(--brand-soft-2, rgba(59, 130, 246, 0.16));
}

.usage-date-range {
  display: flex;
  align-items: center;
  gap: 6px;
}

.usage-date-input {
  width: 134px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
}

.usage-date-sep {
  font-size: 12px;
  color: var(--text-muted);
}

.usage-filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.usage-btn-query,
.usage-btn-reset {
  height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.audit-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.audit-filter-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.audit-filter-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.audit-filter-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  white-space: nowrap;
}

.filter-select-sm {
  height: 36px;
  min-width: 148px;
  padding: 0 34px 0 12px;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card, var(--bg-input));
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2364748b' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 11px center;
  background-size: 12px 12px;
  appearance: none;
  -webkit-appearance: none;
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
}

.filter-select-sm:hover {
  border-color: var(--border-hover, var(--accent-blue));
}

.filter-select-sm:focus {
  border-color: var(--accent-blue);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.14);
}

.audit-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.audit-reset-btn {
  height: 36px;
  padding: 0 12px;
  font-size: 13px;
}

.page-size-select {
  height: 32px;
  padding: 0 28px 0 10px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card, var(--bg-input));
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2364748b' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 9px center;
  background-size: 11px 11px;
  appearance: none;
  -webkit-appearance: none;
  color: var(--text-primary);
  font-size: 12.5px;
  cursor: pointer;
  margin-right: 4px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.page-size-select:hover:not(:disabled) {
  border-color: var(--border-glow, var(--accent-blue));
}

.page-size-select:focus {
  outline: none;
  border-color: var(--border-glow, var(--accent-blue));
  box-shadow: 0 0 0 2px var(--brand-soft-2, rgba(59, 130, 246, 0.16));
}

.page-size-select:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.agent-table.is-table-loading {
  opacity: 0.6;
  transition: opacity 0.15s ease;
}

@media (max-width: 1100px) {
  .sec-split,
  .sec-policy-grid,
  .users-metrics-grid {
    grid-template-columns: 1fr;
  }
  .sec-doc-headers-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 680px) {
  .sec-doc-headers-grid {
    grid-template-columns: 1fr;
  }
}
</style>
