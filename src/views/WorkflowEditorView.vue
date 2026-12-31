<template>
  <main class="wf">
    <header class="wf-top">
      <div class="wf-title">
        <RouterLink class="wf-back" to="/dashboard?tab=workflows" title="返回工作流列表" aria-label="返回工作流列表"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i></RouterLink>
        <div class="wf-title-text">
          <label class="wf-sr" for="wf-name">工作流名称</label>
          <input id="wf-name" v-model.trim="name" class="wf-name" type="text" maxlength="100" autocomplete="off" :disabled="archived" @change="rename">
          <p class="wf-meta">
            <span class="wf-tag" :class="{ live: release.state === 'ONLINE' }">{{ releaseText }}</span>
            <span class="wf-state" role="status">{{ stateText }}</span>
          </p>
        </div>
      </div>
      <nav class="wf-tabs" aria-label="工作流页面">
        <span class="wf-tab active" aria-current="page">编排</span>
        <RouterLink v-for="[key, label] in PAGES" :key="key" class="wf-tab" :to="`/workflows/${id}/logs?tab=${key}`">{{ label }}</RouterLink>
      </nav>
      <div class="wf-actions">
        <button type="button" class="wf-btn try" :class="{ on: testOpen }" :aria-pressed="testOpen" @click="testOpen = !testOpen"><i class="fa-solid fa-play" aria-hidden="true"></i> 试运行</button>
        <button type="button" class="wf-btn wf-square" title="更多：校验、存为模板、环境变量" aria-label="更多操作" aria-haspopup="menu" @click="openMore"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i></button>
        <div class="wf-release">
          <button type="button" class="wf-btn" @click="openVersions"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> 版本与上线</button>
          <button type="button" class="wf-btn primary" :disabled="publishing || archived" @click="publish">{{ publishing ? '发布中…' : '发布' }}</button>
        </div>
      </div>
    </header>

    <div v-if="conflict" class="wf-error" role="alert">
      草稿已在别处改过，本页改动还没保存。
      <button type="button" class="wf-link" @click="reload">丢弃本页改动，重新加载</button>
      <button type="button" class="wf-link" @click="saveAsCopy">另存为副本</button>
    </div>
    <p v-else-if="error" class="wf-error" role="alert">{{ error }}
      <button v-if="saveFailed" type="button" class="wf-link" @click="save">重试保存</button>
    </p>
    <p v-if="archived" class="wf-note">{{ access === 'VIEW' ? '你只能查看这个工作流。' : '这个工作流已归档，只能查看。' }}</p>

    <div class="wf-body" :class="{ testing: testOpen, 'no-side': testOpen && !selected && !issues }">
      <WorkflowPalette @add="addNode" />

      <section class="wf-canvas" aria-label="流程画布" @dragover="onDragOver" @drop="onDrop">
        <VueFlow
          id="wf-canvas"
          v-model:nodes="nodes"
          v-model:edges="edges"
          :delete-key-code="'Delete'"
          :min-zoom="0.3"
          :max-zoom="1.6"
          @connect="onConnect"
          @node-click="({ node }) => (selectedId = node.id)"
          @pane-click="selectedId = ''"
          @node-context-menu="onNodeMenu"
          @edge-context-menu="onEdgeMenu"
          @pane-context-menu="onPaneMenu"
          @move-start="contextMenu?.close()"
        >
          <template #node-wf="{ id, data }">
            <div class="wf-node" :class="[`is-${data.type.toLowerCase()}`, { selected: id === selectedId, ran: ranIds.has(id), bad: badIds.has(id) }]" :style="{ '--tone': NODE_TONES[data.type] }">
              <Handle v-if="data.type !== 'START'" type="target" :position="Position.Left" />
              <div class="wf-node-head">
                <span class="wf-ico" aria-hidden="true"><i class="fa-solid" :class="NODE_TYPES[data.type].icon"></i></span>
                <span>{{ NODE_TYPES[data.type].label }}</span>
                <span v-if="ranIds.has(id)" class="wf-flag">已走过</span>
                <span v-else-if="badIds.has(id)" class="wf-flag">有问题</span>
              </div>
              <p class="wf-node-sub">{{ summary(data) }}</p>
              <p v-if="heatOn" class="wf-heat" :class="heatTone(id)">{{ heatText(id) }}</p>
              <div v-for="port in portsOf(data.type, data.config)" :key="port" class="wf-port">
                <span>{{ portLabel(data.type, port, data.config) }}</span>
                <Handle :id="port" type="source" :position="Position.Right" />
              </div>
            </div>
          </template>
          <template #edge-routed="edge">
            <BaseEdge :id="edge.id" :path="routes[edge.id] || getSmoothStepPath(edge)[0]" :marker-end="heatOn ? undefined : edge.markerEnd" :style="heatOn ? edgeHeat(edge) : undefined" />
          </template>
          <Background :gap="18" />
        </VueFlow>
        <div class="wf-dock" role="toolbar" aria-label="画布工具">
          <button type="button" :disabled="!canUndo" data-tip="撤销 Ctrl+Z" aria-label="撤销" aria-keyshortcuts="Control+Z" @click="undo"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i></button>
          <button type="button" :disabled="!canRedo" data-tip="重做 Ctrl+Y" aria-label="重做" aria-keyshortcuts="Control+Y Control+Shift+Z" @click="redo"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i></button>
          <span class="wf-dock-sep" aria-hidden="true"></span>
          <button type="button" data-tip="缩小" aria-label="缩小" @click="zoomOut()"><i class="fa-solid fa-minus" aria-hidden="true"></i></button>
          <button type="button" data-tip="放大" aria-label="放大" @click="zoomIn()"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>
          <button type="button" data-tip="适应画面" aria-label="适应画面" @click="fitView({ padding: 0.12, maxZoom: 1 })"><i class="fa-solid fa-expand" aria-hidden="true"></i></button>
          <span class="wf-dock-sep" aria-hidden="true"></span>
          <button type="button" :disabled="archived" data-tip="整理布局" aria-label="整理布局" @click="tidy"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i></button>
          <button type="button" class="wf-dock-wide" :class="{ on: heatOn }" :aria-pressed="heatOn" data-tip="最近 7 天的流量、出错和耗时" @click="toggleHeat"><i class="fa-solid fa-fire" aria-hidden="true"></i> 运行数据</button>
        </div>
      </section>

      <aside class="wf-side" aria-label="节点设置和试运行">
        <section v-if="selected" class="wf-card">
          <div class="wf-card-head">
            <h2>{{ NODE_TYPES[selected.data.type].label }} <code>{{ selected.id }}</code></h2>
            <button v-if="selected.data.type !== 'START'" type="button" class="wf-link danger" @click="removeSelected">删除</button>
          </div>
          <p v-if="NODE_INFO[selected.data.type]" class="wf-about" :style="{ '--tone': NODE_TONES[selected.data.type] }">{{ NODE_INFO[selected.data.type].detail }}</p>

          <template v-if="selected.data.type === 'START'">
            <fieldset v-for="(input, i) in selected.data.config.inputs" :key="i" class="wf-row">
              <legend>输入变量 {{ i + 1 }}</legend>
              <label>名称<input v-model.trim="input.name" type="text" maxlength="40" autocomplete="off"></label>
              <label>类型
                <select v-model="input.type">
                  <option value="string">文字</option>
                  <option value="number">数字</option>
                  <option value="boolean">是否</option>
                </select>
              </label>
              <label class="wf-check"><input v-model="input.required" type="checkbox"> 必填</label>
              <label class="wf-check"><input v-model="input.fromTerminal" type="checkbox"> 来自终端凭证（客户端改不了）</label>
              <button type="button" class="wf-link danger" @click="selected.data.config.inputs.splice(i, 1)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" @click="addInput">添加输入变量</button>
          </template>

          <template v-else-if="selected.data.type === 'BRANCH'">
            <fieldset v-for="(c, i) in selected.data.config.cases" :key="i" class="wf-row">
              <legend>条件 {{ i + 1 }}（按顺序，先成立先走）</legend>
              <label>出口名<input :value="c.port" type="text" maxlength="40" autocomplete="off" @change="renamePort(c, $event)"></label>
              <label>变量
                <select :value="leftKey(c)" @change="setLeft(c, $event.target.value)">
                  <option v-for="v in variables" :key="v.key" :value="v.key">{{ v.label }}</option>
                </select>
              </label>
              <label v-if="isToolData(c)">字段名（如 state）
                <input :value="c.left.field.slice(5)" type="text" autocomplete="off" @change="c.left.field = `data.${$event.target.value.trim()}`">
              </label>
              <label>比较
                <select v-model="c.op">
                  <option v-for="(text, op) in OPS" :key="op" :value="op">{{ text }}</option>
                </select>
              </label>
              <label v-if="c.op !== 'empty' && c.op !== 'notEmpty'">值<input v-model="c.right" type="text" autocomplete="off"></label>
              <button type="button" class="wf-link danger" @click="removeCase(i)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" @click="addCase">添加条件</button>
          </template>

          <template v-else-if="selected.data.type === 'REPLY'">
            <label class="wf-field">回复什么
              <select :value="selected.data.config.from || ''" @change="setReplySource($event.target.value)">
                <option value="">固定文字</option>
                <option v-for="n in answerNodes" :key="n.id" :value="n.id">{{ NODE_TYPES[n.data.type].label }} {{ n.id }} 的回答</option>
              </select>
            </label>
            <label v-if="!selected.data.config.from" class="wf-field">回复内容
              <textarea v-model="selected.data.config.text" rows="5" maxlength="4000"></textarea>
            </label>
            <label class="wf-field">附带图片地址（可不填，一行一个）
              <textarea v-model="selected.data.config.images" rows="2" maxlength="2000"></textarea>
            </label>
          </template>

          <template v-else-if="selected.data.type === 'TEMPLATE'">
            <label class="wf-field">模板内容
              <textarea v-model="selected.data.config.text" rows="6" maxlength="4000"></textarea>
            </label>
            <p class="wf-hint">列表可以逐条写：<code v-pre>{{#each 节点.data.options}}{{index}}. {{item.name}} {{/each}}</code></p>
          </template>

          <template v-else-if="selected.data.type === 'LLM'">
            <label class="wf-field">给模型的要求
              <textarea v-model="selected.data.config.prompt" rows="5" maxlength="4000"></textarea>
            </label>
            <label class="wf-check"><input v-model="selected.data.config.useHistory" type="checkbox"> 带上对话历史</label>
            <label class="wf-field">只按哪份资料回答
              <select v-model="selected.data.config.evidence">
                <option value="">不带资料</option>
                <option v-for="n in retrieveNodes" :key="n.id" :value="n.id">知识检索 {{ n.id }}</option>
              </select>
            </label>
            
          </template>

          <template v-else-if="selected.data.type === 'CLASSIFY'">
            <fieldset v-for="(c, i) in selected.data.config.intents" :key="i" class="wf-row">
              <legend>意图 {{ i + 1 }}</legend>
              <label>代号（英文）<input :value="c.port" type="text" maxlength="40" autocomplete="off" @change="renameIntent(c, $event)"></label>
              <label>什么话算这一类<input v-model="c.description" type="text" maxlength="200" autocomplete="off"></label>
              <button type="button" class="wf-link danger" @click="removeIntent(i)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" @click="addIntent">添加意图</button>
            <p class="wf-hint">让模型只回一个代号。回得不对或分不清时走「分不清」。</p>
          </template>

          <template v-else-if="selected.data.type === 'TOOL'">
            <div class="wf-field">调用哪个工具
              <WorkflowToolPicker :model-value="selected.data.config.tool || ''" :tools="resources.tools" @update:model-value="setTool" />
            </div>
            <label v-for="(value, key) in selected.data.config.args" :key="key" class="wf-field">参数 {{ key }}
              <input v-model="selected.data.config.args[key]" type="text" autocomplete="off">
            </label>
            <p class="wf-hint">不用的参数留空。结果里的字段可以这样引用：<code v-pre>{{节点.data.字段}}</code></p>
          </template>

          <template v-else-if="selected.data.type === 'SUBFLOW' || selected.data.type === 'AGENT'">
            <div v-if="selected.data.type === 'SUBFLOW'" class="wf-field">调用哪个工作流
              <WorkflowToolPicker v-model="selected.data.config.workflowId" :tools="workflowChoices" :by-kind="false" noun="工作流" label="调用哪个工作流" icon="fa-diagram-project" empty="还没有别的工作流" />
            </div>
            <div v-else class="wf-field">调用哪个智能体
              <WorkflowToolPicker v-model="selected.data.config.agentId" :tools="agentChoices" :by-kind="false" noun="智能体" label="调用哪个智能体" icon="fa-robot" empty="还没有可用的智能体" />
            </div>
            <label class="wf-field">问它什么（不填就用用户的问题）
              <textarea v-model="selected.data.config.message" rows="3" maxlength="2000"></textarea>
            </label>
            <template v-if="selected.data.type === 'SUBFLOW'">
              <fieldset v-for="(value, key) in selected.data.config.args" :key="key" class="wf-row">
                <legend>输入变量 {{ key }}</legend>
                <label>值<input v-model="selected.data.config.args[key]" type="text" autocomplete="off"></label>
                <button type="button" class="wf-link danger" @click="delete selected.data.config.args[key]">移除</button>
              </fieldset>
              <label class="wf-field">加一个输入变量（子流程开始节点里的名字，回车添加）
                <input type="text" maxlength="40" autocomplete="off" @keydown.enter.prevent="addArg($event.target)">
              </label>
            </template>
            <label class="wf-field">出错时改用这段话（可不填）
              <input v-model="selected.data.config.fallback" type="text" maxlength="500" autocomplete="off">
            </label>
            <p class="wf-hint">结果这样引用：<code v-pre>{{节点.text}}</code>，也可以让「回复」节点直接回它。{{ selected.data.type === 'SUBFLOW' ? '子流程里不能有「选项」节点。' : '带工具的智能体，试运行时要勾选真实调用。' }}</p>
          </template>

          <WorkflowHttpFields v-else-if="selected.data.type === 'HTTP'" :config="selected.data.config" />

          <template v-else-if="selected.data.type === 'TRANSFORM'">
            <fieldset v-for="(o, i) in selected.data.config.outputs" :key="i" class="wf-row">
              <legend>结果 {{ i + 1 }}</legend>
              <label>名称（英文）<input v-model.trim="o.name" type="text" maxlength="40" autocomplete="off"></label>
              <label>表达式<textarea v-model="o.expression" rows="2" maxlength="500" spellcheck="false"></textarea></label>
              <button type="button" class="wf-link danger" @click="selected.data.config.outputs.splice(i, 1)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" :disabled="selected.data.config.outputs.length >= 8" @click="selected.data.config.outputs.push({ name: freeName('r', selected.data.config.outputs.map(o => o.name)), expression: '' })">添加结果</button>
            <p class="wf-hint">例：<code v-pre>#join(#split({{start.message}}, '，'), '/')</code>、<code v-pre>{{api.data.price}} * 0.8</code>。可用函数：upper lower trim len sub replace split join number sum round。结果用 <code v-pre>{{节点.data.名称}}</code> 读。</p>
          </template>

          <template v-else-if="selected.data.type === 'LOOP'">
            <fieldset class="wf-row">
              <legend>处理哪个列表</legend>
              <label>来自
                <select :value="selected.data.config.list?.from || ''" @change="setList('from', $event.target.value)">
                  <option value="">请选择</option>
                  <option v-for="n in listSources" :key="n.id" :value="n.id">{{ n.label }}</option>
                </select>
              </label>
              <label>列表字段<input :value="selected.data.config.list?.field || ''" type="text" autocomplete="off" placeholder="data.items" @input="setList('field', $event.target.value.trim())"></label>
            </fieldset>
            <label class="wf-field">每一项做什么
              <select :value="selected.data.config.action || 'http'" @change="selected.data.config.action = $event.target.value">
                <option value="http">发一次请求</option>
                <option value="tool">调一次工具</option>
              </select>
            </label>
            <template v-if="selected.data.config.action === 'tool'">
              <div class="wf-field">调用哪个工具
                <WorkflowToolPicker :model-value="selected.data.config.tool || ''" :tools="resources.tools" @update:model-value="setTool" />
              </div>
              <label v-for="(value, key) in selected.data.config.args" :key="key" class="wf-field">参数 {{ key }}<input v-model="selected.data.config.args[key]" type="text" autocomplete="off"></label>
            </template>
            <template v-else>
              <WorkflowHttpFields :config="selected.data.config" />
              <label class="wf-check"><input v-model="selected.data.config.parallel" type="checkbox"> 同时发（更快）</label>
            </template>
            <label class="wf-field">最多处理几项（1～10）<input v-model.number="selected.data.config.max" type="number" min="1" max="10" inputmode="numeric"></label>
            <p class="wf-hint">当前项用 <code v-pre>{{item.字段}}</code>，纯文字项用 <code v-pre>{{item.value}}</code>，序号 <code v-pre>{{item.index}}</code>。</p>
          </template>

          <p v-else-if="selected.data.type === 'NAVIGATE'" class="wf-hint">问路节点已停用。请删除它，改用「工具」节点调用导航工具，或新建时选「问路与咨询」模板。</p>

          <template v-else-if="selected.data.type === 'EXTRACT'">
            <fieldset v-for="(f, i) in selected.data.config.fields" :key="i" class="wf-row">
              <legend>要取的内容 {{ i + 1 }}</legend>
              <label>名称（英文）<input v-model.trim="f.name" type="text" maxlength="40" autocomplete="off"></label>
              <label>类型
                <select v-model="f.kind">
                  <option v-for="(text, k) in KINDS" :key="k" :value="k">{{ text }}</option>
                </select>
              </label>
              <label v-if="f.kind === 'custom'">取什么<input v-model="f.description" type="text" maxlength="200" autocomplete="off"></label>
              <button type="button" class="wf-link danger" @click="selected.data.config.fields.splice(i, 1)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" @click="addField">＋ 要取的内容</button>
            <p class="wf-hint">从用户这句话里取。「选第几个」给出 <code v-pre>{{节点.data.名称}}</code>（从 1 数）和 <code v-pre>名称_index</code>（从 0 数，给工具用）。</p>
          </template>

          <template v-else-if="selected.data.type === 'SET'">
            <label class="wf-field">变量名（英文）<input v-model.trim="selected.data.config.name" type="text" maxlength="40" autocomplete="off"></label>
            <label class="wf-field">做什么
              <select v-model="selected.data.config.action">
                <option value="set">记下一个值</option>
                <option value="clear">清掉</option>
              </select>
            </label>
            <template v-if="selected.data.config.action !== 'clear'">
              <label class="wf-field">记什么<textarea v-model="selected.data.config.value" rows="3" maxlength="4000"></textarea></label>
              <label class="wf-field">保留几分钟（1～60）<input v-model.number="selected.data.config.minutes" type="number" min="1" max="60" inputmode="numeric"></label>
            </template>
            <p class="wf-hint">下一轮对话里用 <code v-pre>{{session.变量名}}</code> 读出来。值只写一个引用时，列表会原样记下。</p>
          </template>

          <template v-else-if="selected.data.type === 'FORM'">
            <label class="wf-field">给用户的话
              <textarea v-model="selected.data.config.text" rows="3" maxlength="4000"></textarea>
            </label>
            <fieldset v-for="(f, i) in selected.data.config.fields" :key="i" class="wf-row">
              <legend>字段 {{ i + 1 }}</legend>
              <label>名称（给用户看）<input v-model="f.label" type="text" maxlength="20" autocomplete="off"></label>
              <label>代号（英文）<input v-model="f.name" type="text" maxlength="40" autocomplete="off"></label>
              <label>类型
                <select v-model="f.kind">
                  <option value="text">文字</option>
                  <option value="number">数字</option>
                  <option value="phone">电话</option>
                  <option value="date">日期</option>
                  <option value="choice">单选</option>
                </select>
              </label>
              <label v-if="f.kind === 'choice'">可选项（逗号分开）<input v-model="f.choices" type="text" maxlength="300" autocomplete="off"></label>
              <button type="button" class="wf-link danger" :disabled="selected.data.config.fields.length <= 1" @click="selected.data.config.fields.splice(i, 1)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" :disabled="selected.data.config.fields.length >= 8" @click="addFormField">添加字段</button>
            <p class="wf-hint">填到的值这样引用：<code v-pre>{{节点.data.代号}}</code>。用户回「取消」走取消出口；10 分钟没填完作废。</p>
          </template>

          <template v-else-if="selected.data.type === 'OPTIONS'">
            <label class="wf-field">问用户什么<textarea v-model="selected.data.config.text" rows="3" maxlength="4000"></textarea></label>
            <fieldset v-for="(o, i) in selected.data.config.options" :key="o.port" class="wf-row">
              <legend>选项 {{ i + 1 }}</legend>
              <label>显示的文字<input v-model="o.label" type="text" maxlength="40" autocomplete="off"></label>
              <button type="button" class="wf-link danger" @click="removeOption(i)">移除</button>
            </fieldset>
            <button type="button" class="wf-btn" :disabled="(selected.data.config.options?.length || 0) >= 8" @click="addOption">添加选项</button>
            <p class="wf-hint">发出问题和带序号的选项后本轮结束。用户点选、回序号或回文字就走那条线；回别的当新问题。选了什么用 <code>{{ '{' + '{' + selected.id + '.choice}' + '}' }}</code> 读。</p>
          </template>

          <template v-else-if="selected.data.type === 'HANDOFF'">
            <label class="wf-field">给用户的话<textarea v-model="selected.data.config.text" rows="3" maxlength="4000"></textarea></label>
            <label class="wf-field">通知值班群（可不填）<input v-model.trim="selected.data.config.webhook" type="url" autocomplete="off" placeholder="飞书、钉钉或企业微信的群机器人地址"></label>
            <p class="wf-hint">群里会收到工作流名、来源和问题（手机号等打码）。试运行默认不发。地址含密钥，不进模板。</p>
          </template>

          <template v-else-if="selected.data.type === 'REWRITE'">
            <p class="wf-hint">用户追问时常说「它」「那个」，单看这一句查不到资料。这个节点先结合前面的对话，把这句话补完整，后面的节点用补完整的话去查。</p>
            <dl class="wf-example">
              <dt>上一句</dt><dd>商场有火锅店吗？</dd>
              <dt>这一句</dt><dd>它几点关门？</dd>
              <dt class="out">改写成</dt><dd class="out">商场火锅店几点关门？</dd>
            </dl>
            <p class="wf-hint">放在查知识库的节点前面。第一句话没有前文，原样通过，不调用模型；追问时会多调一次模型。</p>
          </template>

          <template v-else-if="selected.data.type === 'FAQ' || selected.data.type === 'RETRIEVE' || selected.data.type === 'ENTITY'">
            <fieldset class="wf-row wf-kb">
              <legend>查哪些知识库</legend>
              <div class="wf-kb-head">
                <span>已选 {{ selectedKbs.length }} 个</span>
                <button v-if="selectedKbs.length" type="button" class="wf-link" @click="selected.data.config.knowledgeBaseIds = []">清空</button>
              </div>
              <input v-if="knowledgeChoices.length > KB_PAGE_SIZE" v-model.trim="kbQuery" type="search" class="wf-kb-search"
                     placeholder="搜索知识库名称" aria-label="搜索知识库名称" autocomplete="off">
              <div class="wf-kb-list">
                <label v-for="kb in pagedKbs" :key="kb.id" class="wf-check wf-kb-item" :class="{ on: selectedKbs.includes(kb.id) }" :title="kb.name">
                  <input type="checkbox" :value="kb.id" :checked="selectedKbs.includes(kb.id)" @change="toggleKb(kb.id, $event.target.checked)">
                  <span class="wf-kb-name">{{ kb.name }}</span>
                </label>
              </div>
              <p v-if="!knowledgeChoices.length" class="wf-hint">还没有可用的知识库。</p>
              <p v-else-if="!filteredKbs.length" class="wf-hint">没有匹配的知识库。</p>
              <div v-if="filteredKbs.length > KB_PAGE_SIZE" class="wf-kb-pager">
                <span>共 {{ filteredKbs.length }} 个</span>
                <button type="button" class="wf-kb-page" :disabled="kbPage <= 1" aria-label="上一页" @click="kbPage--">‹</button>
                <span>{{ kbPage }} / {{ kbPages }}</span>
                <button type="button" class="wf-kb-page" :disabled="kbPage >= kbPages" aria-label="下一页" @click="kbPage++">›</button>
              </div>
            </fieldset>
            <label v-if="selected.data.type === 'FAQ'" class="wf-field">直答门槛（0.5～1，不填用默认）
              <input :value="selected.data.config.threshold ?? ''" type="number" min="0.5" max="1" step="0.01" inputmode="decimal" @change="setThreshold($event.target.value)">
            </label>
            <p class="wf-hint">{{ selected.data.type === 'FAQ' ? '命中时不参考历史，直接回复标准答案和图片，不调用模型。' : selected.data.type === 'ENTITY' ? '问店铺、楼层、电话这类问题时，直接按知识库的名单回答，不调用模型。后面接「回复」节点。' : '查到的资料交给下游的大模型节点。' }}</p>
          </template>

          <template v-if="selected.data.type === 'LLM' || selected.data.type === 'CLASSIFY' || selected.data.type === 'REWRITE' || (selected.data.type === 'EXTRACT' && selected.data.config.fields.some(f => f.kind === 'custom'))">
            <label class="wf-field">用哪个模型
              <select :value="selected.data.config.providerId || ''" @change="setProvider($event.target.value)">
                <option value="">网关的默认对话模型</option>
                <option v-for="m in resources.models" :key="m.id" :value="m.id">{{ m.name }}</option>
              </select>
            </label>
            <label v-if="channelModels.length > 1" class="wf-field">通道里的型号
              <select :value="selected.data.config.model || ''" @change="selected.data.config.model = $event.target.value">
                <option value="">通道默认</option>
                <option v-for="m in channelModels" :key="m" :value="m">{{ m }}</option>
              </select>
            </label>
          </template>

          <fieldset v-if="['TOOL', 'HTTP', 'LLM'].includes(selected.data.type)" class="wf-row">
            <legend>失败时</legend>
            <label>重试几次（0～3）<input v-model.number="selected.data.config.retry" type="number" min="0" max="3" inputmode="numeric" placeholder="0"></label>
            <label>默认值（填了就按成功继续）<input v-model="selected.data.config.fallback" type="text" maxlength="500" autocomplete="off" placeholder="不填走「出错」"></label>
          </fieldset>

          <p v-if="['REPLY', 'TEMPLATE', 'LLM', 'HTTP'].includes(selected.data.type) && !selected.data.config.from" class="wf-hint">
            可以引用：<code v-for="v in references" :key="v" class="wf-ref">{{ v }}</code>
          </p>

          <label v-for="port in portsOf(selected.data.type, selected.data.config)" :key="port" class="wf-field">
            「{{ portLabel(selected.data.type, port, selected.data.config) }}」的下一步
            <select :value="targetOf(selected.id, port)" @change="setTarget(selected.id, port, $event.target.value)">
              <option value="">未连接</option>
              <option v-for="n in targetsFor(selected.id)" :key="n.id" :value="n.id">{{ NODE_TYPES[n.data.type].label }} {{ n.id }}</option>
            </select>
          </label>

          <form v-if="!['START', 'END'].includes(selected.data.type)" class="wf-try" aria-labelledby="wf-try-title" @submit.prevent="runNode">
            <h3 id="wf-try-title">只试这一步</h3>
            <label class="wf-field">问题<input ref="probeInput" v-model.trim="probe" type="text" required maxlength="4000" autocomplete="off" :placeholder="testDrawer?.lastQuestion() || '例如：停车怎么收费'"></label>
            <label v-for="key in nodeVariables" :key="key" class="wf-field">上一步的值 <code>{{ key }}</code>
              <input v-model="mockValues[key]" :name="key" type="text" autocomplete="off">
            </label>
            <button type="submit" class="wf-btn" :disabled="running">{{ running ? '运行中…' : '试这一步' }}</button>
            
            <div role="status">
              <template v-if="nodeResult?.step.nodeId === selected.id">
                <p class="wf-note">走向：{{ portLabel(selected.data.type, nodeResult.step.port, selected.data.config) || '结束' }}（{{ nodeResult.step.ms }} ms）</p>
                <p v-if="nodeResult.step.detail" class="wf-hint">{{ nodeResult.step.detail }}</p>
                <div v-if="nodeOutput" class="wf-reply wf-md" v-html="renderMarkdown(nodeOutput)"></div>
              </template>
            </div>
          </form>
        </section>
        <p v-else class="wf-card wf-hint">点一个节点改设置。</p>

        <section v-if="issues" class="wf-card" aria-live="polite">
          <h2>校验</h2>
          <p v-if="!issues.length" class="wf-ok">没有问题。</p>
          <ul v-else class="wf-path">
            <li v-for="(issue, i) in issues" :key="i">
              <button v-if="issue.nodeId" type="button" class="wf-link" @click="selectedId = issue.nodeId">{{ issue.nodeId }}</button>
              {{ issue.message }}
            </li>
          </ul>
        </section>
      </aside>

      <WorkflowTestDrawer v-if="testOpen" ref="testDrawer" :workflow-id="id" :definition="() => definition" :declared-inputs="declaredInputs"
                          :has-tools="hasTools" @close="testOpen = false" @result="onTestResult" @focus="focusNode" @failed="validate" />
    </div>

    <WorkflowEnvDialog ref="envDialog" :workflow-id="id" @saved="list => (envNames = list.map(v => v.name))" />

    <dialog ref="templateDialog" class="wf-dialog wf-small" aria-labelledby="wf-tpl-title" closedby="any">
      <form class="wf-dialog-body" @submit.prevent="saveTemplate">
        <h2 id="wf-tpl-title">存为模板</h2>
        <p class="wf-hint">只存流程，不带知识库、工具和模型。</p>
        <label class="wf-field">模板名称<input v-model.trim="template.name" type="text" maxlength="100" required autocomplete="off"></label>
        <label class="wf-field">分类
          <select v-model="template.category">
            <option v-for="c in TEMPLATE_CATEGORIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </label>
        <p v-if="dialogError" class="wf-error" role="alert">{{ dialogError }}</p>
        <div class="wf-actions">
          <button type="button" class="wf-btn" @click="templateDialog.close()">取消</button>
          <button type="submit" class="wf-btn primary" :disabled="busy">保存</button>
        </div>
      </form>
    </dialog>

    <WorkflowContextMenu ref="contextMenu" />
    <WorkflowVersionsDialog ref="versionsDialog" :workflow-id="id" :release="release" :archived="archived || access !== 'OWNER'" @changed="onReleaseChanged" />
  </main>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { BaseEdge, getSmoothStepPath, Handle, Position, useVueFlow, VueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import { http } from '../api/http'
import { confirmDialog, promptDialog } from '../composables/useConfirm'
import { useToast } from '../composables/useToast'
import WorkflowTestDrawer from '../components/WorkflowTestDrawer.vue'
import WorkflowPalette from '../components/WorkflowPalette.vue'
import { NODE_GROUPS, NODE_INFO } from '../utils/nodeCatalog'
import WorkflowHttpFields from '../components/WorkflowHttpFields.vue'
import WorkflowEnvDialog from '../components/WorkflowEnvDialog.vue'
import WorkflowToolPicker from '../components/WorkflowToolPicker.vue'
import WorkflowContextMenu from '../components/WorkflowContextMenu.vue'
import { downloadWorkflow } from '../utils/workflowFile'
import WorkflowVersionsDialog from '../components/WorkflowVersionsDialog.vue'
import { renderMarkdown } from '../utils/markdown'
import { edgeOf, flowNode, fromDefinition, NODE_TONES, NODE_TYPES, portLabel, portsOf, toDefinition } from '../utils/workflowGraph'
import { layoutWorkflow } from '../utils/workflowLayout'
import { routeEdges } from '../utils/workflowRouting'

const resources = reactive({ knowledgeBases: [], models: [], tools: [], workflows: [], agents: [] })
const KINDS = { choice: '选第几个', number: '数字', phone: '手机号', plate: '车牌号', date: '日期', custom: '自定义（用模型）' }
const OPS = { eq: '等于', ne: '不等于', contains: '包含', gt: '大于', lt: '小于', empty: '为空', notEmpty: '不为空' }

// 节点量好尺寸后才能按内容缩放；加载是异步的，所以每次载入图时重新适应一次
const { findNode, fitView, getSelectedNodes, onNodeDragStart, onNodeDragStop, onNodesInitialized, screenToFlowCoordinate, zoomIn, zoomOut } = useVueFlow('wf-canvas')
let needFit = false
onNodesInitialized(() => {
  if (!needFit) return
  needFit = false
  fitView({ padding: 0.12, maxZoom: 1 })
})

const nodes = ref([])
const edges = ref([])
const selectedId = ref('')
const revision = ref(0)
const savedJson = ref('')
const saving = ref(false)
const running = ref(false)
const error = ref('')
const testOpen = ref(false)
const testDrawer = ref(null)
const probe = ref('')
const result = ref(null)
const issues = ref(null)

// ---------- 运行数据（热力图） ----------
const heatOn = ref(false)
const heat = ref({ total: 0, nodes: {}, edges: {} })
async function toggleHeat() {
  if (heatOn.value) {
    heatOn.value = false
    return
  }
  const res = await http.get(`/api/workflows/${id}/node-stats`, { days: 7 })
  if (!res.success) {
    showToast(res.message || '读取运行数据失败', 'error')
    return
  }
  heat.value = {
    total: res.data.total,
    nodes: Object.fromEntries(res.data.nodes.map(n => [n.nodeId, n])),
    edges: Object.fromEntries(res.data.edges.map(e => [`${e.source}|${e.port}|${e.target}`, e.count]))
  }
  heatOn.value = true
  if (!res.data.total) showToast('最近 7 天还没有线上调用', 'info')
}
function heatText(nodeId) {
  const n = heat.value.nodes[nodeId]
  if (!n) return '7 天内没走过'
  const rate = n.errors ? ` · 出错 ${Math.round(n.errors / n.count * 100)}%` : ''
  return `${n.count} 次 · ${n.avgMs < 1000 ? n.avgMs + ' ms' : (n.avgMs / 1000).toFixed(1) + ' 秒'}${rate}`
}
function heatTone(nodeId) {
  const n = heat.value.nodes[nodeId]
  if (!n) return 'idle'
  if (n.errors / n.count > 0.2) return 'bad'
  return n.avgMs > 3000 ? 'slow' : 'ok'
}
// 连线越粗走的人越多，没走过的淡掉
function edgeHeat(edge) {
  const count = heat.value.edges[`${edge.source}|${edge.sourceHandleId || 'next'}|${edge.target}`] || 0
  return count
    ? { strokeWidth: 1.5 + 4 * count / Math.max(1, heat.value.total), stroke: 'var(--accent-blue)' }
    : { opacity: 0.25 }
}

const route = useRoute()
const router = useRouter()
const { showToast } = useToast()
const id = route.params.id
const name = ref('')
const status = ref('ACTIVE')
const latestVersion = ref(null)
const conflict = ref(false)
const saveFailed = ref(false)
const publishing = ref(false)
const loaded = ref(false)
// 当前账号的权限：OWNER / EDIT / VIEW（协作者）
const access = ref('OWNER')
const archived = computed(() => status.value === 'ARCHIVED' || access.value === 'VIEW')
let savedName = ''

// 键盘选中节点（Tab 到节点后按回车）也要打开右侧设置
watch(() => getSelectedNodes.value[0]?.id, id => { if (id) selectedId.value = id })

const definition = computed(() => toDefinition(nodes.value, edges.value))
const dirty = computed(() => JSON.stringify(definition.value) !== savedJson.value)
const stateText = computed(() => {
  if (!loaded.value) return '加载中…'
  if (saving.value) return '保存中…'
  return dirty.value ? '有改动未保存' : '草稿已保存'
})
const selected = computed(() => nodes.value.find(n => n.id === selectedId.value))
const ranIds = computed(() => new Set((result.value?.path || []).map(s => s.nodeId)))
const badIds = computed(() => new Set((issues.value || []).map(i => i.nodeId).filter(Boolean)))
const declaredInputs = computed(() => nodes.value.find(n => n.data.type === 'START')?.data.config.inputs?.filter(i => i.name) || [])
const variables = computed(() => [
  { key: `${startId()}|message`, label: '问题' },
  ...declaredInputs.value.map(i => ({ key: `${startId()}|inputs.${i.name}`, label: i.name })),
  ...nodes.value.filter(n => n.data.type === 'TOOL').flatMap(n => [
    { key: `${n.id}|text`, label: `${n.id} 的结果文字` },
    { key: `${n.id}|data`, label: `${n.id} 结果里的字段` }
  ]),
  ...nodes.value.filter(n => n.data.type === 'EXTRACT').flatMap(n => extractKeys(n).map(k => ({ key: `${n.id}|data.${k}`, label: `${n.id} 取到的 ${k}` }))),
  ...nodes.value.filter(n => n.data.type === 'FORM').flatMap(n => (n.data.config.fields || []).map(f => ({ key: `${n.id}|data.${f.name}`, label: `${n.id} 填的 ${f.label || f.name}` }))),
  ...sessionNames.value.flatMap(name => [
    { key: `session|${name}`, label: `记下的 ${name}` },
    { key: `session|${name}.size`, label: `记下的 ${name} 有几条` }
  ])
])
const answerNodes = computed(() => nodes.value.filter(n => ['FAQ', 'ENTITY', 'LLM', 'TEMPLATE', 'SUBFLOW', 'AGENT'].includes(n.data.type)))
const callableWorkflows = computed(() => (resources.workflows || []).filter(w => w.id !== id))
const workflowChoices = computed(() => callableWorkflows.value.map(w => ({
  name: w.id, label: w.name, description: w.description || '没有说明', source: w.online ? '' : '未上线', disabled: !w.online
})))
const agentChoices = computed(() => (resources.agents || []).map(a => ({
  name: a.id, label: a.name, description: a.description || '没有说明', source: a.tag
})))
function addArg(input) {
  const name = input.value.trim()
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(name)) return showToast('变量名只能用英文、数字、下划线', 'error')
  const config = selected.value.data.config
  config.args = { [name]: '', ...config.args }
  input.value = ''
}
const retrieveNodes = computed(() => nodes.value.filter(n => n.data.type === 'RETRIEVE'))
const references = computed(() => {
  const list = []
  for (const n of nodes.value) {
    if (n.id === selectedId.value) continue
    if (n.data.type === 'START') {
      list.push(`{{${n.id}.message}}`)
      for (const i of n.data.config.inputs || []) if (i.name) list.push(`{{${n.id}.inputs.${i.name}}}`)
    } else if (n.data.type === 'FAQ' || n.data.type === 'ENTITY') list.push(`{{${n.id}.answer}}`)
    else if (n.data.type === 'OPTIONS') list.push(`{{${n.id}.choice}}`)
    else if (n.data.type === 'FORM') for (const f of n.data.config.fields || []) list.push(`{{${n.id}.data.${f.name}}}`)
    else if (['RETRIEVE', 'LLM', 'TEMPLATE', 'TOOL', 'REWRITE', 'SUBFLOW', 'AGENT'].includes(n.data.type)) list.push(`{{${n.id}.text}}`)
    else if (n.data.type === 'EXTRACT') for (const k of extractKeys(n)) list.push(`{{${n.id}.data.${k}}}`)
    else if (n.data.type === 'HTTP' || n.data.type === 'LOOP') list.push(`{{${n.id}.text}}`, `{{${n.id}.data.字段}}`)
    else if (n.data.type === 'TRANSFORM') for (const o of n.data.config.outputs || []) if (o.name) list.push(`{{${n.id}.data.${o.name}}}`)
  }
  for (const name of sessionNames.value) list.push(`{{session.${name}}}`)
  for (const name of envNames.value) list.push(`{{env.${name}}}`)
  return list
})

const hasTools = computed(() => nodes.value.some(n => ['TOOL', 'HTTP', 'LOOP', 'SUBFLOW', 'AGENT'].includes(n.data.type)))
const envDialog = ref(null)
const envNames = ref([])
// 能给出列表的上游节点和会话变量
const listSources = computed(() => [
  ...nodes.value.filter(n => n.id !== selectedId.value && ['TOOL', 'HTTP', 'LOOP', 'EXTRACT', 'TRANSFORM'].includes(n.data.type))
    .map(n => ({ id: n.id, label: `${NODE_TYPES[n.data.type].label} ${n.id}` })),
  { id: 'session', label: '会话变量' }
])

function setList(key, value) {
  const config = selected.value.data.config
  config.list = { from: '', field: '', ...config.list, [key]: value }
}
const selectedKbs = computed(() => selected.value?.data.config.knowledgeBaseIds || [])
// 已选但现在无权使用或被删掉的知识库也要列出来，好取消勾选
const knowledgeChoices = computed(() => [
  ...resources.knowledgeBases,
  ...selectedKbs.value.filter(id => !resources.knowledgeBases.some(k => k.id === id)).map(id => ({ id, name: `无权使用或已删除（${id}）` }))
])
// 知识库多时搜索加分页；已选的排前面，打开节点就能看到
const KB_PAGE_SIZE = 8
const kbQuery = ref('')
const kbPage = ref(1)
const kbOrder = ref([])
watch(selectedId, () => {
  kbQuery.value = ''
  kbPage.value = 1
  kbOrder.value = [...selectedKbs.value]
}, { immediate: true })
const filteredKbs = computed(() => {
  const q = kbQuery.value.toLowerCase()
  const list = q ? knowledgeChoices.value.filter(k => (k.name || '').toLowerCase().includes(q)) : knowledgeChoices.value
  const first = new Set(kbOrder.value)
  return [...list.filter(k => first.has(k.id)), ...list.filter(k => !first.has(k.id))]
})
const kbPages = computed(() => Math.max(1, Math.ceil(filteredKbs.value.length / KB_PAGE_SIZE)))
const pagedKbs = computed(() => filteredKbs.value.slice((kbPage.value - 1) * KB_PAGE_SIZE, kbPage.value * KB_PAGE_SIZE))
watch(kbQuery, () => { kbPage.value = 1 })
watch(kbPages, n => { if (kbPage.value > n) kbPage.value = n })
const channelModels = computed(() => resources.models.find(m => m.id === selected.value?.data.config.providerId)?.models || [])

function toggleKb(kbId, on) {
  const config = selected.value.data.config
  config.knowledgeBaseIds = on ? [...selectedKbs.value, kbId] : selectedKbs.value.filter(k => k !== kbId)
}

function setThreshold(value) {
  const config = selected.value.data.config
  if (value === '') delete config.threshold
  else config.threshold = Math.min(1, Math.max(0.5, Number(value)))
}

function setProvider(providerId) {
  const config = selected.value.data.config
  config.providerId = providerId
  config.model = ''
}

function addField() {
  const fields = selected.value.data.config.fields
  fields.push({ name: freeName('field', fields.map(f => f.name)), kind: 'custom', description: '' })
}

function setTool(name) {
  const config = selected.value.data.config
  config.tool = name
  const params = resources.tools.find(t => t.name === name)?.params || []
  const device = declaredInputs.value.some(i => i.name === 'nav_device') ? `{{${startId()}.inputs.nav_device}}` : ''
  config.args = Object.fromEntries(params.map(k => [k, config.args?.[k] || (k === 'device_id' ? device : '')]))
}

const isToolData = c => c.left.field.startsWith('data.') && nodes.value.find(n => n.id === c.left.from)?.data.type === 'TOOL'
const leftKey = c => `${c.left.from}|${isToolData(c) ? 'data' : c.left.field}`
const sessionNames = computed(() => [...new Set(nodes.value.filter(n => n.data.type === 'SET' && n.data.config.name).map(n => n.data.config.name))])
const extractKeys = n => (n.data.config.fields || []).filter(f => f.name).flatMap(f => f.kind === 'choice' ? [f.name, `${f.name}_index`] : [f.name])

function setLeft(c, key) {
  const [from, field] = key.split('|')
  c.left = { from, field: field === 'data' ? 'data.' : field }
}

function addIntent() {
  const intents = selected.value.data.config.intents
  intents.push({ port: freeName('intent', intents.map(c => c.port)), description: '' })
}

function removeIntent(i) {
  const [gone] = selected.value.data.config.intents.splice(i, 1)
  edges.value = edges.value.filter(e => !(e.source === selectedId.value && e.sourceHandle === gone.port))
}

function renameIntent(c, event) {
  const name = event.target.value.trim()
  const taken = selected.value.data.config.intents.some(x => x !== c && x.port === name)
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(name) || ['unknown', 'error'].includes(name) || taken) {
    error.value = '代号只能用字母、数字、下划线和横线，不能重复，不能叫 unknown、error。'
    event.target.value = c.port
    return
  }
  error.value = ''
  const id = selectedId.value
  edges.value = edges.value.map(e => (e.source === id && e.sourceHandle === c.port ? edgeOf(id, name, e.target) : e))
  c.port = name
}

function setReplySource(value) {
  const config = selected.value.data.config
  if (value) {
    config.from = value
    delete config.text
  } else {
    delete config.from
    config.text = ''
  }
}

function summary(data) {
  if (data.type === 'REPLY') return data.config.from ? `回复 ${data.config.from} 的回答` : data.config.text || '（还没写内容）'
  if (data.type === 'TEMPLATE') return data.config.text || '（还没写内容）'
  if (data.type === 'LLM') return data.config.evidence ? `只按 ${data.config.evidence} 的资料回答` : '直接让模型回答'
  if (data.type === 'CLASSIFY') return `${data.config.intents?.length || 0} 个意图`
  if (data.type === 'TOOL') return data.config.tool || '（还没选工具）'
  if (data.type === 'NAVIGATE') return '请删除，换成工具节点'
  if (data.type === 'SUBFLOW') return resources.workflows.find(w => w.id === data.config.workflowId)?.name || '（还没选工作流）'
  if (data.type === 'AGENT') return resources.agents.find(a => a.id === data.config.agentId)?.name || '（还没选智能体）'
  if (data.type === 'EXTRACT') return (data.config.fields || []).map(f => KINDS[f.kind] || f.name).join('、') || '（还没填）'
  if (data.type === 'SET') return data.config.name ? `${data.config.action === 'clear' ? '清掉' : '记下'} ${data.config.name}` : '（还没填变量名）'
  if (data.type === 'FORM') return (data.config.fields || []).map(f => f.label).filter(Boolean).join('、') || '（还没写字段）'
  if (data.type === 'OPTIONS') return (data.config.options || []).map(o => o.label).filter(Boolean).join(' / ') || '（还没写选项）'
  if (data.type === 'HANDOFF') return data.config.text || '（还没写内容）'
  if (data.type === 'REWRITE') return '把追问补成完整问题'
  if (data.type === 'HTTP') return data.config.url ? `${data.config.method || 'GET'} ${data.config.url}` : '（还没填地址）'
  if (data.type === 'TRANSFORM') return (data.config.outputs || []).map(o => o.name).filter(Boolean).join('、') || '（还没填）'
  if (data.type === 'LOOP') return data.config.list?.from ? `逐项处理 ${data.config.list.from}.${data.config.list.field}` : '（还没选列表）'
  if (data.type === 'FAQ' || data.type === 'RETRIEVE' || data.type === 'ENTITY') {
    const ids = data.config.knowledgeBaseIds || []
    if (!ids.length) return '（还没选知识库）'
    return ids.map(k => resources.knowledgeBases.find(x => x.id === k)?.name || '不可用').join('、')
  }
  if (data.type === 'BRANCH') return `${data.config.cases?.length || 0} 个条件`
  if (data.type === 'START') return `${data.config.inputs?.length || 0} 个输入变量`
  return '返回回复'
}

function startId() {
  return nodes.value.find(n => n.data.type === 'START')?.id || 'start'
}

function freeName(prefix, used) {
  let i = 1
  while (used.includes(`${prefix}${i}`)) i += 1
  return `${prefix}${i}`
}

function addNode(type, position) {
  const id = freeName(type.toLowerCase(), nodes.value.map(n => n.id))
  const config = type === 'REPLY' || type === 'TEMPLATE' ? { text: '' }
    : type === 'LLM' ? { prompt: '', inheritAgentPrompt: false, useHistory: true, evidence: '' }
    : type === 'FAQ' || type === 'RETRIEVE' || type === 'ENTITY' ? { knowledgeBaseIds: [] }
    : type === 'FORM' ? { text: '请填一下信息', fields: [{ name: 'name', label: '姓名', kind: 'text' }, { name: 'phone', label: '电话', kind: 'phone' }] }
    : type === 'OPTIONS' ? { text: '请问您要咨询哪一类？', options: [{ port: 'opt1', label: '选项一' }, { port: 'opt2', label: '选项二' }] }
    : type === 'HTTP' ? { method: 'GET', url: '', headers: [], body: '' }
    : type === 'TRANSFORM' ? { outputs: [{ name: 'r1', expression: '' }] }
    : type === 'LOOP' ? { list: { from: '', field: '' }, action: 'http', method: 'GET', url: '', headers: [], args: {}, max: 10, parallel: true }
    : type === 'HANDOFF' ? { text: '已为您转人工客服，请稍候。', webhook: '' }
    : type === 'CLASSIFY' ? { intents: [{ port: 'intent1', description: '' }] }
    : type === 'TOOL' ? { tool: '', args: {} }
    : type === 'SUBFLOW' ? { workflowId: '', message: '', args: {} }
    : type === 'AGENT' ? { agentId: '', message: '' }
    : type === 'EXTRACT' ? { fields: [{ name: 'choice', kind: 'choice', description: '' }] }
    : type === 'SET' ? { name: '', action: 'set', value: '', minutes: 10 }
    : type === 'BRANCH' ? { cases: [{ port: 'case1', left: { from: startId(), field: 'message' }, op: 'contains', right: '' }] }
      : {}
  const offset = nodes.value.length * 24
  nodes.value.push(flowNode(id, type, config, position || { x: 200 + offset, y: 80 + offset }))
  selectedId.value = id
}

const DRAG_TYPE = 'application/x-wf-node'
function onDragOver(event) {
  if (archived.value || !event.dataTransfer.types.includes(DRAG_TYPE)) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
}
// 拖到画布哪里就放在哪里
function onDrop(event) {
  const type = event.dataTransfer.getData(DRAG_TYPE)
  if (!type || archived.value) return
  event.preventDefault()
  const point = screenToFlowCoordinate({ x: event.clientX, y: event.clientY })
  addNode(type, { x: point.x - 80, y: point.y - 20 })
}

function removeSelected() {
  const id = selectedId.value
  edges.value = edges.value.filter(e => e.source !== id && e.target !== id)
  nodes.value = nodes.value.filter(n => n.id !== id)
  selectedId.value = ''
}

function addInput() {
  const config = selected.value.data.config
  config.inputs ||= []
  config.inputs.push({ name: freeName('var', config.inputs.map(i => i.name)), type: 'string', required: false })
}

function addCase() {
  const cases = selected.value.data.config.cases
  cases.push({ port: freeName('case', cases.map(c => c.port)), left: { from: startId(), field: 'message' }, op: 'contains', right: '' })
}

function removeCase(i) {
  const [gone] = selected.value.data.config.cases.splice(i, 1)
  edges.value = edges.value.filter(e => !(e.source === selectedId.value && e.sourceHandle === gone.port))
}

function addFormField() {
  const fields = selected.value.data.config.fields
  fields.push({ name: freeName('field', fields.map(f => f.name)), label: '', kind: 'text' })
}

function addOption() {
  const options = selected.value.data.config.options
  options.push({ port: freeName('opt', options.map(o => o.port)), label: '' })
}

function removeOption(i) {
  const [gone] = selected.value.data.config.options.splice(i, 1)
  edges.value = edges.value.filter(e => !(e.source === selectedId.value && e.sourceHandle === gone.port))
}

function renamePort(c, event) {
  const name = event.target.value.trim()
  const taken = selected.value.data.config.cases.some(x => x !== c && x.port === name)
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(name) || name === 'default' || taken) {
    error.value = '出口名只能用字母、数字、下划线和横线，不能重复，不能叫 default。'
    event.target.value = c.port
    return
  }
  error.value = ''
  const id = selectedId.value
  edges.value = edges.value.map(e => (e.source === id && e.sourceHandle === c.port ? edgeOf(id, name, e.target) : e))
  c.port = name
}

