import { t } from '../i18n'
export function toDebugTool(view) {
  if (!view) return null
  return {
    id: view.id,
    code: view.code,
    name: view.name,
    prefix: view.prefix,
    title: view.title,
    icon: view.icon,
    iconClass: view.iconClass || 'icon-orange',
    customIcon: view.customIcon || undefined,
    help: view.help,
    enabled: true,
    description: view.description,
    config: { ...(view.config || {}) },
    category: view.category,
    hasApiKey: !!view.hasApiKey
  }
}

// MCP 工具（管理员已审核启用的）。name 用平台内唯一的函数名，对话时后端按它精确匹配
export function mcpToDebugTool(view) {
  return {
    id: `mcp:${view.id}`,
    code: view.functionName,
    name: view.functionName,
    prefix: view.serverSlug || 'mcp',
    title: view.title || view.toolName,
    icon: 'fa-solid fa-plug',
    iconClass: 'icon-blue-tool',
    help: `MCP · ${view.serverName}${view.writeOperation ? t('m5240') : ''}：${view.description || view.toolName}`,
    enabled: true,
    description: view.description,
    config: {},
    category: 'MCP',
    mcpCategory: view.category,
    serverName: view.serverName
  }
}
// MCP 工具的参数列表（名称、类型、说明），供「参数绑定变量」选择
export function mcpToolParams(view) {
  const props = view?.inputSchema?.properties
  if (!props || typeof props !== 'object') return []
  const required = Array.isArray(view.inputSchema.required) ? view.inputSchema.required : []
  return Object.entries(props).map(([name, def]) => ({
    name,
    type: def?.type || 'string',
    description: def?.description || '',
    required: required.includes(name)
  }))
}

export function matchSavedTool(saved, catalog) {
  if (!saved || !catalog?.length) return null
  return catalog.find(t =>
    (saved.id && t.id === saved.id)
    || (saved.code && t.code === saved.code)
    || t.name === saved.name
  ) || null
}

export function categoryLabel(category) {
  if (category === 'SEARCH') return t('m3052')
  if (category === 'CUSTOM') return t('m1352')
  return t('m5241')
}

export const FALLBACK_PLATFORM_TOOLS = [
  {
    id: 'tool-hot-list', code: 'hot_list', get name() { return t('m5242') }, get title() { return t('m5242') }, prefix: 'hot',
    category: 'SEARCH', icon: 'fa-solid fa-fire', iconClass: 'icon-blue',
    get help() { return t('m5243') },
    get description() { return t('m5244') },
    config: { count: 5 }, enabled: true, builtin: true
  },
  {
    id: 'tool-deepseek-web-search',
    code: 'deepseek_web_search',
    get name() { return t('m5245') },
    title: 'DeepSeek Search',
    prefix: 'deepseek',
    category: 'SEARCH',
    icon: 'fa-solid fa-magnifying-glass',
    iconClass: 'icon-deepseek-badge',
    customIcon: 'deepseek',
    get help() { return t('m5246') },
    get description() { return t('m5247') },
    config: { count: 5 },
    enabled: true,
    builtin: true
  },
  {
    id: 'tool-time-convert-timezone',
    code: 'time_convert_timezone',
    get name() { return t('m5248') },
    get title() { return t('m5248') },
    prefix: 'time',
    category: 'TIME',
    icon: 'fa-solid fa-clock',
    iconClass: 'icon-orange',
    get help() { return t('m5249') },
    get description() { return t('m5250') },
    config: { timezone: 'Asia/Shanghai', format: 'yyyy-MM-dd HH:mm:ss' },
    enabled: true,
    builtin: true
  },
  {
    id: 'tool-time-timestamp-converter',
    code: 'time_timestamp_converter',
    get name() { return t('m5251') },
    get title() { return t('m5251') },
    prefix: 'time',
    category: 'TIME',
    icon: 'fa-solid fa-clock',
    iconClass: 'icon-orange',
    get help() { return t('m5252') },
    get description() { return t('m5253') },
    config: { timezone: 'Asia/Shanghai', format: 'yyyy-MM-dd HH:mm:ss' },
    enabled: true,
    builtin: true
  },
  {
    id: 'tool-time-get-current-time',
    code: 'time_get_current_time',
    get name() { return t('m5254') },
    get title() { return t('m5254') },
    prefix: 'time',
    category: 'TIME',
    icon: 'fa-solid fa-clock',
    iconClass: 'icon-orange',
    get help() { return t('m5255') },
    get description() { return t('m5256') },
    config: { timezone: 'Asia/Shanghai', format: 'yyyy-MM-dd HH:mm:ss' },
    enabled: true,
    builtin: true
  },
  {
    id: 'tool-time-date-calculator',
    code: 'time_date_calculator',
    get name() { return t('m5257') },
    get title() { return t('m5257') },
    prefix: 'time',
    category: 'TIME',
    icon: 'fa-solid fa-clock',
    iconClass: 'icon-orange',
    get help() { return t('m5258') },
    get description() { return t('m5259') },
    config: { timezone: 'Asia/Shanghai', format: 'yyyy-MM-dd HH:mm:ss' },
    enabled: true,
    builtin: true
  },
  {
    id: 'tool-time-calculate-weekday',
    code: 'time_calculate_weekday',
    get name() { return t('m5260') },
    get title() { return t('m5260') },
    prefix: 'time',
    category: 'TIME',
    icon: 'fa-solid fa-calendar-days',
    iconClass: 'icon-orange',
    get help() { return t('m5261') },
    get description() { return t('m5262') },
    config: { timezone: 'Asia/Shanghai', format: 'yyyy-MM-dd HH:mm:ss' },
    enabled: true,
    builtin: true
  },
  {
    id: 'tool-bocha-web-search',
    code: 'bocha_web_search',
    get name() { return t('m3052') },
    title: 'Bocha Web Search',
    prefix: 'bocha',
    category: 'SEARCH',
    icon: 'fa-solid fa-globe',
    iconClass: 'icon-bocha-badge',
    customIcon: 'bocha',
    get help() { return t('m5263') },
    get description() { return t('m5264') },
    config: { count: 5, freshness: 'noLimit', summary: true },
    enabled: true,
    builtin: true,
    hasApiKey: false
  }
]

export function timezoneLabel(tz) {
  const map = {
    'Asia/Shanghai': t('m5265'),
    UTC: 'UTC',
    'America/New_York': t('m5266'),
    'Europe/London': t('m5267'),
    'Asia/Tokyo': t('m5268')
  }
  return map[tz] || tz || t('m5265')
}

export function freshnessLabel(value) {
  const map = {
    noLimit: t('m4658'),
    oneDay: t('m5269'),
    oneWeek: t('m5270'),
    oneMonth: t('m5271'),
    oneYear: t('m5272')
  }
  return map[value] || t('m4658')
}
