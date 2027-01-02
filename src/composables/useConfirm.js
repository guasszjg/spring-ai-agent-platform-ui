import { t } from '../i18n'
import { reactive } from 'vue'

/**
 * 全局确认框（替代浏览器自带的 window.confirm / prompt）。App.vue 里挂一个 <ConfirmDialog />。
 *
 *   if (!(await confirmDialog({ title: '全部通过？', message: '...', confirmText: '全部通过' }))) return
 *   const note = await promptDialog({ title: '驳回原因', placeholder: '可不填' })   // 取消时为 null
 *
 * tone：primary（默认）、danger（删除、撤销等）、warning（有风险但不是删除）
 *
 * 耗时操作传 task：点确定后弹窗不关，显示进度条，做完显示结果，点「知道了」关闭。
 *   await confirmDialog({ title, message, confirmText, task: async ({ progress, stopped }) => {
 *     progress(done, total, '已通过 20 个')   // 更新进度
 *     if (stopped()) ...                        // 用户点了「停止」
 *     return { message: '已通过 319 个', tone: 'success' }   // tone: success / warning / error
 *   } })
 * 有 task 时返回 task 的结果（取消返回 false）。
 */
const state = reactive({
  open: false,
  mode: 'confirm',
  title: '',
  message: '',
  detail: '',
  detailLabel: '',
  confirmText: '确定',
  cancelText: '取消',
  tone: 'primary',
  icon: '',
  placeholder: '',
  value: '',
  multiline: false,
  task: null,
  running: false,
  finished: false,
  stopRequested: false,
  progressDone: 0,
  progressTotal: 0,
  progressText: '',
  resultMessage: '',
  resultTone: 'success',
  result: null,
  resolve: null
})

const DANGER = /删除|撤销|重置|清空|放弃|停用|关闭|吊销|移除|丢弃|覆盖|替换/

/** 直接传一句话时：第一个问句当标题，其余当说明；涉及删除、撤销等时用红色按钮 */
function fromText(text) {
  const s = String(text || '').trim()
  const m = s.match(/^([^\n？?]{2,60}[？?])\s*([\s\S]*)$/)
  const title = m ? m[1] : (s.length <= 40 && !s.includes('\n') ? s : t('m5276'))
  const message = m ? m[2].trim() : (title === s ? '' : s)
  return { title, message, tone: DANGER.test(s) ? 'danger' : 'primary' }
}

function show(mode, options) {
  // 上一个还开着时按取消处理，避免 Promise 一直挂着
  if (state.open && state.resolve) state.resolve(mode === 'prompt' ? null : false)
  const o = typeof options === 'string' ? fromText(options) : (options || {})
  return new Promise((resolve) => {
    Object.assign(state, {
      open: true,
      mode,
      title: o.title || (mode === 'prompt' ? t('m5277') : t('m5278')),
      message: o.message || '',
      detail: o.detail || '',
      detailLabel: o.detailLabel || '',
      confirmText: o.confirmText || t('m2926'),
      cancelText: o.cancelText || t('m0175'),
      tone: o.tone || 'primary',
      icon: o.icon || '',
      placeholder: o.placeholder || '',
      value: o.defaultValue || '',
      multiline: !!o.multiline,
      task: typeof o.task === 'function' ? o.task : null,
      running: false,
      finished: false,
      stopRequested: false,
      progressDone: 0,
      progressTotal: 0,
      progressText: '',
      resultMessage: '',
      resultTone: 'success',
      result: null,
      resolve
    })
  })
}

function close(result) {
  const r = state.resolve
  state.open = false
  state.resolve = null
  if (r) r(result)
}

/** 点确定：有 task 就在弹窗里跑，显示进度；没有就直接关闭 */
async function confirm() {
  if (!state.task) {
    close(state.mode === 'prompt' ? state.value : true)
    return
  }
  state.running = true
  try {
    const r = await state.task({
      progress(done, total, text) {
        state.progressDone = done
        state.progressTotal = total
        if (text != null) state.progressText = text
      },
      stopped: () => state.stopRequested
    })
    state.result = r ?? true
    state.resultMessage = r?.message || t('m0302')
    state.resultTone = r?.tone || 'success'
  } catch (e) {
    state.result = { error: e }
    state.resultMessage = e?.message || t('m0946')
    state.resultTone = 'error'
  } finally {
    state.running = false
    state.finished = true
  }
}

function stop() {
  state.stopRequested = true
  state.progressText = t('m5279')
}

export function confirmDialog(options) {
  return show('confirm', options)
}

export function promptDialog(options) {
  return show('prompt', options)
}

export function useConfirmState() {
  return { state, close, confirm, stop }
}
