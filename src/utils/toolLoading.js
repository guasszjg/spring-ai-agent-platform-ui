// 智能体「工具加载」设置（后端 agents.tool_loading，见 ToolLoadingConfig）

export const TOOL_LOADING_DEFAULTS = Object.freeze({
  minScore: 0.43,
  margin: 0.01,
  timeoutMs: 3000,
  onError: 'NONE',
  maxDynamic: 2
})

/** 工具在设置里的键：函数名（MCP、HTTP 工具的 code 就是函数名） */
export function toolKey(tool) {
  return tool?.code || tool?.name || ''
}

function list(v) {
  return Array.isArray(v) ? v.map(s => String(s)).filter(Boolean) : []
}

function map(v) {
  const out = {}
  if (v && typeof v === 'object') {
    for (const [k, val] of Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
      const l = list(val)
      if (l.length) out[k] = l
    }
  }
  return out
}

function num(v, def) {
  const n = Number(v)
  return Number.isFinite(n) ? n : def
}

/** 从智能体（或 JSON 字符串）读成完整的设置对象；没有设置时为全量加载 */
export function toolLoadingFrom(raw) {
  let o = raw
  if (typeof raw === 'string') {
    try { o = raw ? JSON.parse(raw) : {} } catch { o = {} }
  }
  o = o && typeof o === 'object' ? o : {}
  const mode = String(o.mode || 'ALL').toUpperCase() === 'AUTO' ? 'AUTO' : 'ALL'
  return {
    mode,
    pinned: [...new Set(list(o.pinned))].sort(),
    maxDynamic: Math.max(0, Math.min(8, Math.round(num(o.maxDynamic, TOOL_LOADING_DEFAULTS.maxDynamic)))),
    examples: map(o.examples),
    negatives: map(o.negatives),
    noTool: list(o.noTool),
    requires: map(o.requires),
    after: map(o.after),
    minScore: num(o.minScore, TOOL_LOADING_DEFAULTS.minScore),
    margin: num(o.margin, TOOL_LOADING_DEFAULTS.margin),
    timeoutMs: Math.round(num(o.timeoutMs, TOOL_LOADING_DEFAULTS.timeoutMs)),
    onError: String(o.onError || 'NONE').toUpperCase() === 'ALL' ? 'ALL' : 'NONE'
  }
}

/** 发布用：全量加载且没有其它设置时传空字符串（后端存为空，老行为）；否则传 JSON */
export function toolLoadingPayload(cfg) {
  const c = toolLoadingFrom(cfg)
  const isDefault = c.mode === 'ALL' && !c.pinned.length && !Object.keys(c.examples).length && !Object.keys(c.negatives).length && !c.noTool.length
    && !Object.keys(c.requires).length && !Object.keys(c.after).length
    && c.maxDynamic === TOOL_LOADING_DEFAULTS.maxDynamic && c.minScore === TOOL_LOADING_DEFAULTS.minScore
    && c.margin === TOOL_LOADING_DEFAULTS.margin && c.timeoutMs === TOOL_LOADING_DEFAULTS.timeoutMs && c.onError === 'NONE'
  return isDefault ? '' : JSON.stringify({ version: 1, ...c })
}

export function sameToolLoading(a, b) {
  return toolLoadingPayload(a) === toolLoadingPayload(b)
}
