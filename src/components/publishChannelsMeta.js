import { t } from '../i18n'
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
    get name() { return t('m3614') },
    get shortName() { return t('m3614') },
    icon: feishuIcon,
    get subtitle() { return t('m3615') },
    badges: [t('m3616'), t('m3617'), t('m3618'), t('m3619')],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'appId', label: 'App ID', required: true, placeholder: 'cli_a1b2c3d4e5f6...', get hint() { return t('m3620') } }
    ],
    secretFields: [
      { key: 'appSecret', label: 'App Secret', required: true, get placeholder() { return t('m3621') }, get hint() { return t('m3622') } },
      { key: 'encryptKey', get label() { return t('m3623') }, required: false, get placeholder() { return t('m3624') }, get hint() { return t('m3625') } },
      { key: 'verificationToken', get label() { return t('m3626') }, required: false, get placeholder() { return t('m3627') }, get hint() { return t('m3628') } }
    ],
    steps: [
      t('m3629'),
      t('m3630'),
      t('m3631'),
      t('m3632')
    ]
  },
  {
    type: 'DINGTALK',
    slug: 'dingtalk',
    get name() { return t('m3633') },
    get shortName() { return t('m3633') },
    icon: dingtalkIcon,
    get subtitle() { return t('m3634') },
    badges: [t('m3635'), t('m3636'), t('m3637'), t('m3619')],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'clientId', label: 'Client ID (AppKey)', required: true, placeholder: 'dingxxxxxxxxxxxx', get hint() { return t('m3638') } }
    ],
    secretFields: [
      { key: 'clientSecret', label: 'Client Secret (AppSecret)', required: true, get placeholder() { return t('m3639') }, get hint() { return t('m3640') } }
    ],
    steps: [
      t('m3641'),
      t('m3642'),
      t('m3643'),
      t('m3644')
    ]
  },
  {
    type: 'WECOM',
    slug: 'wecom',
    get name() { return t('m3645') },
    get shortName() { return t('m3645') },
    icon: wecomIcon,
    get subtitle() { return t('m3646') },
    badges: ['WXBizMsgCrypt', t('m3647'), t('m3648'), t('m3619')],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'corpId', get label() { return t('m3649') }, required: false, placeholder: 'wwxxxxxxxxxxxxxxxx', get hint() { return t('m3650') } },
      { key: 'agentId', get label() { return t('m3651') }, required: false, get placeholder() { return t('m3652') }, get hint() { return t('m3653') } }
    ],
    secretFields: [
      { key: 'token', label: 'Token', required: true, get placeholder() { return t('m3654') }, get hint() { return t('m3655') } },
      { key: 'aesKey', label: 'EncodingAESKey', required: true, get placeholder() { return t('m3656') }, get hint() { return t('m3657') } },
      { key: 'corpSecret', get label() { return t('m3658') }, required: false, get placeholder() { return t('m3659') }, get hint() { return t('m3660') } }
    ],
    steps: [
      t('m3661'),
      t('m3662'),
      t('m3663'),
      t('m3664')
    ]
  },
  {
    type: 'WECHAT_PERSONAL',
    slug: 'wechat-personal',
    get name() { return t('m3665') },
    get shortName() { return t('m3665') },
    icon: wechatPersonalIcon,
    get subtitle() { return t('m3666') },
    badges: [t('m3667'), t('m3668'), t('m3669'), t('m3670')],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'replyWebhookUrl', get label() { return t('m3671') }, required: false, placeholder: 'http://192.168.1.10:3000/wechat/reply', get hint() { return t('m3672') } }
    ],
    secretFields: [
      { key: 'bridgeSecret', get label() { return t('m3673') }, required: false, get placeholder() { return t('m3674') }, get hint() { return t('m3675') } }
    ],
    steps: [
      t('m3676'),
      t('m3677'),
      t('m3678'),
      t('m3679')
    ]
  },
  {
    type: 'WECHAT_MP',
    slug: 'wechat-mp',
    get name() { return t('m3680') },
    get shortName() { return t('m3680') },
    icon: wechatMpIcon,
    get subtitle() { return t('m3681') },
    badges: [t('m3682'), t('m3683'), t('m3684'), t('m3619')],
    supportsGroupTrigger: false,
    configFields: [
      { key: 'appId', label: 'App ID', required: true, placeholder: 'wx1234567890abcdef', get hint() { return t('m3685') } }
    ],
    secretFields: [
      { key: 'appSecret', label: 'App Secret', required: true, get placeholder() { return t('m3686') }, get hint() { return t('m3687') } },
      { key: 'token', label: 'Token', required: true, get placeholder() { return t('m3688') }, get hint() { return t('m3689') } },
      { key: 'aesKey', get label() { return t('m3690') }, required: false, get placeholder() { return t('m3691') }, get hint() { return t('m3692') } }
    ],
    steps: [
      t('m3693'),
      t('m3694'),
      t('m3695'),
      t('m3696')
    ]
  },
  {
    type: 'QQ',
    slug: 'qq',
    get name() { return t('m3697') },
    get shortName() { return t('m3697') },
    icon: qqIcon,
    get subtitle() { return t('m3698') },
    badges: ['Webhook v2', t('m3699'), t('m3700'), t('m3619')],
    supportsGroupTrigger: true,
    configFields: [
      { key: 'appId', label: 'AppID', required: true, placeholder: '1020xxxxxxxx', get hint() { return t('m3701') } },
      { key: 'sandbox', get label() { return t('m3702') }, required: false, get placeholder() { return t('m3703') }, get hint() { return t('m3704') } }
    ],
    secretFields: [
      { key: 'appSecret', label: 'AppSecret', required: true, get placeholder() { return t('m3705') }, get hint() { return t('m3706') } }
    ],
    steps: [
      t('m3707'),
      t('m3708'),
      t('m3709'),
      t('m3710')
    ]
  }
]

export const PUBLISH_CHANNEL_MAP = Object.fromEntries(
  PUBLISH_CHANNELS.map(c => [c.type, c])
)

export function getChannelMeta(type) {
  return PUBLISH_CHANNEL_MAP[type] || PUBLISH_CHANNELS[0]
}
