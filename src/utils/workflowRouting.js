// 连线走线：横平竖直、绕开节点、尽量少拐弯，不同去向的线尽量不叠在一起

const STUB = 16    // 出、入节点时先走的一小段
const CLEAR = 8    // 线离节点至少这么远
const LANES = [16, 30, 44]
const TURN = 30    // 拐一个弯相当于多走的长度
const SHARE = 2    // 和别的线叠着走时，长度按这个倍数加罚
const RADIUS = 8
const RIGHT = 0, DOWN = 1, LEFT = 2, UP = 3
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]]

/**
 * @param rects 节点外框 [{x, y, width, height}]
 * @param links 连线 [{id, source, target, sx, sy, tx, ty}]，从右侧出、从左侧入
 * @returns 连线 ID 到 SVG path 的映射；找不到路的连线不返回
 */
export function routeEdges(rects, raw) {
  // 端点取整，和格子对齐，否则会画出斜线
  const links = raw.map(l => ({ ...l, sx: Math.round(l.sx), sy: Math.round(l.sy), tx: Math.round(l.tx), ty: Math.round(l.ty) }))
  const boxes = rects.map(r => ({
    x0: r.x - CLEAR, y0: r.y - CLEAR, x1: r.x + r.width + CLEAR, y1: r.y + r.height + CLEAR
  }))
  const xs = axis([
    ...rects.flatMap(r => LANES.flatMap(d => [r.x - d, r.x + r.width + d])),
    ...links.flatMap(l => [l.sx + STUB, l.tx - STUB])
  ])
  const ys = axis([
    ...rects.flatMap(r => LANES.flatMap(d => [r.y - d, r.y + r.height + d])),
    ...links.flatMap(l => [l.sy, l.ty])
  ])
  const grid = { xs, ys, blockers: blockersOf(xs, ys, boxes), boxes, used: new Map() }
  const paths = {}
  // 短线先走直路，长线再绕
  const span = l => Math.abs(l.tx - l.sx) + Math.abs(l.ty - l.sy)
  for (const link of [...links].sort((a, b) => span(a) - span(b))) {
    const points = search(grid, link)
    if (points) paths[link.id] = toPath([[link.sx, link.sy], ...points, [link.tx, link.ty]])
  }
  return paths
}

function axis(values) {
  return [...new Set(values.map(Math.round))].sort((a, b) => a - b)
}

// 每个格子步子（向右或向下）穿过了哪些节点
function blockersOf(xs, ys, boxes) {
  const map = new Map()
  boxes.forEach((b, n) => {
    for (let i = 0; i < xs.length; i++) {
      for (let j = 0; j < ys.length; j++) {
        if (i + 1 < xs.length && ys[j] > b.y0 && ys[j] < b.y1 && xs[i] < b.x1 && xs[i + 1] > b.x0) add(map, segment(i, j, i + 1, j, xs.length), n)
        if (j + 1 < ys.length && xs[i] > b.x0 && xs[i] < b.x1 && ys[j] < b.y1 && ys[j + 1] > b.y0) add(map, segment(i, j, i, j + 1, xs.length), n)
      }
    }
  })
  return map
}