function targetOf(id, port) {
  return edges.value.find(e => e.source === id && e.sourceHandle === port)?.target || ''
}

function targetsFor(id) {
  return nodes.value.filter(n => n.id !== id && n.data.type !== 'START')
}

function setTarget(source, port, target) {
  const rest = edges.value.filter(e => !(e.source === source && e.sourceHandle === port))
  edges.value = target ? [...rest, edgeOf(source, port, target)] : rest
}

function onConnect(c) {
  if (c.source && c.target && c.source !== c.target) setTarget(c.source, c.sourceHandle || 'next', c.target)
}

function show(def) {
  const flow = fromDefinition(def)
  nodes.value = flow.nodes
  edges.value = flow.edges
  selectedId.value = ''
  result.value = null
  issues.value = null
  needFit = true
}

function apply(detail) {
  revision.value = detail.revision
  name.value = detail.name
  savedName = detail.name
  status.value = detail.status
  access.value = detail.access || 'OWNER'
  latestVersion.value = detail.latestVersion
  applyRelease(detail)
}

async function load() {
  error.value = ''
  const res = await http.get(`/api/workflows/${id}`)
  http.get(`/api/workflows/${id}/env`).then(r => { if (r.success) envNames.value = r.data.map(v => v.name) })
  if (!res.success) {
    error.value = res.message || '加载失败'
    return
  }
  loaded.value = false
  apply(res.data)
  show(res.data.definition)
  savedJson.value = JSON.stringify(definition.value)
  clearTimeout(recordTimer)
  steps.value = [savedJson.value]
  stepAt.value = 0
  conflict.value = false
  saveFailed.value = false
  loaded.value = true
  http.get('/api/workflows/resources', { workflowId: id }).then(r => {
    if (r.success) Object.assign(resources, r.data)
    else showToast(r.message || '知识库和工具列表加载失败', 'error')
  })
}

