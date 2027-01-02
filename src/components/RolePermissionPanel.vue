<template>
  <div class="roles-panel-page">
    <!-- Top Header -->
    <div class="roles-header-row">
      <div class="roles-title-group">
        <div class="roles-title-badge-row">
          <h2>{{ $t('m3830') }}</h2>
          <span class="roles-title-pill">RBAC MATRIX</span>
        </div>
        <p class="roles-subtitle">{{ $t('m3831') }}</p>
      </div>
    </div>

    <!-- 3 Role Summary Cards -->
    <div class="roles-cards-grid">
      <div v-for="role in rolesList" :key="role.code" class="role-overview-card" :class="'card-' + role.code.toLowerCase()">
        <div class="role-card-top">
          <div class="role-avatar-icon">
            <i v-if="role.code === 'SUPER_ADMIN'" class="fa-solid fa-shield-halved"></i>
            <i v-else-if="role.code === 'DEVELOPER'" class="fa-solid fa-code"></i>
            <i v-else class="fa-solid fa-eye"></i>
          </div>
          <div class="role-tag-pill" :class="'tag-' + role.code.toLowerCase()">
            <span>{{ $t('m3832') }}</span>
          </div>
        </div>

        <div class="role-card-body">
          <h3 class="role-card-name">{{ role.name }}</h3>
          <span class="role-card-code">{{ role.code }}</span>
          <p class="role-card-desc">{{ role.description }}</p>
        </div>

        <div class="role-card-footer">
          <div class="role-member-count">
            <i class="fa-solid fa-users"></i>
            <span>{{ role.userCount || 0 }} {{ $t('m3833') }}</span>
          </div>
          <span class="role-rule-note">{{ $t('m3834') }}</span>
        </div>
      </div>
    </div>

    <!-- Matrix Table Card -->
    <div class="table-view-card matrix-table-card">
      <div class="matrix-card-header">
        <div class="matrix-header-title">
          <i class="fa-solid fa-table-list"></i>
          <span>{{ $t('m3835') }}</span>
        </div>
        <span class="matrix-header-tip">{{ $t('m3836') }}</span>
      </div>

      <table class="agent-table matrix-table">
        <thead>
          <tr>
            <th style="width: 28%;">{{ $t('m3837') }}</th>
            <th style="width: 36%;">{{ $t('m3838') }}</th>
            <th style="text-align: center; width: 12%;">{{ $t('m2772') }}</th>
            <th style="text-align: center; width: 12%;">{{ $t('m0754') }}</th>
            <th style="text-align: center; width: 12%;">{{ $t('m3839') }}</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="(group, gIdx) in permissionGroups" :key="gIdx">
            <!-- Group Section Header Row -->
            <tr class="matrix-group-row">
              <td colspan="5">
                <div class="group-header-content">
                  <i :class="group.icon"></i>
                  <span>{{ group.title }}</span>
                </div>
              </td>
            </tr>

            <!-- Group Permission Items -->
            <tr v-for="(item, iIdx) in group.items" :key="iIdx" class="matrix-item-row">
              <td>
                <span class="matrix-item-name">{{ item.name }}</span>
              </td>
              <td>
                <span class="matrix-item-desc">{{ item.desc }}</span>
              </td>
              <td style="text-align: center;">
                <i v-if="item.admin" class="fa-solid fa-circle-check perm-check-icon check-admin"></i>
                <i v-else class="fa-solid fa-minus perm-dash-icon"></i>
              </td>
              <td style="text-align: center;">
                <i v-if="item.dev" class="fa-solid fa-circle-check perm-check-icon check-dev"></i>
                <i v-else class="fa-solid fa-minus perm-dash-icon"></i>
              </td>
              <td style="text-align: center;">
                <i v-if="item.viewer" class="fa-solid fa-circle-check perm-check-icon check-viewer"></i>
                <i v-else class="fa-solid fa-minus perm-dash-icon"></i>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n'
import { ref, onMounted } from 'vue'
import { http } from '../api/http'

const rolesList = ref([
  {
    code: 'SUPER_ADMIN',
    name: t('m2772'),
    description: t('m3840'),
    userCount: 1
  },
  {
    code: 'DEVELOPER',
    name: t('m0754'),
    description: t('m3841'),
    userCount: 1
  },
  {
    code: 'VIEWER',
    name: t('m3839'),
    description: t('m3842'),
    userCount: 0
  }
])

