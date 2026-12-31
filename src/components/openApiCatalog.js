// 开放接口 /open/v1 文档目录：「接入文档」页与在线调试共用。字段、参数与示例须与后端控制器保持一致。

// 统一响应结构：{ success, message, data }
const ok = (data, message = '操作成功') => JSON.stringify({ success: true, message, data }, null, 2)
const body = (obj) => JSON.stringify(obj, null, 2)

const MEMORY_TURNS_DESC = '上下文记忆轮数 (0~10)。0 = 关闭，每次只发当前问题，最省 token；需要连续追问时设 2~3，调用对话接口时带回 conversation_id 即可'

const THINKING_MODE_DESC = '思考模式：OFF 关闭思考（默认），回答更快、更省 token；ON 开启思考，复杂问题更严谨但更慢；AUTO 跟随模型默认（不传思考参数）。部分中转通道可能不支持开关'

const AGENT_SAMPLE = {
  id: 'agent-2e839a1c',
  name: '售后技术顾问',
  avatar: '🤖',
  category: '产品支持',
  description: '为客户提供快速售后诊断与排错指南',
  modelName: 'deepseek-flash',
  memoryTurns: 0,
  thinkingMode: 'OFF',
  status: 'RUNNING',
  isSystem: false,
  ownerUsername: 'developer',
  knowledgeBaseIds: ['kb-7f3a91c2'],
  createdAt: '2026-11-02T10:20:00',
  updatedAt: '2026-11-02T10:20:00'
}

const KB_SAMPLE = {
  id: 'kb-7f3a91c2',
  name: '广告机产品手册',
  description: '安装、发布节目、常见故障排查',
  avatar: '📚',
  provider: 'SPRING_AI',
  documentCount: 6,
  wordCount: 39658,
  faqCount: 12,
  enabled: true,
  searchMethod: 'hybrid_search',
  topK: 3,
  scoreThreshold: 0.5
}