function reload() {
  load()
}

// 保存串行执行：上一次没回来时等它，避免自己和自己冲突
let pending = null
let timer = null

async function save() {
  clearTimeout(timer)
  if (pending) await pending
  if (!loaded.value || !dirty.value || archived.value || conflict.value) return !dirty.value
  pending = write()
  const ok = await pending
  pending = null
  return ok
}

async function write() {
  saving.value = true
  const body = JSON.stringify(definition.value)
  const res = await http.put(`/api/workflows/${id}/draft`, { revision: revision.value, definition: JSON.parse(body) })
  saving.value = false
  if (!res.success) {
    saveFailed.value = true
    // 修订对不上时服务端返回 409 的固定文案
    if ((res.message || '').includes('别处修改')) conflict.value = true
    else error.value = res.message || '保存失败，改动还在页面上。'
    return false
  }
  saveFailed.value = false
  error.value = ''
  revision.value = res.data.revision
  savedJson.value = body
  return true
}

watch(() => JSON.stringify(definition.value), json => {
  if (!loaded.value || json === savedJson.value) return
  issues.value = null
  clearTimeout(timer)
  timer = setTimeout(save, 800)
})

async function rename() {
  if (!name.value || name.value === savedName) {
    name.value = savedName
    return
  }
  const res = await http.patch(`/api/workflows/${id}`, { name: name.value })
  if (!res.success) {
    showToast(res.message || '改名失败', 'error')
    name.value = savedName
    return
  }
  savedName = res.data.name
}

