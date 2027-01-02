<template>
  <Transition name="cfm">
    <div v-if="state.open" class="cfm-mask" @mousedown.self="onMask">
      <div class="cfm" :class="'is-' + state.tone" role="alertdialog" aria-modal="true" :aria-labelledby="titleId" :aria-describedby="msgId"
           @keydown.esc.prevent="onMask">
        <div class="cfm-icon" :class="resultClass"><i :class="iconClass"></i></div>
        <div class="cfm-main">
          <h3 :id="titleId">{{ state.finished ? doneTitle : state.title }}</h3>
          <p v-if="state.finished" :id="msgId" class="cfm-msg cfm-result">{{ state.resultMessage }}</p>
          <p v-else-if="state.message && !state.running" :id="msgId" class="cfm-msg">{{ state.message }}</p>
          <div v-if="state.running" class="cfm-progress" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
            <div class="cfm-bar" :class="{ indeterminate: !state.progressTotal }"><span :style="{ width: state.progressTotal ? percent + '%' : '' }"></span></div>
            <div class="cfm-progress-meta">
              <span>{{ state.progressText || $t('m0958') }}</span>
              <span v-if="state.progressTotal" class="cfm-num">{{ state.progressDone }} / {{ state.progressTotal }}</span>
            </div>
          </div>
          <div v-if="state.detail && !state.running && !state.finished" class="cfm-detail">
            <span v-if="state.detailLabel" class="cfm-detail-label">{{ state.detailLabel }}</span>
            <div class="cfm-detail-text">{{ state.detail }}</div>
          </div>
          <template v-if="state.mode === 'prompt' && !state.running && !state.finished">
            <textarea v-if="state.multiline" ref="inputRef" v-model="state.value" class="cfm-input" rows="3"
                      :placeholder="state.placeholder" @keydown.ctrl.enter.prevent="ok"></textarea>
            <input v-else ref="inputRef" v-model="state.value" class="cfm-input" :placeholder="state.placeholder"
                   @keydown.enter.prevent="ok">
          </template>
        </div>
        <div class="cfm-foot">
          <template v-if="state.finished">
            <button ref="okRef" type="button" class="cfm-btn cfm-ok" @click="close(state.result)">{{ $t('m0959') }}</button>
          </template>
          <template v-else-if="state.running">
            <button type="button" class="cfm-btn cfm-cancel" :disabled="state.stopRequested" @click="stop">
              {{ state.stopRequested ? $t('m0960') : $t('m0325') }}
            </button>
            <button type="button" class="cfm-btn cfm-ok" disabled><i class="fa-solid fa-spinner fa-spin"></i> {{ $t('m0961') }}</button>
          </template>
          <template v-else>
            <button ref="cancelRef" type="button" class="cfm-btn cfm-cancel" @click="cancel">{{ state.cancelText }}</button>
            <button ref="okRef" type="button" class="cfm-btn cfm-ok" @click="ok">{{ state.confirmText }}</button>
          </template>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, ref, watch } from 'vue'
import { useConfirmState } from '../composables/useConfirm'

const { state, close, confirm, stop } = useConfirmState()
const percent = computed(() => state.progressTotal ? Math.min(100, Math.round(state.progressDone * 100 / state.progressTotal)) : 0)
const doneTitle = computed(() => ({ success: t('m0302'), warning: t('m0962'), error: t('m0963') }[state.resultTone] || t('m0302')))
const resultClass = computed(() => state.finished ? 'is-' + state.resultTone : '')
const inputRef = ref(null)
const okRef = ref(null)
const cancelRef = ref(null)
const titleId = 'cfm-title'
const msgId = 'cfm-msg'

const iconClass = computed(() => state.finished
  ? ({ success: 'fa-solid fa-circle-check', warning: 'fa-solid fa-circle-exclamation', error: 'fa-solid fa-circle-xmark' }[state.resultTone])
  : state.running ? 'fa-solid fa-spinner fa-spin' : state.icon || ({
  danger: 'fa-solid fa-trash-can',
  warning: 'fa-solid fa-triangle-exclamation',
  primary: state.mode === 'prompt' ? 'fa-solid fa-pen' : 'fa-solid fa-circle-question'
}[state.tone] || 'fa-solid fa-circle-question'))

function ok() {
  confirm()
}

// 运行中不能点遮罩或 Esc 关掉；做完后等同「知道了」
function onMask() {
  if (state.running) return
  if (state.finished) close(state.result)
  else cancel()
}

function cancel() {
  close(state.mode === 'prompt' ? null : false)
}

// 打开后聚焦：输入框优先；删除类默认聚焦「取消」，避免误按回车
watch(() => state.finished, async (v) => {
  if (v) {
    await nextTick()
    okRef.value?.focus()
  }
})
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

.cfm-icon.is-success { color: var(--accent-emerald); background: color-mix(in srgb, var(--accent-emerald) 13%, transparent); }
.cfm-icon.is-warning { color: var(--accent-amber, #d97706); background: color-mix(in srgb, var(--accent-amber, #d97706) 14%, transparent); }
.cfm-icon.is-error { color: var(--accent-rose, #e11d48); background: color-mix(in srgb, var(--accent-rose, #e11d48) 12%, transparent); }
.cfm-result { color: var(--text-primary); }
.cfm-progress { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.cfm-bar { position: relative; height: 8px; overflow: hidden; border-radius: 999px; background: var(--bg-input); border: 1px solid var(--border-color); }
.cfm-bar span { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; background: var(--accent-blue); transition: width 0.3s ease; }
.cfm-bar.indeterminate span { width: 35%; animation: cfm-slide 1.2s ease-in-out infinite; }
@keyframes cfm-slide { 0% { left: -35%; } 100% { left: 100%; } }
.cfm-progress-meta { display: flex; justify-content: space-between; gap: 12px; font-size: 12.5px; color: var(--text-secondary); }
.cfm-num { font-variant-numeric: tabular-nums; color: var(--text-primary); font-weight: 600; }
.cfm-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.cfm-enter-active, .cfm-leave-active { transition: opacity 0.16s ease; }
.cfm-enter-active .cfm, .cfm-leave-active .cfm { transition: transform 0.16s ease; }
.cfm-enter-from, .cfm-leave-to { opacity: 0; }
.cfm-enter-from .cfm, .cfm-leave-to .cfm { transform: translateY(6px) scale(0.98); }
@media (prefers-reduced-motion: reduce) {
  .cfm-enter-active, .cfm-leave-active, .cfm-enter-active .cfm, .cfm-leave-active .cfm, .cfm-bar span { transition: none; }
  .cfm-bar.indeterminate span { animation: none; left: 0; width: 100%; opacity: 0.4; }
}
</style>
