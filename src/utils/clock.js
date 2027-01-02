import { getCurrentLocale } from '../i18n'

// 当天只显示时分秒，隔天带上日期
export function clock(date) {
  const time = date.toLocaleTimeString(getCurrentLocale(), { hour12: false })
  return date.toDateString() === new Date().toDateString() ? time : `${date.getMonth() + 1}-${date.getDate()} ${time}`
}
