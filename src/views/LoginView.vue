<template>
  <div class="lg-page">
    <svg class="lg-landscape" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="ridge" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".4"/>
          <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path fill="url(#ridge)" d="M0 590 Q160 470 365 612 T950 560 T1440 520 V900 H0Z"/>
      <path fill="url(#ridge)" d="M0 650 C330 790 420 375 804 608 S1210 690 1440 585 V900 H0Z"/>
      <g fill="none" stroke="currentColor" stroke-width="1" opacity=".44">
        <path v-for="i in 38" :key="i"
          :d="`M0 ${515+i*7} C380 ${775+i*8} 515 ${380+i*12} 875 ${640+i*5} S1230 ${780+i*3} 1440 ${560+i*9}`"/>
      </g>
    </svg>
    <aside class="lg-brand">
      <div class="lg-logo"><AgentLogo :size="34" />AgentMatrix</div>
      <div class="lg-hero">
        <div class="lg-symbol" aria-hidden="true"><AgentMascot :size="62" animated /></div>
        <h1>企业级智能体平台</h1>
        <p>连接知识库、模型与工具，构建和管理你的智能体。</p>
      </div>
    </aside>

    <!-- 右侧：登录表单 -->
    <main class="lg-main">
      <button
        class="lg-theme"
        type="button"
        :title="theme === 'light' ? '切换为暗色' : '切换为浅色'"
        @click="toggleTheme"
      >
        <component :is="theme === 'light' ? Moon : Sun" :size="16" :stroke-width="1.75" />
      </button>

      <div class="lg-form-wrap">
        <div class="lg-mobile-logo">
          <AgentLogo :size="28" />AgentMatrix
        </div>
        <h2>欢迎回来</h2>
        <p class="lg-sub">使用企业账号登录控制台</p>

        <form class="lg-form" autocomplete="on" @submit.prevent="handleLogin">
          <label class="lg-field">
            <span>账号</span>
            <input
              v-model="username"
              type="text"
              name="username" placeholder="请输入账号"
              required
              autocomplete="username"
            >
          </label>

          <label class="lg-field">
            <span>密码</span>
            <div class="lg-input-wrap">
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                name="password" placeholder="请输入密码"
                required
                autocomplete="current-password"
              >
              <button
                type="button"
                class="lg-eye"
                :title="showPassword ? '隐藏密码' : '显示密码'"
                @click="showPassword = !showPassword"
              >
                <component :is="showPassword ? EyeOff : Eye" :size="16" :stroke-width="1.75" />
              </button>
            </div>
          </label>

          <div class="lg-row">
            <label class="lg-check">
              <input v-model="rememberMe" type="checkbox">
              <span>记住账号</span>
            </label>
            <a href="javascript:void(0)" @click="showToast('如需重置密码，请联系管理员', 'info')">忘记密码？</a>
          </div>

          <button type="submit" class="lg-submit" :disabled="submitting">
            <Loader2 v-if="submitting" class="lg-spin" :size="16" :stroke-width="2" />
            <span>{{ submitting ? '正在登录' : '登录' }}</span>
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
import AgentMascot from '../components/AgentMascot.vue'
import { Sun, Moon, Eye, EyeOff, Loader2 } from 'lucide-vue-next'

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
    showToast('请输入账号和密码', 'error')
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
      password.value = ''
      showToast('登录成功，正在进入控制台...', 'success', 1200)
      setTimeout(() => router.push('/dashboard'), 500)
    } else {
      showToast((res && res.message) || '登录失败，请检查账号密码', 'error')
      submitting.value = false
    }
  } catch (err) {
    showToast('网络或服务异常，请稍后重试', 'error')
    submitting.value = false
  }
}
</script>
