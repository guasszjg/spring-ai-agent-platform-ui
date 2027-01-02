import { computed } from 'vue'
import { createI18n } from 'vue-i18n'
import zhCN from './locales/zh-CN.json'
import enUS from './locales/en-US.json'

export const LOCALE_STORAGE_KEY = 'agentmatrix.locale'
export const SUPPORTED_LOCALES = ['zh-CN', 'en-US']

export function normalizeLocale(raw) {
  if (!raw) return 'zh-CN'
  const lower = String(raw).trim().toLowerCase()
  if (lower === 'en' || lower.startsWith('en-') || lower.startsWith('en_')) {
    return 'en-US'
  }
  return 'zh-CN'
}

function detectInitialLocale() {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (saved) return normalizeLocale(saved)
  } catch {}
  return 'zh-CN'
}

const initialLocale = detectInitialLocale()

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: initialLocale,
  fallbackLocale: 'zh-CN',
  messages: {
    'zh-CN': zhCN,
    'en-US': enUS
  },
  missingWarn: false,
  fallbackWarn: false
})

if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('lang', initialLocale)
}

/** 反向索引：中文原文 → 词条 key，供模块常量/菜单表/后端动态状态实时响应式翻译 */
const zhToKey = new Map()
function indexMessages(obj, prefix = '') {
  if (!obj || typeof obj !== 'object') return
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'string') {
      if (!zhToKey.has(v)) zhToKey.set(v, full)
    } else if (v && typeof v === 'object') {
      indexMessages(v, full)
    }
  }
}
indexMessages(zhCN)

export const locale = i18n.global.locale
export const isEn = computed(() => i18n.global.locale.value === 'en-US')

export function getCurrentLocale() {
  return i18n.global.locale.value || 'zh-CN'
}

export function t(key, ...args) {
  return i18n.global.t(key, ...args)
}

/**
 * 按中文原文查找对应英文翻译（响应式：读取 locale.value，语言切换时视图自动刷新）。
 * 用于 navMenus.js、openApiCatalog.js、工作流节点表或后端枚举标签等静态数据展示。
 */
export function tr(text) {
  const cur = i18n.global.locale.value
  if (text === null || text === undefined) return ''
  const s = String(text)
  if (cur !== 'en-US' || !s) return s
  const key = zhToKey.get(s)
  if (key) return i18n.global.t(key)
  const trimmed = s.trim()
  const trimmedKey = zhToKey.get(trimmed)
  if (trimmedKey) return i18n.global.t(trimmedKey)
  return s
}

function getCsrfTokenForPref() {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (user && user.csrfToken) return user.csrfToken
  } catch {}
  try {
    return localStorage.getItem('csrf_token') || ''
  } catch {
    return ''
  }
}

export function setLocale(next, { persist = true } = {}) {
  const normalized = normalizeLocale(next)
  i18n.global.locale.value = normalized
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('lang', normalized)
  }
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, normalized)
  } catch {}

  if (persist) {
    try {
      const hasUser = Boolean(localStorage.getItem('user'))
      if (hasUser) {
        const headers = {
          'Content-Type': 'application/json',
          'Accept-Language': normalized
        }
        const csrf = getCsrfTokenForPref()
        if (csrf) headers['X-CSRF-TOKEN'] = csrf
        fetch('/api/auth/preferences', {
          method: 'PUT',
          credentials: 'include',
          headers,
          body: JSON.stringify({ locale: normalized })
        }).catch(() => {})
      }
    } catch {}
  }
  return normalized
}

export function toggleLocale() {
  return setLocale(getCurrentLocale() === 'en-US' ? 'zh-CN' : 'en-US')
}

export function syncLocaleFromPreferences(prefs) {
  if (!prefs || !prefs.locale) return
  try {
    if (localStorage.getItem(LOCALE_STORAGE_KEY)) return
  } catch {}
  setLocale(prefs.locale, { persist: false })
}

const origInstall = i18n.install.bind(i18n)
i18n.install = (app, ...options) => {
  origInstall(app, ...options)
  app.config.globalProperties.$tr = tr
}

export default i18n