async function saveAsCopy() {
  const def = JSON.parse(JSON.stringify(definition.value))
  const created = await http.post('/api/workflows', { name: `${savedName.slice(0, 94)}（副本）`, template: 'BLANK' })
  if (!created.success) {
    showToast(created.message || '另存失败', 'error')
    return
  }
  const res = await http.put(`/api/workflows/${created.data.id}/draft`, { revision: created.data.revision, definition: def })
  if (!res.success) {
    showToast(res.message || '另存失败', 'error')
    return
  }
  savedJson.value = JSON.stringify(definition.value)
  // 同一个组件换 id 不会重建，整页打开新副本
  window.location.assign(`/workflows/${created.data.id}`)
}

async function validate() {
  error.value = ''
  const res = await http.post(`/api/workflows/${id}/validate`, { definition: definition.value })
  if (res.success) issues.value = res.data
  else error.value = res.message || '校验失败'
  return res.success ? res.data : null
}

async function publish() {
  if (!(await save())) return
  const found = await validate()
  if (!found) return
  if (found.length) {
    showToast(`还有 ${found.length} 个问题，先处理完再发布`, 'error')
    return
  }
  const note = await promptDialog({ title: '发布新版本', message: '发布后这个版本不会再变。已绑定的智能体不会自动升级。', placeholder: '版本说明（可不填）', confirmText: '发布' })
  if (note === null) return
  publishing.value = true
  const res = await http.post(`/api/workflows/${id}/versions`, { revision: revision.value, note })
  publishing.value = false
  if (!res.success) {
    error.value = res.message || '发布失败'
    return
  }
  latestVersion.value = res.data.version
  showToast(`已发布 v${res.data.version}`, 'success')
}

