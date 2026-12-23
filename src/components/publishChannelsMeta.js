import feishuIcon from '../assets/channels/feishu.svg'
import dingtalkIcon from '../assets/channels/dingtalk.svg'
import wecomIcon from '../assets/channels/wecom.svg'
import wechatPersonalIcon from '../assets/channels/wechat-personal.svg'
import wechatMpIcon from '../assets/channels/wechat-mp.svg'
import qqIcon from '../assets/channels/qq.svg'

export const PUBLISH_CHANNELS = [
  {
    type: 'FEISHU',
    slug: 'feishu',
    name: '飞书机器人',
    shortName: '飞书机器人',
    icon: feishuIcon,
    subtitle: '接入飞书企业自建应用机器人，支持单聊、群聊 @机器人 与事件加密回调，自动复用智能体知识库与安全护栏。',
    badges: ['事件订阅 v2', 'AES-256 解密', '自动去重', '复用平台护栏'],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'appId', label: 'App ID', required: true, placeholder: 'cli_a1b2c3d4e5f6...', hint: '在飞书开放平台「凭证与基础信息」中获取' }
    ],
    secretFields: [
      { key: 'appSecret', label: 'App Secret', required: true, placeholder: '请输入应用 App Secret', hint: 'AES-GCM 加密存储，用于换取 tenant_access_token 回复消息' },
      { key: 'encryptKey', label: 'Encrypt Key（可选）', required: false, placeholder: '如在飞书事件订阅中启用加密请填写', hint: '用于解密飞书推送的加密事件报文' },
      { key: 'verificationToken', label: 'Verification Token（可选）', required: false, placeholder: '事件订阅 Verification Token', hint: '用于校验事件来源合法性' }
    ],
    steps: [
      '登录飞书开放平台，创建企业自建应用并开启「机器人」能力。',
      '在「权限管理」中开通 im:message、im:message.p2p_msg:readonly、im:message.group_at_msg:readonly 等消息收发权限。',
      '进入「事件与回调 → 事件配置」，将下方回调地址粘贴为请求地址（平台自动响应 url_verification 挑战），并订阅 im.message.receive_v1 事件。',
      '发布应用版本后，点击下方「测试连通性」确认 App ID / Secret 鉴权通过，即可在飞书单聊或群聊中 @机器人 对话。'
    ]
  },
  {
    type: 'DINGTALK',
    slug: 'dingtalk',
    name: '钉钉机器人',
    shortName: '钉钉机器人',
    icon: dingtalkIcon,
    subtitle: '接入钉钉企业内部应用机器人，支持 HMAC-SHA256 签名校验与 sessionWebhook Markdown 回复。',
    badges: ['HMAC-SHA256 验签', 'Markdown 回复', '上下文记忆', '复用平台护栏'],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'clientId', label: 'Client ID (AppKey)', required: true, placeholder: 'dingxxxxxxxxxxxx', hint: '在钉钉开放平台「应用凭证与基础信息」中获取' }
    ],
    secretFields: [
      { key: 'clientSecret', label: 'Client Secret (AppSecret)', required: true, placeholder: '请输入 Client Secret', hint: '用于回调请求 HMAC-SHA256 验签及连通性测试' }
    ],
    steps: [
      '登录钉钉开放平台，创建企业内部应用并添加「机器人」能力。',
      '在机器人配置中选择「HTTP 回调模式」，将下方回调地址填写到消息接收地址。',
      '将应用的 Client ID 和 Client Secret 填入本页面保存，点击「测试连通性」验证凭据。',
      '发布机器人后，在钉钉单聊或群聊中 @机器人 即可触发当前智能体回复。'
    ]
  },
  {
    type: 'WECOM',
    slug: 'wecom',
    name: '企业微信机器人',
    shortName: '企业微信机器人',
    icon: wecomIcon,
    subtitle: '标准 WXBizMsgCrypt 加解密协议，兼容企业微信智能机器人 JSON 回调与自建应用 XML 回调。',
    badges: ['WXBizMsgCrypt', 'SHA1 验签', '被动+主动推送', '复用平台护栏'],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'corpId', label: '企业 ID (CorpID，可选)', required: false, placeholder: 'wwxxxxxxxxxxxxxxxx', hint: '自建应用建议填写，用于 receiveId 校验及超时异步推送' },
      { key: 'agentId', label: '应用 AgentId（可选）', required: false, placeholder: '例如 1000002', hint: '配合 CorpSecret 在回复超过 4 秒时通过应用消息异步推送' }
    ],
    secretFields: [
      { key: 'token', label: 'Token', required: true, placeholder: '企微后台生成的回调 Token', hint: '用于 GET 验签与 POST 消息签名校验' },
      { key: 'aesKey', label: 'EncodingAESKey', required: true, placeholder: '43 位字符 EncodingAESKey', hint: '用于 WXBizMsgCrypt AES-256-CBC 加解密' },
      { key: 'corpSecret', label: '应用 Secret（可选）', required: false, placeholder: '自建应用 Secret（用于长回答异步推送）', hint: '不填则走同步加密回复，填写后支持超长思考异步回推' }
    ],
    steps: [
      '登录企业微信管理后台，创建「智能机器人」或「自建应用」，进入「接收消息 → 设置 API 接收」。',
      '点击随机生成 Token 和 EncodingAESKey，先填入本窗口并点击确认保存。',
      '复制第 2 步生成的回调地址粘贴回企业微信后台并保存（平台会自动完成 GET 验签与 echostr 解密）。',
      '如需支持复杂推理超过 5 秒后的异步回推，可补充填写 CorpID、AgentId 与应用 Secret。'
    ]
  },
  {
    type: 'WECHAT_PERSONAL',
    slug: 'wechat-personal',
    name: '微信个人号',
    shortName: '微信个人号',
    icon: wechatPersonalIcon,
    subtitle: 'AgentMatrix 标准化桥接模式：免绑定商业闭源协议，提供标准 JSON Webhook 与专属密钥，轻松对接 Gewechat / Wechaty / PadPro 桥接服务。',
    badges: ['标准桥接 Webhook', '专属密钥鉴权', '群聊 @ / 关键词', '同步+异步回推'],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'replyWebhookUrl', label: '桥接端异步回推地址（可选）', required: false, placeholder: 'http://192.168.1.10:3000/wechat/reply', hint: '留空则同步 JSON 直接返回 reply；填写后将额外异步 POST 推送到您的桥接服务' }
    ],
    secretFields: [
      { key: 'bridgeSecret', label: '桥接密钥 (Bridge Secret)', required: false, placeholder: '留空将自动生成高强度随机密钥', hint: '桥接端调用回调地址时通过请求头 X-Channel-Secret 携带鉴权' }
    ],
    steps: [
      '保存渠道后，平台会自动生成专属回调地址与高强度 Bridge Secret（桥接密钥）。',
      '在您的微信桥接服务（如 Gewechat、Wechaty 或自研转发脚本）收到微信消息时，向下方回调地址发送 POST JSON 请求，并在 Header 中带上 X-Channel-Secret。',
      '平台会按「群聊触发策略」过滤消息，复用当前智能体知识库、工具与记忆，并在响应 JSON 的 reply 字段直接返回答案。',
      '如需异步发送，可填写「桥接端异步回推地址」，平台会同步返回并额外 POST 推送回复内容。'
    ]
  },
  {
    type: 'WECHAT_MP',
    slug: 'wechat-mp',
    name: '微信公众号',
    shortName: '微信公众号',
    icon: wechatMpIcon,
    subtitle: '接入微信公众平台（订阅号 / 服务号），支持明文与安全模式加解密、关注欢迎语，以及超时自动切换客服消息推送。',
    badges: ['明文 / 安全模式', '关注欢迎语', '超时客服回推', '复用平台护栏'],
    supportsGroupTrigger: false,
    configFields: [
      { key: 'appId', label: 'App ID', required: true, placeholder: 'wx1234567890abcdef', hint: '在微信公众平台「设置与开发 → 基本配置」获取' }
    ],
    secretFields: [
      { key: 'appSecret', label: 'App Secret', required: true, placeholder: '请输入开发者密码 AppSecret', hint: '用于换取 access_token（超 4.2 秒回复时调用客服消息接口）' },
      { key: 'token', label: 'Token', required: true, placeholder: '服务器配置中的令牌 Token', hint: '用于校验微信服务器签名' },
      { key: 'aesKey', label: 'EncodingAESKey（可选）', required: false, placeholder: '安全/兼容模式填写 43 位字符', hint: '明文模式可留空；安全模式必填' }
    ],
    steps: [
      '登录微信公众平台，进入「设置与开发 → 基本配置」，获取 AppID、AppSecret 并把本服务器出口 IP 加入 IP 白名单。',
      '先在本窗口填写 AppID、AppSecret、Token（安全模式再填 EncodingAESKey）并保存。',
      '在公众平台「服务器配置」中填入下方回调地址、相同 Token 与消息加解密方式并提交验证。',
      '启用服务器配置后，用户向公众号发送文本消息即可由当前智能体自动回复；若回答耗时超过 4 秒，认证服务号将自动通过客服消息补发。'
    ]
  },
  {
    type: 'QQ',
    slug: 'qq',
    name: 'QQ 机器人',
    shortName: 'QQ 机器人',
    icon: qqIcon,
    subtitle: '接入 QQ 开放平台官方机器人（Webhook v2），原生支持 Ed25519 签名握手、QQ 单聊、QQ 群 @机器人 与 QQ 频道消息。',
    badges: ['Webhook v2', 'Ed25519 验签', 'QQ 群 / 单聊 / 频道', '复用平台护栏'],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'appId', label: 'AppID', required: true, placeholder: '1020xxxxxxxx', hint: '在 QQ 开放平台「开发设置 → 开发者 ID」中获取' },
      { key: 'sandbox', label: '沙箱环境（可选，填 true 启用）', required: false, placeholder: '留空为正式环境，测试联调可填 true', hint: '正式环境走 api.sgroup.qq.com，沙箱环境走 sandbox.api.sgroup.qq.com' }
    ],
    secretFields: [
      { key: 'appSecret', label: 'AppSecret', required: true, placeholder: '请输入机器人 AppSecret', hint: '用于换取 QQBot access_token 及 Webhook v2 Ed25519 回调验签' }
    ],
    steps: [
      '登录 QQ 开放平台（q.qq.com），创建 QQ 机器人应用，在「开发设置」中获取 AppID 和 AppSecret，并将服务器出口 IP 加入 IP 白名单。',
      '先在本窗口填写 AppID 与 AppSecret 并点击确认创建，获取专属回调地址。',
      '在 QQ 开放平台「回调配置」中选择 Webhook 模式，粘贴下方回调地址并勾选需要订阅的事件（如单聊、群聊 @消息、频道消息），平台会自动完成 Ed25519 握手校验（op=13）。',
      '点击下方「一键测试连通性」确认 access_token 获取正常，即可在 QQ 单聊、QQ 群或频道中 @机器人 对话。'
    ]
  }
]

export const PUBLISH_CHANNEL_MAP = Object.fromEntries(
  PUBLISH_CHANNELS.map(c => [c.type, c])
)

export function getChannelMeta(type) {
  return PUBLISH_CHANNEL_MAP[type] || PUBLISH_CHANNELS[0]
}
