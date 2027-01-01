// 当天只显示时分秒，隔天带上日期
export function clock(date) {
  const time = date.toLocaleTimeString('zh-CN', { hour12: false })
  return date.toDateString() === new Date().toDateString() ? time : `- `
}
