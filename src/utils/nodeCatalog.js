// 节点目录：左侧节点栏的分类和说明，右侧设置面板顶部也用

export const NODE_GROUPS = [
  { id: 'understand', label: '理解问题', icon: 'fa-comment-medical', types: ['CLASSIFY', 'REWRITE', 'EXTRACT'] },
  { id: 'knowledge', label: '查资料', icon: 'fa-book-open', types: ['FAQ', 'ENTITY', 'RETRIEVE'] },
  { id: 'answer', label: '生成回答', icon: 'fa-pen', types: ['LLM', 'TEMPLATE', 'REPLY'] },
  { id: 'talk', label: '和用户互动', icon: 'fa-hand-pointer', types: ['OPTIONS', 'FORM', 'HANDOFF'] },
  { id: 'connect', label: '连接外部系统', icon: 'fa-plug', types: ['TOOL', 'HTTP', 'LOOP', 'SUBFLOW', 'AGENT'] },
  { id: 'logic', label: '判断和处理', icon: 'fa-gears', types: ['BRANCH', 'TRANSFORM', 'SET', 'END'] }
]

export const NODE_INFO = {
  CLASSIFY: { summary: '判断用户想问什么', detail: '你列出几类意图，模型判断这句话属于哪一类，走对应的线。', example: '「怎么去星巴克」走问路；「停车多少钱」走咨询。', outs: '每个意图一条线，另有「分不清」「出错」' },
  REWRITE: { summary: '把追问补成完整问题', detail: '结合前面的对话补全「它」「那个」，后面的节点用补全后的话去查。', example: '聊过火锅店后问「它几点关门」，改成「商场火锅店几点关门」。', outs: '下一步' },
  EXTRACT: { summary: '从话里取出信息', detail: '取序号、数字、手机号、车牌、日期，或按你写的说明取内容。', example: '「帮我查 粤B12345」取出车牌号。', outs: '取到了、没取到、出错' },
  FAQ: { summary: '命中标准问答直接回', detail: '在知识库的问答里找，命中就回标准答案和图片，不调模型，最快。', example: '「营业时间」直接回「每天 10:00–22:00」。', outs: '命中、没命中、出错' },
  ENTITY: { summary: '查店铺、楼层、电话', detail: '按知识库里的结构化名单回答，不调模型。', example: '「商场有哪些火锅店」列出名单。', outs: '查到了、没查到、出错' },
  RETRIEVE: { summary: '从文档里找资料', detail: '在知识库文档里搜相关段落，交给后面的大模型节点。', example: '「怎么发布节目」找出使用手册里的步骤。', outs: '查到了、没查到、出错' },
  LLM: { summary: '让模型组织回答', detail: '按你的要求生成回答，可以只按查到的资料回答。', example: '根据手册资料，用简短步骤回答用户。', outs: '生成好了、出错' },
  TEMPLATE: { summary: '把几段内容拼起来', detail: '用固定格式拼文字，可以把列表逐条写出来。不调模型。', example: '「查到以下店铺：1. … 2. …」', outs: '下一步' },
  REPLY: { summary: '把内容发给用户', detail: '回固定文字，或回上游生成的答案，可附图片。每条路结束前都要有回复。', example: '「欢迎光临」，或回复大模型的回答。', outs: '下一步' },
  OPTIONS: { summary: '给按钮让用户选', detail: '发出问题和选项后等用户选，选了再接着走。', example: '「您要咨询哪类？1. 停车 2. 会员」', outs: '每个选项一条线' },
  FORM: { summary: '让用户填几项信息', detail: '一次问几个字段，填齐了再往下走；缺哪项追问哪项。', example: '报修时要姓名、电话、位置。', outs: '填好了、取消' },
  HANDOFF: { summary: '交给人工客服', detail: '告诉用户已转人工，并可通知飞书、钉钉、企业微信值班群。', example: '用户说「我要投诉」时通知值班同事。', outs: '下一步' },
  TOOL: { summary: '调用已配置的工具', detail: '用「工具」里配置的 MCP 或平台工具，比如导航、天气。', example: '调用商场导航查去某店铺的路线。', outs: '成功、出错' },
  HTTP: { summary: '调用你们系统的接口', detail: '直接填地址、请求头和请求体，结果可以被后面节点引用。', example: '向会员系统查询积分。', outs: '成功、出错' },
  LOOP: { summary: '对列表逐项处理', detail: '对一组数据每项发一次请求或调一次工具，最多 10 项，请求可同时发。', example: '查到 3 个订单，逐个查物流。', outs: '全部成功、有失败' },
  SUBFLOW: { summary: '调用另一个工作流', detail: '把一段常用流程单独做成工作流并上线，这里直接调用它的线上版本。', example: '多个流程都要先「查会员等级」，做成一个子流程。', outs: '成功、出错' },
  AGENT: { summary: '让智能体来回答', detail: '按智能体当前发布的提示词、知识库和工具回答，不写它的会话。', example: '售后问题交给售后智能体。', outs: '成功、出错' },
  BRANCH: { summary: '按条件走不同路', detail: '比较某个值，满足哪个条件走哪条线。', example: '会员等级是金卡走专属回复。', outs: '每个条件一条线，另有「其他情况」' },
  TRANSFORM: { summary: '计算和整理数据', detail: '用表达式拼接、截取、计算。不能写脚本。', example: '单价 × 数量算总价。', outs: '算好了、出错' },
  SET: { summary: '记住一个值下次用', detail: '把值存进当前会话，下一轮还能读到，到时间自动忘掉。', example: '记住用户问过的楼层。', outs: '下一步' },
  END: { summary: '这条路走完了', detail: '结束本轮对话。每条路最后都要连到结束。', example: '回复之后连到结束。', outs: '无' }
}
