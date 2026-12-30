// 工作流图标，键要和后端 WorkflowService.ICONS 一致
export const WORKFLOW_ICONS = {
  flow: { label: '流程', icon: 'fa-diagram-project', color: '#3b82f6' },
  chat: { label: '问答', icon: 'fa-comments', color: '#8b5cf6' },
  route: { label: '问路', icon: 'fa-route', color: '#10b981' },
  branch: { label: '分支', icon: 'fa-code-branch', color: '#0ea5e9' },
  bot: { label: '助手', icon: 'fa-robot', color: '#6366f1' },
  book: { label: '知识', icon: 'fa-book-open', color: '#14b8a6' },
  shop: { label: '商场', icon: 'fa-store', color: '#f97316' },
  gift: { label: '会员', icon: 'fa-gift', color: '#ec4899' },
  car: { label: '停车', icon: 'fa-car', color: '#64748b' },
  ticket: { label: '票券', icon: 'fa-ticket', color: '#eab308' },
  headset: { label: '客服', icon: 'fa-headset', color: '#f43f5e' },
  bolt: { label: '快捷', icon: 'fa-bolt', color: '#f59e0b' }
}

export const iconOf = key => WORKFLOW_ICONS[key] || WORKFLOW_ICONS.flow