export const OPEN_API_GROUPS = [
  {
    id: 'chat',
    name: '智能体对话 (Chat)',
    icon: 'fa-regular fa-comments',
    iconColor: '#60a5fa',
    endpoints: [
      {
        id: 'chat-messages',
        name: '发起智能体对话',
        method: 'POST',
        path: '/chat-messages',
        scope: 'chat',
        description: '向智能体提问。导航成功时，data.navigation（阻塞）或 message_end.navigation（流式顶层）包含 device_id、poi_id、destination、summary、map_url。直接加载地图地址，无该字段时不要展示旧地图。blocking 返回完整 JSON；streaming 以 SSE 边生成边推送，事件依次为 message（answer 为一段文本，依次拼接）、message_end（含 images、videos、attachments，metadata 里有 model、tokens_used、latency_ms、web_searched、web_search_count），输出命中护栏时为 guardrail，失败时为 error。平台按本轮指定的知识库检索，省略该字段时使用智能体的默认绑定，并进行输入和输出安全检查。示例中的智能体 ID、知识库 ID 和变量名需替换为实际配置。回答命中带图或视频的 FAQ 时，images（最多 9 张）与 videos（最多 3 个）分别返回得分最高那条 FAQ 的完整媒体网址（无则为空数组），终端可直接显示或播放。智能体开启「FAQ 优先直答」且本次命中 FAQ 时，平台直接返回 FAQ 标准答案、不调用模型：answer_source 为 faq 并带 faq_id，model 为 faq-direct，tokens_used 为 0；设置了「没命中时固定回答」且没命中 FAQ 时 answer_source 为 faq_miss（返回固定回答，model 为 faq-miss）；其他情况 answer_source 为 model。attachments 返回图文知识库的参考图片（最多 3 张，按回答用到的资料排序）：type（KNOWLEDGE_FIGURE）、figure_id、document_name、page_number、section_title、caption、relation_type（CAPTION 图注 / POSITION 按位置 / MANUAL 人工 / OCR / VLM 识别）、url（原图）、thumbnail_url（缩略图）。图片地址带签名，和本次调用的凭证绑定，默认 12 小时内有效（app.figures.url-ttl-hours），凭证吊销后失效；没有图或回答命中护栏时为空数组。',
        bodyFields: [
          { name: 'agent_id', type: 'string', required: false, default: 'agent-2e839a1c', description: '目标智能体 ID 或编码（兼容 agentId）。凭证范围只有一个智能体时可省略' },
          { name: 'message', type: 'string', required: true, default: '广告机怎么发布节目？', description: '用户问题（兼容 query、prompt、input、content、question）' },
          { name: 'response_mode', type: 'string', required: false, default: 'blocking', description: 'blocking：返回完整 JSON；streaming：SSE 流式输出（不传时默认 streaming）' },
          { name: 'conversation_id', type: 'string', required: false, default: '', description: '会话 ID。智能体开启上下文记忆 (memoryTurns > 0) 时，传入上一轮返回的 conversation_id 即可接着追问，平台自动带上最近 N 轮问答；同一会话须使用相同的 user。记忆关闭时只用于日志归档' },
          { name: 'user', type: 'string', required: false, default: 'device-SN001', description: '终端用户标识（兼容 end_user），用于审计、用量统计与会话归属；上下文记忆只读取同一 user 的会话' },
          { name: 'inputs', type: 'object', required: false, default: '{}', description: '自定义提示词变量键值对（兼容 variables），如 {"store_name":"深圳南山店"}，自动替换系统提示词中的 {{store_name}}；未传或为空时自动回退变量默认值。智能体把工具参数绑定到变量时也用这里的值调用工具，例如 {"nav_device":"D03"} 指定导航起点，需将导航工具的 device_id 参数绑定到智能体变量 nav_device' },
          { name: 'knowledge_base_ids', type: 'array[string]', required: false, default: '智能体绑定', description: '仅为本次请求指定检索库。省略或 null 使用已绑定的知识库，[] 跳过本轮知识库检索。指定非空列表需要 kb:read 和对应知识库使用权限，一次最多 10 个，多个库须使用同一种知识源。也兼容 knowledgeBaseIds。' },
          { name: 'system_prompt', type: 'string', required: false, default: '智能体提示词', description: '仅为本次请求使用的提示词，最多 8000 字（也兼容 systemPrompt）。需要智能体在「访问入口 → 后端服务 API」打开「允许接口覆盖提示词」，否则 403 prompt_override_disabled。平台附加的知识库、工具、时间说明照常加上，{{变量}} 照常用 inputs 替换；提示词过敏感词检查，输出护栏照常。' },
          { name: 'prompt_mode', type: 'string', required: false, default: 'replace', description: 'replace：用 system_prompt 替换智能体提示词（默认）；append：追加在智能体提示词之后（也兼容 promptMode）。只在传了 system_prompt 时生效' }
        ],
        exampleBody: body({
          agent_id: 'agent-2e839a1c',
          message: '广告机怎么发布节目？',
          response_mode: 'blocking',
          conversation_id: '',
          user: 'device-SN001',
          inputs: { store_name: '深圳南山店' },
          knowledge_base_ids: ['kb-7f3a91c2'],
          system_prompt: '你是{{store_name}}的广告机售后助手，只回答设备操作和故障问题，回答分步骤，不超过 150 字。',
          prompt_mode: 'replace'
        }),
        responseFields: [
          { name: 'data.conversation_id', type: 'string', description: '会话 ID；接着追问时传回' },
          { name: 'data.message_id', type: 'string', description: '本轮回答的消息 ID' },
          { name: 'data.reply', type: 'string', description: '回答正文' },
          { name: 'data.images', type: 'array[string]', description: '命中带图 FAQ 时，得分最高那条 FAQ 的图片完整地址，最多 9 张；没有时为空数组' },
          { name: 'data.videos', type: 'array[string]', description: '命中带视频 FAQ 时的视频完整地址，最多 3 个' },
          { name: 'data.attachments[]', type: 'array[object]', description: '图文知识库的参考图片，最多 3 张，按资料排名排序；没有图或命中护栏时为空数组' },
          { name: 'data.attachments[].type', type: 'string', description: '固定为 KNOWLEDGE_FIGURE' },
          { name: 'data.attachments[].figure_id', type: 'string', description: '图片 ID；重新取图后同一处图片 ID 不变' },
          { name: 'data.attachments[].document_name', type: 'string', description: '图片所在的文档名' },
          { name: 'data.attachments[].page_number', type: 'integer | null', description: '所在页（PDF 页码、PPTX 幻灯片序号），Word 等没有页码时为 null' },
          { name: 'data.attachments[].section_title', type: 'string | null', description: '所在章节（最近两级标题）' },
          { name: 'data.attachments[].caption', type: 'string | null', description: '图注，如「图 3-2 节目发布界面」，没有时为 null' },
          { name: 'data.attachments[].relation_type', type: 'string', description: '图片怎么关联到这段资料：CAPTION 图注、POSITION 按位置、MANUAL 人工、OCR / VLM 按图里文字比对、IMAGE_VECTOR 按画面找到（知识库开了以图检索）' },
          { name: 'data.attachments[].url', type: 'string', description: '原图完整地址，带签名、和本次凭证绑定，默认 12 小时有效，凭证吊销后失效；可直接用 img 显示' },
          { name: 'data.attachments[].thumbnail_url', type: 'string', description: '缩略图地址（最长边 360 像素），规则同 url' },
          { name: 'data.navigation', type: 'object', description: '导航成功时才有：device_id、poi_id、destination、summary、map_url' },
          { name: 'data.model', type: 'string', description: '回答用的模型；FAQ 直答为 faq-direct，没命中固定回答为 faq-miss' },
          { name: 'data.tool_called', type: 'string | null', description: '本轮调用的工具名，没调用为 null' },
          { name: 'data.answer_source', type: 'string', description: 'model 模型回答、faq FAQ 直答、faq_miss 没命中时的固定回答' },
          { name: 'data.faq_id', type: 'string', description: 'answer_source 为 faq 时，命中的 FAQ ID' },
          { name: 'data.web_searched', type: 'boolean', description: '是否成功调用了联网搜索工具' },
          { name: 'data.web_search_count', type: 'integer', description: '成功的联网搜索次数' },
          { name: 'data.web_search_limited', type: 'string', description: '终端联网次数用完时才有：daily 今日用完、total 总数用完' },
          { name: 'data.tokens_used', type: 'integer', description: '本轮消耗的 token 数；FAQ 直答为 0' },
          { name: 'data.latency_ms', type: 'integer', description: '本轮耗时（毫秒）' },
          { name: 'data.created_at', type: 'integer', description: '回答时间（Unix 秒）' },
          { name: 'data.request_id', type: 'string', description: '请求 ID，排查问题时提供' }
        ],
        exampleResponse: ok({
          conversation_id: 'conv-5f0c2a9e81d34b7a',
          message_id: 'msg-1a2b3c4d',
          reply: '发布节目分三步：1. 在节目管理中选择节目；2. 进入日程安排设置播放时间；3. 选择终端并点击发布。',
          images: ['https://ai.example.com/uploads/knowledge/img_1793600000000_a1b2c3d4.png'],
          videos: ['https://ai.example.com/uploads/knowledge/vid_1793600000000_e5f6a7b8.mp4'],
          attachments: [
            {
              type: 'KNOWLEDGE_FIGURE',
              figure_id: 'fig-3f9a2c7d1e8b4a6c5d0e',
              document_name: '广告机使用手册.pdf',
              page_number: 18,
              section_title: '节目管理 › 节目发布',
              caption: '图 3-2 节目发布界面',
              relation_type: 'POSITION',
              url: 'https://ai.example.com/figures/fig-3f9a2c7d1e8b4a6c5d0e?exp=1793643200&k=key-1a2b&sig=9c1f…',
              thumbnail_url: 'https://ai.example.com/figures/fig-3f9a2c7d1e8b4a6c5d0e/thumb?exp=1793643200&k=key-1a2b&sig=4be0…'
            }
          ],
          model: 'deepseek-flash',
          tool_called: null,
          answer_source: 'model',
          web_searched: false,
          web_search_count: 0,
          tokens_used: 1230,
          latency_ms: 1520,
          created_at: 1793600000,
          request_id: 'req_8f2c1d0e9b7a6c5d'
        }, 'success')
      },
      {
        id: 'chat-stop',
        name: '停止生成（暂未实现）',
        method: 'POST',
        path: '/chat-messages/{taskId}/stop',
        scope: 'chat',
        description: '预留接口，目前固定返回 501 not_supported。需要中途停止时，直接断开流式连接即可，平台会随之停止生成。',
        pathParams: [
          { name: 'taskId', type: 'string', required: true, default: 'msg-1a2b3c4d', description: '任务 ID' }
        ],
        exampleResponse: JSON.stringify({ success: false, message: '停止生成尚未接入上游取消，taskId=msg-1a2b3c4d', data: { code: 'not_supported' } }, null, 2)
      },
      {
        id: 'status',
        name: '服务状态',
        method: 'GET',
        path: '/status',
        scope: '任意有效凭证',
        description: '检查开放接口是否可用、凭证是否有效。',
        exampleResponse: ok({ version: 'open-v1', status: 'RUNNING', timestamp: 1793600000000 })
      }
    ]
  },
  {
    id: 'workflows',
    name: '工作流 (Workflows)',
    icon: 'fa-solid fa-diagram-project',
    iconColor: '#34d399',
    endpoints: [
      {
        id: 'workflow-run',
        name: '运行工作流',
        method: 'POST',
        path: '/workflows/{id}/messages',
        scope: 'workflows:run',
        description: '运行已上线的工作流。凭证要勾「调用工作流」并把该工作流放进工作流范围。blocking 返回完整 JSON；streaming 以 SSE 推送 message（answer 依次拼接）、message_end（含 images、videos、navigation 和用量），输出命中护栏时为 guardrail，失败时为 error。开启终端管控时要带 X-Client-Id。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号，在编辑器地址栏 /workflows/ 后面' }
        ],
        bodyFields: [
          { name: 'message', type: 'string', required: true, default: '停车场怎么收费？', description: '用户问题（兼容 query、content、question）' },
          { name: 'inputs', type: 'object', required: false, default: '{}', description: '按开始节点声明的变量填写；凭证锁定了设备时，「来自终端」的变量用凭证上的设备覆盖' },
          { name: 'response_mode', type: 'string', required: false, default: 'blocking', description: 'blocking：返回完整 JSON；streaming：SSE 流式输出（不传时默认 streaming）' },
          { name: 'conversation_id', type: 'string', required: false, default: '', description: '续聊时带上返回的会话编号，user 保持不变' },
          { name: 'user', type: 'string', required: false, default: 'device-SN001', description: '终端用户标识，不同 user 的会话互相看不到' }
        ],
        exampleBody: body({ message: '停车场怎么收费？', inputs: {}, response_mode: 'blocking', user: 'device-SN001' }),
        responseFields: [
          { name: 'data.conversation_id', type: 'string', description: '会话编号' },
          { name: 'data.reply', type: 'string', description: '回答正文' },
          { name: 'data.images / data.videos', type: 'array[string]', description: '回答带的图片和视频地址' },
          { name: 'data.attachments[]', type: 'array[object]', description: '知识检索节点带出的图文参考图，最多 3 张：figure_id、document_name、page_number、section_title、caption、url、thumbnail_url（带签名，默认 12 小时有效）' },
          { name: 'data.navigation', type: 'object', description: '有导航结果时才有' },
          { name: 'data.workflow_version', type: 'integer', description: '本次运行的线上版本号' },
          { name: 'data.tokens_used', type: 'integer', description: '本轮消耗的 token' },
          { name: 'data.latency_ms', type: 'integer', description: '本轮耗时（毫秒）' }
        ],
        exampleResponse: ok({ conversation_id: 'conv-5f0c2a9e81d34b7a', message_id: 'msg-1a2b3c4d', reply: '前两小时免费，之后每小时 5 元。', images: [], videos: [], answer_source: 'workflow', workflow_version: 2, tokens_used: 620, latency_ms: 1800 }, 'success')
      },
      {
        id: 'workflow-info',
        name: '查询工作流信息',
        method: 'GET',
        path: '/workflows/{id}',
        scope: 'workflows:run',
        description: '名称、是否上线、线上版本号和开始节点要传的变量。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号' }
        ],
        exampleResponse: ok({ id: 'wf-1a2b', name: '会员问答', description: null, online: true, version: 2, inputs: [] })
      },
      {
        id: 'workflow-conversations',
        name: '工作流会话列表',
        method: 'GET',
        path: '/workflows/{id}/conversations',
        scope: 'conversations:read',
        description: '最多返回 100 条，按更新时间倒序。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号' }
        ],
        queryParams: [
          { name: 'user', type: 'string', required: false, default: '', description: '只看某个终端用户' }
        ],
        exampleResponse: ok([{ id: 'conv-5f0c2a9e81d34b7a', title: '停车场怎么收费？', message_count: 2, updated_at: '2026-12-30T10:20:00' }])
      },
      {
        id: 'workflow-messages',
        name: '工作流会话消息',
        method: 'GET',
        path: '/workflows/{id}/conversations/{conversationId}/messages',
        scope: 'conversations:read',
        description: '按时间顺序返回一个会话里的消息，不含内部执行链路。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号' },
          { name: 'conversationId', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', description: '会话编号' }
        ],
        exampleResponse: ok([{ role: 'user', content: '停车场怎么收费？', created_at: '2026-12-30T10:20:00' }])
      },
      {
        id: 'workflow-conversation-delete',
        name: '删除工作流会话',
        method: 'DELETE',
        path: '/workflows/{id}/conversations/{conversationId}',
        scope: 'workflows:run',
        description: '删除会话和其中的消息。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号' },
          { name: 'conversationId', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', description: '会话编号' }
        ],
        exampleResponse: ok({ id: 'conv-5f0c2a9e81d34b7a' }, '会话已删除')
      },
      {
        id: 'workflow-feedback',
        name: '给回答点赞点踩',
        method: 'POST',
        path: '/workflows/{id}/messages/{messageId}/feedback',
        scope: 'workflows:run',
        description: '评价一条回答。rating 为 up、down 或空（撤销）。user 要和提问时一致。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号' },
          { name: 'messageId', type: 'string', required: true, default: '', description: '回答里返回的 message_id' }
        ],
        bodySchema: [
          { name: 'rating', type: 'string', required: false, default: 'down', description: 'up / down / 空' },
          { name: 'comment', type: 'string', required: false, default: '价格是旧的', description: '原因，最多 500 字' },
          { name: 'user', type: 'string', required: false, default: 'u-001', description: '提问时传的 user' }
        ],
        exampleBody: { rating: 'down', comment: '价格是旧的', user: 'u-001' },
        exampleResponse: ok({ message_id: 'msg-0f3a9c2b7d1e4a5f8c90' })
      },
      {
        id: 'workflow-run',
        name: '跑一次任务（不带会话）',
        method: 'POST',
        path: '/workflows/{id}/runs',
        scope: 'workflows:run',
        description: '传内容和输入变量，跑一次线上版本。response_mode 为 blocking 时等结果，async 时马上返回编号。',
        pathParams: [{ name: 'id', type: 'string', required: true, default: '', description: '工作流编号' }],
        bodySchema: [
          { name: 'message', type: 'string', required: false, default: '生成今日播报', description: '发给工作流的话' },
          { name: 'inputs', type: 'object', required: false, default: '{}', description: '开始节点的输入变量' },
          { name: 'response_mode', type: 'string', required: false, default: 'blocking', description: 'blocking / async' }
        ],
        exampleBody: { message: '生成今日播报', inputs: {}, response_mode: 'blocking' },
        exampleResponse: ok({ id: 'task-9f2c', source: 'api', status: 'DONE', reply: '今天的活动是……', tokens: 120, durationMs: 1800 })
      },
      {
        id: 'workflow-run-get',
        name: '查任务结果',
        method: 'GET',
        path: '/workflows/{id}/runs/{runId}',
        scope: 'workflows:run',
        description: '只能查本凭证发起的任务。status 为 QUEUED、RUNNING、DONE 或 FAILED。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号' },
          { name: 'runId', type: 'string', required: true, default: '', description: '任务编号' }
        ],
        exampleResponse: ok({ id: 'task-9f2c', status: 'DONE', reply: '今天的活动是……' })
      },
      {
        id: 'workflow-batch',
        name: '批量跑任务',
        method: 'POST',
        path: '/workflows/{id}/runs/batch',
        scope: 'workflows:run',
        description: '一次最多 100 条，返回批次编号；用 GET /workflows/{id}/runs/batch/{batchId} 查结果。',
        pathParams: [{ name: 'id', type: 'string', required: true, default: '', description: '工作流编号' }],
        bodySchema: [{ name: 'items', type: 'array', required: true, default: '[]', description: '每项有 message 和 inputs' }],
        exampleBody: { items: [{ message: '停车怎么收费' }, { message: '几点开门' }] },
        exampleResponse: ok({ batch_id: 'batch-77ad' })
      },
      {
        id: 'workflow-batch-get',
        name: '查批量结果',
        method: 'GET',
        path: '/workflows/{id}/runs/batch/{batchId}',
        scope: 'workflows:run',
        description: '返回这一批里每条任务的状态和结果。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', description: '工作流编号' },
          { name: 'batchId', type: 'string', required: true, default: '', description: '批次编号' }
        ],
        exampleResponse: ok({ items: [{ id: 'task-1', status: 'DONE', reply: '首小时免费' }] })
      }
    ]
  },
  {
    id: 'agents',
    name: '智能体管理 (Agents)',
    icon: 'fa-solid fa-robot',
    iconColor: '#c084fc',
    endpoints: [
      {
        id: 'agents-list',
        name: '查询已授权智能体列表',
        method: 'GET',
        path: '/agents',
        scope: 'agents:read',
        description: '返回当前凭证可见的全部智能体（凭证限定了智能体范围时只返回范围内的）。不分页。',
        exampleResponse: ok([AGENT_SAMPLE])
      },
      {
        id: 'agents-get',
        name: '获取智能体详情',
        method: 'GET',
        path: '/agents/{id}',
        scope: 'agents:read',
        description: '获取智能体的公开配置。系统提示词与第三方凭证不会返回。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', description: '智能体 ID' }
        ],
        exampleResponse: ok(AGENT_SAMPLE)
      },
      {
        id: 'agents-create',
        name: '创建新智能体',
        method: 'POST',
        path: '/agents',
        scope: 'agents:write',
        description: '在凭证所属开发者名下创建智能体。',
        bodyFields: [
          { name: 'name', type: 'string', required: true, default: '售后技术顾问', description: '智能体名称' },
          { name: 'category', type: 'string', required: false, default: '通用智能', description: '业务分类' },
          { name: 'description', type: 'string', required: false, default: '为客户提供快速售后诊断与排错指南', description: '简介' },
          { name: 'systemPrompt', type: 'string', required: false, default: '你是一名资深技术支持专家，请用专业而亲切的口吻回答问题。', description: '系统提示词' },
          { name: 'modelName', type: 'string', required: false, default: 'deepseek-flash', description: '指定模型；不填时跟随模型网关的默认通道' },
          { name: 'temperature', type: 'number', required: false, default: '0.7', description: '采样温度 (0~2)' },
          { name: 'memoryTurns', type: 'integer', required: false, default: '0', description: MEMORY_TURNS_DESC },
          { name: 'thinkingMode', type: 'string', required: false, default: 'OFF', description: THINKING_MODE_DESC },
          { name: 'knowledgeBaseIds', type: 'array[string]', required: false, default: '[]', description: '要绑定的知识库 ID，需要对这些知识库有使用权限' }
        ],
        exampleBody: body({
          name: '售后技术顾问',
          category: '产品支持',
          description: '为客户提供快速售后诊断与排错指南',
          systemPrompt: '你是一名资深技术支持专家，请用专业而亲切的口吻回答问题。',
          temperature: 0.7,
          memoryTurns: 3,
          thinkingMode: 'OFF'
        }),
        exampleResponse: ok({ ...AGENT_SAMPLE, memoryTurns: 3, thinkingMode: 'OFF', knowledgeBaseIds: [] }, '创建成功')
      },
      {
        id: 'agents-update',
        name: '修改智能体配置',
        method: 'PUT',
        path: '/agents/{id}',
        scope: 'agents:write',
        description: '只更新传入的字段，未传的保持不变。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', description: '智能体 ID' }
        ],
        bodyFields: [
          { name: 'name', type: 'string', required: false, default: '售后技术顾问（新版）', description: '名称' },
          { name: 'description', type: 'string', required: false, default: '优化了诊断流程', description: '简介' },
          { name: 'systemPrompt', type: 'string', required: false, default: '', description: '系统提示词（修改会记录一个提示词版本）' },
          { name: 'temperature', type: 'number', required: false, default: '0.5', description: '采样温度 (0~2)' },
          { name: 'memoryTurns', type: 'integer', required: false, default: '0', description: MEMORY_TURNS_DESC },
          { name: 'thinkingMode', type: 'string', required: false, default: 'OFF', description: THINKING_MODE_DESC }
        ],
        exampleBody: body({
          name: '售后技术顾问（新版）',
          temperature: 0.5,
          memoryTurns: 0
        }),
        exampleResponse: ok({ ...AGENT_SAMPLE, name: '售后技术顾问（新版）' }, '更新成功')
      },
      {
        id: 'agents-delete',
        name: '删除智能体',
        method: 'DELETE',
        path: '/agents/{id}',
        scope: 'agents:write',
        description: '永久删除智能体。删除前请确认没有终端仍在调用它。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', description: '智能体 ID' }
        ],
        exampleResponse: ok({ id: 'agent-2e839a1c' }, '删除成功')
      },
      {
        id: 'agents-publish',
        name: '发布智能体上线',
        method: 'POST',
        path: '/agents/{id}/publish',
        scope: 'agents:write',
        description: '状态改为 RUNNING，允许被对话接口调用。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', description: '智能体 ID' }
        ],
        exampleResponse: ok({ ...AGENT_SAMPLE, status: 'RUNNING' }, '状态已变更为 RUNNING')
      },
      {
        id: 'agents-pause',
        name: '停用智能体',
        method: 'POST',
        path: '/agents/{id}/pause',
        scope: 'agents:write',
        description: '状态改为 DISABLED，对话接口调用会返回 agent_not_running。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', description: '智能体 ID' }
        ],
        exampleResponse: ok({ ...AGENT_SAMPLE, status: 'DISABLED' }, '状态已变更为 DISABLED')
      },
      {
        id: 'agents-get-kb',
        name: '查询智能体绑定的知识库',
        method: 'GET',
        path: '/agents/{id}/knowledge-bases',
        scope: 'agents:read',
        description: '返回智能体当前绑定的知识库。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', description: '智能体 ID' }
        ],
        exampleResponse: ok([
          { id: 'kb-7f3a91c2', name: '广告机产品手册', avatar: '📚', provider: 'SPRING_AI', documentCount: 6 }
        ])
      },
      {
        id: 'agents-bind-kb',
        name: '设置智能体绑定的知识库',
        method: 'PUT',
        path: '/agents/{id}/knowledge-bases',
        scope: 'agents:bind_kb',
        description: '用传入的列表整体替换智能体绑定的知识库，传空数组即解绑全部。同一智能体只能绑定同一来源（自建或 Dify）的知识库，混合绑定返回 400 mixed_knowledge_sources。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', description: '智能体 ID' }
        ],
        bodyFields: [
          { name: 'knowledge_base_ids', type: 'array[string]', required: true, default: '["kb-7f3a91c2"]', description: '知识库 ID 列表' }
        ],
        exampleBody: body({ knowledge_base_ids: ['kb-7f3a91c2'] }),
        exampleResponse: ok({ knowledge_base_ids: ['kb-7f3a91c2'] }, '知识库绑定更新成功')
      }
    ]
  },
  {
    id: 'kb',
    name: '私有知识库与 RAG (Knowledge)',
    icon: 'fa-solid fa-book-bookmark',
    iconColor: '#34d399',
    endpoints: [
      {
        id: 'kb-list',
        name: '查询知识库列表',
        method: 'GET',
        path: '/knowledge-bases',
        scope: 'kb:read',
        description: '返回凭证所属开发者可见的知识库（最多 1000 个）。不分页。',
        exampleResponse: ok([KB_SAMPLE])
      },
      {
        id: 'kb-get',
        name: '获取知识库详情',
        method: 'GET',
        path: '/knowledge-bases/{id}',
        scope: 'kb:read',
        description: '获取知识库配置与统计（文档数、字数、FAQ 数等）。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        exampleResponse: ok(KB_SAMPLE)
      },
      {
        id: 'kb-create',
        name: '创建知识库',
        method: 'POST',
        path: '/knowledge-bases',
        scope: 'kb:write',
        description: '通用知识库（SPRING_AI）统一使用模型网关中生效的向量模型；Dify 知识库需要先在模型网关接入 Dify 并测试通过。',
        bodyFields: [
          { name: 'name', type: 'string', required: true, default: '广告机产品手册', description: '知识库名称' },
          { name: 'description', type: 'string', required: false, default: '安装、发布节目、常见故障排查', description: '简介' },
          { name: 'provider', type: 'string', required: false, default: 'SPRING_AI', description: 'SPRING_AI（自建，默认）或 DIFY' },
          { name: 'searchMethod', type: 'string', required: false, default: 'hybrid_search', description: '检索方式：hybrid_search（混合，默认）、semantic_search（向量）、full_text_search（关键词）' },
          { name: 'topK', type: 'integer', required: false, default: '3', description: '每次召回的切片数' },
          { name: 'scoreThreshold', type: 'number', required: false, default: '0.5', description: '相似度阈值 (0~1)' }
        ],
        exampleBody: body({
          name: '广告机产品手册',
          description: '安装、发布节目、常见故障排查',
          provider: 'SPRING_AI'
        }),
        exampleResponse: ok({ ...KB_SAMPLE, documentCount: 0, wordCount: 0, faqCount: 0 }, '创建成功')
      },
      {
        id: 'kb-update',
        name: '修改知识库配置',
        method: 'PUT',
        path: '/knowledge-bases/{id}',
        scope: 'kb:write',
        description: '只更新传入的字段。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'name', type: 'string', required: false, default: '广告机产品手册（2026 版）', description: '名称' },
          { name: 'description', type: 'string', required: false, default: '', description: '简介' },
          { name: 'enabled', type: 'boolean', required: false, default: 'true', description: '是否启用' },
          { name: 'searchMethod', type: 'string', required: false, default: 'hybrid_search', description: '检索方式' },
          { name: 'topK', type: 'integer', required: false, default: '3', description: '召回切片数' },
          { name: 'scoreThreshold', type: 'number', required: false, default: '0.5', description: '相似度阈值 (0~1)' },
          { name: 'vectorWeight', type: 'number', required: false, default: '0.5', description: '混合检索中向量得分权重' },
          { name: 'keywordWeight', type: 'number', required: false, default: '0.5', description: '混合检索中关键词得分权重' }
        ],
        exampleBody: body({ name: '广告机产品手册（2026 版）', topK: 4 }),
        exampleResponse: ok({ ...KB_SAMPLE, name: '广告机产品手册（2026 版）', topK: 4 }, '更新成功')
      },
      {
        id: 'kb-delete',
        name: '删除知识库',
        method: 'DELETE',
        path: '/knowledge-bases/{id}',
        scope: 'kb:write',
        description: '删除知识库及其文档、切片和 FAQ。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        exampleResponse: ok({ id: 'kb-7f3a91c2' }, '删除成功')
      },
      {
        id: 'kb-upload-doc',
        name: '上传文档 (Multipart)',
        method: 'POST',
        path: '/knowledge-bases/{id}/documents',
        scope: 'kb:write',
        isMultipart: true,
        description: '上传一个文件，平台自动解析、切片并向量化。单个文件不超过 50 MB（Dify 知识库 15 MB）；支持 PDF、DOCX、XLSX、XLS、CSV、HTML、HTM、TXT、MD、MDX、MARKDOWN、VTT、PROPERTIES。扫描版 PDF 需要在模型网关配置 OCR。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'file', type: 'file', required: true, default: '', description: '文档文件（表单字段名 file）' }
        ],
        exampleResponse: ok([
          { id: 'doc-3c9e17ab', name: '广告机使用手册.pdf', wordCount: 39658, indexingStatus: 'completed' }
        ], '上传成功')
      },
      {
        id: 'kb-list-docs',
        name: '查询知识库文档',
        method: 'GET',
        path: '/knowledge-bases/{id}/documents',
        scope: 'kb:read',
        description: '分页查询知识库中的文档及索引状态。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        queryParams: [
          { name: 'page', type: 'integer', required: false, default: '1', description: '页码' },
          { name: 'size', type: 'integer', required: false, default: '20', description: '每页条数，最多 100' }
        ],
        exampleResponse: ok({
          total: 1,
          page: 1,
          size: 20,
          records: [{ id: 'doc-3c9e17ab', name: '广告机使用手册.pdf', wordCount: 39658, indexingStatus: 'completed' }]
        })
      },
      {
        id: 'kb-delete-doc',
        name: '删除文档',
        method: 'DELETE',
        path: '/knowledge-bases/{id}/documents/{docId}',
        scope: 'kb:write',
        description: '删除文档及其切片。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' },
          { name: 'docId', type: 'string', required: true, default: 'doc-3c9e17ab', description: '文档 ID' }
        ],
        exampleResponse: ok({ doc_id: 'doc-3c9e17ab' }, '文档删除成功')
      },
      {
        id: 'kb-retrieve',
        name: '检索召回测试',
        method: 'POST',
        path: '/knowledge-bases/{id}/retrieve',
        scope: 'kb:read',
        description: '用一个问题检索知识库，返回召回的切片及得分，用于验证知识库效果。检索方式与阈值使用知识库自身的配置。传 with_figures=true 时（图文关联知识库）data 改为对象：chunks 为切片数组；attachments 为按对话回答规则整次会带的图（最多 3 张，字段同对话接口的 attachments）；chunk_attachments 为每个切片自己关联的图（切片 ID → 图片数组）。不传 with_figures 时返回切片数组，和以前一样。图片地址带签名、和凭证绑定，默认 12 小时有效。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'query', type: 'string', required: true, default: '广告机怎么发布节目？', description: '检索问题' },
          { name: 'top_k', type: 'integer', required: false, default: '3', description: '返回的切片数' },
          { name: 'with_figures', type: 'boolean', required: false, default: 'false', description: '同时返回图文知识库的参考图片（也兼容 withFigures）' }
        ],
        exampleBody: body({ query: '广告机怎么发布节目？', top_k: 3 }),
        responseFields: [
          { name: 'data[]（不带 with_figures）', type: 'array[object]', description: '召回的切片，按得分从高到低' },
          { name: 'data.chunks[]（带 with_figures）', type: 'array[object]', description: '召回的切片，字段同下' },
          { name: '…chunkId', type: 'string', description: '切片 ID' },
          { name: '…documentId', type: 'string', description: '所属文档 ID' },
          { name: '…sourceName', type: 'string', description: '来源文档名' },
          { name: '…pageNumber', type: 'integer | null', description: '页码（有时才返回）' },
          { name: '…content', type: 'string', description: '切片正文' },
          { name: '…score', type: 'number', description: '最终得分（0～1）' },
          { name: '…vectorScore / keywordScore', type: 'number', description: '向量、关键词各自的得分' },
          { name: '…matchType', type: 'string', description: 'VECTOR、KEYWORD 或 HYBRID' },
          { name: 'data.attachments[]', type: 'array[object]', description: '图文知识库的参考图片，带 with_figures 时才有：按对话回答规则整次会带的图，最多 3 张；纯文字知识库为空数组' },
          { name: 'data.attachments[].type', type: 'string', description: '固定为 KNOWLEDGE_FIGURE' },
          { name: 'data.attachments[].figure_id', type: 'string', description: '图片 ID；重新取图后同一处图片 ID 不变' },
          { name: 'data.attachments[].document_name', type: 'string', description: '图片所在的文档名' },
          { name: 'data.attachments[].page_number', type: 'integer | null', description: '所在页（PDF 页码、PPTX 幻灯片序号），Word 等没有页码时为 null' },
          { name: 'data.attachments[].section_title', type: 'string | null', description: '所在章节（最近两级标题）' },
          { name: 'data.attachments[].caption', type: 'string | null', description: '图注，如「图 3-2 节目发布界面」，没有时为 null' },
          { name: 'data.attachments[].relation_type', type: 'string', description: '图片怎么关联到这段资料：CAPTION 图注、POSITION 按位置、MANUAL 人工、OCR / VLM 按图里文字比对、IMAGE_VECTOR 按画面找到（知识库开了以图检索）' },
          { name: 'data.attachments[].url', type: 'string', description: '原图完整地址，带签名、和本次凭证绑定，默认 12 小时有效，凭证吊销后失效；可直接用 img 显示' },
          { name: 'data.attachments[].thumbnail_url', type: 'string', description: '缩略图地址（最长边 360 像素），规则同 url' },
          { name: 'data.chunk_attachments', type: 'object', description: '带 with_figures 时才有：切片 ID → 这个切片自己关联的图片数组（字段同 attachments），没有图的切片不出现' }
        ],
        exampleResponse: ok([
          {
            chunkId: 'chk-91a0',
            documentId: 'doc-3c9e17ab',
            sourceName: '广告机使用手册.pdf',
            pageNumber: 12,
            content: '选择节目后进入日程安排页：先设定开始与结束时间……',
            score: 0.86,
            vectorScore: 0.82,
            keywordScore: 0.64,
            matchType: 'HYBRID'
          }
        ])
      },
      {
        id: 'kb-figure-search',
        name: '以图检索',
        method: 'POST',
        path: '/knowledge-bases/{id}/figures/search',
        scope: 'kb:read',
        description: '按画面内容找图：传一句话（query）找相关的图，或传一张图（image）找相似的图，两个都传时按图片找。知识库要是图文关联模式，并在「图文设置」里打开「以图检索」；平台要设置图片向量模型。返回最像的几张，按相似度从高到低，passed 表示达到知识库设置的相似度门槛（对话回答只会带达到门槛的图）。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'query', type: 'string', required: false, default: '电源接线示意图', description: '要找的图的描述；和 image 至少传一个' },
          { name: 'image', type: 'string', required: false, default: '', description: '图片的 base64，或 data:image/png;base64,... 形式，10 MB 以内' },
          { name: 'top_k', type: 'integer', required: false, default: '5', description: '返回几张，1～20' }
        ],
        exampleBody: body({ query: '电源接线示意图', top_k: 5 }),
        responseFields: [
          { name: 'data[]', type: 'array[object]', description: '找到的图，按相似度从高到低；图片字段和对话接口的 attachments 一样' },
          { name: 'data[].figure_id', type: 'string', description: '图片 ID' },
          { name: 'data[].score', type: 'number', description: '相似度（-1～1，越大越像）' },
          { name: 'data[].passed', type: 'boolean', description: '是否达到知识库的相似度门槛' },
          { name: 'data[].document_name', type: 'string', description: '图片所在的文档名' },
          { name: 'data[].page_number', type: 'integer | null', description: '所在页，没有页码时为 null' },
          { name: 'data[].caption', type: 'string | null', description: '图注' },
          { name: 'data[].relation_type', type: 'string', description: '固定为 IMAGE_VECTOR（按画面找到）' },
          { name: 'data[].url', type: 'string', description: '原图地址，带签名、和本次凭证绑定，默认 12 小时有效' },
          { name: 'data[].thumbnail_url', type: 'string', description: '缩略图地址，规则同 url' }
        ],
        exampleResponse: ok([
          {
            type: 'KNOWLEDGE_FIGURE',
            figure_id: 'fig-2b81c0',
            document_name: '广告机使用手册.pdf',
            page_number: 8,
            caption: '图 2-3 电源接线',
            relation_type: 'IMAGE_VECTOR',
            url: 'https://agent.example.com/figures/fig-2b81c0?exp=…&k=…&sig=…',
            thumbnail_url: 'https://agent.example.com/figures/fig-2b81c0/thumb?exp=…&k=…&sig=…',
            score: 0.52,
            passed: true
          }
        ])
      },
      {
        id: 'kb-list-faqs',
        name: '查询问答对 (FAQ)',
        method: 'GET',
        path: '/knowledge-bases/{id}/faqs',
        scope: 'kb:read',
        description: '分页查询或搜索知识库中的问答对。带 keyword 时按相关度排序（综合搜索时问题命中的排前，问题与关键词完全相同的排最前），不带时按创建时间倒序。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        queryParams: [
          { name: 'keyword', type: 'string', required: false, default: '', description: '关键词，多个词用空格隔开、需同时包含；不区分大小写和全角半角' },
          { name: 'scope', type: 'string', required: false, default: 'all', description: 'all：问题和答案都搜（默认）；question：只搜问题；answer：只搜答案' },
          { name: 'category', type: 'string', required: false, default: '', description: '只看某个分类' },
          { name: 'page', type: 'integer', required: false, default: '1', description: '页码' },
          { name: 'size', type: 'integer', required: false, default: '20', description: '每页条数' }
        ],
        exampleResponse: ok({
          total: 1,
          page: 1,
          size: 20,
          records: [{ id: 'faq-5d21', question: '开机黑屏怎么办？', answer: '请先检查电源适配器……', category: '故障排查', enabled: true }]
        })
      },
      {
        id: 'kb-add-faq',
        name: '录入问答对 (FAQ)',
        method: 'POST',
        path: '/knowledge-bases/{id}/faqs',
        scope: 'kb:write',
        description: '录入固定问题的标准答案，比上传文档命中更准。要同时上传本地图片或视频时，同一地址改用 multipart：表单字段 question、answer、category、image_urls / video_urls（可重复）和 file（可重复，最多 12 个），文件和链接合计图片 ≤ 9、视频 ≤ 3，超出、格式不支持或超大小时整条不创建（400 media_limit_reached / unsupported_media_type），文件也不保存。在线调试只演示 JSON，multipart 示例见接入指南第 7 节。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'question', type: 'string', required: true, default: '开机黑屏怎么办？', description: '标准问题' },
          { name: 'answer', type: 'string', required: true, default: '请先检查电源适配器是否接好，再长按电源键 3 秒重启。', description: '标准答案' },
          { name: 'category', type: 'string', required: false, default: '故障排查', description: '分类（默认「通用问答」）' },
          { name: 'image_urls', type: 'array[string]', required: false, default: '[]', description: '答案附图，最多 9 张。可填平台上传的 /uploads/... 地址或外部 http(s):// 链接（也兼容 imageUrls）。本地文件建议录入后用「上传附件并关联 FAQ」' },
          { name: 'video_urls', type: 'array[string]', required: false, default: '[]', description: '答案视频，最多 3 个，地址规则同 image_urls（也兼容 videoUrls）。带图或视频时类型自动标为 MIXED' }
        ],
        exampleBody: body({
          question: '开机黑屏怎么办？',
          answer: '请先检查电源适配器是否接好，再长按电源键 3 秒重启。',
          category: '故障排查',
          image_urls: ['/uploads/knowledge/img_1793600000000_a1b2c3d4.png']
        }),
        exampleResponse: ok({ id: 'faq-5d21', question: '开机黑屏怎么办？', answer: '请先检查电源适配器是否接好，再长按电源键 3 秒重启。', category: '故障排查', contentType: 'MIXED', imageUrls: '["/uploads/knowledge/img_1793600000000_a1b2c3d4.png"]', videoUrls: null, enabled: true }, '创建问答成功')
      },
      {
        id: 'kb-batch-faqs',
        name: '批量录入问答对 (FAQ)',
        method: 'POST',
        path: '/knowledge-bases/{id}/faqs/batch',
        scope: 'kb:write',
        description: '一次录入多条问答对，单次最多 100 条，超过返回 400 too_many_faqs。每条字段与「录入问答对」相同，可带 image_urls / video_urls。每条单独保存，某条失败不影响其他条目；HTTP 200 时看 data.failed 与 results 中每条的 success、action、code、error。按问题查重（规则同页面导入：去掉首尾空白、连续空白算一个空格、不区分大小写和全角半角），on_duplicate 决定已有相同问题时的处理：SKIP（默认）跳过并返回已有 faq_id，超时或失败后整批重提也不会重复；OVERWRITE 用本条替换答案、分类、图片和视频；ADD 不查重。同一请求里问题重复时，SKIP / OVERWRITE 只处理第一条，其余标为 duplicate_in_request。每条录入时同步建索引，index_status 为 FAILED 表示已保存但建索引失败，可在页面重试；100 条可能需要几十秒，客户端超时请设长一些。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'faqs', type: 'array[object]', required: true, default: '[]', description: '问答对数组（也兼容 items），每项含 question、answer，可选 category、image_urls、video_urls' },
          { name: 'on_duplicate', type: 'string', required: false, default: 'SKIP', description: '知识库已有相同问题时：SKIP 跳过（默认）、OVERWRITE 覆盖答案分类图片视频、ADD 不查重直接新增（也兼容 onDuplicate）' }
        ],
        exampleBody: body({
          on_duplicate: 'SKIP',
          faqs: [
            { question: '开机黑屏怎么办？', answer: '请先检查电源适配器是否接好，再长按电源键 3 秒重启。', category: '故障排查' },
            { question: '怎么连接 Wi-Fi？', answer: '进入设置 > 网络，选择 Wi-Fi 并输入密码。', category: '网络', image_urls: ['https://cdn.example.com/wifi.png'] }
          ]
        }),
        exampleResponse: ok({
          on_duplicate: 'SKIP',
          total: 2,
          created: 1,
          updated: 0,
          skipped: 1,
          failed: 0,
          results: [
            { index: 0, question: '开机黑屏怎么办？', success: true, action: 'skipped', faq_id: 'faq-5d21' },
            { index: 1, question: '怎么连接 Wi-Fi？', success: true, action: 'created', faq_id: 'faq-5d22', index_status: 'INDEXED' }
          ]
        }, '批量录入成功')
      },
      {
        id: 'kb-upload-faq-media',
        name: '上传附件并关联 FAQ (Multipart)',
        method: 'POST',
        path: '/knowledge-bases/{id}/faqs/{faqId}/media',
        scope: 'kb:write',
        isMultipart: true,
        description: '上传图片或视频，直接追加到这条 FAQ，不需要再调修改接口。表单字段 file 可重复，一次最多 12 个文件（在线调试一次传 1 个）。按扩展名识别：图片 PNG、JPG、JPEG、GIF、WEBP、SVG，单张不超过 10 MB；视频 MP4、WEBM、MOV，单个不超过 500 MB。每条 FAQ 最多 9 张图片、3 个视频，已有附件（含外部链接）算在内，图片视频分开算。按顺序处理，名额用完后的文件不保存，标为关联失败 media_limit_reached；至少成功 1 个返回 200，全部失败返回 400（名额已满时 code 为 media_limit_reached）。FAQ 不存在返回 404 faq_not_found。删除或调整附件用「修改问答对」传完整的 image_urls / video_urls。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' },
          { name: 'faqId', type: 'string', required: true, default: 'faq-5d21', description: '要关联附件的问答对 ID' }
        ],
        bodyFields: [
          { name: 'file', type: 'file', required: true, default: '', description: '图片或视频文件，字段名 file，可重复传多个（也接受 files）' }
        ],
        exampleResponse: ok({
          faq_id: 'faq-5d21',
          attached: 1,
          failed: 1,
          image_count: 9,
          video_count: 0,
          image_remaining: 0,
          video_remaining: 3,
          results: [
            { index: 0, filename: 'wifi.png', type: 'image', success: true, url: '/uploads/knowledge/img_1793600000000_a1b2c3d4.png' },
            { index: 1, filename: 'router.jpg', type: 'image', success: false, code: 'media_limit_reached', error: '关联失败：该 FAQ 的图片已达上限 9 个' }
          ]
        }, '已关联 1 个附件，1 个失败')
      },
      {
        id: 'kb-update-faq',
        name: '修改问答对 (FAQ)',
        method: 'PUT',
        path: '/knowledge-bases/{id}/faqs/{faqId}',
        scope: 'kb:write',
        description: '只更新传入的字段；enabled=false 可临时停用该问答对。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' },
          { name: 'faqId', type: 'string', required: true, default: 'faq-5d21', description: '问答对 ID' }
        ],
        bodyFields: [
          { name: 'question', type: 'string', required: false, default: '', description: '标准问题' },
          { name: 'answer', type: 'string', required: false, default: '请检查电源适配器与电源线，仍不亮请联系售后。', description: '标准答案' },
          { name: 'category', type: 'string', required: false, default: '', description: '分类' },
          { name: 'image_urls', type: 'array[string]', required: false, default: '', description: '传入即整体替换附图（最多 9 张），传 [] 清空；不传则保持原样（也兼容 imageUrls）' },
          { name: 'video_urls', type: 'array[string]', required: false, default: '', description: '传入即整体替换视频（最多 3 个），传 [] 清空；不传则保持原样（也兼容 videoUrls）' },
          { name: 'enabled', type: 'boolean', required: false, default: 'true', description: '是否启用' }
        ],
        exampleBody: body({ answer: '请检查电源适配器与电源线，仍不亮请联系售后。' }),
        exampleResponse: ok({ id: 'faq-5d21', question: '开机黑屏怎么办？', answer: '请检查电源适配器与电源线，仍不亮请联系售后。', category: '故障排查', enabled: true }, '更新问答成功')
      },
      {
        id: 'kb-delete-faq',
        name: '删除问答对 (FAQ)',
        method: 'DELETE',
        path: '/knowledge-bases/{id}/faqs/{faqId}',
        scope: 'kb:write',
        description: '删除问答对。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' },
          { name: 'faqId', type: 'string', required: true, default: 'faq-5d21', description: '问答对 ID' }
        ],
        exampleResponse: ok({ faq_id: 'faq-5d21' }, '删除问答成功')
      },
      {
        id: 'kb-image-list',
        name: '查询图片库',
        method: 'GET',
        path: '/knowledge-bases/{id}/image-items',
        scope: 'kb:read',
        description: '图文关联知识库里直接上传的图片（每张图是一条独立知识）。summary 为全部图片的统计；searchable 表示检索内容已建好。图片地址带签名、和凭证绑定，默认 12 小时有效。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        queryParams: [
          { name: 'keyword', type: 'string', required: false, default: '', description: '按文件名、说明、描述、图中文字搜索' },
          { name: 'status', type: 'string', required: false, default: '', description: '空为全部；PENDING 识别中、FAILED 识别失败、NO_RESULT 没有可检索内容、DISABLED 已停用' },
          { name: 'page', type: 'integer', required: false, default: '1', description: '页码' },
          { name: 'size', type: 'integer', required: false, default: '24', description: '每页条数，最多 100' }
        ],
        responseFields: [
          { name: 'data.total', type: 'integer', description: '符合条件的图片数' },
          { name: 'data.items[].id', type: 'string', description: '图片 ID，修改、删除时用' },
          { name: 'data.items[].name', type: 'string', description: '上传时的文件名' },
          { name: 'data.items[].caption', type: 'string | null', description: '人工说明，会和图中文字一起交给回答模型' },
          { name: 'data.items[].description', type: 'string | null', description: '描述（模型生成或人工写），只帮助检索，不交给回答模型' },
          { name: 'data.items[].descriptionEdited', type: 'boolean', description: '描述人工改过；重新识别不会覆盖' },
          { name: 'data.items[].recognizedText', type: 'string | null', description: '识别出的图中原样文字' },
          { name: 'data.items[].recognitionStatus', type: 'string', description: 'NONE 未识别、PENDING 识别中、TEXT 已识别、NO_TEXT 图中无文字、FAILED 识别失败' },
          { name: 'data.items[].errorMessage', type: 'string | null', description: '识别失败的原因' },
          { name: 'data.items[].searchable', type: 'boolean', description: '检索内容已建好、能被搜到' },
          { name: 'data.items[].hasContent', type: 'boolean', description: '有说明、图中文字或描述其中之一；都没有时搜不到' },
          { name: 'data.items[].enabled', type: 'boolean', description: '是否启用' },
          { name: 'data.items[].width / height / sizeBytes', type: 'integer', description: '宽、高（像素）和文件大小（字节）' },
          { name: 'data.items[].url / thumbnailUrl', type: 'string', description: '原图、缩略图完整地址，带签名、和凭证绑定，默认 12 小时有效' },
          { name: 'data.summary', type: 'object', description: '全部图片的统计：total、pending 识别中、failed 失败、noResult 没有可检索内容、disabled 已停用' }
        ],
        exampleResponse: ok({ total: 1, page: 1, size: 24, items: [{"id": "fig-7c2e91a04b3d5f6e8a10", "documentId": "doc-5e1a2b3c4d5e6f708192", "name": "B1层导视图.png", "caption": "万象城 B1 层导视图，含停车场入口和电梯位置", "description": "商场楼层平面导视图……", "descriptionEdited": false, "recognizedText": "B1 停车场 电梯 洗手间", "recognitionStatus": "TEXT", "recognizer": "VLM", "recognizerModel": "qwen3-vl-plus", "errorMessage": null, "searchable": true, "hasContent": true, "enabled": true, "width": 1600, "height": 1200, "sizeBytes": 482113, "createdAt": "2026-12-28T10:20:00", "url": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10?exp=1793643200&k=key-1a2b&sig=...", "thumbnailUrl": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10/thumb?exp=1793643200&k=key-1a2b&sig=..."}], summary: { total: 1, pending: 0, failed: 0, noResult: 0, disabled: 0 } })
      },
      {
        id: 'kb-image-upload',
        name: '上传图片到图片库 (Multipart)',
        method: 'POST',
        path: '/knowledge-bases/{id}/image-items',
        scope: 'kb:write',
        isMultipart: true,
        description: '知识库要是自研知识库且已切到图文关联。表单字段 files 可重复，一次最多 20 张，单张 10 MB，支持 PNG、JPG、GIF、BMP、WEBP，宽高不小于 24 像素；同一知识库里内容相同的图不重复收。captions 可重复，按顺序对应每张图的说明（可不传）。有识别模型时上传后在后台识别，没有时只按说明检索。不合格的图写在 rejected 里，不影响其他图。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'files', type: 'file', required: true, default: '', description: '图片文件，字段名 files，可重复' },
          { name: 'captions', type: 'string', required: false, default: '', description: '说明，可重复，和 files 按顺序对应' }
        ],
        responseFields: [
          { name: 'data.created[]', type: 'array[object]', description: '上传成功的图：id、name' },
          { name: 'data.rejected[]', type: 'array[object]', description: '没收下的图：name、reason（格式不支持、超过大小、太小、重复等）' },
          { name: 'data.recognizing', type: 'integer', description: '已排队在后台识别的张数' },
          { name: 'data.recognizerAvailable', type: 'boolean', description: '有没有可用的识别模型；没有时只按说明检索' }
        ],
        exampleResponse: ok({ created: [{ id: 'fig-7c2e91a04b3d5f6e8a10', name: 'B1层导视图.png' }], rejected: [{ name: 'logo.png', reason: '知识库里已经有这张图片' }], recognizing: 1, recognizerAvailable: true }, '图片已上传')
      },
      {
        id: 'kb-image-update',
        name: '修改图片库的图',
        method: 'PUT',
        path: '/knowledge-bases/{id}/image-items/{figureId}',
        scope: 'kb:write',
        description: '只改传入的字段。description 传空字符串表示清空并恢复由识别模型生成；人工改过的描述不会被重新识别覆盖。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' },
          { name: 'figureId', type: 'string', required: true, default: 'fig-7c2e91a04b3d5f6e8a10', description: '图片 ID' }
        ],
        bodyFields: [
          { name: 'caption', type: 'string', required: false, default: '万象城 B1 层导视图', description: '说明（最多 500 字），会和图中文字一起交给回答模型' },
          { name: 'description', type: 'string', required: false, default: '', description: '描述（最多 2000 字），只用来帮助检索，不交给回答模型' },
          { name: 'enabled', type: 'boolean', required: false, default: 'true', description: '启用或停用' }
        ],
        exampleBody: body({ caption: '万象城 B1 层导视图，含停车场入口和电梯位置' }),
        exampleResponse: ok({"id": "fig-7c2e91a04b3d5f6e8a10", "documentId": "doc-5e1a2b3c4d5e6f708192", "name": "B1层导视图.png", "caption": "万象城 B1 层导视图，含停车场入口和电梯位置", "description": "商场楼层平面导视图……", "descriptionEdited": false, "recognizedText": "B1 停车场 电梯 洗手间", "recognitionStatus": "TEXT", "recognizer": "VLM", "recognizerModel": "qwen3-vl-plus", "errorMessage": null, "searchable": true, "hasContent": true, "enabled": true, "width": 1600, "height": 1200, "sizeBytes": 482113, "createdAt": "2026-12-28T10:20:00", "url": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10?exp=1793643200&k=key-1a2b&sig=...", "thumbnailUrl": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10/thumb?exp=1793643200&k=key-1a2b&sig=..."}, '已保存')
      },
      {
        id: 'kb-image-batch',
        name: '批量修改图片库',
        method: 'POST',
        path: '/knowledge-bases/{id}/image-items/batch',
        scope: 'kb:write',
        description: '一次最多 200 张。enabled 一起启停；caption 配合 caption_mode 改说明：REPLACE 换成这句（默认）、PREFIX 加在前面、APPEND 加在后面、CLEAR 清空。两样都不传返回 400。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' }
        ],
        bodyFields: [
          { name: 'ids', type: 'array[string]', required: true, default: '["fig-7c2e91a04b3d5f6e8a10"]', description: '图片 ID 列表' },
          { name: 'enabled', type: 'boolean', required: false, default: '', description: '启用或停用' },
          { name: 'caption', type: 'string', required: false, default: '万象城', description: '说明文字' },
          { name: 'caption_mode', type: 'string', required: false, default: 'PREFIX', description: 'REPLACE / PREFIX / APPEND / CLEAR（也兼容 captionMode）' }
        ],
        exampleBody: body({ ids: ['fig-7c2e91a04b3d5f6e8a10'], caption: '万象城', caption_mode: 'PREFIX' }),
        exampleResponse: ok({ changed: 1 }, '已修改')
      },
      {
        id: 'kb-image-delete',
        name: '删除图片库的图',
        method: 'DELETE',
        path: '/knowledge-bases/{id}/image-items/{figureId}',
        scope: 'kb:write',
        description: '连同说明、识别结果、检索内容和文件一起删除，不能恢复。批量删除用 POST /knowledge-bases/{id}/image-items/delete，body 为 {"ids": [...]}，先检查全部 ID，要么全删要么都不删。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', description: '知识库 ID' },
          { name: 'figureId', type: 'string', required: true, default: 'fig-7c2e91a04b3d5f6e8a10', description: '图片 ID' }
        ],
        exampleResponse: ok({ deleted: 1 }, '已删除')
      }
    ]
  },
  {
    id: 'conversations',
    name: '会话与历史消息 (Conversations)',
    icon: 'fa-solid fa-clock-rotate-left',
    iconColor: '#fbbf24',
    endpoints: [
      {
        id: 'conv-list',
        name: '查询会话列表',
        method: 'GET',
        path: '/conversations',
        scope: 'conversations:read',
        description: '查询凭证范围内智能体的会话，可按智能体和终端用户筛选。不分页。',
        queryParams: [
          { name: 'agent_id', type: 'string', required: false, default: '', description: '按智能体 ID 筛选' },
          { name: 'end_user', type: 'string', required: false, default: '', description: '按终端用户（对话时传的 user）筛选' }
        ],
        exampleResponse: ok([
          {
            id: 'conv-5f0c2a9e81d34b7a',
            agentId: 'agent-2e839a1c',
            title: '广告机怎么发布节目？',
            account: 'device-SN001',
            messageCount: 4,
            lastModel: 'deepseek-flash',
            totalTokens: 2480,
            createdAt: '2026-11-02T10:20:00',
            updatedAt: '2026-11-02T10:21:30'
          }
        ])
      },
      {
        id: 'conv-messages',
        name: '获取会话消息',
        method: 'GET',
        path: '/conversations/{id}/messages',
        scope: 'conversations:read',
        description: '按时间正序返回会话中的全部消息。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', description: '会话 ID' }
        ],
        exampleResponse: ok([
          { id: 'm-01', conversationId: 'conv-5f0c2a9e81d34b7a', role: 'user', content: '广告机怎么发布节目？', createdAt: '2026-11-02T10:20:00' },
          { id: 'm-02', conversationId: 'conv-5f0c2a9e81d34b7a', role: 'assistant', content: '发布节目分三步……', model: 'deepseek-flash', latencyMs: 1520, tokensUsed: 1230, createdAt: '2026-11-02T10:20:01' }
        ])
      },
      {
        id: 'conv-delete',
        name: '删除会话',
        method: 'DELETE',
        path: '/conversations/{id}',
        scope: 'chat 或 conversations:read',
        description: '删除会话及其全部消息。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', description: '会话 ID' }
        ],
        exampleResponse: ok({ id: 'conv-5f0c2a9e81d34b7a' }, '会话已删除')
      }
    ]
  },
  {
    id: 'usage',
    name: '用量统计与审计 (Usage)',
    icon: 'fa-solid fa-chart-pie',
    iconColor: '#22d3ee',
    endpoints: [
      {
        id: 'usage-summary',
        name: '查询用量概览',
        method: 'GET',
        path: '/usage/summary',
        scope: 'usage:read',
        description: '指定日期范围内凭证所属开发者的调用量、对话数、Token 消耗、拦截与错误数汇总。',
        queryParams: [
          { name: 'from', type: 'string', required: false, default: '2026-10-01', description: '起始日期 (YYYY-MM-DD)' },
          { name: 'to', type: 'string', required: false, default: '2026-10-31', description: '截止日期 (YYYY-MM-DD)' }
        ],
        exampleResponse: ok({
          calls: 1420,
          chatCalls: 980,
          messages: 1960,
          promptTokens: 284000,
          completionTokens: 142500,
          denied: 12,
          errors: 2,
          latencySumMs: 512000,
          from: '2026-10-01',
          to: '2026-10-31'
        })
      },
      {
        id: 'usage-daily',
        name: '按日用量明细',
        method: 'GET',
        path: '/usage/daily',
        scope: 'usage:read',
        description: '按日期、智能体、凭证、终端细分的日级用量。',
        queryParams: [
          { name: 'from', type: 'string', required: false, default: '2026-10-25', description: '起始日期 (YYYY-MM-DD)' },
          { name: 'to', type: 'string', required: false, default: '2026-10-31', description: '截止日期 (YYYY-MM-DD)' }
        ],
        exampleResponse: ok([
          {
            statDate: '2026-10-31',
            agentId: 'agent-2e839a1c',
            apiKeyId: 'oak-1f2e3d4c5b6a7980',
            clientCredentialId: 'cli-01',
            calls: 120,
            chatCalls: 100,
            messages: 200,
            promptTokens: 25000,
            completionTokens: 14000,
            denied: 1,
            errors: 0,
            latencySumMs: 42000
          }
        ])
      },
      {
        id: 'audit-events',
        name: '查询安全审计事件',
        method: 'GET',
        path: '/audit/events',
        scope: 'usage:read',
        description: '查询凭证所属开发者的安全审计事件，可按结果筛选。',
        queryParams: [
          { name: 'from', type: 'string', required: false, default: '', description: '起始日期 (YYYY-MM-DD)' },
          { name: 'to', type: 'string', required: false, default: '', description: '截止日期 (YYYY-MM-DD)' },
          { name: 'result', type: 'string', required: false, default: '', description: '结果筛选，如 SUCCESS、DENIED、BLOCKED' }
        ],
        exampleResponse: ok([
          {
            id: 'ev_887711',
            occurredAt: '2026-10-31T14:32:10',
            action: 'chat.denied',
            result: 'DENIED',
            reasonCode: 'agent_out_of_scope',
            resourceType: 'AGENT',
            resourceId: 'agent-2e839a1c'
          }
        ])
      }
    ]
  },
  {
    id: 'account',
    name: '账号与外部身份 (Account)',
    icon: 'fa-solid fa-link',
    iconColor: '#f43f5e',
    endpoints: [
      {
        id: 'account-info',
        name: '查询凭证所属账号',
        method: 'GET',
        path: '/account',
        scope: 'account:read',
        description: '返回凭证所属开发者的账号信息及已绑定的外部身份。',
        exampleResponse: ok({
          id: 'u-developer',
          username: 'developer',
          nickname: '开发者',
          role: 'DEVELOPER',
          status: 'ACTIVE',
          identities: []
        })
      },
      {
        id: 'account-identities',
        name: '查询已绑定的外部身份',
        method: 'GET',
        path: '/account/identities',
        scope: 'account:read',
        description: '按绑定时间倒序返回外部身份。',
        exampleResponse: ok([
          { id: 'eid-01', providerCode: 'iot_platform', externalId: 'ext_user_88992', displayName: '物联网网关-终端操作员', bindSource: 'INBOUND_API', status: 'ACTIVE', boundAt: '2026-10-31T09:00:00' }
        ])
      },
      {
        id: 'account-bind',
        name: '绑定外部身份',
        method: 'POST',
        path: '/account/identities',
        scope: 'account:write',
        description: '把外部系统的用户标识绑定到凭证所属开发者账号。同一外部身份只能绑定一次，重复绑定返回 409 identity_conflict。',
        bodyFields: [
          { name: 'provider_code', type: 'string', required: true, default: 'iot_platform', description: '外部系统编码' },
          { name: 'external_id', type: 'string', required: true, default: 'ext_user_88992', description: '外部系统中的用户唯一标识' },
          { name: 'display_name', type: 'string', required: false, default: '物联网网关-终端操作员', description: '显示名称，不填时使用 external_id' }
        ],
        exampleBody: body({
          provider_code: 'iot_platform',
          external_id: 'ext_user_88992',
          display_name: '物联网网关-终端操作员'
        }),
        exampleResponse: ok({ id: 'eid-01', providerCode: 'iot_platform', externalId: 'ext_user_88992', displayName: '物联网网关-终端操作员', bindSource: 'INBOUND_API', status: 'ACTIVE' }, '绑定成功')
      },
      {
        id: 'account-unbind',
        name: '解绑外部身份',
        method: 'DELETE',
        path: '/account/identities/{id}',
        scope: 'account:write',
        description: '解绑一个外部身份，只能解绑自己账号下的。',
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'eid-01', description: '外部身份记录 ID（绑定接口返回的 id）' }
        ],
        exampleResponse: ok({ id: 'eid-01' }, '解绑成功')
      },
      {
        id: 'account-webhook',
        name: '外部身份同步回调（预留）',
        method: 'POST',
        path: '/webhooks/identity/{providerCode}',
        scope: '任意有效凭证',
        description: '预留接口：目前只回执，不做任何处理。',
        pathParams: [
          { name: 'providerCode', type: 'string', required: true, default: 'iot_platform', description: '外部系统编码' }
        ],
        exampleBody: body({ event: 'user.updated', external_id: 'ext_user_88992' }),
        exampleResponse: ok({ provider: 'iot_platform', status: 'PROCESSED' }, 'Webhook received')
      }
    ]
  }
]

export const ALL_ENDPOINTS = OPEN_API_GROUPS.flatMap(g => g.endpoints)
