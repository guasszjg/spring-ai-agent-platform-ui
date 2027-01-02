import { t } from '../i18n'
// 画布数据与后端流程定义（schemaVersion 1）的相互转换

import { MarkerType } from '@vue-flow/core'

export const NODE_TYPES = {
  START: { get label() { return t('m0405') }, icon: 'fa-play' },
  BRANCH: { get label() { return t('m4886') }, icon: 'fa-code-branch' },
  FAQ: { get label() { return t('m5390') }, icon: 'fa-circle-question' },
  RETRIEVE: { get label() { return t('m2945') }, icon: 'fa-magnifying-glass' },
  DEEP_RETRIEVE: { get label() { return t('deep.mode') }, icon: 'fa-magnifying-glass-plus' },
  LLM: { get label() { return t('m5391') }, icon: 'fa-microchip' },
  TEMPLATE: { get label() { return t('m0290') }, icon: 'fa-file-lines' },
  CLASSIFY: { get label() { return t('m5392') }, icon: 'fa-signs-post' },
  TOOL: { get label() { return t('m0796') }, icon: 'fa-screwdriver-wrench' },
  EXTRACT: { get label() { return t('m5393') }, icon: 'fa-filter' },
  SET: { get label() { return t('m5394') }, icon: 'fa-bookmark' },
  REWRITE: { get label() { return t('m5395') }, icon: 'fa-pen-nib' },
  ENTITY: { get label() { return t('m5396') }, icon: 'fa-store' },
  OPTIONS: { get label() { return t('m4887') }, icon: 'fa-list-check' },
  HANDOFF: { get label() { return t('m5397') }, icon: 'fa-headset' },
  HTTP: { get label() { return t('m5398') }, icon: 'fa-globe' },
  TRANSFORM: { get label() { return t('m5399') }, icon: 'fa-code' },
  LOOP: { get label() { return t('m5400') }, icon: 'fa-repeat' },
  FORM: { get label() { return t('m5401') }, icon: 'fa-rectangle-list' },
  SUBFLOW: { get label() { return t('m5402') }, icon: 'fa-diagram-project' },
  AGENT: { get label() { return t('m0251') }, icon: 'fa-robot' },
  NAVIGATE: { get label() { return t('m5403') }, icon: 'fa-ban' },
  REPLY: { get label() { return t('m5404') }, icon: 'fa-comment-dots' },
  END: { get label() { return t('m5405') }, icon: 'fa-flag-checkered' }
}

// 节点颜色：画布、节点面板和模板缩略图共用
export const NODE_TONES = {
  START: '#3b82f6', CLASSIFY: '#8b5cf6', EXTRACT: '#a855f7', FAQ: '#10b981', RETRIEVE: '#06b6d4', DEEP_RETRIEVE: '#0891b2', LLM: '#6366f1',
  HTTP: '#0284c7', TRANSFORM: '#7c3aed', LOOP: '#ca8a04', SUBFLOW: '#2563eb', FORM: '#c026d3', AGENT: '#9333ea', REWRITE: '#14b8a6', ENTITY: '#22c55e', OPTIONS: '#d946ef', HANDOFF: '#ef4444', TOOL: '#f97316', BRANCH: '#0ea5e9', SET: '#eab308', TEMPLATE: '#f59e0b', REPLY: '#ec4899', END: '#64748b', NAVIGATE: '#94a3b8'
}

// 出口名字，编辑器和运行记录页共用
const PORT_LABELS = {
  FAQ: { get hit() { return t('m0352') }, get miss() { return t('m5406') }, get error() { return t('m2497') } },
  RETRIEVE: { get found() { return t('m5407') }, get empty() { return t('m5408') }, get error() { return t('m2497') } },
  DEEP_RETRIEVE: { get complete() { return t('deep.portComplete') }, get partial() { return t('deep.portPartial') }, get empty() { return t('deep.portEmpty') }, get error() { return t('m2497') } },
  LLM: { get next() { return t('m5409') }, get error() { return t('m2497') } },
  TOOL: { get ok() { return t('m4326') }, get error() { return t('m2497') } },
  NAVIGATE: { get route() { return t('m5410') }, get candidates() { return t('m5411') }, get notfound() { return t('m5412') }, get error() { return t('m2497') }, get none() { return t('m5413') } },
  EXTRACT: { get found() { return t('m5414') }, get missing() { return t('m5415') }, get error() { return t('m2497') } },
  CLASSIFY: { get unknown() { return t('m5416') }, get error() { return t('m2497') } },
  ENTITY: { get hit() { return t('m5407') }, get miss() { return t('m5408') }, get error() { return t('m2497') } },
  HTTP: { get ok() { return t('m4326') }, get error() { return t('m2497') } },
  LOOP: { get ok() { return t('m5417') }, get error() { return t('m5418') } },
  TRANSFORM: { get next() { return t('m5419') }, get error() { return t('m2497') } },
  FORM: { get done() { return t('m5420') }, get cancel() { return t('m0175') } },
  SUBFLOW: { get ok() { return t('m4326') }, get error() { return t('m2497') } },
  AGENT: { get ok() { return t('m4326') }, get error() { return t('m2497') } }
}

export function portLabel(type, port, config) {
  if (type === 'OPTIONS') return config?.options?.find(o => o.port === port)?.label || port
  if (PORT_LABELS[type]) return PORT_LABELS[type][port] ?? port
  if (type !== 'BRANCH') return t('m5124')
  return port === 'default' ? t('m5421') : port
}

export function portsOf(type, config) {
  if (type === 'END') return []
  if (type === 'FAQ' || type === 'ENTITY') return ['hit', 'miss', 'error']
  if (type === 'OPTIONS') return (config.options || []).map(o => o.port).filter(Boolean)
  if (type === 'RETRIEVE') return ['found', 'empty', 'error']
  if (type === 'DEEP_RETRIEVE') return ['complete', 'partial', 'empty', 'error']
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
