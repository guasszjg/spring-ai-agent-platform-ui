import { t } from '../i18n'
import { ref, watch } from 'vue'

// 输入变更或关闭弹窗后，旧请求的结果不再属于当前配置。
export function useConnectionTest(sources) {
  const testing = ref(false)
  const testResult = ref(null)
  let revision = 0

  watch(sources, () => {
    revision++
    testResult.value = null
    testing.value = false
  }, { flush: 'sync' })

  async function runTest(request) {
    if (testing.value) return
    const current = ++revision
    testing.value = true
    testResult.value = null
    try {
      const res = await request()
      if (current !== revision) return
      testResult.value = {
        success: !!res.success,
        message: res.message || (res.success ? t('m5280') : t('m3059'))
      }
    } catch (error) {
      if (current !== revision) return
      testResult.value = { success: false, message: error.message || t('m5281') }
    } finally {
      if (current === revision) testing.value = false
    }
    return testResult.value
  }

  return { testing, testResult, runTest }
}
