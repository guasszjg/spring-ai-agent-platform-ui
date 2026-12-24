import { ArrowUpDown, Binary, BookOpen, Eye, MessagesSquare, ScanText } from 'lucide-vue-next'
import { GATEWAY_SECTION_META, GATEWAY_TAB_PREFIX } from '../../config/navMenus'

const SECTION_EXTRAS = {
  llm: {
    icon: MessagesSquare,
    desc: '智能体对话使用的模型通道。在这里管理通道，设置对话路由和各用途的默认模型，密钥加密存储。'
  },
  embedding: {
    icon: Binary,
    desc: '通用知识库切片向量化与语义检索使用的 Embedding 模型。全平台同时只生效一个，更换后已入库的文档需要重新索引。'
  },
  rerank: {
    icon: ArrowUpDown,
    desc: '通用知识库选择「Rerank 模型」排序时调用，对候选切片做二次排序。可选，按用量计费；用哪个模型由这里生效的配置决定，不配置时知识库只能使用权重设置。'
  },
  ocr: {
    icon: ScanText,
    desc: '识别扫描版 PDF 和图片里的文字。不配置时扫描件会标记为待识别，不影响其他文档入库。'
  },
  vision: {
    icon: Eye,
    desc: '能看懂图片的模型，用于图文知识库识图、图片数据集等。从已有的大语言模型通道里挑选模型，先发一张图测试，再设为默认。不设置时只用 OCR 识别文字。'
  },
  dify: {
    icon: BookOpen,
    desc: '对接外部 Dify 实例，在平台内管理 Dify 知识库。不使用 Dify 可以不配置。'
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
