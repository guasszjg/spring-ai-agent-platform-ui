// 带登录态下载文件（GET），保存为 fileName；成功返回 true。
// 服务端出错时返回的是 JSON，这里按失败处理，不把错误内容存成文件
export async function downloadFile(url, fileName) {
  try {
    const res = await fetch(url, { credentials: 'include' })
    const type = res.headers.get('content-type') || ''
    if (!res.ok || type.includes('application/json')) return false
    const blob = await res.blob()
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
    return true
  } catch {
    return false
  }
}