const permissionGroups = [
  {
    get title() { return t('m3843') },
    icon: 'fa-solid fa-network-wired',
    items: [
      { get name() { return t('m3844') }, get desc() { return t('m3845') }, admin: true, dev: false, viewer: false },
      { get name() { return t('m3846') }, get desc() { return t('m3847') }, admin: true, dev: false, viewer: false },
      { get name() { return t('m3848') }, get desc() { return t('m3849') }, admin: true, dev: true, viewer: false }
    ]
  },
  {
    get title() { return t('m3850') },
    icon: 'fa-solid fa-user-shield',
    items: [
      { get name() { return t('m3851') }, get desc() { return t('m3852') }, admin: true, dev: false, viewer: false },
      { get name() { return t('m3853') }, get desc() { return t('m3854') }, admin: true, dev: false, viewer: false },
      { get name() { return t('m3855') }, get desc() { return t('m3856') }, admin: true, dev: true, viewer: true }
    ]
  },
  {
    get title() { return t('m3857') },
    icon: 'fa-solid fa-robot',
    items: [
      { get name() { return t('m3260') }, get desc() { return t('m3858') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3859') }, get desc() { return t('m3860') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3861') }, get desc() { return t('m3862') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3863') }, get desc() { return t('m3864') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3865') }, get desc() { return t('m3866') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3867') }, get desc() { return t('m3868') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3869') }, get desc() { return t('m3870') }, admin: true, dev: true, viewer: false }
    ]
  },
  {
    get title() { return t('m3871') },
    icon: 'fa-solid fa-book-bookmark',
    items: [
      { get name() { return t('m3872') }, get desc() { return t('m3873') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3874') }, get desc() { return t('m3875') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3876') }, get desc() { return t('m3877') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3878') }, get desc() { return t('m3879') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3880') }, get desc() { return t('m3881') }, admin: true, dev: false, viewer: false }
    ]
  },
  {
    get title() { return t('m3882') },
    icon: 'fa-solid fa-shapes',
    items: [
      { get name() { return t('m3883') }, get desc() { return t('m3884') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3885') }, get desc() { return t('m3886') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3887') }, get desc() { return t('m3888') }, admin: true, dev: false, viewer: false }
    ]
  },
  {
    get title() { return t('m3889') },
    icon: 'fa-solid fa-chart-pie',
    items: [
      { get name() { return t('m3890') }, get desc() { return t('m3891') }, admin: true, dev: true, viewer: true },
      { get name() { return t('m3892') }, get desc() { return t('m3893') }, admin: true, dev: true, viewer: false },
      { get name() { return t('m3894') }, get desc() { return t('m3895') }, admin: true, dev: true, viewer: false }
    ]
  }
]

async function loadRoles() {
  try {
    const res = await http.get('/api/roles')
    if (res.success && res.data && res.data.length) {
      rolesList.value = res.data
    }
  } catch (e) {
    // fallback to static list
  }
}

defineExpose({
  loadRoles
})

onMounted(() => {
  loadRoles()
})
</script>

<style scoped>
.roles-panel-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

/* Header */
.roles-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.roles-title-badge-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.roles-title-badge-row h2 {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: -0.02em;
}

.roles-title-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: var(--radius-full);
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.25), rgba(6, 182, 212, 0.25));
  color: #a78bfa;
  border: 1px solid rgba(139, 92, 246, 0.35);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.roles-subtitle {
  color: var(--text-secondary);
  font-size: 0.88rem;
  margin: 6px 0 0 0;
}

/* Role Cards Grid */
.roles-cards-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
}

.role-overview-card {
  background: var(--bg-card);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
  box-shadow: var(--shadow-card);
  transition: all 0.2s ease;
}

.role-overview-card:hover {
  transform: translateY(-2px);
}

.role-overview-card.card-super_admin {
  border-top: 3px solid #a855f7;
}

.role-overview-card.card-developer {
  border-top: 3px solid #06b6d4;
}

.role-overview-card.card-viewer {
  border-top: 3px solid #94a3b8;
}

.role-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.role-avatar-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
}

.card-super_admin .role-avatar-icon {
  background: rgba(168, 85, 247, 0.15);
  color: #c084fc;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.card-developer .role-avatar-icon {
  background: rgba(6, 182, 212, 0.15);
  color: #22d3ee;
  border: 1px solid rgba(6, 182, 212, 0.3);
}

.card-viewer .role-avatar-icon {
  background: rgba(148, 163, 184, 0.15);
  color: #cbd5e1;
  border: 1px solid rgba(148, 163, 184, 0.3);
}

.role-tag-pill {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
}

.tag-super_admin {
  background: rgba(168, 85, 247, 0.15);
  color: #c084fc;
}

.tag-developer {
  background: rgba(6, 182, 212, 0.15);
  color: #22d3ee;
}

.tag-viewer {
  background: rgba(148, 163, 184, 0.15);
  color: #cbd5e1;
}

.role-card-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.role-card-name {
  font-size: 1.12rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.role-card-code {
  font-size: 0.75rem;
  font-family: monospace;
  color: var(--text-muted);
  text-transform: uppercase;
}

.role-card-desc {
  font-size: 0.82rem;
  color: var(--text-secondary);
  line-height: 1.5;
  margin: 8px 0 0 0;
}

.role-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
  font-size: 0.78rem;
}

.role-member-count {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
}

.role-rule-note {
  color: var(--text-muted);
  font-size: 0.72rem;
}

/* Matrix Table Card */
.matrix-table-card {
  padding: 0;
  overflow: hidden;
}

.matrix-card-header {
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.matrix-header-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
}

.matrix-header-tip {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.matrix-table {
  width: 100%;
}

.matrix-group-row td {
  background: rgba(255, 255, 255, 0.02);
  padding: 10px 18px !important;
  border-bottom: 1px solid var(--border-color);
}

.group-header-content {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #60a5fa;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.matrix-item-row td {
  padding: 14px 18px !important;
}

.matrix-item-name {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-primary);
}

.matrix-item-desc {
  font-size: 0.8rem;
  color: var(--text-secondary);
  line-height: 1.4;
}

.perm-check-icon {
  font-size: 1.15rem;
}

.perm-check-icon.check-admin {
  color: #c084fc;
}

.perm-check-icon.check-dev {
  color: #22d3ee;
}

.perm-check-icon.check-viewer {
  color: #94a3b8;
}

.perm-dash-icon {
  color: rgba(255, 255, 255, 0.15);
  font-size: 0.85rem;
}

@media (max-width: 900px) {
  .roles-cards-grid {
    grid-template-columns: 1fr;
  }
}
</style>
