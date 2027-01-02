<template>
  <div class="users-panel-page">
    <!-- Top Header & Actions -->
    <div class="users-header-row">
      <div class="users-title-group">
        <div class="users-title-badge-row">
          <h2>{{ $t('m4724') }}</h2>
          <span class="users-title-pill">RBAC 2.0</span>
        </div>
        <p class="users-subtitle">{{ $t('m4725') }}</p>
      </div>
      <div class="users-header-actions">
        <button class="btn-create-user" @click="openCreateModal">
          <i class="fa-solid fa-user-plus"></i>
          <span>{{ $t('m4726') }}</span>
        </button>
      </div>
    </div>

    <!-- KPI Metric Cards -->
    <div class="users-metrics-grid">
      <div class="user-metric-card">
        <div class="metric-icon-box metric-icon-total">
          <i class="fa-solid fa-users"></i>
        </div>
        <div class="metric-info">
          <span class="metric-label">{{ $t('m4727') }}</span>
          <span class="metric-value">{{ stats.total }}</span>
        </div>
      </div>
      <div class="user-metric-card">
        <div class="metric-icon-box metric-icon-admin">
          <i class="fa-solid fa-shield-halved"></i>
        </div>
        <div class="metric-info">
          <span class="metric-label">{{ $t('m2772') }}</span>
          <span class="metric-value">{{ stats.admins }}</span>
        </div>
      </div>
      <div class="user-metric-card">
        <div class="metric-icon-box metric-icon-dev">
          <i class="fa-solid fa-code"></i>
        </div>
        <div class="metric-info">
          <span class="metric-label">{{ $t('m4728') }}</span>
          <span class="metric-value">{{ stats.devs }}</span>
        </div>
      </div>
      <div class="user-metric-card">
        <div class="metric-icon-box metric-icon-viewer">
          <i class="fa-solid fa-eye"></i>
        </div>
        <div class="metric-info">
          <span class="metric-label">{{ $t('m3839') }}</span>
          <span class="metric-value">{{ stats.viewers }}</span>
        </div>
      </div>
    </div>

    <!-- Filter & Search Toolbar -->
    <div class="users-toolbar">
      <div class="users-search-box">
        <i class="fa-solid fa-magnifying-glass search-icon"></i>
        <input
          v-model="searchKeyword"
          type="search"
          autocomplete="off"
          :placeholder="$t('m4729')"
          class="users-search-input"
          @input="debounceSearch"
          @keyup.enter="fetchUsers"
        >
        <button v-if="searchKeyword" class="btn-clear-search" :title="$t('m1150')" @click="searchKeyword = ''; fetchUsers()">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="users-filter-group">
        <select v-model="selectedRole" class="users-select-filter" @change="fetchUsers">
          <option value="">{{ $t('m4730') }}</option>
          <option value="SUPER_ADMIN">{{ $t('m2772') }}</option>
          <option value="DEVELOPER">{{ $t('m0754') }}</option>
          <option value="VIEWER">{{ $t('m3839') }}</option>
        </select>

        <select v-model="selectedStatus" class="users-select-filter" @change="fetchUsers">
          <option value="">{{ $t('m1717') }}</option>
          <option value="ACTIVE">{{ $t('m4731') }}</option>
          <option value="PENDING_PASSWORD">{{ $t('m4732') }}</option>
          <option value="DISABLED">{{ $t('m0185') }}</option>
        </select>

        <button class="btn-users-refresh" :title="$t('m4733')" :disabled="loading" @click="fetchUsers">
          <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': loading }"></i>
        </button>
      </div>
    </div>

    <!-- Data Table Card -->
    <div class="table-view-card users-table-card">
      <div v-if="loading && !users.length" class="users-loading-state">
        <i class="fa-solid fa-circle-notch fa-spin"></i>
        <span>{{ $t('m4734') }}</span>
      </div>

      <div v-else-if="!users.length" class="users-empty-state">
        <div class="empty-icon-wrap">
          <i class="fa-solid fa-user-slash"></i>
        </div>
        <h4>{{ searchKeyword || selectedRole || selectedStatus ? $t('m4735') : $t('m4736') }}</h4>
        <p>{{ searchKeyword || selectedRole || selectedStatus ? $t('m4737') : $t('m4738') }}</p>
        <div v-if="searchKeyword || selectedRole || selectedStatus" class="empty-actions" style="margin-top: 12px;">
          <button type="button" class="btn-secondary" @click="resetUsers(true)">
            <i class="fa-solid fa-filter-circle-xmark"></i>
            <span>{{ $t('m0472') }}</span>
          </button>
        </div>
      </div>

      <table v-else class="agent-table">
        <thead>
          <tr>
            <th>{{ $t('m4739') }}</th>
            <th>{{ $t('m4740') }}</th>
            <th>{{ $t('m4741') }}</th>
            <th>{{ $t('m4742') }}</th>
            <th>{{ $t('m4743') }}</th>
            <th>{{ $t('m4744') }}</th>
            <th style="text-align: right;">{{ $t('m4745') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in users" :key="u.id" :class="{ 'row-self': isSelf(u) }">
            <!-- User Identity -->
            <td>
              <div class="user-cell-meta">
                <UserAvatar :name="u.nickname || u.username" :seed="u.username" :size="32" />
                <div class="user-text-wrap">
                  <div class="user-nickname-row">
                    <span class="user-nickname-text">{{ u.nickname || u.username }}</span>
                    <span v-if="isSelf(u)" class="user-self-pill">{{ $t('m4746') }}</span>
                  </div>
                  <span class="user-account-text">@{{ u.username }}</span>
                </div>
              </div>
            </td>

            <!-- Role Badge -->
            <td>
              <div class="role-badge-pill" :class="'role-' + (u.role || '').toLowerCase()">
                <i v-if="u.role === 'SUPER_ADMIN'" class="fa-solid fa-shield-halved"></i>
                <i v-else-if="u.role === 'DEVELOPER'" class="fa-solid fa-code"></i>
                <i v-else class="fa-solid fa-eye"></i>
                <span>{{ u.roleName || u.role }}</span>
              </div>
            </td>

            <!-- Status Pill -->
            <td>
              <div class="badge-status" :class="statusClass(u.status)">
                <span class="status-dot"></span>
                <span>{{ statusLabel(u.status) }}</span>
              </div>
            </td>

            <!-- Open Platform Assets -->
            <td>
              <div style="display: flex; flex-direction: column; gap: 2px; font-size: 11px;">
                <span style="color: var(--text-primary); font-weight: 500;">
                  <i class="fa-solid fa-key" style="color: var(--accent-blue); width: 14px;"></i> {{ u.keyCount || 0 }} {{ $t('m4747') }}
                  <span style="color: var(--text-muted); margin: 0 4px;">·</span>
                  <i class="fa-solid fa-mobile-screen" style="color: var(--accent-emerald); width: 14px;"></i> {{ u.clientCount || 0 }} {{ $t('m4748') }}
                </span>
                <span style="color: var(--text-muted);">{{ $t('m4749') }} <strong style="color: var(--text-secondary);">{{ u.todayCalls || 0 }}</strong> {{ $t('m0273') }}</span>
              </div>
            </td>

            <!-- Security & Password -->
            <td>
              <div v-if="u.mustChangePassword" class="pwd-flag-pill flag-pending" :title="$t('m4750')">
                <i class="fa-solid fa-key"></i>
                <span>{{ $t('m4732') }}</span>
              </div>
              <div v-else class="pwd-flag-pill flag-active" :title="$t('m4751')">
                <i class="fa-solid fa-circle-check"></i>
                <span>{{ $t('m4752') }}</span>
              </div>
            </td>

            <!-- Created At -->
            <td>
              <span class="user-date-text">{{ formatDate(u.createdAt) }}</span>
            </td>

            <!-- Actions -->
            <td style="text-align: right;">
              <div class="agent-actions" style="justify-content: flex-end;">
                <!-- Edit Profile -->
                <button class="btn-card-action" :title="$t('m4753')" @click="openEditModal(u)">
                  <i class="fa-regular fa-pen-to-square"></i>
                  <span>{{ $t('m1484') }}</span>
                </button>

                <!-- Change Role -->
                <button
                  class="btn-card-action"
                  :title="isSelf(u) ? $t('m4754') : $t('m4755')"
                  :disabled="isSelf(u)"
                  @click="openRoleModal(u)"
                >
                  <i class="fa-solid fa-user-shield"></i>
                  <span>{{ $t('m4756') }}</span>
                </button>

                <!-- Change / Reset Password -->
                <button class="btn-card-action" :title="$t('m4757')" @click="openPasswordModal(u)">
                  <i class="fa-solid fa-key"></i>
                  <span>{{ $t('m4758') }}</span>
                </button>

                <!-- Toggle Status (Disable / Enable) -->
                <button
                  v-if="u.status === 'DISABLED'"
                  class="btn-card-action btn-action-success"
                  :title="$t('m4759')"
                  @click="openStatusModal(u, 'ACTIVE')"
                >
                  <i class="fa-solid fa-circle-play"></i>
                  <span>{{ $t('m4570') }}</span>
                </button>
                <button
                  v-else
                  class="btn-card-action btn-action-danger"
                  :title="isSelf(u) ? $t('m4760') : $t('m4761')"
                  :disabled="isSelf(u)"
                  @click="openStatusModal(u, 'DISABLED')"
                >
                  <i class="fa-solid fa-ban"></i>
                  <span>{{ $t('m4762') }}</span>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ==================== Modal 1: Create User ==================== -->
    <div v-if="showCreateModal" class="modal-backdrop open" @click.self="showCreateModal = false">
      <div class="modal-dialog user-modal-dialog">
        <div class="modal-header">
          <div class="modal-title-with-icon">
            <div class="modal-icon-badge">
              <i class="fa-solid fa-user-plus"></i>
            </div>
            <div>
              <h3>{{ $t('m4763') }}</h3>
              <p class="modal-desc">{{ $t('m4764') }}</p>
            </div>
          </div>
          <button class="btn-modal-close" @click="showCreateModal = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <form class="modal-body user-modal-body" @submit.prevent="handleCreateUser">
          <div class="form-item">
            <label class="form-label">
              <span>{{ $t('m4765') }}</span>
              <span class="required-star">*</span>
            </label>
            <input
              v-model="createForm.username"
              type="text"
              class="modal-input"
              :placeholder="$t('m4766')"
              required
              pattern="^[a-zA-Z0-9_-]{3,32}$"
            >
          </div>

          <div class="form-item">
            <label class="form-label">
              <span>{{ $t('m4767') }}</span>
              <span class="required-star">*</span>
            </label>
            <input
              v-model="createForm.nickname"
              type="text"
              class="modal-input"
              :placeholder="$t('m4768')"
              required
            >
          </div>

          <div class="form-item">
            <label class="form-label">
              <span>{{ $t('m4769') }}</span>
              <span class="required-star">*</span>
            </label>
            <div class="role-selector-radios">
              <label class="role-radio-card" :class="{ selected: createForm.role === 'DEVELOPER' }">
                <input v-model="createForm.role" type="radio" value="DEVELOPER">
                <div class="radio-card-content">
                  <div class="radio-title-row">
                    <span class="radio-title">{{ $t('m0754') }}</span>
                    <span class="radio-tag tag-blue">{{ $t('m4770') }}</span>
                  </div>
                  <p class="radio-desc">{{ $t('m4771') }}</p>
                </div>
              </label>

              <label class="role-radio-card" :class="{ selected: createForm.role === 'SUPER_ADMIN' }">
                <input v-model="createForm.role" type="radio" value="SUPER_ADMIN">
                <div class="radio-card-content">
                  <div class="radio-title-row">
                    <span class="radio-title">{{ $t('m2772') }}</span>
                    <span class="radio-tag tag-purple">{{ $t('m4772') }}</span>
                  </div>
                  <p class="radio-desc">{{ $t('m4773') }}</p>
                </div>
              </label>

              <label class="role-radio-card" :class="{ selected: createForm.role === 'VIEWER' }">
                <input v-model="createForm.role" type="radio" value="VIEWER">
                <div class="radio-card-content">
                  <div class="radio-title-row">
                    <span class="radio-title">{{ $t('m3839') }}</span>
                    <span class="radio-tag tag-slate">{{ $t('m4774') }}</span>
                  </div>
                  <p class="radio-desc">{{ $t('m4775') }}</p>
                </div>
              </label>
            </div>
          </div>

          <!-- Password Setup Options -->
          <div class="form-item">
            <label class="form-label">
              <span>{{ $t('m4776') }}</span>
            </label>
            <div class="pwd-mode-segmented">
              <button
                type="button"
                class="seg-btn"
                :class="{ active: createPasswordMode === 'AUTO' }"
                @click="createPasswordMode = 'AUTO'"
              >
                <i class="fa-solid fa-wand-magic-sparkles"></i>
                <span>{{ $t('m4777') }}</span>
              </button>
              <button
                type="button"
                class="seg-btn"
                :class="{ active: createPasswordMode === 'CUSTOM' }"
                @click="createPasswordMode = 'CUSTOM'"
              >
                <i class="fa-solid fa-pen-to-square"></i>
                <span>{{ $t('m4778') }}</span>
              </button>
            </div>

            <!-- Custom Password Input (when chosen) -->
            <div v-if="createPasswordMode === 'CUSTOM'" class="password-input-wrap" style="margin-top: 8px;">
              <input
                v-model="createForm.password"
                :type="showCreatePwd ? 'text' : 'password'"
                autocomplete="new-password"
                class="modal-input"
                :placeholder="$t('m4779')"
                minlength="6"
                required
              >
              <button type="button" class="btn-toggle-eye" @click="showCreatePwd = !showCreatePwd">
                <i :class="showCreatePwd ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
              </button>
            </div>
          </div>

          <!-- Must Change Password Checkbox -->
          <div class="checkbox-form-item">
            <label class="custom-checkbox-row">
              <input v-model="createForm.mustChangePassword" type="checkbox">
              <span class="checkbox-text">{{ $t('m4780') }}</span>
            </label>
          </div>

          <div v-if="createForm.role === 'DEVELOPER' && outboundProviders.length" class="form-item">
            <label class="form-label"><span>{{ $t('m4781') }}</span></label>
            <p class="modal-desc" style="margin-bottom: 8px;">{{ $t('m4782') }}</p>
            <label v-for="p in outboundProviders" :key="p.id" class="custom-checkbox-row">
              <input type="checkbox" :value="p.code" v-model="createForm.providerCodes">
              <span class="checkbox-text">{{ p.name }}（{{ p.onUserCreated === 'CREATE_REMOTE' ? $t('m4783') : $t('m4054') }}）</span>
            </label>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showCreateModal = false">{{ $t('m0175') }}</button>
            <button type="submit" class="btn-primary" :disabled="submitting">
              <i v-if="submitting" class="fa-solid fa-circle-notch fa-spin"></i>
              <i v-else class="fa-solid fa-user-plus"></i>
              <span>{{ submitting ? $t('m4784') : $t('m4785') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== Modal 2: Change / Reset Password ==================== -->
    <div v-if="showPasswordModal" class="modal-backdrop open" @click.self="showPasswordModal = false">
      <div class="modal-dialog user-modal-dialog">
        <div class="modal-header">
          <div class="modal-title-with-icon">
            <div class="modal-icon-badge" style="background: rgba(245, 158, 11, 0.15); color: var(--accent-amber); border-color: rgba(245, 158, 11, 0.25);">
              <i class="fa-solid fa-key"></i>
            </div>
            <div>
              <h3>{{ $t('m4786') }}</h3>
              <p class="modal-desc">{{ $t('m4787') }}</p>
            </div>
          </div>
          <button class="btn-modal-close" @click="showPasswordModal = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <form class="modal-body user-modal-body" @submit.prevent="handleSavePassword">
          <!-- Target User Profile Summary -->
          <div class="target-user-summary-card">
            <UserAvatar :name="passwordTargetUser?.nickname || passwordTargetUser?.username" :seed="passwordTargetUser?.username" :size="40" />
            <div class="target-user-info">
              <div class="target-name-row">
                <span class="target-nickname">{{ passwordTargetUser?.nickname || passwordTargetUser?.username }}</span>
                <span class="target-role-pill" :class="'role-' + (passwordTargetUser?.role || '').toLowerCase()">
                  {{ passwordTargetUser?.roleName || passwordTargetUser?.role }}
                </span>
              </div>
              <span class="target-username">@{{ passwordTargetUser?.username }}</span>
            </div>
          </div>

          <!-- Mode Selection -->
          <div class="form-item">
            <label class="form-label">
              <span>{{ $t('m4788') }}</span>
            </label>
            <div class="pwd-mode-segmented">
              <button
                type="button"
                class="seg-btn"
                :class="{ active: passwordMode === 'CUSTOM' }"
                @click="passwordMode = 'CUSTOM'"
              >
                <i class="fa-solid fa-pen-to-square"></i>
                <span>{{ $t('m4789') }}</span>
              </button>
              <button
                type="button"
                class="seg-btn"
                :class="{ active: passwordMode === 'AUTO' }"
                @click="passwordMode = 'AUTO'"
              >
                <i class="fa-solid fa-wand-magic-sparkles"></i>
                <span>{{ $t('m4790') }}</span>
              </button>
            </div>
          </div>

          <!-- Custom Password Fields -->
          <div v-if="passwordMode === 'CUSTOM'" class="custom-pwd-group">
            <div class="form-item">
              <label class="form-label">
                <span>{{ $t('m4791') }}</span>
                <span class="required-star">*</span>
              </label>
              <div class="password-input-wrap">
                <input
                  v-model="passwordForm.newPassword"
                  :type="showNewPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  class="modal-input"
                  :placeholder="$t('m4792')"
                  required
                  minlength="6"
                >
                <button type="button" class="btn-toggle-eye" @click="showNewPassword = !showNewPassword">
                  <i :class="showNewPassword ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                </button>
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">
                <span>{{ $t('m4793') }}</span>
                <span class="required-star">*</span>
              </label>
              <div class="password-input-wrap">
                <input
                  v-model="passwordForm.confirmPassword"
                  :type="showConfirmPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  class="modal-input"
                  :placeholder="$t('m4794')"
                  required
                  minlength="6"
                >
                <button type="button" class="btn-toggle-eye" @click="showConfirmPassword = !showConfirmPassword">
                  <i :class="showConfirmPassword ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                </button>
              </div>
              <span v-if="passwordMismatch" class="field-error-hint">{{ $t('m4795') }}</span>
            </div>
          </div>

          <div v-else class="auto-pwd-desc-box">
            <i class="fa-solid fa-circle-info"></i>
            <span>{{ $t('m4796') }}</span>
          </div>

          <!-- Force change checkbox -->
          <div class="checkbox-form-item">
            <label class="custom-checkbox-row">
              <input v-model="passwordForm.mustChangePassword" type="checkbox">
              <span class="checkbox-text">{{ $t('m4797') }}</span>
            </label>
          </div>

          <!-- Notice alert box -->
          <div class="modal-notice-banner">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>{{ $t('m4798') }}</span>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showPasswordModal = false">{{ $t('m0175') }}</button>
            <button
              type="submit"
              class="btn-submit-password"
              :disabled="submitting || (passwordMode === 'CUSTOM' && (!passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirmPassword || passwordForm.newPassword.length < 6))"
            >
              <i v-if="submitting" class="fa-solid fa-circle-notch fa-spin"></i>
              <i v-else class="fa-solid fa-key"></i>
              <span>{{ submitting ? $t('m4799') : $t('m4800') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== Modal 3: Temporary Password Display Alert ==================== -->
    <div v-if="showPasswordAlertModal" class="modal-backdrop open" @click.self="showPasswordAlertModal = false">
      <div class="modal-dialog alert-password-modal">
        <div class="alert-icon-circle">
          <i class="fa-solid fa-key"></i>
        </div>
        <h3>{{ $t('m4801') }}</h3>
        <p class="alert-subtext">{{ $t('m4802') }}</p>

        <div class="password-highlight-box">
          <div class="pwd-meta-item">
            <span class="pwd-meta-label">{{ $t('m4803') }}</span>
            <span class="pwd-meta-val">@{{ tempPasswordInfo.username }}</span>
          </div>
          <div class="pwd-meta-item">
            <span class="pwd-meta-label">{{ $t('m4804') }}</span>
            <div class="pwd-val-row">
              <code class="pwd-code-val">{{ tempPasswordInfo.password }}</code>
              <button type="button" class="btn-copy-pwd" :class="{ copied: passwordCopied }" @click="copyPassword">
                <i :class="passwordCopied ? 'fa-solid fa-check' : 'fa-regular fa-copy'"></i>
                <span>{{ passwordCopied ? $t('m0007') : $t('m4805') }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="justify-content: center; margin-top: 24px; border-top: none; padding: 0;">
          <button type="button" class="btn-primary" style="min-width: 150px;" @click="showPasswordAlertModal = false">
            <i class="fa-solid fa-check"></i>
            <span>{{ $t('m4806') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== Modal 4: Edit Profile ==================== -->
    <div v-if="showEditModal" class="modal-backdrop open" @click.self="showEditModal = false">
      <div class="modal-dialog user-modal-dialog">
        <div class="modal-header">
          <div class="modal-title-with-icon">
            <div class="modal-icon-badge">
              <i class="fa-solid fa-user-pen"></i>
            </div>
            <div>
              <h3>{{ $t('m4807') }}</h3>
              <p class="modal-desc">{{ $t('m4808') }}</p>
            </div>
          </div>
          <button class="btn-modal-close" @click="showEditModal = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <form class="modal-body user-modal-body" @submit.prevent="handleUpdateProfile">
          <div class="form-item">
            <label class="form-label">{{ $t('m4809') }}</label>
            <input type="text" class="modal-input" :value="editingUser?.username" disabled style="opacity: 0.6; cursor: not-allowed;">
          </div>
          <div class="form-item">
            <label class="form-label">
              <span>{{ $t('m4810') }}</span>
              <span class="required-star">*</span>
            </label>
            <input v-model="editForm.nickname" type="text" class="modal-input" required :placeholder="$t('m4811')">
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showEditModal = false">{{ $t('m0175') }}</button>
            <button type="submit" class="btn-primary" :disabled="submitting">
              <i v-if="submitting" class="fa-solid fa-circle-notch fa-spin"></i>
              <i v-else class="fa-solid fa-check"></i>
              <span>{{ submitting ? $t('m0524') : $t('m4812') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== Modal 5: Change Role ==================== -->
    <div v-if="showRoleModal" class="modal-backdrop open" @click.self="showRoleModal = false">
      <div class="modal-dialog user-modal-dialog role-change-modal">
        <div class="modal-header">
          <div class="modal-title-with-icon">
            <div class="modal-icon-badge" style="background: rgba(139, 92, 246, 0.15); color: #c084fc; border-color: rgba(139, 92, 246, 0.25);">
              <i class="fa-solid fa-user-shield"></i>
            </div>
            <div>
              <h3>{{ $t('m4813') }}</h3>
              <p class="modal-desc">{{ $t('m4814') }}{{ roleUser?.username }} {{ $t('m4815') }}</p>
            </div>
          </div>
          <button class="btn-modal-close" @click="showRoleModal = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="modal-body user-modal-body">
          <div class="role-selector-radios">
            <label class="role-radio-card" :class="{ selected: targetRole === 'DEVELOPER' }">
              <input v-model="targetRole" type="radio" value="DEVELOPER">
              <div class="radio-card-content">
                <div class="radio-title-row">
                  <span class="radio-title">{{ $t('m0754') }}</span>
                  <span class="radio-tag tag-blue">{{ $t('m4770') }}</span>
                </div>
                <p class="radio-desc">{{ $t('m4816') }}</p>
              </div>
            </label>

            <label class="role-radio-card" :class="{ selected: targetRole === 'SUPER_ADMIN' }">
              <input v-model="targetRole" type="radio" value="SUPER_ADMIN">
              <div class="radio-card-content">
                <div class="radio-title-row">
                  <span class="radio-title">{{ $t('m2772') }}</span>
                  <span class="radio-tag tag-purple">{{ $t('m4772') }}</span>
                </div>
                <p class="radio-desc">{{ $t('m4817') }}</p>
              </div>
            </label>

            <label class="role-radio-card" :class="{ selected: targetRole === 'VIEWER' }">
              <input v-model="targetRole" type="radio" value="VIEWER">
              <div class="radio-card-content">
                <div class="radio-title-row">
                  <span class="radio-title">{{ $t('m3839') }}</span>
                  <span class="radio-tag tag-slate">{{ $t('m4774') }}</span>
                </div>
                <p class="radio-desc">{{ $t('m4818') }}</p>
              </div>
            </label>
          </div>

          <div class="modal-notice-banner">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>{{ $t('m4819') }}</span>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showRoleModal = false">{{ $t('m0175') }}</button>
            <button type="button" class="btn-primary" :disabled="submitting || targetRole === roleUser?.role" @click="handleUpdateRole">
              <i v-if="submitting" class="fa-solid fa-circle-notch fa-spin"></i>
              <i v-else class="fa-solid fa-shield-halved"></i>
              <span>{{ submitting ? $t('m4820') : $t('m4821') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== Modal 6: Status Toggle Confirmation Modal ==================== -->
    <div v-if="showStatusModal" class="modal-backdrop open" @click.self="showStatusModal = false">
      <div class="modal-dialog status-confirm-modal">
        <div class="status-modal-header" :class="statusTargetAction === 'DISABLED' ? 'danger-theme' : 'success-theme'">
          <div class="status-icon-circle">
            <i :class="statusTargetAction === 'DISABLED' ? 'fa-solid fa-ban' : 'fa-solid fa-circle-play'"></i>
          </div>
          <h3>{{ statusTargetAction === 'DISABLED' ? $t('m4822') : $t('m4823') }}</h3>
          <p class="status-modal-desc">
            {{ $t('m4824') }}<strong>@{{ statusTargetUser?.username }}</strong> ({{ statusTargetUser?.nickname }})
          </p>
        </div>

        <div class="modal-body status-modal-body">
          <div class="status-notice-box" :class="statusTargetAction === 'DISABLED' ? 'danger-box' : 'success-box'">
            <i class="fa-solid" :class="statusTargetAction === 'DISABLED' ? 'fa-triangle-exclamation' : 'fa-circle-check'"></i>
            <div class="notice-text">
              <p v-if="statusTargetAction === 'DISABLED'">
                {{ $t('m4825') }}<strong>{{ $t('m4826') }}</strong>{{ $t('m4827') }}
              </p>
              <p v-else>
                {{ $t('m4828') }}
              </p>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="showStatusModal = false">{{ $t('m0175') }}</button>
          <button
            type="button"
            :class="statusTargetAction === 'DISABLED' ? 'btn-danger' : 'btn-success'"
            :disabled="submitting"
            @click="executeToggleStatus"
          >
            <i v-if="submitting" class="fa-solid fa-spinner fa-spin"></i>
            <span>{{ submitting ? $t('m0176') : (statusTargetAction === 'DISABLED' ? $t('m4829') : $t('m4830')) }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {t, getCurrentLocale } from '../i18n'
import { findAssistantResource, fillAssistantDraft } from '../composables/useAssistantUiBridge'
import { ref, reactive, computed, nextTick, onMounted } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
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
import UserAvatar from './UserAvatar.vue'

const props = defineProps({
  currentUser: {
    type: Object,
    default: () => ({})
  }
})

const { showToast } = useToast()

const users = ref([])
const loading = ref(false)
const submitting = ref(false)

const searchKeyword = ref('')
const selectedRole = ref('')
const selectedStatus = ref('')

// Modals
const showCreateModal = ref(false)
const showPasswordAlertModal = ref(false)
const showEditModal = ref(false)
const showRoleModal = ref(false)
const showPasswordModal = ref(false)
const showStatusModal = ref(false)

// Create Form State
const createPasswordMode = ref('AUTO') // 'AUTO' | 'CUSTOM'
const showCreatePwd = ref(false)
const createForm = reactive({
  username: '',
  nickname: '',
  role: 'DEVELOPER',
  password: '',
  mustChangePassword: true,
  providerCodes: []
})
const outboundProviders = ref([])

// Edit Form State
const editingUser = ref(null)
const editForm = reactive({
  nickname: ''
})

// Role Form State
const roleUser = ref(null)
const targetRole = ref('DEVELOPER')

// Password Form State
const passwordTargetUser = ref(null)
const passwordMode = ref('CUSTOM') // 'CUSTOM' | 'AUTO'
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)
const passwordForm = reactive({
  newPassword: '',
  confirmPassword: '',
  mustChangePassword: true
})

const passwordMismatch = computed(() => {
  return passwordMode.value === 'CUSTOM' &&
    passwordForm.confirmPassword &&
    passwordForm.newPassword !== passwordForm.confirmPassword
})

// Status Action State
const statusTargetUser = ref(null)
const statusTargetAction = ref('DISABLED') // 'DISABLED' | 'ACTIVE'

// Temporary Password Dialog State
const tempPasswordInfo = reactive({
  username: '',
  password: ''
})
const passwordCopied = ref(false)

// Stats KPI
const stats = computed(() => {
  const total = users.value.length
  const admins = users.value.filter(u => u.role === 'SUPER_ADMIN').length
  const devs = users.value.filter(u => u.role === 'DEVELOPER').length
  const viewers = users.value.filter(u => u.role === 'VIEWER').length
  return { total, admins, devs, viewers }
})

function isSelf(user) {
  return props.currentUser && (props.currentUser.id === user.id || props.currentUser.username === user.username)
}

function statusClass(status) {
  if (status === 'ACTIVE') return 'status-ready'
  if (status === 'PENDING_PASSWORD') return 'status-pending'
  return 'status-failed'
}

function statusLabel(status) {
  if (status === 'ACTIVE') return t('m4731')
  if (status === 'PENDING_PASSWORD') return t('m4831')
  if (status === 'DISABLED') return t('m0185')
  return status || t('m4832')
}

function formatDate(val) {
  if (!val) return '-'
  try {
    const d = new Date(val)
    return d.toLocaleString(getCurrentLocale(), {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (e) {
    return val
  }
}

async function fetchUsers() {
  loading.value = true
  try {
    const params = {}
    if (searchKeyword.value.trim()) params.keyword = searchKeyword.value.trim()
    if (selectedRole.value) params.role = selectedRole.value
    if (selectedStatus.value) params.status = selectedStatus.value

    const res = await http.get('/api/users', params)
    if (res.success) {
      users.value = res.data || []
    } else {
      showToast(res.message || t('m4833'), 'error')
    }
  } catch (e) {
    showToast(t('m4834') + e.message, 'error')
  } finally {
    loading.value = false
  }
}

// ================= Create User =================
function openCreateModal() {
  createForm.username = ''
  createForm.nickname = ''
  createForm.role = 'DEVELOPER'
  createForm.password = ''
  createForm.mustChangePassword = true
  createForm.providerCodes = []
  createPasswordMode.value = 'AUTO'
  showCreatePwd.value = false
  showCreateModal.value = true
  loadOutboundProviders()
}

async function loadOutboundProviders() {
  const res = await http.get('/api/security/identity-providers')
  outboundProviders.value = (res.success ? res.data : []).filter(p => p.enabled && p.onUserCreated && p.onUserCreated !== 'OFF')
}

async function handleCreateUser() {
  if (!createForm.username.trim() || !createForm.nickname.trim()) {
    showToast(t('m4835'), 'error')
    return
  }
  if (createPasswordMode.value === 'CUSTOM') {
    if (!createForm.password || createForm.password.trim().length < 6) {
      showToast(t('m4836'), 'error')
      return
    }
  }
  submitting.value = true
  try {
    const payload = {
      username: createForm.username.trim(),
      nickname: createForm.nickname.trim(),
      role: createForm.role,
      password: createPasswordMode.value === 'CUSTOM' ? createForm.password.trim() : '',
      mustChangePassword: createForm.mustChangePassword,
      identities: (createForm.providerCodes || []).map(code => ({
        provider: code,
        mode: outboundProviders.value.find(p => p.code === code)?.onUserCreated || 'CREATE_REMOTE'
      }))
    }
    const res = await http.post('/api/users', payload)
    if (res.success) {
      showCreateModal.value = false
      showToast(t('m4837'), 'success')
      fetchUsers()

      if (createPasswordMode.value === 'AUTO' || res.data?.tempPassword) {
        tempPasswordInfo.username = res.data?.user?.username || createForm.username.trim()
        tempPasswordInfo.password = res.data?.tempPassword || createForm.password
        passwordCopied.value = false
        showPasswordAlertModal.value = true
      }
    } else {
      showToast(res.message || t('m4838'), 'error')
    }
  } catch (e) {
    showToast(t('m4839') + e.message, 'error')
  } finally {
    submitting.value = false
  }
}

// ================= Edit Profile =================
function openEditModal(user) {
  editingUser.value = user
  editForm.nickname = user.nickname || ''
  showEditModal.value = true
}

async function handleUpdateProfile() {
  if (submitting.value) return
  if (!editForm.nickname.trim()) {
    showToast(t('m4840'), 'error')
    return
  }
  submitting.value = true
  try {
    const res = await http.put(`/api/users/${editingUser.value.id}/profile`, {
      nickname: editForm.nickname.trim()
    })
    if (res.success) {
      showToast(t('m4841'), 'success')
      showEditModal.value = false
      fetchUsers()
    } else {
      showToast(res.message || t('m2815'), 'error')
    }
  } catch (e) {
    showToast(t('m4839') + e.message, 'error')
  } finally {
    submitting.value = false
  }
}

// ================= Change Role =================
function openRoleModal(user) {
  roleUser.value = user
  targetRole.value = user.role || 'DEVELOPER'
  showRoleModal.value = true
}

async function handleUpdateRole() {
  if (submitting.value) return
  submitting.value = true
  try {
    const res = await http.put(`/api/users/${roleUser.value.id}/role`, {
      role: targetRole.value
    })
    if (res.success) {
      showToast(res.message || t('m4842'), 'success')
      showRoleModal.value = false
      fetchUsers()
    } else {
      showToast(res.message || t('m4843'), 'error')
    }
  } catch (e) {
    showToast(t('m4839') + e.message, 'error')
  } finally {
    submitting.value = false
  }
}

// ================= Change Password =================
function openPasswordModal(user) {
  passwordTargetUser.value = user
  passwordMode.value = 'CUSTOM'
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  passwordForm.mustChangePassword = true
  showNewPassword.value = false
  showConfirmPassword.value = false
  showPasswordModal.value = true
}

async function handleSavePassword() {
  if (passwordMode.value === 'CUSTOM') {
    if (!passwordForm.newPassword || passwordForm.newPassword.trim().length < 6) {
      showToast(t('m4844'), 'error')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast(t('m4845'), 'error')
      return
    }
  }

  submitting.value = true
  try {
    const payload = {
      newPassword: passwordMode.value === 'CUSTOM' ? passwordForm.newPassword.trim() : null,
      mustChangePassword: passwordForm.mustChangePassword
    }
    const res = await http.post(`/api/users/${passwordTargetUser.value.id}/reset-password`, payload)
    if (res.success) {
      showPasswordModal.value = false
      fetchUsers()
      if (passwordMode.value === 'AUTO' || !payload.newPassword) {
        tempPasswordInfo.username = passwordTargetUser.value.username
        tempPasswordInfo.password = res.data?.tempPassword
        passwordCopied.value = false
        showPasswordAlertModal.value = true
        showToast(t('m4846'), 'success')
      } else {
        showToast(t('m4847'), 'success')
      }
    } else {
      showToast(res.message || t('m4848'), 'error')
    }
  } catch (e) {
    showToast(t('m4839') + e.message, 'error')
  } finally {
    submitting.value = false
  }
}

// ================= Status Confirmation =================
function openStatusModal(user, action) {
  statusTargetUser.value = user
  statusTargetAction.value = action
  showStatusModal.value = true
}

async function executeToggleStatus() {
  if (!statusTargetUser.value) return
  submitting.value = true
  try {
    const res = await http.put(`/api/users/${statusTargetUser.value.id}/status`, {
      status: statusTargetAction.value
    })
    if (res.success) {
      showToast(res.message || t('m4357'), 'success')
      showStatusModal.value = false
      fetchUsers()
    } else {
      showToast(res.message || t('m0946'), 'error')
    }
  } catch (e) {
    showToast(t('m4839') + e.message, 'error')
  } finally {
    submitting.value = false
  }
}

// Copy Password Utility
function copyPassword() {
  if (!tempPasswordInfo.password) return
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(tempPasswordInfo.password)
    passwordCopied.value = true
    showToast(t('m4849'), 'success')
    setTimeout(() => {
      passwordCopied.value = false
    }, 3000)
  } else {
    showToast(t('m4850'), 'info')
  }
}

let searchDebounceTimer = null
function debounceSearch() {
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(() => {
    fetchUsers()
  }, 300)
}

function resetUsers(forceReload = true) {
  searchKeyword.value = ''
  selectedRole.value = ''
  selectedStatus.value = ''
  if (forceReload) {
    fetchUsers()
  }
}

async function applyAssistantUiEffect(effect) {
  if (!effect) return
  if (effect.kind === 'console_form') {
    if (showCreateModal.value || showEditModal.value || showRoleModal.value ||
        showStatusModal.value || showPasswordModal.value || submitting.value) return false
    if (effect.operation === 'user_create') { openCreateModal(); return true }
    const response = await http.get('/api/users')
    if (!response?.success || !Array.isArray(response.data)) return false
    const user = findAssistantResource(response.data, effect.resourceRef, row => row.username)
    if (!user) return false
    switch (effect.operation) {
      case 'user_edit':
        openEditModal(user)
        fillAssistantDraft(editForm, effect.formData, ['nickname'])
        break
      case 'user_role':
        if (isSelf(user)) return false
        openRoleModal(user)
        break
      case 'user_enable':
        if (user.status !== 'DISABLED') return false
        openStatusModal(user, 'ACTIVE')
        break
      case 'user_disable':
        if (isSelf(user) || user.status !== 'ACTIVE') return false
        openStatusModal(user, 'DISABLED')
        break
      default: return false
    }
    return true
  }
  if (effect.kind === 'search') {
    selectedRole.value = ''
    selectedStatus.value = ''
    spotlightElement('.users-panel-page .search-box-wrapper, .users-panel-page input[type="search"], .users-panel-page input', { durationMs: 1800, scroll: false, variant: 'pulse' })
    if (effect.keyword) {
      animateTextInput('users-search', (v) => { searchKeyword.value = v }, effect.keyword, {
        durationMs: 400,
        async onDone() {
          await fetchUsers()
          spotlightElement('.users-panel-page tbody tr, .users-panel-page .user-card', { durationMs: 2200, variant: 'flash' })
          finishCopilotHud(t('m4851', { p0: effect.keyword }))
        }
      })
      return
    }
    searchKeyword.value = ''
    await fetchUsers()
    finishCopilotHud(t('m4852'))
    return
  }
  if (effect.kind === 'resource_created' && effect.formData) {
    const fd = effect.formData
    showCopilotHud(t('m4853'), 'running', 12000)
    await pressElement('.users-panel-page .btn-create-agent, .users-panel-page .btn-primary', 320)
    Object.assign(createForm, { username: '', nickname: '', role: 'DEVELOPER', password: '', mustChangePassword: true, providerCodes: [] })
    showCreateModal.value = true
    await nextTick()
    await sleep(240)
    try {
      const dlg = '.users-panel-page .modal-backdrop.open .modal-dialog'
      const inputs = document.querySelectorAll(`${dlg} input[type="text"], ${dlg} input:not([type])`)
      if (fd.username) {
        showCopilotHud(t('m4854', { p0: fd.username }), 'running', 12000)
        await animateFieldType('user-name', (v) => { createForm.username = v }, inputs[0], fd.username, 380)
      }
      if (fd.nickname) {
        await animateFieldType('user-nick', (v) => { createForm.nickname = v }, inputs[1], fd.nickname, 380)
      }
      if (fd.role) {
        await highlightFieldStep(`${dlg} .role-radio-card`, () => { createForm.role = fd.role })
      }
      showCopilotHud(t('m4855'), 'running', 10000)
      await pressElement(`${dlg} button[type="submit"], ${dlg} .btn-create-agent`, 400)
    } finally {
      showCreateModal.value = false
    }
  }
  await fetchUsers()
  spotlightElement('.users-panel-page tbody tr, .users-panel-page .user-card', { durationMs: 2200, variant: 'flash' })
  finishCopilotHud(effect.label || t('m4856'))
}

defineExpose({
  resetUsers,
  fetchUsers,
  applyAssistantUiEffect
})

onMounted(() => {
  resetUsers(true)
})
</script>

<style scoped>
.users-panel-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

/* Header */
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
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.25), rgba(59, 130, 246, 0.25));
  color: #a78bfa;
  border: 1px solid rgba(139, 92, 246, 0.35);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.users-subtitle {
  color: var(--text-secondary);
  font-size: 0.88rem;
  margin: 6px 0 0 0;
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

/* KPI Cards */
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

.metric-icon-viewer {
  background: rgba(156, 163, 175, 0.15);
  color: #9ca3af;
  border: 1px solid rgba(156, 163, 175, 0.25);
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

/* Toolbar */
.users-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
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

.btn-clear-search {
  position: absolute;
  right: 10px;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
}

.btn-clear-search:hover {
  color: var(--text-primary);
}

.users-filter-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.users-select-filter {
  padding: 9px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  font-size: 0.86rem;
  outline: none;
  cursor: pointer;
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

/* Table Card */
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
  padding: 60px 20px;
  color: var(--text-muted);
  gap: 14px;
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

/* Table Cells */
.user-cell-meta {
  display: flex;
  align-items: center;
  gap: 14px;
}

.user-table-avatar {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  object-fit: cover;
  border: 1px solid var(--border-color);
  background: #1f2937;
}

.user-text-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-nickname-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-nickname-text {
  font-weight: 600;
  color: var(--text-primary);
  font-size: 0.92rem;
}

.user-account-text {
  font-size: 0.78rem;
  color: var(--text-muted);
  font-family: monospace;
}

.user-self-pill {
  font-size: 0.68rem;
  padding: 1px 7px;
  border-radius: 4px;
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  border: 1px solid rgba(59, 130, 246, 0.3);
  font-weight: 500;
}

.role-badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-weight: 600;
}

.role-badge-pill.role-super_admin {
  background: rgba(139, 92, 246, 0.15);
  color: #c084fc;
  border: 1px solid rgba(139, 92, 246, 0.3);
}

.role-badge-pill.role-developer {
  background: rgba(6, 182, 212, 0.15);
  color: #22d3ee;
  border: 1px solid rgba(6, 182, 212, 0.3);
}

.role-badge-pill.role-viewer {
  background: rgba(156, 163, 175, 0.12);
  color: #cbd5e1;
  border: 1px solid rgba(156, 163, 175, 0.25);
}

.pwd-flag-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
}

.pwd-flag-pill.flag-pending {
  color: var(--accent-amber);
}

.pwd-flag-pill.flag-active {
  color: var(--text-muted);
}

.user-date-text {
  font-size: 0.82rem;
  color: var(--text-secondary);
}

.btn-action-success {
  color: var(--accent-emerald) !important;
}

.btn-action-success:hover {
  background: rgba(16, 185, 129, 0.15) !important;
  border-color: rgba(16, 185, 129, 0.3) !important;
}

/* Modals */
.user-modal-dialog {
  max-width: 540px;
}

.modal-title-with-icon {
  display: flex;
  align-items: center;
  gap: 14px;
}

.modal-icon-badge {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  border: 1px solid rgba(59, 130, 246, 0.25);
}

.modal-desc {
  font-size: 0.82rem;
  color: var(--text-secondary);
  margin: 4px 0 0 0;
}

.user-modal-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px 24px;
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
  display: flex;
  align-items: center;
  gap: 4px;
}

.required-star {
  color: var(--accent-rose);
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
  transition: border-color 0.2s, box-shadow 0.2s;
}

.modal-input:focus {
  border-color: var(--accent-blue);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

/* Password Input Wrap with Eye Toggle */
.password-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}

.password-input-wrap .modal-input {
  padding-right: 42px;
}

.btn-toggle-eye {
  position: absolute;
  right: 12px;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  font-size: 0.95rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}

.btn-toggle-eye:hover {
  color: var(--text-primary);
}

.field-error-hint {
  font-size: 0.76rem;
  color: var(--accent-rose, #f43f5e);
  margin-top: 3px;
}

/* Segmented Mode Button */
.pwd-mode-segmented {
  display: flex;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 4px;
  gap: 4px;
}

.seg-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: transparent;
  border: none;
  color: var(--text-secondary);
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.seg-btn:hover {
  color: var(--text-primary);
}

.seg-btn.active {
  background: var(--surface-active);
  color: var(--brand-text);
  font-weight: 600;
}

.auto-pwd-desc-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: rgba(59, 130, 246, 0.08);
  border: 1px dashed rgba(59, 130, 246, 0.25);
  color: #60a5fa;
  font-size: 0.82rem;
  line-height: 1.4;
}

/* Target User Summary Card */
.target-user-summary-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border-radius: var(--radius-md);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
}

.target-avatar {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  object-fit: cover;
  border: 1px solid var(--border-color);
  background: #1f2937;
}

.target-user-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.target-name-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.target-nickname {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
}

.target-username {
  font-size: 0.8rem;
  color: var(--text-muted);
  font-family: monospace;
}

.target-role-pill {
  font-size: 0.72rem;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 600;
}

.target-role-pill.role-super_admin {
  background: rgba(139, 92, 246, 0.15);
  color: #c084fc;
}

.target-role-pill.role-developer {
  background: rgba(6, 182, 212, 0.15);
  color: #22d3ee;
}

.target-role-pill.role-viewer {
  background: rgba(156, 163, 175, 0.12);
  color: #cbd5e1;
}

/* Checkbox Item */
.checkbox-form-item {
  display: flex;
  align-items: center;
}

.custom-checkbox-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
}

.custom-checkbox-row input {
  cursor: pointer;
  accent-color: var(--accent-blue);
  width: 15px;
  height: 15px;
}

/* Radio Role Cards */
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

.radio-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.radio-title {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);
}

.radio-tag {
  font-size: 0.7rem;
  padding: 1px 7px;
  border-radius: 4px;
  font-weight: 600;
}

.radio-tag.tag-blue {
  background: rgba(6, 182, 212, 0.15);
  color: #22d3ee;
}

.radio-tag.tag-purple {
  background: rgba(139, 92, 246, 0.15);
  color: #c084fc;
}

.radio-tag.tag-slate {
  background: rgba(156, 163, 175, 0.15);
  color: #cbd5e1;
}

.radio-desc {
  font-size: 0.78rem;
  color: var(--text-muted);
  margin: 0;
  line-height: 1.4;
}

/* Notice Banners */
.modal-notice-banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.25);
  color: var(--accent-amber);
  font-size: 0.8rem;
  line-height: 1.4;
}

/* Alert Password Modal */
.alert-password-modal {
  max-width: 480px;
  text-align: center;
  padding: 30px 24px;
}

.alert-icon-circle {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(245, 158, 11, 0.15);
  color: var(--accent-amber);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  margin: 0 auto 16px;
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.alert-password-modal h3 {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.alert-subtext {
  font-size: 0.84rem;
  color: var(--text-secondary);
  line-height: 1.5;
  margin: 0 0 20px 0;
}

.password-highlight-box {
  background: var(--bg-input);
  border: 1px dashed var(--accent-amber);
  border-radius: var(--radius-md);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: left;
}

.pwd-meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pwd-meta-label {
  font-size: 0.76rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.pwd-meta-val {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
}

.pwd-val-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pwd-code-val {
  font-size: 1.15rem;
  font-family: monospace;
  font-weight: 700;
  color: #38bdf8;
  letter-spacing: 0.05em;
}

.btn-copy-pwd {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  border: 1px solid rgba(59, 130, 246, 0.3);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-copy-pwd.copied {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  border-color: rgba(16, 185, 129, 0.3);
}

/* Status Confirmation Modal */
.status-confirm-modal {
  max-width: 480px;
}

.status-modal-header {
  padding: 24px 24px 16px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.status-modal-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
}

.status-modal-desc {
  margin: 0;
  font-size: 0.88rem;
  color: var(--text-secondary);
}

.status-icon-circle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}

.danger-theme .status-icon-circle {
  background: rgba(239, 68, 68, 0.15);
  color: var(--accent-rose, #ef4444);
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.success-theme .status-icon-circle {
  background: rgba(16, 185, 129, 0.15);
  color: var(--accent-emerald, #10b981);
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.status-modal-body {
  padding: 0 24px 20px 24px;
}

.status-notice-box {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  font-size: 0.85rem;
  line-height: 1.5;
}

.status-notice-box.danger-box {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.25);
  color: #fca5a5;
}

.status-notice-box.danger-box i {
  color: #ef4444;
  margin-top: 3px;
}

.status-notice-box.success-box {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.25);
  color: #a7f3d0;
}

.status-notice-box.success-box i {
  color: #10b981;
  margin-top: 3px;
}

.notice-text p {
  margin: 0;
}

.btn-danger {
  padding: 9px 18px;
  border-radius: 8px;
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.35);
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn-danger:hover {
  box-shadow: 0 4px 14px rgba(239, 68, 68, 0.5);
  transform: translateY(-1px);
}

.btn-success {
  padding: 9px 18px;
  border-radius: 8px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.35);
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn-success:hover {
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.5);
  transform: translateY(-1px);
}

@media (max-width: 900px) {
  .users-metrics-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
