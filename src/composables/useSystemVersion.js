import { t } from '../i18n'
import { reactive } from 'vue'
import { http } from '../api/http'

const frontendBuildTime = typeof __APP_BUILD_TIME__ === 'string' ? __APP_BUILD_TIME__ : ''

const state = reactive({
  loaded: false,
  name: 'AgentMatrix',
  artifact: 'spring-ai-agent-platform',
  version: '',
  buildTime: '',
  buildTimeFormatted: '',
  startedAt: '',
  startedAtFormatted: '',
  frontendBuildTime
})

let inflight = null

function shortDateTime(formatted) {
  if (!formatted || formatted.includes(t('m0014'))) return ''
  // "2026-12-01 13:20:05" -> "12-01 13:20"
  const m = String(formatted).match(/^\d{4}-(\d{2}-\d{2})\s+(\d{2}:\d{2})/)
  return m ? `${m[1]} ${m[2]}` : formatted
}

export function loadSystemVersion(force = false) {
  if (state.loaded && !force) return Promise.resolve(state)
  if (inflight && !force) return inflight
  inflight = http.get('/api/system/version')
    .then((res) => {
      if (res && res.success && res.data) {
        const d = res.data
        state.name = d.name || 'AgentMatrix'
        state.artifact = d.artifact || state.artifact
        state.version = d.version || 'dev'
        state.buildTime = d.buildTime || ''
        state.buildTimeFormatted = d.buildTimeFormatted || ''
        state.startedAt = d.startedAt || ''
        state.startedAtFormatted = d.startedAtFormatted || ''
        state.loaded = true
      }
      return state
    })
    .catch(() => state)
    .finally(() => {
      inflight = null
    })
  return inflight
}

export function useSystemVersion() {
  function versionLabel() {
    if (!state.version) return ''
    return state.version.startsWith('v') ? state.version : `v${state.version}`
  }

  function buildShortLabel() {
    return shortDateTime(state.buildTimeFormatted) || shortDateTime(state.frontendBuildTime)
  }

  function versionTooltip() {
    const lines = [`${state.name} ${versionLabel() || ''}`.trim()]
    if (state.buildTimeFormatted) lines.push(t('m5282', { p0: state.buildTimeFormatted }))
    if (state.frontendBuildTime) lines.push(t('m5283', { p0: state.frontendBuildTime }))
    if (state.startedAtFormatted) lines.push(t('m5284', { p0: state.startedAtFormatted }))
    lines.push(t('m5285'))
    return lines.join('\n')
  }

  function formatCopySummary() {
    const parts = [`${state.name} ${versionLabel() || 'dev'}`]
    if (state.buildTimeFormatted) parts.push(t('m5286', { p0: state.buildTimeFormatted }))
    if (state.frontendBuildTime) parts.push(t('m5287', { p0: state.frontendBuildTime }))
    if (state.startedAtFormatted) parts.push(t('m5288', { p0: state.startedAtFormatted }))
    return parts.join(' | ')
  }

  return {
    systemVersion: state,
    loadSystemVersion,
    versionLabel,
    buildShortLabel,
    versionTooltip,
    formatCopySummary
  }
}
