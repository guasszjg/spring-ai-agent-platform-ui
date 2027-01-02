import { t } from '../i18n'

export const stopText = (code) => (code ? t('deepOps.stop_' + code) : '')
export const gapText = (g) => (g.entity ? `${g.entity} · ${g.field}` : g.field)
