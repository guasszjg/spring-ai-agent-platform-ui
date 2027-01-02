<template>
  <div ref="menu" class="cm" popover="auto" role="menu" :aria-label="current.title" @keydown="onKey" @toggle="onToggle" @contextmenu.prevent>
    <p class="cm-title">
      <button v-if="stack.length > 1" type="button" class="cm-back" :aria-label="$t('m4874')" @click="back"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
      {{ current.title }}
    </p>
    <div class="cm-list">
      <template v-for="(item, i) in current.items" :key="i">
        <hr v-if="item.divider" aria-hidden="true">
        <p v-else-if="item.heading" class="cm-group">{{ item.heading }}</p>
        <button v-else type="button" role="menuitem" class="cm-item" :class="{ danger: item.danger }" :style="item.tone ? { '--tone': item.tone } : null"
                :disabled="item.disabled" @click="choose(item)" @pointermove="$event.currentTarget.focus({ preventScroll: true })">
          <i class="fa-solid cm-ico" :class="[item.icon, { toned: item.tone }]" aria-hidden="true"></i>
          <span class="cm-label">{{ item.label }}</span>
          <kbd v-if="item.key" aria-hidden="true">{{ item.key }}</kbd>
          <i v-if="item.children" class="fa-solid fa-chevron-right cm-more" aria-hidden="true"></i>
        </button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'

const menu = ref(null)
// 子菜单在原地换页：stack 是走过的层级
const stack = ref([{ title: '', items: [] }])
const current = computed(() => stack.value[stack.value.length - 1])
let point = { x: 0, y: 0 }
let returnFocus = null

async function open(event, title, items) {
  returnFocus = document.activeElement
  stack.value = [{ title, items }]
  point = { x: event.clientX, y: event.clientY }
  menu.value.hidePopover()
  menu.value.showPopover()
  await show()
}

// 菜单换内容后重新贴着鼠标摆放，超出屏幕就往回收
async function show() {
  await nextTick()
  const box = menu.value
  box.style.left = `${Math.max(8, Math.min(point.x, window.innerWidth - box.offsetWidth - 8))}px`
  box.style.top = `${Math.max(8, Math.min(point.y, window.innerHeight - box.offsetHeight - 8))}px`
  box.querySelector('.cm-item:not(:disabled)')?.focus({ preventScroll: true })
}

function choose(item) {
  if (item.children) {
    stack.value.push({ title: item.label, items: item.children })
    show()
    return
  }
  menu.value.hidePopover()
  item.run()
}

function back() {
  stack.value.pop()
  show()
}

function onKey(event) {
  const items = [...menu.value.querySelectorAll('.cm-item:not(:disabled)')]
  const at = items.indexOf(document.activeElement)
  const move = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key]
  if (move !== undefined) items[(move + items.length) % items.length]?.focus()
  else if (event.key === 'ArrowRight' && document.activeElement?.querySelector('.cm-more')) document.activeElement.click()
  else if (event.key === 'ArrowLeft' && stack.value.length > 1) back()
  else if (event.key === 'Tab') menu.value.hidePopover()
  else return
  event.preventDefault()
}

function onToggle(event) {
  if (event.newState === 'closed' && menu.value?.contains(document.activeElement)) returnFocus?.focus?.()
}

defineExpose({ open, close: () => menu.value?.hidePopover() })
</script>

<style scoped>
.cm { position: fixed; inset: auto; margin: 0; width: 220px; padding: 6px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-panel); color: var(--text-primary); box-shadow: 0 16px 40px -12px rgba(15, 23, 42, .35); overscroll-behavior: contain; }
.cm-title { display: flex; align-items: center; gap: 6px; margin: 0; padding: 4px 8px 6px; font-size: 11.5px; font-weight: 600; color: var(--text-muted); }
.cm-back { width: 20px; height: 20px; border: 0; border-radius: 5px; background: transparent; color: var(--text-muted); cursor: pointer; }
.cm-back:hover { background: var(--surface-subtle); color: var(--text-primary); }
.cm-list { max-height: min(380px, 60dvh); overflow-y: auto; overscroll-behavior: contain; }
.cm hr { margin: 5px 4px; border: 0; border-top: 1px solid var(--border-color); }
.cm-group { margin: 0; padding: 7px 8px 3px; font-size: 11px; color: var(--text-muted); }
.cm-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 7px 8px; border: 0; border-radius: 7px; background: transparent; color: var(--text-primary); font-size: 13px; text-align: left; cursor: pointer; }
.cm-item:focus { outline: 0; background: color-mix(in srgb, var(--accent-blue) 13%, transparent); }
.cm-item:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: -2px; }
.cm-item:disabled { opacity: .4; cursor: default; }
.cm-item.danger { color: var(--accent-rose); }
.cm-item.danger:focus { background: color-mix(in srgb, var(--accent-rose) 13%, transparent); }
.cm-ico { width: 16px; text-align: center; font-size: 12px; color: var(--text-muted); }
.cm-ico.toned { color: var(--tone); }
.cm-item.danger .cm-ico { color: inherit; }
.cm-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cm-item kbd { font-family: inherit; font-size: 11px; color: var(--text-muted); }
.cm-more { font-size: 10px; color: var(--text-muted); }
</style>
