<template>
  <Transition name="cfm">
    <div v-if="state.open" class="cfm-mask" @mousedown.self="cancel">
      <div class="cfm" :class="'is-' + state.tone" role="alertdialog" aria-modal="true" :aria-labelledby="titleId" :aria-describedby="msgId"
           @keydown.esc.prevent="cancel">
        <div class="cfm-icon"><i :class="iconClass"></i></div>
        <div class="cfm-main">
          <h3 :id="titleId">{{ state.title }}</h3>
          <p v-if="state.message" :id="msgId" class="cfm-msg">{{ state.message }}</p>
          <div v-if="state.detail" class="cfm-detail">
            <span v-if="state.detailLabel" class="cfm-detail-label">{{ state.detailLabel }}</span>
            <div class="cfm-detail-text">{{ state.detail }}</div>
          </div>
          <template v-if="state.mode === 'prompt'">
            <textarea v-if="state.multiline" ref="inputRef" v-model="state.value" class="cfm-input" rows="3"
                      :placeholder="state.placeholder" @keydown.ctrl.enter.prevent="ok"></textarea>
            <input v-else ref="inputRef" v-model="state.value" class="cfm-input" :placeholder="state.placeholder"
                   @keydown.enter.prevent="ok">
          </template>
        </div>
        <div class="cfm-foot">
          <button ref="cancelRef" type="button" class="cfm-btn cfm-cancel" @click="cancel">{{ state.cancelText }}</button>
          <button ref="okRef" type="button" class="cfm-btn cfm-ok" @click="ok">{{ state.confirmText }}</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useConfirmState } from '../composables/useConfirm'

const { state, close } = useConfirmState()
const inputRef = ref(null)
const okRef = ref(null)
const cancelRef = ref(null)
const titleId = 'cfm-title'
const msgId = 'cfm-msg'

const iconClass = computed(() => state.icon || ({
  danger: 'fa-solid fa-trash-can',
  warning: 'fa-solid fa-triangle-exclamation',
  primary: state.mode === 'prompt' ? 'fa-solid fa-pen' : 'fa-solid fa-circle-question'
}[state.tone] || 'fa-solid fa-circle-question'))

function ok() {
  close(state.mode === 'prompt' ? state.value : true)
}

function cancel() {
  close(state.mode === 'prompt' ? null : false)
}

// 打开后聚焦：输入框优先；删除类默认聚焦「取消」，避免误按回车
watch(() => state.open, async (v) => {
  if (!v) return
  await nextTick()
  if (state.mode === 'prompt') inputRef.value?.focus()
  else if (state.tone === 'danger') cancelRef.value?.focus()
  else okRef.value?.focus()
})
</script>

<style scoped>
.cfm-mask { position: fixed; inset: 0; z-index: 3000; display: grid; place-items: center; padding: 20px; background: rgba(15, 23, 42, 0.42); backdrop-filter: blur(2px); }
.cfm { width: min(440px, 100%); display: grid; grid-template-columns: auto 1fr; gap: 4px 16px; padding: 22px 22px 18px; color: var(--text-primary); background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; box-shadow: 0 24px 48px rgba(15, 23, 42, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08); }
.cfm-icon { grid-row: span 2; width: 40px; height: 40px; display: grid; place-items: center; font-size: 17px; border-radius: 12px; color: var(--accent-blue); background: color-mix(in srgb, var(--accent-blue) 12%, transparent); }
.cfm.is-danger .cfm-icon { color: var(--accent-rose, #e11d48); background: color-mix(in srgb, var(--accent-rose, #e11d48) 12%, transparent); }
.cfm.is-warning .cfm-icon { color: var(--accent-amber, #d97706); background: color-mix(in srgb, var(--accent-amber, #d97706) 14%, transparent); }
.cfm-main { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.cfm-main h3 { margin: 2px 0 0; font-size: 15.5px; font-weight: 650; line-height: 1.4; }
.cfm-msg { margin: 0; font-size: 13px; line-height: 1.65; color: var(--text-secondary); white-space: pre-line; }
.cfm-detail { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 10px; background: var(--bg-input); border: 1px solid var(--border-color); }
.cfm-detail-label { font-size: 11.5px; color: var(--text-muted); }
.cfm-detail-text { max-height: 160px; overflow: auto; font-size: 12.5px; line-height: 1.6; color: var(--text-secondary); white-space: pre-wrap; word-break: break-word; }
.cfm-input { width: 100%; box-sizing: border-box; padding: 8px 11px; font: inherit; font-size: 13.5px; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 9px; resize: vertical; transition: border-color 0.15s, box-shadow 0.15s; }
.cfm-input:focus { outline: none; border-color: var(--accent-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 14%, transparent); }
.cfm-foot { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; }
.cfm-btn { min-width: 84px; height: 36px; padding: 0 16px; font: inherit; font-size: 13px; font-weight: 600; border-radius: 9px; cursor: pointer; transition: background 0.15s, border-color 0.15s, box-shadow 0.15s; }
.cfm-btn:focus-visible { outline: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 25%, transparent); }
.cfm-cancel { color: var(--text-secondary); background: var(--bg-card); border: 1px solid var(--border-color); }
.cfm-cancel:hover { color: var(--text-primary); background: var(--bg-input); }
.cfm-ok { color: #fff; background: var(--accent-blue); border: 1px solid var(--accent-blue); }
.cfm-ok:hover { background: color-mix(in srgb, var(--accent-blue) 88%, #000); }
.cfm.is-danger .cfm-ok { background: var(--accent-rose, #e11d48); border-color: var(--accent-rose, #e11d48); }
.cfm.is-danger .cfm-ok:hover { background: color-mix(in srgb, var(--accent-rose, #e11d48) 88%, #000); }
.cfm.is-warning .cfm-ok { background: var(--accent-amber, #d97706); border-color: var(--accent-amber, #d97706); }

.cfm-enter-active, .cfm-leave-active { transition: opacity 0.16s ease; }
.cfm-enter-active .cfm, .cfm-leave-active .cfm { transition: transform 0.16s ease; }
.cfm-enter-from, .cfm-leave-to { opacity: 0; }
.cfm-enter-from .cfm, .cfm-leave-to .cfm { transform: translateY(6px) scale(0.98); }
@media (prefers-reduced-motion: reduce) {
  .cfm-enter-active, .cfm-leave-active, .cfm-enter-active .cfm, .cfm-leave-active .cfm { transition: none; }
}
</style>