// ---------- 版本与上线 ----------
const versionsDialog = ref(null)
const release = reactive({ state: 'DRAFT', version: null, revision: 1 })
const releaseText = computed(() => {
  if (release.state === 'ONLINE') return `线上 v${release.version}`
  if (release.state === 'OFFLINE') return '已下线'
  return latestVersion.value ? `已发布 v${latestVersion.value}，未上线` : '未发布'
})

function openVersions() {
  versionsDialog.value.open()
}

function applyRelease(detail) {
  Object.assign(release, { state: detail.releaseState, version: detail.onlineVersion, revision: detail.releaseRevision })
}

function onReleaseChanged(detail) {
  applyRelease(detail)
  latestVersion.value = detail.latestVersion
}

const TEMPLATE_CATEGORIES = ['客服问答', '导购问路', '会员营销', '信息收集', '通用']
const templateDialog = ref(null)
const template = reactive({ name: '', category: '通用' })

function openTemplateDialog() {
  dialogError.value = ''
  Object.assign(template, { name: name.value, category: '通用' })
  templateDialog.value.showModal()
}

async function saveTemplate() {
  if (!(await save())) {
    dialogError.value = '草稿还没保存成功'
    return
  }
  busy.value = true
  const res = await http.post(`/api/workflows/${id}/template`, { ...template })
  busy.value = false
  if (!res.success) {
    dialogError.value = res.message || '保存失败'
    return
  }
  templateDialog.value.close()
  showToast('已存到「我的模板」', 'success')
}

