import { t } from '../i18n'
// 工作流图标，键要和后端 WorkflowService.ICONS 一致
export const WORKFLOW_ICONS = {
  flow: { get label() { return t('m0800') }, icon: 'fa-diagram-project', color: '#3b82f6' },
  chat: { get label() { return t('m0644') }, icon: 'fa-comments', color: '#8b5cf6' },
  route: { get label() { return t('m5422') }, icon: 'fa-route', color: '#10b981' },
  branch: { get label() { return t('m5423') }, icon: 'fa-code-branch', color: '#0ea5e9' },
  bot: { get label() { return t('m5424') }, icon: 'fa-robot', color: '#6366f1' },
  book: { get label() { return t('m5425') }, icon: 'fa-book-open', color: '#14b8a6' },
  shop: { get label() { return t('m5426') }, icon: 'fa-store', color: '#f97316' },
  gift: { get label() { return t('m5427') }, icon: 'fa-gift', color: '#ec4899' },
  car: { get label() { return t('m5428') }, icon: 'fa-car', color: '#64748b' },
  ticket: { get label() { return t('m5429') }, icon: 'fa-ticket', color: '#eab308' },
  headset: { get label() { return t('m5430') }, icon: 'fa-headset', color: '#f43f5e' },
  bolt: { get label() { return t('m5431') }, icon: 'fa-bolt', color: '#f59e0b' }
}

export const iconOf = key => WORKFLOW_ICONS[key] || WORKFLOW_ICONS.flow
