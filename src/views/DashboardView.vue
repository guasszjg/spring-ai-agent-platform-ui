<template>
  <div class="app-layout">
    <aside class="app-sidebar" :class="{ collapsed: sidebarCollapsed }">
      <div class="sidebar-header">
        <div class="sidebar-header-row">
          <a
            class="sidebar-brand"
            :title="sidebarCollapsed ? '点击展开侧边栏' : 'AgentMatrix Enterprise'"
            @click.prevent="sidebarCollapsed ? toggleSidebar() : (currentTab = 'overview')"
          >
            <AgentLogo :size="26" />
            <div v-show="!sidebarCollapsed" class="brand-text">
              <span class="brand-title">AgentMatrix</span>
            </div>
          </a>
          <button
            v-show="!sidebarCollapsed"
            type="button"
            class="btn-sidebar-header-toggle"
            title="收起侧边栏"
            @click.stop="toggleSidebar"
          >
            <PanelLeftClose :size="16" :stroke-width="1.75" />
          </button>
        </div>
      </div>

      <nav class="sidebar-nav">
        <div
          v-for="(group, gIdx) in navGroups"
          :key="group.id"
          class="nav-group-wrapper"
        >
          <!-- Category Section Header (Expanded) -->
          <div v-show="!sidebarCollapsed" class="nav-section-header">
            <span class="nav-section-title">
              <span>{{ group.title }}</span>
            </span>
          </div>
          <!-- Collapsed Divider -->
          <div v-show="sidebarCollapsed && gIdx > 0" class="nav-section-divider" :title="group.title"></div>

          <!-- Submenu Items -->
          <template v-for="item in group.items" :key="item.id">
          <!-- 带二级菜单的入口（模型网关）：展开时在下方列出子页面；侧边栏收起时悬停弹出 -->
          <div
            v-if="item.children"
            class="nav-tree"
            :class="{ expanded: !sidebarCollapsed && isNavExpanded(item) }"
            @mouseenter="openFlyout(item, $event)"
            @mouseleave="scheduleFlyoutClose"
          >
            <button
              class="sidebar-nav-item nav-parent"
              :aria-label="item.name"
              :class="{
                active: isChildActive(item) && (sidebarCollapsed || !isNavExpanded(item)),
                'has-active-child': isChildActive(item)
              }"
              :title="sidebarCollapsed ? '' : (item.title || item.name)"
              :aria-expanded="!sidebarCollapsed && isNavExpanded(item)"
              @click="handleParentClick(item)"
            >
              <span class="nav-item-icon-wrap">
                <component :is="navIcons[item.id] || Circle" :size="16" :stroke-width="1.75" />
              </span>
              <span v-show="!sidebarCollapsed" class="nav-item-name">{{ item.name }}</span>
              <span
                v-if="!sidebarCollapsed && !isNavExpanded(item) && childWarnings(item)"
                class="nav-status-dot is-warn"
                :title="childWarnings(item) + ' 项需要处理'"
              ></span>
              <ChevronDown v-show="!sidebarCollapsed" class="nav-chevron" :size="14" :stroke-width="2" />
            </button>
            <div v-show="!sidebarCollapsed" class="nav-children">
              <div class="nav-children-inner">
                <button
                  v-for="child in item.children"
                  :key="child.id"
                  class="sidebar-nav-item nav-child"
                  :aria-current="currentTab === child.id ? 'page' : undefined"
                  :class="{ active: currentTab === child.id }"
                  :title="child.statusText ? child.name + '：' + child.statusText : child.name"
                  :tabindex="isNavExpanded(item) ? 0 : -1"
                  @click="handleNavClick(child)"
                >
                  <span class="nav-item-name">{{ child.name }}</span>
                  <span class="nav-status-dot" :class="'is-' + (child.status || 'none')"></span>
                </button>
              </div>
            </div>
          </div>
          <button
            v-else
            class="sidebar-nav-item"
            :aria-label="item.name"
            :aria-current="navTab === item.id ? 'page' : undefined"
            :class="{ active: navTab === item.id }"
            :title="item.title || item.name"
            @click="handleNavClick(item)"
          >
            <span class="nav-item-icon-wrap">
              <component :is="navIcons[item.id] || Circle" :size="16" :stroke-width="1.75" />
            </span>
            <span v-show="!sidebarCollapsed" class="nav-item-name">{{ item.name }}</span>
            <span
              v-if="!sidebarCollapsed && item.badge"
              class="nav-badge-pill"
              :class="'badge-' + (item.badgeType || 'default')"
            >
              {{ item.badge }}
            </span>
            <span
              v-else-if="!sidebarCollapsed && item.count !== undefined"
              class="nav-count-pill"
            >
              {{ item.count }}
            </span>
          </button>
          </template>
        </div>
      </nav>

      <!-- 侧边栏收起时，悬停二级菜单入口弹出子页面列表 -->
      <Teleport to="body">
        <div
          v-if="flyout"
          class="nav-flyout"
          :style="{ top: flyout.top + 'px', left: flyout.left + 'px' }"
          @mouseenter="cancelFlyoutClose"
          @mouseleave="scheduleFlyoutClose"
        >
          <div class="nav-flyout-title">{{ flyout.item.name }}</div>
          <button
            v-for="child in flyoutChildren"
            :key="child.id"
            class="nav-flyout-item"
            :class="{ active: currentTab === child.id }"
            @click="handleNavClick(child); flyout = null"
          >
            <span>{{ child.name }}</span>
            <span class="nav-status-dot" :class="'is-' + (child.status || 'none')" :title="child.statusText"></span>
          </button>
        </div>
      </Teleport>

      <div class="sidebar-footer">
        <div class="sidebar-user-card" :title="user.nickname || user.username || '平台用户'" @click="openProfileModal">
          <div class="user-meta-left">
            <div class="user-avatar-wrap">
              <UserAvatar :name="user.nickname || user.username" :seed="user.username" :size="30" />
            </div>
            <div v-show="!sidebarCollapsed" class="user-text-info">
              <span class="user-name-text">{{ user.nickname || user.username || '平台用户' }}</span>
              <span class="user-role-text" :class="'role-' + (user.role || '').toLowerCase()">
                <span>{{ user.roleName || (isSuperAdmin ? '超级管理员' : (user.role === 'VIEWER' ? '只读观察员' : '开发者')) }}</span>
              </span>
            </div>
          </div>
          <button v-show="!sidebarCollapsed" class="btn-sidebar-logout" title="退出登录" @click.stop="logout">
            <LogOut :size="15" :stroke-width="1.75" />
          </button>
        </div>
      </div>
    </aside>

    <div class="app-main-wrapper">
      <header class="app-topbar">
        <div class="topbar-left">
          <h2 class="topbar-page-title">{{ pageTitle }}</h2>
        </div>
        <div class="topbar-right">
          <button class="btn-theme-toggle" title="切换主题" @click="toggleTheme">
            <component :is="theme === 'light' ? Sun : Moon" :size="16" :stroke-width="1.75" />
          </button>
          <div class="topbar-user-menu" style="cursor: pointer;" title="点击打开个人中心与安全设置" @click="openProfileModal">
            <UserAvatar :name="user.nickname || user.username" :seed="user.username" :size="26" />
            <div class="topbar-user-info">
              <span class="topbar-user-name">{{ user.nickname || user.username || '管理员' }}</span>
              <span class="topbar-user-tag" :class="'role-' + (user.role || '').toLowerCase()">{{ user.roleName || (isSuperAdmin ? '超级管理员' : (user.role === 'VIEWER' ? '只读观察员' : '开发者')) }}</span>
            </div>
            <button class="btn-topbar-logout" title="退出登录" @click.stop="logout">
              <i class="fa-solid fa-arrow-right-from-bracket"></i>
            </button>
          </div>
        </div>
      </header>

      <section v-show="currentTab === 'overview'" class="app-subview active">
        <div class="overview-hero-row">
          <div class="overview-heading">
            <h2>用量与成本</h2>
            <p v-if="isSuperAdmin">全平台 Token 用量、调用趋势与成本<template v-if="Number(stats.deletedAgentTokens || 0) > 0">，含已删除智能体 {{ formatToken(stats.deletedAgentTokens) }} Token</template></p>
            <p v-else>仅统计你名下智能体的 Token、调用与成本，不含平台公共智能体</p>
          </div>
          <div class="overview-date-filter">
            <button class="btn-time-range" :class="{ active: timeRange === 'today' }" @click="changeRange('today')">今日</button>
            <button class="btn-time-range" :class="{ active: timeRange === '7days' }" @click="changeRange('7days')">近7天</button>
            <button class="btn-time-range" :class="{ active: timeRange === '30days' }" @click="changeRange('30days')">近30天</button>
          </div>
        </div>
        <div v-if="Number(stats.failoverCount || 0) > 0" class="overview-failover-note">
          <i class="fa-solid fa-triangle-exclamation"></i>
          所选时间内有 {{ Number(stats.failoverCount).toLocaleString() }} 次调用因主通道失败切换到了备用通道，请到「大语言模型」检查主通道。
        </div>
        <div class="token-stats-grid">
          <div class="token-stat-card token-card-blue">
            <div class="token-card-header"><span class="token-card-title">Token 总量</span><div class="token-card-icon icon-blue"><i class="fa-solid fa-ticket"></i></div></div>
            <div class="token-card-val">{{ formatToken(totalTokens) }}</div>
            <div class="token-card-footer">
              <span :class="Number(stats.tokenChangePercent || 0) >= 0 ? 'stat-trend-up' : 'stat-trend-down'">
                <i :class="Number(stats.tokenChangePercent || 0) >= 0 ? 'fa-solid fa-arrow-trend-up' : 'fa-solid fa-arrow-trend-down'"></i>
                {{ Number(stats.tokenChangePercent || 0) >= 0 ? '+' : '' }}{{ stats.tokenChangePercent || 0 }}%
              </span>
              <span>对比上一周期</span>
            </div>
          </div>
          <div class="token-stat-card token-card-purple">
            <div class="token-card-header"><span class="token-card-title">输入 Token</span><div class="token-card-icon icon-purple"><i class="fa-solid fa-arrow-down-long"></i></div></div>
            <div class="token-card-val">{{ formatToken(stats.promptTokens) }}</div>
            <div class="token-card-footer"><span>占比 {{ promptShare }}%</span><span class="token-share" aria-hidden="true"><span :style="{ width: promptShare + '%' }"></span></span></div>
          </div>
          <div class="token-stat-card token-card-emerald">
            <div class="token-card-header"><span class="token-card-title">输出 Token</span><div class="token-card-icon icon-emerald"><i class="fa-solid fa-arrow-up-long"></i></div></div>
            <div class="token-card-val">{{ formatToken(stats.completionTokens) }}</div>
            <div class="token-card-footer"><span>占比 {{ completionShare }}%</span><span class="token-share" aria-hidden="true"><span :style="{ width: completionShare + '%' }"></span></span></div>
          </div>
            <div class="token-stat-card token-card-amber">
            <div class="token-card-header"><span class="token-card-title">预估成本</span><div class="token-card-icon icon-amber"><i class="fa-solid fa-coins"></i></div></div>
            <div class="token-card-val">{{ formatCny(stats.estimatedCostCny) }}</div>
            <div class="token-card-footer"><span>按官方定价估算，不含向量化、重排和联网搜索</span></div>
          </div>
        </div>
        <div class="charts-grid-row">
          <div class="chart-card-box">
            <div class="chart-header"><div class="chart-title-group"><h3><i class="fa-solid fa-chart-line" style="color: var(--accent-blue);"></i> Token 趋势</h3><p>输入 / 输出</p></div></div>
            <div class="chart-canvas-wrapper"><canvas ref="trendCanvas"></canvas></div>
          </div>
          <div class="chart-card-box">
            <div class="chart-header"><div class="chart-title-group"><h3><i class="fa-solid fa-chart-pie" style="color: var(--accent-purple);"></i> 模型占比</h3><p>按 Token 用量</p></div></div>
            <div class="chart-canvas-wrapper" style="max-height: 260px;"><canvas ref="donutCanvas"></canvas></div>
          </div>
        </div>
        <div class="charts-grid-row-equal">
          <div class="chart-card-box">
            <div class="chart-header">
              <div class="chart-title-group"><h3><i class="fa-solid fa-ranking-star" style="color: var(--brand);"></i> 调用排行</h3><p>所选时间内的调用次数</p></div>
              <button class="btn-filter-pill" @click="currentTab = 'agents'">查看全部 →</button>
            </div>
            <div class="ranking-list-card">
              <div v-if="!(stats.ranking || []).length" class="ranking-item-row"><div class="ranking-name">暂无调用数据</div></div>
              <div v-for="item in (stats.ranking || [])" :key="item.rank" class="ranking-item-row">
                <div class="ranking-meta-left">
                  <div class="ranking-badge-idx" :class="item.rank <= 3 ? 'top-' + item.rank : ''">{{ item.rank }}</div>
                  <AgentAvatar :name="item.name" :size="30" />
                  <div>
                    <div class="ranking-name">{{ item.name }}</div>
                    <div class="ranking-model">{{ item.model }}</div>
                  </div>
                </div>
                <div class="ranking-stats-right">
                  <div class="ranking-calls-num">{{ Number(item.calls || 0).toLocaleString() }} 次</div>
                  <div class="ranking-tokens-num">{{ formatToken(item.tokens) }} Tokens</div>
                </div>
              </div>
            </div>
          </div>
          <div class="chart-card-box">
            <div class="chart-header"><div class="chart-title-group"><h3><i class="fa-solid fa-stopwatch" style="color: var(--accent-emerald);"></i> 响应时延</h3><p>按分类平均值</p></div></div>
            <div class="chart-canvas-wrapper"><canvas ref="latencyCanvas"></canvas></div>
          </div>
        </div>
      </section>

      <section v-show="currentTab === 'agents'" class="app-subview active">
        <div class="dashboard-header-bar">
          <div class="header-bar-left">
            <h2 class="header-bar-title">智能体</h2>
          </div>
          <button v-if="user.role !== 'VIEWER'" class="btn-create-agent" @click="openCreate"><i class="fa-solid fa-plus"></i><span>新建智能体</span></button>
        </div>
        <section class="stats-grid">
          <div class="stat-card"><div class="stat-info"><span class="stat-label">智能体总数</span><span class="stat-value">{{ agentAssetTotal }}</span></div><div class="stat-icon-wrapper icon-blue"><i class="fa-solid fa-layer-group"></i></div></div>
          <div class="stat-card"><div class="stat-info"><span class="stat-label">运行中</span><span class="stat-value">{{ runningAgentTotal }}</span></div><div class="stat-icon-wrapper icon-emerald"><i class="fa-solid fa-bolt-lightning"></i></div></div>
          <div class="stat-card"><div class="stat-info"><span class="stat-label">累计调用</span><span class="stat-value">{{ Number(stats.totalCalls || 0).toLocaleString() }}</span></div><div class="stat-icon-wrapper icon-purple"><i class="fa-solid fa-comments"></i></div></div>
          <div class="stat-card"><div class="stat-info"><span class="stat-label">平均响应</span><span class="stat-value">{{ stats.avgResponseTimeMs || 0 }}ms</span></div><div class="stat-icon-wrapper icon-amber"><i class="fa-solid fa-stopwatch"></i></div></div>
        </section>
        <section class="toolbar-section">
          <div class="search-box-wrapper">
            <i class="fa-solid fa-magnifying-glass search-icon"></i>
            <input
              v-model="keyword"
              class="search-input"
              type="search"
              autocomplete="off"
              placeholder="搜索名称、账号、Prompt、业务编码或标签..."
              @input="debounceSearch"
            >
          </div>
          <!-- Scope Filter: 全部 / 我的资产 / 系统预置 -->
          <div class="scope-filter-group">
            <button
              class="btn-scope-pill"
              :class="{ active: scopeFilter === 'all' }"
              title="查看全量可见智能体（系统公共 + 个人资产）"
              @click="setScope('all')"
            >
              <i class="fa-solid fa-cubes"></i>
              <span>全部智能体</span>
            </button>
            <button
              class="btn-scope-pill"
              :class="{ active: scopeFilter === 'mine' }"
              title="仅筛选由我创建或克隆的专属个人智能体"
              @click="setScope('mine')"
            >
              <i class="fa-solid fa-user-check"></i>
              <span>我的专属资产</span>
            </button>
            <button
              class="btn-scope-pill"
              :class="{ active: scopeFilter === 'system' }"
              title="仅筛选平台内置的标准系统公共智能体"
              @click="setScope('system')"
            >
              <i class="fa-solid fa-shield-halved"></i>
              <span>系统公共预置</span>
            </button>
          </div>
          <div class="category-filter-group">
            <button v-for="cat in categories" :key="cat" class="btn-filter-pill" :class="{ active: category === cat }" @click="setCategory(cat)">{{ cat }}</button>
          </div>
          <div class="filter-actions">
            <div class="view-mode-group">
              <button class="btn-view-mode" :class="{ active: viewMode === 'card' }" @click="viewMode = 'card'"><i class="fa-solid fa-table-cells-large"></i></button>
              <button class="btn-view-mode" :class="{ active: viewMode === 'list' }" @click="viewMode = 'list'"><i class="fa-solid fa-list-ul"></i></button>
            </div>
            <select v-model="statusFilter" class="status-select" @change="loadAgents">
              <option value="">全部运行状态</option>
              <option value="RUNNING">运行中</option>
              <option value="IDLE">空闲中</option>
              <option value="DISABLED">已停用</option>
            </select>
            <button class="btn-refresh" title="强制刷新智能体列表" @click="resetAgentList(true)"><i class="fa-solid fa-rotate" :class="{ 'fa-spin': agentsLoading }"></i></button>
          </div>
        </section>
        <section>
          <div v-if="agentsLoading" class="empty-state">
            <i class="fa-solid fa-circle-notch fa-spin" style="color: var(--accent-blue); font-size: 32px;"></i>
            <h4>正在加载智能体资产列表...</h4>
            <p class="empty-sub-hint" style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">正在从服务端获取最新状态，请稍候</p>
          </div>
          <div v-else-if="!agents.length" class="empty-state">
            <AgentMascot class="empty-mascot" :size="64" animated />
            <h4>未找到符合条件的智能体</h4>
            <p v-if="keyword || category !== '全部' || scopeFilter !== 'all' || statusFilter" class="empty-sub-hint" style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
              当前筛选条件未匹配到任何资产（{{ scopeFilter !== 'all' ? (scopeFilter === 'mine' ? '专属资产' : '系统公共') : '' }} {{ category !== '全部' ? category : '' }} {{ keyword ? `关键词: "${keyword}"` : '' }} {{ statusFilter ? statusLabel(statusFilter) : '' }}）
            </p>
            <p v-else class="empty-sub-hint" style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
              当前暂无可见的智能体资产，您可以点击新建智能体快速创建
            </p>
            <div class="empty-actions" style="margin-top: 14px; display: flex; gap: 10px; justify-content: center;">
              <button
                v-if="keyword || category !== '全部' || scopeFilter !== 'all' || statusFilter"
                type="button"
                class="btn-secondary"
                style="padding: 7px 14px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer; color: var(--text-primary); font-size: 13px;"
                @click="resetAgentList(true)"
              >
                <i class="fa-solid fa-filter-circle-xmark"></i>
                <span style="margin-left: 6px;">清空筛选条件并查看全部</span>
              </button>
              <button type="button" class="btn-create-agent" @click="openCreate">
                <i class="fa-solid fa-plus"></i>
                <span style="margin-left: 6px;">新建智能体</span>
              </button>
            </div>
          </div>
          <div v-else-if="viewMode === 'card'" class="agent-grid">
            <div v-for="a in agents" :key="a.id" class="agent-card" :data-agent-id="a.id">
              <div class="agent-card-main">
                <!-- 顶部 Header: 头像 + 标题行 + 运行状态 -->
                <div class="agent-card-header">
                  <div class="agent-meta-left">
                    <AgentAvatar :name="a.name" :size="38" />
                    <div class="agent-title-box">
                      <div class="agent-title-row">
                        <h3 :title="a.name">{{ a.name }}</h3>
                        <span v-if="a.isSystem" class="agent-scope-pill scope-system" title="系统公共预置资产，全员共享"><i class="fa-solid fa-shield-halved"></i> 公共</span>
                        <span v-else class="agent-scope-pill scope-mine" title="专属个人智能体资产"><i class="fa-solid fa-user-check"></i> 专属</span><span v-if="expiringShare[a.id]" class="agent-scope-pill share-expiring-pill" :title="shareExpiringTitle(a.id)" @click.stop="openDebugAccess(a)"><i class="fa-regular fa-clock"></i> 链接即将到期</span>
                      </div>
                      <div class="agent-sub-meta">
                        <span class="agent-cat-badge"><i class="fa-solid fa-layer-group"></i> {{ a.category || '通用' }}</span>
                        <span class="agent-owner-inline" :title="'资产归属: ' + (a.isSystem ? '系统公共预置' : accountLabel(a))">
                          <i class="fa-regular fa-user"></i> {{ a.isSystem ? '系统公共' : accountLabel(a) }}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div class="badge-status" :class="statusClass(a.status)">
                    <span class="status-dot"></span>
                    <span>{{ statusLabel(a.status) }}</span>
                  </div>
                </div>

                <!-- 独立全宽专属标识栏 (ID + 业务编码)，横跨卡片全宽，white-space: nowrap，彻底杜绝折行撕裂 -->
                <div class="agent-card-id-strip">
                  <div class="agent-id-pill" title="点击一键复制真实智能体 ID (agent_id，开放接口必填)" @click.stop="copyText(a.id, '智能体 ID 已复制: ' + a.id)">
                    <i class="fa-solid fa-fingerprint id-icon"></i>
                    <span class="id-label">ID:</span>
                    <code class="id-code">{{ a.id }}</code>
                    <i class="fa-regular fa-copy copy-icon"></i>
                  </div>
                  <div v-if="a.code" class="agent-code-chip" :title="'业务编码: ' + a.code">
                    <i class="fa-solid fa-code"></i>
                    <span>{{ a.code }}</span>
                  </div>
                </div>

                <!-- 描述说明 -->
                <div class="agent-card-desc" :class="{ 'is-empty': !a.description }" :title="a.description || ''">
                  {{ a.description || '暂无智能体描述信息，点击编辑可添加职责与场景说明' }}
                </div>

                <!-- 核心技术规格 -->
                <div class="agent-card-specs">
                  <span class="spec-badge spec-model" :class="{ 'spec-model-warn': agentRoute(a).primaryUnavailable }" :title="agentRouteTitle(a)">
                    <i class="fa-solid fa-microchip"></i>
                    <span>{{ agentRouteLabel(a) }}</span>
                  </span>
                  <span class="spec-badge" :title="'采样温度: ' + (a.temperature != null ? a.temperature : 0.7)">
                    <i class="fa-solid fa-temperature-half"></i>
                    <span>T: {{ a.temperature != null ? a.temperature : 0.7 }}</span>
                  </span>
                  <span v-if="a.systemPrompt" class="spec-badge spec-prompt-flag" title="已配置专用 System Prompt">
                    <i class="fa-solid fa-terminal"></i>
                    <span>Prompt 设定</span>
                  </span>
                </div>

                <!-- System Prompt 预览微窗 -->
                <div class="agent-prompt-preview" :title="'System Prompt: ' + (a.systemPrompt || '暂未设定')">
                  <i class="fa-solid fa-terminal prompt-lead-icon"></i>
                  <span class="prompt-text">{{ a.systemPrompt || '暂未设定 System Prompt' }}</span>
                </div>

                <!-- 标签 -->
                <div v-if="a.tags && a.tags.length" class="agent-tags">
                  <span v-for="t in a.tags" :key="t" class="tag-item">#{{ t }}</span>
                </div>
              </div>

              <!-- 底部操作与指标栏 -->
              <div class="agent-footer">
                <div class="agent-stats-metric">
                  <span :title="'累计调用次数: ' + (a.callCount || 0)"><i class="fa-regular fa-comment-dots"></i> {{ Number(a.callCount || 0).toLocaleString() }} 次</span>
                  <span :title="'平均响应耗时: ' + (a.avgResponseTimeMs || 0) + 'ms'"><i class="fa-regular fa-clock"></i> {{ a.avgResponseTimeMs || 0 }}ms</span>
                </div>
                <div class="agent-actions">
                  <button class="btn-card-action btn-chat-primary" title="进入智能体独立会话调试界面" @click="goDebug(a.id)">
                    <i class="fa-solid fa-sliders"></i>
                    <span>调试</span>
                  </button>
                  <button v-if="canManageAgent(a)" class="btn-card-action btn-action-icon" title="编辑智能体配置" @click="openEdit(a)">
                    <i class="fa-regular fa-pen-to-square"></i>
                  </button>
                  <button v-else class="btn-card-action btn-action-icon disabled-locked" title="系统公共预置资产受保护，请先“复制专属”后再修改" @click="copyAgent(a)">
                    <i class="fa-solid fa-lock"></i>
                  </button>
                  <button class="btn-card-action btn-action-icon" :class="{ 'btn-clone-highlight': a.isSystem && !isSuperAdmin }" :title="a.isSystem ? '复制为我的专属智能体（拥有独立配置）' : '复制智能体'" :disabled="copying" @click="copyAgent(a)">
                    <i class="fa-regular fa-copy"></i>
                  </button>
                  <button v-if="canManageAgent(a)" class="btn-card-action btn-action-icon" :title="a.status === 'RUNNING' ? '停用智能体' : '启用智能体'" @click="toggleStatus(a)">
                    <i class="fa-solid fa-power-off"></i>
                  </button>
                  <button v-if="canManageAgent(a)" class="btn-card-action btn-action-icon btn-action-danger" title="删除智能体" @click="openDelete(a)">
                    <i class="fa-regular fa-trash-can"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="table-view-card">
            <div class="table-responsive-wrapper">
              <table class="agent-table">
                <thead>
                  <tr>
                    <th style="min-width: 280px;">智能体资产信息</th>
                    <th style="min-width: 110px;">所属账号</th>
                    <th style="min-width: 100px;">业务分类</th>
                    <th style="min-width: 120px;">调度模型</th>
                    <th style="width: 130px; min-width: 110px; max-width: 140px;">系统提示词</th>
                    <th style="min-width: 95px;">调用统计</th>
                    <th style="min-width: 95px;">运行状态</th>
                    <th style="min-width: 200px; text-align: right;">操作管理</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="a in agents" :key="a.id" :data-agent-id="a.id">
                    <td>
                      <div class="table-agent-meta">
                        <AgentAvatar :name="a.name" :size="32" />
                        <div class="table-agent-info">
                          <div class="table-agent-title-row">
                            <span class="table-agent-title" :title="a.name">{{ a.name }}</span>
                            <span v-if="a.isSystem" class="agent-scope-pill scope-system-sm" title="系统公共预置资产，全员共享"><i class="fa-solid fa-shield-halved"></i> 公共</span>
                            <span v-else class="agent-scope-pill scope-mine-sm" title="专属智能体资产"><i class="fa-solid fa-user-check"></i> 专属</span><span v-if="expiringShare[a.id]" class="agent-scope-pill share-expiring-pill" :title="shareExpiringTitle(a.id)" @click.stop="openDebugAccess(a)"><i class="fa-regular fa-clock"></i> 链接即将到期</span>
                          </div>
                          <div class="table-agent-id-row">
                            <div class="table-id-pill" title="点击一键复制真实智能体 ID (agent_id)" @click.stop="copyText(a.id, '智能体 ID 已复制: ' + a.id)">
                              <i class="fa-solid fa-fingerprint id-lead-icon"></i>
                              <span class="id-tag-label">ID:</span>
                              <code class="id-val">{{ a.id }}</code>
                              <i class="fa-regular fa-copy copy-hint-icon"></i>
                            </div>
                            <div v-if="a.code" class="table-code-pill" :title="'业务编码: ' + a.code">
                              <i class="fa-solid fa-code"></i>
                              <span class="code-val">{{ a.code }}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="table-owner-cell" :title="a.isSystem ? '系统公共预置' : accountLabel(a)">
                        <i class="fa-regular fa-user"></i>
                        <span>{{ a.isSystem ? '系统公共' : accountLabel(a) }}</span>
                      </div>
                    </td>
                    <td>
                      <span class="spec-badge"><i class="fa-solid fa-layer-group"></i> {{ a.category || '通用' }}</span>
                    </td>
                    <td>
                      <span class="spec-badge spec-model" :class="{ 'spec-model-warn': agentRoute(a).primaryUnavailable }" :title="agentRouteTitle(a)"><i class="fa-solid fa-microchip"></i> {{ agentRouteLabel(a) }}</span>
                    </td>
                    <td>
                      <div class="table-prompt-cell" :title="'System Prompt 完整内容 (鼠标悬停查看):\n' + (a.systemPrompt || '暂无设定')">
                        <i class="fa-solid fa-terminal prompt-cell-icon"></i>
                        <span class="prompt-cell-text">{{ a.systemPrompt || '未设定' }}</span>
                      </div>
                    </td>
                    <td>
                      <span class="table-call-count"><i class="fa-regular fa-message"></i> {{ Number(a.callCount || 0).toLocaleString() }} 次</span>
                    </td>
                    <td>
                      <div class="badge-status" :class="statusClass(a.status)">
                        <span class="status-dot"></span>
                        <span>{{ statusLabel(a.status) }}</span>
                      </div>
                    </td>
                    <td style="text-align: right; white-space: nowrap;">
                      <div class="agent-actions" style="justify-content: flex-end; flex-wrap: nowrap;">
                        <button class="btn-card-action btn-chat-primary" title="进入智能体独立会话调试界面" @click="goDebug(a.id)">
                          <i class="fa-solid fa-sliders"></i>
                          <span>调试</span>
                        </button>
                        <button v-if="canManageAgent(a)" class="btn-card-action btn-action-icon" title="编辑智能体配置" @click="openEdit(a)">
                          <i class="fa-regular fa-pen-to-square"></i>
                        </button>
                        <button v-else class="btn-card-action btn-action-icon disabled-locked" title="系统公共资产受保护不可直接修改，请点击复制专属" @click="copyAgent(a)">
                          <i class="fa-solid fa-lock"></i>
                        </button>
                        <button class="btn-card-action btn-action-icon" :class="{ 'btn-clone-highlight': a.isSystem && !isSuperAdmin }" :title="a.isSystem ? '复制为我的专属智能体' : '复制智能体'" :disabled="copying" @click="copyAgent(a)">
                          <i class="fa-regular fa-copy"></i>
                        </button>
                        <button v-if="canManageAgent(a)" class="btn-card-action btn-action-icon" :title="a.status === 'RUNNING' ? '停用智能体' : '启用智能体'" @click="toggleStatus(a)">
                          <i class="fa-solid fa-power-off"></i>
                        </button>
                        <button v-if="canManageAgent(a)" class="btn-card-action btn-action-icon btn-action-danger" title="删除智能体" @click="openDelete(a)">
                          <i class="fa-regular fa-trash-can"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
        <section class="pagination-container">
          <div class="page-summary">共 {{ pageResult.total || 0 }} 个智能体 · 第 {{ pageResult.page || 1 }} / {{ Math.max(1, pageResult.totalPages || 1) }} 页</div>
          <div class="pagination-controls">
            <button class="btn-page" :disabled="page <= 1" @click="changePage(-1)"><i class="fa-solid fa-chevron-left"></i></button>
            <button v-for="n in Math.max(1, pageResult.totalPages || 1)" :key="n" class="btn-page" :class="{ active: n === page }" @click="page = n; loadAgents()">{{ n }}</button>
            <button class="btn-page" :disabled="page >= (pageResult.totalPages || 1)" @click="changePage(1)"><i class="fa-solid fa-chevron-right"></i></button>
          </div>
        </section>
      </section>

      <section v-show="currentTab === 'templates'" class="app-subview active">
        <AgentTemplatesPanel
          ref="templatesPanelRef"
          :is-super-admin="isSuperAdmin"
          @use-template="onUseTemplateFromPanel"
          @templates-updated="loadTemplates"
        />
      </section>

      <section v-show="currentTab === 'knowledge'" class="app-subview active">
        <KnowledgeBasePanel
          ref="kbPanelRef"
          provider="SPRING_AI"
          :active="currentTab === 'knowledge'"
          :user="user"
          :current-user="user"
          :is-super-admin="isSuperAdmin"
        />
      </section>

      <!-- Dify 知识库与通用知识库分开管理，接入 Dify 或已有 Dify 知识库时才挂载 -->
      <section v-if="difyNavVisible || currentTab === 'knowledge-dify'" v-show="currentTab === 'knowledge-dify'" class="app-subview active">
        <KnowledgeBasePanel
          ref="kbDifyPanelRef"
          provider="DIFY"
          :active="currentTab === 'knowledge-dify'"
          :user="user"
          :current-user="user"
          :is-super-admin="isSuperAdmin"
        />
      </section>

      <section v-show="isGatewayTab" class="app-subview active">
        <!-- 仅超管模块：非超管不挂载，避免加载时请求无权限接口 -->
        <GatewayPanel
          v-if="isSuperAdmin"
          ref="gatewayPanelRef"
          :section="gatewaySection"
          @status="gatewayStatus = $event"
        />
      </section>

      <section v-show="currentTab === 'tools'" class="app-subview active">
        <ToolManagementPanel ref="toolsPanelRef" :can-manage="!isViewer" :is-super-admin="isSuperAdmin" />
      </section>

      <section v-show="currentTab === 'workflows'" class="app-subview active">
        <WorkflowListPanel v-if="!isViewer" ref="workflowsPanelRef" :active="currentTab === 'workflows'" />
      </section>

      <section v-show="currentTab === 'workflow-templates'" class="app-subview active">
        <WorkflowTemplatesPanel v-if="!isViewer" ref="workflowTemplatesPanelRef" :active="currentTab === 'workflow-templates'" />
      </section>

      <section v-show="currentTab === 'workflow-logs'" class="app-subview active">
        <WorkflowRunsPanel v-if="!isViewer" :workflow-id="String(route.query.id || '')" :active="currentTab === 'workflow-logs'" />
      </section>

      <section v-show="currentTab === 'skills'" class="app-subview active">
        <SkillLibraryPanel
          ref="skillsPanelRef"
          :active="currentTab === 'skills'"
          :can-manage="!isViewer"
          :is-super-admin="isSuperAdmin"
        />
      </section>

      <section v-show="currentTab === 'users'" class="app-subview active">
        <UserManagementPanel v-if="isSuperAdmin" ref="usersPanelRef" :currentUser="user" />
      </section>

      <section v-show="currentTab === 'roles'" class="app-subview active">
        <RolePermissionPanel v-if="isSuperAdmin" ref="rolesPanelRef" />
      </section>

      <section v-show="currentTab === 'assistant-eval'" class="app-subview active">
        <AssistantEvalPanel v-if="isSuperAdmin" ref="evalPanelRef" />
      </section>

      <section v-show="currentTab === 'security'" class="app-subview active">
        <SecurityOpenPanel
          ref="securityPanelRef"
          :user="user"
          :is-super-admin="isSuperAdmin"
          :initial-tab="securityInnerTab"
        />
      </section>
    </div>
  </div>

  <div v-if="assistantCopyTarget" class="modal-backdrop open" role="dialog" aria-label="确认复制智能体">
    <div class="modal-dialog">
      <div class="modal-header"><h3>复制智能体</h3></div>
      <div class="modal-body">将「{{ assistantCopyTarget.name }}」复制为你的独立智能体。</div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" :disabled="copying" @click="assistantCopyTarget = null">取消</button>
        <button type="button" class="btn-create-agent" :disabled="copying" @click="confirmAssistantCopy">确认复制</button>
      </div>
    </div>
  </div>

  <div class="modal-backdrop" :class="{ open: agentModalOpen }">
    <div class="modal-dialog">
      <div class="modal-header">
        <h3>{{ form.id ? '编辑智能体' : '注册新智能体' }}</h3>
        <button class="btn-modal-close" :disabled="saving" @click="agentModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form @submit.prevent="saveAgent">
        <div class="modal-body">
          <p v-if="assistantAgentForm" class="section-hint">AI 助手已准备表单，请核对后保存。</p>
          <div v-if="!form.id" class="form-group">
            <label class="form-label">行业模板</label>
            <TemplatePicker ref="templatePickerRef" @select="applyTemplate" />
          </div>
          <div :class="{ 'form-row-2': form.id }">
            <div class="form-group"><label class="form-label">智能体名称 *</label><input v-model="form.name" class="form-control-styled" required></div>
            <div v-if="form.id" class="form-group"><label class="form-label">唯一业务标识 Code</label><input :value="form.code" class="form-control-styled" readonly title="由系统生成，不可修改"></div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">所属业务分类</label>
              <select v-model="form.category" class="form-control-styled">
                <option v-for="c in formCategoryOptions" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">调度大模型</label>
              <div class="form-control-styled" style="display:flex;align-items:center;min-height:40px;">{{ formRouteLabel }}</div>
              <p class="section-hint" style="margin-top:6px;">{{ formRouteHint }}</p>
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">采样温度</label>
              <div class="slider-wrapper">
                <input v-model.number="form.temperature" type="range" class="range-slider" min="0" max="2" step="0.1">
                <span class="slider-value-pill">{{ form.temperature }}</span>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">初始运行状态</label>
              <select v-model="form.status" class="form-control-styled">
                <option value="RUNNING">运行中</option>
                <option value="IDLE">空闲中</option>
                <option value="DISABLED">已停用</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label class="form-label">系统提示词 *</label><textarea v-model="form.systemPrompt" class="form-control-styled" rows="4" required></textarea></div>
          <div class="form-group"><label class="form-label">业务功能描述</label><input v-model="form.description" class="form-control-styled"></div>
          <div class="form-group"><label class="form-label">业务标签 (逗号分隔)</label><input v-model="form.tagsText" class="form-control-styled"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" :disabled="saving" @click="agentModalOpen = false">取消</button>
          <button type="submit" class="btn-create-agent" :disabled="saving">
            <i :class="saving ? 'fa-solid fa-spinner fa-spin' : (form.id ? 'fa-solid fa-floppy-disk' : 'fa-solid fa-check')"></i>
            <span>{{ saving ? '保存中...' : (form.id ? '保存修改' : '保存并生效') }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <div class="modal-backdrop" :class="{ open: deleteModalOpen }">
    <div class="modal-dialog" style="max-width: 420px;">
      <div class="modal-header">
        <h3 style="color: var(--accent-rose);"><i class="fa-solid fa-triangle-exclamation"></i> 确认删除智能体</h3>
        <button class="btn-modal-close" @click="deleteModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body" style="padding: 20px 24px;">
        <p style="font-size: 14px; color: var(--text-secondary);">确定要彻底删除智能体 <strong>{{ pendingDelete?.name }}</strong> 吗？</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" @click="deleteModalOpen = false">取消</button>
        <button type="button" class="btn-danger-confirm" :disabled="saving" @click="confirmDelete">确认删除</button>
      </div>
    </div>
  </div>

  <!-- Modal: Personal Profile & Security Settings -->
  <div v-if="profileModalOpen" class="modal-backdrop open" @click.self="profileModalOpen = false">
    <div class="modal-dialog" style="max-width: 520px;">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 36px; height: 36px; border-radius: 10px; background: var(--brand-soft-2); display: flex; align-items: center; justify-content: center; color: var(--brand-text); font-size: 1rem;">
            <i class="fa-solid fa-user-gear"></i>
          </div>
          <div>
            <h3 style="margin: 0; font-size: 1rem;">个人中心</h3>
            <span style="font-size: 0.8rem; color: var(--text-secondary);">管理个人昵称与安全登录密码</span>
          </div>
        </div>
        <button class="btn-modal-close" @click="profileModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="modal-body" style="padding: 20px 24px; display: flex; flex-direction: column; gap: 18px;">
        <!-- Account Info Summary -->
        <div style="background: var(--bg-input); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 14px; display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <UserAvatar :name="user.nickname || user.username" :seed="user.username" :size="44" />
            <div>
              <div style="font-weight: 600; font-size: 0.95rem; color: var(--text-primary);">{{ user.nickname || user.username }}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted); font-family: monospace;">@{{ user.username }}</div>
            </div>
          </div>
          <div style="font-size: 0.78rem; font-weight: 500; padding: 3px 10px; border-radius: 6px; color: var(--text-secondary); border: 1px solid var(--border-color);">
            <span>{{ user.roleName || (isSuperAdmin ? '超级管理员' : (user.role === 'VIEWER' ? '只读观察员' : '开发者')) }}</span>
          </div>
        </div>

        <!-- Edit Profile Section -->
        <form @submit.prevent="saveUserProfile">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 0.85rem; font-weight: 500; color: var(--text-secondary); margin-bottom: 6px;">修改姓名 / 昵称</label>
            <div style="display: flex; gap: 10px;">
              <input v-model="profileForm.nickname" class="form-control-styled" placeholder="输入新的昵称" required style="flex: 1;">
              <button type="submit" class="btn-profile-primary" :disabled="savingProfile">
                <i v-if="savingProfile" class="fa-solid fa-circle-notch fa-spin"></i>
                <i v-else class="fa-solid fa-check"></i>
                <span>{{ savingProfile ? '更新中...' : '保存昵称' }}</span>
              </button>
            </div>
          </div>
        </form>

        <div style="border-top: 1px solid var(--border-color); padding-top: 16px;">
          <h4 style="margin: 0 0 12px 0; font-size: 0.95rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
            <i class="fa-solid fa-lock" style="color: var(--text-muted);"></i>
            <span>修改登录密码</span>
          </h4>
          <form style="display: flex; flex-direction: column; gap: 12px;" @submit.prevent="saveUserPassword">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 4px;">当前原密码</label>
              <input v-model="passwordForm.oldPassword" type="password" class="form-control-styled" placeholder="请输入当前旧密码" required>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 4px;">新密码 (至少6位)</label>
              <input v-model="passwordForm.newPassword" type="password" class="form-control-styled" placeholder="请输入高强度新密码" required minlength="6">
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 4px;">确认新密码</label>
              <input v-model="passwordForm.confirmPassword" type="password" class="form-control-styled" placeholder="请再次确认新密码" required minlength="6">
            </div>
            <div v-if="passwordForm.newPassword && passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword" style="font-size: 0.8rem; color: #ef4444; display: flex; align-items: center; gap: 6px; padding: 2px 2px;">
              <i class="fa-solid fa-circle-exclamation"></i>
              <span>两次输入的新密码不一致</span>
            </div>
            <div style="display: flex; justify-content: flex-end; align-items: center; gap: 10px; margin-top: 6px;">
              <button type="button" class="btn-secondary" @click="profileModalOpen = false">取消</button>
              <button
                type="submit"
                class="btn-submit-password"
                :disabled="changingPassword || !passwordForm.oldPassword || !passwordForm.newPassword || !passwordForm.confirmPassword || passwordForm.newPassword !== passwordForm.confirmPassword || passwordForm.newPassword.length < 6"
              >
                <i v-if="changingPassword" class="fa-solid fa-circle-notch fa-spin"></i>
                <i v-else class="fa-solid fa-key"></i>
                <span>{{ changingPassword ? '正在提交...' : '确认修改密码' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal: Forced First-Time Password Change -->
  <div v-if="user.mustChangePassword" class="modal-backdrop open" style="z-index: 99999; background: rgba(0, 0, 0, 0.85); backdrop-filter: blur(12px);">
    <div class="modal-dialog" style="max-width: 480px;">
      <div class="modal-header" style="border-bottom: 1px solid rgba(245, 158, 11, 0.3);">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(245, 158, 11, 0.15); display: flex; align-items: center; justify-content: center; color: var(--accent-amber); font-size: 1.1rem;">
            <i class="fa-solid fa-shield-halved"></i>
          </div>
          <div>
            <h3 style="margin: 0; font-size: 1.15rem; color: var(--text-primary);">安全提示：请设置新密码</h3>
            <span style="font-size: 0.8rem; color: var(--accent-amber);">初始临时密码登录后必须修改密码以激活账号</span>
          </div>
        </div>
      </div>

      <form @submit.prevent="handleForcedPasswordChange">
        <div class="modal-body" style="padding: 20px 24px; display: flex; flex-direction: column; gap: 14px;">
          <p style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.5; margin: 0;">
            检测到账号 <strong>@{{ user.username }}</strong> 当前处于临时凭据状态。为保障企业资产与模型调用安全，在继续使用平台前请首先设置您的专属密码。
          </p>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 4px;">新密码 (至少6位) *</label>
            <input v-model="forcePasswordForm.newPassword" type="password" class="form-control-styled" required minlength="6" placeholder="请输入新密码">
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 4px;">确认新密码 *</label>
            <input v-model="forcePasswordForm.confirmPassword" type="password" class="form-control-styled" required minlength="6" placeholder="请再次输入新密码">
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="logout">退出登录</button>
          <button
            type="submit"
            class="btn-submit-password"
            :disabled="forcingPassword || !forcePasswordForm.newPassword || forcePasswordForm.newPassword.length < 6 || forcePasswordForm.newPassword !== forcePasswordForm.confirmPassword"
          >
            <i v-if="forcingPassword" class="fa-solid fa-circle-notch fa-spin"></i>
            <i v-else class="fa-solid fa-shield-halved"></i>
            <span>{{ forcingPassword ? '设置中...' : '设置密码并激活进入' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onActivated, onDeactivated, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Chart from 'chart.js/auto'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { accountLabel } from '../composables/useAccountOptions'
import GatewayPanel from '../components/GatewayPanel.vue'
import ToolManagementPanel from '../components/ToolManagementPanel.vue'
import SkillLibraryPanel from '../components/SkillLibraryPanel.vue'
import WorkflowListPanel from '../components/WorkflowListPanel.vue'
import WorkflowTemplatesPanel from '../components/WorkflowTemplatesPanel.vue'
import WorkflowRunsPanel from '../components/WorkflowRunsPanel.vue'
import AgentTemplatesPanel from '../components/AgentTemplatesPanel.vue'
import KnowledgeBasePanel from '../components/KnowledgeBasePanel.vue'
import UserManagementPanel from '../components/UserManagementPanel.vue'
import RolePermissionPanel from '../components/RolePermissionPanel.vue'
import AssistantEvalPanel from '../components/AssistantEvalPanel.vue'
import SecurityOpenPanel from '../components/SecurityOpenPanel.vue'
import AgentLogo from '../components/AgentLogo.vue'
import UserAvatar from '../components/UserAvatar.vue'
import AgentMascot from '../components/AgentMascot.vue'
import AgentAvatar from '../components/AgentAvatar.vue'
import TemplatePicker from '../components/TemplatePicker.vue'
import { setAssistantPage } from '../composables/useAssistantContext'
import {
  animateTextInput,
  applyPendingUiEffects,
  finishCopilotHud,
  onAssistantUiEffect,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement
} from '../composables/useAssistantUiBridge'
import { describeRoute, routeChoiceFromAgent } from '../utils/chatRoute'
import { copyToClipboard } from '../utils/clipboard'
import { Shapes, Workflow as WorkflowIcon,
  LayoutDashboard, Bot, LayoutTemplate, Wrench, BookOpen, Link2, Network, Users, ShieldCheck, KeyRound,
  Circle, PanelLeftClose, LogOut, Sun, Moon, ChevronDown, WandSparkles, ClipboardCheck
} from 'lucide-vue-next'
import {
  GATEWAY_SECTIONS, GATEWAY_TAB_PREFIX, GATEWAY_TABS, lastGatewayTab, rememberGatewayTab
} from '../components/gateway/sections'
import { NAV_MENU_SCHEMA } from '../config/navMenus'

const navIcons = {
  overview: LayoutDashboard,
  agents: Bot,
  templates: LayoutTemplate,
  workflows: WorkflowIcon,
  'workflow-templates': Shapes,
  tools: Wrench,
  skills: WandSparkles,
  knowledge: BookOpen,
  'knowledge-dify': Link2,
  gateway: Network,
  users: Users,
  roles: ShieldCheck,
  'assistant-eval': ClipboardCheck,
  security: KeyRound
}

defineOptions({ name: 'DashboardView' })

const router = useRouter()
const workflowsPanelRef = ref(null)
const workflowTemplatesPanelRef = ref(null)
const route = useRoute()
const { showToast } = useToast()

const validTabs = ['overview', 'agents', 'workflows', 'workflow-templates', 'workflow-logs', 'templates', 'tools', 'skills', 'knowledge', 'knowledge-dify', ...GATEWAY_TABS, 'users', 'roles', 'assistant-eval', 'security']
// 仅超级管理员可见的模块：导航隐藏，且通过 URL 或点击进入时会被拦回概览
const superAdminOnlyTabs = [...GATEWAY_TABS, 'users', 'roles', 'assistant-eval']

// 地址里的 tab 转成页面：兼容旧地址（open-platform、模型网关拆分前的 gateway）
function normalizeTab(raw) {
  const t = Array.isArray(raw) ? raw[0] : raw
  if (t === 'open-platform') return 'security'
  if (t === 'gateway') return lastGatewayTab()
  return t && validTabs.includes(t) ? t : null
}

const currentTab = ref(normalizeTab(route.query.tab) || 'overview')
// 日志页没有单独菜单，高亮归到「工作流」
const navTab = computed(() => currentTab.value === 'workflow-logs' ? 'workflows' : currentTab.value)
const isGatewayTab = computed(() => GATEWAY_TABS.includes(currentTab.value))
const gatewaySection = computed(() => isGatewayTab.value ? currentTab.value.slice(GATEWAY_TAB_PREFIX.length) : 'llm')
// 模型网关各子页面上报的状态（侧边栏状态点）：{ llm: { state, text }, embedding: ... }
const gatewayStatus = ref({})
const kbPanelRef = ref(null)
const kbDifyPanelRef = ref(null)

// 「Dify 知识库」菜单：已接入 Dify，或库里还有 Dify 知识库（引擎下线后仍需能查看、解绑、删除）时显示
const difyNavVisible = ref(false)
async function loadDifyNavVisibility() {
  const engine = await http.get('/api/knowledge-engine')
  if (engine?.success && engine.data?.configured) {
    difyNavVisible.value = true
    return
  }
  const list = await http.get('/api/knowledge-bases', { provider: 'DIFY', page: 1, size: 1 })
  difyNavVisible.value = !!(list?.success && Number(list.data?.total || 0) > 0)
}
const templatesPanelRef = ref(null)
const gatewayPanelRef = ref(null)
const toolsPanelRef = ref(null)
const skillsPanelRef = ref(null)
const usersPanelRef = ref(null)
const rolesPanelRef = ref(null)
const evalPanelRef = ref(null)
const securityPanelRef = ref(null)
const securityInnerTab = ref(route.query.tab === 'open-platform' ? 'keys' : (typeof route.query.sec === 'string' && route.query.sec ? route.query.sec : 'overview'))
const timeRange = ref('7days')
const stats = ref({})
const agents = ref([])
const agentsLoading = ref(false)
const pageResult = ref({})
const page = ref(1)
const keyword = ref('')
const category = ref('全部')
const scopeFilter = ref('all')
const statusFilter = ref('')

function resetAgentList(forceReload = true) {
  keyword.value = ''
  category.value = '全部'
  scopeFilter.value = 'all'
  statusFilter.value = ''
  page.value = 1
  if (forceReload) {
    loadGatewayRoute()
    loadAgents()
    loadStats()
  }
}
const viewMode = ref(localStorage.getItem('agentViewMode') || 'card')
const sidebarCollapsed = ref(localStorage.getItem('sidebarCollapsed') === 'true')

async function copyText(text, msg = '智能体 ID 已复制') {
  if (!text) return
  const copied = await copyToClipboard(text)
  showToast(copied ? msg : '复制失败', copied ? 'success' : 'error')
}

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  localStorage.setItem('sidebarCollapsed', String(sidebarCollapsed.value))
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'))
  }, 320)
}

const templates = ref([])
const templatePickerRef = ref(null)
const routedChannel = ref('')
const routedModel = ref('')
const routedModelLabel = computed(() => {
  if (routedChannel.value && routedModel.value) return `${routedChannel.value} · ${routedModel.value}`
  if (routedModel.value) return routedModel.value
  return '未配置网关'
})

// 每个智能体实际使用的通道：自选了主通道的按自选（不可用时与后端一致改用平台默认），否则跟随平台默认
const routeOptions = ref(null)
function agentRoute(a) {
  if (!routeOptions.value || !a) return { primary: null, model: '', followPlatform: true, primaryUnavailable: '' }
  return describeRoute(routeOptions.value, routeChoiceFromAgent(a))
}
function agentRouteLabel(a) {
  if (!routeOptions.value) return routedModelLabel.value
  const r = agentRoute(a)
  if (!r.primary) return '未配置网关'
  return r.model ? `${r.primary.name} · ${r.model}` : r.primary.name
}
function agentRouteTitle(a) {
  const r = agentRoute(a)
  let title = `调度模型: ${agentRouteLabel(a)}`
  if (!routeOptions.value) return title
  if (r.primaryUnavailable) title += `\n已选主通道${r.primaryUnavailable}，当前改用平台默认`
  else title += r.followPlatform ? '\n跟随平台默认通道' : '\n智能体自选通道'
  if (r.fallback) title += `\n备用通道: ${r.fallback.name}${r.fallbackFollow ? '（跟随平台）' : ''}`
  return title
}
const formAgent = computed(() => (form.id ? agents.value.find(x => x.id === form.id) : null))
const formRouteLabel = computed(() => (formAgent.value ? agentRouteLabel(formAgent.value) : routedModelLabel.value))
const formRouteHint = computed(() => {
  if (!formAgent.value) return '新智能体跟随平台默认通道；创建后可在调试页选择通道'
  const r = agentRoute(formAgent.value)
  if (r.primaryUnavailable) return `已选主通道${r.primaryUnavailable}，当前改用平台默认。请到调试页重新选择`
  return r.followPlatform ? '跟随平台默认通道。可在调试页右上角选择通道，发布后生效' : '智能体自选的通道。可在调试页右上角修改，发布后生效'
})
const agentModalOpen = ref(false)
const deleteModalOpen = ref(false)
const pendingDelete = ref(null)
const saving = ref(false)
const theme = ref(localStorage.getItem('theme') || 'dark')
const trendCanvas = ref(null)
const donutCanvas = ref(null)
const latencyCanvas = ref(null)
let trendChart = null
let donutChart = null
let latencyChart = null
let searchTimer = null

const categories = ['全部', '代码研发', '运维架构', '产品策划', '知识库客服', '数据分析', '内容创作']
// 表单分类选项：内置分类 + 通用智能 + 当前值（模板可能带入内置列表之外的分类，如"金融风控"）
const formCategoryOptions = computed(() => {
  const list = [...categories.slice(1), '通用智能']
  if (form.category && !list.includes(form.category)) list.push(form.category)
  return list
})

// 由名称生成业务编码：有英文/数字时用其 slug，纯中文名称则用时间戳后缀，避免生成一串下划线
const emojis = ['🤖', '🚀', '⚡', '🛡️', '✨', '🎨', '📋', '🌐', '💻', '🧠', '📊']
const form = reactive({
  id: '', name: '', code: '', category: '通用智能', modelName: '',
  avatar: '🤖', temperature: 0.7, status: 'RUNNING', systemPrompt: '', description: '', tagsText: ''
})

const user = ref({})
function refreshUserFromStorage() {
  try {
    user.value = JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    user.value = {}
  }
}
refreshUserFromStorage()

const isSuperAdmin = computed(() => {
  const r = user.value?.role
  return r === 'SUPER_ADMIN' || r === 'System Admin' || user.value?.username === 'admin'
})
const isViewer = computed(() => user.value?.role === 'VIEWER')

const pageTitle = computed(() => {
  if (currentTab.value === 'overview') return '概览'
  if (currentTab.value === 'agents') return '智能体'
  if (currentTab.value === 'templates') return '场景模板'
  if (currentTab.value === 'tools') return '工具'
  if (currentTab.value === 'skills') return '技能库'
  if (currentTab.value === 'workflows') return '工作流'
  if (currentTab.value === 'workflow-templates') return '工作流模板'
  if (currentTab.value === 'workflow-logs') return '工作流'
  if (currentTab.value === 'knowledge') return '通用知识库'
  if (currentTab.value === 'knowledge-dify') return 'Dify 知识库'
  if (isGatewayTab.value) return '模型网关'
  if (currentTab.value === 'users') return '用户'
  if (currentTab.value === 'roles') return '角色与权限'
  if (currentTab.value === 'security') return '开放与安全'
  return 'AgentMatrix'
})

// Navigation taxonomy structure (4 Primary Enterprise Categories, derived from src/config/navMenus.js)
const navGroups = computed(() => {
  return NAV_MENU_SCHEMA.map((group) => {
    const items = group.items
      .filter((item) => {
        if (item.superAdminOnly && !isSuperAdmin.value) return false
        if ((item.id === 'workflows' || item.id === 'workflow-templates') && isViewer.value) return false
        if (item.conditional === 'difyVisible' && !difyNavVisible.value) return false
        return true
      })
      .map((item) => {
        const mapped = { ...item }
        if (item.id === 'agents') {
          mapped.count = stats.value.totalAgents || agents.value.length || 0
        }
        if (item.id === 'gateway') {
          mapped.children = GATEWAY_SECTIONS.map((s) => ({
            id: GATEWAY_TAB_PREFIX + s.key,
            name: s.title,
            status: gatewayStatus.value[s.key]?.state,
            statusText: gatewayStatus.value[s.key]?.text
          }))
        }
        return mapped
      })
    return {
      id: group.id,
      title: !isSuperAdmin.value && group.nonAdminTitle ? group.nonAdminTitle : group.title,
      enTitle: !isSuperAdmin.value && group.nonAdminEnTitle ? group.nonAdminEnTitle : group.enTitle,
      icon: !isSuperAdmin.value && group.nonAdminIcon ? group.nonAdminIcon : group.icon,
      items
    }
  })
})

function triggerTabRefresh(tabId) {
  if (tabId === 'overview') {
    loadStats()
  } else if (tabId === 'agents') {
    resetAgentList(true)
  } else if (tabId === 'templates') {
    templatesPanelRef.value?.resetTemplates?.(true)
  } else if (tabId === 'tools') {
    toolsPanelRef.value?.loadTools?.()
  } else if (tabId === 'skills') {
    skillsPanelRef.value?.load?.()
  } else if (tabId === 'workflows') {
    workflowsPanelRef.value?.load?.()
  } else if (tabId === 'workflow-templates') {
    workflowTemplatesPanelRef.value?.load?.()
  } else if (tabId === 'knowledge' || tabId === 'knowledge-dify') {
    loadDifyNavVisibility()
    const kbId = queryKbId()
    if (kbId) openKbFromQuery(kbId)
    else kbPanelOf(tabId)?.resetToList?.(true)
  } else if (GATEWAY_TABS.includes(tabId)) {
    gatewayPanelRef.value?.refreshSection?.(tabId.slice(GATEWAY_TAB_PREFIX.length))
  } else if (tabId === 'users') {
    usersPanelRef.value?.resetUsers?.(true)
  } else if (tabId === 'roles') {
    rolesPanelRef.value?.loadRoles?.()
  } else if (tabId === 'assistant-eval') {
    evalPanelRef.value?.refresh?.()
  } else if (tabId === 'security') {
    securityPanelRef.value?.resetAndReload?.(true)
  }
}

function handleNavClick(item) {
  if (superAdminOnlyTabs.includes(item.id) && !isSuperAdmin.value) {
    showToast('无权限访问该功能，仅超级管理员可用', 'error')
    return
  }
  if (currentTab.value === item.id) {
    nextTick(() => {
      triggerTabRefresh(item.id)
    })
  } else {
    currentTab.value = item.id
  }
}

// ==================== 二级菜单（模型网关） ====================
// 展开状态按入口记住；当前页面在某个入口下时自动展开
const NAV_EXPANDED_KEY = 'navExpanded'
const navExpanded = ref(loadNavExpanded())

function loadNavExpanded() {
  try {
    const list = JSON.parse(localStorage.getItem(NAV_EXPANDED_KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function setNavExpanded(id, expanded) {
  const next = navExpanded.value.filter((x) => x !== id)
  if (expanded) next.push(id)
  navExpanded.value = next
  try {
    localStorage.setItem(NAV_EXPANDED_KEY, JSON.stringify(next))
  } catch {
    // 写入失败只影响下次打开时的展开状态
  }
}

function isNavExpanded(item) {
  return navExpanded.value.includes(item.id)
}

function isChildActive(item) {
  return (item.children || []).some((c) => c.id === currentTab.value)
}

function childWarnings(item) {
  return (item.children || []).filter((c) => c.status === 'warn').length
}

function defaultChildTab(item) {
  return item.id === 'gateway' ? lastGatewayTab() : item.children[0].id
}

// 点父级：未展开时展开并进入上次停留的子页面；已展开且正在其中时收起
function handleParentClick(item) {
  if (sidebarCollapsed.value) {
    handleNavClick({ id: defaultChildTab(item) })
    return
  }
  if (isNavExpanded(item) && isChildActive(item)) {
    setNavExpanded(item.id, false)
    return
  }
  setNavExpanded(item.id, true)
  if (!isChildActive(item)) handleNavClick({ id: defaultChildTab(item) })
}

watch(currentTab, (tab) => {
  if (GATEWAY_TABS.includes(tab)) {
    rememberGatewayTab(tab)
    if (!navExpanded.value.includes('gateway')) setNavExpanded('gateway', true)
  }
}, { immediate: true })

// 侧边栏收起时的悬停弹出菜单
const flyout = ref(null)
let flyoutCloseTimer = null
const flyoutChildren = computed(() => {
  if (!flyout.value) return []
  for (const group of navGroups.value) {
    const item = group.items.find((i) => i.id === flyout.value.item.id)
    if (item) return item.children || []
  }
  return []
})

function openFlyout(item, event) {
  if (!sidebarCollapsed.value) return
  cancelFlyoutClose()
  const rect = event.currentTarget.getBoundingClientRect()
  // 贴着侧边栏右缘弹出（不用入口自身的宽度，收起动画中途悬停也不会压住侧边栏）
  const sidebar = event.currentTarget.closest('.app-sidebar')?.getBoundingClientRect()
  flyout.value = { item, top: rect.top, left: (sidebar ? sidebar.right : rect.right) + 8 }
}

function cancelFlyoutClose() {
  clearTimeout(flyoutCloseTimer)
}

function scheduleFlyoutClose() {
  cancelFlyoutClose()
  flyoutCloseTimer = setTimeout(() => { flyout.value = null }, 160)
}

watch(sidebarCollapsed, () => { flyout.value = null })

// Profile & Security Modal
const profileModalOpen = ref(false)
const profileForm = reactive({ nickname: '' })
const passwordForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const savingProfile = ref(false)
const changingPassword = ref(false)

const forcePasswordForm = reactive({ newPassword: '', confirmPassword: '' })
const forcingPassword = ref(false)

function openProfileModal() {
  profileForm.nickname = user.value?.nickname || user.value?.username || ''
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  profileModalOpen.value = true
}

async function saveUserProfile() {
  if (!profileForm.nickname.trim()) {
    showToast('用户昵称不能为空', 'error')
    return
  }
  savingProfile.value = true
  try {
    const res = await http.put('/api/auth/profile', { nickname: profileForm.nickname.trim() })
    if (res.success && res.data) {
      user.value = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
      showToast('昵称已成功更新', 'success')
      profileModalOpen.value = false
    } else {
      showToast(res.message || '更新失败', 'error')
    }
  } catch (e) {
    showToast('网络异常: ' + e.message, 'error')
  } finally {
    savingProfile.value = false
  }
}

async function saveUserPassword() {
  if (passwordForm.newPassword.length < 6) {
    showToast('新密码长度不能少于 6 位', 'error')
    return
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    showToast('两次输入的新密码不一致', 'error')
    return
  }
  changingPassword.value = true
  try {
    const res = await http.put('/api/auth/password', {
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })
    if (res.success && res.data) {
      user.value = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
      showToast('密码修改成功，安全凭据已更新', 'success')
      profileModalOpen.value = false
    } else {
      showToast(res.message || '密码修改失败', 'error')
    }
  } catch (e) {
    showToast('网络异常: ' + e.message, 'error')
  } finally {
    changingPassword.value = false
  }
}

async function handleForcedPasswordChange() {
  if (forcePasswordForm.newPassword.length < 6) {
    showToast('新密码长度不能少于 6 位', 'error')
    return
  }
  if (forcePasswordForm.newPassword !== forcePasswordForm.confirmPassword) {
    showToast('两次输入的新密码不一致', 'error')
    return
  }
  forcingPassword.value = true
  try {
    const res = await http.put('/api/auth/password', {
      newPassword: forcePasswordForm.newPassword
    })
    if (res.success && res.data) {
      user.value = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
      showToast('密码设置成功，账号已激活！欢迎使用平台', 'success')
    } else {
      showToast(res.message || '密码设置失败', 'error')
    }
  } catch (e) {
    showToast('网络异常: ' + e.message, 'error')
  } finally {
    forcingPassword.value = false
  }
}
const agentAssetTotal = computed(() => Number(stats.value.totalAgents || pageResult.value.total || agents.value.length || 0))
const runningAgentTotal = computed(() => Number(stats.value.runningAgents || 0))
const totalTokens = computed(() => Number(stats.value.promptTokens || 0) + Number(stats.value.completionTokens || 0))
const promptShare = computed(() => totalTokens.value ? Math.round(Number(stats.value.promptTokens || 0) * 1000 / totalTokens.value) / 10 : 0)
const completionShare = computed(() => totalTokens.value ? Math.round((100 - promptShare.value) * 10) / 10 : 0)

function formatToken(value) {
  const n = Number(value || 0)
  if (n >= 1000000) return (n / 1000000).toFixed(2) + 'M'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
  return String(n)
}
function formatCny(value) {
  const n = Number(value || 0)
  if (n === 0) return '¥0.00'
  if (n < 0.01) return '¥' + n.toFixed(4)
  return '¥' + n.toFixed(2)
}
function statusLabel(s) { return s === 'IDLE' ? '空闲中' : s === 'DISABLED' ? '已停用' : '运行中' }
function statusClass(s) { return s === 'IDLE' ? 'badge-warning' : s === 'DISABLED' ? 'badge-danger' : 'badge-success' }

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', theme.value)
  localStorage.setItem('theme', theme.value)
  renderCharts()
}

async function logout() {
  try {
    await http.del('/api/auth/session')
  } catch (err) {
    console.warn('Logout request error:', err)
  }
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  localStorage.removeItem('csrf_token')
  showToast('已安全退出登录', 'info', 1000)
  setTimeout(() => {
    window.location.href = '/login'
  }, 100)
}

function changeRange(range) {
  timeRange.value = range
  loadStats()
}

function setCategory(cat) {
  category.value = cat
  page.value = 1
  loadAgents()
}

function setScope(sc) {
  scopeFilter.value = sc
  page.value = 1
  loadAgents()
}

function isMyAgent(agent) {
  if (!agent) return false
  if (agent.isSystem) return false
  const currentUserId = user.value?.id
  const currentUsername = user.value?.username
  if (agent.ownerId && currentUserId) return agent.ownerId === currentUserId
  if (agent.ownerUsername && currentUsername) return agent.ownerUsername === currentUsername
  return false
}

function canManageAgent(agent) {
  if (!agent) return false
  if (isSuperAdmin.value) return true
  if (user.value?.role === 'VIEWER') return false
  if (agent.isSystem) return false
  return isMyAgent(agent)
}

function debounceSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { page.value = 1; loadAgents() }, 300)
}

function changePage(delta) {
  page.value = Math.max(1, page.value + delta)
  loadAgents()
}

function goDebug(id) {
  router.push(`/debug/${id}`)
}

// 24 小时内到期的分享链接：智能体 ID → 链接列表，在卡片和列表上提醒创建人
const expiringShare = ref({})
async function loadExpiringShare() {
  const res = await http.get('/api/share-links/expiring')
  if (!res.success || !Array.isArray(res.data)) return
  const map = {}
  for (const l of res.data) (map[l.agentId] ||= []).push(l)
  expiringShare.value = map
}
function shareExpiringTitle(agentId) {
  const list = expiringShare.value[agentId] || []
  return list.map(l => `分享链接「${l.name}」将于 ${new Date(l.expiresAt).toLocaleString()} 到期`).join('\n') + '\n点击前往延期'
}
function openDebugAccess(a) {
  router.push({ path: `/debug/${a.id}`, query: { tab: 'access' } })
}

watch(viewMode, (mode) => localStorage.setItem('agentViewMode', mode))

watch(() => route.query.tab, (newTab) => {
  const target = normalizeTab(newTab)
  if (target && target !== currentTab.value) {
    currentTab.value = target
  }
})

// 旧地址（?tab=gateway 等）进入时，把地址改成实际打开的页面，刷新后仍停在原处
if (route.query.tab && route.query.tab !== currentTab.value) {
  router.replace({ query: { ...route.query, tab: currentTab.value } }).catch(() => {})
}

// 助手回复中的知识库链接（/dashboard?tab=knowledge&kb=ID）：打开对应知识库详情，打开后从地址中去掉 kb
function queryKbId() {
  const raw = route.query.kb
  const v = Array.isArray(raw) ? raw[0] : raw
  return typeof v === 'string' && v ? v : null
}

function kbPanelOf(tabId) {
  return tabId === 'knowledge-dify' ? kbDifyPanelRef.value : kbPanelRef.value
}

let kbOpening = null
async function openKbFromQuery(id) {
  if (kbOpening === id) return
  kbOpening = id
  try {
    // 先按知识库来源切到对应页面（自建 / Dify），再打开详情
    const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(id)}`)
    const kb = res?.success ? res.data : null
    if (!kb) {
      showToast('知识库不存在或无权查看', 'error')
      return
    }
    const tab = kb.provider === 'SPRING_AI' ? 'knowledge' : 'knowledge-dify'
    if (tab === 'knowledge-dify') difyNavVisible.value = true
    if (currentTab.value !== tab) currentTab.value = tab
    await nextTick()
    const opened = await kbPanelOf(tab)?.openById?.(id)
    if (!opened) showToast('知识库不存在或无权查看', 'error')
  } finally {
    kbOpening = null
    if (queryKbId() === id) {
      const { kb, ...rest } = route.query
      router.replace({ query: rest }).catch(() => {})
    }
  }
}

watch(() => route.query.kb, () => {
  const id = queryKbId()
  // 切换到知识库页时由 triggerTabRefresh 打开；已在知识库页时直接打开
  if (id) nextTick(() => { if (currentTab.value === 'knowledge' || currentTab.value === 'knowledge-dify') openKbFromQuery(id) })
})

// 助手的页面上下文：切换模块时登记当前页面（知识库详情等资源由各面板登记）
watch(currentTab, (tab) => setAssistantPage(tab), { immediate: true })

let skipNextTabRefresh = false

watch(currentTab, (tab) => {
  if (superAdminOnlyTabs.includes(tab) && !isSuperAdmin.value) {
    showToast('无权限访问该模块，已自动返回概览', 'error')
    currentTab.value = 'overview'
    return
  }
  if (route.query.tab !== tab) {
    router.replace({ query: { ...route.query, tab } }).catch(() => {})
  }
  if (skipNextTabRefresh) {
    skipNextTabRefresh = false
    return
  }
  nextTick(() => {
    triggerTabRefresh(tab)
  })
})

async function loadStats() {
  const res = await http.get('/api/dashboard/stats', { range: timeRange.value })
  if (res.success) {
    stats.value = res.data || {}
    await nextTick()
    renderCharts()
  }
}

let agentReqSeq = 0
async function loadAgents() {
  const seq = ++agentReqSeq
  agentsLoading.value = true
  try {
    const res = await http.get('/api/agents', {
      keyword: keyword.value ? keyword.value.trim() : undefined,
      category: category.value !== '全部' ? category.value : undefined,
      status: statusFilter.value || undefined,
      scope: scopeFilter.value || 'all',
      page: page.value || 1,
      size: 6
    })
    if (seq !== agentReqSeq) return

    const data = res && res.data
    const list = Array.isArray(data)
      ? data
      : (data?.records || data?.content || data?.items || [])
    const ok = res && (res.success === true || list.length > 0 || data?.total != null)

    if (ok && data) {
      agents.value = list
      pageResult.value = Array.isArray(data)
        ? { total: list.length, page: 1, totalPages: 1, records: list }
        : data

      if (pageResult.value.totalPages && page.value > pageResult.value.totalPages) {
        page.value = pageResult.value.totalPages
        loadAgents()
        return
      }
    } else {
      console.warn('获取智能体列表未返回成功状态:', res?.message)
      if (!agents.value.length) {
        agents.value = []
        pageResult.value = {}
      }
    }
  } catch (err) {
    if (seq !== agentReqSeq) return
    console.error('loadAgents error:', err)
    if (!agents.value.length) {
      agents.value = []
      pageResult.value = {}
    }
  } finally {
    if (seq === agentReqSeq) {
      agentsLoading.value = false
    }
  }
}

async function loadTemplates() {
  const res = await http.get('/api/agent-templates')
  if (res.success) templates.value = res.data || []
}

async function loadGatewayRoute() {
  loadExpiringShare()
  const [res, options] = await Promise.all([
    http.get('/api/model-gateway/active-route'),
    http.get('/api/model-gateway/chat-route-options')
  ])
  if (options.success && options.data) {
    routeOptions.value = { channels: options.data.channels || [], platform: options.data.platform || null }
  }
  if (!res.success || !res.data) return
  routedChannel.value = res.data.channel || ''
  routedModel.value = res.data.model || ''
}

function refresh() {
  loadStats()
  loadAgents()
  loadGatewayRoute()
}

function emptyForm() {
  Object.assign(form, { id: '', name: '', code: '', category: '通用智能', modelName: routedModel.value || '', avatar: '🤖', temperature: 0.7, status: 'RUNNING', systemPrompt: '', description: '', tagsText: '' })
}

function openCreate() {
  emptyForm()
  templatePickerRef.value?.reset()
  agentModalOpen.value = true
}

function openEdit(agent) {
  Object.assign(form, {
    id: agent.id, name: agent.name, code: agent.code, category: agent.category || '通用智能',
    modelName: routedModel.value || agent.modelName || '', avatar: agent.avatar || '🤖',
    temperature: agent.temperature != null ? agent.temperature : 0.7,
    status: agent.status || 'RUNNING', systemPrompt: agent.systemPrompt || '',
    description: agent.description || '', tagsText: (agent.tags || []).join(', ')
  })
  agentModalOpen.value = true
}

function onUseTemplateFromPanel(t) {
  if (!t) return
  emptyForm()
  templatePickerRef.value?.reset(t)
  applyTemplate(t)
  agentModalOpen.value = true
}

// 由 TemplatePicker 直接回传完整模板对象
function applyTemplate(t) {
  if (!t) return
  form.name = t.name || ''
  form.category = t.category || '通用智能'
  form.modelName = routedModel.value || ''
  form.systemPrompt = t.systemPrompt || ''
  form.description = t.description || ''
  form.temperature = t.temperature != null ? t.temperature : 0.7
  form.avatar = t.avatar || '🤖'
  form.tagsText = Array.isArray(t.tags) ? t.tags.join(', ') : (t.tags || '')
}

const assistantCopyTarget = ref(null)
const assistantAgentForm = ref(false)
watch(agentModalOpen, (open) => { if (!open) assistantAgentForm.value = false })

async function focusSavedAgent(saved) {
  if (!saved?.id) return
  keyword.value = saved.name || ''
  category.value = '全部'
  statusFilter.value = ''
  scopeFilter.value = 'all'
  page.value = 1
  await loadAgents()
  await nextTick()
  spotlightAgentResult(saved.id)
}

async function confirmAssistantCopy() {
  const saved = await copyAgent(assistantCopyTarget.value)
  if (!saved) return
  assistantCopyTarget.value = null
  await focusSavedAgent(saved)
}

async function prepareAgentForm(effect) {
  if (agentModalOpen.value || assistantCopyTarget.value || saving.value || copying.value) {
    showToast('请先完成或关闭当前智能体表单', 'warning')
    return false
  }
  if (!(await switchTabForCopilot('agents'))) return false
  if (effect.operation === 'agent_create') {
    openCreate()
  } else {
    const result = await http.get('/api/agents/' + encodeURIComponent(effect.agentId))
    if (!result?.success || result.data?.id !== effect.agentId || !dashboardActive
        || currentTab.value !== 'agents' || agentModalOpen.value || assistantCopyTarget.value) return false
    if (effect.operation === 'agent_copy') {
      assistantCopyTarget.value = result.data
      finishCopilotHud('请确认要复制的智能体')
      return true
    }
    if (effect.operation !== 'agent_edit' || !canManageAgent(result.data)) return false
    openEdit(result.data)
  }
  const fields = effect.formData || {}
  for (const name of ['name', 'category', 'description', 'systemPrompt', 'status']) {
    if (typeof fields[name] === 'string') form[name] = fields[name]
  }
  if (typeof fields.temperature === 'number' && fields.temperature >= 0 && fields.temperature <= 2) {
    form.temperature = fields.temperature
  }
  if (Array.isArray(fields.tags)) form.tagsText = fields.tags.filter(tag => typeof tag === 'string').join(', ')
  assistantAgentForm.value = true
  finishCopilotHud('智能体表单已打开，请核对后保存')
  return true
}

async function saveAgent() {
  if (saving.value) return
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(), avatar: form.avatar, category: form.category,
      temperature: form.temperature, status: form.status,
      systemPrompt: form.systemPrompt.trim(), description: form.description.trim(),
      tags: form.tagsText ? form.tagsText.split(/[,，]/).map((t) => t.trim()).filter(Boolean) : []
    }
    let res
    if (form.id) {
      const path = '/api/agents/' + encodeURIComponent(form.id)
      const latest = await http.get(path)
      if (!latest?.success || latest.data?.id !== form.id) {
        showToast(latest?.message || '无法读取智能体的最新配置，请稍后再试', 'error')
        return
      }
      res = await http.put(path, { ...latest.data, ...payload })
    } else {
      res = await http.post('/api/agents', { ...payload, modelName: routedModel.value || form.modelName })
    }
    if (!res?.success) {
      showToast(res?.message || '保存失败', 'error')
      return
    }
    const fromAssistant = assistantAgentForm.value
    showToast(res.message || '保存成功', 'success')
    agentModalOpen.value = false
    if (fromAssistant) {
      await focusSavedAgent(res.data)
      loadStats()
    } else refresh()
  } finally {
    saving.value = false
  }
}

async function toggleStatus(agent) {
  const next = agent.status === 'RUNNING' ? 'DISABLED' : 'RUNNING'
  const res = await http.patch(`/api/agents/${agent.id}/status`, { status: next })
  if (res.success) {
    showToast(`智能体已切换为 [${next === 'RUNNING' ? '运行中' : '已停用'}]`, 'success', 2000)
    refresh()
  } else {
    showToast(res.message || '状态切换失败', 'error')
  }
}

function openDelete(agent) {
  pendingDelete.value = agent
  deleteModalOpen.value = true
}

async function confirmDelete() {
  if (!pendingDelete.value) return
  saving.value = true
  const res = await http.del(`/api/agents/${pendingDelete.value.id}`)
  saving.value = false
  if (res.success) {
    showToast('智能体已成功删除', 'success')
    deleteModalOpen.value = false
    refresh()
  } else {
    showToast(res.message || '删除失败', 'error')
  }
}

const copying = ref(false)

async function copyAgent(agent) {
  if (!agent?.id || copying.value) return
  copying.value = true
  try {
    const res = await http.post(`/api/agents/${agent.id}/copy`)
    if (res.success) {
      showToast(`已成功复制智能体「${res.data?.name || agent.name}」，已存入您的个人专属资产`, 'success')
      if (!assistantCopyTarget.value) refresh()
      return res.data
    } else {
      showToast(res.message || '复制智能体失败', 'error')
    }
  } catch (err) {
    showToast('复制失败: ' + (err.message || '网络错误'), 'error')
  } finally {
    copying.value = false
  }
}

function chartTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light'
  return {
    text: isDark ? '#b5c3d5' : '#5b6f86',
    grid: isDark ? 'rgba(189, 211, 240,0.06)' : 'rgba(43, 68, 100,0.06)',
    input: isDark ? '#87afff' : '#4173f1',
    inputFill: isDark ? 'rgba(135, 175, 255,0.15)' : 'rgba(65, 115, 241,0.12)',
    output: isDark ? '#72cec1' : '#31877f',
    latency: isDark ? '#69c1a9' : '#2d8876',
    surface: isDark ? '#1e2938' : '#ffffff',
    empty: isDark ? 'rgba(189, 211, 240,0.07)' : 'rgba(43, 68, 100,0.07)',
    modelColors: isDark
      ? ['#83a9ef', '#68bfa8', '#b59af2', '#ffad89', '#e0b772', '#db8fb2', '#72b8cb', '#a8b877']
      : ['#4777f5', '#3d9b87', '#9075d5', '#d38a64', '#b78734', '#b95e8b', '#388ba5', '#728746']
  }
}

function chartBaseOptions(colors, { legend = true } = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: legend,
        align: 'end',
        labels: { color: colors.text, font: { size: 12 }, usePointStyle: true, pointStyle: 'circle', boxWidth: 6, boxHeight: 6, padding: 16 }
      },
      tooltip: { padding: 10, cornerRadius: 6, displayColors: true, boxWidth: 8, boxHeight: 8, usePointStyle: true }
    },
    scales: {
      x: { ticks: { color: colors.text, font: { size: 11 } }, grid: { display: false }, border: { display: false } },
      y: { beginAtZero: true, suggestedMax: 1, ticks: { color: colors.text, font: { size: 11 }, maxTicksLimit: 5 }, grid: { color: colors.grid }, border: { display: false } }
    }
  }
}

function renderCharts() {
  if (!trendCanvas.value) return
  const colors = chartTheme()
  const trend = stats.value.tokenTrend || []
  const prompt = trend.map((p) => p.promptTokens || 0)
  const completion = trend.map((p) => p.completionTokens || 0)
  const max = Math.max(0, ...prompt, ...completion)
  const divisor = max >= 1000000 ? 1000000 : (max >= 1000 ? 1000 : 1)
  const unit = divisor === 1000000 ? 'M' : (divisor === 1000 ? 'K' : '')
  const line = { tension: 0.35, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4 }

  if (trendChart) trendChart.destroy()
  trendChart = new Chart(trendCanvas.value, {
    type: 'line',
    data: {
      labels: trend.map((p) => p.label),
      datasets: [
        { ...line, label: `输入${unit ? ' (' + unit + ')' : ''}`, data: prompt.map((v) => Number((v / divisor).toFixed(2))), borderColor: colors.input, backgroundColor: colors.inputFill, fill: true },
        { ...line, label: `输出${unit ? ' (' + unit + ')' : ''}`, data: completion.map((v) => Number((v / divisor).toFixed(2))), borderColor: colors.output, backgroundColor: colors.output, borderDash: [5, 3], fill: false }
      ]
    },
    options: chartBaseOptions(colors)
  })

  const modelMap = stats.value.modelDistribution || {}
  const labels = Object.keys(modelMap)
  if (donutChart) donutChart.destroy()
  donutChart = new Chart(donutCanvas.value, {
    type: 'doughnut',
    data: {
      labels: labels.length ? labels : ['暂无数据'],
      datasets: [{
        data: labels.length ? labels.map(k => modelMap[k]) : [1],
        backgroundColor: labels.length ? labels.map((_, i) => colors.modelColors[i % colors.modelColors.length]) : [colors.empty],
        borderColor: colors.surface,
        borderWidth: labels.length > 1 ? 2 : 0,
        hoverOffset: 4
      }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: '78%', plugins: { legend: { position: 'right', labels: { color: colors.text, font: { size: 12 }, usePointStyle: true, pointStyle: 'circle', boxWidth: 6, boxHeight: 6, padding: 14 } }, tooltip: { enabled: labels.length > 0 } } }
  })

  const latency = stats.value.latencyByCategory || []
  if (latencyChart) latencyChart.destroy()
  latencyChart = new Chart(latencyCanvas.value, {
    type: 'bar',
    data: { labels: latency.map((r) => r.category), datasets: [{ label: '平均响应 (ms)', data: latency.map((r) => r.avgLatencyMs || 0), backgroundColor: colors.latency, borderRadius: 4, maxBarThickness: 28 }] },
    options: chartBaseOptions(colors, { legend: false })
  })
}

function enterDashboard() {
  if (currentTab.value === 'agents') {
    loadStats()
    loadGatewayRoute()
    loadAgents()
    return
  }
  nextTick(() => {
    triggerTabRefresh(currentTab.value)
  })
}

let dashboardActive = true
let stopAssistantUiBridge = null

function spotlightAgentResult(agentId) {
  if (agentId) {
    const card = document.querySelector(`[data-agent-id="${CSS.escape(String(agentId))}"]`)
    if (card) {
      spotlightElement(card, { durationMs: 2600, variant: 'flash' })
      return
    }
  }
  if (agentId) return
  const firstCard = document.querySelector('.agent-grid .agent-card, .agent-table tbody tr')
  if (firstCard) {
    spotlightElement(firstCard, { durationMs: 2200, variant: 'flash' })
  }
}

async function switchTabForCopilot(tab) {
  if (superAdminOnlyTabs.includes(tab) && !isSuperAdmin.value) return false
  if (currentTab.value !== tab) {
    skipNextTabRefresh = true
    currentTab.value = tab
    await nextTick()
  }
  return true
}

async function handleAssistantUiEffect(effect) {
  if (!dashboardActive || !effect) return
  const target = effect.target

  // 跨页面或页内显式导航指令（navigate_to_page）
  if (effect.kind === 'navigate') {
    const destTab = effect.dashboardTab || target
    if (destTab === 'overview') {
      await switchTabForCopilot('overview')
      await loadStats()
      finishCopilotHud(effect.label || '已切换到概览页')
      return
    }
    if (destTab === 'gateway' || GATEWAY_TABS.includes(destTab)) {
      const tab = destTab === 'gateway' ? lastGatewayTab() : destTab
      if (!(await switchTabForCopilot(tab))) return false
      await nextTick()
      await gatewayPanelRef.value?.refreshSection?.(tab.slice(GATEWAY_TAB_PREFIX.length))
      finishCopilotHud('已打开模型网关页面')
      return true
    }
    if (destTab === 'knowledge' || destTab === 'knowledge-dify') {
      if (destTab === 'knowledge-dify') difyNavVisible.value = true
      await switchTabForCopilot(destTab)
      if (effect.kbId) {
        await kbPanelOf(destTab)?.applyAssistantUiEffect?.({
          kind: 'focus_kb_tab',
          target: 'knowledge',
          kbId: effect.kbId,
          subTab: effect.subTab || 'documents',
          keyword: effect.keyword,
          label: effect.label
        })
        return
      }
      if (effect.keyword) {
        await kbPanelOf(destTab)?.applyAssistantUiEffect?.({ kind: 'search', target: 'knowledge', keyword: effect.keyword, label: effect.label })
        return
      }
      await kbPanelOf(destTab)?.resetToList?.(true)
      finishCopilotHud(effect.label || '已打开知识库列表')
      return
    }
    if (['agents', 'templates', 'skills', 'tools', 'users', 'roles', 'assistant-eval', 'security'].includes(destTab)) {
      const follow = effect.keyword
        ? { kind: 'search', target: destTab, keyword: effect.keyword, subTab: effect.subTab, label: effect.label }
        : (effect.subTab
          ? { kind: 'focus', target: destTab, subTab: effect.subTab, label: effect.label }
          : null)
      if (follow) {
        await handleAssistantUiEffect(follow)
        return
      }
      if (await switchTabForCopilot(destTab)) {
        triggerTabRefresh(destTab)
        finishCopilotHud(effect.label || '已切换页面')
      }
      return
    }
  }

  // 在智能体列表页通过 AI 助手修改某智能体提示词/参数/知识库时，也自动刷新卡片并闪烁定位
  if (target === 'agent_debug' && currentTab.value === 'agents' && effect.agentId) {
    await loadAgents()
    await nextTick()
    spotlightAgentResult(effect.agentId)
    finishCopilotHud(effect.label || '已同步智能体变更')
    return
  }

  if (effect.kind === 'console_form' && target === 'overview') {
    const range = effect.formData?.range
    if (!['today', '7days', '30days'].includes(range)) return false
    await switchTabForCopilot('overview')
    timeRange.value = range
    await loadStats()
    finishCopilotHud('已更新概览时间范围')
    return true
  }
  if (effect.kind === 'console_form' && target === 'roles') {
    if (!(await switchTabForCopilot('roles'))) return false
    await rolesPanelRef.value?.loadRoles?.()
    finishCopilotHud('已打开角色权限矩阵')
    return true
  }
  if (effect.kind === 'console_form' && target === 'assistant-eval') {
    if (!(await switchTabForCopilot('assistant-eval'))) return false
    return evalPanelRef.value?.applyAssistantUiEffect?.(effect)
  }
  if (target === 'agents' && effect.kind === 'console_form') return prepareAgentForm(effect)

  if (target === 'agents') {
    await switchTabForCopilot('agents')
    if (effect.kind === 'search' || effect.kind === 'focus_agent') {
      category.value = '全部'
      page.value = 1
      statusFilter.value = effect.status || ''
      scopeFilter.value = (effect.scope === 'mine' || effect.scope === 'system') ? effect.scope : 'all'
      spotlightElement('.search-box-wrapper', { durationMs: 1800, scroll: false, variant: 'pulse' })
      if (effect.keyword) {
        animateTextInput('dashboard-agent-search', (val) => { keyword.value = val }, effect.keyword, {
          durationMs: 420,
          async onDone() {
            await loadAgents()
            await nextTick()
            spotlightAgentResult(effect.agentId)
            finishCopilotHud(`已定位搜索「${effect.keyword}」的结果`)
          }
        })
      } else {
        keyword.value = ''
        await loadAgents()
        await nextTick()
        spotlightAgentResult(effect.agentId)
        finishCopilotHud(effect.status ? '已按状态筛选智能体列表' : '已刷新智能体列表')
      }
      return
    }
    if (effect.kind === 'resource_created') {
      const id = effect.resourceId
      const result = id ? await http.get('/api/agents/' + encodeURIComponent(id)) : null
      if (!result?.success || result.data?.id !== id || !dashboardActive || currentTab.value !== 'agents') {
        showCopilotHud('智能体已创建，暂未加载到对应记录', 'error', 3800)
        return false
      }
      await focusSavedAgent(result.data)
      loadStats()
      finishCopilotHud('已创建并定位智能体')
      return true
    }
    if (effect.kind === 'agent_status_updated' && effect.agentId) {
      const cardEl = document.querySelector(`[data-agent-id="${CSS.escape(String(effect.agentId))}"]`)
      if (cardEl) {
        spotlightElement(cardEl, { durationMs: 1400, variant: 'pulse' })
        await pressElement(cardEl.querySelector('.fa-power-off')?.closest('button'), 380)
      }
    } else if (effect.kind === 'resource_deleted' && effect.resourceId) {
      const cardEl = document.querySelector(`[data-agent-id="${CSS.escape(String(effect.resourceId))}"]`)
      if (cardEl) {
        spotlightElement(cardEl, { durationMs: 1200, variant: 'pulse' })
        await sleep(420)
      }
    }
    await Promise.all([loadAgents(), loadStats()])
    await nextTick()
    spotlightAgentResult(effect.resourceId || effect.agentId)
    finishCopilotHud(effect.label || '智能体列表已同步更新')
    return
  }

  if (target === 'knowledge' || target === 'knowledge-dify') {
    let kbTab = target === 'knowledge-dify' || currentTab.value === 'knowledge-dify' ? 'knowledge-dify' : 'knowledge'
    let kb = null
    if (effect.kbId && effect.kind !== 'resource_deleted') {
      const response = await http.get('/api/knowledge-bases/' + encodeURIComponent(effect.kbId))
      if (!response?.success || !response.data) {
        showToast('找不到目标知识库或无权查看', 'error')
        return false
      }
      kb = response.data
    }
    const provider = kb?.provider || effect.formData?.provider
    if (provider) kbTab = provider === 'DIFY' ? 'knowledge-dify' : 'knowledge'
    if (kbTab === 'knowledge-dify') difyNavVisible.value = true
    await switchTabForCopilot(kbTab)
    await nextTick()
    return kbPanelOf(kbTab)?.applyAssistantUiEffect?.({ ...effect, knowledgeBase: kb })
  }

  if (target === 'templates') {
    if (isViewer.value && effect.kind === 'console_form' && effect.operation !== 'template_focus') return false
    await switchTabForCopilot('templates')
    return templatesPanelRef.value?.applyAssistantUiEffect?.(effect)
  }

  if (target === 'skills') {
    await switchTabForCopilot('skills')
    return skillsPanelRef.value?.applyAssistantUiEffect?.(effect)
  }

  if (target === 'tools') {
    await switchTabForCopilot('tools')
    return toolsPanelRef.value?.applyAssistantUiEffect?.(effect)
  }

  if (target === 'users') {
    if (!(await switchTabForCopilot('users'))) return
    return usersPanelRef.value?.applyAssistantUiEffect?.(effect)
  }

  if (target === 'security') {
    await switchTabForCopilot('security')
    return securityPanelRef.value?.applyAssistantUiEffect?.(effect)
  }

  if (target === 'gateway') {
    const tab = GATEWAY_TABS.includes(effect.dashboardTab) ? effect.dashboardTab
      : isGatewayTab.value ? currentTab.value : lastGatewayTab()
    if (!(await switchTabForCopilot(tab))) return false
    await nextTick()
    if (effect.kind === 'console_form') return gatewayPanelRef.value?.applyAssistantUiEffect?.(effect)
    await gatewayPanelRef.value?.refreshSection?.(tab.slice(GATEWAY_TAB_PREFIX.length))
    finishCopilotHud('已刷新对应的模型网关页面')
    return true
  }
}

onMounted(() => {
  dashboardActive = true
  stopAssistantUiBridge = onAssistantUiEffect(handleAssistantUiEffect)
  http.get('/api/auth/me').then(res => {
    if (res.success && res.data) {
      user.value = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
      if (superAdminOnlyTabs.includes(currentTab.value) && !isSuperAdmin.value) {
        currentTab.value = 'overview'
      }
    }
  }).catch(() => {})

  loadDifyNavVisibility()
  enterDashboard()
  nextTick(() => applyPendingUiEffects((e) => e.target && e.target !== 'agent_debug', handleAssistantUiEffect))
})

onUnmounted(() => {
  dashboardActive = false
  if (stopAssistantUiBridge) {
    stopAssistantUiBridge()
    stopAssistantUiBridge = null
  }
})

const skipNextActivate = ref(true)
onActivated(() => {
  dashboardActive = true
  if (skipNextActivate.value) {
    skipNextActivate.value = false
    return
  }
  setAssistantPage(currentTab.value)
  if (currentTab.value === 'agents') {
    loadStats()
    loadAgents()
    // 从调试页发布回来时通道选择可能变了，通道状态也可能在模型网关里改过
    loadGatewayRoute()
  } else if (currentTab.value === 'tools') {
    toolsPanelRef.value?.loadTools?.()
  }
  nextTick(() => applyPendingUiEffects((e) => e.target && e.target !== 'agent_debug', handleAssistantUiEffect))
})

onDeactivated(() => {
  dashboardActive = false
})
</script>
