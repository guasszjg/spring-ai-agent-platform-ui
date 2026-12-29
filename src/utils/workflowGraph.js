// 画布数据与后端流程定义（schemaVersion 1）的相互转换

export const NODE_TYPES = {
  START: { label: '开始', icon: 'fa-play' },
  BRANCH: { label: '条件', icon: 'fa-code-branch' },
  REPLY: { label: '固定回复', icon: 'fa-comment-dots' },
  END: { label: '结束', icon: 'fa-flag-checkered' }
}

export function portsOf(type, config) {
  if (type === 'END') return []
  if (type === 'BRANCH') return [...(config.cases || []).map(c => c.port).filter(Boolean), 'default']
  return ['next']
}

export function edgeOf(from, port, to) {
  return { id: `${from}:${port}`, source: from, sourceHandle: port, target: to, type: 'smoothstep' }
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

export const SAMPLE_DEFINITION = {
  schemaVersion: 1,
  nodes: [
    { id: 'start', type: 'START', config: { inputs: [{ name: 'demo', type: 'boolean', required: false }] } },
    { id: 'route', type: 'BRANCH', config: { cases: [{ port: 'demo', left: { from: 'start', field: 'inputs.demo' }, op: 'eq', right: true }] } },
    { id: 'preview', type: 'REPLY', config: { text: '演示模式已开启。' } },
    { id: 'normal', type: 'REPLY', config: { text: '欢迎使用。' } },
    { id: 'end', type: 'END', config: {} }
  ],
  edges: [
    { from: 'start', port: 'next', to: 'route' },
    { from: 'route', port: 'demo', to: 'preview' },
    { from: 'route', port: 'default', to: 'normal' },
    { from: 'preview', port: 'next', to: 'end' },
    { from: 'normal', port: 'next', to: 'end' }
  ],
  layout: { start: [0, 140], route: [260, 140], preview: [540, 20], normal: [540, 260], end: [820, 140] }
}
