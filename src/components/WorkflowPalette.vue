<template>
  <nav class="pal" :aria-label="$t('m5026')" @keydown.esc="hide">
    <div class="pal-top">
      <h2>{{ $t('m5026') }}</h2>
      <label class="pal-search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <span class="pal-sr">{{ $t('m5027') }}</span>
        <input v-model.trim="query" type="search" :placeholder="$t('m5028')" autocomplete="off">
      </label>
    </div>

    <div class="pal-scroll" @scroll="hide">
      <details v-for="group in groups" :key="group.id" class="pal-group" :open="!!query || !closed.includes(group.id)" @toggle="onToggle(group.id, $event)">
        <summary><i class="fa-solid" :class="group.icon" aria-hidden="true"></i> {{ group.label }} <span>{{ group.types.length }}</span></summary>
        <ul>
          <li v-for="type in group.types" :key="type">
            <button type="button" class="pal-item" draggable="true" :style="{ '--tone': NODE_TONES[type] }"
                    :aria-describedby="tip?.type === type ? 'pal-tip' : undefined"
                    @click="add(type)" @dragstart="onDrag(type, $event)"
                    @pointerenter="show(type, $event)" @pointerleave="hide" @focus="show(type, $event)" @blur="hide">
              <span class="pal-ico" aria-hidden="true"><i class="fa-solid" :class="NODE_TYPES[type].icon"></i></span>
              <span class="pal-text"><strong>{{ NODE_TYPES[type].label }}</strong><small>{{ NODE_INFO[type].summary }}</small></span>
              <i class="fa-solid fa-plus pal-plus" aria-hidden="true"></i>
            </button>
          </li>
        </ul>
      </details>
      <p v-if="!groups.length" class="pal-empty">{{ $t('m5029') }}</p>
    </div>

    <p class="pal-foot">{{ $t('m5030') }}</p>

    <div v-if="tip" id="pal-tip" role="tooltip" class="pal-tip" :style="{ '--tone': NODE_TONES[tip.type], top: tip.top + 'px', left: tip.left + 'px' }">
      <div class="pal-tip-head">
        <span class="pal-ico" aria-hidden="true"><i class="fa-solid" :class="NODE_TYPES[tip.type].icon"></i></span>
        <strong>{{ NODE_TYPES[tip.type].label }}</strong>
      </div>
      <p>{{ NODE_INFO[tip.type].detail }}</p>
      <p class="pal-tip-example"><span>{{ $t('m5031') }}</span>{{ NODE_INFO[tip.type].example }}</p>
      <p class="pal-tip-outs"><span>{{ $t('m5032') }}</span>{{ NODE_INFO[tip.type].outs }}</p>
    </div>
  </nav>
</template>

<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { NODE_GROUPS, NODE_INFO } from '../utils/nodeCatalog'
import { NODE_TONES, NODE_TYPES } from '../utils/workflowGraph'

const emit = defineEmits(['add'])
const query = ref('')

const groups = computed(() => {
  const q = query.value.toLowerCase()
  if (!q) return NODE_GROUPS
  const match = t => [NODE_TYPES[t].label, NODE_INFO[t].summary, NODE_INFO[t].detail, t].some(s => s.toLowerCase().includes(q))
  return NODE_GROUPS.map(g => ({ ...g, types: g.types.filter(match) })).filter(g => g.types.length)
})

// 记住收起了哪几类
const stored = localStorage.getItem('workflowPaletteClosed')
const closed = ref(stored ? stored.split(',') : [])
function onToggle(id, event) {
  if (query.value) return
  const set = new Set(closed.value)
  if (event.target.open) set.delete(id)
  else set.add(id)
  closed.value = [...set]
  localStorage.setItem('workflowPaletteClosed', closed.value.join(','))
}

const tip = ref(null)
let timer = null
function show(type, event) {
  const rect = event.currentTarget.getBoundingClientRect()
  clearTimeout(timer)
  timer = setTimeout(() => {
    tip.value = { type, left: rect.right + 10, top: Math.max(12, Math.min(rect.top - 6, window.innerHeight - 230)) }
  }, event.type === 'focus' ? 0 : 250)
}
function hide() {
  clearTimeout(timer)
  tip.value = null
}
onUnmounted(() => clearTimeout(timer))

