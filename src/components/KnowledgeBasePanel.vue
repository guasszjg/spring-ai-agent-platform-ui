<template>
  <div class="kb-panel">
    <!-- 1. 知识库列表视图 -->
    <div v-if="currentView === 'list'" class="kb-list-view">
      <!-- 头部 Hero 工具条 -->
      <div class="kb-hero-toolbar">
        <div>
          <h2 class="kb-page-title">{{ pageTitle }}</h2>
        </div>
        <div class="kb-hero-actions">
          <button v-if="isDifyPage && canSyncDify" class="btn-secondary kb-sync-btn" :disabled="syncing || !difyEngineReady" :title="difyEngineReady ? '从 Dify 导入或同步已有知识库' : difyUnavailableReason" @click="syncFromDify">
            <i class="fa-solid fa-rotate" :class="{ 'fa-spin': syncing }"></i>
            <span>{{ syncing ? '正在从 Dify 同步...' : '从 Dify 一键同步' }}</span>
          </button>
          <button class="btn-create-agent" :disabled="isDifyPage && !difyEngineReady" :title="isDifyPage && !difyEngineReady ? difyUnavailableReason : ''" @click="openCreateKb">
            <i class="fa-solid fa-plus"></i>
            <span>新建知识库</span>
          </button>
        </div>
      </div>

      <section class="stats-grid kb-stats-grid">
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">知识库</span>
            <span class="stat-value">{{ totalKbCount }}</span>
          </div>
          <div class="stat-icon-wrapper icon-blue"><i class="fa-solid fa-book-bookmark"></i></div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">入库文档</span>
            <span class="stat-value">{{ totalDocCount }}</span>
          </div>
          <div class="stat-icon-wrapper icon-purple"><i class="fa-solid fa-file-lines"></i></div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">FAQ 问答</span>
            <span class="stat-value">{{ totalFaqCount }}</span>
          </div>
          <div class="stat-icon-wrapper icon-emerald"><i class="fa-solid fa-comments"></i></div>
        </div>
        <div v-if="!isDifyPage" class="stat-card">
          <div class="stat-info">
            <span class="stat-label">向量模型</span>
            <span class="stat-value kb-engine-status" :class="{ offline: !activeEmbedding.configured }">
              {{ activeEmbedding.configured ? '已激活' : '未配置' }}
            </span>
            <span class="stat-desc kb-engine-host" :title="activeEmbedding.modelName">{{ activeEmbedding.configured ? activeEmbedding.modelName : '在模型网关中激活后可用' }}</span>
          </div>
          <div class="stat-icon-wrapper icon-amber"><i class="fa-solid fa-cube"></i></div>
        </div>
        <div v-else class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Dify 引擎</span>
            <span class="stat-value kb-engine-status" :class="{ offline: !difyEngineReady }">
              {{ difyEngineReady ? '在线' : (difyEngineConfigured ? '未就绪' : '未接入') }}
            </span>
            <span class="stat-desc kb-engine-host" :title="difyEngineHost">{{ difyEngineHost }}</span>
          </div>
          <div class="stat-icon-wrapper icon-amber"><i class="fa-solid fa-link"></i></div>
        </div>
      </section>

      <section class="toolbar-section kb-toolbar">
        <div class="kb-toolbar-left">
          <div class="kb-scope-group">
            <button
              type="button"
              class="btn-kb-scope-pill"
              :class="{ active: scopeFilter === 'all' }"
              title="查看全部可见知识库（系统公共 + 我的专属）"
              @click="scopeFilter = 'all'"
            >
              <i class="fa-solid fa-layer-group"></i>
              <span>全部知识库</span>
              <span class="kb-scope-count">{{ allKbCount }}</span>
            </button>
            <button
              type="button"
              class="btn-kb-scope-pill"
              :class="{ active: scopeFilter === 'mine' }"
              title="仅筛选由我创建的专属私有知识库"
              @click="scopeFilter = 'mine'"
            >
              <i class="fa-solid fa-user-pen"></i>
              <span>我的创建</span>
              <span class="kb-scope-count">{{ myKbCount }}</span>
            </button>
            <button
              type="button"
              class="btn-kb-scope-pill"
              :class="{ active: scopeFilter === 'system' }"
              title="仅筛选平台内置的标准公共知识库"
              @click="scopeFilter = 'system'"
            >
              <i class="fa-solid fa-building-shield"></i>
              <span>公共知识库</span>
              <span class="kb-scope-count">{{ systemKbCount }}</span>
            </button>
          </div>
        </div>

          <div class="kb-toolbar-right">
          <div class="search-box-wrapper kb-search-box">
            <i class="fa-solid fa-magnifying-glass search-icon"></i>
            <input
              v-model="searchKeyword"
              class="search-input"
              type="search"
              autocomplete="off"
              placeholder="搜索知识库名称、描述或账号..."
              @input="debounceSearch"
            >
            <button
              v-if="searchKeyword"
              type="button"
              class="btn-clear-search"
              title="清空搜索"
              @click="searchKeyword = ''; loadKnowledgeBases()"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="view-mode-group">
            <button
              type="button"
              class="btn-view-mode"
              :class="{ active: viewLayout === 'card' }"
              title="卡片网格"
              @click="viewLayout = 'card'"
            >
              <i class="fa-solid fa-table-cells-large"></i>
            </button>
            <button
              type="button"
              class="btn-view-mode"
              :class="{ active: viewLayout === 'table' }"
              title="列表展示"
              @click="viewLayout = 'table'"
            >
              <i class="fa-solid fa-list-ul"></i>
            </button>
          </div>
          <button
            type="button"
            class="btn-refresh"
            :disabled="loadingKb"
            title="刷新知识库列表"
            @click="loadKnowledgeBases"
          >
            <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loadingKb }"></i>
          </button>
        </div>
      </section>

      <!-- 卡片网格展示 -->
      <div v-if="loadingKb" class="kb-loading-state">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <span>正在加载知识库资产...</span>
      </div>

      <div v-else-if="displayKbList.length === 0" class="kb-empty-state">
        <div class="empty-icon-wrap"><i class="fa-solid fa-book-open"></i></div>
        <h3>{{ scopeFilter === 'mine' ? '暂无我创建的私有知识库' : (scopeFilter === 'system' ? '暂无系统公共知识库' : (searchKeyword ? '未找到符合条件的知识库' : '暂无知识库资产')) }}</h3>
        <p>{{ scopeFilter === 'mine' ? '您可以点击上方「新建知识库」创建您的专属企业资料库。' : (searchKeyword ? '尝试更换检索词或清空筛选条件。' : (isDifyPage ? (difyEngineReady ? '新建的知识库会同步创建到 Dify，也可以从 Dify 一键同步已有知识库。' : difyUnavailableReason) : '您可以点击上方「新建知识库」创建您的专属企业资料库。')) }}</p>
        <div class="empty-actions">
          <button v-if="searchKeyword || scopeFilter !== 'all'" class="btn-secondary" @click="resetToList(true)">
            <i class="fa-solid fa-filter-circle-xmark"></i><span>清空筛选条件并查看全部</span>
          </button>
          <button class="btn-create-agent" :disabled="isDifyPage && !difyEngineReady" @click="openCreateKb">
            <i class="fa-solid fa-plus"></i><span>立即创建知识库</span>
          </button>
          <button v-if="isDifyPage && canSyncDify" class="btn-secondary" :disabled="syncing || !difyEngineReady" @click="syncFromDify">
            <i class="fa-solid fa-rotate" :class="{ 'fa-spin': syncing }"></i><span>从 Dify 导入已有数据</span>
          </button>
        </div>
      </div>

      <!-- 卡片视图 -->
      <div v-else-if="viewLayout === 'card'" class="kb-grid">
        <div
          v-for="kb in displayKbList"
          :key="kb.id"
          class="kb-card"
          @click="openKbDetail(kb)"
        >
          <div class="kb-card-header">
            <KbAvatar :name="kb.name" :external="kb.provider !== 'SPRING_AI'" :size="40" />
            <div class="kb-card-title-group">
              <h3 class="kb-card-name" :title="kb.name">{{ kb.name }}</h3>
              <div class="kb-card-badges">
                <span v-if="kb.isSystem" class="provider-badge" style="background: rgba(99, 102, 241, 0.15); border: 1px solid rgba(99, 102, 241, 0.3);">
                  <i class="fa-solid fa-earth-americas"></i> 公共
                </span>
                <span v-else class="provider-badge" :style="isOwnKb(kb)
                  ? 'background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3);'
                  : 'background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3);'">
                  <i class="fa-solid fa-user"></i> {{ accountLabel(kb) }}
                </span>
                <span v-if="kb.provider === 'SPRING_AI'" class="provider-badge spring-ai">
                  <i class="fa-solid fa-brain"></i> 内置引擎
                </span>
                <span v-else class="provider-badge dify">
                  <i class="fa-solid fa-link"></i> Dify 引擎
                </span>
                <span class="search-method-badge" :class="kb.searchMethod || 'hybrid_search'">
                  <i :class="getSearchMethodIcon(kb.searchMethod)"></i> {{ getSearchMethodLabel(kb.searchMethod, kb) }}
                </span>
                <span class="model-badge" title="Embedding 向量模型">
                  <i class="fa-solid fa-cube"></i> {{ getEmbeddingModelLabel(kb) }}
                </span>
              </div>
            </div>
          </div>

          <p class="kb-card-desc" :title="kb.description || '暂无业务描述'">
            {{ kb.description || '暂无业务描述，点击进入可上传文档并维护企业问答对。' }}
          </p>

          <div class="kb-card-stats">
            <div class="kb-metric">
              <span class="metric-label"><i class="fa-solid fa-file-lines"></i> 文档数</span>
              <span class="metric-value">{{ kb.documentCount || 0 }} 篇</span>
            </div>
            <div class="kb-metric">
              <span class="metric-label"><i class="fa-solid fa-comments"></i> 问答 FAQ</span>
              <span class="metric-value">{{ kb.faqCount || 0 }} 条</span>
            </div>
            <div class="kb-metric">
              <span class="metric-label"><i class="fa-solid fa-font"></i> 字符量</span>
              <span class="metric-value">{{ formatWordCount(kb.wordCount) }}</span>
            </div>
          </div>

          <div class="kb-card-footer" @click.stop>
            <span class="kb-updated-at"><i class="fa-regular fa-clock"></i> 更新于 {{ formatTime(kb.updatedAt) }}</span>
            <div class="agent-actions" style="justify-content: flex-end; flex-wrap: nowrap;">
              <button
                type="button"
                class="btn-card-action btn-chat-primary"
                :title="canManageKb(kb) ? '进入管理知识库文档与问答' : '查看知识库文档与问答'"
                @click="openKbDetail(kb)"
              >
                <i :class="canManageKb(kb) ? 'fa-solid fa-arrow-right-to-bracket' : 'fa-solid fa-eye'"></i>
                <span>{{ canManageKb(kb) ? '进入管理' : '查看内容' }}</span>
              </button>
              <button
                v-if="canManageKb(kb)"
                type="button"
                class="btn-card-action btn-action-icon"
                title="编辑知识库信息"
                @click="openEditKb(kb)"
              >
                <i class="fa-regular fa-pen-to-square"></i>
              </button>
              <button
                v-if="canManageKb(kb)"
                type="button"
                class="btn-card-action btn-action-icon btn-action-danger"
                title="删除知识库"
                @click="confirmDeleteKb(kb)"
              >
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 表格视图 -->
      <div v-else class="table-view-card kb-table-wrap">
        <table class="agent-table kb-agent-table">
          <thead>
            <tr>
              <th class="col-kb-name">知识库名称与描述</th>
              <th class="col-kb-owner">所属账号</th>
              <th class="col-kb-provider">引擎提供方</th>
              <th class="col-kb-retrieval">检索模式与向量模型</th>
              <th class="col-kb-docs" style="text-align: center;">文档数</th>
              <th class="col-kb-faqs" style="text-align: center;">问答 FAQ</th>
              <th class="col-kb-words" style="text-align: center;">预估字符</th>
              <th class="col-kb-time">更新时间</th>
              <th class="col-kb-actions" style="text-align: right;">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="kb in displayKbList" :key="kb.id" class="table-row-hover" @click="openKbDetail(kb)">
              <td class="col-kb-name">
                <div class="kb-table-title-cell">
                  <KbAvatar :name="kb.name" :external="kb.provider !== 'SPRING_AI'" :size="34" />
                  <div class="kb-table-info">
                    <div class="kb-table-name-row">
                      <span class="kb-table-name" :title="kb.name">{{ kb.name }}</span>
                      <span v-if="kb.isSystem" class="kb-pill-badge system">
                        <i class="fa-solid fa-earth-americas"></i> 公共
                      </span>
                      <span v-else class="kb-pill-badge" :class="isOwnKb(kb) ? 'mine' : 'other'" :title="accountLabel(kb)">
                        <i class="fa-solid fa-user"></i> {{ accountLabel(kb) }}
                      </span>
                    </div>
                    <div class="kb-table-desc" :title="kb.description || '暂无业务描述'">
                      {{ kb.description || '暂无业务描述，点击进入可上传文档与维护问答对。' }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="col-kb-owner">
                <span class="kb-cell-text" :title="kb.isSystem ? '系统公共' : accountLabel(kb)">
                  <i :class="kb.isSystem ? 'fa-solid fa-earth-americas' : 'fa-solid fa-user'" style="font-size: 11px; opacity: 0.7; margin-right: 4px;"></i>
                  <span>{{ kb.isSystem ? '系统公共' : accountLabel(kb) }}</span>
                </span>
              </td>
              <td class="col-kb-provider">
                <span v-if="kb.provider === 'SPRING_AI'" class="provider-badge spring-ai">
                  <i class="fa-solid fa-brain"></i> 内置引擎
                </span>
                <span v-else class="provider-badge dify">
                  <i class="fa-solid fa-link"></i> Dify 引擎
                </span>
              </td>
              <td class="col-kb-retrieval">
                <div class="kb-retrieval-cell">
                  <span class="search-method-badge" :class="kb.searchMethod || 'hybrid_search'">
                    <i :class="getSearchMethodIcon(kb.searchMethod)"></i> {{ getSearchMethodLabel(kb.searchMethod, kb) }}
                  </span>
                  <span class="model-badge-sub" :title="getEmbeddingModelLabel(kb)">
                    <i class="fa-solid fa-cube"></i>
                    <span class="kb-model-truncate">{{ getEmbeddingModelLabel(kb) }}</span>
                  </span>
                </div>
              </td>
              <td class="col-kb-docs" style="text-align: center;">
                <span class="kb-stat-pill blue">{{ kb.documentCount || 0 }} 篇</span>
              </td>
              <td class="col-kb-faqs" style="text-align: center;">
                <span class="kb-stat-pill emerald">{{ kb.faqCount || 0 }} 条</span>
              </td>
              <td class="col-kb-words" style="text-align: center;">
                <span class="kb-stat-pill purple">{{ formatWordCount(kb.wordCount) }}</span>
              </td>
              <td class="col-kb-time">
                <span class="kb-time-label" :title="kb.updatedAt">
                  <i class="fa-regular fa-clock" style="font-size: 11px; opacity: 0.65; margin-right: 4px;"></i>
                  {{ formatTime(kb.updatedAt) }}
                </span>
              </td>
              <td class="col-kb-actions" style="text-align: right; white-space: nowrap;" @click.stop>
                <div class="agent-actions" style="justify-content: flex-end; flex-wrap: nowrap; gap: 6px;">
                  <button
                    type="button"
                    class="btn-card-action btn-chat-primary"
                    :title="canManageKb(kb) ? '进入管理知识库' : '查看知识库'"
                    @click="openKbDetail(kb)"
                  >
                    <i :class="canManageKb(kb) ? 'fa-solid fa-arrow-right-to-bracket' : 'fa-solid fa-eye'"></i>
                    <span>{{ canManageKb(kb) ? '进入管理' : '查看内容' }}</span>
                  </button>
                  <button
                    v-if="canManageKb(kb)"
                    type="button"
                    class="btn-card-action btn-action-icon"
                    title="编辑知识库信息"
                    @click="openEditKb(kb)"
                  >
                    <i class="fa-regular fa-pen-to-square"></i>
                  </button>
                  <button
                    v-if="canManageKb(kb)"
                    type="button"
                    class="btn-card-action btn-action-icon btn-action-danger"
                    title="删除知识库"
                    @click="confirmDeleteKb(kb)"
                  >
                    <i class="fa-regular fa-trash-can"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页控制 -->
      <section v-if="totalKbCount > 0" class="pagination-container">
        <div class="page-summary">
          共 {{ totalKbCount }} 个知识库 · 第 {{ kbPage }} / {{ kbTotalPages }} 页
          <select
            v-model.number="kbPageSize"
            class="status-select"
            style="margin-left: 12px; padding: 4px 8px; font-size: 12px;"
            @change="onKbPageSizeChange"
          >
            <option :value="6">6 条/页</option>
            <option :value="12">12 条/页</option>
            <option :value="24">24 条/页</option>
          </select>
        </div>
        <div class="pagination-controls">
          <button
            type="button"
            class="btn-page"
            :disabled="kbPage <= 1"
            title="上一页"
            @click="changeKbPage(-1)"
          >
            <i class="fa-solid fa-chevron-left"></i>
          </button>
          <button
            v-for="n in kbTotalPages"
            :key="n"
            type="button"
            class="btn-page"
            :class="{ active: n === kbPage }"
            @click="goToKbPage(n)"
          >
            {{ n }}
          </button>
          <button
            type="button"
            class="btn-page"
            :disabled="kbPage >= kbTotalPages"
            title="下一页"
            @click="changeKbPage(1)"
          >
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </section>
    </div>

    <!-- 2. 知识库详情与文档/FAQ管理视图 -->
    <div v-else class="kb-detail-view">
      <!-- 顶部返回导航与知识库信息 -->
      <div class="kb-detail-header">
        <button class="btn-secondary kb-back-btn" @click="backToList">
          <i class="fa-solid fa-arrow-left"></i> <span>返回知识库列表</span>
        </button>

        <div class="kb-detail-hero">
          <KbAvatar :name="selectedKb?.name" :external="selectedKb?.provider !== 'SPRING_AI'" :size="44" />
          <div class="kb-detail-meta">
            <div class="kb-title-row">
              <h2>{{ selectedKb?.name }}</h2>
              <span v-if="selectedKb?.provider === 'SPRING_AI'" class="provider-badge spring-ai"><i class="fa-solid fa-brain"></i> 内置引擎</span>
              <span v-else class="provider-badge dify"><i class="fa-solid fa-link"></i> Dify: {{ selectedKb?.externalDatasetId ? selectedKb.externalDatasetId.substring(0, 14) + '...' : '未绑定' }}</span>
              <span class="search-method-badge" :class="selectedKb?.searchMethod || 'hybrid_search'">
                <i :class="getSearchMethodIcon(selectedKb?.searchMethod)"></i> {{ getSearchMethodLabel(selectedKb?.searchMethod, selectedKb) }} (Top {{ selectedKb?.topK || 3 }})
              </span>
              <span class="model-badge" title="知识库索引使用的 Embedding 模型">
                <i class="fa-solid fa-cube"></i> {{ getEmbeddingModelLabel(selectedKb) }}
              </span>
              <span v-if="selectedKb?.rerankEnabled && selectedKb?.rerankMode === 'reranking_model'" class="indexing-badge" title="使用 Rerank 模型排序">
                <i class="fa-solid fa-arrows-spin"></i> Rerank 开启
              </span>
            </div>
            <p class="kb-desc-text">{{ selectedKb?.description || '暂无业务描述' }}</p>
          </div>
          <div class="kb-detail-top-actions">
            <button
              v-if="canManageKb(selectedKb) && selectedKb?.provider === 'SPRING_AI'"
              class="btn-secondary"
              :disabled="rebuildRunning"
              :title="rebuildRunning ? '正在后台重建，可以离开页面' : '重新解析文件文档，并为文档和 FAQ 重新生成向量'"
              @click="startRebuildIndex"
            >
              <i :class="rebuildRunning ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-rotate'"></i>
              <span>{{ rebuildRunning ? `重建中 ${rebuildStatus.done}/${rebuildStatus.total}` : '重建索引' }}</span>
            </button>
            <button
              v-if="selectedKb?.provider === 'SPRING_AI' && !isDifyPage"
              class="btn-secondary"
              title="纯文字 / 图文关联：文档里的图片随回答返回"
              @click="figureSettingsOpen = true"
            >
              <i class="fa-regular fa-images"></i>
              <span>图文设置</span>
              <span v-if="selectedKb?.contentMode === 'TEXT_IMAGE'" class="kb-figure-on">已开启</span>
            </button>
            <button v-if="canManageKb(selectedKb) && !selectedKb?.isSystem" class="btn-secondary" title="授权其他成员使用或查看这个知识库" @click="grantDialogOpen = true">
              <i class="fa-solid fa-user-shield"></i> <span>授权</span>
            </button>
            <button v-if="canManageKb(selectedKb)" class="btn-secondary" title="编辑知识库信息" @click="openEditKb(selectedKb)">
              <i class="fa-solid fa-pen-to-square"></i> <span>编辑信息</span>
            </button>
          </div>
        </div>

        <!-- 只读权限提示条 -->
        <div v-if="!canManageKb(selectedKb)" style="margin: 14px 0 0 0; padding: 10px 16px; background: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.25); border-radius: 8px; font-size: 13px; display: flex; align-items: center; gap: 8px;">
          <i class="fa-solid fa-shield-halved"></i>
          <span>您当前仅具备该知识库的只读使用权限（归属于: {{ selectedKb?.isSystem ? '系统公共' : (selectedKb?.ownerUsername || '其他开发者') }}），无法新增或修改文档与问答。</span>
        </div>
      </div>

      <!-- 内部子 Tab 切换（文档库 vs 问答FAQ vs 召回测试） -->
      <div class="kb-subtabs-bar">
        <button
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'documents' }"
          @click="activeSubTab = 'documents'"
        >
          <i class="fa-solid fa-folder-open"></i>
          <span>文件文档库 ({{ selectedKb?.documentCount || 0 }})</span>
        </button>
        <button
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'faqs' }"
          @click="activeSubTab = 'faqs'"
        >
          <i class="fa-solid fa-comments-question-check"></i>
          <span>业务问答与 FAQ ({{ selectedKb?.faqCount || 0 }})</span>
        </button>
        <button
          v-if="selectedKb?.provider === 'SPRING_AI' && !isDifyPage"
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'images' }"
          title="直接上传图片，每张图是一条独立知识"
          @click="activeSubTab = 'images'"
        >
          <i class="fa-regular fa-images"></i>
          <span>图片库</span>
        </button>
        <button
          v-if="selectedKb?.provider === 'SPRING_AI' && !isDifyPage"
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'entities' }"
          title="文档里固定格式的记录整理成的条目，用于「有哪些」「多少家」这类问题"
          @click="activeSubTab = 'entities'"
        >
          <i class="fa-solid fa-table-list"></i>
          <span>结构化条目</span>
        </button>
        <button
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'retrieval-test' }"
          @click="openRetrievalTestTab"
        >
          <i class="fa-solid fa-crosshairs"></i>
          <span>召回测试与调试</span>
        </button>
        <button
          v-if="!isDifyPage"
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'qa-review' }"
          @click="activeSubTab = 'qa-review'"
        >
          <i class="fa-solid fa-list-check"></i>
          <span>问答对审核</span>
          <span v-if="qaPendingCount > 0" class="qa-pending-badge">{{ qaPendingCount }}</span>
        </button>
        <button
          v-if="!isDifyPage"
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'alias-review' }"
          @click="activeSubTab = 'alias-review'"
        >
          <i class="fa-solid fa-wand-magic-sparkles"></i>
          <span>知识审核</span>
          <span v-if="aliasPendingCount + indexPendingCount + correctionPendingCount > 0" class="qa-pending-badge">{{ aliasPendingCount + indexPendingCount + correctionPendingCount }}</span>
        </button>
        <button
          v-if="!isDifyPage"
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'evaluation' }"
          @click="activeSubTab = 'evaluation'"
        >
          <i class="fa-solid fa-clipboard-check"></i>
          <span>检索评测</span>
        </button>
        <button
          v-if="!isDifyPage"
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'ops' }"
          @click="activeSubTab = 'ops'"
        >
          <i class="fa-solid fa-chart-line"></i>
          <span>运营分析</span>
        </button>
        <button
          v-if="!isDifyPage"
          class="kb-subtab-btn"
          :class="{ active: activeSubTab === 'cost-governance' }"
          @click="openCostGovernanceTab"
        >
          <i class="fa-solid fa-chart-line"></i>
          <span>成本看板与治理</span>
          <span class="badge-subtab-p3">P3</span>
        </button>
      </div>

      <KnowledgeFigureSettings
        :open="figureSettingsOpen"
        @started="loadFigureSummary"
        :kb-id="selectedKb?.id || ''"
        :can-manage="canManageKb(selectedKb)"
        :is-super-admin="isSuperAdmin"
        @close="figureSettingsOpen = false; loadFigureSummary()"
        @saved="onFigureSettingsSaved"
      />

      <!-- TAB 1: 文件文档库 -->
      <KnowledgeDocumentDetail
        v-if="activeSubTab === 'documents' && docDetailId"
        :kb-id="selectedKb.id"
        :doc-id="docDetailId"
        @back="closeDocDetail"
        @changed="loadDocuments"
        @qa-changed="loadQaPendingCount"
        @open-review="activeSubTab = 'qa-review'"
        @index-started="loadIndexPendingCount"
      />
      <div v-show="activeSubTab === 'documents' && !docDetailId" class="kb-tab-content">
        <!-- 上传区域 -->
        <div v-if="canManageKb(selectedKb)" class="kb-upload-card">
          <div class="upload-guide-header">
            <div>
              <h4 class="upload-guide-title"><i class="fa-solid fa-cloud-arrow-up text-blue"></i> 上传文档入库</h4>
              <p class="upload-guide-sub">
                支持 <strong>MARKDOWN、PDF、VTT、PROPERTIES、CSV、HTML、HTM、XLSX、XLS、MDX、DOCX、TXT、MD</strong><template v-if="selectedKb?.provider === 'SPRING_AI'">、<strong>PPTX</strong>，以及 Markdown / HTML 和图片打成的 <strong>ZIP</strong> 包</template> 等格式；单批最多 <strong>5</strong> 个文件，单个文件不超过 <strong>{{ selectedKb?.provider === 'SPRING_AI' ? 50 : 15 }} MB</strong>。
              </p>
            </div>
            <div class="upload-steps-indicator">
              <span class="step-badge active"><i class="fa-solid fa-1"></i> 选择文件</span>
              <span class="step-arrow">→</span>
              <span class="step-badge active"><i class="fa-solid fa-2"></i> {{ isDifyPage ? 'Dify 自动清洗与切片' : '解析与分块（可预览）' }}</span>
              <span class="step-arrow">→</span>
              <span class="step-badge active"><i class="fa-solid fa-3"></i> 向量构建就绪</span>
            </div>
          </div>

          <!-- 拖拽上传框 -->
          <div
            class="kb-dropzone"
            tabindex="0"
            role="button"
            aria-label="选择要上传的文档"
            @keydown.enter.prevent="triggerFileInput"
            @keydown.space.prevent="triggerFileInput"
            :class="{ dragging: isDragging }"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleFileDrop"
            @click="triggerFileInput"
          >
            <input
              ref="fileInputRef"
              type="file"
              multiple
              :accept="selectedKb?.provider === 'SPRING_AI' ? '.markdown,.pdf,.vtt,.properties,.csv,.html,.htm,.xlsx,.xls,.mdx,.docx,.pptx,.zip,.txt,.md' : '.markdown,.pdf,.vtt,.properties,.csv,.html,.htm,.xlsx,.xls,.mdx,.docx,.txt,.md'"
              style="display: none;"
              @change="handleFileSelect"
            >
            <div class="dropzone-inner">
              <div class="dropzone-icon">
                <i :class="uploading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-file-circle-plus'"></i>
              </div>
              <div class="dropzone-text">
                <div class="dropzone-primary">
                  <template v-if="uploading">
                    {{ uploadTransferPercent < 100
                      ? `正在上传文件… ${uploadTransferPercent}%`
                      : (isDifyPage ? '文件已传完，等待 Dify 接收…' : '文件已传完，正在提交后台解析与建索引…') }}
                  </template>
                  <template v-else>拖拽文档到此处，或点击浏览本地文件</template>
                </div>
                <div v-if="uploading" class="upload-transfer-bar" role="progressbar" :aria-valuenow="uploadTransferPercent" aria-valuemin="0" aria-valuemax="100">
                  <span :style="{ width: Math.max(4, uploadTransferPercent) + '%' }"></span>
                </div>
                <div class="dropzone-hint">
                  {{ isDifyPage ? '上传后由 Dify 处理和索引文档' : '上传后自动转入后台解析、切片并建立向量索引，可在下方查看实时百分比进度' }}
                </div>
              </div>
            </div>
          </div>

          <!-- 待上传文件队列展示 (如有) -->
          <div v-if="pendingFiles.length > 0" class="pending-upload-list">
            <div class="pending-list-header">
              <span>待上传队列 ({{ pendingFiles.length }}/5):</span>
              <button class="btn-text-danger" @click="pendingFiles = []">清空</button>
            </div>
            <div class="pending-tags-row">
              <span v-for="(f, i) in pendingFiles" :key="i" class="pending-file-pill">
                <i class="fa-solid fa-paperclip"></i>
                <span class="pending-filename">{{ f.name }}</span>
                <span class="pending-filesize">({{ formatFileSize(f.size) }})</span>
                <button type="button" class="btn-remove-pending" @click.stop="removePendingFile(i)">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </span>
            </div>
            <div v-if="!isDifyPage" class="chunk-settings-box">
              <div class="chunk-settings-head">
                <span class="chunk-settings-title">分块设置</span>
                <label class="chunk-radio"><input v-model="chunkForm.custom" type="radio" :value="false"> 默认</label>
                <label class="chunk-radio"><input v-model="chunkForm.custom" type="radio" :value="true"> 自定义</label>
                <span class="chunk-settings-hint">{{ chunkForm.custom ? '只对本批文件生效，重建索引时沿用' : '父子分块：子块 350 字检索，父块 1200 字交给模型；原文不超过 450 字整篇一块' }}</span>
              </div>
              <div v-if="chunkForm.custom" class="chunk-settings-grid">
                <label>
                  <span>分块方式</span>
                  <select v-model="chunkForm.mode">
                    <option value="PARENT_CHILD">父子分块（推荐）</option>
                    <option value="FLAT">普通分块</option>
                  </select>
                </label>
                <label>
                  <span>原文长度大于多少才分块</span>
                  <input v-model.number="chunkForm.splitThreshold" type="number" min="0" max="5000">
                </label>
                <label>
                  <span>{{ chunkForm.mode === 'FLAT' ? '分块大小（字）' : '子块大小（字）' }}</span>
                  <input v-model.number="chunkForm.childSize" type="number" min="100" max="2000">
                </label>
                <label>
                  <span>{{ chunkForm.mode === 'FLAT' ? '重叠长度（字）' : '子块重叠（字）' }}</span>
                  <input v-model.number="chunkForm.childOverlap" type="number" min="0">
                </label>
                <template v-if="chunkForm.mode !== 'FLAT'">
                  <label>
                    <span>父块大小（字）</span>
                    <input v-model.number="chunkForm.parentSize" type="number" min="300" max="6000">
                  </label>
                  <label>
                    <span>父块重叠（字）</span>
                    <input v-model.number="chunkForm.parentOverlap" type="number" min="0">
                  </label>
                </template>
              </div>
              <p v-if="chunkForm.custom" class="chunk-settings-hint">
                子块越小检索越准、给模型的上下文越碎；问答类、条目类资料建议普通分块并按条目长度设大小。设置不确定时先点「预览分块」看效果。
              </p>
              <label v-if="pendingHasPdf" class="chunk-radio chunk-qa-auto">
                <input v-model="pdfOcr" type="checkbox">
                PDF 强制 OCR（每页转成图片再识别文字，不读 PDF 自带的文字层。适合扫描件、复制出来是乱码或排版很乱的 PDF；比直接读文字慢，每页要调一次 OCR，最多 100 页）
              </label>
              <label class="chunk-radio chunk-qa-auto">
                <input v-model="autoExtractQa" type="checkbox">
                上传后自动提取问答对（用模型网关里「后台生成」的默认模型在后台运行，没设置时用 AI 助手通道；结果进「问答对审核」，确认后才写入 FAQ；会产生模型调用费用）
              </label>
            </div>
            <div class="pending-submit-row">
              <button v-if="!isDifyPage" class="btn-secondary" :disabled="uploading || previewLoading" @click="openChunkPreview(pendingFiles[0])">
                <i :class="previewLoading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-eye'"></i>
                <span>预览分块{{ pendingFiles.length > 1 ? '（第 1 个文件）' : '' }}</span>
              </button>
              <button class="btn-create-agent" :disabled="uploading" @click="executeUpload">
                <i :class="uploading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-arrow-up-from-bracket'"></i>
                <span>{{ uploading ? (uploadTransferPercent < 100 ? `上传中 ${uploadTransferPercent}%` : '提交处理中...') : '立即确认上传' }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 文档列表卡片 -->
        <div class="table-view-card kb-docs-table-card">
          <div class="table-header-toolbar">
            <div class="doc-search-input">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input
                v-model="docSearchKeyword"
                placeholder="搜索文档名称..."
                @input="debounceDocSearch"
              >
            </div>
            <div class="doc-status-filter">
              <select v-model="docStatusFilter" class="status-select" @change="loadDocuments">
                <option value="">全部状态</option>
                <option value="completed">已就绪</option>
                <option value="indexing">索引中 (Indexing)</option>
                <option value="waiting">排队中 (Waiting)</option>
                <option value="error">异常失败 (Error)</option>
              </select>
            </div>
          </div>

          <!-- 文档异步建立向量索引总进度条 -->
          <div v-if="!isDifyPage && activeIndexingItems.length > 0" class="kb-index-progress" role="status" aria-live="polite">
            <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
            <span class="kb-index-progress-text">{{ indexingBannerSummary.text }}</span>
            <span class="kb-index-progress-pct">{{ indexingBannerSummary.percent }}%</span>
            <span class="kb-index-progress-bar" aria-hidden="true">
              <span :style="{ width: Math.max(2, indexingBannerSummary.percent) + '%' }"></span>
            </span>
          </div>

          <!-- 图文知识库：后台还在提取 / 识别图片时显示总进度，关掉图文设置弹窗也能看到 -->
          <div v-if="figureProgress.busy" class="kb-figure-progress" role="status" aria-live="polite">
            <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
            <span>
              图片处理中：<template v-if="figureProgress.extracting">{{ figureProgress.extracting }} 个文档在提取图片<template v-if="figureProgress.pending">；</template></template><template v-if="figureProgress.pending">识别还剩 {{ figureProgress.pending }} 张（共 {{ figureProgress.total }} 张）</template>。在后台进行，可以离开页面。
            </span>
            <span class="kb-figure-progress-bar" aria-hidden="true"><span :style="{ width: (figureProgress.total ? Math.round((figureProgress.total - figureProgress.pending) / figureProgress.total * 100) : 5) + '%' }"></span></span>
            <button v-if="canManageKb(selectedKb)" type="button" class="kb-figure-cancel" :disabled="cancellingFigures" @click="cancelFigureTasks">
              {{ cancellingFigures ? '取消中…' : '取消' }}
            </button>
          </div>

          <table class="agent-table">
            <thead>
              <tr>
                <th>文档名称</th>
                <th>格式</th>
                <th>文件大小</th>
                <th>字数统计</th>
                <th title="切片数量；有停用切片时显示 启用 / 全部">分块数</th>
                <th>状态</th>
                <th>入库时间</th>
                <th style="text-align: right;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingDocs">
                <td colspan="8" style="text-align:center; padding: 30px;">
                  <i class="fa-solid fa-spinner fa-spin"></i> 正在加载文档数据...
                </td>
              </tr>
              <tr v-else-if="docList.length === 0">
                <td colspan="8" style="text-align:center; padding: 40px; color: var(--text-muted);">
                  知识库中暂无文档，请在上方上传文档
                </td>
              </tr>
              <tr v-for="doc in docList" :key="doc.id">
                <td>
                  <div class="doc-name-cell">
                    <i :class="getFileIconClass(doc.extension)"></i>
                    <a v-if="!isDifyPage" href="#" class="doc-filename doc-filename-link" :title="'查看分块与元数据：' + doc.name" @click.prevent="openDocDetail(doc)">{{ doc.name }}</a>
                    <span v-else class="doc-filename" :title="doc.name">{{ doc.name }}</span>
                    <span v-if="doc.chunkSettings" class="chunk-doc-tag" :title="'上传时使用自定义分块，重建索引沿用'">
                      <i class="fa-solid fa-scissors"></i> {{ chunkSettingsLabel(doc.chunkSettings) }}
                    </span>
                    <button
                      v-if="figureSummary[doc.id] && (figureSummary[doc.id].total || figureSummary[doc.id].extracting)"
                      type="button"
                      class="doc-figure-tag"
                      :class="{ busy: figureSummary[doc.id].pending > 0 || figureSummary[doc.id].extracting > 0, review: !figureSummary[doc.id].pending && !figureSummary[doc.id].extracting && figureSummary[doc.id].review > 0 }"
                      :title="figureSummary[doc.id].extracting ? '正在从文档里取出图片' : `图片 ${figureSummary[doc.id].total} 张，已关联 ${figureSummary[doc.id].linked} 张` + (figureSummary[doc.id].pending ? `，${figureSummary[doc.id].pending} 张识别中` : '') + (figureSummary[doc.id].review ? `，${figureSummary[doc.id].review} 张位置不确定，待确认` : '') + '。点击查看'"
                      @click="openDocDetail(doc)"
                    >
                      <i :class="figureSummary[doc.id].pending || figureSummary[doc.id].extracting ? 'fa-solid fa-spinner fa-spin' : 'fa-regular fa-image'"></i>
                      <template v-if="figureSummary[doc.id].extracting">提取图片中</template>
                      <template v-else-if="figureSummary[doc.id].pending">识别中 {{ figureSummary[doc.id].total - figureSummary[doc.id].pending }}/{{ figureSummary[doc.id].total }}</template>
                      <template v-else>图 {{ figureSummary[doc.id].linked }}/{{ figureSummary[doc.id].total }}<template v-if="figureSummary[doc.id].review"> · 待确认 {{ figureSummary[doc.id].review }}</template></template>
                    </button>
                  </div>
                </td>
                <td>
                  <span class="doc-ext-pill">{{ (doc.extension || 'txt').toUpperCase() }}</span>
                </td>
                <td>{{ formatFileSize(doc.fileSize) }}</td>
                <td>{{ doc.wordCount ? doc.wordCount.toLocaleString() : '-' }}</td>
                <td>
                  <a v-if="!isDifyPage && doc.chunkCount != null" href="#" class="doc-filename-link" @click.prevent="openDocDetail(doc)">
                    {{ doc.enabledChunkCount != null && doc.enabledChunkCount !== doc.chunkCount ? doc.enabledChunkCount + ' / ' + doc.chunkCount : doc.chunkCount }}
                  </a>
                  <span v-else>-</span>
                </td>
                <td>
                  <div v-if="!isDifyPage && isDocIndexing(doc) && getDocLiveProgress(doc)" class="doc-index-progress-cell" :title="getDocProgressTooltip(doc)">
                    <span class="badge-status" :class="getDocStatusBadge(doc.indexingStatus)">
                      <span class="status-dot"></span>
                      <span>{{ getDocLiveProgress(doc).stageLabel || getDocStatusLabel(doc.indexingStatus) }} {{ getDocLiveProgress(doc).percent }}%</span>
                    </span>
                    <div class="doc-index-mini-bar" aria-hidden="true">
                      <span :style="{ width: Math.max(3, getDocLiveProgress(doc).percent) + '%' }"></span>
                    </div>
                  </div>
                  <span
                    v-else
                    class="badge-status"
                    :class="getDocStatusBadge(doc.indexingStatus)"
                    :title="doc.indexingStatus === 'error' && doc.errorMessage ? doc.errorMessage : ''"
                  >
                    <span class="status-dot"></span>
                    <span>{{ getDocStatusLabel(doc.indexingStatus) }}</span>
                  </span>
                </td>
                <td>{{ formatTime(doc.createdAt) }}</td>
                <td style="text-align: right; white-space: nowrap;">
                  <div class="agent-actions" style="justify-content: flex-end; flex-wrap: nowrap;">
                    <button
                      type="button"
                      class="btn-card-action btn-action-icon"
                      title="刷新最新索引状态"
                      @click="refreshDocStatus(doc)"
                    >
                      <i class="fa-solid fa-rotate"></i>
                    </button>
                    <button
                      v-if="canManageKb(selectedKb)"
                      type="button"
                      class="btn-card-action btn-action-icon btn-action-danger"
                      title="删除文档"
                      @click="confirmDeleteDoc(doc)"
                    >
                      <i class="fa-regular fa-trash-can"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- 文档分页 -->
          <section v-if="docTotalCount > 0" class="pagination-container">
            <div class="page-summary">
              共 {{ docTotalCount }} 篇知识文档 · 第 {{ docPage }} / {{ docTotalPages }} 页
              <select
                v-model.number="docPageSize"
                class="status-select"
                style="margin-left: 12px; padding: 4px 8px; font-size: 12px;"
                @change="onDocPageSizeChange"
              >
                <option :value="10">10 条/页</option>
                <option :value="20">20 条/页</option>
                <option :value="50">50 条/页</option>
              </select>
            </div>
            <div class="pagination-controls">
              <button
                type="button"
                class="btn-page"
                :disabled="docPage <= 1"
                title="上一页"
                @click="changeDocPage(-1)"
              >
                <i class="fa-solid fa-chevron-left"></i>
              </button>
              <button
                v-for="n in docTotalPages"
                :key="n"
                type="button"
                class="btn-page"
                :class="{ active: n === docPage }"
                @click="goToDocPage(n)"
              >
                {{ n }}
              </button>
              <button
                type="button"
                class="btn-page"
                :disabled="docPage >= docTotalPages"
                title="下一页"
                @click="changeDocPage(1)"
              >
                <i class="fa-solid fa-chevron-right"></i>
              </button>
            </div>
          </section>
        </div>
      </div>

      <!-- TAB 2: 业务问答与 FAQ -->
      <div v-show="activeSubTab === 'faqs'" class="kb-tab-content">
        <div class="kb-faq-toolbar">
          <div class="faq-categories-list">
            <button
              v-for="cat in faqCategories"
              :key="cat"
              type="button"
              class="category-pill-btn"
              :class="{ active: selectedFaqCategory === cat }"
              @click="selectFaqCategory(cat)"
            >
              {{ cat }}
            </button>
          </div>
          <div class="faq-toolbar-right">
            <div class="faq-search-group">
              <div class="faq-scope-switch" role="group" aria-label="搜索范围">
                <button
                  v-for="opt in FAQ_SEARCH_SCOPES"
                  :key="opt.value"
                  type="button"
                  :class="{ active: faqSearchScope === opt.value }"
                  :title="opt.tip"
                  @click="setFaqSearchScope(opt.value)"
                >{{ opt.label }}</button>
              </div>
              <div class="faq-search-box">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input
                  v-model="faqSearchKeyword"
                  :placeholder="faqSearchPlaceholder"
                  title="多个关键词用空格隔开，需同时包含；不区分大小写和全角半角"
                  @input="debounceFaqSearch"
                  @keydown.enter.prevent="searchFaqsNow"
                  @keydown.esc="clearFaqSearch"
                >
                <button v-if="faqSearchKeyword" type="button" class="faq-search-clear" title="清空搜索" @click="clearFaqSearch">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>
            <template v-if="faqBatchEnabled">
              <button type="button" class="btn-secondary faq-tool-btn" title="从 Excel / CSV 批量导入" @click="faqImportOpen = true">
                <i class="fa-solid fa-file-import"></i> <span>批量导入</span>
              </button>
              <button type="button" class="btn-secondary faq-tool-btn" title="按当前分类和搜索条件导出为 Excel" :disabled="exportingFaqs" @click="exportFaqs()">
                <i :class="exportingFaqs ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-file-export'"></i> <span>导出</span>
              </button>
            </template>
            <button v-if="canManageKb(selectedKb) && !isDifyPage" type="button" class="btn-secondary faq-tool-btn"
                    title="让 AI 给 FAQ 生成相似问法，审核后才生效" @click="aliasGenOpen = true">
              <i class="fa-solid fa-wand-magic-sparkles"></i> <span>AI 生成相似问法</span>
            </button>
            <button v-if="canManageKb(selectedKb)" class="btn-create-agent" @click="openCreateFaq">
              <i class="fa-solid fa-plus"></i> <span>新增问答 (FAQ)</span>
            </button>
          </div>
        </div>

        <div v-if="faqSearchTerms.length && !loadingFaqs" class="faq-search-summary">
          <i class="fa-solid fa-filter"></i>
          在<strong>{{ faqSearchScopeLabel }}</strong>中搜索「{{ faqSearchKeyword.trim() }}」<template v-if="selectedFaqCategory && selectedFaqCategory !== '全部'">（分类：{{ selectedFaqCategory }}）</template>，找到 <strong>{{ faqTotalCount }}</strong> 条<template v-if="faqSearchScope === 'all' && faqTotalCount"> · 问题命中的排在前面</template>
          <button type="button" class="faq-banner-btn" @click="clearFaqSearch">清空</button>
        </div>

        <div v-if="faqIndexStatus && (faqIndexStatus.pending > 0 || faqIndexStatus.failed > 0)" class="faq-index-banner" :class="{ failed: faqIndexStatus.pending === 0 }">
          <template v-if="faqIndexStatus.pending > 0">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <span>正在后台建索引：还有 {{ faqIndexStatus.pending }} 条，建好后才能被检索到</span>
            <span class="faq-index-progress"><span :style="{ width: faqIndexPercent + '%' }"></span></span>
          </template>
          <template v-if="faqIndexStatus.failed > 0">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>{{ faqIndexStatus.failed }} 条建索引失败</span>
            <template v-if="faqBatchEnabled">
              <button type="button" class="faq-banner-btn" @click="retryFailedFaqs">重试失败的</button>
              <button type="button" class="faq-banner-btn" @click="exportFaqs('FAILED')">导出失败的（含原因）</button>
            </template>
          </template>
        </div>

        <div v-if="faqDirectStatusVisible" class="faq-index-banner" :class="{ failed: faqDirectStatus.overLimit }">
          <template v-if="faqDirectStatus.overLimit">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>FAQ 直答：问法共 {{ faqDirectStatus.questionCount }} 条，超过向量匹配上限 {{ faqDirectStatus.maxVectorQuestions }}，只做精确匹配</span>
          </template>
          <template v-else>
            <i class="fa-solid fa-spinner" :class="{ 'fa-spin': faqDirectStatus.warming }"></i>
            <span>
              FAQ 直答问题向量已就绪 {{ faqDirectStatus.vectorReady }} / {{ faqDirectStatus.questionCount }}
              （含相似问法 {{ faqDirectStatus.aliasCount }} 条），算完前只做精确匹配
            </span>
          </template>
        </div>

        <div v-if="faqBatchEnabled && faqSelected.length > 0" class="faq-batch-bar">
          <span>已选 <strong>{{ faqSelected.length }}</strong> 条</span>
          <button type="button" class="faq-banner-btn" @click="selectAllFaqPage">{{ allFaqPageSelected ? '取消全选本页' : '全选本页' }}</button>
          <span class="faq-batch-sep"></span>
          <button type="button" class="faq-banner-btn" :disabled="faqBatchBusy" @click="runFaqBatch('enable')">启用</button>
          <button type="button" class="faq-banner-btn" :disabled="faqBatchBusy" @click="runFaqBatch('disable')">停用</button>
          <input v-model="faqBatchCategory" class="faq-batch-input" list="faqBatchCategoryOptions" maxlength="64" placeholder="新分类">
          <datalist id="faqBatchCategoryOptions">
            <option v-for="c in faqCategories.filter(c => c !== '全部')" :key="c" :value="c"></option>
          </datalist>
          <button type="button" class="faq-banner-btn" :disabled="faqBatchBusy || !faqBatchCategory.trim()" @click="runFaqBatch('set-category')">改分类</button>
          <button type="button" class="faq-banner-btn" :disabled="faqBatchBusy" @click="retrySelectedFaqs">重建索引</button>
          <button type="button" class="faq-banner-btn" :disabled="faqBatchBusy" @click="aliasGenOpen = true">生成相似问法</button>
          <button type="button" class="faq-banner-btn danger" :disabled="faqBatchBusy" @click="runFaqBatch('delete')">删除</button>
          <button type="button" class="faq-banner-btn" @click="faqSelected = []">取消</button>
        </div>

        <div v-if="loadingFaqs" class="kb-loading-state">
          <i class="fa-solid fa-spinner fa-spin"></i>
          <span>正在加载问答对...</span>
        </div>

        <div v-else-if="faqList.length === 0" class="kb-empty-state" style="padding: 40px;">
          <div class="empty-icon-wrap"><i class="fa-solid fa-comments"></i></div>
          <template v-if="faqSearchTerms.length">
            <h3>没有找到匹配的问答</h3>
            <p>在{{ faqSearchScopeLabel }}中没有同时包含这些关键词的 FAQ。<template v-if="faqSearchScope !== 'all'">可以切换到「综合」，或</template>减少关键词再试。</p>
          </template>
          <template v-else>
            <h3>暂无相关问答 (FAQ)</h3>
            <p>录入高频业务问答对，系统会自动完成向量化并写入知识库引擎，提升智能体回答的准确度。</p>
          </template>
          <button v-if="canManageKb(selectedKb) && !faqSearchTerms.length" class="btn-create-agent" @click="openCreateFaq">
            <i class="fa-solid fa-plus"></i><span>立即添加第一条问答</span>
          </button>
        </div>

        <div v-else class="faq-cards-list">
          <div v-for="faq in faqList" :key="faq.id" class="faq-card" :data-copilot-faq="faq.id">
            <div class="faq-card-header">
              <div class="faq-q-line">
                <input
                  v-if="faqBatchEnabled"
                  type="checkbox"
                  class="faq-select-box"
                  :checked="faqSelected.includes(faq.id)"
                  :title="faqSelected.includes(faq.id) ? '取消选择' : '选择，用于批量操作'"
                  @change="toggleFaqSelect(faq.id)"
                >
                <span class="badge-q">问</span>
                <h4 class="faq-q-text" v-html="highlightFaq(faq.question, faqSearchScope !== 'answer')"></h4>
              </div>
              <div v-if="faq.aliases && faq.aliases.length" class="faq-alias-line" :title="faq.aliases.join('\n')">
                <span class="faq-alias-label">相似问法 {{ faq.aliases.length }}</span>
                <span
                  v-for="(a, ai) in faq.aliases"
                  :key="ai"
                  class="faq-alias-chip"
                  v-html="highlightFaq(a, faqSearchScope !== 'answer')"
                ></span>
              </div>
              <div class="faq-meta-badges">
                <span class="faq-category-pill">{{ faq.category || '通用问答' }}</span>
                <span v-if="faq.directStrict" class="faq-category-pill" title="只有标准问和相似问法原样命中才直答">仅审核问法直答</span>
                <span v-if="faq.enabled === false" class="faq-category-pill" title="已停用，不参与检索">已停用</span>
                <span
                  v-if="faq.indexStatus === 'PENDING'"
                  class="faq-sync-pill faq-sync-pending"
                  title="批量导入或修改后正在后台建索引，建好后才能被检索到"
                >
                  <i class="fa-solid fa-spinner fa-spin"></i> 索引中
                </span>
                <span
                  v-else-if="faq.indexStatus === 'FAILED'"
                  class="faq-sync-pill faq-sync-failed"
                  :title="`建索引失败：${faq.indexError || '未知原因'}。可在上方重试`"
                >
                  <i class="fa-solid fa-circle-exclamation"></i> 索引失败
                </span>
                <span
                  v-else
                  class="faq-sync-pill"
                  :class="{ 'faq-sync-pending': !faq.externalDocId }"
                  :title="faq.externalDocId ? '已向量化，可以被检索到' : '还没有向量化，暂时检索不到。编辑后保存一次可以重试'"
                >
                  <i :class="faq.externalDocId ? 'fa-solid fa-check-double' : 'fa-solid fa-triangle-exclamation'"></i>
                  {{ faq.externalDocId ? '向量就绪' : '未向量化' }}
                </span>
              </div>
            </div>

            <div class="faq-answer-block">
              <span class="badge-a">答</span>
              <div class="faq-answer-content">
                <div class="faq-text-body" v-html="highlightFaq(faq.answer, faqSearchScope !== 'question')"></div>
                <!-- 图片预览区 -->
                <div v-if="getFaqImages(faq).length > 0" class="faq-images-gallery">
                  <div
                    v-for="(img, imgIdx) in getFaqImages(faq)"
                    :key="imgIdx"
                    class="faq-image-thumbnail"
                    @click="previewImage(img)"
                  >
                    <img :src="img" alt="FAQ 附件" referrerpolicy="no-referrer">
                    <span class="img-zoom-hint"><i class="fa-solid fa-magnifying-glass-plus"></i></span>
                  </div>
                </div>
                <!-- 视频预览区 -->
                <div v-if="getFaqVideos(faq).length > 0" class="faq-videos-gallery">
                  <button
                    v-for="(vid, vidIdx) in getFaqVideos(faq)"
                    :key="vidIdx"
                    type="button"
                    class="faq-video-card-chip"
                    :title="`点击播放：${vid}`"
                    @click="previewVideo(vid)"
                  >
                    <span class="faq-video-play-icon"><i class="fa-solid fa-play"></i></span>
                    <span class="faq-video-card-meta">
                      <span class="faq-video-card-name">{{ formatVideoLabel(vid, vidIdx) }}</span>
                      <span class="faq-video-card-source">{{ isExternalUrl(vid) ? '外部链接' : '站内视频' }}</span>
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div class="faq-card-footer">
              <span class="faq-time"><i class="fa-regular fa-clock"></i> 创建于 {{ formatTime(faq.createdAt) }}</span>
              <div v-if="canManageKb(selectedKb)" class="agent-actions" style="justify-content: flex-end; flex-wrap: nowrap;">
                <button
                  type="button"
                  class="btn-card-action btn-action-icon"
                  title="编辑问答"
                  @click="openEditFaq(faq)"
                >
                  <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button
                  type="button"
                  class="btn-card-action btn-action-icon btn-action-danger"
                  title="删除问答"
                  @click="confirmDeleteFaq(faq)"
                >
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- FAQ 分页 -->
        <section v-if="faqTotalCount > 0" class="pagination-container">
          <div class="page-summary">
            共 {{ faqTotalCount }} 条问答 FAQ · 第 {{ faqPage }} / {{ faqTotalPages }} 页
            <select
              v-model.number="faqPageSize"
              class="status-select"
              style="margin-left: 12px; padding: 4px 8px; font-size: 12px;"
              @change="onFaqPageSizeChange"
            >
              <option :value="10">10 条/页</option>
              <option :value="20">20 条/页</option>
              <option :value="50">50 条/页</option>
            </select>
          </div>
          <div class="pagination-controls">
            <button
              type="button"
              class="btn-page"
              :disabled="faqPage <= 1"
              title="上一页"
              @click="changeFaqPage(-1)"
            >
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button
              v-for="n in faqTotalPages"
              :key="n"
              type="button"
              class="btn-page"
              :class="{ active: n === faqPage }"
              @click="goToFaqPage(n)"
            >
              {{ n }}
            </button>
            <button
              type="button"
              class="btn-page"
              :disabled="faqPage >= faqTotalPages"
              title="下一页"
              @click="changeFaqPage(1)"
            >
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        </section>
      </div>

      <!-- TAB 3: 召回测试与调试 (Phase P1) -->
      <div v-show="activeSubTab === 'retrieval-test'" class="kb-tab-content retrieval-test-tab">
        <!-- 调试提示条与测试说明 -->
        <div class="retrieval-test-header-card">
          <div class="retrieval-header-info">
            <div class="retrieval-title-row">
              <span class="badge-recall-test"><i class="fa-solid fa-crosshairs"></i> 召回调试控制台</span>
              <span class="badge-recall-engine">
                <i class="fa-solid fa-cube"></i> 检索引擎: <strong>{{ isDifyPage ? 'Dify' : '平台内置' }}</strong>
              </span>
              <span v-if="activeIndexVersion" class="badge-recall-version">
                <i class="fa-solid fa-code-branch"></i> 索引快照: <strong>V{{ activeIndexVersion.versionNo }} ({{ activeIndexVersion.status }})</strong>
              </span>
              <button v-if="!isDifyPage" type="button" class="badge-recall-version btn-offline-badge" title="查看 100% 私有化离线闭环自检报告" @click="openOfflineReadinessModal()">
                <i class="fa-solid fa-shield-halved"></i> 离线闭环: <strong style="color: #34d399;">就绪</strong>
              </button>
            </div>
            <p class="retrieval-header-desc">
              在不修改知识库线上持久配置的前提下，快速输入业务提问，验证切片召回质量、相似度得分分布、多路重排效果与端到端检索延迟。
            </p>
          </div>
          <button type="button" class="btn-toggle-params" @click="showParamDrawer = !showParamDrawer">
            <i class="fa-solid fa-sliders"></i>
            <span>{{ showParamDrawer ? '收起调试参数' : '展开调试参数' }}</span>
            <i class="fa-solid" :class="showParamDrawer ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
          </button>
        </div>

        <!-- 临时调试参数微调面板 -->
        <div v-show="showParamDrawer" class="retrieval-params-card">
          <div class="params-card-title">
            <i class="fa-solid fa-flask-vial text-blue"></i>
            <span>本次测试临时覆盖参数（仅对本次调试生效，不写入知识库配置）</span>
          </div>
          <div class="params-grid">
            <!-- 检索方式 -->
            <div class="param-item">
              <label class="param-label">检索策略 (Search Method)</label>
              <div class="method-pills">
                <button
                  type="button"
                  class="method-pill"
                  :class="{ active: testParams.searchMethod === 'hybrid_search' }"
                  @click="testParams.searchMethod = 'hybrid_search'"
                >
                  <i class="fa-solid fa-layer-group"></i> 混合检索
                </button>
                <button
                  type="button"
                  class="method-pill"
                  :class="{ active: testParams.searchMethod === 'semantic_search' }"
                  @click="testParams.searchMethod = 'semantic_search'"
                >
                  <i class="fa-solid fa-brain"></i> 向量检索
                </button>
                <button
                  type="button"
                  class="method-pill"
                  :class="{ active: testParams.searchMethod === 'full_text_search' }"
                  @click="testParams.searchMethod = 'full_text_search'"
                >
                  <i class="fa-solid fa-font"></i> 全文检索
                </button>
              </div>
            </div>

            <!-- Top K -->
            <div class="param-item">
              <div class="param-label-row">
                <label class="param-label">Top K 召回条数</label>
                <span class="param-val-badge">{{ testParams.topK }} 条</span>
              </div>
              <input
                type="range"
                v-model.number="testParams.topK"
                min="1"
                max="20"
                step="1"
                class="form-range-styled"
              >
            </div>

            <!-- 相似度阈值 Score Threshold -->
            <div class="param-item">
              <div class="param-label-row">
                <label class="param-label">相似度得分阈值 (Score Threshold)</label>
                <span class="param-val-badge">{{ Number(testParams.scoreThreshold).toFixed(2) }}</span>
              </div>
              <input
                type="range"
                v-model.number="testParams.scoreThreshold"
                min="0.0"
                max="1.0"
                step="0.05"
                class="form-range-styled"
              >
              <div class="param-hint">低于该得分的切片将被过滤（设为 0.0 表示不过滤）</div>
            </div>

            <!-- Rerank 开关 -->
            <div class="param-item">
              <div class="param-label-row">
                <label class="param-label">Rerank 二次重排</label>
                <span class="param-val-badge" :style="{ color: testParams.rerankEnabled ? '#10b981' : '#94a3b8' }">
                  {{ testRerankLocked ? '未配置' : (testParams.rerankEnabled ? '已启用' : '已关闭') }}
                </span>
              </div>
              <div class="rerank-toggle-row">
                <button
                  type="button"
                  class="toggle-switch-btn"
                  :class="{ active: testParams.rerankEnabled }"
                  :disabled="testRerankLocked"
                  @click="testParams.rerankEnabled = !testParams.rerankEnabled"
                >
                  <span class="switch-ball"></span>
                </button>
                <span class="toggle-switch-text">{{ testRerankLocked ? '需要先在模型网关配置并生效 Rerank 模型' : (testParams.rerankEnabled ? ('调用 ' + (isDifyPage ? 'Rerank 模型' : activeRerank.modelName) + ' 对候选切片重新排序') : '仅使用融合排序') }}</span>
              </div>
            </div>

            <!-- 权重配置（仅在混合检索时显示） -->
            <div v-if="testParams.searchMethod === 'hybrid_search'" class="param-item param-item-span2">
              <div class="param-label-row">
                <label class="param-label">混合检索双路权重配比</label>
                <span class="param-val-badge">语义 {{ Math.round(testParams.vectorWeight * 100) }}% : 关键词 {{ Math.round(testParams.keywordWeight * 100) }}%</span>
              </div>
              <div class="weights-slider-box">
                <input
                  type="range"
                  :value="testParams.vectorWeight"
                  min="0.1"
                  max="0.9"
                  step="0.05"
                  class="form-range-styled"
                  @input="onWeightSliderChange($event.target.value)"
                >
                <div class="weights-scale-labels">
                  <span>偏向语义意图 (0.9 : 0.1)</span>
                  <span>5:5 均衡</span>
                  <span>偏向精准关键词 (0.1 : 0.9)</span>
                </div>
              </div>
            </div>

            <!-- 父子分块展开 (P2 增强) -->
            <div v-if="!isDifyPage" class="param-item">
              <div class="param-label-row">
                <label class="param-label">父子分块展开 (Parent-Child)</label>
                <span class="param-val-badge" :style="{ color: testParams.expandParent ? '#c084fc' : '#94a3b8' }">
                  {{ testParams.expandParent ? '已开启 (推荐)' : '已关闭' }}
                </span>
              </div>
              <div class="rerank-toggle-row">
                <button
                  type="button"
                  class="toggle-switch-btn"
                  :class="{ active: testParams.expandParent }"
                  @click="testParams.expandParent = !testParams.expandParent"
                >
                  <span class="switch-ball"></span>
                </button>
                <span class="toggle-switch-text">{{ testParams.expandParent ? '命中子块后自动回溯展开父块大段落并跨段去重' : '仅返回命中的原始子切片' }}</span>
              </div>
            </div>

            <!-- Query 智能改写与降噪 (P2 增强) -->
            <div v-if="!isDifyPage" class="param-item">
              <div class="param-label-row">
                <label class="param-label">Query 意图改写与降噪</label>
                <span class="param-val-badge" :style="{ color: testParams.rewriteEnabled ? '#60a5fa' : '#94a3b8' }">
                  {{ testParams.rewriteEnabled ? '已开启' : '已关闭' }}
                </span>
              </div>
              <div class="rerank-toggle-row">
                <button
                  type="button"
                  class="toggle-switch-btn"
                  :class="{ active: testParams.rewriteEnabled }"
                  @click="testParams.rewriteEnabled = !testParams.rewriteEnabled"
                >
                  <span class="switch-ball"></span>
                </button>
                <span class="toggle-switch-text">{{ testParams.rewriteEnabled ? '自动滤除前缀客套词与杂质标点，提炼核心主干' : '使用原始输入直接检索' }}</span>
              </div>
            </div>

            <!-- Token 上下文预算上限 (P2 增强 - 修复 F4 缺陷) -->
            <div v-if="!isDifyPage" class="param-item">
              <div class="param-label-row">
                <label class="param-label">上下文 Token 预算上限 (Budget Pruning)</label>
                <span class="param-val-badge">{{ testParams.maxContextTokens }} Tokens</span>
              </div>
              <input
                type="range"
                v-model.number="testParams.maxContextTokens"
                min="1000"
                max="6000"
                step="200"
                class="form-range-styled"
              >
              <div class="param-hint">动态计算并按大模型上下文窗口精准装填，废除硬编码截断</div>
            </div>

            <!-- P4 语义缓存 (Semantic Cache) -->
            <div v-if="!isDifyPage" class="param-item">
              <div class="param-label-row">
                <label class="param-label">语义缓存加速 (Semantic Cache)</label>
                <span class="param-val-badge" :style="{ color: testParams.cacheEnabled ? '#10b981' : '#94a3b8' }">
                  {{ testParams.cacheEnabled ? '已启用 (< 5ms 响应)' : '已旁路' }}
                </span>
              </div>
              <div class="rerank-toggle-row">
                <button
                  type="button"
                  class="toggle-switch-btn"
                  :class="{ active: testParams.cacheEnabled }"
                  @click="testParams.cacheEnabled = !testParams.cacheEnabled"
                >
                  <span class="switch-ball"></span>
                </button>
                <span class="toggle-switch-text">{{ testParams.cacheEnabled ? '余弦相似度 ≥ 0.95 判定同语义复用结果' : '强制穿透缓存发起完整检索与重排' }}</span>
                <button
                  type="button"
                  class="btn-clear-cache-small"
                  title="清空当前知识库已缓存的所有检索结果"
                  :disabled="clearingCache"
                  @click="clearSemanticCache()"
                >
                  <i :class="clearingCache ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-trash-can'"></i>
                  <span>清空缓存</span>
                </button>
              </div>
            </div>

            <!-- P4 图文跨模态多模态检索 (Chapter 18) -->
            <div v-if="!isDifyPage" class="param-item">
              <div class="param-label-row">
                <label class="param-label">图文跨模态检索 (Multimodal RAG)</label>
                <span class="param-val-badge">
                  {{ testParams.queryType === 'IMAGE' ? '以图搜图' : '以文搜图 / 混合检索' }}
                </span>
              </div>
              <div class="method-pills" style="margin-bottom: 8px;">
                <button
                  type="button"
                  class="method-pill"
                  :class="{ active: testParams.queryType === 'TEXT' }"
                  @click="testParams.queryType = 'TEXT'"
                >
                  <i class="fa-solid fa-font"></i> 以文搜图 / 文本
                </button>
                <button
                  type="button"
                  class="method-pill"
                  :class="{ active: testParams.queryType === 'IMAGE' }"
                  @click="testParams.queryType = 'IMAGE'"
                >
                  <i class="fa-solid fa-image"></i> 以图搜图
                </button>
              </div>
              <div v-if="testParams.queryType === 'IMAGE'" class="image-query-box" style="margin-bottom: 8px;">
                <input
                  type="text"
                  v-model="testParams.queryImageUrl"
                  class="form-control-styled"
                  placeholder="输入检索目标图片的 URL 或受控地址..."
                />
              </div>
              <div class="rerank-toggle-row">
                <button
                  type="button"
                  class="toggle-switch-btn"
                  :class="{ active: testParams.injectImagesToLlm }"
                  @click="testParams.injectImagesToLlm = !testParams.injectImagesToLlm"
                >
                  <span class="switch-ball"></span>
                </button>
                <span class="toggle-switch-text">{{ testParams.injectImagesToLlm ? '原图注入 LLM 上下文（消耗图片 Token）' : '默认仅返回引用卡片（第 18 章节约 67% Token）' }}</span>
                <button
                  type="button"
                  class="btn-clear-cache-small"
                  title="重新计算历史所有图片的 1024 维多模态视觉向量"
                  :disabled="reembedding"
                  @click="reembedImages()"
                >
                  <i :class="reembedding ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-arrows-rotate'"></i>
                  <span>图片向量回填</span>
                </button>
              </div>
            </div>

            <!-- P4 GraphRAG 实体多跳图谱检索 (Pilot) -->
            <div v-if="!isDifyPage" class="param-item">
              <div class="param-label-row">
                <label class="param-label">GraphRAG 实体多跳图谱检索 (Pilot)</label>
                <span class="param-val-badge" :style="{ color: testParams.graphSearchEnabled ? '#06b6d4' : '#94a3b8' }">
                  {{ testParams.graphSearchEnabled ? '已开启' : '已关闭' }}
                </span>
              </div>
              <div class="rerank-toggle-row">
                <button
                  type="button"
                  class="toggle-switch-btn"
                  :class="{ active: testParams.graphSearchEnabled }"
                  @click="testParams.graphSearchEnabled = !testParams.graphSearchEnabled"
                >
                  <span class="switch-ball"></span>
                </button>
                <span class="toggle-switch-text">{{ testParams.graphSearchEnabled ? '提取 Query 核心实体并沿知识图谱 1-hop / 2-hop 关系拓扑推导' : '仅使用常规分块检索' }}</span>
                <button
                  type="button"
                  class="btn-clear-cache-small"
                  style="border-color: rgba(6, 182, 212, 0.4); color: #06b6d4;"
                  title="查看知识库已构建的实体拓扑关系网络"
                  @click="openKnowledgeGraphModal()"
                >
                  <i class="fa-solid fa-circle-nodes"></i>
                  <span>查看知识图谱</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 提问输入框与执行操作 -->
        <div class="retrieval-query-box">
          <div class="query-input-wrap">
            <i class="fa-solid fa-magnifying-glass query-icon"></i>
            <input
              type="text"
              v-model="retrievalQuery"
              class="query-input"
              placeholder="输入用于召回测试的查询语句，按回车或点击“执行检索”..."
              @keyup.enter="executeRetrievalTest()"
            >
            <button
              v-if="retrievalQuery"
              type="button"
              class="btn-clear-query"
              title="清空输入"
              @click="retrievalQuery = ''"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
            <button
              type="button"
              class="btn-execute-test"
              :disabled="testingRetrieval || !retrievalQuery.trim()"
              @click="executeRetrievalTest()"
            >
              <i :class="testingRetrieval ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-paper-plane'"></i>
              <span>{{ testingRetrieval ? '正在检索...' : '执行检索' }}</span>
            </button>
          </div>

          <!-- 推荐提问 Chips -->
          <div class="sample-queries-row">
            <span class="sample-label"><i class="fa-regular fa-lightbulb"></i> 快速测试建议：</span>
            <button
              v-for="(q, idx) in sampleQueries"
              :key="idx"
              type="button"
              class="query-chip"
              @click="executeRetrievalTest(q)"
            >
              {{ q }}
            </button>
          </div>
        </div>

        <template v-if="retrievalResult">
          <!-- 检索结果状态汇总栏 -->
          <div v-if="retrievalResult" class="retrieval-result-banner">
            <div class="result-banner-left">
              <span class="result-stat-chip hit-count">
                <i class="fa-solid fa-bullseye"></i>
                命中 <strong>{{ retrievalResult.chunks?.length || 0 }}</strong> 个分块
              </span>
              <span class="result-stat-chip latency">
                <i class="fa-solid fa-bolt"></i>
                端到端耗时: <strong>{{ retrievalResult.latencyMs }} ms</strong>
              </span>
              <span class="result-stat-chip engine">
                <i class="fa-solid fa-microchip"></i>
                生效引擎: <strong>{{ formatEngine(retrievalResult.engineResolution?.effectiveEngine) }}</strong>
                <span class="engine-src-tag">({{ formatEngineSource(retrievalResult.engineResolution?.source) }})</span>
              </span>
              <span v-if="retrievalResult.metrics?.totalTokens" class="result-stat-chip" style="background: rgba(99, 102, 241, 0.15); border: 1px solid rgba(99, 102, 241, 0.3);">
                <i class="fa-solid fa-coins"></i>
                Token 消耗: <strong>{{ retrievalResult.metrics.totalTokens }}</strong> / {{ retrievalResult.metrics.maxContextTokens || 3000 }}
              </span>
              <span
                v-if="retrievalResult.metrics?.budgetSummary"
                class="result-stat-chip"
                :style="retrievalResult.metrics.budget?.droppedByBudget > 0
                  ? 'background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.35);'
                  : 'background: rgba(99, 102, 241, 0.1); border: 1px solid rgba(99, 102, 241, 0.25);'"
                title="Top K 是最多取几条；命中的子片段会展开成整段（父片段），超出 Token 预算的片段不会交给模型"
              >
                <i class="fa-solid fa-filter"></i>
                {{ retrievalResult.metrics.budgetSummary }}
              </span>
              <span v-if="retrievalResult.metrics?.rewrittenQuery && retrievalResult.metrics.rewrittenQuery !== retrievalResult.query" class="result-stat-chip" style="background: rgba(59, 130, 246, 0.15); border: 1px solid rgba(59, 130, 246, 0.3);">
                <i class="fa-solid fa-wand-magic-sparkles"></i>
                改写后 Query: <strong>"{{ retrievalResult.metrics.rewrittenQuery }}"</strong>
              </span>
              <span v-if="retrievalResult.metrics?.rerankApplied" class="result-stat-chip" style="background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3);">
                <i class="fa-solid fa-arrows-spin"></i>
                已使用 Rerank 模型排序
              </span>
              <span v-if="retrievalResult.metrics?.rerankFallback" class="result-stat-chip" style="background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.35);">
                <i class="fa-solid fa-triangle-exclamation"></i>
                Rerank 未生效，已退回融合排序（请检查模型网关的 Rerank 配置）
              </span>
              <span v-if="retrievalResult.metrics?.semanticCacheHit" class="result-stat-chip cache-hit-chip">
                <i class="fa-solid fa-bolt text-emerald"></i>
                ⚡ 命中语义缓存 (响应 <strong>{{ retrievalResult.latencyMs }} ms</strong>, 节省 100% 检索与重排)
                <span v-if="retrievalResult.metrics?.cacheSimilarity" style="opacity: 0.85; font-size: 11px;">
                  (相似度: {{ (retrievalResult.metrics.cacheSimilarity * 100).toFixed(1) }}%)
                </span>
              </span>
            </div>
            <div class="result-banner-right">
              <span class="result-query-tag" :title="retrievalResult.query">
                Query: "{{ retrievalResult.query }}"
              </span>
            </div>
          </div>

          <!-- 图文知识库：整次回答最终会带的图（和逐条分块预览分开） -->
          <section v-if="retrievalFinal" class="retrieval-final-figures" aria-label="回答最终会带的图片">
            <div class="rff-head">
              <i class="fa-regular fa-images" aria-hidden="true"></i>
              <b>回答最终会带的图片</b>
              <span class="rff-note">{{ finalSelectionText(retrievalFinal.report) }}</span>
            </div>
            <ReferenceFigures
              v-if="retrievalFinal.attachments?.length"
              :attachments="retrievalFinal.attachments"
              title=""
              subtitle=""
              show-relation
            />
          </section>

          <!-- 结果切片列表 -->
          <div v-if="retrievalResult && retrievalResult.chunks && retrievalResult.chunks.length > 0" class="retrieval-chunks-grid">
            <div
              v-for="(chunk, cIdx) in retrievalResult.chunks"
              :key="cIdx"
              class="retrieval-chunk-card"
              :class="{ 'card-image-chunk': chunk.imageUrl || chunk.metadata?.isImage || chunk.chunkType === 'IMAGE', 'card-graph-chunk': chunk.chunkType === 'GRAPH' }"
            >
              <div class="chunk-card-header">
                <div class="chunk-rank-box">
                  <span class="chunk-rank-badge" :class="'rank-' + Math.min(cIdx + 1, 3)">#{{ cIdx + 1 }}</span>
                  <span class="chunk-doc-name" :title="chunk.sourceName">
                    <i :class="chunk.chunkType === 'GRAPH' ? 'fa-solid fa-circle-nodes text-cyan' : ((chunk.imageUrl || chunk.metadata?.isImage || chunk.chunkType === 'IMAGE') ? 'fa-solid fa-image text-purple' : 'fa-solid fa-file-lines')"></i>
                    {{ chunk.sourceName || '未命名文档' }}
                  </span>
                  <span v-if="chunk.metadata?.parentExpanded" class="tag-parent-expanded" style="background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.3); font-size: 11px; padding: 2px 6px; border-radius: 4px; display: inline-flex; align-items: center; gap: 4px;">
                    <i class="fa-solid fa-diagram-project"></i> 已展开父块
                  </span>
                  <span v-if="chunk.metadata?.semanticCacheHit" class="tag-cache-hit">
                    <i class="fa-solid fa-bolt"></i> 缓存命中
                  </span>
                  <span v-if="chunk.matchedBy" class="badge-matched-by" :class="'matched-' + chunk.matchedBy.toLowerCase()">
                    <i class="fa-solid" :class="chunk.matchedBy === 'IMAGE_VECTOR' ? 'fa-image' : (chunk.matchedBy === 'CAPTION' ? 'fa-quote-left' : (chunk.matchedBy === 'INDEX_ITEM' ? 'fa-layer-group' : 'fa-font'))"></i>
                    {{ chunk.matchedBy === 'IMAGE_VECTOR' ? '视觉向量命中' : (chunk.matchedBy === 'CAPTION' ? '描述文本命中' : (chunk.matchedBy === 'INDEX_ITEM' ? '经由索引项命中' : '文本命中')) }}
                  </span>
                  <span v-if="chunk.matchedBy === 'INDEX_ITEM' && chunk.metadata?.indexQuestion" class="chunk-seg-index"
                        :title="'命中的补充索引问题：' + chunk.metadata.indexQuestion">
                    索引项：{{ chunk.metadata.indexQuestion }}
                  </span>
                  <span v-if="chunk.chunkType === 'GRAPH'" class="tag-graph-hit">
                    <i class="fa-solid fa-circle-nodes"></i> GraphRAG
                  </span>
                  <span v-if="chunk.segmentIndex !== null && chunk.segmentIndex !== undefined" class="chunk-seg-index">
                    分段 #{{ chunk.segmentIndex }}
                  </span>
                  <span v-if="chunk.tokenCount" class="chunk-tokens">
                    {{ chunk.tokenCount }} Tokens
                  </span>
                </div>
                <div class="chunk-score-group">
                  <span class="chunk-score-pill score-fused" :class="getScoreClass(chunk.score)">
                    <i class="fa-solid fa-chart-simple"></i> 得分: {{ formatScore(chunk.score) }}
                  </span>
                  <span v-if="chunk.vectorScore" class="chunk-score-pill score-sub">
                    向量: {{ formatScore(chunk.vectorScore) }}
                  </span>
                  <span v-if="chunk.keywordScore" class="chunk-score-pill score-sub">
                    关键词: {{ formatScore(chunk.keywordScore) }}
                  </span>
                  <span v-if="chunk.rerankScore" class="chunk-score-pill score-sub score-rerank">
                    重排: {{ formatScore(chunk.rerankScore) }}
                  </span>
                </div>
              </div>

              <!-- 切片主体内容 -->
              <div class="chunk-card-body">
                <!-- P4 多模态图片预览卡片 (Chapter 18) -->
                <div v-if="chunk.imageUrl || chunk.metadata?.isImage || chunk.chunkType === 'IMAGE'" class="chunk-image-card">
                  <div class="image-thumb-wrap" @click="previewImgUrl = chunk.imageUrl">
                    <img :src="chunk.imageUrl" alt="切片图片" class="chunk-img-thumb" @error="$event.target.style.display='none'" />
                    <div class="thumb-zoom-overlay"><i class="fa-solid fa-magnifying-glass-plus"></i> 点击放大</div>
                  </div>
                  <div class="image-meta-info">
                    <div class="image-matched-row">
                      <span class="badge-matched-by" :class="chunk.matchedBy === 'IMAGE_VECTOR' ? 'match-vector' : 'match-caption'">
                        <i class="fa-solid fa-image"></i>
                        {{ chunk.matchedBy === 'IMAGE_VECTOR' ? '多模态视觉向量命中' : (chunk.matchedBy === 'CAPTION' ? 'VLM 描述文本命中' : '图文关联命中') }}
                      </span>
                      <span v-if="chunk.imageUrl" class="image-url-link" :title="chunk.imageUrl">
                        <i class="fa-solid fa-link"></i> {{ chunk.imageUrl }}
                      </span>
                    </div>
                    <div v-if="chunk.imageCaption" class="image-caption-text">
                      <i class="fa-solid fa-quote-left"></i> {{ chunk.imageCaption }}
                    </div>
                  </div>
                </div>

                <div
                  class="chunk-content-text"
                  :class="{ collapsed: !expandedChunks.has(cIdx) }"
                >
                  {{ chunk.content }}
                </div>
                <div v-if="chunk.metadata?.parentExpanded && chunk.metadata?.originalChildContent" class="original-child-expand-box" style="margin-top: 8px;">
                  <button type="button" class="btn-toggle-orig-child" @click="toggleOriginalChild(cIdx)">
                    <i :class="showOriginalChildMap.has(cIdx) ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'"></i>
                    <span>{{ showOriginalChildMap.has(cIdx) ? '收起高精度命中子切片' : '查看高精度命中子切片（展开前原文）' }}</span>
                  </button>
                  <div v-if="showOriginalChildMap.has(cIdx)" class="orig-child-text">
                    {{ chunk.metadata.originalChildContent }}
                  </div>
                </div>
                <button
                  v-if="chunk.content && chunk.content.length > 200"
                  type="button"
                  class="btn-expand-chunk"
                  @click="toggleChunkExpand(cIdx)"
                >
                  <span>{{ expandedChunks.has(cIdx) ? '收起内容' : '展开全文' }}</span>
                  <i class="fa-solid" :class="expandedChunks.has(cIdx) ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
                </button>
              </div>

              <ReferenceFigures
                v-if="retrievalFigures[chunk.chunkId]"
                :attachments="retrievalFigures[chunk.chunkId]"
                title="会带出的图片"
                subtitle="回答用到这个分块时附上"
                show-relation
              />

              <!-- 卡片底部操作 -->
              <div class="chunk-card-footer">
                <div class="chunk-id-text" :title="chunk.chunkId">
                  <span v-if="chunk.chunkId">Chunk ID: {{ chunk.chunkId }}</span>
                </div>
                <button
                  type="button"
                  class="btn-copy-chunk"
                  title="复制此切片文本"
                  @click="copyChunkText(chunk.content)"
                >
                  <i class="fa-regular fa-clone"></i> <span>复制内容</span>
                </button>
              </div>
            </div>
          </div>

          <!-- 智能诊断与空状态 -->
          <div
            v-else-if="retrievalResult && (!retrievalResult.chunks || retrievalResult.chunks.length === 0)"
            class="retrieval-empty-state"
          >
            <div class="empty-icon-wrap diagnostic-icon">
              <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <h3>未召回任何匹配分块</h3>
            <div class="diagnostic-box">
              <div class="diagnostic-reason">
                <i class="fa-solid fa-stethoscope"></i>
                <span>
                  <strong>诊断分析：</strong>当前相似度阈值设置为 <strong>{{ Number(testParams.scoreThreshold).toFixed(2) }}</strong>，
                  {{ testParams.scoreThreshold >= 0.6 ? '阈值设置偏高，导致相关性稍弱的候选分块被严格过滤；' : '库内文档中可能缺少与该查询语义相近的段落内容；' }}
                  检索策略当前为 <strong>{{ getSearchMethodLabel(testParams.searchMethod) }}</strong>。
                </span>
              </div>
              <div class="diagnostic-actions">
                <button type="button" class="btn-diag-action" @click="retryWithLowerThreshold">
                  <i class="fa-solid fa-wand-magic-sparkles"></i>
                  <span>一键调优：阈值降至 0.3 并采用混合检索重试</span>
                </button>
                <button type="button" class="btn-diag-action secondary" @click="retryWithZeroThreshold">
                  <i class="fa-solid fa-filter-circle-xmark"></i>
                  <span>解除阈值过滤 (0.0) 查看原始候选段落</span>
                </button>
              </div>
            </div>
          </div>
        </template>

        <!-- 初始空白引导 -->
        <div v-if="!retrievalResult" class="retrieval-placeholder-state">
          <div class="placeholder-icon">
            <i class="fa-solid fa-radar"></i>
          </div>
          <h3>准备就绪，输入问题开始召回测试</h3>
          <p>输入您关心的业务问题，点击“执行检索”即可实时查看分块召回效果、得分详情与耗时指标。</p>
        </div>
      </div>

      <!-- TAB 4: 知识库成本与治理看板 -->
      <div v-if="activeSubTab === 'qa-review' && selectedKb" class="kb-tab-content">
        <KnowledgeQaReview
          :key="selectedKb.id"
          :kb-id="selectedKb.id"
          :can-manage="canManageKb(selectedKb)"
          @changed="onQaReviewChanged"
        />
      </div>

      <div v-if="activeSubTab === 'alias-review' && selectedKb" class="kb-tab-content">
        <div class="gen-review-switch">
          <button type="button" :class="{ active: genReviewKind === 'alias' }" @click="genReviewKind = 'alias'">
            FAQ 相似问法<span v-if="aliasPendingCount > 0" class="gen-review-count">{{ aliasPendingCount }}</span>
          </button>
          <button type="button" :class="{ active: genReviewKind === 'index' }" @click="genReviewKind = 'index'">
            文档补充索引<span v-if="indexPendingCount > 0" class="gen-review-count">{{ indexPendingCount }}</span>
          </button>
          <button type="button" :class="{ active: genReviewKind === 'correction' }" @click="genReviewKind = 'correction'">
            日志纠错<span v-if="correctionPendingCount > 0" class="gen-review-count">{{ correctionPendingCount }}</span>
          </button>
        </div>
        <KnowledgeAliasReview
          v-if="genReviewKind === 'alias'"
          :key="selectedKb.id"
          :kb-id="selectedKb.id"
          :can-manage="canManageKb(selectedKb)"
          @changed="onAliasReviewChanged"
        />
        <KnowledgeCorrectionReview
          v-else-if="genReviewKind === 'correction'"
          :key="'kc-' + selectedKb.id"
          :kb-id="selectedKb.id"
          :can-manage="canManageKb(selectedKb)"
          @changed="onCorrectionChanged"
        />
        <KnowledgeChunkIndexReview
          v-else
          :key="'idx-' + selectedKb.id"
          :kb-id="selectedKb.id"
          :can-manage="canManageKb(selectedKb)"
          @changed="loadIndexPendingCount"
        />
      </div>

      <div v-if="activeSubTab === 'entities' && selectedKb" class="kb-tab-content">
        <KnowledgeEntityPanel
          :key="'entities-' + selectedKb.id"
          :kb-id="selectedKb.id"
          :can-manage="canManageKb(selectedKb)"
        />
      </div>

      <div v-if="activeSubTab === 'images' && selectedKb" class="kb-tab-content">
        <KnowledgeImageItems
          :key="'images-' + selectedKb.id"
          :kb-id="selectedKb.id"
          :can-manage="canManageKb(selectedKb)"
          :text-image-mode="selectedKb.contentMode === 'TEXT_IMAGE'"
          @changed="loadFigureSummary"
        />
      </div>

      <div v-if="activeSubTab === 'ops' && selectedKb" class="kb-tab-content">
        <KnowledgeOpsPanel :key="'ops-' + selectedKb.id" :kb-id="selectedKb.id" />
      </div>

      <div v-if="activeSubTab === 'evaluation' && selectedKb" class="kb-tab-content">
        <KnowledgeEvalPanel
          ref="knowledgeEvalPanel"
          :key="selectedKb.id"
          :kb="selectedKb"
          :can-manage="canManageKb(selectedKb)"
          :is-super-admin="isSuperAdmin"
        />
      </div>

      <div v-if="!isDifyPage" v-show="activeSubTab === 'cost-governance'" class="kb-tab-content cost-governance-tab">
        <div class="cost-header-banner">
          <div class="cost-banner-info">
            <h3><i class="fa-solid fa-coins text-amber"></i> 知识库成本看板与多格式治理模型</h3>
            <p>
              计费参考：向量嵌入按 ￥0.5 / 1M Tokens 计量，重新排序按 ￥0.003 / 次计量。动态 Token 预算制有效阻断超长上下文对大模型造成的冗余开销。
            </p>
          </div>
          <button type="button" class="btn-cost-refresh" :disabled="loadingCostStats" title="刷新成本与治理指标" @click="loadCostStats">
            <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loadingCostStats }"></i>
            <span>刷新指标</span>
          </button>
        </div>

        <div v-if="costStats" class="cost-stats-cards-grid">
          <!-- 卡片 1: 嵌入消耗 -->
          <div class="cost-card card-blue">
            <div class="cost-card-icon"><i class="fa-solid fa-layer-group"></i></div>
            <div class="cost-card-content">
              <span class="cost-label">累计入库 Embedding Tokens</span>
              <span class="cost-val">{{ (costStats.embeddingTokens || 0).toLocaleString() }}</span>
              <span class="cost-sub">预估嵌入费用: ￥{{ (costStats.embeddingCostYuan || 0).toFixed(4) }} 元</span>
            </div>
          </div>
          <!-- 卡片 2: 检索消耗与节省 -->
          <div class="cost-card card-emerald">
            <div class="cost-card-icon"><i class="fa-solid fa-bolt"></i></div>
            <div class="cost-card-content">
              <span class="cost-label">累计检索 Retrieval Tokens</span>
              <span class="cost-val">{{ (costStats.retrievalTokens || 0).toLocaleString() }}</span>
              <span class="cost-sub text-emerald">预算机制预估已节省 ~{{ (costStats.budgetSavedTokens || 0).toLocaleString() }} Tokens</span>
            </div>
          </div>
          <!-- 卡片 3: 重排调用 -->
          <div class="cost-card card-purple">
            <div class="cost-card-icon"><i class="fa-solid fa-arrows-split-up-and-left"></i></div>
            <div class="cost-card-content">
              <span class="cost-label">累计 Rerank 重新排序调用</span>
              <span class="cost-val">{{ (costStats.rerankCalls || 0).toLocaleString() }} <small>次</small></span>
              <span class="cost-sub">{{ (costStats.rerankTokens || 0).toLocaleString() }} Tokens · 约 ￥{{ (costStats.rerankCostYuan || 0).toFixed(4) }} 元</span>
            </div>
          </div>
          <!-- 卡片 4: 综合治理预估费用 -->
          <div class="cost-card card-amber">
            <div class="cost-card-icon"><i class="fa-solid fa-receipt"></i></div>
            <div class="cost-card-content">
              <span class="cost-label">知识库累计治理总费用</span>
              <span class="cost-val text-amber">￥{{ (costStats.estimatedCostYuan || 0).toFixed(4) }} <small>元</small></span>
              <span class="cost-sub">嵌入 + 重排序综合账单</span>
            </div>
          </div>
        </div>

        <!-- 多格式解析与 OCR 治理状态 -->
        <div class="governance-details-grid">
          <div class="gov-card">
            <div class="gov-card-header">
              <i class="fa-solid fa-file-shield text-blue"></i>
              <h4>多格式文档解析与结构化提取能力 (Phase P3)</h4>
            </div>
            <div class="gov-card-body">
              <div class="format-chips-list">
                <span class="format-chip active"><i class="fa-solid fa-table"></i> CSV / TSV 表头自动透传</span>
                <span class="format-chip active"><i class="fa-solid fa-file-word"></i> Word DOCX (OOXML 结构化解析)</span>
                <span class="format-chip active"><i class="fa-solid fa-file-pdf"></i> PDF (原生字符流提取 + 扫描件判定)</span>
                <span class="format-chip active"><i class="fa-solid fa-code"></i> JSON / TXT / Markdown (智能编码探测)</span>
              </div>
              <p class="gov-card-tip">
                <i class="fa-solid fa-circle-check text-emerald"></i>
                表格表头透传算法确保每一行切片均包含完整列头语义，杜绝传统分块后数据行上下文丢失的缺陷。
              </p>
            </div>
          </div>

          <div class="gov-card">
            <div class="gov-card-header">
              <i class="fa-solid fa-eye text-purple"></i>
              <h4>可插拔 OCR 引擎适配状态 (本地部署 PaddleOCR / 在线云端 API 双模)</h4>
            </div>
            <div class="gov-card-body">
              <div class="ocr-status-row">
                <span class="ocr-status-badge" :class="costStats?.ocrStatus?.enabled ? 'enabled' : 'disabled'">
                  <i :class="costStats?.ocrStatus?.enabled ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-pause'"></i>
                  {{ costStats?.ocrStatus?.enabled ? 'OCR 服务就绪 (' + (costStats?.ocrStatus?.provider || 'LOCAL_PADDLE') + ')' : 'OCR 插件处于休眠/降级模式' }}
                </span>
                <span class="ocr-feature-tag">双模灵活选择：本地部署 PaddleOCR (数据不出网) / 在线云端 API (零运维)</span>
                <span class="ocr-feature-tag">扫描件自动判定 (页均字符 &lt; 50)</span>
              </div>
              <p class="gov-card-tip">
                支持【选项 1：本地部署 PaddleOCR 容器】（100% 离线内网）与【选项 2：在线云端 API / 通义千问-VL】（开箱即用免安装环境）双模自由配置。当检测到影印扫描件 PDF 或图片时智能路由执行文字转写；未启用时自动平滑降级并保留原始元数据。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <KnowledgeGrantDialog :open="grantDialogOpen && !!selectedKb" :kb="selectedKb" @close="grantDialogOpen = false" />
    <!-- 分块预览 -->
    <div class="modal-backdrop" :class="{ open: !!chunkPreview }" @click.self="chunkPreview = null">
      <div class="modal-dialog" style="max-width: 860px;">
        <div class="modal-header">
          <h3>分块预览 - {{ chunkPreview?.fileName }}</h3>
          <button class="btn-modal-close" @click="chunkPreview = null"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div v-if="chunkPreview" class="modal-body chunk-preview-body">
          <div class="chunk-preview-stats">
            <span>{{ chunkPreview.customized ? '自定义分块' : '默认分块' }}</span>
            <span>原文 {{ chunkPreview.textChars }} 字</span>
            <span>共 <strong>{{ chunkPreview.chunkCount }}</strong> 块</span>
            <span v-if="chunkPreview.parentCount">父块 {{ chunkPreview.parentCount }} 个</span>
            <span>平均 {{ chunkPreview.avgChars }} 字，最长 {{ chunkPreview.maxChars }} 字</span>
            <span v-if="chunkPreview.scanned">扫描件，已走 OCR</span>
          </div>
          <p class="chunk-settings-hint">只解析和切片，没有入库。{{ chunkPreview.truncated ? `下面显示前 ${chunkPreview.chunks.length} 块。` : '' }}检索时用「上下文标题 + 内容」，父子分块命中后把整个父块交给模型。</p>
          <div v-for="c in chunkPreview.chunks" :key="c.index" class="chunk-preview-item">
            <div class="chunk-preview-meta">
              <span>#{{ c.index }}</span>
              <span>{{ c.charCount }} 字</span>
              <span v-if="c.parentNo">父块 {{ c.parentNo }}（{{ c.parentCharCount }} 字）</span>
              <span v-if="c.contextTitle" class="chunk-preview-title">{{ c.contextTitle }}</span>
            </div>
            <pre class="chunk-preview-content">{{ c.content }}</pre>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="chunkPreview = null">关闭</button>
          <button type="button" class="btn-create-agent" :disabled="uploading" @click="chunkPreview = null; executeUpload()">
            <i class="fa-solid fa-arrow-up-from-bracket"></i> <span>按这个设置上传</span>
          </button>
        </div>
      </div>
    </div>
    <!-- 模态框 1: 创建/编辑知识库 -->
    <div class="modal-backdrop" :class="{ open: kbModalOpen }">
      <div class="modal-dialog kb-form-dialog">
        <div class="modal-header">
          <h3>{{ kbForm.id ? '编辑知识库配置' : (kbForm.provider === 'SPRING_AI' ? '新建通用知识库' : '新建 Dify 知识库') }}</h3>
          <button class="btn-modal-close" @click="kbModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="saveKnowledgeBase">
          <div class="modal-body kb-form-cols">
            <!-- 左栏：基本信息 -->
            <div class="kb-form-col">
            <div class="form-group">
              <label class="form-label">知识库名称 *</label>
              <input v-model="kbForm.name" class="form-control-styled" placeholder="例如：产品知识库、售后排障手册..." required>
            </div>

            <!-- Embedding 向量模型 -->
            <div class="form-group">
              <label class="form-label">向量模型</label>
              <div class="embedding-model-box">
                <!-- 内置引擎展示当前生效的向量模型 -->
                <div v-if="kbForm.provider === 'SPRING_AI'" class="embedding-model-item">
                  <template v-if="activeEmbedding.configured">
                    <div class="model-info-row">
                      <span class="model-name"><i class="fa-solid fa-cube"></i> {{ activeEmbedding.modelName }}（{{ activeEmbedding.dimension }} 维）</span>
                      <span class="tag-recommend">当前生效</span>
                    </div>
                    <div class="model-desc">
                      使用模型网关中已激活的向量模型「{{ activeEmbedding.name }}」。内置引擎的知识库统一使用该模型，如需更换请到「模型网关 → 向量模型」切换激活配置。
                    </div>
                  </template>
                  <template v-else>
                    <div class="model-info-row">
                      <span class="model-name"><i class="fa-solid fa-cube"></i> 未配置向量模型</span>
                      <span class="tag-recommend">需配置</span>
                    </div>
                    <div class="model-desc">
                      尚未在「模型网关 → 向量模型」中激活任何配置，文档将无法生成语义向量。请先配置并激活一个向量模型。
                      <router-link v-if="isSuperAdmin" to="/dashboard?tab=gateway-embedding" class="kb-gateway-link" @click="kbModalOpen = false">去配置向量模型 →</router-link>
                    </div>
                  </template>
                </div>

                <!-- Dify 引擎展示 Dify 通义模型 -->
                <div v-else class="embedding-model-item">
                  <div class="model-info-row">
                    <span class="model-name"><i class="fa-solid fa-cube text-blue"></i> text-embedding-v3</span>
                    <span class="tag-recommend">Dify 官方推荐</span>
                  </div>
                  <div class="model-desc">
                    通义千问高质量向量模型 (Provider: 通义千问)，适配 Dify 高精度语义切片与向量索引。
                  </div>
                </div>

                <div v-if="kbForm.id" class="input-hint text-amber" style="margin-top: 6px;">
                  <i class="fa-solid fa-circle-info"></i> {{ kbForm.provider === 'SPRING_AI' ? '提示：在模型网关切换向量模型后，已入库文档需要重新索引才能按新模型检索' : 'Dify 规则：已建立知识库的 Embedding 模型在初始化后不可变更' }}
                </div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">业务功能与描述</label>
              <textarea
                v-model="kbForm.description"
                class="form-control-styled"
                rows="5"
                placeholder="详细说明此知识库包含的资料范围及使用场景..."
              ></textarea>
            </div>
            </div>

            <!-- 右栏：检索设置 -->
            <div class="kb-form-col">
            <!-- 检索设置 (混合检索 / 向量检索 / 全文检索) -->
            <div class="form-group">
              <label class="form-label">检索方式 *</label>
              <div class="retrieval-method-grid">
                <div
                  class="retrieval-card"
                  :class="{ active: kbForm.searchMethod === 'hybrid_search' }"
                  @click="kbForm.searchMethod = 'hybrid_search'"
                >
                  <div class="retrieval-card-top">
                    <i class="fa-solid fa-layer-group"></i>
                    <span class="retrieval-card-title">混合检索 (Hybrid)</span>
                    <span class="tag-recommend">推荐</span>
                  </div>
                  <p class="retrieval-card-desc">结合向量检索与全文检索双路召回并融合排序，精度与泛化能力最佳</p>
                </div>
                <div
                  class="retrieval-card"
                  :class="{ active: kbForm.searchMethod === 'semantic_search' }"
                  @click="kbForm.searchMethod = 'semantic_search'"
                >
                  <div class="retrieval-card-top">
                    <i class="fa-solid fa-brain"></i>
                    <span class="retrieval-card-title">向量检索 (Semantic)</span>
                  </div>
                  <p class="retrieval-card-desc">生成查询向量并搜索最相似文本分段，擅长理解语义、意图和近义表达</p>
                </div>
                <div
                  class="retrieval-card"
                  :class="{ active: kbForm.searchMethod === 'full_text_search' }"
                  @click="kbForm.searchMethod = 'full_text_search'"
                >
                  <div class="retrieval-card-top">
                    <i class="fa-solid fa-font"></i>
                    <span class="retrieval-card-title">全文检索 (Full-text)</span>
                  </div>
                  <p class="retrieval-card-desc">基于传统分词与倒排索引，擅长精准匹配专有名词、产品型号与特定编号</p>
                </div>
              </div>
            </div>

            <!-- 检索参数微调 -->
            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">Top K 召回条数: <strong>{{ kbForm.topK }}</strong> 条</label>
                <div class="slider-control-row">
                  <input
                    type="range"
                    v-model.number="kbForm.topK"
                    min="1"
                    max="10"
                    step="1"
                    class="form-range-styled"
                  >
                  <span class="slider-num-pill">{{ kbForm.topK }}</span>
                </div>
                <div class="input-hint">向智能体对话上下文注入的最佳匹配段落数（建议 3~5）</div>
              </div>

            </div>

            <!-- 混合检索重排与权重设置 -->
            <div v-if="kbForm.searchMethod === 'hybrid_search'" class="hybrid-rerank-container">
              <div class="rerank-mode-header">
                <label class="form-label" style="margin-bottom: 0;">
                  <i class="fa-solid fa-sliders text-blue"></i> 混合检索重排机制 (Reranking)
                </label>
                <div class="rerank-mode-tabs">
                  <button
                    type="button"
                    class="mode-tab-btn"
                    :class="{ active: kbForm.rerankMode === 'weighted_score' }"
                    @click="kbForm.rerankMode = 'weighted_score'"
                  >
                    <i class="fa-solid fa-scale-balanced"></i> 权重设置 (推荐)
                  </button>
                  <button
                    type="button"
                    class="mode-tab-btn"
                    :class="{ active: kbForm.rerankMode === 'reranking_model' }"
                    :disabled="formRerankLocked"
                    :title="formRerankLocked ? '请先在模型网关配置并生效 Rerank 模型' : ''"
                    @click="kbForm.rerankMode = 'reranking_model'"
                  >
                    <i class="fa-solid fa-arrows-spin"></i> Rerank 模型
                  </button>
                </div>
              </div>

              <p v-if="formRerankLocked" class="rerank-locked-hint">
                <i class="fa-solid fa-circle-info"></i>
                尚未配置 Rerank 模型，暂时不能选择「Rerank 模型」。{{ isSuperAdmin ? '' : '请联系超级管理员在模型网关中配置。' }}
                <router-link v-if="isSuperAdmin" to="/dashboard?tab=gateway-rerank" class="kb-gateway-link" @click="kbModalOpen = false">去配置 Rerank 模型 →</router-link>
              </p>

              <!-- 方案 1: 权重设置 (Weighted score) -->
              <div v-if="kbForm.rerankMode === 'weighted_score'" class="weights-control-card">
                <div class="weights-labels-row">
                  <div class="weight-label-item">
                    <span class="weight-title"><i class="fa-solid fa-brain"></i> 语义检索权重 (Vector)</span>
                    <span class="weight-value">{{ Math.round((kbForm.vectorWeight || 0.5) * 100) }}% ({{ kbForm.vectorWeight || 0.5 }})</span>
                  </div>
                  <div class="weight-label-item" style="text-align: right;">
                    <span class="weight-title"><i class="fa-solid fa-font"></i> 关键字检索权重 (Keyword)</span>
                    <span class="weight-value" style="color: #10b981;">{{ Math.round((kbForm.keywordWeight || 0.5) * 100) }}% ({{ kbForm.keywordWeight || 0.5 }})</span>
                  </div>
                </div>

                <div class="weight-slider-wrap">
                  <input
                    type="range"
                    v-model.number="kbForm.vectorWeight"
                    min="0.1"
                    max="0.9"
                    step="0.1"
                    class="form-range-styled weight-range"
                    @input="onVectorWeightChange"
                  >
                </div>

                <div class="weights-ratio-bar">
                  <div class="ratio-segment vector-segment" :style="{ width: ((kbForm.vectorWeight || 0.5) * 100) + '%' }">
                    语义 {{ Math.round((kbForm.vectorWeight || 0.5) * 100) }}%
                  </div>
                  <div class="ratio-segment keyword-segment" :style="{ width: ((kbForm.keywordWeight || 0.5) * 100) + '%' }">
                    关键词 {{ Math.round((kbForm.keywordWeight || 0.5) * 100) }}%
                  </div>
                </div>

                <div class="input-hint">
                  <i class="fa-solid fa-circle-info"></i> 默认 5:5：语义检索保障换一种说法也能找到，关键词检索保障专有名词、参数、文件名精确命中。产品手册、FAQ 这类术语多的知识库可调高关键词权重。
                </div>
              </div>

              <!-- 方案 2: Rerank 模型 (Reranking model) -->
              <div v-else class="rerank-model-card">
                <template v-if="kbForm.provider !== 'SPRING_AI'">
                  <div class="model-info-row">
                    <span class="model-name"><i class="fa-solid fa-arrows-spin"></i> {{ kbForm.rerankModel || 'qwen3-rerank' }}</span>
                    <span class="tag-recommend">Dify 配置</span>
                  </div>
                  <div class="model-desc">由 Dify 调用这个模型重新排序，需要先在 Dify 中配置好该模型。</div>
                </template>
                <template v-else-if="activeRerank.configured">
                  <div class="model-info-row">
                    <span class="model-name"><i class="fa-solid fa-arrows-spin"></i> {{ activeRerank.modelName }}</span>
                    <span class="tag-recommend">当前生效</span>
                  </div>
                  <div class="model-desc">
                    使用模型网关中生效的 Rerank 配置「{{ activeRerank.name }}」对候选切片重新排序，按用量计费。调用失败时自动退回融合排序。
                  </div>
                </template>
                <template v-else>
                  <div class="model-info-row">
                    <span class="model-name"><i class="fa-solid fa-arrows-spin"></i> 未配置 Rerank 模型</span>
                    <span class="tag-recommend">需配置</span>
                  </div>
                  <div class="model-desc">当前生效的配置已不存在，检索会退回融合排序。请重新配置 Rerank 模型，或改用权重设置。</div>
                </template>
              </div>
            </div>

            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="kbModalOpen = false">取消</button>

            <button type="submit" class="btn-create-agent" :disabled="savingKb">
              <i :class="savingKb ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
              <span>{{ savingKb ? '正在提交 Dify 同步...' : (kbForm.id ? '保存配置修改' : '立即创建知识库') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <AliasGenDialog
      :open="aliasGenOpen"
      :kb-id="selectedKb?.id || ''"
      :selected-ids="faqSelected"
      :category="selectedFaqCategory"
      @close="aliasGenOpen = false"
      @started="loadAliasPendingCount"
    />

    <FaqBatchImport
      :open="faqImportOpen"
      :kb-id="selectedKb?.id || ''"
      @close="faqImportOpen = false"
      @imported="onFaqImported"
    />

    <!-- 模态框 2: 新增/编辑 FAQ 问答 -->
    <div class="modal-backdrop" :class="{ open: faqModalOpen }">
      <div class="modal-dialog faq-modal">
        <div class="modal-header">
          <h3>{{ faqForm.id ? '编辑问答 (FAQ)' : '新增问答 (FAQ)' }}</h3>
          <button class="btn-modal-close" :disabled="savingFaq" @click="closeFaqModal"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form @submit.prevent="saveFaq">
          <div class="modal-body faq-modal-body">
            <p v-if="faqPreview" class="section-hint">AI 助手已填入草稿，可以修改，确认后才会保存。</p>
            <p v-if="faqPreview && typeof faqPreview.formData?.enabled === 'boolean'" class="section-hint">
              问答状态将改为{{ faqPreview.formData.enabled ? '启用' : '停用' }}
            </p>
            <p v-if="faqPreviewError" role="alert">{{ faqPreviewError }}</p>

            <div class="faq-modal-cols">
              <!-- 左栏：怎么问 -->
              <section class="faq-col">
                <div class="faq-col-title"><span class="badge-q">问</span> 顾客怎么问</div>

                <div class="form-group">
                  <label class="form-label">标准问题 *</label>
                  <input
                    v-model="faqForm.question"
                    ref="faqQuestionInput"
                    class="form-control-styled"
                    placeholder="例如：1 层有什么店？"
                    required
                  >
                </div>

                <div v-if="!faqPreview" class="form-group">
                  <div class="faq-alias-label-row">
                    <label class="form-label">相似问法 <span class="faq-alias-count">{{ faqAliasLines().length }} / {{ MAX_FAQ_ALIASES }}</span></label>
                    <button type="button" class="faq-alias-ai" :disabled="suggestingAlias || !faqForm.question.trim() || faqAliasLines().length >= MAX_FAQ_ALIASES"
                            title="用后台生成模型想几个问法，填进下面，保存时才生效" @click="suggestAliases">
                      <i :class="suggestingAlias ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-wand-magic-sparkles'"></i> AI 帮我想
                    </button>
                  </div>
                  <div class="faq-alias-list">
                    <div v-for="(a, i) in faqForm.aliasList" :key="i" class="faq-alias-item">
                      <span class="faq-alias-no">{{ i + 1 }}</span>
                      <input v-model="faqForm.aliasList[i]" class="faq-alias-input" maxlength="200" placeholder="另一种问法">
                      <button type="button" class="faq-alias-del" title="删除这个问法" @click="faqForm.aliasList.splice(i, 1)">
                        <i class="fa-solid fa-xmark"></i>
                      </button>
                    </div>
                    <button v-if="faqForm.aliasList.length < MAX_FAQ_ALIASES" type="button" class="faq-alias-add" @click="addAliasRow">
                      <i class="fa-solid fa-plus"></i> 添加问法
                    </button>
                  </div>
                  <p class="faq-field-tip">换个说法问也能直接命中这条答案。数字、型号要和标准问题一致。</p>
                </div>

                <div class="form-group">
                  <label class="form-label">分类 *</label>
                  <input
                    v-model="faqForm.category"
                    class="form-control-styled"
                    list="faqFormCategoryOptions"
                    maxlength="64"
                    placeholder="选一个已有分类，或直接输入新分类"
                    required
                  >
                  <datalist id="faqFormCategoryOptions">
                    <option v-for="c in faqCategoryOptions" :key="c" :value="c"></option>
                  </datalist>
                </div>

                <label v-if="!faqPreview" class="faq-strict-row">
                  <span class="faq-strict-text">
                    <strong>仅按审核问法直答</strong>
                    <span>只有标准问题和相似问法原样命中才直答，适合资格、期限、否定这类不能猜的条目</span>
                  </span>
                  <span class="switch switch-sm">
                    <input v-model="faqForm.directStrict" type="checkbox">
                    <span class="slider-toggle"></span>
                  </span>
                </label>
              </section>

              <!-- 右栏：怎么答 -->
              <section class="faq-col">
                <div class="faq-col-title"><span class="badge-a">答</span> 标准回答</div>

                <div class="form-group">
                  <label class="form-label">回答内容 *</label>
                  <textarea
                    v-model="faqForm.answer"
                    class="form-control-styled faq-answer-input"
                    rows="7"
                    placeholder="直接给结论，保留数字、单位和条件；支持换行和 Markdown"
                    required
                  ></textarea>
                </div>

                <!-- FAQ 图片附件上传与联网图片支持 -->
                <div class="form-group">
                  <div class="faq-upload-label-row">
                    <label class="form-label">图片 <span class="faq-alias-count">{{ faqForm.imageUrls.length }} / {{ MAX_FAQ_IMAGES }}</span></label>
                    <label
                      class="btn-upload-faq-img"
                      :class="{ disabled: uploadingFaqImg || faqForm.imageUrls.length >= MAX_FAQ_IMAGES }"
                    >
                      <i :class="uploadingFaqImg ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-image'"></i>
                      <span>{{ uploadingFaqImg ? '上传中...' : '上传' }}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        style="display: none;"
                        :disabled="uploadingFaqImg || faqForm.imageUrls.length >= MAX_FAQ_IMAGES"
                        @change="handleFaqImageUpload"
                      >
                    </label>
                  </div>

                  <!-- 联网图片直链录入 -->
                  <div class="faq-video-url-row">
                    <input
                      v-model="externalImageUrlInput"
                      type="url"
                      class="form-control-styled faq-video-url-input"
                      placeholder="或粘贴图片链接 https://…"
                      :disabled="faqForm.imageUrls.length >= MAX_FAQ_IMAGES"
                      @keydown.enter.prevent="addExternalFaqImage"
                    >
                    <button
                      type="button"
                      class="btn-add-video-url"
                      :disabled="!externalImageUrlInput.trim() || faqForm.imageUrls.length >= MAX_FAQ_IMAGES"
                      @click="addExternalFaqImage"
                    >
                      <i class="fa-solid fa-link"></i> 添加
                    </button>
                  </div>

                  <div v-if="faqForm.imageUrls && faqForm.imageUrls.length > 0" class="faq-form-imgs-preview">
                    <div v-for="(imgUrl, idx) in faqForm.imageUrls" :key="imgUrl + idx" class="faq-form-img-chip">
                      <img :src="imgUrl" alt="预览" referrerpolicy="no-referrer" @click="previewImage(imgUrl)">
                      <span v-if="isExternalUrl(imgUrl)" class="faq-img-ext-badge" title="联网图片链接">外链</span>
                      <button type="button" class="btn-del-chip" title="删除图片" @click="removeFaqImage(idx)">
                        <i class="fa-solid fa-xmark"></i>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- FAQ 视频附件上传 / 外部链接 -->
                <div class="form-group">
                  <div class="faq-upload-label-row">
                    <label class="form-label">视频 <span class="faq-alias-count">{{ faqForm.videoUrls.length }} / {{ MAX_FAQ_VIDEOS }}</span> <span class="faq-field-tip">单个 ≤ {{ MAX_FAQ_VIDEO_MB }}MB</span></label>
                    <label
                      class="btn-upload-faq-img btn-upload-faq-video"
                      :class="{ disabled: uploadingFaqVideo || faqForm.videoUrls.length >= MAX_FAQ_VIDEOS }"
                    >
                      <i :class="uploadingFaqVideo ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-film'"></i>
                      <span>{{ uploadingFaqVideo ? `上传中 ${faqVideoUploadProgress}%` : '上传' }}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                        style="display: none;"
                        :disabled="uploadingFaqVideo || faqForm.videoUrls.length >= MAX_FAQ_VIDEOS"
                        @change="handleFaqVideoUpload"
                      >
                    </label>
                  </div>

                  <!-- 上传进度条 -->
                  <div v-if="uploadingFaqVideo" class="faq-video-progress-wrap">
                    <div class="faq-video-progress-bar">
                      <div class="faq-video-progress-fill" :style="{ width: faqVideoUploadProgress + '%' }"></div>
                    </div>
                    <span class="faq-video-progress-text">{{ faqVideoUploadProgress }}%</span>
                  </div>

                  <!-- 外部视频直链录入 -->
                  <div class="faq-video-url-row">
                    <input
                      v-model="externalVideoUrlInput"
                      type="url"
                      class="form-control-styled faq-video-url-input"
                      placeholder="或粘贴视频链接 https://…"
                      :disabled="faqForm.videoUrls.length >= MAX_FAQ_VIDEOS"
                      @keydown.enter.prevent="addExternalFaqVideo"
                    >
                    <button
                      type="button"
                      class="btn-add-video-url"
                      :disabled="!externalVideoUrlInput.trim() || faqForm.videoUrls.length >= MAX_FAQ_VIDEOS"
                      @click="addExternalFaqVideo"
                    >
                      <i class="fa-solid fa-link"></i> 添加
                    </button>
                  </div>

                  <div v-if="faqForm.videoUrls && faqForm.videoUrls.length > 0" class="faq-form-videos-preview">
                    <div v-for="(vidUrl, idx) in faqForm.videoUrls" :key="vidUrl + idx" class="faq-form-video-chip">
                      <button
                        type="button"
                        class="faq-form-video-thumb"
                        title="点击试播视频"
                        @click="previewVideo(vidUrl)"
                      >
                        <video :src="vidUrl" muted preload="metadata"></video>
                        <span class="faq-thumb-play"><i class="fa-solid fa-play"></i></span>
                      </button>
                      <div class="faq-form-video-info">
                        <span class="faq-form-video-name" :title="vidUrl">{{ formatVideoLabel(vidUrl, idx) }}</span>
                        <span class="faq-form-video-tag" :class="{ external: isExternalUrl(vidUrl) }">
                          {{ isExternalUrl(vidUrl) ? '外部链接' : '本地上传' }}
                        </span>
                      </div>
                      <button type="button" class="btn-del-chip" title="删除视频" @click="removeFaqVideo(idx)">
                        <i class="fa-solid fa-xmark"></i>
                      </button>
                    </div>
                  </div>

                  <p class="faq-media-hint">
                    图片和视频不参与检索，命中这条 FAQ 时随回答一起展示（多图轮播、多视频连播）。视频支持 MP4 / WEBM / MOV。
                  </p>
                </div>
              </section>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" :disabled="savingFaq" @click="closeFaqModal">{{ faqPreview ? '返回卡片' : '取消' }}</button>
            <button type="submit" class="btn-create-agent" :disabled="savingFaq">
              <i :class="savingFaq ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
              <span>{{ savingFaq ? '保存并同步中...' : (faqPreview ? '确认并保存' : (faqForm.id ? '保存修改' : '保存并向量化')) }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 模态框 3: 删除确认弹窗 -->
    <div class="modal-backdrop" :class="{ open: deleteModalOpen }">
      <div class="modal-dialog" style="max-width: 420px;">
        <div class="modal-header">
          <h3>删除确认</h3>
          <button class="btn-modal-close" @click="deleteModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body" style="padding: 20px 24px;">
          <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.6;">
            确定要彻底删除 <strong>{{ pendingDeleteTitle }}</strong> 吗？
            <br>
            <span style="color: var(--accent-rose); font-size: 12.5px;">此操作将同步清理 Dify 对应的外部数据集/文档切片，不可撤销！</span>
          </p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="deleteModalOpen = false">取消</button>
          <button type="button" class="btn-danger-confirm" :disabled="deleting" @click="executeDelete">
            {{ deleting ? '删除中...' : '确认彻底删除' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 图片大图灯箱预览 -->
    <div v-if="previewImgUrl" class="image-lightbox-overlay" @click="previewImgUrl = null">
      <div class="image-lightbox-box" @click.stop>
        <img :src="previewImgUrl" alt="大图预览" referrerpolicy="no-referrer">
        <button class="btn-lightbox-close" @click="previewImgUrl = null">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>

    <!-- 视频试播灯箱预览 -->
    <div v-if="previewVideoUrl" class="image-lightbox-overlay" @click="previewVideoUrl = null">
      <div class="video-lightbox-box" @click.stop>
        <video :src="previewVideoUrl" controls autoplay playsinline class="video-lightbox-player"></video>
        <div class="video-lightbox-bar">
          <span class="video-lightbox-url" :title="previewVideoUrl">{{ previewVideoUrl }}</span>
          <a :href="previewVideoUrl" target="_blank" rel="noopener" class="video-lightbox-ext">
            <i class="fa-solid fa-up-right-from-square"></i> 新窗口打开
          </a>
        </div>
        <button class="btn-lightbox-close" @click="previewVideoUrl = null">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>

    <!-- 模态框 4: GraphRAG 实体拓扑知识图谱 -->
    <div class="modal-backdrop" :class="{ open: showGraphModal }">
      <div class="modal-dialog modal-graph-dialog">
        <div class="modal-header">
          <div class="graph-modal-title">
            <i class="fa-solid fa-circle-nodes text-cyan"></i>
            <div>
              <h3>GraphRAG 实体关系拓扑网络</h3>
              <span class="graph-modal-subtitle">从知识库分块自动抽取的实体-谓词-实体三元组 (Subject-Predicate-Object)</span>
            </div>
          </div>
          <button class="btn-modal-close" @click="showGraphModal = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body graph-modal-body">
          <div v-if="loadingGraph" class="graph-loading-state">
            <i class="fa-solid fa-spinner fa-spin fa-2x text-cyan"></i>
            <p>正在装载实体关系拓扑与图谱索引...</p>
          </div>
          <div v-else class="graph-content-layout">
            <!-- 统计指标条与搜索过滤 -->
            <div class="graph-toolbar">
              <div class="graph-stats-pills">
                <span class="graph-stat-pill">
                  <i class="fa-solid fa-dice-d20 text-cyan"></i>
                  实体节点 (Entities): <strong>{{ (knowledgeGraphData.entityCount || 0).toLocaleString() }}</strong>
                </span>
                <span class="graph-stat-pill">
                  <i class="fa-solid fa-share-nodes text-purple"></i>
                  关系三元组 (Triplets): <strong>{{ (knowledgeGraphData.totalTriplets || 0).toLocaleString() }}</strong>
                </span>
              </div>
              <div class="graph-search-wrap">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input
                  type="text"
                  v-model="graphSearchQuery"
                  class="form-control-styled graph-search-input"
                  @input="searchGraphLater"
                  placeholder="搜索实体或关系，如：智能体、模型、PostgreSQL..."
                />
                <button v-if="graphSearchQuery" class="btn-clear-graph-search" @click="graphSearchQuery = ''; graphPage = 1; loadGraphPage()">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>

            <!-- 三元组列表 -->
            <div class="triplets-list-scroll" :class="{ 'is-loading': graphPageLoading }">
              <div v-if="filteredGraphEdges.length === 0" class="graph-empty-state">
                <i class="fa-solid fa-circle-nodes fa-2x" style="opacity: 0.3; margin-bottom: 8px;"></i>
                <p>{{ (knowledgeGraphData.totalTriplets || 0) === 0 ? '当前知识库暂无抽取的实体三元组。文档切片入库时将自动提取实体与语义关系。' : '未找到匹配的实体或关系' }}</p>
              </div>
              <div
                v-for="(edge, eIdx) in filteredGraphEdges"
                :key="graphPage + '-' + eIdx"
                class="graph-triplet-card"
              >
                <div class="triplet-main-row">
                  <span class="node-badge source-node">
                    <i class="fa-solid fa-cube"></i> {{ edge.source }}
                  </span>
                  <div class="predicate-arrow">
                    <span class="predicate-line"></span>
                    <span class="predicate-label">{{ edge.predicate }}</span>
                    <i class="fa-solid fa-chevron-right arrow-head"></i>
                  </div>
                  <span class="node-badge target-node">
                    <i class="fa-solid fa-circle-dot"></i> {{ edge.target }}
                  </span>
                </div>
                <div v-if="edge.sourceChunk" class="triplet-source-chunk">
                  <i class="fa-solid fa-quote-left"></i>
                  <span>{{ edge.sourceChunk }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="!loadingGraph && graphTotal" class="logs-pager graph-pager">
          <div class="logs-pager-info">
            <span>共 {{ graphTotal.toLocaleString() }} 条{{ graphSearchQuery.trim() ? '（搜索结果）' : '' }}</span>
            <select v-model.number="graphPageSize" class="logs-size-select" @change="graphPage = 1; loadGraphPage()">
              <option :value="10">10 条/页</option>
              <option :value="20">20 条/页</option>
              <option :value="50">50 条/页</option>
            </select>
          </div>
          <div class="logs-pager-controls">
            <button type="button" :disabled="graphPage <= 1 || graphPageLoading" @click="graphPage--; loadGraphPage()"><i class="fa-solid fa-chevron-left"></i> 上一页</button>
            <span class="logs-page-indicator">第 {{ graphPage }} / {{ graphTotalPages }} 页</span>
            <button type="button" :disabled="graphPage >= graphTotalPages || graphPageLoading" @click="graphPage++; loadGraphPage()">下一页 <i class="fa-solid fa-chevron-right"></i></button>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="showGraphModal = false">关闭</button>
        </div>
      </div>
    </div>

    <!-- 模态框 5: 100% 私有化离线闭环自检报告 -->
    <div class="modal-backdrop" :class="{ open: showOfflineModal }">
      <div class="modal-dialog modal-offline-dialog">
        <div class="modal-header">
          <div class="offline-modal-title">
            <i class="fa-solid fa-shield-halved text-emerald"></i>
            <div>
              <h3>100% 私有化全离线闭环模式自检报告</h3>
              <span class="offline-modal-subtitle">验证所有检索、向量化、重排与解析算子完全运行于本地局域网，无任何外部公网依赖</span>
            </div>
          </div>
          <button class="btn-modal-close" @click="showOfflineModal = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body offline-modal-body">
          <div v-if="loadingOfflineReport" class="graph-loading-state">
            <i class="fa-solid fa-spinner fa-spin fa-2x text-emerald"></i>
            <p>正在诊断本地向量库、算子与离线服务状态...</p>
          </div>
          <div v-else-if="offlineReport" class="offline-content-layout">
            <!-- 总览卡片 -->
            <div class="offline-overview-banner" :class="{ 'banner-ready': offlineReport.airGappedReady }">
              <div class="overview-left">
                <i class="fa-solid" :class="offlineReport.airGappedReady ? 'fa-circle-check text-emerald fa-2x' : 'fa-triangle-exclamation text-amber fa-2x'"></i>
                <div>
                  <h4>{{ offlineReport.airGappedReady ? '全链路离线就绪 (100% Air-Gapped Ready)' : '离线配置待优化' }}</h4>
                  <p>{{ offlineReport.summary }}</p>
                </div>
              </div>
              <div class="overview-badges">
                <span class="badge-air-gapped">
                  <i class="fa-solid fa-network-wired"></i>
                  局域网/内网纯净
                </span>
                <span class="badge-air-gapped">
                  <i class="fa-solid fa-lock"></i>
                  数据零出境
                </span>
              </div>
            </div>

            <!-- 6 大组件诊断卡片网格 -->
            <div class="offline-components-grid">
              <div
                v-for="comp in offlineReport.components"
                :key="comp.componentName"
                class="offline-component-card"
                :class="{ 'card-ready': comp.ready, 'card-warn': !comp.ready }"
              >
                <div class="comp-header">
                  <div class="comp-name-box">
                    <span class="comp-status-dot" :class="comp.ready ? 'dot-green' : 'dot-red'"></span>
                    <strong class="comp-name">{{ comp.componentName }}</strong>
                  </div>
                  <span class="comp-tag" :class="comp.ready ? 'tag-local' : 'tag-warn'">
                    {{ comp.ready ? '本地就绪' : '检查警告' }}
                  </span>
                </div>
                <div class="comp-type-label">
                  <i class="fa-solid fa-microchip"></i> {{ comp.implementationType }}
                </div>
                <p class="comp-desc">{{ comp.description }}</p>
              </div>
            </div>
          </div>
          <div v-else class="graph-empty-state">
            <p>暂无离线自检数据</p>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="showOfflineModal = false">关闭报告</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { confirmDialog } from '../composables/useConfirm'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { clearAssistantResource, setAssistantResource } from '../composables/useAssistantContext'
import {
  animateFieldType,
  assistantPreview,
  animateTextInput,
  finishCopilotHud,
  highlightFieldStep,
  pressElement,
  showCopilotHud,
  sleep,
  spotlightElement,
  submitAssistantCard
} from '../composables/useAssistantUiBridge'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import KbAvatar from './KbAvatar.vue'
import KnowledgeEvalPanel from './KnowledgeEvalPanel.vue'
import KnowledgeGrantDialog from './KnowledgeGrantDialog.vue'
import KnowledgeDocumentDetail from './KnowledgeDocumentDetail.vue'
import KnowledgeFigureSettings from './KnowledgeFigureSettings.vue'
import KnowledgeImageItems from './KnowledgeImageItems.vue'
import KnowledgeEntityPanel from './KnowledgeEntityPanel.vue'
import ReferenceFigures from './ReferenceFigures.vue'
import KnowledgeQaReview from './KnowledgeQaReview.vue'
import FaqBatchImport from './FaqBatchImport.vue'
import AliasGenDialog from './AliasGenDialog.vue'
import KnowledgeAliasReview from './KnowledgeAliasReview.vue'
import KnowledgeChunkIndexReview from './KnowledgeChunkIndexReview.vue'
import KnowledgeCorrectionReview from './KnowledgeCorrectionReview.vue'
import KnowledgeOpsPanel from './KnowledgeOpsPanel.vue'
import { downloadFile } from '../utils/download'
import { accountLabel } from '../composables/useAccountOptions'

const props = defineProps({
  active: {
    type: Boolean,
    default: false
  },
  user: {
    type: Object,
    default: () => ({})
  },
  currentUser: {
    type: Object,
    default: () => ({})
  },
  isSuperAdmin: {
    type: Boolean,
    default: false
  },
  // 本页管理的知识来源：SPRING_AI 通用知识库 / DIFY Dify 知识库，两者分页面管理、互不混用
  provider: {
    type: String,
    default: 'SPRING_AI'
  }
})

const { showToast } = useToast()

const isDifyPage = computed(() => props.provider === 'DIFY')
const pageTitle = computed(() => (isDifyPage.value ? 'Dify 知识库' : '通用知识库'))

const effectiveUser = computed(() => {
  if (props.user && Object.keys(props.user).length > 0) return props.user
  if (props.currentUser && Object.keys(props.currentUser).length > 0) return props.currentUser
  try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
})

const isSuperAdmin = computed(() => {
  const u = effectiveUser.value
  if (!u || !u.role) return false
  if (u.role === 'DEVELOPER' || u.role === 'VIEWER') return false
  return props.isSuperAdmin === true || u.role === 'SUPER_ADMIN' || u.role === 'System Admin' || u.username === 'admin'
})

const canSyncDify = computed(() => {
  const u = effectiveUser.value
  if (!u || !u.role) return false
  if (u.role === 'DEVELOPER' || u.role === 'VIEWER') return false
  return props.isSuperAdmin === true || u.role === 'SUPER_ADMIN' || u.role === 'System Admin' || u.username === 'admin'
})

const KB_VIEW_LAYOUT_KEY = 'kbViewLayout'

// 视图与导航控制
const currentView = ref('list') // 'list' | 'detail'
const viewLayout = ref(localStorage.getItem(KB_VIEW_LAYOUT_KEY) === 'table' ? 'table' : 'card')
let persistLayoutReady = false
watch(viewLayout, async (mode) => {
  localStorage.setItem(KB_VIEW_LAYOUT_KEY, mode)
  if (!persistLayoutReady) return
  await http.put('/api/auth/preferences', { kbViewLayout: mode })
})
const activeSubTab = ref('documents') // 'documents' | 'faqs' | 'images' | 'retrieval-test' | 'evaluation' | 'cost-governance'
const selectedKb = ref(null)
// 图文知识库：文档列表上的图片处理进度（documentId → { total, linked, pending, extracting }）；处理中每 5 秒刷新
const figureSummary = ref({})
let figureSummaryTimer = null
const figureProgress = computed(() => {
  const list = Object.values(figureSummary.value)
  const pending = list.reduce((n, s) => n + (s.pending || 0), 0)
  const total = list.reduce((n, s) => n + (s.total || 0), 0)
  const extracting = list.filter(s => s.extracting > 0).length
  return { pending, total, extracting, busy: pending > 0 || extracting > 0 }
})

function resetToList(forceReload = true) {
  currentView.value = 'list'
  selectedKb.value = null
  clearAssistantResource()
  searchKeyword.value = ''
  scopeFilter.value = 'all'
  kbPage.value = 1
  if (forceReload) {
    loadSourceStatus()
    loadKnowledgeBases()
  }
}

watch(() => props.active, (val) => {
  if (val) {
    resetToList(true)
  }
})

// 按 ID 直接打开知识库详情（助手回复中的知识库链接 /dashboard?tab=knowledge&kb=ID）
async function openById(id) {
  if (!id) return false
  const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(id)}`)
  if (res && res.success && res.data) {
    openKbDetail(res.data)
    return true
  }
  return false
}

const knowledgeEvalPanel = ref(null)

async function prepareKnowledgeAction(effect) {
  if (kbModalOpen.value || faqModalOpen.value || deleteModalOpen.value) {
    showToast('请先完成或关闭当前知识库表单', 'warning')
    return false
  }
  if (!effect.kbId || uploading.value || (selectedKb.value?.id !== effect.kbId && pendingFiles.value.length)) {
    showToast('请先处理当前知识库待上传的文件', 'warning')
    return false
  }
  if (selectedKb.value?.id !== effect.kbId) {
    if (effect.knowledgeBase?.id === effect.kbId) openKbDetail(effect.knowledgeBase)
    else if (!(await openById(effect.kbId))) return false
  }
  if (!canManageKb(selectedKb.value)) return false
  if (effect.operation === 'kb_retrieval') {
    await openRetrievalTestTab()
    if (selectedKb.value?.id !== effect.kbId) return false
    if (typeof effect.formData?.query === 'string') retrievalQuery.value = effect.formData.query
    const topK = effect.formData?.topK
    if (Number.isInteger(topK) && topK >= 1 && topK <= 10) testParams.topK = topK
    await nextTick()
    spotlightElement('.retrieval-test-tab', { durationMs: 2400, variant: 'pulse' })
    finishCopilotHud('召回测试已准备，请核对后执行')
    return true
  }
  if (effect.operation === 'kb_eval') {
    activeSubTab.value = 'evaluation'
    await nextTick()
    spotlightElement('.re-page', { durationMs: 2400, variant: 'pulse' })
    finishCopilotHud('已打开检索评测，可核对配置并启动')
    return true
  }
  activeSubTab.value = 'documents'
  await nextTick()
  if (effect.operation === 'kb_upload') {
    const dropzone = document.querySelector('.kb-dropzone')
    dropzone?.focus({ preventScroll: true })
    spotlightElement(dropzone, { durationMs: 2400, variant: 'pulse' })
    finishCopilotHud('请选择文件，再确认上传')
    return Boolean(dropzone)
  }
  if (effect.operation === 'kb_rebuild') {
    await pollRebuild(effect.kbId, true)
    if (selectedKb.value?.id !== effect.kbId) return false
    spotlightElement('.kb-detail-header', { durationMs: 2400, variant: 'pulse' })
    finishCopilotHud(rebuildRunning.value ? '已显示索引重建进度' : '已定位重建索引入口')
    return true
  }
  return false
}

async function applyAssistantUiEffect(effect) {
  if (!effect) return
  if (effect.kind === 'console_form') return prepareKnowledgeAction(effect)
  if (effect.kind === 'search') {
    currentView.value = 'list'
    selectedKb.value = null
    clearAssistantResource()
    scopeFilter.value = 'all'
    kbPage.value = 1
    await nextTick()
    spotlightElement('.kb-toolbar .search-box-wrapper, .kb-list-view input[type="search"], .kb-list-view input', { durationMs: 1800, scroll: false, variant: 'pulse' })
    if (effect.keyword) {
      animateTextInput('kb-search', (v) => { searchKeyword.value = v }, effect.keyword, {
        durationMs: 400,
        async onDone() {
          await loadKnowledgeBases()
          await nextTick()
          spotlightElement('.kb-card, .kb-table tbody tr', { durationMs: 2200, variant: 'flash' })
          finishCopilotHud(`已在知识库中搜索「${effect.keyword}」`)
        }
      })
      return
    }
    searchKeyword.value = ''
    await loadKnowledgeBases()
    finishCopilotHud('已刷新知识库列表')
    return
  }

  if (effect.kind === 'resource_created') {
    const fd = effect.formData || {}
    currentView.value = 'list'
    selectedKb.value = null
    clearAssistantResource()
    await nextTick()
    showCopilotHud('AI 助手正在点击「新建知识库」…', 'running', 12000)
    await pressElement('.kb-list-view .btn-create-agent, .btn-create-agent', 340)
    Object.assign(kbForm, {
      id: '',
      name: '',
      description: '',
      provider: fd.provider || props.provider || 'SPRING_AI',
      searchMethod: 'hybrid_search',
      topK: 3,
      scoreThreshold: 0.5,
      vectorWeight: 0.5,
      keywordWeight: 0.5,
      rerankMode: 'weighted_score'
    })
    kbModalOpen.value = true
    await nextTick()
    await sleep(240)
    try {
      const dlg = '.modal-backdrop.open .modal-dialog'
      if (fd.name) {
        showCopilotHud(`AI 助手正在填写知识库名称「${fd.name}」…`, 'running', 12000)
        await animateFieldType('kb-name', (v) => { kbForm.name = v }, document.querySelector(`${dlg} input[required]`), fd.name, 420)
      }
      if (fd.description) {
        showCopilotHud('AI 助手正在填写知识库描述…', 'running', 12000)
        await animateFieldType('kb-desc', (v) => { kbForm.description = v }, document.querySelector(`${dlg} textarea`), fd.description, 420)
      }
      showCopilotHud('AI 助手正在点击「立即创建知识库」…', 'running', 10000)
      await pressElement(`${dlg} button[type="submit"]`, 400)
    } finally {
      kbModalOpen.value = false
    }
    searchKeyword.value = ''
    kbPage.value = 1
    await loadKnowledgeBases()
    await nextTick()
    spotlightElement('.kb-card, .kb-table tbody tr', { durationMs: 2400, variant: 'flash' })
    finishCopilotHud(fd.name ? `已新建知识库「${fd.name}」` : '知识库已创建并刷新列表')
    return
  }

  if (effect.kind === 'kb_settings_updated') {
    if (effect.kbId && (!selectedKb.value || selectedKb.value.id !== effect.kbId)) {
      await openById(effect.kbId)
    }
    await nextTick()
    const fd = effect.formData || {}
    if (selectedKb.value) {
      showCopilotHud('AI 助手正在打开「编辑知识库配置」弹窗…', 'running', 12000)
      await pressElement('button[title="编辑知识库信息"]', 320)
      openEditKb(selectedKb.value)
      await nextTick()
      await sleep(240)
      try {
        const dlg = '.modal-backdrop.open .modal-dialog'
        if (fd.searchMethod) {
          showCopilotHud(`AI 助手正在切换检索方式…`, 'running', 10000)
          await highlightFieldStep(`${dlg} .search-method-cards, ${dlg} .modal-body`, () => { kbForm.searchMethod = fd.searchMethod })
        }
        if (fd.topK != null) {
          showCopilotHud(`AI 助手正在调整 Top K → ${fd.topK}…`, 'running', 10000)
          await highlightFieldStep(`${dlg} input[type="range"]`, () => { kbForm.topK = Number(fd.topK) })
        }
        if (fd.vectorWeight != null) {
          await highlightFieldStep(`${dlg} .weights-control-card`, () => {
            kbForm.vectorWeight = Number(fd.vectorWeight)
            kbForm.keywordWeight = Number((1 - Number(fd.vectorWeight)).toFixed(2))
          })
        }
        if (fd.rerankMode) {
          await highlightFieldStep(`${dlg} .hybrid-rerank-container`, () => { kbForm.rerankMode = fd.rerankMode })
        }
        showCopilotHud('AI 助手正在保存知识库配置…', 'running', 10000)
        await pressElement(`${dlg} button[type="submit"]`, 400)
      } finally {
        kbModalOpen.value = false
      }
      await openById(selectedKb.value.id)
    } else {
      await loadKnowledgeBases()
    }
    finishCopilotHud('知识库检索参数已更新保存')
    return
  }

  if (effect.kind === 'kb_rebuild') {
    if (!effect.kbId) return false
    if (selectedKb.value?.id !== effect.kbId && !(await openById(effect.kbId))) return false
    activeSubTab.value = 'documents'
    await Promise.all([loadDocuments(), pollRebuild(effect.kbId, true)])
    if (selectedKb.value?.id !== effect.kbId) return false
    await nextTick()
    spotlightElement('.kb-detail-header', { durationMs: 2200, variant: 'flash' })
    finishCopilotHud('已刷新知识库索引重建进度')
    return true
  }

  if (effect.kind === 'kb_eval') {
    if (!effect.kbId) return false
    if (selectedKb.value?.id !== effect.kbId && !(await openById(effect.kbId))) return false
    activeSubTab.value = 'evaluation'
    await nextTick()
    if (effect.runId && !(await knowledgeEvalPanel.value?.focusRun(effect.runId))) {
      showCopilotHud('评测已启动，暂未加载到对应记录', 'error', 3800)
      return false
    }
    spotlightElement('.re-page', { durationMs: 2200, variant: 'flash' })
    finishCopilotHud('已打开检索评测运行记录')
    return true
  }

  if (effect.kind === 'faq_preview' || effect.kind === 'faq_mutated') {
    if (!effect.kbId) return false
    if (effect.kind === 'faq_preview' && (faqModalOpen.value || assistantPreview.actionId !== effect.actionId)) {
      showToast('请先完成或关闭当前的 FAQ 表单', 'warning')
      return false
    }
    if (selectedKb.value?.id !== effect.kbId) {
      if (effect.knowledgeBase?.id === effect.kbId) openKbDetail(effect.knowledgeBase)
      else if (!(await openById(effect.kbId))) return false
    }
    activeSubTab.value = 'faqs'
    if (effect.kind === 'faq_preview') return openFaqAssistantPreview(effect)
    return refreshFaqAssistantResult(effect)
  }

  if (effect.kind === 'focus_kb_tab') {
    if (effect.kbId && selectedKb.value?.id !== effect.kbId && !(await openById(effect.kbId))) return false
    await nextTick()
    if (selectedKb.value) {
      if (effect.subTab === 'faqs') {
        activeSubTab.value = 'faqs'
        await nextTick()
        if (effect.keyword) {
          animateTextInput('kb-faq-search', (v) => { faqSearchKeyword.value = v }, effect.keyword, {
            durationMs: 400,
            async onDone() {
              faqPage.value = 1
              await loadFaqs()
              await nextTick()
              spotlightElement('.faq-item, .faq-card, .kb-tab-content tbody tr', { durationMs: 2200, variant: 'flash' })
              finishCopilotHud(`已在 FAQ 中搜索「${effect.keyword}」`)
            }
          })
          return
        }
        faqPage.value = 1
        await loadFaqs()
        await nextTick()
        spotlightElement('.faq-item, .faq-card, .kb-tab-content tbody tr', { durationMs: 2200, variant: 'flash' })
        finishCopilotHud(effect.label || 'FAQ 列表已刷新')
        return
      }
      if (effect.subTab === 'documents') {
        activeSubTab.value = 'documents'
        await nextTick()
        if (effect.keyword) {
          animateTextInput('kb-doc-search', (v) => { docSearchKeyword.value = v }, effect.keyword, {
            durationMs: 400,
            async onDone() {
              docPage.value = 1
              await loadDocuments()
              await nextTick()
              spotlightElement('.doc-item, .kb-tab-content tbody tr', { durationMs: 2200, variant: 'flash' })
              finishCopilotHud(`已在文档中搜索「${effect.keyword}」`)
            }
          })
          return
        }
        docPage.value = 1
        await loadDocuments()
        finishCopilotHud(effect.label || '文档列表已刷新')
        return
      }
    }
  }

  if (currentView.value === 'detail' && selectedKb.value) {
    if (effect.kind === 'resource_deleted' && effect.resourceId === selectedKb.value.id) {
      resetToList(true)
    } else {
      await Promise.all([loadDocuments(), loadFaqs()])
    }
  } else {
    await loadKnowledgeBases()
    await nextTick()
    spotlightElement('.kb-card, .kb-table tbody tr', { durationMs: 2200, variant: 'flash' })
  }
  finishCopilotHud(effect.label || '知识库已同步更新')
}

defineExpose({
  resetToList,
  loadKnowledgeBases,
  openById,
  applyAssistantUiEffect
})

// ==================== 重建索引（3.2：切片加上下文标题后，已有文档重建一次才生效） ====================
const rebuildStatus = ref({ state: 'IDLE', total: 0, done: 0 })
const rebuildRunning = computed(() => rebuildStatus.value.state === 'RUNNING')
let rebuildTimer = null
let rebuildPollFailures = 0

async function startRebuildIndex() {
  const kb = selectedKb.value
  if (!kb?.id || rebuildRunning.value) return
  const ok = await confirmDialog(
    `重建「${kb.name}」的索引？\n\n将重新解析 ${kb.documentCount || 0} 个文件文档，并为文件和 ${kb.faqCount || 0} 条 FAQ 重新生成向量。\n\n` +
    '任务在后台执行。全部重建成功后，知识库会更新索引使用的模型名称。'
  )
  if (!ok) return
  const res = await http.post(`/api/knowledge-bases/${kb.id}/rebuild-index`)
  if (!res.success) {
    showToast(res.message || '重建索引失败', 'error')
    return
  }
  rebuildStatus.value = res.data
  watchRebuild(kb.id)
}

function watchRebuild(kbId) {
  clearTimeout(rebuildTimer)
  rebuildTimer = setTimeout(() => pollRebuild(kbId), 2000)
}

async function pollRebuild(kbId, quiet = false) {
  const res = await http.get(`/api/knowledge-bases/${kbId}/rebuild-index`)
  if (selectedKb.value?.id !== kbId) return
  if (!res.success || !res.data) {
    if (rebuildRunning.value && rebuildPollFailures++ < 2) watchRebuild(kbId)
    else if (!quiet) showToast('索引状态暂未更新，请刷新查看', 'warning')
    return
  }
  rebuildPollFailures = 0
  const before = rebuildStatus.value.state
  rebuildStatus.value = res.data
  if (res.data.state === 'RUNNING') {
    watchRebuild(kbId)
    return
  }
  const s = res.data
  if (quiet && s.state === 'DONE') {
    await refreshRebuiltEmbedding(kbId)
  }
  if (quiet || before !== 'RUNNING') return
  const extra = (s.skipped ? `，跳过 ${s.skipped} 项` : '') + (s.failed ? `，失败 ${s.failed} 项` : '')
  const outcome = s.state === 'FAILED' ? '索引重建失败' : '索引重建完成'
  showToast(`${outcome}：${s.rebuilt} 个文档（${s.chunks} 个切片）、${s.rebuiltFaqs ?? 0} 条 FAQ${extra}`,
    s.state === 'FAILED' || s.failed || s.skipped ? 'warning' : 'success', 5000)
  if (s.errors?.length) {
    console.warn('重建索引提示：', s.errors)
    showToast(s.errors.slice(0, 3).join('；'), 'warning', 8000)
  }
  loadDocuments()
  await refreshRebuiltEmbedding(kbId)
}

async function refreshRebuiltEmbedding(kbId) {
  const refreshed = await http.get(`/api/knowledge-bases/${kbId}`)
  if (refreshed.success && refreshed.data && selectedKb.value?.id === kbId) {
    Object.assign(selectedKb.value, {
      embeddingModel: refreshed.data.embeddingModel,
      embeddingProvider: refreshed.data.embeddingProvider
    })
  }
}

// 打开知识库时看一眼有没有正在进行的重建（例如刚才离开过页面）
watch(() => selectedKb.value?.id, (id) => {
  clearTimeout(rebuildTimer)
  rebuildStatus.value = { state: 'IDLE', total: 0, done: 0 }
  rebuildPollFailures = 0
  if (id && selectedKb.value?.provider === 'SPRING_AI' && canManageKb(selectedKb.value)) {
    pollRebuild(id, true)
  }
})

// ==================== 召回测试与调试状态 (Phase P1 & P2 & P3) ====================
const showParamDrawer = ref(true)
const retrievalQuery = ref('')
const testingRetrieval = ref(false)
const retrievalResult = ref(null)
// 图文知识库：召回测试里每条命中分块会带出的图（chunkId → 图片）
const retrievalFigures = ref({})
// 整次回答的选图结果：{ attachments, report }
const retrievalFinal = ref(null)
async function loadRetrievalFigures(chunks) {
  retrievalFigures.value = {}
  retrievalFinal.value = null
  if (selectedKb.value?.contentMode !== 'TEXT_IMAGE' || !chunks.length) return
  const refs = chunks.filter(c => c.chunkId).map(c => ({
    chunkId: c.chunkId, parentChunkId: c.parentChunkId || null, figureId: c.metadata?.figureId || null, score: c.score ?? null
  }))
  const body = { chunks: refs, query: retrievalResult.value?.query || null }
  const base = `/api/knowledge-bases/${selectedKb.value.id}/figures`
  const [res, fin] = await Promise.all([http.post(`${base}/for-chunks`, body), http.post(`${base}/final-selection`, body)])
  if (res.success) retrievalFigures.value = res.data || {}
  if (fin.success) retrievalFinal.value = fin.data || null
}
const FIGURE_SKIP_TEXT = {
  DISABLED: '已停用', NOT_RELEVANT: '和问题没有相同的词', SAME_IMAGE: '同一张图已带', LIMIT: '超过每次最多 3 张',
  SIBLING_ONLY: '只是同一父块的其他段落', TEXT_ONLY_KB: '纯文字知识库', DOC_DISABLED: '文档已停用'
}
function finalSelectionText(r) {
  if (!r) return ''
  if (r.result === 'NO_CHUNKS') return '没有可配图的分块'
  const parts = [`看排名前 ${r.chunks ?? 0} 段`]
  if (r.droppedChunks) parts.push(`其余 ${r.droppedChunks} 段排名靠后或分数不到第一名的 70%，不配图`)
  if (r.result === 'NO_LINKS') parts.push('这几段都没有关联图片')
  else parts.push(`带 ${(r.picked || []).length} 张`)
  const skipped = r.skipped || []
  if (skipped.length) {
    const byReason = {}
    for (const s of skipped) byReason[s.reason] = (byReason[s.reason] || 0) + 1
    parts.push('没带：' + Object.entries(byReason).map(([k, n]) => `${FIGURE_SKIP_TEXT[k] || k} ${n} 张`).join('、'))
  }
  return parts.join('；')
}
const costStats = ref(null)
const loadingCostStats = ref(false)
const retrievalVersions = ref([])
const activeIndexVersion = ref(null)
const expandedChunks = ref(new Set())
const showOriginalChildMap = ref(new Set())

// P4 新增状态: 语义缓存、多模态、图谱与离线
const clearingCache = ref(false)
const reembedding = ref(false)
const showGraphModal = ref(false)
const loadingGraph = ref(false)
const graphSearchQuery = ref('')
// 图谱三元组可能有几万条：分页从后端取，搜索也在后端做
const knowledgeGraphData = ref({ records: [], total: 0, totalTriplets: 0, entityCount: 0 })
const graphPage = ref(1)
const graphPageSize = ref(20)
const graphPageLoading = ref(false)
const graphTotal = computed(() => Number(knowledgeGraphData.value?.total || 0))
const graphTotalPages = computed(() => Math.max(1, Math.ceil(graphTotal.value / graphPageSize.value)))
let graphSearchTimer = null
function searchGraphLater() {
  clearTimeout(graphSearchTimer)
  graphSearchTimer = setTimeout(() => { graphPage.value = 1; loadGraphPage() }, 300)
}
async function loadGraphPage() {
  if (!selectedKb.value) return
  const kbId = selectedKb.value.id
  graphPageLoading.value = true
  try {
    const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kbId)}/graph/triplets`, {
      keyword: graphSearchQuery.value.trim(), page: graphPage.value, size: graphPageSize.value
    })
    if (selectedKb.value?.id !== kbId) return
    if (res.success && res.data) knowledgeGraphData.value = res.data
    else showToast(res.message || '加载图谱失败', 'error')
  } finally {
    graphPageLoading.value = false
  }
}
const showOfflineModal = ref(false)
const loadingOfflineReport = ref(false)
const offlineReport = ref(null)

const testParams = reactive({
  topK: 5,
  scoreThreshold: 0.5,
  searchMethod: 'hybrid_search',
  rerankEnabled: true,
  vectorWeight: 0.5,
  keywordWeight: 0.5,
  indexVersionId: '',
  expandParent: true,
  rewriteEnabled: false,
  maxContextTokens: 3000,
  cacheEnabled: true,
  queryType: 'TEXT',
  queryImageUrl: '',
  injectImagesToLlm: false,
  graphSearchEnabled: false
})

const filteredGraphEdges = computed(() => knowledgeGraphData.value?.records || [])

function toggleOriginalChild(cIdx) {
  const s = new Set(showOriginalChildMap.value)
  if (s.has(cIdx)) {
    s.delete(cIdx)
  } else {
    s.add(cIdx)
  }
  showOriginalChildMap.value = s
}

const sampleQueries = [
  '退款流程是怎样的？',
  '支持哪些文档格式上传？',
  '系统配置参数说明',
  '故障排查与应急指南',
  '服务协议与违约条款'
]

// 知识库列表状态
const kbList = ref([])
const scopeFilter = ref('all') // 'all' | 'mine' | 'system'
const loadingKb = ref(false)
const syncing = ref(false)
const searchKeyword = ref('')
const difyEngineHost = ref('未配置')
const difyEngineConfigured = ref(false)
// 已配置且最近一次连通性探测成功才算就绪，才允许新建 Dify 知识库
const difyEngineReady = ref(false)
const difyEngineProbeStatus = ref('UNCONFIGURED')
const difyUnavailableReason = computed(() => {
  if (!difyEngineConfigured.value) return '未配置 Dify 引擎，请先在「模型网关 → Dify 知识引擎」中配置'
  if (difyEngineProbeStatus.value === 'FAILED') return 'Dify 引擎连通性测试失败，请在「模型网关 → Dify 知识引擎」中检查配置'
  return 'Dify 引擎尚未通过连通性测试，请先在「模型网关 → Dify 知识引擎」中测试连接'
})
const kbPage = ref(1)
const kbPageSize = ref(12)
const kbTotalPages = ref(1)
const totalKbCount = ref(0)
let searchTimer = null

const allKbCount = computed(() => totalKbCount.value || kbList.value.length)
const myKbCount = computed(() => kbList.value.filter(k => !k.isSystem && (k.ownerId === effectiveUser.value?.id || k.ownerUsername === effectiveUser.value?.username)).length)
const systemKbCount = computed(() => kbList.value.filter(k => k.isSystem).length)

// 知识库授权弹窗（所有者和超级管理员可用）
const grantDialogOpen = ref(false)
// 图文设置（纯文字 / 图文关联）
const figureSettingsOpen = ref(false)
function onFigureSettingsSaved(data) {
  if (selectedKb.value && data?.contentMode) selectedKb.value.contentMode = data.contentMode
  loadFigureSummary()
}
// 文档详情（分块与元数据）
const docDetailId = ref('')
function openDocDetail(doc) {
  if (doc?.id) docDetailId.value = doc.id
}
function closeDocDetail() {
  docDetailId.value = ''
}
// 问答对审核：待审核数显示在页签上
const qaPendingCount = ref(0)
async function loadQaPendingCount() {
  const kb = selectedKb.value
  if (!kb?.id || kb.provider === 'DIFY') {
    qaPendingCount.value = 0
    return
  }
  const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kb.id)}/qa-candidates/pending-count`)
  if (selectedKb.value?.id === kb.id) qaPendingCount.value = res.success ? (res.data || 0) : 0
}
// 相似问法审核：待审核数显示在页签上
const aliasPendingCount = ref(0)
async function loadAliasPendingCount() {
  const kb = selectedKb.value
  if (!kb?.id || kb.provider === 'DIFY') {
    aliasPendingCount.value = 0
    return
  }
  const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kb.id)}/alias-gen/pending-count`)
  if (selectedKb.value?.id === kb.id) aliasPendingCount.value = res.success ? (res.data || 0) : 0
}
// 文档补充索引审核：和相似问法共用「知识审核」页签
const genReviewKind = ref('alias')
const indexPendingCount = ref(0)
async function loadIndexPendingCount() {
  const kb = selectedKb.value
  if (!kb?.id || kb.provider === 'DIFY') {
    indexPendingCount.value = 0
    return
  }
  const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kb.id)}/chunk-index/pending-count`)
  if (selectedKb.value?.id === kb.id) indexPendingCount.value = res.success ? (res.data || 0) : 0
}
// 日志纠错审核
const correctionPendingCount = ref(0)
async function loadCorrectionPendingCount() {
  const kb = selectedKb.value
  if (!kb?.id || kb.provider === 'DIFY') {
    correctionPendingCount.value = 0
    return
  }
  const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kb.id)}/corrections/pending-count`)
  if (selectedKb.value?.id === kb.id) correctionPendingCount.value = res.success ? (res.data || 0) : 0
}
async function onCorrectionChanged() {
  await loadCorrectionPendingCount()
  loadFaqs()
}
async function onAliasReviewChanged() {
  await loadAliasPendingCount()
  if (activeSubTab.value !== 'alias-review') return
  loadFaqs()
}
async function onQaReviewChanged() {
  await loadQaPendingCount()
  if (selectedKb.value?.id) {
    const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(selectedKb.value.id)}`)
    if (res.success && res.data) selectedKb.value = { ...selectedKb.value, faqCount: res.data.faqCount }
  }
}
watch(() => selectedKb.value?.id, () => {
  docDetailId.value = ''
  loadQaPendingCount()
  loadAliasPendingCount()
  loadIndexPendingCount()
  loadCorrectionPendingCount()
})

function canManageKb(kb) {
  if (!kb) return false
  if (isSuperAdmin.value) return true
  if (kb.isSystem) return false
  return isOwnKb(kb)
}

function isOwnKb(kb) {
  if (!kb) return false
  return kb.ownerId === effectiveUser.value?.id || kb.ownerUsername === effectiveUser.value?.username
}

const displayKbList = computed(() => {
  if (scopeFilter.value === 'mine') {
    const curId = effectiveUser.value?.id ? String(effectiveUser.value.id) : ''
    const curName = effectiveUser.value?.username ? String(effectiveUser.value.username).toLowerCase() : ''
    return kbList.value.filter(k => {
      if (k.isSystem) return false
      if (curId && k.ownerId && String(k.ownerId) === curId) return true
      if (curName && k.ownerUsername && String(k.ownerUsername).toLowerCase() === curName) return true
      return false
    })
  }
  if (scopeFilter.value === 'system') {
    return kbList.value.filter(k => k.isSystem)
  }
  return kbList.value
})

// 文档列表状态
const docList = ref([])
const loadingDocs = ref(false)
const docSearchKeyword = ref('')
const docStatusFilter = ref('')
const docPage = ref(1)
const docPageSize = ref(10)
const docTotalPages = ref(1)
const docTotalCount = ref(0)
let docSearchTimer = null

// 文件上传状态
const isDragging = ref(false)
const uploading = ref(false)
const pendingFiles = ref([])
const fileInputRef = ref(null)

// FAQ 列表状态
const faqList = ref([])
const loadingFaqs = ref(false)
const faqCategories = ref(['全部'])
const selectedFaqCategory = ref('全部')
const faqSearchKeyword = ref('')
// FAQ 搜索范围：综合（问题和答案）/ 只搜问题 / 只搜答案，记住上次的选择
const FAQ_SEARCH_SCOPES = [
  { value: 'all', label: '综合', tip: '问题和答案都搜，问题里命中的排在前面' },
  { value: 'question', label: '问题', tip: '只在问题里搜' },
  { value: 'answer', label: '答案', tip: '只在答案里搜' }
]
const FAQ_SCOPE_KEY = 'kb.faqSearchScope'
const faqSearchScope = ref(['all', 'question', 'answer'].includes(localStorage.getItem(FAQ_SCOPE_KEY))
  ? localStorage.getItem(FAQ_SCOPE_KEY) : 'all')
const faqSearchScopeLabel = computed(() => ({ all: '问题和答案', question: '问题', answer: '答案' })[faqSearchScope.value])
const faqSearchPlaceholder = computed(() => ({
  all: '搜索问题或答案，多个词用空格隔开',
  question: '只搜问题，多个词用空格隔开',
  answer: '只搜答案，多个词用空格隔开'
})[faqSearchScope.value])
// 与后端一致：按空白拆词，最多 10 个
const faqSearchTerms = computed(() => (faqSearchKeyword.value || '').trim().split(/\s+/).filter(Boolean).slice(0, 10))
const faqPage = ref(1)
const faqPageSize = ref(10)
// FAQ 批量导入 / 导出 / 批量操作（只支持通用知识库）
const faqImportOpen = ref(false)
const aliasGenOpen = ref(false)
const exportingFaqs = ref(false)
const faqSelected = ref([])
const faqBatchBusy = ref(false)
const faqBatchCategory = ref('')
const faqIndexStatus = ref(null)
let faqIndexTimer = null
const faqBatchEnabled = computed(() => selectedKb.value?.provider === 'SPRING_AI' && canManageKb(selectedKb.value))
const allFaqPageSelected = computed(() => faqList.value.length > 0 && faqList.value.every(f => faqSelected.value.includes(f.id)))
const faqIndexPercent = computed(() => {
  const s = faqIndexStatus.value
  if (!s || !s.total) return 0
  return Math.round(((s.total - s.pending) / s.total) * 100)
})
const faqTotalPages = ref(1)
const faqTotalCount = ref(0)
let faqSearchTimer = null

// 模态框状态
const kbModalOpen = ref(false)

// 当前生效的向量模型（自研知识库统一使用，来自模型网关的激活配置）
const activeEmbedding = reactive({ configured: false, name: '', modelName: '', dimension: 1024 })

async function loadActiveEmbedding() {
  const res = await http.get('/api/model-gateway/embeddings/active')
  if (res && res.success && res.data) {
    Object.assign(activeEmbedding, { configured: false, name: '', modelName: '', dimension: 1024 }, res.data)
    // 新建自研知识库时记录实际使用的模型名，便于列表中展示
    if (!kbForm.id && kbForm.provider === 'SPRING_AI' && activeEmbedding.configured) {
      kbForm.embeddingModel = activeEmbedding.modelName
    }
  }
}

// 当前生效的 Rerank 模型：没有时通用知识库不能选择 Rerank 模式（Dify 知识库的模型在 Dify 中配置，不受影响）
const activeRerank = reactive({ configured: false, name: '', modelName: '' })
const formRerankLocked = computed(() => kbForm.provider === 'SPRING_AI' && !activeRerank.configured)
const testRerankLocked = computed(() => !isDifyPage.value && !activeRerank.configured)

async function loadActiveRerank() {
  const res = await http.get('/api/model-gateway/reranks/active')
  if (res && res.success && res.data) {
    Object.assign(activeRerank, { configured: false, name: '', modelName: '' }, res.data)
  }
}

const savingKb = ref(false)
const kbForm = reactive({
  id: '',
  name: '',
  description: '',
  avatar: '📚',
  provider: 'DIFY',
  embeddingModel: 'text-embedding-v3',
  embeddingProvider: 'langgenius/tongyi/tongyi',
  searchMethod: 'hybrid_search',
  topK: 3,
  rerankEnabled: true,
  rerankMode: 'weighted_score',
  rerankModel: 'qwen3-rerank',
  rerankModelProvider: 'langgenius/tongyi/tongyi',
  vectorWeight: 0.5,
  keywordWeight: 0.5
})

const MAX_FAQ_IMAGES = 9
const MAX_FAQ_VIDEOS = 3
const MAX_FAQ_VIDEO_MB = 500

const faqPreview = ref(null)
const faqPreviewError = ref('')
const faqQuestionInput = ref(null)
let faqPreviewValues = null
const faqModalOpen = ref(false)
const savingFaq = ref(false)
const uploadingFaqImg = ref(false)
const externalImageUrlInput = ref('')
const uploadingFaqVideo = ref(false)
const faqVideoUploadProgress = ref(0)
const externalVideoUrlInput = ref('')
const faqForm = reactive({
  id: '',
  question: '',
  answer: '',
  category: '通用问答',
  contentType: 'TEXT',
  imageUrls: [],
  videoUrls: [],
  // 相似问法（多问一答）：一行一个；手工保存视作已确认
  aliasList: [],
  directStrict: false,
  originalQuestion: '',
  originalAliases: []
})
const MAX_FAQ_ALIASES = 5

function faqAliasLines() {
  const seen = new Set()
  const out = []
  for (const line of faqForm.aliasList || []) {
    const q = line.trim().replace(/\s+/g, ' ')
    if (!q || seen.has(q)) continue
    seen.add(q)
    out.push(q)
  }
  return out
}

const suggestingAlias = ref(false)
async function suggestAliases() {
  if (!selectedKb.value) return
  suggestingAlias.value = true
  const lines = faqAliasLines()
  const res = await http.post(`/api/knowledge-bases/${encodeURIComponent(selectedKb.value.id)}/alias-gen/suggest`, {
    faqId: faqForm.id || null,
    question: faqForm.question,
    answer: faqForm.answer,
    count: Math.max(1, MAX_FAQ_ALIASES - lines.length)
  })
  suggestingAlias.value = false
  if (!res.success) {
    showToast(res.message || '生成失败', 'error', 6000)
    return
  }
  const add = (res.data || []).filter(s => !lines.includes(s))
  if (!add.length) {
    showToast('没有想出新的问法', 'info')
    return
  }
  faqForm.aliasList = [...lines, ...add].slice(0, MAX_FAQ_ALIASES)
  showToast(`填入了 ${Math.min(add.length, MAX_FAQ_ALIASES - lines.length)} 个问法，请核对后保存`, 'success')
}

function addAliasRow() {
  if (faqForm.aliasList.length < MAX_FAQ_ALIASES) faqForm.aliasList.push('')
}

// 分类下拉：已有分类在前，再补几个常用的
const faqCategoryOptions = computed(() => {
  const set = new Set(faqCategories.value.filter(c => c && c !== '全部'))
  for (const c of ['通用问答', '产品功能', '售后技术', '业务咨询', '账号合规', '常见故障']) set.add(c)
  return [...set]
})

function sameAliasList(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i])
}

const deleteModalOpen = ref(false)
const deleting = ref(false)
const pendingDeleteType = ref('') // 'kb' | 'doc' | 'faq'
const pendingDeleteItem = ref(null)
const pendingDeleteTitle = ref('')

const previewImgUrl = ref(null)
const previewVideoUrl = ref(null)

const emojiList = ['📚', '💡', '📑', '🔬', '🤖', '⚖️', '💻', '🎧', '🚀', '📊', '🛡️', '🌐']

// 综合统计计算
const totalDocCount = computed(() => {
  return kbList.value.reduce((sum, item) => sum + Number(item.documentCount || 0), 0)
})
const totalFaqCount = computed(() => {
  return kbList.value.reduce((sum, item) => sum + Number(item.faqCount || 0), 0)
})

// ==================== 知识库相关逻辑 ====================

async function loadEngineInfo() {
  const res = await http.get('/api/knowledge-engine')
  if (res.success && res.data) {
    difyEngineConfigured.value = !!res.data.configured
    difyEngineReady.value = !!res.data.ready
    difyEngineProbeStatus.value = res.data.probeStatus || (res.data.configured ? 'UNTESTED' : 'UNCONFIGURED')
    difyEngineHost.value = res.data.host || res.data.baseUrl || '未配置'
  } else {
    difyEngineConfigured.value = false
    difyEngineReady.value = false
    difyEngineProbeStatus.value = 'UNCONFIGURED'
    difyEngineHost.value = '未配置'
  }
}

// 顶部状态卡：自建页显示当前向量模型，Dify 页显示 Dify 引擎连通状态
function loadSourceStatus() {
  if (isDifyPage.value) loadEngineInfo()
  else {
    loadActiveEmbedding()
    loadActiveRerank()
  }
}

async function loadKnowledgeBases() {
  loadingKb.value = true
  try {
    const res = await http.get('/api/knowledge-bases', {
      provider: props.provider,
      keyword: searchKeyword.value ? searchKeyword.value.trim() : undefined,
      page: kbPage.value,
      size: kbPageSize.value
    })
    if (res && res.success && res.data) {
      if (Array.isArray(res.data)) {
        kbList.value = res.data
        totalKbCount.value = res.data.length
        kbTotalPages.value = 1
      } else if (res.data.records !== undefined) {
        kbList.value = res.data.records || []
        totalKbCount.value = res.data.total != null ? res.data.total : (res.data.records || []).length
        kbTotalPages.value = Math.max(1, Math.ceil(totalKbCount.value / kbPageSize.value))
      } else if (res.data.content !== undefined) {
        kbList.value = res.data.content || []
        totalKbCount.value = res.data.totalElements != null ? res.data.totalElements : (res.data.content || []).length
        kbTotalPages.value = Math.max(1, res.data.totalPages || 1)
      } else {
        kbList.value = []
        totalKbCount.value = 0
        kbTotalPages.value = 1
      }
    } else if (res && !res.success) {
      console.warn('获取知识库列表未返回成功状态:', res.message)
    }
  } catch (err) {
    console.error('loadKnowledgeBases error:', err)
  } finally {
    loadingKb.value = false
  }
}

function debounceSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    kbPage.value = 1
    loadKnowledgeBases()
  }, 300)
}

function changeKbPage(delta) {
  const target = kbPage.value + delta
  if (target >= 1 && target <= kbTotalPages.value) {
    kbPage.value = target
    loadKnowledgeBases()
  }
}

function onKbPageSizeChange() {
  kbPage.value = 1
  loadKnowledgeBases()
}

function goToKbPage(p) {
  if (p >= 1 && p <= kbTotalPages.value) {
    kbPage.value = p
    loadKnowledgeBases()
  }
}

async function syncFromDify() {
  syncing.value = true
  const res = await http.post('/api/knowledge-bases/sync-from-dify')
  syncing.value = false
  if (res.success) {
    const importedKb = res.data?.importedKnowledgeBases || 0
    const importedDocs = res.data?.importedDocuments || 0
    const staleCount = Number(res.data?.staleCount || 0)
    const staleNames = (res.data?.staleKnowledgeBases || [])
      .map(item => item.name)
      .filter(Boolean)
      .slice(0, 3)
      .join('、')
    if (staleCount > 0) {
      showToast(
        `已同步当前 Dify（${res.data?.engineHost || difyEngineHost.value}）：导入 ${importedKb} 个知识库、${importedDocs} 篇文档。另有 ${staleCount} 个本地知识库在当前引擎上已失效${staleNames ? '（' + staleNames + (staleCount > 3 ? ' 等' : '') + '）' : ''}，对话检索不会命中，请解绑智能体后删除或重新导入。`,
        'warning',
        6500
      )
    } else {
      showToast(`Dify 知识库同步成功: 导入 ${importedKb} 个知识库, ${importedDocs} 篇文档`, 'success')
    }
    await loadEngineInfo()
    loadKnowledgeBases()
  } else {
    showToast(res.message || '从 Dify 同步失败', 'error')
  }
}

function getSearchMethodLabel(method, kb) {
  switch (method) {
    case 'hybrid_search':
      if (kb && kb.rerankMode === 'reranking_model') {
        return '混合检索 (Rerank)'
      }
      if (kb && (kb.vectorWeight != null || kb.keywordWeight != null)) {
        const vw = Math.round((kb.vectorWeight ?? 0.5) * 10)
        const kw = Math.round((kb.keywordWeight ?? 0.5) * 10)
        return `混合检索 (权重 ${vw}:${kw})`
      }
      return '混合检索 (权重 5:5)'
    case 'semantic_search':
      return '向量检索'
    case 'full_text_search':
      return '全文检索'
    default:
      return '混合检索'
  }
}

function getSearchMethodIcon(method) {
  switch (method) {
    case 'hybrid_search':
      return 'fa-solid fa-layer-group'
    case 'semantic_search':
      return 'fa-solid fa-brain'
    case 'full_text_search':
      return 'fa-solid fa-font'
    default:
      return 'fa-solid fa-layer-group'
  }
}

function onVectorWeightChange() {
  kbForm.vectorWeight = Math.round(Number(kbForm.vectorWeight || 0.5) * 10) / 10
  kbForm.keywordWeight = Math.round((1.0 - kbForm.vectorWeight) * 10) / 10
}

function getEmbeddingModelLabel(kb) {
  if (!kb) return '内置向量模型'
  if (kb.provider === 'SPRING_AI') {
    if (!kb.embeddingModel || kb.embeddingModel === 'text-embedding-v3' || kb.embeddingModel === 'spring-ai-native-1024') {
      return '内置向量模型'
    }
    return kb.embeddingModel
  }
  return kb.embeddingModel || 'text-embedding-v3'
}

function openCreateKb() {
  const dify = isDifyPage.value
  Object.assign(kbForm, {
    id: '',
    name: '',
    description: '',
    avatar: '📚',
    provider: props.provider,
    embeddingModel: dify ? 'text-embedding-v3' : 'spring-ai-native-1024',
    embeddingProvider: dify ? 'langgenius/tongyi/tongyi' : 'spring_ai',
    searchMethod: 'hybrid_search',
    topK: 3,
    rerankEnabled: true,
    rerankMode: 'weighted_score',
    rerankModel: 'qwen3-rerank',
    rerankModelProvider: dify ? 'langgenius/tongyi/tongyi' : 'spring_ai',
    vectorWeight: 0.5,
    keywordWeight: 0.5
  })
  kbModalOpen.value = true
  loadSourceStatus()
}

function openEditKb(kb) {
  if (!kb) return
  Object.assign(kbForm, {
    id: kb.id,
    name: kb.name,
    description: kb.description || '',
    avatar: kb.avatar || '📚',
    provider: kb.provider || 'DIFY',
    embeddingModel: kb.embeddingModel || 'text-embedding-v3',
    embeddingProvider: kb.embeddingProvider || 'langgenius/tongyi/tongyi',
    searchMethod: kb.searchMethod || 'hybrid_search',
    topK: kb.topK !== undefined && kb.topK !== null ? kb.topK : 3,
    rerankEnabled: kb.rerankEnabled !== undefined && kb.rerankEnabled !== null ? kb.rerankEnabled : true,
    rerankMode: kb.rerankMode || 'weighted_score',
    rerankModel: kb.rerankModel || 'qwen3-rerank',
    rerankModelProvider: kb.rerankModelProvider || 'langgenius/tongyi/tongyi',
    vectorWeight: kb.vectorWeight !== undefined && kb.vectorWeight !== null ? kb.vectorWeight : 0.5,
    keywordWeight: kb.keywordWeight !== undefined && kb.keywordWeight !== null ? kb.keywordWeight : 0.5
  })
  kbModalOpen.value = true
  loadActiveEmbedding()
  loadActiveRerank()
}

async function saveKnowledgeBase() {
  if (!kbForm.name.trim()) {
    showToast('请输入知识库名称', 'warning')
    return
  }
  savingKb.value = true
  let res
  if (kbForm.id) {
    res = await http.put(`/api/knowledge-bases/${kbForm.id}`, {
      name: kbForm.name,
      description: kbForm.description,
      avatar: kbForm.avatar,
      searchMethod: kbForm.searchMethod,
      topK: kbForm.topK,
      rerankEnabled: kbForm.rerankEnabled,
      rerankMode: kbForm.rerankMode,
      rerankModel: kbForm.rerankModel,
      rerankModelProvider: kbForm.rerankModelProvider,
      vectorWeight: kbForm.vectorWeight,
      keywordWeight: kbForm.keywordWeight
    })
  } else {
    res = await http.post('/api/knowledge-bases', {
      name: kbForm.name,
      description: kbForm.description,
      avatar: kbForm.avatar,
      provider: kbForm.provider,
      embeddingModel: kbForm.embeddingModel,
      embeddingProvider: kbForm.embeddingProvider,
      searchMethod: kbForm.searchMethod,
      topK: kbForm.topK,
      rerankEnabled: kbForm.rerankEnabled,
      rerankMode: kbForm.rerankMode,
      rerankModel: kbForm.rerankModel,
      rerankModelProvider: kbForm.rerankModelProvider,
      vectorWeight: kbForm.vectorWeight,
      keywordWeight: kbForm.keywordWeight
    })
  }
  savingKb.value = false

  if (res.success) {
    const successMsg = kbForm.id
      ? '知识库信息更新成功'
      : (kbForm.provider === 'SPRING_AI' ? '知识库创建成功' : '知识库创建成功，已同步至 Dify')
    showToast(successMsg, 'success')
    kbModalOpen.value = false
    loadKnowledgeBases()
    if (selectedKb.value && selectedKb.value.id === kbForm.id) {
      selectedKb.value.name = kbForm.name
      selectedKb.value.description = kbForm.description
      selectedKb.value.avatar = kbForm.avatar
      selectedKb.value.searchMethod = kbForm.searchMethod
      selectedKb.value.topK = kbForm.topK
      selectedKb.value.rerankEnabled = kbForm.rerankEnabled
      selectedKb.value.rerankMode = kbForm.rerankMode
      selectedKb.value.rerankModel = kbForm.rerankModel
      selectedKb.value.rerankModelProvider = kbForm.rerankModelProvider
      selectedKb.value.vectorWeight = kbForm.vectorWeight
      selectedKb.value.keywordWeight = kbForm.keywordWeight
    }
  } else {
    showToast(res.message || '保存知识库失败', 'error')
  }
}

function openKbDetail(kb) {
  if (selectedKb.value?.id !== kb.id) pendingFiles.value = []
  selectedKb.value = kb
  currentView.value = 'detail'
  setAssistantResource('KNOWLEDGE_BASE', kb.id, kb.name)
  activeSubTab.value = 'documents'
  docPage.value = 1
  faqPage.value = 1
  retrievalResult.value = null
  costStats.value = null
  retrievalQuery.value = ''
  loadDocuments()
  loadFaqCategories()
  loadFaqs()
}

function backToList() {
  resetToList(true)
}

// ==================== 召回测试与调试逻辑 (Phase P1 & P2 & P3) ====================

async function openRetrievalTestTab() {
  activeSubTab.value = 'retrieval-test'
  if (!isDifyPage.value) await loadActiveRerank()
  if (selectedKb.value) {
    testParams.topK = (selectedKb.value.topK !== null && selectedKb.value.topK !== undefined) ? selectedKb.value.topK : 5
    testParams.scoreThreshold = (selectedKb.value.scoreThreshold !== null && selectedKb.value.scoreThreshold !== undefined) ? selectedKb.value.scoreThreshold : 0.5
    testParams.searchMethod = selectedKb.value.searchMethod || 'hybrid_search'
    const savedRerank = selectedKb.value.rerankEnabled !== undefined ? selectedKb.value.rerankEnabled : true
    testParams.rerankEnabled = isDifyPage.value
      ? savedRerank
      : savedRerank && activeRerank.configured && selectedKb.value.rerankMode === 'reranking_model' && testParams.searchMethod === 'hybrid_search'
    testParams.vectorWeight = (selectedKb.value.vectorWeight !== null && selectedKb.value.vectorWeight !== undefined) ? selectedKb.value.vectorWeight : 0.5
    testParams.keywordWeight = (selectedKb.value.keywordWeight !== null && selectedKb.value.keywordWeight !== undefined) ? selectedKb.value.keywordWeight : 0.5
    testParams.expandParent = true
    testParams.rewriteEnabled = false
    testParams.maxContextTokens = 3000
    testParams.cacheEnabled = true
    testParams.queryType = 'TEXT'
    testParams.queryImageUrl = ''
    testParams.injectImagesToLlm = false
    testParams.graphSearchEnabled = false
    showOriginalChildMap.value = new Set()
    loadIndexVersions()
  }
}

function openCostGovernanceTab() {
  activeSubTab.value = 'cost-governance'
  loadCostStats()
}

async function loadCostStats() {
  if (!selectedKb.value) return
  loadingCostStats.value = true
  const res = await http.get(`/api/knowledge-bases/${selectedKb.value.id}/cost-stats`)
  loadingCostStats.value = false
  if (res.success && res.data) {
    costStats.value = res.data
  } else {
    showToast(res.message || '获取成本与治理指标失败', 'error')
  }
}

async function loadIndexVersions() {
  if (!selectedKb.value) return
  const res = await http.get(`/api/knowledge-bases/${selectedKb.value.id}/index-versions`)
  if (res.success && res.data) {
    retrievalVersions.value = res.data
    if (res.data.length > 0) {
      activeIndexVersion.value = res.data[0]
      testParams.indexVersionId = res.data[0].id
    }
  }
}

function onWeightSliderChange(val) {
  const v = Number(val) || 0.7
  testParams.vectorWeight = v
  testParams.keywordWeight = Number((1.0 - v).toFixed(2))
}

async function executeRetrievalTest(queryText) {
  const q = (queryText !== undefined && queryText !== null ? queryText : retrievalQuery.value || '').trim()
  if (!q) {
    showToast('请输入查询语句', 'warning')
    return
  }
  retrievalQuery.value = q

  if (!selectedKb.value) return

  showOriginalChildMap.value = new Set()
  testingRetrieval.value = true
  const payload = {
    query: q,
    topK: Number(testParams.topK) || 5,
    scoreThreshold: Number(testParams.scoreThreshold) || 0.0,
    searchMethod: testParams.searchMethod,
    rerankEnabled: testParams.rerankEnabled,
    rerankMode: isDifyPage.value ? undefined : (testParams.rerankEnabled ? 'reranking_model' : 'weighted_score'),
    vectorWeight: Number(testParams.vectorWeight ?? 0.5),
    keywordWeight: Number(testParams.keywordWeight ?? 0.5),
    indexVersionId: testParams.indexVersionId || undefined,
    expandParent: testParams.expandParent !== false,
    rewriteEnabled: Boolean(testParams.rewriteEnabled),
    maxContextTokens: Number(testParams.maxContextTokens) || 3000,
    cacheEnabled: testParams.cacheEnabled !== false,
    queryType: testParams.queryType || 'TEXT',
    queryImageUrl: testParams.queryImageUrl || undefined,
    injectImagesToLlm: Boolean(testParams.injectImagesToLlm),
    graphSearchEnabled: Boolean(testParams.graphSearchEnabled)
  }

  const res = await http.post(`/api/knowledge-bases/${selectedKb.value.id}/retrieval-test`, payload)
  testingRetrieval.value = false

  if (res.success && res.data) {
    retrievalResult.value = res.data
    loadRetrievalFigures(res.data.chunks || [])
    const hitCount = res.data.chunks?.length || 0
    if (hitCount > 0) {
      showToast(`检索完成：成功召回 ${hitCount} 个匹配分块（耗时 ${res.data.latencyMs} ms）`, 'success')
    }
  } else {
    showToast(res.message || '召回测试失败', 'error')
  }
}

async function clearSemanticCache() {
  if (!selectedKb.value) return
  clearingCache.value = true
  try {
    const res = await http.post(`/api/knowledge-bases/${selectedKb.value.id}/cache/clear`)
    if (res.success) {
      showToast('语义缓存已成功清空', 'success')
    } else {
      showToast(res.message || '清空缓存失败', 'error')
    }
  } catch (err) {
    showToast('清空缓存请求出错', 'error')
  } finally {
    clearingCache.value = false
  }
}

async function reembedImages() {
  if (!selectedKb.value) return
  reembedding.value = true
  try {
    const res = await http.post(`/api/knowledge-bases/${selectedKb.value.id}/images/reembed`)
    if (res.success) {
      const updatedCount = res.data?.updatedCount || 0
      showToast(`图片向量重算回填完成，共处理 ${updatedCount} 个图片切片`, 'success')
    } else {
      showToast(res.message || '图片重算失败', 'error')
    }
  } catch (err) {
    showToast('图片重算请求出错', 'error')
  } finally {
    reembedding.value = false
  }
}

async function openKnowledgeGraphModal() {
  if (!selectedKb.value) return
  showGraphModal.value = true
  loadingGraph.value = true
  graphSearchQuery.value = ''
  graphPage.value = 1
  knowledgeGraphData.value = { records: [], total: 0, totalTriplets: 0, entityCount: 0 }
  try {
    await loadGraphPage()
  } finally {
    loadingGraph.value = false
  }
}

async function openOfflineReadinessModal() {
  showOfflineModal.value = true
  loadingOfflineReport.value = true
  try {
    const kbId = selectedKb.value?.id
    const url = kbId ? `/api/knowledge-bases/${kbId}/offline-status` : `/api/knowledge-bases/offline-status`
    const res = await http.get(url)
    if (res.success && res.data) {
      offlineReport.value = res.data
    } else {
      offlineReport.value = null
    }
  } catch (err) {
    offlineReport.value = null
  } finally {
    loadingOfflineReport.value = false
  }
}

function retryWithLowerThreshold() {
  testParams.scoreThreshold = 0.3
  testParams.searchMethod = 'hybrid_search'
  executeRetrievalTest()
}

function retryWithZeroThreshold() {
  testParams.scoreThreshold = 0.0
  executeRetrievalTest()
}

function toggleChunkExpand(cIdx) {
  const s = new Set(expandedChunks.value)
  if (s.has(cIdx)) {
    s.delete(cIdx)
  } else {
    s.add(cIdx)
  }
  expandedChunks.value = s
}

function copyChunkText(content) {
  if (!content) return
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(content).then(() => {
      showToast('分块内容已复制到剪贴板', 'success')
    }).catch(() => {
      showToast('复制失败，请手动选择文字复制', 'error')
    })
  } else {
    const el = document.createElement('textarea')
    el.value = content
    document.body.appendChild(el)
    el.select()
    document.execCommand('copy')
    document.body.removeChild(el)
    showToast('分块内容已复制到剪贴板', 'success')
  }
}

function formatScore(score) {
  if (score === null || score === undefined) return '-'
  return Number(score).toFixed(3)
}

function getScoreClass(score) {
  const n = Number(score || 0)
  if (n >= 0.8) return 'score-high'
  if (n >= 0.6) return 'score-mid'
  return 'score-low'
}

/** 检索引擎显示名：内部代码 SPRING_AI 对用户显示为「平台自研」 */
function formatEngine(engine) {
  const e = String(engine || '').toUpperCase()
  if (e === 'DIFY') return 'Dify'
  if (!e || e === 'SPRING_AI') return '平台自研'
  return engine
}
function formatEngineSource(source) {
  if (!source) return '默认'
  if (source === 'L1_SYSTEM_DEFAULT') return '系统默认'
  if (source === 'L2_KB_BINDING') return '知识库设置'
  if (source === 'L3_DEBUG_OVERRIDE') return '本次测试指定'
  return source
}

// ==================== 文档管理逻辑 ====================

async function loadDocuments(silent = false) {
  if (!selectedKb.value) return
  const kbId = selectedKb.value.id
  if (!silent) loadingDocs.value = true
  const res = await http.get(`/api/knowledge-bases/${kbId}/documents`, {
    keyword: docSearchKeyword.value,
    status: docStatusFilter.value,
    page: docPage.value,
    size: docPageSize.value
  })
  if (!silent) loadingDocs.value = false
  if (res.success && res.data && selectedKb.value?.id === kbId) {
    docList.value = res.data.records || []
    docTotalCount.value = res.data.total || 0
    docTotalPages.value = Math.max(1, Math.ceil(res.data.total / docPageSize.value))
    if (selectedKb.value) {
      selectedKb.value.documentCount = res.data.total
    }
    loadFigureSummary()
    if (!silent && !isDifyPage.value) {
      const hasInFlight = docList.value.some(d => isDocIndexing(d))
      if (hasInFlight || activeIndexingItems.value.length > 0) {
        pollIndexingProgress(kbId, true)
      }
    }
  }
}

const cancellingFigures = ref(false)
// 取消排队中的取图和识别：正在调用模型的那一张会做完，旧图片保留
async function cancelFigureTasks() {
  const kb = selectedKb.value
  if (!kb) return
  if (!(await confirmDialog({ title: '取消图片处理？', message: '排队中的取图和识别都不再做，已经处理好的保留。正在识别的那一张会做完。之后可以再点「补处理图片」。', confirmText: '取消处理' }))) return
  cancellingFigures.value = true
  try {
    const res = await http.post(`/api/knowledge-bases/${encodeURIComponent(kb.id)}/figures/cancel`, {})
    if (res.success) showToast(`已取消：${res.data?.extract || 0} 个文档不再取图，${res.data?.recognize || 0} 张图不再识别`, 'success')
    else showToast(res.message || '取消失败', 'error')
    loadFigureSummary()
  } finally {
    cancellingFigures.value = false
  }
}

async function loadFigureSummary() {
  clearTimeout(figureSummaryTimer)
  const kb = selectedKb.value
  if (!kb || kb.provider !== 'SPRING_AI') {
    figureSummary.value = {}
    return
  }
  const res = await http.get(`/api/knowledge-bases/${kb.id}/figures/summary`)
  if (!res.success || selectedKb.value?.id !== kb.id) return
  figureSummary.value = res.data || {}
  if (Object.values(figureSummary.value).some(s => s.pending > 0 || s.extracting > 0) && activeSubTab.value === 'documents') {
    figureSummaryTimer = setTimeout(loadFigureSummary, 5000)
  }
}
onBeforeUnmount(() => clearTimeout(figureSummaryTimer))

function debounceDocSearch() {
  clearTimeout(docSearchTimer)
  docSearchTimer = setTimeout(() => {
    docPage.value = 1
    loadDocuments()
  }, 300)
}

function changeDocPage(delta) {
  const target = docPage.value + delta
  if (target >= 1 && target <= docTotalPages.value) {
    docPage.value = target
    loadDocuments()
  }
}

function onDocPageSizeChange() {
  docPage.value = 1
  loadDocuments()
}

function goToDocPage(p) {
  if (p >= 1 && p <= docTotalPages.value) {
    docPage.value = p
    loadDocuments()
  }
}

function triggerFileInput() {
  if (fileInputRef.value) {
    fileInputRef.value.click()
  }
}

function handleFileSelect(e) {
  const files = Array.from(e.target.files || [])
  addFilesToPending(files)
  e.target.value = ''
}

function handleFileDrop(e) {
  isDragging.value = false
  const files = Array.from(e.dataTransfer.files || [])
  addFilesToPending(files)
}

function addFilesToPending(files) {
  const allowed = ['markdown', 'pdf', 'vtt', 'properties', 'csv', 'html', 'htm', 'xlsx', 'xls', 'mdx', 'docx', 'txt', 'md']
  for (const file of files) {
    if (pendingFiles.value.length >= 5) {
      showToast('单批最多只能添加 5 个文件', 'warning')
      break
    }
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (!allowed.includes(ext)) {
      showToast(`文件「${file.name}」格式不受支持，已跳过`, 'error')
      continue
    }
    // 自研知识库 50 MB（后端 app.knowledge.max-file-mb），Dify 知识库 15 MB
    const limitMb = selectedKb.value?.provider === 'SPRING_AI' ? 50 : 15
    if (file.size > limitMb * 1024 * 1024) {
      showToast(`文件「${file.name}」超过 ${limitMb}MB 限制，已跳过`, 'error')
      continue
    }
    pendingFiles.value.push(file)
  }
}

function removePendingFile(idx) {
  pendingFiles.value.splice(idx, 1)
}

// ==================== 分块设置与预览 ====================
const CHUNK_DEFAULTS = { mode: 'PARENT_CHILD', splitThreshold: 450, childSize: 350, childOverlap: 60, parentSize: 1200, parentOverlap: 150 }
const chunkForm = reactive({ custom: false, ...CHUNK_DEFAULTS })
const autoExtractQa = ref(false)
const pdfOcr = ref(false)
const pendingHasPdf = computed(() => pendingFiles.value.some(f => /\.pdf$/i.test(f?.name || '')))
const previewLoading = ref(false)
const chunkPreview = ref(null)
function chunkSettingsPayload() {
  if (isDifyPage.value) return null
  const ocr = pdfOcr.value && pendingHasPdf.value
  if (!chunkForm.custom && !ocr) return null
  const { custom, ...settings } = chunkForm
  const base = chunkForm.custom ? settings : { ...CHUNK_DEFAULTS }
  return JSON.stringify(ocr ? { ...base, pdfOcr: true } : base)
}
async function openChunkPreview(file) {
  const targetId = selectedKb.value?.id
  if (!targetId || !file || previewLoading.value) return
  previewLoading.value = true
  const formData = new FormData()
  formData.append('file', file)
  const chunkSettings = chunkSettingsPayload()
  if (chunkSettings) formData.append('chunkSettings', chunkSettings)
  try {
    const res = await http.upload('/api/knowledge-bases/' + encodeURIComponent(targetId) + '/documents/preview', formData)
    if (!res.success) {
      showToast(res.message || '预览失败', 'error', 5000)
      return
    }
    chunkPreview.value = res.data
  } finally {
    previewLoading.value = false
  }
}
function chunkSettingsLabel(json) {
  if (!json) return ''
  try {
    const s = JSON.parse(json)
    const custom = ['mode', 'splitThreshold', 'childSize', 'childOverlap', 'parentSize', 'parentOverlap']
      .some(k => s[k] != null && s[k] !== CHUNK_DEFAULTS[k])
    const chunk = !custom ? '' : s.mode === 'FLAT' ? `普通分块 ${s.childSize} 字` : `父子分块 子块 ${s.childSize} / 父块 ${s.parentSize} 字`
    return [s.pdfOcr ? '强制 OCR' : '', chunk].filter(Boolean).join(' · ') || '默认分块'
  } catch {
    return '自定义分块'
  }
}

let uploadIndexTimer = null
let indexingProgressTimer = null
let lastActiveIndexingIds = new Set()
const uploadTransferPercent = ref(0)
const indexingProgressList = ref([])

const indexingProgressMap = computed(() => {
  const m = new Map()
  for (const item of indexingProgressList.value) {
    if (item?.documentId) m.set(item.documentId, item)
  }
  return m
})

const activeIndexingItems = computed(() =>
  indexingProgressList.value.filter(item => item && item.stage !== 'COMPLETED' && item.stage !== 'FAILED')
)

const indexingBannerSummary = computed(() => {
  const items = activeIndexingItems.value
  if (!items.length) return { percent: 0, text: '' }
  const current = items.find(i => i.stage !== 'QUEUED') || items[0]
  const avgPercent = Math.round(items.reduce((sum, i) => sum + (Number(i.percent) || 0), 0) / items.length)
  const detail = formatIndexingStageDetail(current)
  if (items.length === 1) {
    return {
      percent: Number(current.percent) || 0,
      text: `正在建立向量索引：${current.documentName} · ${detail}（后台处理中，可离开页面）`
    }
  }
  return {
    percent: avgPercent,
    text: `正在建立向量索引（剩余 ${items.length} 篇）：当前「${current.documentName}」· ${detail}（后台处理中，可离开页面）`
  }
})

function isDocIndexing(doc) {
  const s = String(doc?.indexingStatus || '').toLowerCase()
  return s === 'waiting' || s === 'indexing' || s === 'queuing'
}

function getDocLiveProgress(doc) {
  if (!doc) return null
  const snap = indexingProgressMap.value.get(doc.id)
  if (snap && snap.stage !== 'COMPLETED' && snap.stage !== 'FAILED') {
    return snap
  }
  if (doc.indexingPercent !== null && doc.indexingPercent !== undefined) {
    return {
      stage: doc.indexingStage,
      stageLabel: doc.indexingStageLabel,
      percent: Number(doc.indexingPercent) || 0,
      done: Number(doc.indexingDone) || 0,
      total: Number(doc.indexingTotal) || 0
    }
  }
  return null
}

function formatIndexingStageDetail(item) {
  if (!item) return '处理中'
  const label = item.stageLabel || '处理中'
  if (item.stage === 'EMBEDDING' && item.total > 0) {
    return `${label} ${item.done}/${item.total} 个分块`
  }
  if (item.stage === 'OCR' && item.total > 0) {
    return `${label} ${item.done}/${item.total} 页`
  }
  return label
}

function getDocProgressTooltip(doc) {
  const p = getDocLiveProgress(doc)
  if (!p) return ''
  return `${formatIndexingStageDetail(p)} (${p.percent}%)`
}

function stopIndexingProgressPolling() {
  clearTimeout(indexingProgressTimer)
  indexingProgressTimer = null
}

async function pollIndexingProgress(kbId, immediate = false) {
  stopIndexingProgressPolling()
  if (!kbId || isDifyPage.value) return
  const run = async () => {
    if (!props.active || selectedKb.value?.id !== kbId || activeSubTab.value !== 'documents') {
      stopIndexingProgressPolling()
      return
    }
    const res = await http.get(`/api/knowledge-bases/${encodeURIComponent(kbId)}/documents/indexing-progress`)
    if (!res.success || selectedKb.value?.id !== kbId) return
    const list = Array.isArray(res.data) ? res.data : []
    indexingProgressList.value = list

    const currentActiveIds = new Set(
      list.filter(i => i && i.stage !== 'COMPLETED' && i.stage !== 'FAILED').map(i => i.documentId)
    )
    let anyFinished = false
    for (const prevId of lastActiveIndexingIds) {
      if (!currentActiveIds.has(prevId)) {
        anyFinished = true
        break
      }
    }
    lastActiveIndexingIds = currentActiveIds

    if (anyFinished) {
      await loadDocuments(true)
      loadKnowledgeBases()
    }

    const stillInFlight = currentActiveIds.size > 0 || docList.value.some(d => isDocIndexing(d))
    if (stillInFlight && props.active && selectedKb.value?.id === kbId && activeSubTab.value === 'documents') {
      indexingProgressTimer = setTimeout(run, 1500)
    } else if (currentActiveIds.size === 0 && list.some(i => i.stage === 'COMPLETED' || i.stage === 'FAILED')) {
      // 有文档在首次轮询前就已完成时确保列表刷新到最新状态
      if (docList.value.some(d => isDocIndexing(d))) {
        await loadDocuments(true)
        loadKnowledgeBases()
      }
    }
  }
  if (immediate) {
    await run()
  } else {
    indexingProgressTimer = setTimeout(run, 1200)
  }
}

watch(() => selectedKb.value?.id, () => {
  stopIndexingProgressPolling()
  indexingProgressList.value = []
  lastActiveIndexingIds = new Set()
})

watch(activeSubTab, (tab) => {
  if (tab === 'documents' && selectedKb.value?.id && !isDifyPage.value) {
    if (docList.value.some(d => isDocIndexing(d)) || activeIndexingItems.value.length > 0) {
      pollIndexingProgress(selectedKb.value.id, true)
    }
  } else {
    stopIndexingProgressPolling()
  }
})

function followUploadedDocuments(kbId, documentIds, remaining = 20) {
  clearTimeout(uploadIndexTimer)
  if (!documentIds.length || remaining <= 0) return
  const pending = docList.value.some(doc => documentIds.includes(doc.id)
    && !['completed', 'error', 'failed'].includes(String(doc.indexingStatus || '').toLowerCase()))
  if (!pending) return
  uploadIndexTimer = setTimeout(async () => {
    if (!props.active || selectedKb.value?.id !== kbId || activeSubTab.value !== 'documents') return
    await loadDocuments(true)
    if (selectedKb.value?.id === kbId) followUploadedDocuments(kbId, documentIds, remaining - 1)
  }, 3000)
}

onBeforeUnmount(() => {
  clearTimeout(uploadIndexTimer)
  stopIndexingProgressPolling()
})

async function executeUpload() {
  const targetId = selectedKb.value?.id
  if (!targetId || !pendingFiles.value.length || uploading.value) return
  uploading.value = true
  uploadTransferPercent.value = 0
  const useAsync = !isDifyPage.value
  const wantAutoQa = autoExtractQa.value && !isDifyPage.value
  const formData = new FormData()
  pendingFiles.value.forEach(file => formData.append('files', file))
  const chunkSettings = chunkSettingsPayload()
  if (chunkSettings) formData.append('chunkSettings', chunkSettings)
  if (useAsync) {
    formData.append('async', 'true')
    if (wantAutoQa) formData.append('autoExtractQa', 'true')
  }
  try {
    const res = await http.uploadWithProgress(
      '/api/knowledge-bases/' + encodeURIComponent(targetId) + '/documents/upload',
      formData,
      (percent) => { uploadTransferPercent.value = percent }
    )
    if (!res.success) {
      showToast(res.message || '文档上传失败', 'error', 6000)
      return
    }
    const docs = Array.isArray(res.data) ? res.data : []
    if (useAsync) {
      const qaTip = wantAutoQa ? '，索引完成后将自动提取问答对' : ''
      showToast(`已接收 ${docs.length} 个文档，正在后台建立向量索引（可在下方查看实时百分比进度${qaTip}）`, 'success', 5000)
    } else {
      showToast('文件已提交，可在文档列表查看索引状态', 'success')
    }
    if (selectedKb.value?.id === targetId) {
      pendingFiles.value = []
      docPage.value = 1
      docSearchKeyword.value = ''
      docStatusFilter.value = ''
      await loadDocuments()
      if (selectedKb.value?.id === targetId) {
        if (useAsync) {
          docs.forEach(d => { if (d?.id) lastActiveIndexingIds.add(d.id) })
          pollIndexingProgress(targetId, true)
        } else {
          followUploadedDocuments(targetId, docs.map(doc => doc.id))
        }
      }
    }
  } finally {
    uploading.value = false
    uploadTransferPercent.value = 0
  }
}

async function refreshDocStatus(doc) {
  if (!selectedKb.value || !doc) return
  const res = await http.post(`/api/knowledge-bases/${selectedKb.value.id}/documents/${doc.id}/refresh`)
  if (res.success) {
    showToast(`文档「${doc.name}」状态刷新成功`, 'info')
    loadDocuments()
  } else {
    showToast(res.message || '刷新状态失败', 'error')
  }
}

// ==================== FAQ 问答管理逻辑 ====================

async function loadFaqCategories() {
  if (!selectedKb.value) return
  const res = await http.get(`/api/knowledge-bases/${selectedKb.value.id}/faqs/categories`)
  if (res.success && res.data) {
    faqCategories.value = res.data
  }
}

async function loadFaqs() {
  if (!selectedKb.value) return
  loadingFaqs.value = true
  const res = await http.get(`/api/knowledge-bases/${selectedKb.value.id}/faqs`, {
    keyword: faqSearchKeyword.value.trim(),
    scope: faqSearchScope.value,
    category: selectedFaqCategory.value,
    page: faqPage.value,
    size: faqPageSize.value
  })
  loadingFaqs.value = false
  if (res.success && res.data) {
    faqList.value = res.data.records || []
    faqTotalCount.value = res.data.total || 0
    faqTotalPages.value = Math.max(1, Math.ceil(res.data.total / faqPageSize.value))
    // 搜索结果的条数不是知识库的 FAQ 总数，只在没有搜索和分类筛选时回写
    if (selectedKb.value && !faqSearchTerms.value.length && (!selectedFaqCategory.value || selectedFaqCategory.value === '全部')) {
      selectedKb.value.faqCount = res.data.total
    }
  }
  return Boolean(res?.success && res.data)
}

function selectFaqCategory(cat) {
  selectedFaqCategory.value = cat
  faqPage.value = 1
  loadFaqs()
}

// ==================== FAQ 批量导入 / 导出 / 批量操作 ====================

watch(() => selectedKb.value?.id, () => {
  faqSelected.value = []
  faqIndexStatus.value = null
  clearTimeout(faqIndexTimer)
  if (faqBatchEnabled.value) loadFaqIndexStatus()
  faqDirectStatus.value = null
  clearTimeout(faqDirectTimer)
  loadFaqDirectStatus()
})

onBeforeUnmount(() => {
  clearTimeout(faqIndexTimer)
  clearTimeout(faqDirectTimer)
})

// FAQ 直答问题向量进度（多问一答后问法变多，算完前只做精确匹配）
const faqDirectStatus = ref(null)
let faqDirectTimer = null
const faqDirectStatusVisible = computed(() => {
  const s = faqDirectStatus.value
  if (!s || !s.questionCount) return false
  // 没开直答的知识库不会预先算向量，只在后台正在算时显示进度
  return s.overLimit || (s.warming && s.modelReady && s.vectorReady < s.questionCount)
})

async function loadFaqDirectStatus() {
  const kb = selectedKb.value
  if (!kb) return
  const res = await http.get(`/api/knowledge-bases/${kb.id}/faqs/direct-status`)
  if (!res?.success || selectedKb.value?.id !== kb.id) return
  faqDirectStatus.value = res.data
  clearTimeout(faqDirectTimer)
  if (res.data.warming && res.data.vectorReady < res.data.questionCount) {
    faqDirectTimer = setTimeout(loadFaqDirectStatus, 5000)
  }
}

async function loadFaqIndexStatus() {
  const kb = selectedKb.value
  if (!kb || kb.provider !== 'SPRING_AI') return
  const res = await http.get(`/api/knowledge-bases/${kb.id}/faqs/index-status`)
  if (!res.success || selectedKb.value?.id !== kb.id) return
  const wasPending = faqIndexStatus.value?.pending > 0
  faqIndexStatus.value = res.data
  clearTimeout(faqIndexTimer)
  if (res.data.pending > 0) {
    // 建索引中每 5 秒刷新一次进度；完成后刷新一次列表，让每条的状态变成「向量就绪」
    faqIndexTimer = setTimeout(loadFaqIndexStatus, 5000)
  } else if (wasPending) {
    loadFaqs()
    if (res.data.failed > 0) showToast(`后台建索引完成，${res.data.failed} 条失败，可以重试`, 'warning', 6000)
    else showToast('FAQ 后台建索引已完成', 'success')
  }
}

function onFaqImported() {
  faqPage.value = 1
  loadFaqCategories()
  loadFaqs()
  loadFaqIndexStatus()
}

async function exportFaqs(indexStatus) {
  if (!selectedKb.value) return
  exportingFaqs.value = true
  const params = new URLSearchParams()
  if (faqSearchKeyword.value.trim()) {
    params.set('keyword', faqSearchKeyword.value.trim())
    params.set('scope', faqSearchScope.value)
  }
  if (selectedFaqCategory.value && selectedFaqCategory.value !== '全部') params.set('category', selectedFaqCategory.value)
  if (indexStatus) params.set('indexStatus', indexStatus)
  const qs = params.toString()
  const name = `${selectedKb.value.name || 'FAQ'}-${indexStatus === 'FAILED' ? '建索引失败' : 'FAQ导出'}.xlsx`
  const ok = await downloadFile(`/api/knowledge-bases/${selectedKb.value.id}/faqs/export${qs ? '?' + qs : ''}`, name)
  exportingFaqs.value = false
  if (!ok) showToast('导出失败', 'error')
}

function toggleFaqSelect(id) {
  const i = faqSelected.value.indexOf(id)
  if (i >= 0) faqSelected.value.splice(i, 1)
  else faqSelected.value.push(id)
}

function selectAllFaqPage() {
  const ids = faqList.value.map(f => f.id)
  if (allFaqPageSelected.value) {
    faqSelected.value = faqSelected.value.filter(id => !ids.includes(id))
  } else {
    faqSelected.value = [...new Set([...faqSelected.value, ...ids])]
  }
}

async function runFaqBatch(action) {
  const n = faqSelected.value.length
  if (!n) return
  if (action === 'delete' && !await confirmDialog(`删除选中的 ${n} 条 FAQ？删除后检索不到，无法恢复。`)) return
  faqBatchBusy.value = true
  const res = await http.post(`/api/knowledge-bases/${selectedKb.value.id}/faqs/batch`, {
    action,
    ids: faqSelected.value,
    category: action === 'set-category' ? faqBatchCategory.value.trim() : undefined
  })
  faqBatchBusy.value = false
  if (!res.success) {
    showToast(res.message || '批量操作失败', 'error')
    return
  }
  const label = { enable: '已启用', disable: '已停用', delete: '已删除', 'set-category': '已修改分类' }[action] || '已完成'
  showToast(`${label} ${res.data.affected} 条`, 'success')
  faqSelected.value = []
  faqBatchCategory.value = ''
  if (action === 'delete' || action === 'set-category') loadFaqCategories()
  await loadFaqs()
  loadFaqIndexStatus()
}

async function postFaqReindex(ids) {
  const res = await http.post(`/api/knowledge-bases/${selectedKb.value.id}/faqs/reindex`, { ids })
  if (!res.success) {
    showToast(res.message || '重试失败', 'error')
    return false
  }
  showToast(res.message || '已重新排队建索引', 'success')
  await loadFaqs()
  loadFaqIndexStatus()
  return true
}

function retryFailedFaqs() {
  return postFaqReindex([])
}

async function retrySelectedFaqs() {
  faqBatchBusy.value = true
  if (await postFaqReindex(faqSelected.value)) faqSelected.value = []
  faqBatchBusy.value = false
}

function debounceFaqSearch() {
  clearTimeout(faqSearchTimer)
  faqSearchTimer = setTimeout(() => {
    faqPage.value = 1
    loadFaqs()
  }, 300)
}

function searchFaqsNow() {
  clearTimeout(faqSearchTimer)
  faqPage.value = 1
  loadFaqs()
}

function clearFaqSearch() {
  if (!faqSearchKeyword.value) return
  faqSearchKeyword.value = ''
  searchFaqsNow()
}

function setFaqSearchScope(scope) {
  if (faqSearchScope.value === scope) return
  faqSearchScope.value = scope
  localStorage.setItem(FAQ_SCOPE_KEY, scope)
  if (faqSearchTerms.value.length) searchFaqsNow()
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

// 高亮搜索词：先转义再包 <mark>，不信任 FAQ 内容里的 HTML；不在搜索范围内的字段不高亮
function highlightFaq(text, inScope) {
  const safe = escapeHtml(text)
  if (!inScope || !faqSearchTerms.value.length) return safe
  const pattern = faqSearchTerms.value
    .map(t => escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length)
    .join('|')
  return safe.replace(new RegExp(pattern, 'gi'), m => `<mark class="faq-hit">${m}</mark>`)
}

function changeFaqPage(delta) {
  const target = faqPage.value + delta
  if (target >= 1 && target <= faqTotalPages.value) {
    faqPage.value = target
    loadFaqs()
  }
}

function onFaqPageSizeChange() {
  faqPage.value = 1
  loadFaqs()
}

function goToFaqPage(p) {
  if (p >= 1 && p <= faqTotalPages.value) {
    faqPage.value = p
    loadFaqs()
  }
}

function openCreateFaq() {
  externalImageUrlInput.value = ''
  externalVideoUrlInput.value = ''
  faqVideoUploadProgress.value = 0
  Object.assign(faqForm, {
    id: '',
    question: '',
    answer: '',
    category: selectedFaqCategory.value !== '全部' ? selectedFaqCategory.value : '通用问答',
    contentType: 'TEXT',
    imageUrls: [],
    videoUrls: [],
    aliasList: [],
    directStrict: false,
    originalQuestion: '',
    originalAliases: []
  })
  faqModalOpen.value = true
}

function openEditFaq(faq) {
  if (!faq) return
  externalImageUrlInput.value = ''
  externalVideoUrlInput.value = ''
  faqVideoUploadProgress.value = 0
  let imgs = []
  if (faq.imageUrls) {
    try {
      imgs = typeof faq.imageUrls === 'string' ? JSON.parse(faq.imageUrls) : faq.imageUrls
    } catch {
      imgs = []
    }
  }
  let vids = []
  if (faq.videoUrls) {
    try {
      vids = typeof faq.videoUrls === 'string' ? JSON.parse(faq.videoUrls) : faq.videoUrls
    } catch {
      vids = []
    }
  }
  Object.assign(faqForm, {
    id: faq.id,
    question: faq.question,
    answer: faq.answer,
    category: faq.category || '通用问答',
    contentType: faq.contentType || 'TEXT',
    imageUrls: Array.isArray(imgs) ? [...imgs] : [],
    videoUrls: Array.isArray(vids) ? [...vids] : [],
    aliasList: [...(faq.aliases || [])],
    directStrict: !!faq.directStrict,
    originalQuestion: faq.question,
    originalAliases: [...(faq.aliases || [])]
  })
  faqModalOpen.value = true
}

async function handleFaqImageUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  if (faqForm.imageUrls.length >= MAX_FAQ_IMAGES) {
    showToast(`单条 FAQ 最多关联 ${MAX_FAQ_IMAGES} 张图片`, 'warning')
    e.target.value = ''
    return
  }
  uploadingFaqImg.value = true
  const formData = new FormData()
  formData.append('file', file)

  const res = await http.upload('/api/knowledge-bases/upload-image', formData)
  uploadingFaqImg.value = false
  e.target.value = ''

  if (res.success && res.data?.url) {
    faqForm.imageUrls.push(res.data.url)
    showToast('图片上传成功', 'success')
  } else {
    showToast(res.message || '图片上传失败', 'error')
  }
}

function removeFaqImage(idx) {
  faqForm.imageUrls.splice(idx, 1)
}

function addExternalFaqImage() {
  const raw = externalImageUrlInput.value.trim()
  if (!raw) return
  if (faqForm.imageUrls.length >= MAX_FAQ_IMAGES) {
    showToast(`单条 FAQ 最多关联 ${MAX_FAQ_IMAGES} 张图片（含本地与联网图片）`, 'warning')
    return
  }
  if (!/^https?:\/\/\S+$/i.test(raw)) {
    showToast('请输入以 http:// 或 https:// 开头的有效图片链接', 'warning')
    return
  }
  if (faqForm.imageUrls.includes(raw)) {
    showToast('该图片链接已添加', 'warning')
    return
  }
  faqForm.imageUrls.push(raw)
  externalImageUrlInput.value = ''
  showToast('已添加联网图片链接', 'success')
}

async function handleFaqVideoUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  if (faqForm.videoUrls.length >= MAX_FAQ_VIDEOS) {
    showToast(`单条 FAQ 最多关联 ${MAX_FAQ_VIDEOS} 个视频`, 'warning')
    e.target.value = ''
    return
  }
  if (file.size > MAX_FAQ_VIDEO_MB * 1024 * 1024) {
    showToast(`单个视频大小不能超过 ${MAX_FAQ_VIDEO_MB}MB，大视频建议使用外部视频链接`, 'warning')
    e.target.value = ''
    return
  }
  const ext = (file.name.split('.').pop() || '').toLowerCase()
  if (!['mp4', 'webm', 'mov'].includes(ext)) {
    showToast('仅支持 MP4、WEBM、MOV 格式视频', 'warning')
    e.target.value = ''
    return
  }

  uploadingFaqVideo.value = true
  faqVideoUploadProgress.value = 0
  const formData = new FormData()
  formData.append('file', file)

  const res = await http.uploadWithProgress('/api/knowledge-bases/upload-video', formData, (pct) => {
    faqVideoUploadProgress.value = pct
  })
  uploadingFaqVideo.value = false
  e.target.value = ''

  if (res.success && res.data?.url) {
    faqForm.videoUrls.push(res.data.url)
    showToast('视频上传成功', 'success')
  } else {
    showToast(res.message || '视频上传失败', 'error')
  }
}

function addExternalFaqVideo() {
  const raw = externalVideoUrlInput.value.trim()
  if (!raw) return
  if (faqForm.videoUrls.length >= MAX_FAQ_VIDEOS) {
    showToast(`单条 FAQ 最多关联 ${MAX_FAQ_VIDEOS} 个视频`, 'warning')
    return
  }
  if (!/^https?:\/\/\S+$/i.test(raw)) {
    showToast('请输入以 http:// 或 https:// 开头的有效视频链接', 'warning')
    return
  }
  if (faqForm.videoUrls.includes(raw)) {
    showToast('该视频链接已添加', 'warning')
    return
  }
  faqForm.videoUrls.push(raw)
  externalVideoUrlInput.value = ''
  showToast('已添加外部视频链接', 'success')
}

function removeFaqVideo(idx) {
  faqForm.videoUrls.splice(idx, 1)
}

function getFaqImages(faq) {
  if (!faq?.imageUrls) return []
  try {
    return typeof faq.imageUrls === 'string' ? JSON.parse(faq.imageUrls) : faq.imageUrls
  } catch {
    return []
  }
}

function getFaqVideos(faq) {
  if (!faq?.videoUrls) return []
  try {
    const parsed = typeof faq.videoUrls === 'string' ? JSON.parse(faq.videoUrls) : faq.videoUrls
    return Array.isArray(parsed) ? parsed.filter(u => typeof u === 'string' && u.trim()) : []
  } catch {
    return []
  }
}

function isExternalUrl(url) {
  return /^https?:\/\//i.test(String(url || ''))
}

function formatVideoLabel(url, idx) {
  if (!url) return `视频 ${idx + 1}`
  try {
    const clean = String(url).split('?')[0].split('#')[0]
    const name = decodeURIComponent(clean.substring(clean.lastIndexOf('/') + 1))
    if (name) return name.length > 26 ? name.slice(0, 23) + '...' : name
  } catch { /* ignore */ }
  return `视频 ${idx + 1}`
}

function previewImage(url) {
  previewImgUrl.value = url
}

function previewVideo(url) {
  previewVideoUrl.value = url
}

function faqFormValues() {
  return {
    question: faqForm.question.trim(),
    answer: faqForm.answer.trim(),
    category: faqForm.category.trim() || '通用问答',
    imageUrls: [...faqForm.imageUrls],
    videoUrls: [...faqForm.videoUrls]
  }
}

function closeFaqModal() {
  if (assistantPreview.actionId === faqPreview.value?.actionId) assistantPreview.actionId = null
  faqPreview.value = null
  faqPreviewValues = null
  faqPreviewError.value = ''
  faqModalOpen.value = false
}

watch(() => props.active, (active) => {
  if (!active && faqPreview.value) closeFaqModal()
})

function faqDetailPath(effect) {
  return '/api/knowledge-bases/' + encodeURIComponent(effect.kbId) + '/faqs/' + encodeURIComponent(effect.faqId)
}

async function openFaqAssistantPreview(effect) {
  if (!canManageKb(selectedKb.value)) return false
  if (effect.faqId) {
    const response = await http.get(faqDetailPath(effect))
    if (!response?.success || response.data?.id !== effect.faqId || selectedKb.value?.id !== effect.kbId
        || assistantPreview.actionId !== effect.actionId || faqModalOpen.value) return false
    openEditFaq(response.data)
  } else {
    openCreateFaq()
  }
  for (const field of ['question', 'answer', 'category', 'imageUrls', 'videoUrls']) {
    if (Object.hasOwn(effect.formData || {}, field)) faqForm[field] = effect.formData[field]
  }
  faqPreview.value = effect
  faqPreviewValues = faqFormValues()
  await nextTick()
  faqQuestionInput.value?.focus({ preventScroll: true })
  finishCopilotHud('FAQ 草稿已填入，请核对后保存')
  return true
}

async function refreshFaqAssistantResult(effect) {
  if (faqPreview.value?.actionId && faqPreview.value.actionId === effect.actionId) closeFaqModal()
  let keyword = effect.keyword || ''
  if (!keyword && effect.faqId) {
    const response = await http.get(faqDetailPath(effect))
    if (response?.success) keyword = response.data?.question || ''
    if (selectedKb.value?.id !== effect.kbId) return false
  }
  faqSearchKeyword.value = keyword
  selectedFaqCategory.value = '全部'
  faqPage.value = 1
  const loaded = await loadFaqs()
  if (!loaded) {
    showCopilotHud('FAQ 已保存，列表刷新失败，请重试刷新', 'error', 3800)
    return false
  }
  await nextTick()
  if (effect.faqId) {
    const row = document.querySelector('[data-copilot-faq="' + CSS.escape(effect.faqId) + '"]')
    if (row) spotlightElement(row, { durationMs: 2400, variant: 'flash' })
  }
  finishCopilotHud('FAQ 已保存并刷新列表')
  return true
}

async function saveFaq() {
  if (!faqForm.question.trim() || !faqForm.answer.trim()) {
    showToast('请完整填写 FAQ 问题与回答内容', 'warning')
    return
  }
  if (uploadingFaqImg.value || uploadingFaqVideo.value) {
    showToast('附件正在上传中，请稍候再保存', 'warning')
    return
  }
  if (!selectedKb.value) return

  if (faqPreview.value) {
    if (faqPreview.value.kbId !== selectedKb.value.id || savingFaq.value) return
    savingFaq.value = true
    faqPreviewError.value = ''
    try {
      const changedFields = Object.fromEntries(Object.entries(faqFormValues())
        .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(faqPreviewValues[key])))
      const result = await submitAssistantCard(faqPreview.value.actionId, changedFields)
      if (result.ok) closeFaqModal()
      else faqPreviewError.value = result.message
    } finally {
      savingFaq.value = false
    }
    return
  }

  let aliases = faqAliasLines()
  if (aliases.length > MAX_FAQ_ALIASES) {
    showToast(`每条 FAQ 最多 ${MAX_FAQ_ALIASES} 个相似问法，现在有 ${aliases.length} 个`, 'warning')
    return
  }
  // 改了标准问且已有相似问法：明确确认保留还是撤销
  if (faqForm.id && faqForm.originalAliases.length && faqForm.question.trim() !== faqForm.originalQuestion
      && sameAliasList(aliases, faqForm.originalAliases)) {
    const keep = await confirmDialog(`标准问已修改，这条 FAQ 有 ${aliases.length} 个相似问法：\n\n${aliases.join('\n')}\n\n`
      + '「确定」保留这些问法，「取消」全部撤销。')
    if (!keep) aliases = []
  }

  savingFaq.value = true
  let res
  const hasMedia = faqForm.imageUrls.length > 0 || faqForm.videoUrls.length > 0
  const payload = {
    question: faqForm.question.trim(),
    answer: faqForm.answer.trim(),
    category: faqForm.category.trim() || '通用问答',
    contentType: hasMedia ? 'MIXED' : 'TEXT',
    imageUrls: faqForm.imageUrls,
    videoUrls: faqForm.videoUrls,
    aliases,
    directStrict: !!faqForm.directStrict
  }

  if (faqForm.id) {
    res = await http.put(`/api/knowledge-bases/${selectedKb.value.id}/faqs/${faqForm.id}`, payload)
  } else {
    res = await http.post(`/api/knowledge-bases/${selectedKb.value.id}/faqs`, payload)
  }
  savingFaq.value = false

  if (res.success) {
    const warnings = res.data?.aliasWarnings || []
    if (warnings.length) {
      showToast('已保存。' + warnings.join('；'), 'warning')
    } else {
      showToast(faqForm.id ? 'FAQ 问答更新成功' : 'FAQ 问答添加成功并已同步向量化', 'success')
    }
    faqModalOpen.value = false
    loadFaqs()
    loadFaqCategories()
    if (aliases.length || faqForm.originalAliases.length) setTimeout(loadFaqDirectStatus, 800)
  } else {
    showToast(res.message || '保存 FAQ 失败', 'error')
  }
}

// ==================== 删除逻辑统一处理 ====================

function confirmDeleteKb(kb) {
  pendingDeleteType.value = 'kb'
  pendingDeleteItem.value = kb
  pendingDeleteTitle.value = `知识库「${kb.name}」`
  deleteModalOpen.value = true
}

function confirmDeleteDoc(doc) {
  pendingDeleteType.value = 'doc'
  pendingDeleteItem.value = doc
  pendingDeleteTitle.value = `文档「${doc.name}」`
  deleteModalOpen.value = true
}

function confirmDeleteFaq(faq) {
  pendingDeleteType.value = 'faq'
  pendingDeleteItem.value = faq
  pendingDeleteTitle.value = `问答「${faq.question}」`
  deleteModalOpen.value = true
}

async function executeDelete() {
  deleting.value = true
  let res

  if (pendingDeleteType.value === 'kb') {
    res = await http.del(`/api/knowledge-bases/${pendingDeleteItem.value.id}`)
    deleting.value = false
    if (res.success) {
      showToast('知识库已彻底删除', 'success')
      deleteModalOpen.value = false
      loadKnowledgeBases()
    } else {
      showToast(res.message || '删除失败', 'error')
    }
  } else if (pendingDeleteType.value === 'doc') {
    res = await http.del(`/api/knowledge-bases/${selectedKb.value.id}/documents/${pendingDeleteItem.value.id}`)
    deleting.value = false
    if (res.success) {
      showToast('文档已成功删除', 'success')
      deleteModalOpen.value = false
      loadDocuments()
    } else {
      showToast(res.message || '删除失败', 'error')
    }
  } else if (pendingDeleteType.value === 'faq') {
    res = await http.del(`/api/knowledge-bases/${selectedKb.value.id}/faqs/${pendingDeleteItem.value.id}`)
    deleting.value = false
    if (res.success) {
      showToast('FAQ 问答已删除', 'success')
      deleteModalOpen.value = false
      loadFaqs()
      loadFaqCategories()
    } else {
      showToast(res.message || '删除失败', 'error')
    }
  }
}

// ==================== 格式化辅助工具 ====================

function formatWordCount(val) {
  const n = Number(val || 0)
  if (n >= 10000) return (n / 10000).toFixed(1) + ' 万字'
  if (n >= 1000) return (n / 1000).toFixed(1) + ' 千字'
  return n + ' 字'
}

function formatFileSize(bytes) {
  const n = Number(bytes || 0)
  if (n === 0) return '0 B'
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
  return (n / (1024 * 1024)).toFixed(2) + ' MB'
}

function formatTime(str) {
  if (!str) return '-'
  try {
    const d = new Date(str)
    if (isNaN(d.getTime())) return str
    const pad = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch {
    return str
  }
}

function getFileIconClass(ext) {
  const e = (ext || '').toLowerCase()
  if (e === 'pdf') return 'fa-solid fa-file-pdf text-rose'
  if (e === 'docx' || e === 'doc') return 'fa-solid fa-file-word text-blue'
  if (e === 'xlsx' || e === 'xls' || e === 'csv') return 'fa-solid fa-file-excel text-emerald'
  if (e === 'md' || e === 'markdown' || e === 'mdx') return 'fa-brands fa-markdown text-purple'
  if (e === 'html' || e === 'htm') return 'fa-brands fa-html5 text-orange'
  return 'fa-solid fa-file-lines text-blue'
}

function getDocStatusBadge(status) {
  const s = (status || '').toLowerCase()
  if (s === 'completed') return 'badge-success'
  if (s === 'indexing') return 'badge-info'
  if (s === 'waiting' || s === 'queuing') return 'badge-warning'
  return 'badge-danger'
}

function getDocStatusLabel(status) {
  const s = (status || '').toLowerCase()
  if (s === 'completed') return '已就绪'
  if (s === 'indexing') return '正在切片'
  if (s === 'waiting' || s === 'queuing') return '排队中'
  if (s === 'paused') return '已暂停'
  return '处理异常'
}

async function loadViewLayoutPreference() {
  const res = await http.get('/api/auth/preferences')
  const layout = res.success ? res.data?.kbViewLayout : ''
  if (layout === 'table' || layout === 'card') {
    viewLayout.value = layout
    localStorage.setItem(KB_VIEW_LAYOUT_KEY, layout)
  }
  persistLayoutReady = true
}

onMounted(() => {
  searchKeyword.value = ''
  scopeFilter.value = 'all'
  kbPage.value = 1
  loadSourceStatus()
  loadKnowledgeBases()
  loadViewLayoutPreference()
})
</script>

<style scoped>
.qa-pending-badge { margin-left: 4px; padding: 0 6px; border-radius: 999px; background: var(--accent-rose, #e11d48); color: #fff; font-size: 11px; line-height: 16px; }
.gen-review-switch { display: inline-flex; gap: 2px; padding: 3px; margin-bottom: 14px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); }
.gen-review-switch button { display: inline-flex; align-items: center; gap: 6px; padding: 5px 14px; font: inherit; font-size: 13px; color: var(--text-secondary); background: transparent; border: none; border-radius: 8px; cursor: pointer; }
.gen-review-switch button.active { color: var(--text-primary); font-weight: 600; background: var(--bg-card); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.gen-review-count { padding: 0 6px; font-size: 11px; line-height: 16px; border-radius: 999px; color: #fff; background: var(--accent-rose, #e11d48); }
.doc-filename-link { color: var(--accent-blue, #3b82f6); text-decoration: none; cursor: pointer; }
.doc-filename-link:hover { text-decoration: underline; }
.chunk-settings-box {
  margin: 10px 0 4px;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-input, transparent);
}
.chunk-settings-head { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; font-size: 13px; }
.chunk-settings-title { font-weight: 600; }
.chunk-radio { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.chunk-settings-hint { font-size: 12px; color: var(--text-muted); margin: 6px 0 0; line-height: 1.5; }
.chunk-settings-head .chunk-settings-hint { margin: 0; }
.chunk-qa-auto { margin-top: 8px; font-size: 12px; color: var(--text-secondary); align-items: flex-start; }
.chunk-settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 8px 12px;
  margin-top: 10px;
}
.chunk-settings-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-muted); }
.chunk-settings-grid input, .chunk-settings-grid select {
  padding: 6px 8px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-card, #fff);
  color: var(--text-primary, inherit);
  font-size: 13px;
}
.pending-submit-row { gap: 8px; }
.chunk-doc-tag {
  margin-left: 6px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue, #3b82f6);
  font-size: 11px;
  white-space: nowrap;
}
.chunk-preview-body { max-height: 65vh; overflow-y: auto; }
.chunk-preview-stats { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13px; }
.chunk-preview-item { margin-top: 10px; border: 1px solid var(--border-color); border-radius: 8px; padding: 8px 10px; }
.chunk-preview-meta { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--text-muted); }
.chunk-preview-title { color: var(--accent-blue, #3b82f6); }
.chunk-preview-content {
  margin: 6px 0 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.6;
  max-height: 220px;
  overflow-y: auto;
}
.rerank-locked-hint {
  margin: 0 0 12px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-muted);
}

.rerank-locked-hint .kb-gateway-link {
  margin: 0 0 0 4px;
}

.kb-figure-progress {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 10px;
  padding: 9px 14px;
  border-radius: 10px;
  font-size: 13px;
  background: rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.25);
  color: var(--text-primary, inherit);
}
.kb-figure-cancel {
  flex-shrink: 0;
  margin-left: auto;
  padding: 3px 12px;
  border: 1px solid rgba(59, 130, 246, 0.35);
  border-radius: 999px;
  background: var(--bg-card, #fff);
  color: var(--accent-blue, #3b82f6);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.kb-figure-cancel:hover:not(:disabled) {
  background: rgba(59, 130, 246, 0.1);
}
.kb-figure-cancel:disabled {
  opacity: 0.6;
  cursor: default;
}
.kb-figure-progress > i {
  color: var(--accent-blue, #3b82f6);
}
.kb-figure-progress-bar {
  margin-left: auto;
  flex: 0 0 160px;
  height: 6px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.25);
  overflow: hidden;
}
.kb-figure-progress-bar span {
  display: block;
  height: 100%;
  background: var(--accent-blue, #3b82f6);
  transition: width 0.4s;
}
.upload-transfer-bar {
  width: min(320px, 80vw);
  height: 6px;
  margin: 8px auto 6px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.28);
  overflow: hidden;
}
.upload-transfer-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--accent-blue, #3b82f6), #6366f1);
  transition: width 0.2s ease;
}
.kb-index-progress {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 10px;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13px;
  background: rgba(99, 102, 241, 0.08);
  border: 1px solid rgba(99, 102, 241, 0.28);
  color: var(--text-primary, inherit);
}
.kb-index-progress > i {
  color: #6366f1;
  flex-shrink: 0;
}
.kb-index-progress-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kb-index-progress-pct {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #4f46e5;
  flex-shrink: 0;
}
.kb-index-progress-bar {
  flex: 0 0 160px;
  height: 7px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.28);
  overflow: hidden;
  flex-shrink: 0;
}
.kb-index-progress-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #3b82f6, #6366f1);
  transition: width 0.35s ease;
}
.doc-index-progress-cell {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.doc-index-mini-bar {
  width: 96px;
  height: 4px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.28);
  overflow: hidden;
}
.doc-index-mini-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #3b82f6, #6366f1);
  transition: width 0.35s ease;
}
.doc-figure-tag {
  border: none;
  cursor: pointer;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 19px;
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
  white-space: nowrap;
}
.doc-figure-tag.busy {
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue, #3b82f6);
}
.retrieval-final-figures {
  margin: 0 0 14px;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-card, #fff);
}
.rff-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
}
.rff-head > i { color: var(--accent-blue, #3b82f6); }
.rff-note { font-size: 12px; color: var(--text-muted); }
.doc-figure-tag.review {
  background: rgba(245, 158, 11, 0.14);
  color: #b45309;
}
.kb-form-dialog {
  max-width: min(1080px, 95vw) !important;
}
.kb-form-cols {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 0 28px;
  align-items: start;
}
.kb-form-col {
  min-width: 0;
}
.kb-form-col + .kb-form-col {
  padding-left: 28px;
  border-left: 1px solid var(--border-color);
}
.kb-form-col .retrieval-method-grid {
  grid-template-columns: 1fr;
  gap: 8px;
}
.kb-form-col .retrieval-method-grid .retrieval-card-desc {
  margin-top: 2px;
}
@media (max-width: 860px) {
  .kb-form-cols {
    grid-template-columns: 1fr;
  }
  .kb-form-col + .kb-form-col {
    padding-left: 0;
    border-left: none;
  }
}
.kb-figure-on {
  margin-left: 4px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 18px;
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
}
.mode-tab-btn:disabled,
.toggle-switch-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* 列表加载 / 空状态 */
.kb-loading-state,
.kb-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 56px 20px;
  text-align: center;
  color: var(--text-muted);
}

.kb-empty-state .empty-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--bg-input);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
}

.kb-empty-state h3 {
  margin: 0;
  font-size: 15px;
  color: var(--text-primary);
}

.kb-empty-state p {
  margin: 0;
  max-width: 460px;
  font-size: 13px;
  line-height: 1.6;
}

.kb-empty-state .empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 6px;
}

.retrieval-test-tab {
  display: flex;
  flex-direction: column;
  gap: 20px;
  animation: fadeIn 0.25s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

.retrieval-test-header-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 22px 26px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md, 12px);
  box-shadow: var(--shadow-card);
  backdrop-filter: blur(12px);
  gap: 20px;
  flex-wrap: wrap;
}

.retrieval-header-info {
  flex: 1;
  min-width: 280px;
}

.retrieval-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.badge-recall-test {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: rgba(99, 102, 241, 0.12);
  border: 1px solid rgba(99, 102, 241, 0.35);
  color: var(--accent-purple, #8b5cf6);
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}

.badge-recall-engine, .badge-recall-version {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
}

.badge-recall-engine strong,
.badge-recall-version strong {
  color: var(--text-primary);
}

.retrieval-header-desc {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.btn-toggle-params {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 18px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  border-radius: var(--radius-sm, 8px);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.btn-toggle-params:hover {
  background: rgba(59, 130, 246, 0.08);
  border-color: var(--accent-blue);
  color: var(--accent-blue);
  transform: translateY(-1px);
}

.retrieval-params-card {
  padding: 22px 26px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md, 12px);
  box-shadow: var(--shadow-card);
  backdrop-filter: blur(12px);
}

.params-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.params-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

.param-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 14px 16px;
  transition: border-color 0.2s ease;
}

.param-item:hover {
  border-color: var(--border-hover);
}

.param-item-span2 {
  grid-column: span 2;
}

@media (max-width: 768px) {
  .param-item-span2 {
    grid-column: span 1;
  }
}

.param-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
}

.param-label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.param-val-badge {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-blue);
  background: rgba(59, 130, 246, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.param-hint {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 2px;
  line-height: 1.45;
}

.method-pills {
  display: flex;
  gap: 6px;
  background: var(--bg-card);
  padding: 4px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.method-pill {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 10px;
  font-size: 12px;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  font-weight: 500;
}

.method-pill:hover {
  color: var(--text-primary);
}

.method-pill.active {
  background: var(--accent-blue);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 6px rgba(59, 130, 246, 0.35);
}

.rerank-toggle-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
  flex-wrap: wrap;
}

.toggle-switch-btn {
  width: 42px;
  height: 24px;
  background: var(--border-hover, #cbd5e1);
  border: none;
  border-radius: 12px;
  padding: 2px;
  cursor: pointer;
  position: relative;
  transition: background 0.25s ease;
  flex-shrink: 0;
}

.toggle-switch-btn.active {
  background: var(--brand-strong);
}

.child-toggle-bar {
  padding: 6px 10px;
  background: rgba(168, 85, 247, 0.08);
  border: 1px dashed rgba(168, 85, 247, 0.25);
  border-radius: 6px;
}

.btn-toggle-child {
  transition: all 0.2s ease;
}

.btn-toggle-child:hover {
  background: rgba(168, 85, 247, 0.2) !important;
  border-color: rgba(168, 85, 247, 0.6) !important;
}

.tag-parent-expanded {
  animation: fadeIn 0.3s ease;
}

.switch-ball {
  display: block;
  width: 20px;
  height: 20px;
  background: #ffffff;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  transition: transform 0.25s ease;
}

.toggle-switch-btn.active .switch-ball {
  transform: translateX(18px);
}

.toggle-switch-text {
  font-size: 12.5px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.weights-slider-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.weights-scale-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--text-muted);
}

.retrieval-query-box {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md, 12px);
  padding: 22px 26px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.query-input-wrap {
  display: flex;
  align-items: center;
  position: relative;
  background: var(--bg-input);
  border: 1.5px solid var(--border-color);
  border-radius: 12px;
  padding: 6px 8px 6px 16px;
  min-height: 52px;
  transition: all 0.2s ease;
}

.query-input-wrap:focus-within {
  border-color: var(--accent-blue);
  box-shadow: 0 0 0 3.5px rgba(59, 130, 246, 0.15);
}

.query-icon {
  color: var(--text-muted);
  margin-right: 12px;
  font-size: 16px;
}

.query-input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 14.5px;
  outline: none;
  line-height: 1.5;
}

.query-input::placeholder {
  color: var(--text-muted);
  opacity: 0.8;
}

.btn-clear-query {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 6px;
  border-radius: 4px;
  margin-right: 8px;
  transition: color 0.2s;
}

.btn-clear-query:hover {
  color: var(--text-primary);
}

.btn-execute-test {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 22px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border: none;
  color: #ffffff;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-execute-test:hover:not(:disabled) {
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.35);
  transform: translateY(-1px);
}

.btn-execute-test:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.sample-queries-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.sample-label {
  font-size: 12.5px;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
}

.query-chip {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 12px;
  padding: 5px 13px;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.query-chip:hover {
  background: rgba(59, 130, 246, 0.08);
  border-color: var(--accent-blue);
  color: var(--accent-blue);
  transform: translateY(-1px);
}

.retrieval-result-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  padding: 16px 22px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  box-shadow: var(--shadow-card);
  gap: 14px;
}

.result-banner-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.result-stat-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 6px;
}

.result-stat-chip.hit-count {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: var(--accent-emerald, #10b981);
}

.result-stat-chip.latency {
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  color: var(--accent-amber, #f59e0b);
}

.result-stat-chip.engine {
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  color: var(--accent-blue, #3b82f6);
}

.engine-src-tag {
  font-size: 11.5px;
  color: var(--text-muted);
}

.result-query-tag {
  font-size: 12.5px;
  color: var(--text-muted);
  max-width: 320px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.retrieval-chunks-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.retrieval-chunk-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  box-shadow: var(--shadow-card);
  overflow: hidden;
  transition: all 0.25s ease;
}

.retrieval-chunk-card:hover {
  border-color: rgba(99, 102, 241, 0.45);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  transform: translateY(-1px);
}

.chunk-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  background: var(--bg-card-hover);
  border-bottom: 1px solid var(--border-color);
  flex-wrap: wrap;
  gap: 10px;
}

.chunk-rank-box {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.chunk-rank-badge {
  font-size: 12px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--border-hover, #475569);
  color: #fff;
}

.chunk-rank-badge.rank-1 {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #fff;
}

.chunk-rank-badge.rank-2 {
  background: linear-gradient(135deg, #94a3b8, #64748b);
  color: #fff;
}

.chunk-rank-badge.rank-3 {
  background: linear-gradient(135deg, #b45309, #78350f);
  color: #fff;
}

.chunk-doc-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.chunk-seg-index, .chunk-tokens {
  font-size: 11.5px;
  color: var(--text-secondary);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  padding: 2px 8px;
  border-radius: 4px;
}

.chunk-score-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.chunk-score-pill {
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 4px;
  font-weight: 600;
}

.chunk-score-pill.score-fused {
  border-width: 1px;
  border-style: solid;
}

.chunk-score-pill.score-high {
  background: rgba(16, 185, 129, 0.15);
  border-color: rgba(16, 185, 129, 0.4);
  color: var(--accent-emerald, #10b981);
}

.chunk-score-pill.score-mid {
  background: rgba(59, 130, 246, 0.15);
  border-color: rgba(59, 130, 246, 0.4);
  color: var(--accent-blue, #3b82f6);
}

.chunk-score-pill.score-low {
  background: rgba(245, 158, 11, 0.15);
  border-color: rgba(245, 158, 11, 0.4);
  color: var(--accent-amber, #f59e0b);
}

.chunk-score-pill.score-sub {
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: normal;
}

.chunk-score-pill.score-rerank {
  color: var(--accent-purple, #8b5cf6);
}

.chunk-card-body {
  padding: 18px 20px;
}

.chunk-content-text {
  font-size: 14px;
  line-height: 1.75;
  color: var(--text-primary);
  white-space: pre-wrap;
  word-break: break-word;
}

.chunk-content-text.collapsed {
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.btn-expand-chunk {
  background: transparent;
  border: none;
  color: var(--accent-blue);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  padding: 8px 0 0 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.btn-expand-chunk:hover {
  text-decoration: underline;
}

.chunk-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 20px;
  background: var(--bg-input);
  border-top: 1px solid var(--border-color);
}

.chunk-id-text {
  font-size: 11.5px;
  color: var(--text-muted);
  font-family: monospace;
}

.btn-copy-chunk {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-copy-chunk:hover {
  background: rgba(59, 130, 246, 0.1);
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.retrieval-empty-state, .retrieval-placeholder-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 56px 28px;
  background: var(--bg-card);
  border: 1.5px dashed var(--border-color);
  border-radius: 14px;
  box-shadow: var(--shadow-card);
}

.diagnostic-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: rgba(245, 158, 11, 0.12);
  color: var(--accent-amber);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  margin-bottom: 18px;
}

.placeholder-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: rgba(99, 102, 241, 0.12);
  color: var(--accent-purple, #8b5cf6);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  margin-bottom: 18px;
}

.retrieval-empty-state h3, .retrieval-placeholder-state h3 {
  margin: 0 0 8px 0;
  font-size: 17px;
  font-weight: 600;
  color: var(--text-primary);
}

.retrieval-placeholder-state p {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.65;
  max-width: 520px;
}

.diagnostic-box {
  max-width: 600px;
  width: 100%;
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.diagnostic-reason {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 18px;
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.25);
  border-radius: 10px;
  font-size: 13.5px;
  color: var(--text-primary);
  text-align: left;
  line-height: 1.6;
}

.diagnostic-reason i {
  color: var(--accent-amber);
  margin-top: 3px;
  font-size: 16px;
}

.diagnostic-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-diag-action {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: linear-gradient(135deg, #10b981, #059669);
  border: none;
  color: #fff;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-diag-action:hover {
  background: linear-gradient(135deg, #059669, #047857);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
  transform: translateY(-1px);
}

.btn-diag-action.secondary {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
}

.btn-diag-action.secondary:hover {
  background: var(--bg-card-hover);
  border-color: var(--border-hover);
  color: var(--text-primary);
  box-shadow: none;
}

/* ==================== P3 样式增强: 模式切换、双引擎影子评测与成本看板 ==================== */

.badge-subtab-p3 {
  display: inline-block;
  padding: 1px 6px;
  font-size: 10px;
  font-weight: 700;
  border-radius: 4px;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #fff;
  margin-left: 5px;
}

/* ==================== 成本与治理看板 (Cost & Governance Tab) ==================== */
.cost-governance-tab {
  display: flex;
  flex-direction: column;
  gap: 22px;
  animation: fadeIn 0.25s ease;
}

.cost-header-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 22px 28px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 14px;
  box-shadow: var(--shadow-card);
  gap: 20px;
  flex-wrap: wrap;
}

.cost-banner-info {
  flex: 1;
  min-width: 280px;
}

.cost-banner-info h3 {
  margin: 0 0 8px 0;
  font-size: 17px;
  color: var(--text-primary);
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 10px;
}

.cost-banner-info p {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.65;
  max-width: 900px;
}

/* 刷新指标按钮（解决图标重叠问题） */
.btn-cost-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 18px;
  height: 38px;
  min-width: 110px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  border-radius: var(--radius-sm, 8px);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  flex-shrink: 0;
}

.btn-cost-refresh:hover:not(:disabled) {
  background: rgba(245, 158, 11, 0.1);
  border-color: var(--accent-amber);
  color: var(--accent-amber);
  transform: translateY(-1px);
}

.btn-cost-refresh:disabled {
  opacity: 0.55;
  cursor: wait;
}

.cost-stats-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
}

.cost-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px 24px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 14px;
  box-shadow: var(--shadow-card);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}

.cost-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
}

.cost-card.card-blue { border-color: rgba(59, 130, 246, 0.3); }
.cost-card.card-emerald { border-color: rgba(16, 185, 129, 0.3); }
.cost-card.card-purple { border-color: rgba(168, 85, 247, 0.3); }
.cost-card.card-amber { border-color: rgba(245, 158, 11, 0.35); }

.cost-card-icon {
  width: 50px;
  height: 50px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  flex-shrink: 0;
}

.card-blue .cost-card-icon { background: rgba(59, 130, 246, 0.12); color: var(--accent-blue); }
.card-emerald .cost-card-icon { background: rgba(16, 185, 129, 0.12); color: var(--accent-emerald); }
.card-purple .cost-card-icon { background: rgba(168, 85, 247, 0.12); color: var(--accent-purple, #8b5cf6); }
.card-amber .cost-card-icon { background: rgba(245, 158, 11, 0.12); color: var(--accent-amber); }

.cost-card-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.cost-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
}

.cost-val {
  font-size: 26px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.5px;
  line-height: 1.2;
  margin: 4px 0 2px;
}

.cost-val small {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-muted);
}

.cost-sub {
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.45;
}

.governance-details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

@media (max-width: 860px) {
  .governance-details-grid {
    grid-template-columns: 1fr;
  }
}

.gov-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 14px;
  padding: 22px 26px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.gov-card-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.gov-card-header h4 {
  margin: 0;
  font-size: 15px;
  color: var(--text-primary);
  font-weight: 600;
}

.gov-card-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.format-chips-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.format-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  font-size: 12.5px;
  background: var(--bg-input);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
  font-weight: 500;
  transition: all 0.2s ease;
}

.format-chip.active {
  border-color: rgba(59, 130, 246, 0.35);
  background: rgba(59, 130, 246, 0.08);
  color: var(--accent-blue);
}

.gov-card-tip {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-secondary);
  line-height: 1.6;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  background: rgba(16, 185, 129, 0.06);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 8px;
  padding: 12px 16px;
}

.ocr-status-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.ocr-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 12.5px;
  font-weight: 600;
}

.ocr-status-badge.enabled {
  background: rgba(16, 185, 129, 0.12);
  color: var(--accent-emerald, #10b981);
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.ocr-status-badge.disabled {
  background: var(--bg-input);
  color: var(--text-muted);
  border: 1px solid var(--border-color);
}

.ocr-feature-tag {
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
}

/* ==================== P4 差异化超越与多模态样式 (Phase P4) ==================== */
.btn-offline-badge {
  background: rgba(16, 185, 129, 0.12) !important;
  color: #10b981 !important;
  border: 1px solid rgba(16, 185, 129, 0.3) !important;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-offline-badge:hover {
  background: rgba(16, 185, 129, 0.2) !important;
  border-color: rgba(16, 185, 129, 0.5) !important;
}

.btn-clear-cache-small {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  font-size: 11.5px;
  border-radius: 4px;
  background: var(--bg-input);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #ef4444;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  margin-left: auto;
}

.btn-clear-cache-small:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.12);
  border-color: #ef4444;
}

.cache-hit-chip {
  background: rgba(16, 185, 129, 0.15) !important;
  border-color: rgba(16, 185, 129, 0.4) !important;
  color: #10b981 !important;
}

.tag-cache-hit {
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.3);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.tag-graph-hit {
  background: rgba(6, 182, 212, 0.12);
  color: #0891b2;
  border: 1px solid rgba(6, 182, 212, 0.3);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.badge-matched-by {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(139, 92, 246, 0.12);
  color: #8b5cf6;
  border: 1px solid rgba(139, 92, 246, 0.3);
}

.badge-matched-by.match-vector,
.badge-matched-by.matched-image_vector {
  background: rgba(168, 85, 247, 0.15);
  color: #9333ea;
  border-color: rgba(168, 85, 247, 0.3);
}

.badge-matched-by.match-caption,
.badge-matched-by.matched-caption {
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
  border-color: rgba(59, 130, 246, 0.3);
}

.badge-matched-by.matched-text_only {
  background: var(--bg-input);
  color: var(--text-muted);
  border-color: var(--border-color);
}

.card-image-chunk {
  border-left: 3px solid #a855f7 !important;
}

.card-graph-chunk {
  border-left: 3px solid #06b6d4 !important;
}

/* 多模态图文切片展示卡片 (Chapter 18) */
.chunk-image-card {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  margin-bottom: 12px;
  padding: 12px 14px;
  background: var(--bg-input);
  border: 1px solid rgba(168, 85, 247, 0.25);
  border-radius: 10px;
}

.image-thumb-wrap {
  position: relative;
  width: 120px;
  height: 80px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
  cursor: pointer;
  border: 1px solid var(--border-color);
  background: var(--bg-card);
}

.chunk-img-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s ease;
}

.thumb-zoom-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 11px;
  color: #f1f5f9;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.image-thumb-wrap:hover .thumb-zoom-overlay {
  opacity: 1;
}

.image-thumb-wrap:hover .chunk-img-thumb {
  transform: scale(1.05);
}

.image-meta-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.image-matched-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.image-url-link {
  font-size: 11px;
  color: var(--text-muted);
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.image-caption-text {
  font-size: 12.5px;
  color: var(--text-secondary);
  font-style: italic;
  line-height: 1.5;
  background: var(--bg-card);
  padding: 6px 10px;
  border-radius: 6px;
  border-left: 3px solid #8b5cf6;
}

/* GraphRAG 弹窗样式 */
.modal-graph-dialog {
  max-width: 780px !important;
  background: var(--bg-secondary) !important;
  border: 1px solid var(--border-color) !important;
}

.graph-modal-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.graph-modal-title i {
  font-size: 24px;
}

.graph-modal-title h3 {
  margin: 0 0 2px 0;
  font-size: 16px;
  color: var(--text-primary);
}

.graph-modal-subtitle {
  font-size: 12px;
  color: var(--text-muted);
}

.graph-modal-body {
  max-height: 60vh;
  overflow-y: auto;
  padding: 18px 22px !important;
}

.graph-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.graph-stats-pills {
  display: flex;
  gap: 8px;
}

.graph-stat-pill {
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 6px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.graph-search-wrap {
  position: relative;
  min-width: 260px;
}

.graph-search-wrap i.fa-magnifying-glass {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  font-size: 12px;
}

.graph-search-input {
  padding-left: 30px !important;
  padding-right: 28px !important;
  font-size: 12px !important;
  background: var(--bg-input) !important;
  color: var(--text-primary) !important;
  border-color: var(--border-color) !important;
}

.btn-clear-graph-search {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 11px;
}

.triplets-list-scroll {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.graph-triplet-card {
  padding: 12px 14px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.graph-triplet-card:hover {
  border-color: rgba(6, 182, 212, 0.5);
}

.triplet-main-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.node-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.source-node {
  background: rgba(6, 182, 212, 0.12);
  color: #0891b2;
  border: 1px solid rgba(6, 182, 212, 0.35);
}

.target-node {
  background: rgba(168, 85, 247, 0.12);
  color: var(--accent-purple, #8b5cf6);
  border: 1px solid rgba(168, 85, 247, 0.35);
}

.predicate-arrow {
  display: flex;
  align-items: center;
  gap: 6px;
}

.predicate-label {
  font-size: 11.5px;
  color: var(--accent-amber);
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.25);
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 500;
}

.arrow-head {
  font-size: 10px;
  color: var(--text-muted);
}

.triplet-source-chunk {
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--text-muted);
  line-height: 1.4;
  padding: 6px 10px;
  background: var(--bg-input);
  border-radius: 4px;
  display: flex;
  gap: 6px;
}

.graph-empty-state,
.graph-loading-state {
  text-align: center;
  padding: 36px 16px;
  color: var(--text-muted);
  font-size: 13px;
}

/* 100% 私有化离线报告弹窗样式 */
.modal-offline-dialog {
  max-width: 820px !important;
  background: var(--bg-secondary) !important;
  border: 1px solid var(--border-color) !important;
}

.offline-modal-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.offline-modal-title h3 {
  margin: 0 0 2px 0;
  font-size: 16px;
  color: var(--text-primary);
}

.offline-modal-subtitle {
  font-size: 12px;
  color: var(--text-muted);
}

.offline-modal-body {
  max-height: 65vh;
  overflow-y: auto;
  padding: 18px 22px !important;
}

.offline-overview-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  background: rgba(16, 185, 129, 0.08);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 10px;
  margin-bottom: 16px;
}

.overview-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.overview-left h4 {
  margin: 0 0 4px 0;
  font-size: 15px;
  color: var(--text-primary);
}

.overview-left p {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.overview-badges {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.badge-air-gapped {
  font-size: 11.5px;
  padding: 4px 10px;
  border-radius: 4px;
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.25);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.offline-components-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.offline-component-card {
  padding: 14px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.offline-component-card.card-ready {
  border-left: 3px solid #10b981;
}

.offline-component-card.card-warn {
  border-left: 3px solid #f59e0b;
}

.comp-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.comp-name-box {
  display: flex;
  align-items: center;
  gap: 8px;
}

.comp-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.dot-green {
  background: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.6);
}

.dot-red {
  background: #ef4444;
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.6);
}

.comp-name {
  font-size: 13px;
  color: var(--text-primary);
  font-weight: 600;
}

.comp-tag {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 4px;
}

.tag-local {
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.25);
}

.tag-warn {
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
  border: 1px solid rgba(245, 158, 11, 0.25);
}

.comp-type-label {
  font-size: 11.5px;
  color: var(--accent-blue);
  margin-bottom: 6px;
}

.comp-desc {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.5;
  margin: 0;
}

/* ==================== 白天模式专属优化 (Light Theme Enhancements) ==================== */
[data-theme="light"] .retrieval-test-header-card,
[data-theme="light"] .retrieval-params-card,
[data-theme="light"] .retrieval-query-box,
[data-theme="light"] .retrieval-result-banner,
[data-theme="light"] .retrieval-chunk-card,
[data-theme="light"] .cost-header-banner,
[data-theme="light"] .cost-card,
[data-theme="light"] .gov-card,
[data-theme="light"] .modal-graph-dialog,
[data-theme="light"] .modal-offline-dialog {
  background: #ffffff !important;
  border-color: #e2e8f0 !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04) !important;
}

[data-theme="light"] .query-input-wrap,
[data-theme="light"] .method-pills,
[data-theme="light"] .param-item,
[data-theme="light"] .chunk-card-footer,
[data-theme="light"] .offline-component-card,
[data-theme="light"] .graph-triplet-card,
[data-theme="light"] .chunk-image-card,
[data-theme="light"] .triplet-source-chunk {
  background: #f8fafc !important;
  border-color: #e2e8f0 !important;
}

[data-theme="light"] .chunk-card-header {
  background: #f1f5f9 !important;
  border-color: #e2e8f0 !important;
}

[data-theme="light"] .retrieval-empty-state,
[data-theme="light"] .retrieval-placeholder-state {
  background: #ffffff !important;
  border-color: #cbd5e1 !important;
}

[data-theme="light"] .query-chip,
[data-theme="light"] .btn-cost-refresh,
[data-theme="light"] .btn-toggle-params,
[data-theme="light"] .btn-copy-chunk,
[data-theme="light"] .format-chip,
[data-theme="light"] .badge-recall-engine,
[data-theme="light"] .badge-recall-version,
[data-theme="light"] .ocr-feature-tag,
[data-theme="light"] .graph-stat-pill {
  background: #ffffff !important;
  border-color: #e2e8f0 !important;
  color: #475569 !important;
}

[data-theme="light"] .btn-cost-refresh:hover,
[data-theme="light"] .btn-toggle-params:hover,
[data-theme="light"] .query-chip:hover,
[data-theme="light"] .btn-copy-chunk:hover {
  background: #f1f5f9 !important;
}

[data-theme="light"] .query-input {
  color: #0f172a !important;
}

[data-theme="light"] .query-input::placeholder {
  color: #94a3b8 !important;
}

[data-theme="light"] .chunk-content-text {
  color: #1e293b !important;
}

[data-theme="light"] .chunk-doc-name,
[data-theme="light"] .comp-name,
[data-theme="light"] .cost-val,
[data-theme="light"] .cost-banner-info h3,
[data-theme="light"] .gov-card-header h4,
[data-theme="light"] .params-card-title,
[data-theme="light"] .graph-modal-title h3,
[data-theme="light"] .offline-modal-title h3,
[data-theme="light"] .overview-left h4 {
  color: #0f172a !important;
}

[data-theme="light"] .cost-label,
[data-theme="light"] .retrieval-header-desc,
[data-theme="light"] .cost-banner-info p,
[data-theme="light"] .comp-desc,
[data-theme="light"] .overview-left p,
[data-theme="light"] .param-label,
[data-theme="light"] .param-hint,
[data-theme="light"] .toggle-switch-text {
  color: #475569 !important;
}

[data-theme="light"] .cost-sub,
[data-theme="light"] .chunk-id-text,
[data-theme="light"] .weights-scale-labels,
[data-theme="light"] .sample-label,
[data-theme="light"] .graph-modal-subtitle,
[data-theme="light"] .offline-modal-subtitle {
  color: #94a3b8 !important;
}

[data-theme="light"] .gov-card-tip {
  background: #ecfdf5 !important;
  border-color: #a7f3d0 !important;
  color: #065f46 !important;
}

[data-theme="light"] .diagnostic-reason {
  background: #fffbeb !important;
  border-color: #fde68a !important;
  color: #92400e !important;
}

[data-theme="light"] .offline-overview-banner {
  background: #ecfdf5 !important;
  border-color: #a7f3d0 !important;
}

/* ==================== 知识库资产列表精细化排版 ==================== */
.kb-table-wrap {
  width: 100%;
  overflow-x: auto;
  border-radius: var(--radius-md, 12px);
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  box-shadow: var(--shadow-card);
}

.kb-agent-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  min-width: 1100px;
}

.kb-agent-table th {
  background: var(--bg-input);
  padding: 13px 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-color);
  letter-spacing: 0.3px;
  white-space: nowrap;
  user-select: none;
}

.kb-agent-table td {
  padding: 14px 16px;
  font-size: 13px;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-color);
  vertical-align: middle;
}

.kb-agent-table tr:last-child td {
  border-bottom: none;
}

.kb-agent-table tr:hover td {
  background: var(--bg-card-hover);
}

/* 列宽度配置 */
.col-kb-name {
  width: 320px;
  min-width: 280px;
}
.col-kb-owner {
  width: 120px;
}
.col-kb-provider {
  width: 130px;
}
.col-kb-retrieval {
  width: 190px;
}
.col-kb-docs {
  width: 90px;
}
.col-kb-faqs {
  width: 95px;
}
.col-kb-words {
  width: 100px;
}
.col-kb-time {
  width: 135px;
}
.col-kb-actions {
  width: 175px;
}

/* 知识库名称与描述单元格 */
.kb-table-title-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 2px 0;
}

.kb-table-avatar {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  flex-shrink: 0;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.kb-table-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  flex: 1;
  justify-content: center;
}

.kb-table-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.kb-table-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  max-width: 180px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.35;
  letter-spacing: -0.2px;
}

.kb-pill-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 1.5px 7px;
  border-radius: 4px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  line-height: 1.35;
}

.kb-pill-badge.system {
  background: rgba(99, 102, 241, 0.12);
  color: #818cf8;
  border: 1px solid rgba(99, 102, 241, 0.28);
}

.kb-pill-badge.mine {
  background: rgba(16, 185, 129, 0.12);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.28);
}

.kb-pill-badge.other {
  background: rgba(245, 158, 11, 0.12);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.28);
}

.kb-table-desc {
  font-size: 12px;
  color: var(--text-muted);
  max-width: 255px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.4;
}

/* 所属账号单元格 */
.kb-cell-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  color: var(--text-secondary);
  max-width: 110px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 检索模式与向量模型单元格 */
.kb-retrieval-cell {
  display: flex;
  flex-direction: column;
  gap: 5px;
  align-items: flex-start;
  min-width: 0;
}

.kb-model-truncate {
  max-width: 155px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 11px;
  font-family: 'JetBrains Mono', Consolas, monospace;
}

/* 统计标签胶囊 */
.kb-stat-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.kb-stat-pill.blue {
  background: rgba(59, 130, 246, 0.1);
  color: #3b82f6;
  border: 1px solid rgba(59, 130, 246, 0.2);
}

.kb-stat-pill.emerald {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.2);
}

.kb-stat-pill.purple {
  background: rgba(139, 92, 246, 0.1);
  color: #8b5cf6;
  border: 1px solid rgba(139, 92, 246, 0.2);
}

/* 更新时间 */
.kb-time-label {
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}

/* ==================== FAQ 视频上传与卡片预览样式 ==================== */
.btn-upload-faq-video {
  background: rgba(139, 92, 246, 0.1);
  border-color: rgba(139, 92, 246, 0.35);
  color: #7c3aed;
}

.btn-upload-faq-video:hover:not(.disabled) {
  background: rgba(139, 92, 246, 0.18);
  border-color: rgba(139, 92, 246, 0.55);
}

.faq-video-progress-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}

.faq-video-progress-bar {
  flex: 1;
  height: 7px;
  border-radius: 999px;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.faq-video-progress-fill {
  height: 100%;
  background: var(--progress-fill);
  transition: width 0.2s ease;
}

.faq-video-progress-text {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-blue);
  min-width: 36px;
  text-align: right;
}

.faq-video-url-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.faq-video-url-input {
  flex: 1;
  min-width: 0;
}

.btn-add-video-url {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 13px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.18s ease;
}

.btn-add-video-url:hover:not(:disabled) {
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

.btn-add-video-url:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.faq-form-videos-preview {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.faq-form-video-chip {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 34px 6px 6px;
  border-radius: 9px;
  border: 1px solid var(--border-color);
  background: var(--bg-input);
}

.faq-form-video-thumb {
  position: relative;
  width: 80px;
  height: 46px;
  border-radius: 6px;
  overflow: hidden;
  border: none;
  padding: 0;
  background: #0f172a;
  flex-shrink: 0;
  cursor: pointer;
}

.faq-form-video-thumb video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.faq-thumb-play {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.35);
  color: #fff;
  font-size: 13px;
}

.faq-form-video-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.faq-form-video-name {
  font-size: 12.5px;
  color: var(--text-primary);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.faq-form-video-tag {
  align-self: flex-start;
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(139, 92, 246, 0.12);
  color: #8b5cf6;
}

.faq-form-video-tag.external {
  background: rgba(59, 130, 246, 0.12);
  color: var(--accent-blue);
}

.faq-img-ext-badge {
  position: absolute;
  left: 4px;
  bottom: 4px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.72);
  color: #fff;
  font-size: 10px;
  line-height: 1.3;
  pointer-events: none;
}

.faq-videos-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.faq-video-card-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px solid rgba(139, 92, 246, 0.28);
  background: rgba(139, 92, 246, 0.08);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.18s ease;
  text-align: left;
  max-width: 240px;
}

.faq-video-card-chip:hover {
  border-color: rgba(139, 92, 246, 0.6);
  background: rgba(139, 92, 246, 0.14);
}

.faq-video-play-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #8b5cf6;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  flex-shrink: 0;
}

.faq-video-card-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.faq-video-card-name {
  font-size: 12px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.faq-video-card-source {
  font-size: 10.5px;
  color: var(--text-muted);
}

.video-lightbox-box {
  position: relative;
  width: min(860px, 92vw);
  background: #0f172a;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.video-lightbox-player {
  display: block;
  width: 100%;
  max-height: 75vh;
  background: #000;
}

.video-lightbox-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(15, 23, 42, 0.95);
  color: #cbd5e1;
  font-size: 12px;
}

.video-lightbox-url {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.video-lightbox-ext {
  color: #60a5fa;
  white-space: nowrap;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.video-lightbox-ext:hover {
  text-decoration: underline;
}
.graph-pager { padding: 10px 20px; border-top: 1px solid var(--border-color); }
.triplets-list-scroll.is-loading { opacity: 0.55; pointer-events: none; transition: opacity 0.15s; }
.btn-toggle-orig-child { display: inline-flex; align-items: center; gap: 4px; padding: 0; font: inherit; font-size: 12px; color: #7c3aed; background: none; border: none; cursor: pointer; }
.btn-toggle-orig-child:hover { color: #6d28d9; }
.orig-child-text { margin-top: 6px; padding: 9px 12px; font-size: 12.5px; line-height: 1.6; color: var(--text-primary); background: color-mix(in srgb, #8b5cf6 8%, var(--bg-card)); border-left: 3px solid #8b5cf6; border-radius: 6px; white-space: pre-wrap; word-break: break-word; }
</style>
