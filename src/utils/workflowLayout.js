// 自动排版：从左到右分层，同一层按出口顺序从上到下
import dagre from '@dagrejs/dagre'
import { portsOf } from './workflowGraph'

/**
 * @param sizeOf 节点实际渲染尺寸，键为节点 ID
 * @returns 每个节点的左上角坐标
 */
export function layoutWorkflow(nodes, edges, sizeOf) {
  const graph = new dagre.graphlib.Graph()
  graph.setGraph({ rankdir: 'LR', nodesep: 48, ranksep: 110, edgesep: 24 })
  graph.setDefaultEdgeLabel(() => ({}))

  // 从开始节点按出口顺序深度遍历：加入顺序决定同层的上下次序，「命中」排在「出错」上面
  const byId = new Map(nodes.map(n => [n.id, n]))
  const seen = new Set()
  const ordered = []
  const visit = id => {
    if (seen.has(id) || !byId.has(id)) return
    seen.add(id)
    const node = byId.get(id)
    ordered.push(node)
    for (const port of portsOf(node.data.type, node.data.config)) {
      const edge = edges.find(e => e.source === id && e.sourceHandle === port)
      if (edge) visit(edge.target)
    }
  }
  nodes.filter(n => n.data.type === 'START').forEach(n => visit(n.id))
  nodes.forEach(n => visit(n.id))

  for (const node of ordered) graph.setNode(node.id, { ...sizeOf(node.id) })
  for (const node of ordered) {
    for (const port of portsOf(node.data.type, node.data.config)) {
      const edge = edges.find(e => e.source === node.id && e.sourceHandle === port)
      // 「下一步」这类主线权重高一些，尽量走直线
      if (edge && byId.has(edge.target)) graph.setEdge(node.id, edge.target, { weight: port === 'error' ? 1 : 2 })
    }
  }
  dagre.layout(graph)

  return Object.fromEntries(ordered.map(n => {
    const { x, y, width, height } = graph.node(n.id)
    return [n.id, { x: Math.round(x - width / 2), y: Math.round(y - height / 2) }]
  }))
}