function formatTime(value) {
  return value ? String(value).replace('T', ' ').slice(0, 16) : ''
}

function onTestResult(data) {
  result.value = data
  if (data) issues.value = null
}

/** 试运行里点某一步：选中节点并移到画布中间 */
function focusNode(nodeId) {
  if (!nodes.value.some(n => n.id === nodeId)) return
  selectedId.value = nodeId
  nextTick(() => fitView({ nodes: [nodeId], maxZoom: 1, duration: 300 }))
}

// ---------- 单节点调试 ----------
const mockValues = reactive({})
const nodeResult = ref(null)
// 这个节点用到的上游值；问题和本次输入来自试运行表单，不用在这里填
const nodeVariables = computed(() => {
  if (!selected.value) return []
  const config = selected.value.data.config
  const keys = new Set()
  const texts = [selected.value.data.type === 'REPLY' && config.from ? '' : config.text, config.prompt, ...Object.values(config.args || {})]
  for (const text of texts) {
    for (const m of String(text || '').matchAll(/\{\{\s*([A-Za-z0-9_-]+)\.([A-Za-z0-9_.-]+)\s*\}\}/g)) keys.add(`${m[1]}.${m[2]}`)
  }
  for (const c of config.cases || []) if (c.left) keys.add(`${c.left.from}.${c.left.field}`)
  if (config.from) keys.add(`${config.from}.${nodes.value.find(n => n.id === config.from)?.data.type === 'FAQ' || nodes.value.find(n => n.id === config.from)?.data.type === 'ENTITY' ? 'answer' : 'text'}`)
  if (config.evidence) keys.add(`${config.evidence}.text`)
  return [...keys].filter(k => !k.startsWith(`${startId()}.`) && !k.startsWith('item.'))
})
const nodeOutput = computed(() => nodeResult.value?.reply || nodeResult.value?.outputs.answer || nodeResult.value?.outputs.text || '')

async function runNode() {
  const question = probe.value || testDrawer.value?.lastQuestion()
  if (!question) {
    error.value = '先填一个问题'
    return
  }
  error.value = ''
  nodeResult.value = null
  running.value = true
  const res = await http.post(`/api/workflows/${id}/debug-node`, {
    definition: definition.value,
    nodeId: selectedId.value,
    message: question,
    inputs: testDrawer.value?.inputs() || {},
    variables: Object.fromEntries(nodeVariables.value.map(k => [k, mockValues[k] || ''])),
    realTools: testDrawer.value?.realTools || false,
    session: testDrawer.value?.session
  })
  running.value = false
  if (res.success) nodeResult.value = res.data
  else error.value = res.message || '运行失败'
}

// ---------- 撤销 / 重做 ----------
// 每一步存一份流程 JSON；连续打字或拖动在停手 400 ms 后记成一步
const steps = ref([])
const stepAt = ref(0)
let recordTimer = null
const unrecorded = computed(() => loaded.value && JSON.stringify(definition.value) !== steps.value[stepAt.value])
const canUndo = computed(() => !archived.value && (stepAt.value > 0 || unrecorded.value))
const canRedo = computed(() => !archived.value && !unrecorded.value && stepAt.value < steps.value.length - 1)

function record() {
  clearTimeout(recordTimer)
  if (!unrecorded.value) return
  steps.value = [...steps.value.slice(0, stepAt.value + 1), JSON.stringify(definition.value)].slice(-100)
  stepAt.value = steps.value.length - 1
}

watch(() => JSON.stringify(definition.value), () => {
  if (!loaded.value) return
  clearTimeout(recordTimer)
  recordTimer = setTimeout(record, 400)
})

function restore(at) {
  stepAt.value = at
  const flow = fromDefinition(JSON.parse(steps.value[at]))
  nodes.value = flow.nodes
  edges.value = flow.edges
  if (!flow.nodes.some(n => n.id === selectedId.value)) selectedId.value = ''
  result.value = null
  nodeResult.value = null
}

function undo() {
  record()
  if (canUndo.value) restore(stepAt.value - 1)
}

function redo() {
  if (canRedo.value) restore(stepAt.value + 1)
}

// 所有连线一起算走线；节点位置、尺寸或连线一变就重算，拖动时也跟着走
// 拖动过程中先画简单折线，松手后再绕线，避免拖着卡
const dragging = ref(false)
onNodeDragStart(() => { dragging.value = true })
onNodeDragStop(() => { dragging.value = false })
const routes = computed(() => {
  if (dragging.value) return {}
  const rects = []
  const handles = {}
  for (const n of nodes.value) {
    const node = findNode(n.id)
    if (!node?.dimensions?.width || !node.handleBounds) continue
    const { x, y } = node.computedPosition
    rects.push({ x, y, width: node.dimensions.width, height: node.dimensions.height })
    for (const h of node.handleBounds.source || []) handles[`${n.id}:${h.id}`] = [x + h.x + h.width, y + h.y + h.height / 2]
    const target = node.handleBounds.target?.[0]
    if (target) handles[`${n.id}>`] = [x + target.x, y + target.y + target.height / 2]
  }
  const links = []
  for (const e of edges.value) {
    const out = handles[`${e.source}:${e.sourceHandle}`]
    const into = handles[`${e.target}>`]
    if (out && into) links.push({ id: e.id, source: e.source, target: e.target, sx: out[0], sy: out[1], tx: into[0], ty: into[1] })
  }
  return routeEdges(rects, links)
})

// 整理前先把手头的改动记成一步，这样「撤销」回到整理前的样子
async function tidy() {
  record()
  const places = layoutWorkflow(nodes.value, edges.value, id => {
    const size = findNode(id)?.dimensions
    return { width: size?.width || 190, height: size?.height || 90 }
  })
  for (const node of nodes.value) {
    if (places[node.id]) node.position = places[node.id]
  }
  await nextTick()
  record()
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  fitView({ padding: 0.12, maxZoom: 1, duration: still ? 0 : 350 })
}

// 顶部页签去到访问 / 日志 / 监测 / 评测，和那几个页面的页签一致
const PAGES = [['access', '访问'], ['list', '日志'], ['stats', '监测'], ['eval', '评测'], ['tasks', '任务']]

