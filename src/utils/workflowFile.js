import { http } from '../api/http'

// 导出工作流为 JSON 文件
export async function downloadWorkflow(id, name) {
  const res = await http.get(`/api/workflows/${id}/export`)
  if (!res.success) return res
  const url = URL.createObjectURL(new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${(name || 'workflow').replace(/[\\/:*?"<>|]/g, '_')}.workflow.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return res
}
