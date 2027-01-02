import { t } from '../i18n'
// 开放接口 /open/v1 文档目录：「接入文档」页与在线调试共用。字段、参数与示例须与后端控制器保持一致。

// 统一响应结构：{ success, message, data }
const ok = (data, message = t('m3140')) => JSON.stringify({ success: true, message, data }, null, 2)
const body = (obj) => JSON.stringify(obj, null, 2)

const MEMORY_TURNS_DESC = t('m3141')

const THINKING_MODE_DESC = t('m3142')

const AGENT_SAMPLE = {
  id: 'agent-2e839a1c',
  get name() { return t('m3143') },
  avatar: '🤖',
  category: '产品支持',
  get description() { return t('m3145') },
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
  get name() { return t('m3146') },
  get description() { return t('m3147') },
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
    get name() { return t('m3148') },
    icon: 'fa-regular fa-comments',
    iconColor: '#60a5fa',
    endpoints: [
      {
        id: 'chat-messages',
        get name() { return t('m3149') },
        method: 'POST',
        path: '/chat-messages',
        scope: 'chat',
        get description() { return t('m3150') },
        bodyFields: [
          { name: 'agent_id', type: 'string', required: false, default: 'agent-2e839a1c', get description() { return t('m3151') } },
          { name: 'message', type: 'string', required: true, get default() { return t('m3152') }, get description() { return t('m3153') } },
          { name: 'response_mode', type: 'string', required: false, default: 'blocking', get description() { return t('m3154') } },
          { name: 'conversation_id', type: 'string', required: false, default: '', get description() { return t('m3155') } },
          { name: 'user', type: 'string', required: false, default: 'device-SN001', get description() { return t('m3156') } },
          { name: 'inputs', type: 'object', required: false, default: '{}', get description() { return t('m3157') } },
          { name: 'knowledge_base_ids', type: 'array[string]', required: false, get default() { return t('m0099') }, get description() { return t('m3158') } },
          { name: 'system_prompt', type: 'string', required: false, get default() { return t('m0102') }, get description() { return t('m3159') } },
          { name: 'prompt_mode', type: 'string', required: false, default: 'replace', get description() { return t('m3160') } }
        ],
        exampleBody: body({
          agent_id: 'agent-2e839a1c',
          get message() { return t('m3152') },
          response_mode: 'blocking',
          conversation_id: '',
          user: 'device-SN001',
          inputs: { get store_name() { return t('m3161') } },
          knowledge_base_ids: ['kb-7f3a91c2'],
          get system_prompt() { return t('m3162') },
          prompt_mode: 'replace'
        }),
        responseFields: [
          { name: 'data.conversation_id', type: 'string', get description() { return t('m3163') } },
          { name: 'data.message_id', type: 'string', get description() { return t('m3164') } },
          { name: 'data.reply', type: 'string', get description() { return t('m3165') } },
          { name: 'data.images', type: 'array[string]', get description() { return t('m3166') } },
          { name: 'data.videos', type: 'array[string]', get description() { return t('m3167') } },
          { name: 'data.attachments[]', type: 'array[object]', get description() { return t('m3168') } },
          { name: 'data.attachments[].type', type: 'string', get description() { return t('m3169') } },
          { name: 'data.attachments[].figure_id', type: 'string', get description() { return t('m3170') } },
          { name: 'data.attachments[].document_name', type: 'string', get description() { return t('m3171') } },
          { name: 'data.attachments[].page_number', type: 'integer | null', get description() { return t('m3172') } },
          { name: 'data.attachments[].section_title', type: 'string | null', get description() { return t('m3173') } },
          { name: 'data.attachments[].caption', type: 'string | null', get description() { return t('m3174') } },
          { name: 'data.attachments[].relation_type', type: 'string', get description() { return t('m3175') } },
          { name: 'data.attachments[].url', type: 'string', get description() { return t('m3176') } },
          { name: 'data.attachments[].thumbnail_url', type: 'string', get description() { return t('m3177') } },
          { name: 'data.navigation', type: 'object', get description() { return t('m3178') } },
          { name: 'data.model', type: 'string', get description() { return t('m3179') } },
          { name: 'data.tool_called', type: 'string | null', get description() { return t('m3180') } },
          { name: 'data.answer_source', type: 'string', get description() { return t('m3181') } },
          { name: 'data.faq_id', type: 'string', get description() { return t('m3182') } },
          { name: 'data.web_searched', type: 'boolean', get description() { return t('m3183') } },
          { name: 'data.web_search_count', type: 'integer', get description() { return t('m3184') } },
          { name: 'data.web_search_limited', type: 'string', get description() { return t('m3185') } },
          { name: 'data.tokens_used', type: 'integer', get description() { return t('m3186') } },
          { name: 'data.latency_ms', type: 'integer', get description() { return t('m3187') } },
          { name: 'data.created_at', type: 'integer', get description() { return t('m3188') } },
          { name: 'data.request_id', type: 'string', get description() { return t('m3189') } }
        ],
        exampleResponse: ok({
          conversation_id: 'conv-5f0c2a9e81d34b7a',
          message_id: 'msg-1a2b3c4d',
          get reply() { return t('m3190') },
          images: ['https://ai.example.com/uploads/knowledge/img_1793600000000_a1b2c3d4.png'],
          videos: ['https://ai.example.com/uploads/knowledge/vid_1793600000000_e5f6a7b8.mp4'],
          attachments: [
            {
              type: 'KNOWLEDGE_FIGURE',
              figure_id: 'fig-3f9a2c7d1e8b4a6c5d0e',
              get document_name() { return t('m3191') },
              page_number: 18,
              get section_title() { return t('m3192') },
              get caption() { return t('m3193') },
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
        get name() { return t('m3194') },
        method: 'POST',
        path: '/chat-messages/{taskId}/stop',
        scope: 'chat',
        get description() { return t('m3195') },
        pathParams: [
          { name: 'taskId', type: 'string', required: true, default: 'msg-1a2b3c4d', get description() { return t('m3196') } }
        ],
        exampleResponse: JSON.stringify({ success: false, get message() { return t('m3197') }, data: { code: 'not_supported' } }, null, 2)
      },
      {
        id: 'status',
        get name() { return t('m3198') },
        method: 'GET',
        path: '/status',
        get scope() { return t('m3199') },
        get description() { return t('m3200') },
        exampleResponse: ok({ version: 'open-v1', status: 'RUNNING', timestamp: 1793600000000 })
      }
    ]
  },
  {
    id: 'workflows',
    get name() { return t('m3201') },
    icon: 'fa-solid fa-diagram-project',
    iconColor: '#34d399',
    endpoints: [
      {
        id: 'workflow-run',
        get name() { return t('m3202') },
        method: 'POST',
        path: '/workflows/{id}/messages',
        scope: 'workflows:run',
        get description() { return t('m3203') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3204') } }
        ],
        bodyFields: [
          { name: 'message', type: 'string', required: true, get default() { return t('m3205') }, get description() { return t('m3206') } },
          { name: 'inputs', type: 'object', required: false, default: '{}', get description() { return t('m3207') } },
          { name: 'response_mode', type: 'string', required: false, default: 'blocking', get description() { return t('m3154') } },
          { name: 'conversation_id', type: 'string', required: false, default: '', get description() { return t('m3208') } },
          { name: 'user', type: 'string', required: false, default: 'device-SN001', get description() { return t('m3209') } }
        ],
        exampleBody: body({ get message() { return t('m3205') }, inputs: {}, response_mode: 'blocking', user: 'device-SN001' }),
        responseFields: [
          { name: 'data.conversation_id', type: 'string', get description() { return t('m3210') } },
          { name: 'data.reply', type: 'string', get description() { return t('m3165') } },
          { name: 'data.images / data.videos', type: 'array[string]', get description() { return t('m3211') } },
          { name: 'data.attachments[]', type: 'array[object]', get description() { return t('m3212') } },
          { name: 'data.navigation', type: 'object', get description() { return t('m3213') } },
          { name: 'data.workflow_version', type: 'integer', get description() { return t('m3214') } },
          { name: 'data.tokens_used', type: 'integer', get description() { return t('m3215') } },
          { name: 'data.latency_ms', type: 'integer', get description() { return t('m3187') } }
        ],
        exampleResponse: ok({ conversation_id: 'conv-5f0c2a9e81d34b7a', message_id: 'msg-1a2b3c4d', get reply() { return t('m3216') }, images: [], videos: [], answer_source: 'workflow', workflow_version: 2, tokens_used: 620, latency_ms: 1800 }, 'success')
      },
      {
        id: 'workflow-info',
        get name() { return t('m3217') },
        method: 'GET',
        path: '/workflows/{id}',
        scope: 'workflows:run',
        get description() { return t('m3218') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } }
        ],
        exampleResponse: ok({ id: 'wf-1a2b', get name() { return t('m3220') }, description: null, online: true, version: 2, inputs: [] })
      },
      {
        id: 'workflow-conversations',
        get name() { return t('m3221') },
        method: 'GET',
        path: '/workflows/{id}/conversations',
        scope: 'conversations:read',
        get description() { return t('m3222') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } }
        ],
        queryParams: [
          { name: 'user', type: 'string', required: false, default: '', get description() { return t('m3223') } }
        ],
        exampleResponse: ok([{ id: 'conv-5f0c2a9e81d34b7a', get title() { return t('m3205') }, message_count: 2, updated_at: '2026-12-30T10:20:00' }])
      },
      {
        id: 'workflow-messages',
        get name() { return t('m3224') },
        method: 'GET',
        path: '/workflows/{id}/conversations/{conversationId}/messages',
        scope: 'conversations:read',
        get description() { return t('m3225') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } },
          { name: 'conversationId', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', get description() { return t('m3210') } }
        ],
        exampleResponse: ok([{ role: 'user', get content() { return t('m3205') }, created_at: '2026-12-30T10:20:00' }])
      },
      {
        id: 'workflow-conversation-delete',
        get name() { return t('m3226') },
        method: 'DELETE',
        path: '/workflows/{id}/conversations/{conversationId}',
        scope: 'workflows:run',
        get description() { return t('m3227') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } },
          { name: 'conversationId', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', get description() { return t('m3210') } }
        ],
        exampleResponse: ok({ id: 'conv-5f0c2a9e81d34b7a' }, t('m3228'))
      },
      {
        id: 'workflow-feedback',
        get name() { return t('m3229') },
        method: 'POST',
        path: '/workflows/{id}/messages/{messageId}/feedback',
        scope: 'workflows:run',
        get description() { return t('m3230') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } },
          { name: 'messageId', type: 'string', required: true, default: '', get description() { return t('m3231') } }
        ],
        bodySchema: [
          { name: 'rating', type: 'string', required: false, default: 'down', get description() { return t('m3232') } },
          { name: 'comment', type: 'string', required: false, get default() { return t('m3233') }, get description() { return t('m3234') } },
          { name: 'user', type: 'string', required: false, default: 'u-001', get description() { return t('m3235') } }
        ],
        exampleBody: { rating: 'down', get comment() { return t('m3233') }, user: 'u-001' },
        exampleResponse: ok({ message_id: 'msg-0f3a9c2b7d1e4a5f8c90' })
      },
      {
        id: 'workflow-run',
        get name() { return t('m3236') },
        method: 'POST',
        path: '/workflows/{id}/runs',
        scope: 'workflows:run',
        get description() { return t('m3237') },
        pathParams: [{ name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } }],
        bodySchema: [
          { name: 'message', type: 'string', required: false, get default() { return t('m3238') }, get description() { return t('m3239') } },
          { name: 'inputs', type: 'object', required: false, default: '{}', get description() { return t('m3240') } },
          { name: 'response_mode', type: 'string', required: false, default: 'blocking', description: 'blocking / async' }
        ],
        exampleBody: { get message() { return t('m3238') }, inputs: {}, response_mode: 'blocking' },
        exampleResponse: ok({ id: 'task-9f2c', source: 'api', status: 'DONE', get reply() { return t('m3241') }, tokens: 120, durationMs: 1800 })
      },
      {
        id: 'workflow-run-get',
        get name() { return t('m3242') },
        method: 'GET',
        path: '/workflows/{id}/runs/{runId}',
        scope: 'workflows:run',
        get description() { return t('m3243') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } },
          { name: 'runId', type: 'string', required: true, default: '', get description() { return t('m3244') } }
        ],
        exampleResponse: ok({ id: 'task-9f2c', status: 'DONE', get reply() { return t('m3241') } })
      },
      {
        id: 'workflow-batch',
        get name() { return t('m3245') },
        method: 'POST',
        path: '/workflows/{id}/runs/batch',
        scope: 'workflows:run',
        get description() { return t('m3246') },
        pathParams: [{ name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } }],
        bodySchema: [{ name: 'items', type: 'array', required: true, default: '[]', get description() { return t('m3247') } }],
        exampleBody: { items: [{ get message() { return t('m3248') } }, { get message() { return t('m3249') } }] },
        exampleResponse: ok({ batch_id: 'batch-77ad' })
      },
      {
        id: 'workflow-batch-get',
        get name() { return t('m3250') },
        method: 'GET',
        path: '/workflows/{id}/runs/batch/{batchId}',
        scope: 'workflows:run',
        get description() { return t('m3251') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: '', get description() { return t('m3219') } },
          { name: 'batchId', type: 'string', required: true, default: '', get description() { return t('m3252') } }
        ],
        exampleResponse: ok({ items: [{ id: 'task-1', status: 'DONE', get reply() { return t('m3253') } }] })
      }
    ]
  },
  {
    id: 'agents',
    get name() { return t('m3254') },
    icon: 'fa-solid fa-robot',
    iconColor: '#c084fc',
    endpoints: [
      {
        id: 'agents-list',
        get name() { return t('m3255') },
        method: 'GET',
        path: '/agents',
        scope: 'agents:read',
        get description() { return t('m3256') },
        exampleResponse: ok([AGENT_SAMPLE])
      },
      {
        id: 'agents-get',
        get name() { return t('m3257') },
        method: 'GET',
        path: '/agents/{id}',
        scope: 'agents:read',
        get description() { return t('m3258') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', get description() { return t('m3259') } }
        ],
        exampleResponse: ok(AGENT_SAMPLE)
      },
      {
        id: 'agents-create',
        get name() { return t('m3260') },
        method: 'POST',
        path: '/agents',
        scope: 'agents:write',
        get description() { return t('m3261') },
        bodyFields: [
          { name: 'name', type: 'string', required: true, get default() { return t('m3143') }, get description() { return t('m3262') } },
          { name: 'category', type: 'string', required: false, get default() { return t('m0474') }, get description() { return t('m0490') } },
          { name: 'description', type: 'string', required: false, get default() { return t('m3145') }, get description() { return t('m3263') } },
          { name: 'systemPrompt', type: 'string', required: false, get default() { return t('m3264') }, get description() { return t('m0492') } },
          { name: 'modelName', type: 'string', required: false, default: 'deepseek-flash', get description() { return t('m3265') } },
          { name: 'temperature', type: 'number', required: false, default: '0.7', get description() { return t('m3266') } },
          { name: 'memoryTurns', type: 'integer', required: false, default: '0', description: MEMORY_TURNS_DESC },
          { name: 'thinkingMode', type: 'string', required: false, default: 'OFF', description: THINKING_MODE_DESC },
          { name: 'knowledgeBaseIds', type: 'array[string]', required: false, default: '[]', get description() { return t('m3267') } }
        ],
        exampleBody: body({
          get name() { return t('m3143') },
          category: '产品支持',
          get description() { return t('m3145') },
          get systemPrompt() { return t('m3264') },
          temperature: 0.7,
          memoryTurns: 3,
          thinkingMode: 'OFF'
        }),
        exampleResponse: ok({ ...AGENT_SAMPLE, memoryTurns: 3, thinkingMode: 'OFF', knowledgeBaseIds: [] }, t('m3268'))
      },
      {
        id: 'agents-update',
        get name() { return t('m3269') },
        method: 'PUT',
        path: '/agents/{id}',
        scope: 'agents:write',
        get description() { return t('m3270') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', get description() { return t('m3259') } }
        ],
        bodyFields: [
          { name: 'name', type: 'string', required: false, get default() { return t('m3271') }, get description() { return t('m0042') } },
          { name: 'description', type: 'string', required: false, get default() { return t('m3272') }, get description() { return t('m3263') } },
          { name: 'systemPrompt', type: 'string', required: false, default: '', get description() { return t('m3273') } },
          { name: 'temperature', type: 'number', required: false, default: '0.5', get description() { return t('m3266') } },
          { name: 'memoryTurns', type: 'integer', required: false, default: '0', description: MEMORY_TURNS_DESC },
          { name: 'thinkingMode', type: 'string', required: false, default: 'OFF', description: THINKING_MODE_DESC }
        ],
        exampleBody: body({
          get name() { return t('m3271') },
          temperature: 0.5,
          memoryTurns: 0
        }),
        exampleResponse: ok({ ...AGENT_SAMPLE, get name() { return t('m3271') } }, t('m3274'))
      },
      {
        id: 'agents-delete',
        get name() { return t('m3275') },
        method: 'DELETE',
        path: '/agents/{id}',
        scope: 'agents:write',
        get description() { return t('m3276') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', get description() { return t('m3259') } }
        ],
        exampleResponse: ok({ id: 'agent-2e839a1c' }, t('m3277'))
      },
      {
        id: 'agents-publish',
        get name() { return t('m3278') },
        method: 'POST',
        path: '/agents/{id}/publish',
        scope: 'agents:write',
        get description() { return t('m3279') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', get description() { return t('m3259') } }
        ],
        exampleResponse: ok({ ...AGENT_SAMPLE, status: 'RUNNING' }, t('m3280'))
      },
      {
        id: 'agents-pause',
        get name() { return t('m3281') },
        method: 'POST',
        path: '/agents/{id}/pause',
        scope: 'agents:write',
        get description() { return t('m3282') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', get description() { return t('m3259') } }
        ],
        exampleResponse: ok({ ...AGENT_SAMPLE, status: 'DISABLED' }, t('m3283'))
      },
      {
        id: 'agents-get-kb',
        get name() { return t('m3284') },
        method: 'GET',
        path: '/agents/{id}/knowledge-bases',
        scope: 'agents:read',
        get description() { return t('m3285') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', get description() { return t('m3259') } }
        ],
        exampleResponse: ok([
          { id: 'kb-7f3a91c2', get name() { return t('m3146') }, avatar: '📚', provider: 'SPRING_AI', documentCount: 6 }
        ])
      },
      {
        id: 'agents-bind-kb',
        get name() { return t('m3286') },
        method: 'PUT',
        path: '/agents/{id}/knowledge-bases',
        scope: 'agents:bind_kb',
        get description() { return t('m3287') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'agent-2e839a1c', get description() { return t('m3259') } }
        ],
        bodyFields: [
          { name: 'knowledge_base_ids', type: 'array[string]', required: true, default: '["kb-7f3a91c2"]', get description() { return t('m3288') } }
        ],
        exampleBody: body({ knowledge_base_ids: ['kb-7f3a91c2'] }),
        exampleResponse: ok({ knowledge_base_ids: ['kb-7f3a91c2'] }, t('m3289'))
      }
    ]
  },
  {
    id: 'kb',
    get name() { return t('m3290') },
    icon: 'fa-solid fa-book-bookmark',
    iconColor: '#34d399',
    endpoints: [
      {
        id: 'kb-list',
        get name() { return t('m3291') },
        method: 'GET',
        path: '/knowledge-bases',
        scope: 'kb:read',
        get description() { return t('m3292') },
        exampleResponse: ok([KB_SAMPLE])
      },
      {
        id: 'kb-get',
        get name() { return t('m3293') },
        method: 'GET',
        path: '/knowledge-bases/{id}',
        scope: 'kb:read',
        get description() { return t('m3294') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        exampleResponse: ok(KB_SAMPLE)
      },
      {
        id: 'kb-create',
        get name() { return t('m3296') },
        method: 'POST',
        path: '/knowledge-bases',
        scope: 'kb:write',
        get description() { return t('m3297') },
        bodyFields: [
          { name: 'name', type: 'string', required: true, get default() { return t('m3146') }, get description() { return t('m0882') } },
          { name: 'description', type: 'string', required: false, get default() { return t('m3147') }, get description() { return t('m3263') } },
          { name: 'provider', type: 'string', required: false, default: 'SPRING_AI', get description() { return t('m3298') } },
          { name: 'searchMethod', type: 'string', required: false, default: 'hybrid_search', get description() { return t('m3299') } },
          { name: 'topK', type: 'integer', required: false, default: '3', get description() { return t('m3300') } },
          { name: 'scoreThreshold', type: 'number', required: false, default: '0.5', get description() { return t('m3301') } }
        ],
        exampleBody: body({
          get name() { return t('m3146') },
          get description() { return t('m3147') },
          provider: 'SPRING_AI'
        }),
        exampleResponse: ok({ ...KB_SAMPLE, documentCount: 0, wordCount: 0, faqCount: 0 }, t('m3268'))
      },
      {
        id: 'kb-update',
        get name() { return t('m3302') },
        method: 'PUT',
        path: '/knowledge-bases/{id}',
        scope: 'kb:write',
        get description() { return t('m3303') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'name', type: 'string', required: false, get default() { return t('m3304') }, get description() { return t('m0042') } },
          { name: 'description', type: 'string', required: false, default: '', get description() { return t('m3263') } },
          { name: 'enabled', type: 'boolean', required: false, default: 'true', get description() { return t('m3305') } },
          { name: 'searchMethod', type: 'string', required: false, default: 'hybrid_search', get description() { return t('m0843') } },
          { name: 'topK', type: 'integer', required: false, default: '3', get description() { return t('m3306') } },
          { name: 'scoreThreshold', type: 'number', required: false, default: '0.5', get description() { return t('m3301') } },
          { name: 'vectorWeight', type: 'number', required: false, default: '0.5', get description() { return t('m3307') } },
          { name: 'keywordWeight', type: 'number', required: false, default: '0.5', get description() { return t('m3308') } }
        ],
        exampleBody: body({ get name() { return t('m3304') }, topK: 4 }),
        exampleResponse: ok({ ...KB_SAMPLE, get name() { return t('m3304') }, topK: 4 }, t('m3274'))
      },
      {
        id: 'kb-delete',
        get name() { return t('m1637') },
        method: 'DELETE',
        path: '/knowledge-bases/{id}',
        scope: 'kb:write',
        get description() { return t('m3309') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        exampleResponse: ok({ id: 'kb-7f3a91c2' }, t('m3277'))
      },
      {
        id: 'kb-upload-doc',
        get name() { return t('m3310') },
        method: 'POST',
        path: '/knowledge-bases/{id}/documents',
        scope: 'kb:write',
        isMultipart: true,
        get description() { return t('m3311') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'file', type: 'file', required: true, default: '', get description() { return t('m3312') } }
        ],
        exampleResponse: ok([
          { id: 'doc-3c9e17ab', get name() { return t('m3191') }, wordCount: 39658, indexingStatus: 'completed' }
        ], t('m3313'))
      },
      {
        id: 'kb-list-docs',
        get name() { return t('m3314') },
        method: 'GET',
        path: '/knowledge-bases/{id}/documents',
        scope: 'kb:read',
        get description() { return t('m3315') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        queryParams: [
          { name: 'page', type: 'integer', required: false, default: '1', get description() { return t('m0811') } },
          { name: 'size', type: 'integer', required: false, default: '20', get description() { return t('m3316') } }
        ],
        exampleResponse: ok({
          total: 1,
          page: 1,
          size: 20,
          records: [{ id: 'doc-3c9e17ab', get name() { return t('m3191') }, wordCount: 39658, indexingStatus: 'completed' }]
        })
      },
      {
        id: 'kb-delete-doc',
        get name() { return t('m1748') },
        method: 'DELETE',
        path: '/knowledge-bases/{id}/documents/{docId}',
        scope: 'kb:write',
        get description() { return t('m3317') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } },
          { name: 'docId', type: 'string', required: true, default: 'doc-3c9e17ab', get description() { return t('m2316') } }
        ],
        exampleResponse: ok({ doc_id: 'doc-3c9e17ab' }, t('m3318'))
      },
      {
        id: 'kb-retrieve',
        get name() { return t('m3319') },
        method: 'POST',
        path: '/knowledge-bases/{id}/retrieve',
        scope: 'kb:read',
        get description() { return t('m3320') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'query', type: 'string', required: true, get default() { return t('m3152') }, get description() { return t('m3321') } },
          { name: 'top_k', type: 'integer', required: false, default: '3', get description() { return t('m3322') } },
          { name: 'with_figures', type: 'boolean', required: false, default: 'false', get description() { return t('m3323') } }
        ],
        exampleBody: body({ get query() { return t('m3152') }, top_k: 3 }),
        responseFields: [
          { get name() { return t('m3324') }, type: 'array[object]', get description() { return t('m3325') } },
          { get name() { return t('m3326') }, type: 'array[object]', get description() { return t('m3327') } },
          { name: '…chunkId', type: 'string', get description() { return t('m3328') } },
          { name: '…documentId', type: 'string', get description() { return t('m3329') } },
          { name: '…sourceName', type: 'string', get description() { return t('m3330') } },
          { name: '…pageNumber', type: 'integer | null', get description() { return t('m3331') } },
          { name: '…content', type: 'string', get description() { return t('m3332') } },
          { name: '…score', type: 'number', get description() { return t('m3333') } },
          { name: '…vectorScore / keywordScore', type: 'number', get description() { return t('m3334') } },
          { name: '…matchType', type: 'string', get description() { return t('m3335') } },
          { name: 'data.attachments[]', type: 'array[object]', get description() { return t('m3336') } },
          { name: 'data.attachments[].type', type: 'string', get description() { return t('m3169') } },
          { name: 'data.attachments[].figure_id', type: 'string', get description() { return t('m3170') } },
          { name: 'data.attachments[].document_name', type: 'string', get description() { return t('m3171') } },
          { name: 'data.attachments[].page_number', type: 'integer | null', get description() { return t('m3172') } },
          { name: 'data.attachments[].section_title', type: 'string | null', get description() { return t('m3173') } },
          { name: 'data.attachments[].caption', type: 'string | null', get description() { return t('m3174') } },
          { name: 'data.attachments[].relation_type', type: 'string', get description() { return t('m3175') } },
          { name: 'data.attachments[].url', type: 'string', get description() { return t('m3176') } },
          { name: 'data.attachments[].thumbnail_url', type: 'string', get description() { return t('m3177') } },
          { name: 'data.chunk_attachments', type: 'object', get description() { return t('m3337') } }
        ],
        exampleResponse: ok([
          {
            chunkId: 'chk-91a0',
            documentId: 'doc-3c9e17ab',
            get sourceName() { return t('m3191') },
            pageNumber: 12,
            get content() { return t('m3338') },
            score: 0.86,
            vectorScore: 0.82,
            keywordScore: 0.64,
            matchType: 'HYBRID'
          }
        ])
      },
      {
        id: 'kb-figure-search',
        get name() { return t('m3339') },
        method: 'POST',
        path: '/knowledge-bases/{id}/figures/search',
        scope: 'kb:read',
        get description() { return t('m3340') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'query', type: 'string', required: false, get default() { return t('m3341') }, get description() { return t('m3342') } },
          { name: 'image', type: 'string', required: false, default: '', get description() { return t('m3343') } },
          { name: 'top_k', type: 'integer', required: false, default: '5', get description() { return t('m3344') } }
        ],
        exampleBody: body({ get query() { return t('m3341') }, top_k: 5 }),
        responseFields: [
          { name: 'data[]', type: 'array[object]', get description() { return t('m3345') } },
          { name: 'data[].figure_id', type: 'string', get description() { return t('m3346') } },
          { name: 'data[].score', type: 'number', get description() { return t('m3347') } },
          { name: 'data[].passed', type: 'boolean', get description() { return t('m3348') } },
          { name: 'data[].document_name', type: 'string', get description() { return t('m3171') } },
          { name: 'data[].page_number', type: 'integer | null', get description() { return t('m3349') } },
          { name: 'data[].caption', type: 'string | null', get description() { return t('m0833') } },
          { name: 'data[].relation_type', type: 'string', get description() { return t('m3350') } },
          { name: 'data[].url', type: 'string', get description() { return t('m3351') } },
          { name: 'data[].thumbnail_url', type: 'string', get description() { return t('m3352') } }
        ],
        exampleResponse: ok([
          {
            type: 'KNOWLEDGE_FIGURE',
            figure_id: 'fig-2b81c0',
            get document_name() { return t('m3191') },
            page_number: 8,
            get caption() { return t('m3353') },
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
        get name() { return t('m3354') },
        method: 'GET',
        path: '/knowledge-bases/{id}/faqs',
        scope: 'kb:read',
        get description() { return t('m3355') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        queryParams: [
          { name: 'keyword', type: 'string', required: false, default: '', get description() { return t('m3356') } },
          { name: 'scope', type: 'string', required: false, default: 'all', get description() { return t('m3357') } },
          { name: 'category', type: 'string', required: false, default: '', get description() { return t('m3358') } },
          { name: 'page', type: 'integer', required: false, default: '1', get description() { return t('m0811') } },
          { name: 'size', type: 'integer', required: false, default: '20', get description() { return t('m3359') } }
        ],
        exampleResponse: ok({
          total: 1,
          page: 1,
          size: 20,
          records: [{ id: 'faq-5d21', get question() { return t('m3360') }, get answer() { return t('m3361') }, category: '故障排查', enabled: true }]
        })
      },
      {
        id: 'kb-add-faq',
        get name() { return t('m3363') },
        method: 'POST',
        path: '/knowledge-bases/{id}/faqs',
        scope: 'kb:write',
        get description() { return t('m3364') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'question', type: 'string', required: true, get default() { return t('m3360') }, get description() { return t('m3365') } },
          { name: 'answer', type: 'string', required: true, get default() { return t('m3366') }, get description() { return t('m3367') } },
          { name: 'category', type: 'string', required: false, get default() { return t('m3362') }, get description() { return t('m3368') } },
          { name: 'image_urls', type: 'array[string]', required: false, default: '[]', get description() { return t('m3369') } },
          { name: 'video_urls', type: 'array[string]', required: false, default: '[]', get description() { return t('m3370') } }
        ],
        exampleBody: body({
          get question() { return t('m3360') },
          get answer() { return t('m3366') },
          category: '故障排查',
          image_urls: ['/uploads/knowledge/img_1793600000000_a1b2c3d4.png']
        }),
        exampleResponse: ok({ id: 'faq-5d21', get question() { return t('m3360') }, get answer() { return t('m3366') }, category: '故障排查', contentType: 'MIXED', imageUrls: '["/uploads/knowledge/img_1793600000000_a1b2c3d4.png"]', videoUrls: null, enabled: true }, t('m3371'))
      },
      {
        id: 'kb-batch-faqs',
        get name() { return t('m3372') },
        method: 'POST',
        path: '/knowledge-bases/{id}/faqs/batch',
        scope: 'kb:write',
        get description() { return t('m3373') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'faqs', type: 'array[object]', required: true, default: '[]', get description() { return t('m3374') } },
          { name: 'on_duplicate', type: 'string', required: false, default: 'SKIP', get description() { return t('m3375') } }
        ],
        exampleBody: body({
          on_duplicate: 'SKIP',
          faqs: [
            { get question() { return t('m3360') }, get answer() { return t('m3366') }, category: '故障排查' },
            { get question() { return t('m3376') }, get answer() { return t('m3377') }, category: '网络', image_urls: ['https://cdn.example.com/wifi.png'] }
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
            { index: 0, get question() { return t('m3360') }, success: true, action: 'skipped', faq_id: 'faq-5d21' },
            { index: 1, get question() { return t('m3376') }, success: true, action: 'created', faq_id: 'faq-5d22', index_status: 'INDEXED' }
          ]
        }, t('m3379'))
      },
      {
        id: 'kb-upload-faq-media',
        get name() { return t('m3380') },
        method: 'POST',
        path: '/knowledge-bases/{id}/faqs/{faqId}/media',
        scope: 'kb:write',
        isMultipart: true,
        get description() { return t('m3381') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } },
          { name: 'faqId', type: 'string', required: true, default: 'faq-5d21', get description() { return t('m3382') } }
        ],
        bodyFields: [
          { name: 'file', type: 'file', required: true, default: '', get description() { return t('m3383') } }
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
            { index: 1, filename: 'router.jpg', type: 'image', success: false, code: 'media_limit_reached', get error() { return t('m3384') } }
          ]
        }, t('m3385'))
      },
      {
        id: 'kb-update-faq',
        get name() { return t('m3386') },
        method: 'PUT',
        path: '/knowledge-bases/{id}/faqs/{faqId}',
        scope: 'kb:write',
        get description() { return t('m3387') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } },
          { name: 'faqId', type: 'string', required: true, default: 'faq-5d21', get description() { return t('m3388') } }
        ],
        bodyFields: [
          { name: 'question', type: 'string', required: false, default: '', get description() { return t('m3365') } },
          { name: 'answer', type: 'string', required: false, get default() { return t('m3389') }, get description() { return t('m3367') } },
          { name: 'category', type: 'string', required: false, default: '', get description() { return t('m0991') } },
          { name: 'image_urls', type: 'array[string]', required: false, default: '', get description() { return t('m3390') } },
          { name: 'video_urls', type: 'array[string]', required: false, default: '', get description() { return t('m3391') } },
          { name: 'enabled', type: 'boolean', required: false, default: 'true', get description() { return t('m3305') } }
        ],
        exampleBody: body({ get answer() { return t('m3389') } }),
        exampleResponse: ok({ id: 'faq-5d21', get question() { return t('m3360') }, get answer() { return t('m3389') }, category: '故障排查', enabled: true }, t('m3392'))
      },
      {
        id: 'kb-delete-faq',
        get name() { return t('m3393') },
        method: 'DELETE',
        path: '/knowledge-bases/{id}/faqs/{faqId}',
        scope: 'kb:write',
        get description() { return t('m3394') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } },
          { name: 'faqId', type: 'string', required: true, default: 'faq-5d21', get description() { return t('m3388') } }
        ],
        exampleResponse: ok({ faq_id: 'faq-5d21' }, t('m3395'))
      },
      {
        id: 'kb-image-list',
        get name() { return t('m3396') },
        method: 'GET',
        path: '/knowledge-bases/{id}/image-items',
        scope: 'kb:read',
        get description() { return t('m3397') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        queryParams: [
          { name: 'keyword', type: 'string', required: false, default: '', get description() { return t('m3398') } },
          { name: 'status', type: 'string', required: false, default: '', get description() { return t('m3399') } },
          { name: 'page', type: 'integer', required: false, default: '1', get description() { return t('m0811') } },
          { name: 'size', type: 'integer', required: false, default: '24', get description() { return t('m3316') } }
        ],
        responseFields: [
          { name: 'data.total', type: 'integer', get description() { return t('m3400') } },
          { name: 'data.items[].id', type: 'string', get description() { return t('m3401') } },
          { name: 'data.items[].name', type: 'string', get description() { return t('m3402') } },
          { name: 'data.items[].caption', type: 'string | null', get description() { return t('m3403') } },
          { name: 'data.items[].description', type: 'string | null', get description() { return t('m3404') } },
          { name: 'data.items[].descriptionEdited', type: 'boolean', get description() { return t('m3405') } },
          { name: 'data.items[].recognizedText', type: 'string | null', get description() { return t('m3406') } },
          { name: 'data.items[].recognitionStatus', type: 'string', get description() { return t('m3407') } },
          { name: 'data.items[].errorMessage', type: 'string | null', get description() { return t('m3408') } },
          { name: 'data.items[].searchable', type: 'boolean', get description() { return t('m3409') } },
          { name: 'data.items[].hasContent', type: 'boolean', get description() { return t('m3410') } },
          { name: 'data.items[].enabled', type: 'boolean', get description() { return t('m3305') } },
          { name: 'data.items[].width / height / sizeBytes', type: 'integer', get description() { return t('m3411') } },
          { name: 'data.items[].url / thumbnailUrl', type: 'string', get description() { return t('m3412') } },
          { name: 'data.summary', type: 'object', get description() { return t('m3413') } }
        ],
        exampleResponse: ok({ total: 1, page: 1, size: 24, items: [{"id": "fig-7c2e91a04b3d5f6e8a10", "documentId": "doc-5e1a2b3c4d5e6f708192", get "name"() { return t('m3414') }, get "caption"() { return t('m3415') }, get "description"() { return t('m3416') }, "descriptionEdited": false, get "recognizedText"() { return t('m3417') }, "recognitionStatus": "TEXT", "recognizer": "VLM", "recognizerModel": "qwen3-vl-plus", "errorMessage": null, "searchable": true, "hasContent": true, "enabled": true, "width": 1600, "height": 1200, "sizeBytes": 482113, "createdAt": "2026-12-28T10:20:00", "url": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10?exp=1793643200&k=key-1a2b&sig=...", "thumbnailUrl": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10/thumb?exp=1793643200&k=key-1a2b&sig=..."}], summary: { total: 1, pending: 0, failed: 0, noResult: 0, disabled: 0 } })
      },
      {
        id: 'kb-image-upload',
        get name() { return t('m3418') },
        method: 'POST',
        path: '/knowledge-bases/{id}/image-items',
        scope: 'kb:write',
        isMultipart: true,
        get description() { return t('m3419') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'files', type: 'file', required: true, default: '', get description() { return t('m3420') } },
          { name: 'captions', type: 'string', required: false, default: '', get description() { return t('m3421') } }
        ],
        responseFields: [
          { name: 'data.created[]', type: 'array[object]', get description() { return t('m3422') } },
          { name: 'data.rejected[]', type: 'array[object]', get description() { return t('m3423') } },
          { name: 'data.recognizing', type: 'integer', get description() { return t('m3424') } },
          { name: 'data.recognizerAvailable', type: 'boolean', get description() { return t('m3425') } }
        ],
        exampleResponse: ok({ created: [{ id: 'fig-7c2e91a04b3d5f6e8a10', get name() { return t('m3414') } }], rejected: [{ name: 'logo.png', get reason() { return t('m3426') } }], recognizing: 1, recognizerAvailable: true }, t('m3427'))
      },
      {
        id: 'kb-image-update',
        get name() { return t('m3428') },
        method: 'PUT',
        path: '/knowledge-bases/{id}/image-items/{figureId}',
        scope: 'kb:write',
        get description() { return t('m3429') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } },
          { name: 'figureId', type: 'string', required: true, default: 'fig-7c2e91a04b3d5f6e8a10', get description() { return t('m3346') } }
        ],
        bodyFields: [
          { name: 'caption', type: 'string', required: false, get default() { return t('m3430') }, get description() { return t('m3431') } },
          { name: 'description', type: 'string', required: false, default: '', get description() { return t('m3432') } },
          { name: 'enabled', type: 'boolean', required: false, default: 'true', get description() { return t('m3433') } }
        ],
        exampleBody: body({ get caption() { return t('m3415') } }),
        exampleResponse: ok({"id": "fig-7c2e91a04b3d5f6e8a10", "documentId": "doc-5e1a2b3c4d5e6f708192", get "name"() { return t('m3414') }, get "caption"() { return t('m3415') }, get "description"() { return t('m3416') }, "descriptionEdited": false, get "recognizedText"() { return t('m3417') }, "recognitionStatus": "TEXT", "recognizer": "VLM", "recognizerModel": "qwen3-vl-plus", "errorMessage": null, "searchable": true, "hasContent": true, "enabled": true, "width": 1600, "height": 1200, "sizeBytes": 482113, "createdAt": "2026-12-28T10:20:00", "url": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10?exp=1793643200&k=key-1a2b&sig=...", "thumbnailUrl": "https://ai.example.com/figures/fig-7c2e91a04b3d5f6e8a10/thumb?exp=1793643200&k=key-1a2b&sig=..."}, t('m1528'))
      },
      {
        id: 'kb-image-batch',
        get name() { return t('m3434') },
        method: 'POST',
        path: '/knowledge-bases/{id}/image-items/batch',
        scope: 'kb:write',
        get description() { return t('m3435') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } }
        ],
        bodyFields: [
          { name: 'ids', type: 'array[string]', required: true, default: '["fig-7c2e91a04b3d5f6e8a10"]', get description() { return t('m3436') } },
          { name: 'enabled', type: 'boolean', required: false, default: '', get description() { return t('m3433') } },
          { name: 'caption', type: 'string', required: false, get default() { return t('m3437') }, get description() { return t('m2790') } },
          { name: 'caption_mode', type: 'string', required: false, default: 'PREFIX', get description() { return t('m3438') } }
        ],
        exampleBody: body({ ids: ['fig-7c2e91a04b3d5f6e8a10'], get caption() { return t('m3437') }, caption_mode: 'PREFIX' }),
        exampleResponse: ok({ changed: 1 }, t('m3439'))
      },
      {
        id: 'kb-image-delete',
        get name() { return t('m3440') },
        method: 'DELETE',
        path: '/knowledge-bases/{id}/image-items/{figureId}',
        scope: 'kb:write',
        get description() { return t('m3441') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'kb-7f3a91c2', get description() { return t('m3295') } },
          { name: 'figureId', type: 'string', required: true, default: 'fig-7c2e91a04b3d5f6e8a10', get description() { return t('m3346') } }
        ],
        exampleResponse: ok({ deleted: 1 }, t('m2200'))
      }
    ]
  },
  {
    id: 'conversations',
    get name() { return t('m3442') },
    icon: 'fa-solid fa-clock-rotate-left',
    iconColor: '#fbbf24',
    endpoints: [
      {
        id: 'conv-list',
        get name() { return t('m3443') },
        method: 'GET',
        path: '/conversations',
        scope: 'conversations:read',
        get description() { return t('m3444') },
        queryParams: [
          { name: 'agent_id', type: 'string', required: false, default: '', get description() { return t('m3445') } },
          { name: 'end_user', type: 'string', required: false, default: '', get description() { return t('m3446') } }
        ],
        exampleResponse: ok([
          {
            id: 'conv-5f0c2a9e81d34b7a',
            agentId: 'agent-2e839a1c',
            get title() { return t('m3152') },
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
        get name() { return t('m3447') },
        method: 'GET',
        path: '/conversations/{id}/messages',
        scope: 'conversations:read',
        get description() { return t('m3448') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', get description() { return t('m3449') } }
        ],
        exampleResponse: ok([
          { id: 'm-01', conversationId: 'conv-5f0c2a9e81d34b7a', role: 'user', get content() { return t('m3152') }, createdAt: '2026-11-02T10:20:00' },
          { id: 'm-02', conversationId: 'conv-5f0c2a9e81d34b7a', role: 'assistant', get content() { return t('m3450') }, model: 'deepseek-flash', latencyMs: 1520, tokensUsed: 1230, createdAt: '2026-11-02T10:20:01' }
        ])
      },
      {
        id: 'conv-delete',
        get name() { return t('m3451') },
        method: 'DELETE',
        path: '/conversations/{id}',
        get scope() { return t('m3452') },
        get description() { return t('m3453') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'conv-5f0c2a9e81d34b7a', get description() { return t('m3449') } }
        ],
        exampleResponse: ok({ id: 'conv-5f0c2a9e81d34b7a' }, t('m3228'))
      }
    ]
  },
  {
    id: 'usage',
    get name() { return t('m3454') },
    icon: 'fa-solid fa-chart-pie',
    iconColor: '#22d3ee',
    endpoints: [
      {
        id: 'usage-summary',
        get name() { return t('m3455') },
        method: 'GET',
        path: '/usage/summary',
        scope: 'usage:read',
        get description() { return t('m3456') },
        queryParams: [
          { name: 'from', type: 'string', required: false, default: '2026-10-01', get description() { return t('m3457') } },
          { name: 'to', type: 'string', required: false, default: '2026-10-31', get description() { return t('m3458') } }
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
        get name() { return t('m3459') },
        method: 'GET',
        path: '/usage/daily',
        scope: 'usage:read',
        get description() { return t('m3460') },
        queryParams: [
          { name: 'from', type: 'string', required: false, default: '2026-10-25', get description() { return t('m3457') } },
          { name: 'to', type: 'string', required: false, default: '2026-10-31', get description() { return t('m3458') } }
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
        get name() { return t('m3461') },
        method: 'GET',
        path: '/audit/events',
        scope: 'usage:read',
        get description() { return t('m3462') },
        queryParams: [
          { name: 'from', type: 'string', required: false, default: '', get description() { return t('m3457') } },
          { name: 'to', type: 'string', required: false, default: '', get description() { return t('m3458') } },
          { name: 'result', type: 'string', required: false, default: '', get description() { return t('m3463') } }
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
    get name() { return t('m3464') },
    icon: 'fa-solid fa-link',
    iconColor: '#f43f5e',
    endpoints: [
      {
        id: 'account-info',
        get name() { return t('m3465') },
        method: 'GET',
        path: '/account',
        scope: 'account:read',
        get description() { return t('m3466') },
        exampleResponse: ok({
          id: 'u-developer',
          username: 'developer',
          get nickname() { return t('m0754') },
          role: 'DEVELOPER',
          status: 'ACTIVE',
          identities: []
        })
      },
      {
        id: 'account-identities',
        get name() { return t('m3467') },
        method: 'GET',
        path: '/account/identities',
        scope: 'account:read',
        get description() { return t('m3468') },
        exampleResponse: ok([
          { id: 'eid-01', providerCode: 'iot_platform', externalId: 'ext_user_88992', get displayName() { return t('m3469') }, bindSource: 'INBOUND_API', status: 'ACTIVE', boundAt: '2026-10-31T09:00:00' }
        ])
      },
      {
        id: 'account-bind',
        get name() { return t('m3470') },
        method: 'POST',
        path: '/account/identities',
        scope: 'account:write',
        get description() { return t('m3471') },
        bodyFields: [
          { name: 'provider_code', type: 'string', required: true, default: 'iot_platform', get description() { return t('m3472') } },
          { name: 'external_id', type: 'string', required: true, default: 'ext_user_88992', get description() { return t('m3473') } },
          { name: 'display_name', type: 'string', required: false, get default() { return t('m3469') }, get description() { return t('m3474') } }
        ],
        exampleBody: body({
          provider_code: 'iot_platform',
          external_id: 'ext_user_88992',
          get display_name() { return t('m3469') }
        }),
        exampleResponse: ok({ id: 'eid-01', providerCode: 'iot_platform', externalId: 'ext_user_88992', get displayName() { return t('m3469') }, bindSource: 'INBOUND_API', status: 'ACTIVE' }, t('m3475'))
      },
      {
        id: 'account-unbind',
        get name() { return t('m3476') },
        method: 'DELETE',
        path: '/account/identities/{id}',
        scope: 'account:write',
        get description() { return t('m3477') },
        pathParams: [
          { name: 'id', type: 'string', required: true, default: 'eid-01', get description() { return t('m3478') } }
        ],
        exampleResponse: ok({ id: 'eid-01' }, t('m3479'))
      },
      {
        id: 'account-webhook',
        get name() { return t('m3480') },
        method: 'POST',
        path: '/webhooks/identity/{providerCode}',
        get scope() { return t('m3199') },
        get description() { return t('m3481') },
        pathParams: [
          { name: 'providerCode', type: 'string', required: true, default: 'iot_platform', get description() { return t('m3472') } }
        ],
        exampleBody: body({ event: 'user.updated', external_id: 'ext_user_88992' }),
        exampleResponse: ok({ provider: 'iot_platform', status: 'PROCESSED' }, 'Webhook received')
      }
    ]
  }
]

export const ALL_ENDPOINTS = OPEN_API_GROUPS.flatMap(g => g.endpoints)
