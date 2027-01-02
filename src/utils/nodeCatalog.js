import { t } from '../i18n'
// 节点目录：左侧节点栏的分类和说明，右侧设置面板顶部也用

export const NODE_GROUPS = [
  { id: 'understand', get label() { return t('m5316') }, icon: 'fa-comment-medical', types: ['CLASSIFY', 'REWRITE', 'EXTRACT'] },
  { id: 'knowledge', get label() { return t('m5317') }, icon: 'fa-book-open', types: ['FAQ', 'ENTITY', 'RETRIEVE', 'DEEP_RETRIEVE'] },
  { id: 'answer', get label() { return t('m5318') }, icon: 'fa-pen', types: ['LLM', 'TEMPLATE', 'REPLY'] },
  { id: 'talk', get label() { return t('m5319') }, icon: 'fa-hand-pointer', types: ['OPTIONS', 'FORM', 'HANDOFF'] },
  { id: 'connect', get label() { return t('m5320') }, icon: 'fa-plug', types: ['TOOL', 'HTTP', 'LOOP', 'SUBFLOW', 'AGENT'] },
  { id: 'logic', get label() { return t('m5321') }, icon: 'fa-gears', types: ['BRANCH', 'TRANSFORM', 'SET', 'END'] }
]

export const NODE_INFO = {
  CLASSIFY: { get summary() { return t('m5322') }, get detail() { return t('m5323') }, get example() { return t('m5324') }, get outs() { return t('m5325') } },
  REWRITE: { get summary() { return t('m5146') }, get detail() { return t('m5326') }, get example() { return t('m5327') }, get outs() { return t('m5124') } },
  EXTRACT: { get summary() { return t('m5328') }, get detail() { return t('m5329') }, get example() { return t('m5330') }, get outs() { return t('m5331') } },
  FAQ: { get summary() { return t('m5332') }, get detail() { return t('m5333') }, get example() { return t('m5334') }, get outs() { return t('m5335') } },
  ENTITY: { get summary() { return t('m5336') }, get detail() { return t('m5337') }, get example() { return t('m5338') }, get outs() { return t('m5339') } },
  RETRIEVE: { get summary() { return t('m5340') }, get detail() { return t('m5341') }, get example() { return t('m5342') }, get outs() { return t('m5339') } },
  DEEP_RETRIEVE: { get summary() { return t('deep.nodeSummary') }, get detail() { return t('deep.nodeDetail') }, get example() { return t('deep.nodeExample') }, get outs() { return t('deep.nodeOuts') } },
  LLM: { get summary() { return t('m5343') }, get detail() { return t('m5344') }, get example() { return t('m5345') }, get outs() { return t('m5346') } },
  TEMPLATE: { get summary() { return t('m5347') }, get detail() { return t('m5348') }, get example() { return t('m5349') }, get outs() { return t('m5124') } },
  REPLY: { get summary() { return t('m5350') }, get detail() { return t('m5351') }, get example() { return t('m5352') }, get outs() { return t('m5124') } },
  OPTIONS: { get summary() { return t('m5353') }, get detail() { return t('m5354') }, get example() { return t('m5355') }, get outs() { return t('m5356') } },
  FORM: { get summary() { return t('m5149') }, get detail() { return t('m5357') }, get example() { return t('m5358') }, get outs() { return t('m5359') } },
  HANDOFF: { get summary() { return t('m5360') }, get detail() { return t('m5361') }, get example() { return t('m5362') }, get outs() { return t('m5124') } },
  TOOL: { get summary() { return t('m5363') }, get detail() { return t('m5364') }, get example() { return t('m5365') }, get outs() { return t('m5366') } },
  HTTP: { get summary() { return t('m5151') }, get detail() { return t('m5367') }, get example() { return t('m5368') }, get outs() { return t('m5366') } },
  LOOP: { get summary() { return t('m5152') }, get detail() { return t('m5369') }, get example() { return t('m5370') }, get outs() { return t('m5371') } },
  SUBFLOW: { get summary() { return t('m5154') }, get detail() { return t('m5372') }, get example() { return t('m5373') }, get outs() { return t('m5366') } },
  AGENT: { get summary() { return t('m5374') }, get detail() { return t('m5375') }, get example() { return t('m5376') }, get outs() { return t('m5366') } },
  BRANCH: { get summary() { return t('m5377') }, get detail() { return t('m5378') }, get example() { return t('m5379') }, get outs() { return t('m5380') } },
  TRANSFORM: { get summary() { return t('m5153') }, get detail() { return t('m5381') }, get example() { return t('m5382') }, get outs() { return t('m5383') } },
  SET: { get summary() { return t('m5384') }, get detail() { return t('m5385') }, get example() { return t('m5386') }, get outs() { return t('m5124') } },
  END: { get summary() { return t('m5387') }, get detail() { return t('m5388') }, get example() { return t('m5389') }, get outs() { return t('m0740') } }
}