function openMore(event) {
  const box = event.currentTarget.getBoundingClientRect()
  contextMenu.value.open({ clientX: box.right - 220, clientY: box.bottom + 6 }, '更多', [
    { label: '校验流程', icon: 'fa-circle-check', run: validate },
    { label: '存为模板', icon: 'fa-shapes', run: openTemplateDialog },
    { label: '导出文件', icon: 'fa-file-export', run: () => exportWorkflow(id, name.value) },
    { label: '环境变量', icon: 'fa-key', disabled: access.value !== 'OWNER', run: () => envDialog.value.open() }
  ])
}

async function exportWorkflow(workflowId, title) {
  if (dirty.value && !archived.value) await save()
  const res = await downloadWorkflow(workflowId, title)
  if (!res.success) showToast(res.message || '导出失败', 'error')
}

// ---------- 右键菜单 ----------
const contextMenu = ref(null)
const probeInput = ref(null)
const clipboard = ref(null)
const cloneNode = node => ({ type: node.data.type, config: JSON.parse(JSON.stringify(node.data.config)), position: { ...node.position } })

// 放一份节点副本：开始节点只能有一个
function place(copy, position) {
  if (!copy || archived.value || copy.type === 'START') return
  const id = freeName(copy.type.toLowerCase(), nodes.value.map(n => n.id))
  nodes.value.push(flowNode(id, copy.type, JSON.parse(JSON.stringify(copy.config)), position || { x: copy.position.x + 40, y: copy.position.y + 40 }))
  selectedId.value = id
}
function copyNode(node) {
  if (!node || node.data.type === 'START') return
  clipboard.value = cloneNode(node)
  showToast('节点已复制', 'success')
}

// 从某个出口接一个新节点；出口原来连着别人时插到中间
function attach(source, port, type, position) {
  const from = nodes.value.find(n => n.id === source)
  const old = targetOf(source, port)
  const next = nodes.value.find(n => n.id === old)
  addNode(type, position || (next
    ? { x: (from.position.x + next.position.x) / 2, y: (from.position.y + next.position.y) / 2 + 60 }
    : { x: from.position.x + 280, y: from.position.y + Math.max(0, portsOf(from.data.type, from.data.config).indexOf(port)) * 90 }))
  const id = selectedId.value
  const node = nodes.value.find(n => n.id === id)
  setTarget(source, port, id)
  const out = portsOf(type, node.data.config)[0]
  if (old && out) setTarget(id, out, old)
}

// 节点清单：和左边面板一样分组
function typeItems(pick, skip = []) {
  return NODE_GROUPS.flatMap(g => [{ heading: g.label }, ...g.types.filter(t => !skip.includes(t)).map(t => ({
    label: NODE_TYPES[t].label, icon: NODE_TYPES[t].icon, tone: NODE_TONES[t], run: () => pick(t)
  }))])
}

function nextItem(node) {
  const { type, config } = node.data
  const ports = portsOf(type, config)
  const types = port => typeItems(t => attach(node.id, port, t), targetOf(node.id, port) ? ['END'] : [])
  if (!ports.length || archived.value) return null
  if (ports.length === 1) return { label: '接下一步', icon: 'fa-arrow-right', children: types(ports[0]) }
  return {
    label: '接下一步', icon: 'fa-arrow-right',
    children: ports.map(port => ({ label: portLabel(type, port, config) + (targetOf(node.id, port) ? '（插到中间）' : ''), icon: 'fa-circle-dot', children: types(port) }))
  }
}

async function tryNode() {
  await nextTick()
  probeInput.value?.scrollIntoView({ block: 'center' })
  probeInput.value?.focus()
}

function onNodeMenu({ event, node }) {
  event.preventDefault()
  selectedId.value = node.id
  const start = node.data.type === 'START'
  const locked = archived.value
  const next = nextItem(node)
  contextMenu.value.open(event, `${NODE_TYPES[node.data.type].label} ${node.id}`, [
    ...(next ? [next] : []),
    { label: '试这一步', icon: 'fa-play', disabled: start || node.data.type === 'END', run: tryNode },
    { divider: true },
    { label: '复制', icon: 'fa-copy', key: 'Ctrl+C', disabled: start, run: () => copyNode(node) },
    { label: '创建副本', icon: 'fa-clone', key: 'Ctrl+D', disabled: start || locked, run: () => place(cloneNode(node)) },
    { label: '断开连线', icon: 'fa-link-slash', disabled: locked || !edges.value.some(e => e.source === node.id || e.target === node.id), run: () => { edges.value = edges.value.filter(e => e.source !== node.id && e.target !== node.id) } },
    { divider: true },
    { label: '删除节点', icon: 'fa-trash-can', key: 'Delete', danger: true, disabled: start || locked, run: () => { selectedId.value = node.id; removeSelected() } }
  ])
}

function onEdgeMenu({ event, edge }) {
  event.preventDefault()
  const locked = archived.value
  const point = screenToFlowCoordinate({ x: event.clientX, y: event.clientY })
  contextMenu.value.open(event, '连线', [
    { label: '在中间插入节点', icon: 'fa-plus', disabled: locked, children: typeItems(t => attach(edge.source, edge.sourceHandle, t, { x: point.x - 100, y: point.y - 40 }), ['END']) },
    { divider: true },
    { label: '删除连线', icon: 'fa-trash-can', danger: true, disabled: locked, run: () => setTarget(edge.source, edge.sourceHandle, '') }
  ])
}

function onPaneMenu(event) {
  event.preventDefault()
  selectedId.value = ''
  const locked = archived.value
  const point = screenToFlowCoordinate({ x: event.clientX, y: event.clientY })
  const at = { x: point.x - 80, y: point.y - 20 }
  contextMenu.value.open(event, '画布', [
    { label: '添加节点', icon: 'fa-plus', disabled: locked, children: typeItems(t => addNode(t, at)) },
    { label: '粘贴', icon: 'fa-paste', key: 'Ctrl+V', disabled: locked || !clipboard.value, run: () => place(clipboard.value, at) },
    { divider: true },
    { label: '撤销', icon: 'fa-rotate-left', key: 'Ctrl+Z', disabled: !canUndo.value, run: undo },
    { label: '重做', icon: 'fa-rotate-right', key: 'Ctrl+Y', disabled: !canRedo.value, run: redo },
    { divider: true },
    { label: '整理布局', icon: 'fa-wand-magic-sparkles', disabled: locked, run: tidy },
    { label: '适应画面', icon: 'fa-expand', run: () => fitView({ padding: 0.12, maxZoom: 1 }) }
  ])
}

// 在输入框里按 Ctrl+Z 仍然是撤销打字
function onShortcut(event) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  if (event.target.closest?.('input, textarea, select, dialog')) return
  const key = event.key.toLowerCase()
  const node = selected.value
  if (key === 'c' && node && node.data.type !== 'START' && !String(window.getSelection())) copyNode(node)
  else if (key === 'v' && clipboard.value && !archived.value) place(clipboard.value)
  else if (key === 'd' && node && node.data.type !== 'START' && !archived.value) place(cloneNode(node))
  else if (key === 'z' && !event.shiftKey) undo()
  else if (key === 'y' || (key === 'z' && event.shiftKey)) redo()
  else return
  event.preventDefault()
}

function warnUnsaved(event) {
  if (loaded.value && dirty.value) event.preventDefault()
}

// 离开前把草稿存上；存不上再问要不要丢
onBeforeRouteLeave(async () => {
  if (!loaded.value || !dirty.value || archived.value) return true
  if (await save()) return true
  return confirmDialog({ title: '改动还没保存', message: '离开后本页改动会丢失。', confirmText: '仍然离开', tone: 'danger' })
})

onMounted(() => {
  window.addEventListener('beforeunload', warnUnsaved)
  window.addEventListener('keydown', onShortcut)
  load()
})
onUnmounted(() => {
  clearTimeout(timer)
  window.removeEventListener('beforeunload', warnUnsaved)
  window.removeEventListener('keydown', onShortcut)
  clearTimeout(recordTimer)
})
</script>