function add(map, key, value) {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

function search(grid, link) {
  const { xs, ys, blockers, boxes, used } = grid
  const start = [xs.indexOf(Math.round(link.sx + STUB)), ys.indexOf(Math.round(link.sy))]
  const goal = [xs.indexOf(Math.round(link.tx - STUB)), ys.indexOf(Math.round(link.ty))]
  // 节点被拖得叠在一起时，端点可能落在别的节点里，这种节点不当障碍
  const covered = new Set()
  boxes.forEach((b, n) => {
    for (const [x, y] of [[link.sx + STUB, link.sy], [link.tx - STUB, link.ty]]) {
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) covered.add(n)
    }
  })
  const width = xs.length
  const keyOf = (i, j, d) => (j * width + i) * 4 + d
  const best = new Map()
  const from = new Map()
  const heap = []
  const first = keyOf(start[0], start[1], RIGHT)
  best.set(first, 0)
  push(heap, [0, 0, start[0], start[1], RIGHT])

  while (heap.length) {
    const [, cost, i, j, dir] = pop(heap)
    const key = keyOf(i, j, dir)
    if (cost > best.get(key)) continue
    if (i === goal[0] && j === goal[1] && dir !== LEFT) return collect(grid, link, from, key)
    for (let d = 0; d < 4; d++) {
      if ((d + 2) % 4 === dir) continue
      const ni = i + STEPS[d][0], nj = j + STEPS[d][1]
      if (ni < 0 || nj < 0 || ni >= xs.length || nj >= ys.length) continue
      const step = segment(i, j, ni, nj, width)
      if (blockers.get(step)?.some(n => !covered.has(n))) continue
      const length = Math.abs(xs[ni] - xs[i]) + Math.abs(ys[nj] - ys[j])
      const other = used.get(step)
      const shared = other && other.source !== link.source && other.target !== link.target
      let next = cost + length * (shared ? 1 + SHARE : 1) + (d === dir ? 0 : TURN)
      if (ni === goal[0] && nj === goal[1] && d !== RIGHT) next += TURN
      const nextKey = keyOf(ni, nj, d)
      if (next >= (best.get(nextKey) ?? Infinity)) continue
      best.set(nextKey, next)
      from.set(nextKey, key)
      push(heap, [next + Math.abs(xs[goal[0]] - xs[ni]) + Math.abs(ys[goal[1]] - ys[nj]), next, ni, nj, d])
    }
  }
  return null
}

// 格子间一步的编号：偶数横向，奇数纵向
function segment(i, j, ni, nj, width) {
  return (Math.min(j, nj) * width + Math.min(i, ni)) * 2 + (j === nj ? 0 : 1)
}

function collect(grid, link, from, last) {
  const { xs, ys, used } = grid
  const cells = []
  for (let key = last; key !== undefined; key = from.get(key)) {
    const cell = Math.floor(key / 4)
    cells.unshift([cell % xs.length, Math.floor(cell / xs.length)])
  }
  for (let k = 1; k < cells.length; k++) used.set(segment(...cells[k - 1], ...cells[k], xs.length), link)
  return cells.map(([i, j]) => [xs[i], ys[j]])
}

// 去掉直线中间的点，拐角画成圆角
function toPath(points) {
  const corners = points.filter((p, i) => {
    if (i === 0 || i === points.length - 1) return true
    const a = points[i - 1], b = points[i + 1]
    return !(near(a[0], p[0]) && near(p[0], b[0])) && !(near(a[1], p[1]) && near(p[1], b[1]))
  })
  let path = `M ${corners[0][0]} ${corners[0][1]}`
  for (let i = 1; i < corners.length - 1; i++) {
    const [px, py] = corners[i - 1], [x, y] = corners[i], [nx, ny] = corners[i + 1]
    const r = Math.min(RADIUS, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2)
    path += ` L ${x - Math.sign(x - px) * r} ${y - Math.sign(y - py) * r} Q ${x} ${y} ${x + Math.sign(nx - x) * r} ${y + Math.sign(ny - y) * r}`
  }
  const end = corners[corners.length - 1]
  return `${path} L ${end[0]} ${end[1]}`
}

function near(a, b) {
  return Math.abs(a - b) < 1
}

// 小顶堆，按第一个元素排
function push(heap, item) {
  let i = heap.push(item) - 1
  while (i > 0) {
    const parent = (i - 1) >> 1
    if (heap[parent][0] <= item[0]) break
    heap[i] = heap[parent]
    i = parent
  }
  heap[i] = item
}

function pop(heap) {
  const top = heap[0]
  const last = heap.pop()
  if (!heap.length) return top
  let i = 0
  for (;;) {
    let child = i * 2 + 1
    if (child >= heap.length) break
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++
    if (heap[child][0] >= last[0]) break
    heap[i] = heap[child]
    i = child
  }
  heap[i] = last
  return top
}
