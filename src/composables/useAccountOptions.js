import { t } from '../i18n'
export function accountLabel(item) {
  if (!item) return t('m5273')
  if (item.ownerUsername) return '@' + item.ownerUsername
  if (item.ownerId) return '@' + String(item.ownerId).slice(0, 8)
  return t('m5273')
}