<style scoped>
.wf { display: flex; flex-direction: column; flex: 1; inline-size: 100%; min-inline-size: 0; block-size: 100dvh; background: var(--bg-primary); color: var(--text-primary); }
.wf-top { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 12px; padding: 10px 16px; border-bottom: 1px solid var(--border-color); background: var(--bg-secondary); }
.wf-title { display: flex; align-items: center; gap: 10px; min-width: 0; }
.wf-title-text { min-width: 0; }
.wf-meta { display: flex; align-items: center; gap: 8px; margin: 0; padding-inline: 8px; white-space: nowrap; }
.wf-tabs { display: flex; gap: 2px; padding: 3px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); }
.wf-tab { padding: 5px 14px; border-radius: 8px; color: var(--text-secondary); font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap; }
.wf-tab:hover { color: var(--text-primary); }
.wf-tab.active { background: var(--bg-secondary); color: var(--text-primary); box-shadow: 0 1px 2px rgba(15, 23, 42, .14); }
.wf-tab:focus-visible, .wf-dock button:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 1px; }
.wf-release { display: flex; }
.wf-release .wf-btn:first-child { border-start-end-radius: 0; border-end-end-radius: 0; }
.wf-release .wf-btn:last-child { border-start-start-radius: 0; border-end-start-radius: 0; margin-inline-start: -1px; padding-inline: 18px; }
.wf-btn.wf-square { width: 36px; padding-inline: 0; }
.wf-dock { position: absolute; inset-inline: 0; bottom: 16px; z-index: 5; display: flex; align-items: center; gap: 2px; width: max-content; margin-inline: auto; padding: 5px; border: 1px solid var(--border-color); border-radius: 14px; background: color-mix(in srgb, var(--bg-panel) 92%, transparent); box-shadow: 0 10px 30px -12px rgba(15, 23, 42, .35); backdrop-filter: blur(8px); }
.wf-dock button { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 32px; height: 32px; border: 0; border-radius: 9px; background: transparent; color: var(--text-secondary); font-size: 13px; cursor: pointer; }
.wf-dock button:hover:not(:disabled) { background: var(--surface-subtle); color: var(--text-primary); }
.wf-dock button:disabled { opacity: .35; cursor: default; }
.wf-dock button.wf-dock-wide { padding-inline: 10px; white-space: nowrap; }
.wf-dock button.on { background: color-mix(in srgb, var(--accent-blue) 14%, transparent); color: var(--accent-blue); }
.wf-dock button::after { content: attr(data-tip); position: absolute; bottom: calc(100% + 10px); left: 50%; translate: -50% 0; padding: 4px 9px; border-radius: 7px; background: var(--text-primary); color: var(--bg-secondary); font-size: 11.5px; white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .12s; }
.wf-dock button:hover::after, .wf-dock button:focus-visible::after { opacity: 1; }
.wf-dock-sep { width: 1px; height: 18px; margin-inline: 4px; background: var(--border-color); }
@media (max-width: 1150px) {
  /* 窄屏时页签换到第二行 */
  .wf-top { grid-template-columns: minmax(0, 1fr) auto; }
  .wf-tabs { grid-column: 1 / -1; grid-row: 2; justify-self: center; max-width: 100%; overflow-x: auto; }
}
.wf-name { min-width: 0; inline-size: 100%; max-inline-size: 260px; padding: 1px 7px; border: 1px solid transparent; border-radius: var(--radius-sm); background: transparent; color: var(--text-primary); font: inherit; font-size: 15px; font-weight: 600; }
.wf-name:hover:not(:disabled), .wf-name:focus { border-color: var(--border-color); background: var(--bg-input); }
.wf-tag { font-size: 11px; font-weight: 500; padding: 2px 8px; border-radius: 999px; background: rgba(245, 158, 11, .16); color: var(--accent-amber); }
.wf-back { display: grid; place-items: center; flex-shrink: 0; width: 34px; height: 34px; border: 1px solid var(--border-color); border-radius: 10px; color: var(--text-secondary); text-decoration: none; font-size: 13px; }
.wf-back:hover { border-color: var(--border-hover); color: var(--text-primary); }
.wf-state { margin: 0; font-size: 12px; color: var(--text-muted); }
.wf-actions { justify-self: end; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.wf-error { margin: 0; padding: 8px 18px; font-size: 13px; background: rgba(244, 63, 94, .14); color: var(--accent-rose); }
.wf-body { flex: 1; min-height: 0; display: grid; grid-template-columns: 236px minmax(0, 1fr) 320px; }
.wf-card h2 { margin: 0; font-size: 13px; }
.wf-canvas { position: relative; min-height: 0; min-width: 0; }
.wf-body.testing { grid-template-columns: 236px minmax(0, 1fr) 320px auto; grid-template-rows: minmax(0, 1fr); }
.wf-body.testing.no-side { grid-template-columns: 236px minmax(0, 1fr) auto; }
.wf-body.no-side .wf-side { display: none; }
@media (max-width: 1200px) {
  /* 屏幕窄时抽屉盖住设置栏 */
  .wf-body.testing, .wf-body.testing.no-side { grid-template-columns: 236px minmax(0, 1fr) auto; }
  .wf-body.testing .wf-side { display: none; }
}
.wf-btn.try { border-color: color-mix(in srgb, var(--accent-blue) 45%, transparent); color: var(--accent-blue); }
.wf-btn.try.on { background: color-mix(in srgb, var(--accent-blue) 14%, transparent); }
.wf-about { margin: 0; padding: 8px 10px; border-inline-start: 3px solid var(--tone); border-radius: 4px; background: color-mix(in srgb, var(--tone) 8%, transparent); font-size: 12px; line-height: 1.6; color: var(--text-secondary); }
.wf-side { display: flex; flex-direction: column; gap: 12px; padding: 14px 14px 96px; border-inline-start: 1px solid var(--border-color); overflow: auto; }
@media (width < 900px) {
  .wf { block-size: auto; min-block-size: 100dvh; }
  .wf-body { grid-template-columns: 1fr; grid-template-rows: auto 60vh auto; }
}
.wf-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-panel); color: var(--text-primary); font-size: 13px; cursor: pointer; text-decoration: none; }
.wf-btn:hover { border-color: var(--border-hover); }
.wf-btn.primary { background: var(--accent-blue); border-color: transparent; color: #fff; }
.wf-btn:disabled { opacity: .6; cursor: not-allowed; }
.wf-btn:focus-visible, .wf-link:focus-visible, .wf-back:focus-visible { outline: 2px solid var(--accent-blue); outline-offset: 2px; }
.wf-link { border: 0; background: none; padding: 2px 0; color: var(--accent-blue); font-size: 12px; cursor: pointer; }
.wf-link.danger { color: var(--accent-rose); align-self: flex-start; }
.wf-hint { margin: 0; font-size: 12px; line-height: 1.6; color: var(--text-muted); }
.wf-card { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 12px; border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-panel); }
.wf-card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.wf code { font-size: 11px; color: var(--text-muted); }
.wf-row { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 10px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); min-width: 0; }
.wf-row legend { font-size: 12px; color: var(--text-secondary); padding: 0 4px; }
.wf-field, .wf-row label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-secondary); }
.wf-row label.wf-check { flex-direction: row; align-items: center; }
.wf-kb { gap: 6px; accent-color: var(--accent-blue); }
.wf-kb-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--text-secondary); }
.wf-kb-search { inline-size: 100%; box-sizing: border-box; padding: 6px 10px; font-size: 12px; color: var(--text-primary); background: var(--bg-secondary, transparent); border: 1px solid var(--border-color); border-radius: var(--radius-sm); }
.wf-kb-search:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent-blue) 45%, transparent); outline-offset: 0; border-color: var(--accent-blue); }
.wf-kb-list { display: flex; flex-direction: column; gap: 2px; }
.wf-row label.wf-kb-item { gap: 8px; padding: 5px 6px; border-radius: var(--radius-sm); cursor: pointer; color: var(--text-primary); }
.wf-row label.wf-kb-item:hover { background: color-mix(in srgb, var(--accent-blue) 8%, transparent); }
.wf-row label.wf-kb-item.on { background: color-mix(in srgb, var(--accent-blue) 12%, transparent); }
.wf-kb-name { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wf-kb-pager { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding-block-start: 4px; border-block-start: 1px solid var(--border-color); font-size: 12px; color: var(--text-secondary); }
.wf-kb-pager > span:first-child { margin-inline-end: auto; }
.wf-kb-page { inline-size: 24px; block-size: 24px; display: grid; place-items: center; padding: 0; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: none; color: var(--text-primary); cursor: pointer; }
.wf-kb-page:disabled { opacity: .4; cursor: default; }
.wf-side input:not([type="checkbox"]), .wf-side select, .wf-side textarea { padding: 7px 9px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; min-width: 0; }
.wf-side textarea { resize: vertical; }
.wf-ref { display: inline-block; margin: 2px 4px 0 0; padding: 1px 5px; border-radius: 5px; background: var(--bg-input); user-select: all; }
.wf-reply { margin: 0; font-size: 14px; white-space: pre-wrap; }
.wf-path { margin: 0; padding-inline-start: 18px; font-size: 12.5px; line-height: 1.8; }
.wf-md { white-space: normal; }
.wf-md :deep(p) { margin: 0 0 6px; }
.wf-md :deep(ul), .wf-md :deep(ol) { margin: 4px 0; padding-inline-start: 20px; }
.wf-side > * { flex-shrink: 0; }
.wf-example { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px 10px; margin: 0; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); font-size: 12px; }
.wf-example dt { color: var(--text-muted); white-space: nowrap; }
.wf-example dd { margin: 0; color: var(--text-primary); }
.wf-example .out { color: var(--accent-blue); font-weight: 600; }
.wf-path small { display: block; color: var(--text-muted); }
.wf-ok { margin: 0; font-size: 13px; color: var(--accent-emerald); }

.wf-node { width: 200px; border: 1px solid color-mix(in srgb, var(--tone) 45%, var(--border-color)); border-radius: var(--radius-md); background: color-mix(in srgb, var(--tone) 7%, var(--bg-secondary)); color: var(--text-primary); box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--tone) 55%, transparent); font-size: 12.5px; }
.wf-node.selected { outline: 2px solid var(--tone); outline-offset: 2px; }
.wf-node.ran { border-color: var(--accent-emerald); box-shadow: 0 0 0 2px rgba(16, 185, 129, .35); }
.wf-node.bad { border-color: var(--accent-rose); }
.wf-node-head { display: flex; align-items: center; gap: 8px; padding: 8px 10px; font-weight: 600; border-radius: calc(var(--radius-md) - 1px) calc(var(--radius-md) - 1px) 0 0; background: color-mix(in srgb, var(--tone) 18%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--tone) 28%, transparent); }
.wf-ico { flex: none; display: grid; place-items: center; inline-size: 22px; block-size: 22px; border-radius: 7px; font-size: 11.5px; color: #fff; background: var(--tone); }
.wf-flag { margin-inline-start: auto; font-size: 11px; font-weight: 500; color: var(--text-muted); }
.wf-heat { margin: 0 8px 8px; padding: 3px 8px; border-radius: 6px; font-size: 11.5px; font-variant-numeric: tabular-nums; background: rgba(16, 185, 129, .16); color: var(--accent-emerald); }
.wf-heat.slow { background: rgba(245, 158, 11, .18); color: var(--accent-amber); }
.wf-heat.bad { background: rgba(244, 63, 94, .16); color: var(--accent-rose); }
.wf-heat.idle { background: var(--bg-input); color: var(--text-muted); }
.wf-node-sub { margin: 0; padding: 7px 10px; color: var(--text-muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.wf-port { position: relative; padding: 4px 12px; text-align: end; font-size: 11.5px; color: var(--text-secondary); }
.wf-node :deep(.vue-flow__handle) { width: 11px; height: 11px; background: var(--tone); border: 2px solid var(--bg-secondary); }
.wf-note { margin: 0; padding: 8px 18px; font-size: 12.5px; background: rgba(245, 158, 11, .14); color: var(--accent-amber); }
.wf-error .wf-link { margin-inline-start: 12px; }
.wf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.wf-dialog { margin: auto; width: min(680px, 94vw); max-height: 86vh; padding: 0; border: 1px solid var(--border-color); border-radius: var(--radius-lg); background: var(--bg-secondary); color: var(--text-primary); box-shadow: var(--shadow-card); overscroll-behavior: contain; }
.wf-dialog::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.wf-dialog-head { position: sticky; top: 0; display: flex; justify-content: space-between; align-items: center; padding: 14px 20px; border-bottom: 1px solid var(--border-color); background: var(--bg-secondary); }
.wf-dialog-head h2 { margin: 0; font-size: 15px; }
.wf-dialog-body { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px 20px; }
.wf-dialog-body h3 { margin: 0 0 8px; font-size: 13px; }
.wf-dialog-body .wf-note, .wf-dialog-body .wf-error { border-radius: var(--radius-sm); padding: 8px 12px; }
.wf-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.wf-list > li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-size: 13px; }
.wf-list small { color: var(--text-muted); }
.wf-list details { inline-size: 100%; font-size: 12px; color: var(--text-secondary); }
.wf-inline { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; inline-size: 100%; }
.wf-inline label { display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: var(--text-secondary); }
.wf-dialog input, .wf-dialog select { padding: 7px 9px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font: inherit; font-size: 13px; }
.wf-side .wf-check { display: flex; flex-direction: row; align-items: center; gap: 6px; font-size: 12px; color: var(--text-secondary); }
.wf-small { inline-size: min(420px, 92vw); }
.wf-tag.live { background: rgba(16, 185, 129, .16); color: #10b981; }
.wf-try { display: flex; flex-direction: column; gap: 8px; margin-block-start: 4px; padding-block-start: 10px; border-block-start: 1px solid var(--border-color); }
.wf-try h3 { margin: 0; font-size: 13px; }
</style>
