<!-- 按流程真实节点画的小图，卡片和预览共用 -->
<template>
  <svg class="wt" :viewBox="box" preserveAspectRatio="xMidYMid meet" role="img" :aria-label="`流程示意图，共 ${nodes.length} 步`">
    <path v-for="(d, i) in links" :key="i" class="wt-link" :d="d" />
    <g v-for="n in nodes" :key="n.id" :style="{ '--tone': TONES[n.type] || '#64748b' }">
      <rect class="wt-node" :x="n.x" :y="n.y" :width="W" :height="H" rx="14" />
      <text v-if="detailed" class="wt-text" :x="n.x + W / 2" :y="n.y + H / 2">{{ NODE_TYPES[n.type]?.label || n.type }}</text>
    </g>
  </svg>
</template>

<script setup>
import { computed } from 'vue'
import { NODE_TYPES } from '../utils/workflowGraph'

const props = defineProps({ definition: { type: Object, required: true }, detailed: Boolean })

const W = 170
const H = 72
const TONES = {
  START: '#3b82f6', END: '#64748b', BRANCH: '#0ea5e9', CLASSIFY: '#8b5cf6', EXTRACT: '#a855f7', FAQ: '#10b981',
  RETRIEVE: '#14b8a6', LLM: '#6366f1', TEMPLATE: '#f59e0b', TOOL: '#f97316', SET: '#eab308', REPLY: '#ec4899'
}

const nodes = computed(() => (props.definition.nodes || []).map((n, i) => {
  const [x, y] = props.definition.layout?.[n.id] || [i * 220, 0]
  return { id: n.id, type: n.type, x, y }
}))

const links = computed(() => {
  const at = Object.fromEntries(nodes.value.map(n => [n.id, n]))
  return (props.definition.edges || []).flatMap(e => {
    const a = at[e.from]
    const b = at[e.to]
    if (!a || !b) return []
    const x1 = a.x + W
    const y1 = a.y + H / 2
    const x2 = b.x
    const y2 = b.y + H / 2
    const bend = Math.max(30, (x2 - x1) / 2)
    return [`M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`]
  })
})

const box = computed(() => {
  if (!nodes.value.length) return '0 0 100 100'
  const xs = nodes.value.map(n => n.x)
  const ys = nodes.value.map(n => n.y)
  const pad = 30
  return `${Math.min(...xs) - pad} ${Math.min(...ys) - pad} ${Math.max(...xs) - Math.min(...xs) + W + pad * 2} ${Math.max(...ys) - Math.min(...ys) + H + pad * 2}`
})
</script>

<style scoped>
.wt { display: block; inline-size: 100%; block-size: 100%; }
.wt-link { fill: none; stroke: color-mix(in srgb, var(--text-muted) 55%, transparent); stroke-width: 1.4px; vector-effect: non-scaling-stroke; }
.wt-node { fill: color-mix(in srgb, var(--tone) 18%, var(--bg-card)); stroke: var(--tone); stroke-width: 1.2px; vector-effect: non-scaling-stroke; }
.wt-text { fill: var(--text-primary); font-size: 28px; text-anchor: middle; dominant-baseline: central; }
</style>
