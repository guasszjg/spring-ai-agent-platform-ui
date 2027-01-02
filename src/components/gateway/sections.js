import { t } from '../../i18n'
import { ArrowUpDown, Binary, BookOpen, Eye, MessagesSquare, ScanText } from 'lucide-vue-next'
import { GATEWAY_SECTION_META, GATEWAY_TAB_PREFIX } from '../../config/navMenus'

const SECTION_EXTRAS = {
  llm: {
    icon: MessagesSquare,
    get desc() { return t('m1541') }
  },
  embedding: {
    icon: Binary,
    get desc() { return t('m1542') }
  },
  rerank: {
    icon: ArrowUpDown,
    get desc() { return t('m1543') }
  },
  ocr: {
    icon: ScanText,
    get desc() { return t('m1544') }
  },
  vision: {
    icon: Eye,
    get desc() { return t('m1545') }
  },
  dify: {
    icon: BookOpen,
    get desc() { return t('m1546') }
  }
}

// 模型网关的子页面：侧边栏子菜单、页头与地址（?tab=gateway-<key>）共用这一份定义
export const GATEWAY_SECTIONS = GATEWAY_SECTION_META.map((s) => ({
  ...s,
  ...SECTION_EXTRAS[s.key]
}))

export { GATEWAY_TAB_PREFIX }
export const GATEWAY_TABS = GATEWAY_SECTIONS.map((s) => GATEWAY_TAB_PREFIX + s.key)

const LAST_SECTION_KEY = 'gatewaySection'

/** 上次停留的子页面；从「模型网关」入口或旧地址 ?tab=gateway 进入时回到这里 */
export function lastGatewayTab() {
  let key = null
  try {
    key = localStorage.getItem(LAST_SECTION_KEY)
  } catch {
    key = null
  }
  return GATEWAY_TABS.includes(GATEWAY_TAB_PREFIX + key) ? GATEWAY_TAB_PREFIX + key : GATEWAY_TABS[0]
}

export function rememberGatewayTab(tab) {
  if (!GATEWAY_TABS.includes(tab)) return
  try {
    localStorage.setItem(LAST_SECTION_KEY, tab.slice(GATEWAY_TAB_PREFIX.length))
  } catch {
    // 无痕模式等场景写入失败时忽略，只是不记住上次位置
  }
}
