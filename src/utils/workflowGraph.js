// 画布数据与后端流程定义（schemaVersion 1）的相互转换

import { MarkerType } from '@vue-flow/core'

export const NODE_TYPES = {
  START: { label: '开始', icon: 'fa-play' },
  BRANCH: { label: '条件', icon: 'fa-code-branch' },
  FAQ: { label: 'FAQ 匹配', icon: 'fa-circle-question' },
  RETRIEVE: { label: '知识检索', icon: 'fa-magnifying-glass' },
  LLM: { label: '大模型', icon: 'fa-microchip' },
  TEMPLATE: { label: '模板', icon: 'fa-file-lines' },
  CLASSIFY: { label: '意图分类', icon: 'fa-signs-post' },
  TOOL: { label: '工具', icon: 'fa-screwdriver-wrench' },
  EXTRACT: { label: '参数提取', icon: 'fa-filter' },
  SET: { label: '会话变量', icon: 'fa-bookmark' },
  REWRITE: { label: '问题改写', icon: 'fa-pen-nib' },
  ENTITY: { label: '实体查询', icon: 'fa-store' },
  OPTIONS: { label: '选项', icon: 'fa-list-check' },
  HANDOFF: { label: '转人工', icon: 'fa-headset' },
  HTTP: { label: 'HTTP 请求', icon: 'fa-globe' },
  TRANSFORM: { label: '数据处理', icon: 'fa-code' },
  LOOP: { label: '批量处理', icon: 'fa-repeat' },
  FORM: { label: '表单', icon: 'fa-rectangle-list' },
  SUBFLOW: { label: '子流程', icon: 'fa-diagram-project' },
  AGENT: { label: '智能体', icon: 'fa-robot' },
  NAVIGATE: { label: '问路（已停用）', icon: 'fa-ban' },
  REPLY: { label: '回复', icon: 'fa-comment-dots' },
  END: { label: '结束', icon: 'fa-flag-checkered' }
}

// 节点颜色：画布、节点面板和模板缩略图共用
export const NODE_TONES = {
  START: '#3b82f6', CLASSIFY: '#8b5cf6', EXTRACT: '#a855f7', FAQ: '#10b981', RETRIEVE: '#06b6d4', LLM: '#6366f1',
  HTTP: '#0284c7', TRANSFORM: '#7c3aed', LOOP: '#ca8a04', SUBFLOW: '#2563eb', FORM: '#c026d3', AGENT: '#9333ea', REWRITE: '#14b8a6', ENTITY: '#22c55e', OPTIONS: '#d946ef', HANDOFF: '#ef4444', TOOL: '#f97316', BRANCH: '#0ea5e9', SET: '#eab308', TEMPLATE: '#f59e0b', REPLY: '#ec4899', END: '#64748b', NAVIGATE: '#94a3b8'
}

// 出口名字，编辑器和运行记录页共用
const PORT_LABELS = {
  FAQ: { hit: '命中', miss: '没命中', error: '出错' },
  RETRIEVE: { found: '查到了', empty: '没查到', error: '出错' },
  LLM: { next: '生成好了', error: '出错' },
  TOOL: { ok: '成功', error: '出错' },
  NAVIGATE: { route: '有路线', candidates: '有多个', notfound: '没找到', error: '出错', none: '不是选候选' },
  EXTRACT: { found: '取到了', missing: '没取到', error: '出错' },
  CLASSIFY: { unknown: '分不清', error: '出错' },
  ENTITY: { hit: '查到了', miss: '没查到', error: '出错' },
  HTTP: { ok: '成功', error: '出错' },
  LOOP: { ok: '全部成功', error: '有失败' },
  TRANSFORM: { next: '算好了', error: '出错' },
  FORM: { done: '填好了', cancel: '取消' },
  SUBFLOW: { ok: '成功', error: '出错' },
  AGENT: { ok: '成功', error: '出错' }
}

export function portLabel(type, port, config) {
  if (type === 'OPTIONS') return config?.options?.find(o => o.port === port)?.label || port
  if (PORT_LABELS[type]) return PORT_LABELS[type][port] ?? port
  if (type !== 'BRANCH') return '下一步'
  return port === 'default' ? '其他情况' : port
}

export function portsOf(type, config) {
  if (type === 'END') return []
  if (type === 'FAQ' || type === 'ENTITY') return ['hit', 'miss', 'error']
  if (type === 'OPTIONS') return (config.options || []).map(o => o.port).filter(Boolean)
  if (type === 'RETRIEVE') return ['found', 'empty', 'error']
  if (type === 'LLM') return ['next', 'error']
  if (['TOOL', 'HTTP', 'LOOP', 'SUBFLOW', 'AGENT'].includes(type)) return ['ok', 'error']
  if (type === 'TRANSFORM') return ['next', 'error']
  if (type === 'FORM') return ['done', 'cancel']
  if (type === 'NAVIGATE') return config.mode === 'SELECT' ? ['route', 'candidates', 'notfound', 'error', 'none'] : ['route', 'candidates', 'notfound', 'error']
  if (type === 'EXTRACT') return ['found', 'missing', 'error']
  if (type === 'CLASSIFY') return [...(config.intents || []).map(c => c.port).filter(Boolean), 'unknown', 'error']
  if (type === 'BRANCH') return [...(config.cases || []).map(c => c.port).filter(Boolean), 'default']
  return ['next']
}

export function edgeOf(from, port, to) {
  return {
    id: `${from}:${port}`, source: from, sourceHandle: port, target: to, type: 'routed',
    markerEnd: { type: MarkerType.ArrowClosed, width: 20, height: 20 }
  }
}

export function flowNode(id, type, config, position) {
  return { id, type: 'wf', position, data: { type, config }, deletable: type !== 'START' }
}

export function fromDefinition(def) {
  const nodes = (def.nodes || []).map((n, i) => {
    const [x, y] = def.layout?.[n.id] || [i * 260, 120]
    return flowNode(n.id, n.type, JSON.parse(JSON.stringify(n.config || {})), { x, y })
  })
  const edges = (def.edges || []).map(e => edgeOf(e.from, e.port, e.to))
  return { nodes, edges }
}

export function toDefinition(nodes, edges) {
  return {
    schemaVersion: 1,
    nodes: nodes.map(n => ({ id: n.id, type: n.data.type, config: n.data.config })),
    edges: edges.map(e => ({ from: e.source, port: e.sourceHandle, to: e.target })),
    layout: Object.fromEntries(nodes.map(n => [n.id, [Math.round(n.position.x), Math.round(n.position.y)]]))
  }
}
