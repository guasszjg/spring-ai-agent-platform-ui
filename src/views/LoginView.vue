<template>
  <div class="lg-page">
    <aside class="lg-brand">
      <div class="lg-logo"><AgentLogo :size="34" />AgentMatrix</div>
      <h1 class="lg-hero">{{ $t('m6047') }}</h1>
      <p class="lg-tagline" lang="en">It Starts with Intelligence.</p>
    </aside>

    <!-- 右侧：登录表单 -->
    <main class="lg-main">
      <div class="lg-top-actions">
        <LanguageToggle variant="login" />
        <button
          class="lg-theme"
          type="button"
          :title="theme === 'light' ? $t('m6048') : $t('m6049')"
          @click="toggleTheme"
        >
          <component :is="theme === 'light' ? Moon : Sun" :size="17" :stroke-width="1.8" />
        </button>
      </div>

      <div class="lg-form-wrap">
        <div class="lg-mobile-logo">
          <AgentLogo :size="28" />AgentMatrix
        </div>
        <h2>{{ $t('m6050') }}</h2>
        <p class="lg-sub">{{ $t('m6051') }}</p>

        <form class="lg-form" autocomplete="on" @submit.prevent="handleLogin">
          <label class="lg-field">
            <span>{{ $t('m6052') }}</span>
            <div class="lg-input-wrap">
              <UserRound :size="18" aria-hidden="true" />
              <input
                v-model="username"
                type="text"
                name="username" :placeholder="$t('m6053')"
                required
                autocomplete="username"
              >
            </div>
          </label>

          <label class="lg-field">
            <span>{{ $t('m6054') }}</span>
            <div class="lg-input-wrap">
              <LockKeyhole :size="18" aria-hidden="true" />
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                name="password" :placeholder="$t('m6055')"
                required
                autocomplete="current-password"
              >
              <button
                type="button"
                class="lg-eye"
                :title="showPassword ? $t('m6056') : $t('m6057')"
                @click="showPassword = !showPassword"
              >
                <component :is="showPassword ? EyeOff : Eye" :size="16" :stroke-width="1.75" />
              </button>
            </div>
          </label>

          <div class="lg-row">
            <label class="lg-check">
              <input v-model="rememberMe" type="checkbox">
              <span>{{ $t('m6058') }}</span>
            </label>
            <a href="javascript:void(0)" @click="showToast($t('m6059'), 'info')">{{ $t('m6060') }}</a>
          </div>

          <button type="submit" class="lg-submit" :disabled="submitting">
            <Loader2 v-if="submitting" class="lg-spin" :size="16" :stroke-width="2" />
            <span>{{ submitting ? $t('m6061') : $t('m6062') }}</span>
          </button>
        </form>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import AgentLogo from '../components/AgentLogo.vue'
import LanguageToggle from '../components/LanguageToggle.vue'
import {syncLocaleFromPreferences, t } from '../i18n'
import { Sun, Moon, Eye, EyeOff, Loader2, UserRound, LockKeyhole } from 'lucide-vue-next'

const router = useRouter()
const { showToast } = useToast()

const rememberedUsernameKey = 'agentmatrix.login.username'
const rememberedUsername = localStorage.getItem(rememberedUsernameKey) || ''
const username = ref(rememberedUsername)
const password = ref('')
const rememberMe = ref(!!rememberedUsername)
watch(rememberMe, (remember) => {
  if (!remember) localStorage.removeItem(rememberedUsernameKey)
})
const showPassword = ref(false)
const submitting = ref(false)
const theme = ref(localStorage.getItem('theme') || 'dark')
function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', theme.value)
  localStorage.setItem('theme', theme.value)
}

async function handleLogin() {
  if (!username.value.trim() || !password.value.trim()) {
    showToast(t('m6063'), 'error')
    return
  }
  submitting.value = true
  try {
    const res = await http.post('/api/auth/login', {
      username: username.value.trim(),
      password: password.value
    })
    if (res && res.success && res.data) {
      if (rememberMe.value) {
        localStorage.setItem(rememberedUsernameKey, username.value.trim())
      } else {
        localStorage.removeItem(rememberedUsernameKey)
      }
      localStorage.setItem('user', JSON.stringify(res.data))
      syncLocaleFromPreferences(res.data.preferences)
      password.value = ''
      showToast(t('m6064'), 'success', 1200)
      setTimeout(() => router.push('/dashboard'), 500)
    } else {
      showToast((res && res.message) || t('m6065'), 'error')
      submitting.value = false
    }
  } catch (err) {
    showToast(t('m6066'), 'error')
    submitting.value = false
  }
}
</script>
