// 同名资源保持相同色调，在晴蓝、青蓝和灰蓝间区分。
export const TONES = ['#4777f5', '#4289e8', '#5675e3', '#4384db', '#607cf1', '#3b8dd8']

export function toneOf(key) {
  const s = String(key || '')
  let h = 0
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0
  return TONES[h % TONES.length]
}
