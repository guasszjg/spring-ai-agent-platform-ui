import { reactive } from 'vue'

/**
 * 全局确认框（替代浏览器自带的 window.confirm / prompt）。App.vue 里挂一个 <ConfirmDialog />。
 *
 *   if (!(await confirmDialog({ title: '全部通过？', message: '...', confirmText: '全部通过' }))) return
 *   const note = await promptDialog({ title: '驳回原因', placeholder: '可不填' })   // 取消时为 null
 *
 * tone：primary（默认）、danger（删除、撤销等）、warning（有风险但不是删除）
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
  resolve: null
})

function show(mode, options) {
  // 上一个还开着时按取消处理，避免 Promise 一直挂着
  if (state.open && state.resolve) state.resolve(mode === 'prompt' ? null : false)
  const o = typeof options === 'string' ? { message: options } : (options || {})
  return new Promise((resolve) => {
    Object.assign(state, {
      open: true,
      mode,
      title: o.title || (mode === 'prompt' ? '请输入' : '确认操作'),
      message: o.message || '',
      detail: o.detail || '',
      detailLabel: o.detailLabel || '',
      confirmText: o.confirmText || '确定',
      cancelText: o.cancelText || '取消',
      tone: o.tone || 'primary',
      icon: o.icon || '',
      placeholder: o.placeholder || '',
      value: o.defaultValue || '',
      multiline: !!o.multiline,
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

export function confirmDialog(options) {
  return show('confirm', options)
}

export function promptDialog(options) {
  return show('prompt', options)
}

export function useConfirmState() {
  return { state, close }
}