function add(type) {
  hide()
  emit('add', type)
}

function onDrag(type, event) {
  hide()
  event.dataTransfer.setData('application/x-wf-node', type)
  event.dataTransfer.effectAllowed = 'copy'
}
</script>

<style scoped>
.pal { display: flex; flex-direction: column; min-block-size: 0; border-inline-end: 1px solid var(--border-color); background: var(--bg-secondary); }
.pal-top { display: flex; flex-direction: column; gap: 8px; padding: 12px 12px 8px; }
.pal-top h2 { margin: 0; font-size: 13px; color: var(--text-primary); }
.pal-search { display: flex; align-items: center; gap: 8px; padding: 0 10px; block-size: 34px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); color: var(--text-muted); font-size: 12px; }
.pal-search:focus-within { border-color: var(--accent-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 18%, transparent); }
.pal-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text-primary); font: inherit; font-size: 12.5px; }
.pal-scroll { flex: 1; min-block-size: 0; overflow: auto; overscroll-behavior: contain; padding: 0 10px 10px; }
.pal-group { margin-block-end: 4px; }
.pal-group summary { display: flex; align-items: center; gap: 7px; padding: 8px 4px 6px; list-style: none; cursor: pointer; font-size: 12px; font-weight: 600; color: var(--text-secondary); }
.pal-group summary::-webkit-details-marker { display: none; }
.pal-group summary::after { content: '▾'; margin-inline-start: auto; font-size: 10px; transition: rotate .15s; }
.pal-group:not([open]) summary::after { rotate: -90deg; }
.pal-group summary span { padding: 0 6px; border-radius: 999px; background: var(--bg-input); font-size: 10.5px; font-weight: 500; color: var(--text-muted); }
.pal-group ul { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.pal-item { display: flex; align-items: center; gap: 9px; inline-size: 100%; padding: 5px 8px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--text-primary); font: inherit; text-align: start; cursor: grab; transition: background .15s, border-color .15s; }
.pal-item:hover, .pal-item:focus-visible { border-color: color-mix(in srgb, var(--tone) 45%, transparent); background: color-mix(in srgb, var(--tone) 9%, transparent); }
.pal-item:active { cursor: grabbing; }
.pal-ico { flex: none; display: grid; place-items: center; inline-size: 30px; block-size: 30px; border-radius: 9px; font-size: 13px; color: var(--tone); background: color-mix(in srgb, var(--tone) 15%, transparent); }
.pal-text { display: flex; flex-direction: column; min-inline-size: 0; }
.pal-text strong { font-size: 13px; font-weight: 600; }
.pal-text small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; color: var(--text-muted); }
.pal-plus { margin-inline-start: auto; font-size: 11px; color: var(--tone); opacity: 0; }
.pal-item:hover .pal-plus, .pal-item:focus-visible .pal-plus { opacity: 1; }
.pal-empty { margin: 16px 4px; font-size: 12px; color: var(--text-muted); }
.pal-foot { margin: 0; padding: 8px 12px; border-block-start: 1px solid var(--border-color); font-size: 11.5px; color: var(--text-muted); }
.pal-tip { position: fixed; z-index: 60; inline-size: 280px; padding: 14px; border: 1px solid var(--border-color); border-block-start: 3px solid var(--tone); border-radius: 12px; background: var(--bg-secondary); box-shadow: 0 16px 40px rgb(15 23 42 / .18); pointer-events: none; font-size: 12.5px; color: var(--text-primary); }
.pal-tip-head { display: flex; align-items: center; gap: 9px; margin-block-end: 8px; }
.pal-tip p { margin: 6px 0 0; line-height: 1.6; }
.pal-tip p span { display: inline-block; margin-inline-end: 8px; padding: 0 6px; border-radius: 4px; font-size: 11px; color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
.pal-tip-example, .pal-tip-outs { color: var(--text-secondary); }
@media (max-width: 900px) { .pal { max-block-size: 45vh; border-inline-end: 0; border-block-end: 1px solid var(--border-color); } }
.pal button:focus-visible, .pal summary:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 1px; }
.pal-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
