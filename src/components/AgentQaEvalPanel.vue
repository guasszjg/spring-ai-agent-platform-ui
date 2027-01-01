<template>
  <section class="debug-workspace qae">
    <div class="workspace-heading">
      <h2>问答评测</h2>
      <p>用同一批题测这个智能体的最终回答：该直答的有没有直答、答案里有没有关键事实、不该答的有没有乱答。改了知识、提示词或门槛后再跑一次，和上次比较新增了哪些错。</p>
    </div>

    <div class="qae-switch">
      <button type="button" :class="{ active: view === 'cases' }" @click="view = 'cases'">题目<span class="qae-count">{{ cases.length }}</span></button>
      <button type="button" :class="{ active: view !== 'cases' }" @click="view = 'runs'; report = null">运行记录<span v-if="activeRun" class="qae-dot"></span></button>
    </div>

    <!-- ========== 题目 ========== -->
    <template v-if="view === 'cases'">
      <div class="qae-toolbar">
        <div class="qae-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input v-model="keyword" placeholder="搜索问题或分组">
        </div>
        <template v-if="canManage">
          <button type="button" class="btn-create-agent qae-btn" @click="openCase(null)"><i class="fa-solid fa-plus"></i><span>新建题目</span></button>
          <button type="button" class="btn-secondary qae-btn" @click="openFromFaq"><i class="fa-solid fa-list-check"></i> 从 FAQ 生成</button>
          <button type="button" class="btn-secondary qae-btn" :disabled="busy" @click="pickFile"><i class="fa-solid fa-file-import"></i> 导入 Excel / JSON</button>
          <button type="button" class="btn-secondary qae-btn" @click="downloadTemplate"><i class="fa-solid fa-download"></i> 模板</button>
          <button v-if="selected.size" type="button" class="btn-secondary qae-btn qae-danger" :disabled="busy" @click="removeSelected">删除所选 {{ selected.size }}</button>
          <input ref="fileInput" type="file" accept=".xlsx,.xls,.json" hidden @change="importFile">
        </template>
      </div>

      <div v-if="!cases.length" class="qae-empty">
        <i class="fa-solid fa-clipboard-question"></i>
        <p>还没有题目。可以手动新建、从 FAQ 生成，或下载模板填好后导入。</p>
      </div>
      <div v-else class="qae-table-card">
        <table class="qae-table">
          <thead>
            <tr>
              <th v-if="canManage" class="qae-check"><input type="checkbox" :checked="allSelected" @change="toggleAll"></th>
              <th>问题</th>
              <th>分组</th>
              <th>期望</th>
              <th>来源</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pagedCases" :key="c.id" :class="{ off: !c.enabled }" @click="openCase(c)">
              <td v-if="canManage" class="qae-check" @click.stop><input type="checkbox" :checked="selected.has(c.id)" @change="toggle(c.id)"></td>
              <td class="qae-q">
                {{ c.question }}
                <span v-if="c.holdout" class="qae-tag is-hold" title="没录进 FAQ 的说法，单独统计">保留问法</span>
                <span v-if="!c.enabled" class="qae-tag">已停用</span>
              </td>
              <td class="qae-muted">{{ c.groupName || '-' }}</td>
              <td>
                <span class="qae-tag" :class="'is-' + c.expectPath.toLowerCase()">{{ PATH_TEXT[c.expectPath] }}</span>
                <span v-if="c.mustContain.length" class="qae-muted">必含 {{ c.mustContain.length }}</span>
                <span v-if="c.mustNotContain.length" class="qae-muted"> · 禁止 {{ c.mustNotContain.length }}</span>
              </td>
              <td class="qae-muted">{{ SOURCE_TEXT[c.source] || c.source }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pager v-if="filteredCases.length" v-model:page="casePage" v-model:size="caseSize" :total="filteredCases.length" />
    </template>

    <!-- ========== 运行记录 ========== -->
    <template v-else-if="!report && baseline">
      <div class="qae-toolbar">
        <button type="button" class="qae-back" @click="closeBaseline"><i class="fa-solid fa-arrow-left"></i> 运行记录</button>
        <strong class="qae-report-title">基线报告</strong>
        <span class="qae-tag" :class="baseline.finished ? 'st-done' : 'st-running'">{{ baseline.finished ? '已完成' : `运行中 ${baseline.done} / ${baseline.total}` }}</span>
        <button type="button" class="btn-secondary qae-btn qae-right" @click="exportBaseline"><i class="fa-solid fa-file-export"></i> 导出</button>
      </div>
      <div class="qae-cards">
        <div v-for="(m, k) in baseline.summary" :key="k" class="qae-card">
          <span>{{ MODE_TEXT[k] }}</span><strong>{{ percent(m.passRate) }}</strong>
          <em>{{ m.pass }} / {{ m.total }} 次通过 · 平均 {{ m.avgLatencyMs ?? '—' }} ms</em>
          <em>模型调用 {{ m.modelCalls }} 次 · {{ (m.tokens || 0).toLocaleString() }} tokens<template v-if="m.contextKnown"> · 资料里有答案 {{ m.inContext }}/{{ m.contextKnown }}</template></em>
        </div>
      </div>
      <div class="qae-table-card">
        <table class="qae-table">
          <thead><tr><th>类别</th><th v-for="k in baselineModes" :key="k">{{ MODE_TEXT[k] }}</th></tr></thead>
          <tbody>
            <tr v-for="(cells, name) in baseline.categories" :key="name">
              <td>{{ CATEGORY_TEXT[name] || name }}</td>
              <td v-for="k in baselineModes" :key="k">{{ cells[k] ? `${percent(cells[k].passRate)}（${cells[k].pass}/${cells[k].total}）` : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="qae-table-card">
        <table class="qae-table">
          <thead><tr><th>问题</th><th>类别</th><th v-for="k in baselineModes" :key="k">{{ MODE_TEXT[k] }}</th></tr></thead>
          <tbody>
            <tr v-for="row in pagedBaselineRows" :key="row.caseId">
              <td class="qae-q">{{ row.question }}</td>
              <td class="qae-muted">{{ CATEGORY_TEXT[row.category] || '-' }}</td>
              <td v-for="k in baselineModes" :key="k" :title="row.modes[k]?.reply || ''">
                <span v-if="row.modes[k]" class="qae-diff" :class="row.modes[k].pass === row.modes[k].total ? 'is-pass' : 'is-fail'">{{ row.modes[k].pass }}/{{ row.modes[k].total }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pager v-if="baseline.rows.length" v-model:page="baselinePage" v-model:size="resultSize" :total="baseline.rows.length" />
    </template>

    <template v-else-if="!report">
      <div class="qae-toolbar">
        <span class="qae-muted">共 {{ runTotal }} 次运行</span>
        <span v-if="canManage" class="qae-right qae-baseline-start">
          <select v-model="baselineGroup" aria-label="基线题组">
            <option value="">全部题</option>
            <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
          </select>
          <button type="button" class="btn-secondary qae-btn" :disabled="!!activeRun || busy || !cases.length" title="旧的检索方式各跑 3 次，作为深度检索的对照" @click="startBaseline">
            <i class="fa-solid fa-scale-balanced"></i> 跑基线
          </button>
        </span>
        <button v-if="canManage" type="button" class="btn-create-agent qae-btn" :disabled="!!activeRun" @click="openStart">
          <i class="fa-solid fa-play"></i><span>开始评测</span>
        </button>
      </div>
      <div v-if="!runs.length" class="qae-empty">
        <i class="fa-solid fa-flask"></i>
        <p>还没有运行过。准备好题目后点「开始评测」。</p>
      </div>
      <div v-for="r in runs" :key="r.id" class="qae-run" @click="openReport(r)">
        <div class="qae-run-main">
          <div class="qae-run-title">
            <strong>{{ r.label || formatTime(r.createdAt) }}</strong>
            <button v-if="r.batchId" type="button" class="qae-link" @click.stop="openBaseline(r.batchId)">基线报告</button>
            <span class="qae-tag">{{ r.mode === 'FULL' ? '完整问答' : '只测匹配' }}</span>
            <span class="qae-tag" :class="'st-' + r.status.toLowerCase()">{{ RUN_STATUS[r.status] }}</span>
            <span v-if="r.drift" class="qae-tag is-warn" :title="r.drift">有漂移</span>
          </div>
          <div class="qae-muted">
            {{ formatTime(r.createdAt) }} · {{ r.done }} / {{ r.total }} 题
            <template v-if="r.promptTokens + r.completionTokens"> · {{ (r.promptTokens + r.completionTokens).toLocaleString() }} tokens</template>
            <template v-if="r.errorMessage"> · {{ r.errorMessage }}</template>
          </div>
          <div v-if="['QUEUED', 'RUNNING'].includes(r.status)" class="qae-progress"><span :style="{ width: pct(r) + '%' }"></span></div>
        </div>
        <div class="qae-run-stats">
          <span class="is-pass">{{ r.passed }} 通过</span>
          <span class="is-fail">{{ r.failed }} 未通过</span>
          <span v-if="r.errors" class="is-err">{{ r.errors }} 异常</span>
          <span v-if="r.review" class="qae-muted">{{ r.review }} 待复核</span>
        </div>
        <div v-if="canManage" class="qae-run-actions" @click.stop>
          <button v-if="['QUEUED', 'RUNNING'].includes(r.status)" type="button" class="qae-link" @click="cancel(r)">停止</button>
          <button v-else-if="r.errors || r.done < r.total" type="button" class="qae-link" :disabled="!!activeRun" @click="resume(r)">续跑</button>
          <button v-if="!['QUEUED', 'RUNNING'].includes(r.status)" type="button" class="qae-link is-muted" @click="removeRun(r)">删除</button>
        </div>
      </div>
      <Pager v-if="runTotal" v-model:page="runPage" v-model:size="runSize" :total="runTotal" />
    </template>

    <!-- ========== 报告 ========== -->
    <template v-else>
      <div class="qae-toolbar">
        <button type="button" class="qae-back" @click="report = null"><i class="fa-solid fa-arrow-left"></i> 运行记录</button>
        <strong class="qae-report-title">{{ report.label || formatTime(report.createdAt) }}</strong>
        <span class="qae-tag">{{ report.mode === 'FULL' ? '完整问答' : '只测匹配' }}</span>
        <span class="qae-tag" :class="'st-' + report.status.toLowerCase()">{{ RUN_STATUS[report.status] }}</span>
        <button type="button" class="btn-secondary qae-btn qae-right" @click="exportCsv"><i class="fa-solid fa-file-export"></i> 导出</button>
      </div>
      <p v-if="report.drift" class="qae-warn"><i class="fa-solid fa-circle-exclamation"></i> {{ report.drift }}，结果不能和别的运行直接比较。</p>

      <div class="qae-cards">
        <div class="qae-card"><span>通过率</span><strong>{{ percent(sum.passRate) }}</strong><em>{{ sum.pass }} / {{ sum.pass + sum.fail }}，另有 {{ sum.error }} 异常、{{ sum.review }} 待复核</em></div>
        <div class="qae-card" :class="{ bad: sum.wrongDirect > 0 }"><span>误直答率</span><strong>{{ percent(sum.wrongDirectRate) }}</strong><em>{{ sum.wrongDirect }} / {{ sum.directs }} 次直答</em></div>
        <div class="qae-card"><span>拒答正确率</span><strong>{{ percent(sum.refuseRate) }}</strong><em>{{ sum.refuseTotal }} 道应拒答</em></div>
        <div class="qae-card" :class="{ bad: sum.factMiss > 0 }"><span>事实遗漏</span><strong>{{ sum.factTotal ? sum.factMiss : '—' }}</strong><em>{{ sum.factTotal }} 道检查了必含事实</em></div>
        <div class="qae-card"><span>保留问法通过率</span><strong>{{ percent(sum.holdoutPassRate) }}</strong><em>录入问法 {{ percent(sum.mainPassRate) }}（{{ sum.mainTotal }} 道）</em></div>
        <div class="qae-card"><span>耗时 P50 / P95</span><strong>{{ lat(sum.faqLatency) }}</strong><em>直答；模型 {{ lat(sum.modelLatency) }}</em></div>
      </div>

      <div class="qae-baseline">
        <span class="qae-muted">对比</span>
        <select v-model="baselineId" @change="loadReport(report.id)">
          <option value="">自动：同模式上一次完成的运行</option>
          <option v-for="r in baselineOptions.filter(x => x.id !== report.id && x.mode === report.mode)" :key="r.id" :value="r.id">
            {{ r.label || formatTime(r.createdAt) }}（{{ r.passed }} 通过）
          </option>
        </select>
        <template v-if="report.baseline">
          <span class="qae-diff is-fail">新增失败 {{ report.baseline.newFailures.length }}</span>
          <span class="qae-diff is-pass">修好 {{ report.baseline.fixed.length }}</span>
          <span v-if="report.baseline.configChanges.length" class="qae-muted">配置变了：{{ report.baseline.configChanges.join('、') }}</span>
          <span v-if="!report.baseline.comparable" class="qae-diff is-warn">有漂移，仅供参考</span>
        </template>
        <span v-else class="qae-muted">没有可对比的运行</span>
      </div>

      <div class="qae-filter">
        <button v-for="f in FILTERS" :key="f.value" type="button" :class="{ active: filter === f.value }" @click="filter = f.value">
          {{ f.label }}<span class="qae-count">{{ filterCount(f.value) }}</span>
        </button>
      </div>

      <div class="qae-results">
        <div v-for="r in pagedResults" :key="r.id" class="qae-result" :class="{ open: openId === r.id }">
          <div class="qae-result-head" @click="toggleResult(r)">
            <span class="qae-st" :class="'is-' + r.status.toLowerCase()">{{ RESULT_STATUS[r.status] }}</span>
            <span v-if="isNewFailure(r)" class="qae-tag is-warn">新增</span>
            <span class="qae-result-q">{{ r.case.question }}</span>
            <span class="qae-muted qae-result-path">{{ PATH_TEXT[r.case.expectPath] }} → {{ actualText(r) }}</span>
            <span class="qae-muted">{{ r.latencyMs != null ? r.latencyMs + ' ms' : '' }}</span>
            <i class="fa-solid" :class="openId === r.id ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
          </div>
          <div v-if="openId === r.id" class="qae-result-body">
            <p v-if="r.error" class="qae-warn">{{ r.error }}</p>
            <div v-if="r.checks.length" class="qae-checks">
              <div v-for="(ch, i) in r.checks" :key="i" class="qae-checkline" :class="ch.ok ? 'ok' : 'no'">
                <i class="fa-solid" :class="ch.ok ? 'fa-check' : 'fa-xmark'"></i>
                <strong>{{ ch.name }}</strong><span>{{ ch.detail }}</span>
              </div>
            </div>
            <div v-if="r.reply" class="qae-reply">{{ r.reply }}</div>
            <div class="qae-muted">
              <template v-if="r.faqQuestion">{{ r.path === 'FAQ' ? '命中' : '最接近' }}「{{ r.faqQuestion }}」</template>
              <template v-if="r.similarity != null"> · 相似度 {{ Number(r.similarity).toFixed(3) }}</template>
              <template v-if="r.imageCount || r.videoCount"> · {{ r.imageCount }} 图 {{ r.videoCount }} 视频</template>
              <template v-if="r.tokens"> · {{ r.tokens }} tokens</template>
              <button v-if="r.hasTrace" type="button" class="qae-link" @click="loadTrace(r)">{{ traces[r.id] ? '收起链路' : '查看链路' }}</button>
            </div>
            <CallTracePanel v-if="traces[r.id] && traces[r.id].steps" :trace="traces[r.id]" compact />
            <pre v-else-if="traces[r.id]" class="qae-pre">{{ JSON.stringify(traces[r.id], null, 2) }}</pre>
          </div>
        </div>
        <div v-if="!filteredResults.length" class="qae-empty"><p>没有符合条件的题</p></div>
      </div>
      <Pager v-if="filteredResults.length" v-model:page="resultPage" v-model:size="resultSize" :total="filteredResults.length" />
    </template>

    <!-- 题目弹窗 -->
    <div class="modal-backdrop" :class="{ open: caseOpen }" @click.self="caseOpen = false">
      <div class="modal-dialog qae-dialog">
        <div class="modal-header">
          <h3>{{ form.id ? (canManage ? '编辑题目' : '查看题目') : '新建题目' }}</h3>
          <button type="button" class="btn-modal-close" @click="caseOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body qae-form">
          <label class="qae-field"><span>问题</span><input v-model="form.question" maxlength="500" :disabled="!canManage"></label>
          <label class="qae-field"><span>分组</span><input v-model="form.groupName" placeholder="同一个标准问的不同说法填同一组" :disabled="!canManage"></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="form.holdout" type="checkbox" :disabled="!canManage"> 保留问法（没录进 FAQ 的说法，单独统计）</span></label>
          <div class="qae-field">
            <span>期望</span>
            <div class="qae-radios">
              <label v-for="(t, k) in PATH_TEXT" :key="k"><input v-model="form.expectPath" type="radio" :value="k" :disabled="!canManage"> {{ t }}</label>
            </div>
          </div>
          <label v-if="form.expectPath === 'FAQ' || form.expectPath === 'ANY'" class="qae-field"><span>期望 FAQ ID</span><input v-model="form.expectFaqId" placeholder="可不填：只要直答就算" :disabled="!canManage"></label>
          <label class="qae-field qae-top"><span>禁止 FAQ ID</span><textarea v-model="form.forbidText" rows="2" placeholder="一行一个，命中就算错" :disabled="!canManage"></textarea></label>
          <label class="qae-field qae-top"><span>必含事实</span><textarea v-model="form.mustText" rows="3" placeholder="一行一项；一项里用 | 分隔几种说法，例如：1 分|一分" :disabled="!canManage"></textarea></label>
          <label class="qae-field qae-top"><span>禁止事实</span><textarea v-model="form.mustNotText" rows="2" placeholder="一行一项，出现就算错，例如：B1|地铁口" :disabled="!canManage"></textarea></label>
          <div class="qae-field">
            <span>图片 / 视频</span>
            <div class="qae-radios">
              <label><input v-model="form.expectMedia" type="radio" value="ANY" :disabled="!canManage"> 不限</label>
              <label><input v-model="form.expectMedia" type="radio" value="YES" :disabled="!canManage"> 应该有</label>
              <label><input v-model="form.expectMedia" type="radio" value="NO" :disabled="!canManage"> 不应有</label>
            </div>
          </div>
          <label class="qae-field"><span>类别</span>
            <select v-model="form.category" :disabled="!canManage">
              <option value="">不分类</option>
              <option v-for="(t, k) in CATEGORY_TEXT" :key="k" :value="k">{{ t }}</option>
            </select>
          </label>
          <label class="qae-field qae-top"><span>期望条目</span><textarea v-model="form.expectedText" rows="2" placeholder="列举题用：一行一个名称，回答里要全有" :disabled="!canManage"></textarea></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="form.allowRefusal" type="checkbox" :disabled="!canManage"> 回答「无法确认」也算对</span></label>
          <label class="qae-field"><span>备注</span><input v-model="form.note" maxlength="500" :disabled="!canManage"></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="form.enabled" type="checkbox" :disabled="!canManage"> 启用</span></label>
        </div>
        <div class="modal-footer">
          <button v-if="form.id && canManage" type="button" class="btn-secondary qae-danger qae-left" :disabled="busy" @click="removeOne">删除</button>
          <button type="button" class="btn-secondary" @click="caseOpen = false">{{ canManage ? '取消' : '关闭' }}</button>
          <button v-if="canManage" type="button" class="btn-create-agent" :disabled="busy || !form.question.trim()" @click="saveCase">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i><span>保存</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 从 FAQ 生成 -->
    <div class="modal-backdrop" :class="{ open: faqOpen }" @click.self="faqOpen = false">
      <div class="modal-dialog qae-dialog-sm">
        <div class="modal-header">
          <h3>从 FAQ 生成题目</h3>
          <button type="button" class="btn-modal-close" @click="faqOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body qae-form">
          <p class="qae-muted">每条 FAQ 生成一道「应直答这条 FAQ」的题，问题和 FAQ 相同的跳过。生成的是录入问法，泛化能力要靠你另加的保留问法来测。</p>
          <label class="qae-field"><span>知识库</span>
            <select v-model="faqForm.knowledgeBaseId">
              <option v-for="kb in kbOptions" :key="kb.id" :value="kb.id">{{ kb.name }}</option>
            </select>
          </label>
          <label class="qae-field"><span>最多</span><input v-model.number="faqForm.limit" type="number" min="1" max="500"> <span class="qae-muted">条 FAQ</span></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="faqForm.includeAliases" type="checkbox"> 带上已审核的相似问法</span></label>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="faqOpen = false">取消</button>
          <button type="button" class="btn-create-agent" :disabled="busy || !faqForm.knowledgeBaseId" @click="fromFaq">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i><span>生成</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 开始评测 -->
    <div class="modal-backdrop" :class="{ open: startOpen }" @click.self="startOpen = false">
      <div class="modal-dialog qae-dialog-sm">
        <div class="modal-header">
          <h3>开始评测</h3>
          <button type="button" class="btn-modal-close" @click="startOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body qae-form">
          <div class="qae-modes">
            <label :class="{ active: startForm.mode === 'MATCH' }">
              <input v-model="startForm.mode" type="radio" value="MATCH">
              <strong>只测匹配</strong><span>只跑 FAQ 直答匹配，不调用模型，不花钱，几秒钟跑完</span>
            </label>
            <label :class="{ active: startForm.mode === 'FULL' }">
              <input v-model="startForm.mode" type="radio" value="FULL">
              <strong>完整问答</strong><span>和线上一样走完整流程，没直答的会调用模型，按模型计费</span>
            </label>
          </div>
          <label class="qae-field"><span>名称</span><input v-model="startForm.label" placeholder="可不填，例如：调门槛前" maxlength="200"></label>
          <div v-if="estimate" class="qae-est">
            <div>共 <strong>{{ estimate.count }}</strong> 道启用的题<template v-if="estimate.count > estimate.max">，只跑前 {{ estimate.max }} 道</template></div>
            <div v-if="!estimate.faqDirectEnabled" class="qae-warn-text">这个智能体没打开 FAQ 直答，{{ startForm.mode === 'MATCH' ? '只测匹配的结果只能参考' : '所有题都会交给模型' }}。</div>
            <template v-if="startForm.mode === 'FULL'">
              <div>最多调用模型 {{ estimate.maxModelCalls }} 次，约 {{ (estimate.estimatedTokens || 0).toLocaleString() }} tokens（{{ estimate.model || '智能体的模型' }}）</div>
              <div v-if="estimate.skippedTools?.length" class="qae-muted">评测不调用外部工具：{{ estimate.skippedTools.join('、') }}</div>
              <div class="qae-muted">每题最长等 120 秒，可以随时停止。评测不写会话日志，也不计入调用统计。</div>
            </template>
            <div v-if="estimate.running" class="qae-warn-text">这个智能体正在评测，请等它完成。</div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="startOpen = false">取消</button>
          <button type="button" class="btn-create-agent" :disabled="busy || !estimate || !estimate.count || estimate.running" @click="start">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-play'"></i><span>开始</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, defineComponent, h, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { http } from '../api/http'
import { useToast } from '../composables/useToast'
import { confirmDialog, promptDialog } from '../composables/useConfirm'
import { downloadFile } from '../utils/download'
import CallTracePanel from './CallTracePanel.vue'

const props = defineProps({
  agent: { type: Object, required: true },
  canManage: { type: Boolean, default: false }
})
const { showToast } = useToast()

const PATH_TEXT = { ANY: '不限', FAQ: '应直答', NOT_FAQ: '不应直答', REFUSE: '应拒答' }
const SOURCE_TEXT = { JSON: 'JSON', MANUAL: '手动', EXCEL: 'Excel', FAQ: 'FAQ', CORRECTION: '日志纠错' }
const RUN_STATUS = { QUEUED: '排队中', RUNNING: '运行中', DONE: '已完成', FAILED: '失败', CANCELLED: '已停止', INTERRUPTED: '已中断' }
const RESULT_STATUS = { PASS: '通过', FAIL: '未通过', ERROR: '异常', REVIEW: '待复核', PENDING: '未运行' }
const FILTERS = [
  { value: 'all', label: '全部' },
  { value: 'FAIL', label: '未通过' },
  { value: 'new', label: '新增失败' },
  { value: 'ERROR', label: '异常' },
  { value: 'REVIEW', label: '待复核' },
  { value: 'PASS', label: '通过' }
]

const CATEGORY_TEXT = { SIMPLE: '简单', COMPOUND: '复合', ENUM: '列举', MISSING: '资料没有', CONFLICT: '资料冲突', ACCESS: '无权限' }
const MODE_TEXT = { PRE_RETRIEVE: '先检索后回答', AGENTIC: '模型自主检索' }
const base = computed(() => `/api/agents/${encodeURIComponent(props.agent.id)}/qa-eval`)
const view = ref('cases')
const cases = ref([])
const runs = ref([])
const report = ref(null)
const baselineId = ref('')
const filter = ref('all')
const openId = ref('')
const traces = reactive({})
const keyword = ref('')
const selected = ref(new Set())
const busy = ref(false)
const fileInput = ref(null)
let timer = null

const caseSize = ref(20)
const runSize = ref(10)
const resultSize = ref(20)
const casePage = ref(1)
const runPage = ref(1)
const runTotal = ref(0)
const resultPage = ref(1)
const baselineOptions = ref([])

/** 分页条（和日志页同一个样式）：共 N 条、每页条数、上一页 / 第 x / y 页 / 下一页 */
const Pager = defineComponent({
  props: { page: { type: Number, required: true }, total: { type: Number, required: true }, size: { type: Number, required: true } },
  emits: ['update:page', 'update:size'],
  setup(p, { emit }) {
    return () => {
      const pages = Math.max(1, Math.ceil(p.total / p.size))
      return h('div', { class: 'logs-pager' }, [
        h('div', { class: 'logs-pager-info' }, [
          h('span', `共 ${p.total} 条`),
          h('select', {
            class: 'logs-size-select', value: p.size,
            onChange: e => { emit('update:size', Number(e.target.value)); emit('update:page', 1) }
          }, [10, 20, 50].map(n => h('option', { value: n, selected: n === p.size }, `${n} 条/页`)))
        ]),
        h('div', { class: 'logs-pager-controls' }, [
          h('button', { type: 'button', disabled: p.page <= 1, onClick: () => emit('update:page', p.page - 1) },
            [h('i', { class: 'fa-solid fa-chevron-left' }), ' 上一页']),
          h('span', { class: 'logs-page-indicator' }, `第 ${p.page} / ${pages} 页`),
          h('button', { type: 'button', disabled: p.page >= pages, onClick: () => emit('update:page', p.page + 1) },
            ['下一页 ', h('i', { class: 'fa-solid fa-chevron-right' })])
        ])
      ])
    }
  }
})

const activeRun = computed(() => runs.value.find(r => ['QUEUED', 'RUNNING'].includes(r.status)))
const sum = computed(() => report.value?.summary || {})
const filteredCases = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return cases.value
  return cases.value.filter(c => c.question.toLowerCase().includes(k) || (c.groupName || '').toLowerCase().includes(k))
})
const pagedCases = computed(() => filteredCases.value.slice((casePage.value - 1) * caseSize.value, casePage.value * caseSize.value))
const allSelected = computed(() => pagedCases.value.length > 0 && pagedCases.value.every(c => selected.value.has(c.id)))
const newFailureIds = computed(() => new Set(report.value?.baseline?.newFailures || []))
const filteredResults = computed(() => (report.value?.results || []).filter(r => matchFilter(r, filter.value)))
const pagedResults = computed(() => filteredResults.value.slice((resultPage.value - 1) * resultSize.value, resultPage.value * resultSize.value))
watch(keyword, () => { casePage.value = 1 })
watch(filter, () => { resultPage.value = 1 })
watch([runPage, runSize], () => loadRuns())
// 删了题之后当前页可能超出范围
watch(() => filteredCases.value.length, n => { if ((casePage.value - 1) * caseSize.value >= n) casePage.value = Math.max(1, Math.ceil(n / caseSize.value)) })

function matchFilter(r, f) {
  if (f === 'all') return true
  if (f === 'new') return newFailureIds.value.has(r.id)
  return r.status === f
}
function filterCount(f) {
  return (report.value?.results || []).filter(r => matchFilter(r, f)).length
}
function isNewFailure(r) {
  return newFailureIds.value.has(r.id)
}
function actualText(r) {
  if (r.status === 'PENDING') return '未运行'
  if (r.status === 'ERROR' && !r.path) return '异常'
  if (r.path === 'FAQ') return '直答'
  if (r.path === 'FAQ_MISS') return '固定回答'
  return '交给模型'
}
function percent(v) {
  return v == null ? '暂无' : (v * 100).toFixed(1).replace(/\.0$/, '') + '%'
}
function lat(l) {
  if (!l || !l.count) return '—'
  return `${l.p50} / ${l.p95} ms`
}
function pct(r) {
  return r.total ? Math.round(r.done * 100 / r.total) : 0
}
function formatTime(v) {
  if (!v) return ''
  const d = Array.isArray(v) ? new Date(v[0], (v[1] || 1) - 1, v[2] || 1, v[3] || 0, v[4] || 0) : new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  const p = n => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// ---------- 题目 ----------
async function loadCases() {
  const res = await http.get(`${base.value}/cases`)
  if (res.success) cases.value = res.data || []
}
function toggle(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}
function toggleAll() {
  const s = new Set(selected.value)
  if (allSelected.value) pagedCases.value.forEach(c => s.delete(c.id))
  else pagedCases.value.forEach(c => s.add(c.id))
  selected.value = s
}

const caseOpen = ref(false)
// 先给全部字段默认值：弹窗一直在模板里，渲染时会读 form.question.trim()
const form = reactive({
  id: '', question: '', groupName: '', holdout: false, expectPath: 'FAQ', expectFaqId: '', forbidText: '',
  mustText: '', mustNotText: '', category: '', expectedText: '', allowRefusal: false, expectMedia: 'ANY', note: '', enabled: true, knowledgeBaseIds: []
})
const lines = (t) => (t || '').split(/\n+/).map(s => s.trim()).filter(Boolean)
function openCase(c) {
  Object.assign(form, {
    id: c?.id || '',
    question: c?.question || '',
    groupName: c?.groupName || '',
    holdout: !!c?.holdout,
    expectPath: c?.expectPath || 'FAQ',
    expectFaqId: c?.expectFaqId || '',
    forbidText: (c?.forbidFaqIds || []).join('\n'),
    mustText: (c?.mustContain || []).join('\n'),
    mustNotText: (c?.mustNotContain || []).join('\n'),
    expectMedia: c?.expectMedia || 'ANY',
    category: c?.category || '',
    expectedText: (c?.expectedIds || []).join('\n'),
    allowRefusal: !!c?.allowRefusal,
    note: c?.note || '',
    enabled: c ? c.enabled : true,
    knowledgeBaseIds: c?.knowledgeBaseIds || []
  })
  caseOpen.value = true
}
async function saveCase() {
  busy.value = true
  const body = {
    question: form.question.trim(),
    groupName: form.groupName.trim() || null,
    holdout: form.holdout,
    knowledgeBaseIds: form.knowledgeBaseIds,
    expectPath: form.expectPath,
    expectFaqId: ['FAQ', 'ANY'].includes(form.expectPath) ? (form.expectFaqId.trim() || null) : null,
    forbidFaqIds: lines(form.forbidText),
    mustContain: lines(form.mustText),
    mustNotContain: lines(form.mustNotText),
    expectMedia: form.expectMedia,
    category: form.category || null,
    expectedIds: lines(form.expectedText),
    allowRefusal: form.allowRefusal,
    note: form.note.trim() || null,
    enabled: form.enabled
  }
  const res = form.id
    ? await http.put(`${base.value}/cases/${encodeURIComponent(form.id)}`, body)
    : await http.post(`${base.value}/cases`, body)
  busy.value = false
  if (!res.success) {
    showToast(res.message || '保存失败', 'error')
    return
  }
  caseOpen.value = false
  await loadCases()
}
async function deleteIds(ids) {
  busy.value = true
  const res = await http.post(`${base.value}/cases/delete`, { ids })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '删除失败', 'error')
    return false
  }
  selected.value = new Set()
  await loadCases()
  return true
}
async function removeSelected() {
  if (!(await confirmDialog({ title: `删除所选的 ${selected.value.size} 道题？`, message: '已经跑过的评测结果不受影响。', confirmText: '删除', tone: 'danger' }))) return
  await deleteIds([...selected.value])
}
async function removeOne() {
  if (!(await confirmDialog({ title: '删除这道题？', message: form.question, confirmText: '删除', tone: 'danger' }))) return
  if (await deleteIds([form.id])) caseOpen.value = false
}

const faqOpen = ref(false)
const faqForm = reactive({ knowledgeBaseId: '', limit: 100, includeAliases: true })
const kbOptions = ref([])
async function openFromFaq() {
  faqOpen.value = true
  const ids = props.agent.knowledgeBaseIds || []
  const list = await Promise.all(ids.map(id => http.get(`/api/knowledge-bases/${encodeURIComponent(id)}`)))
  kbOptions.value = list.map((r, i) => r.success && r.data ? { id: ids[i], name: r.data.name, provider: r.data.provider } : null)
    .filter(k => k && k.provider !== 'DIFY')
  faqForm.knowledgeBaseId = kbOptions.value[0]?.id || ''
}
async function fromFaq() {
  busy.value = true
  const res = await http.post(`${base.value}/cases/from-faq`, { ...faqForm })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '生成失败', 'error')
    return
  }
  showToast(`生成 ${res.data.created} 道题${res.data.skipped ? `，${res.data.skipped} 道已有，跳过` : ''}`, 'success')
  faqOpen.value = false
  await loadCases()
}

function pickFile() {
  fileInput.value?.click()
}
async function importFile(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  const fd = new FormData()
  fd.append('file', file)
  busy.value = true
  const headers = {}
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user?.csrfToken || localStorage.getItem('csrf_token')
    if (token) headers['X-CSRF-TOKEN'] = token
  } catch {}
  let res
  try {
    const r = await fetch(`${base.value}/cases/import`, { method: 'POST', credentials: 'include', headers, body: fd })
    res = await r.json()
  } catch (err) {
    res = { success: false, message: err.message }
  }
  busy.value = false
  if (!res.success) {
    showToast(res.message || '导入失败', 'error', 6000)
    return
  }
  const d = res.data
  const errs = d.errors || []
  showToast(`导入 ${d.created} 道${d.skipped ? `，${d.skipped} 道重复跳过` : ''}${errs.length ? `，${errs.length} 行有错：第 ${errs[0].row} 行 ${errs[0].message}` : ''}`,
    errs.length ? 'warning' : 'success', errs.length ? 8000 : 4000)
  await loadCases()
}
function downloadTemplate() {
  downloadFile(`${base.value}/cases/template`, '问答评测题目模板.xlsx')
}

// ---------- 运行 ----------
async function loadRuns() {
  clearTimeout(timer)
  const res = await http.get(`${base.value}/runs`, { page: runPage.value, size: runSize.value })
  if (res.success) {
    runs.value = res.data?.records || []
    runTotal.value = res.data?.total || 0
    if (!runs.value.length && runPage.value > 1) {
      runPage.value--
      return
    }
  }
  if (activeRun.value) {
    timer = setTimeout(async () => {
      await loadRuns()
      if (report.value && report.value.id === activeRun.value?.id) loadReport(report.value.id, true)
    }, 3000)
  } else if (report.value && ['QUEUED', 'RUNNING'].includes(report.value.status)) {
    loadReport(report.value.id, true)
  }
}

const baseline = ref(null)
const baselineGroup = ref('')
const baselinePage = ref(1)
let baselineTimer = null
const groups = computed(() => [...new Set(cases.value.map(c => c.groupName).filter(Boolean))].sort())
const baselineModes = computed(() => Object.keys(MODE_TEXT).filter(k => baseline.value?.summary?.[k]))
const pagedBaselineRows = computed(() => (baseline.value?.rows || []).slice((baselinePage.value - 1) * resultSize.value, baselinePage.value * resultSize.value))

async function startBaseline() {
  const count = cases.value.filter(c => c.enabled && (!baselineGroup.value || c.groupName === baselineGroup.value)).length
  if (!(await confirmDialog({ title: '跑基线对比？', message: `${count} 道题，两种旧的检索方式各跑 3 次，最多调用模型约 ${count * 6} 次起，按模型计费。通道不支持工具时只跑一种。`, confirmText: '开始', tone: 'warning' }))) return
  busy.value = true
  const res = await http.post(`${base.value}/baselines`, { groupName: baselineGroup.value || null, repeats: 3 })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '开始失败', 'error')
    return
  }
  if (res.data.agenticSkipped) showToast('当前通道不支持工具调用，只跑「先检索后回答」', 'warning', 5000)
  await loadRuns()
  openBaseline(res.data.batchId)
}
async function openBaseline(batchId) {
  clearTimeout(baselineTimer)
  const res = await http.get(`${base.value}/baselines/${encodeURIComponent(batchId)}`)
  if (!res.success) {
    showToast(res.message || '加载基线报告失败', 'error')
    return
  }
  if (baseline.value?.batchId !== batchId) baselinePage.value = 1
  baseline.value = res.data
  if (!res.data.finished) baselineTimer = setTimeout(() => openBaseline(batchId), 5000)
}
function closeBaseline() {
  clearTimeout(baselineTimer)
  baseline.value = null
  loadRuns()
}
function exportBaseline() {
  downloadFile(`${base.value}/baselines/${encodeURIComponent(baseline.value.batchId)}/export`, `基线报告-${baseline.value.batchId}.csv`)
}

const startOpen = ref(false)
const startForm = reactive({ mode: 'MATCH', label: '' })
const estimate = ref(null)
async function loadEstimate() {
  estimate.value = null
  const res = await http.post(`${base.value}/estimate`, { mode: startForm.mode })
  if (res.success) estimate.value = res.data
  else showToast(res.message || '估算失败', 'error')
}
function openStart() {
  startForm.mode = 'MATCH'
  startForm.label = ''
  startOpen.value = true
  loadEstimate()
}
watch(() => startForm.mode, () => { if (startOpen.value) loadEstimate() })
async function start() {
  busy.value = true
  const res = await http.post(`${base.value}/runs`, { mode: startForm.mode, label: startForm.label.trim() || null })
  busy.value = false
  if (!res.success) {
    showToast(res.message || '启动失败', 'error', 6000)
    return
  }
  startOpen.value = false
  view.value = 'runs'
  runPage.value = 1
  await loadRuns()
  openReport(res.data)
}
async function cancel(r) {
  const res = await http.post(`${base.value}/runs/${encodeURIComponent(r.id)}/cancel`)
  if (!res.success) showToast(res.message || '停止失败', 'error')
  loadRuns()
}
async function resume(r) {
  const res = await http.post(`${base.value}/runs/${encodeURIComponent(r.id)}/resume`)
  if (!res.success) showToast(res.message || '续跑失败', 'error')
  loadRuns()
}
async function removeRun(r) {
  if (!(await confirmDialog({ title: '删除这次运行？', message: `「${r.label || formatTime(r.createdAt)}」和它的逐题结果会一起删除，不能恢复。`, confirmText: '删除', tone: 'danger' }))) return
  const res = await http.delete(`${base.value}/runs/${encodeURIComponent(r.id)}`)
  if (!res.success) showToast(res.message || '删除失败', 'error')
  loadRuns()
}

async function openReport(r) {
  baselineId.value = ''
  filter.value = 'all'
  resultPage.value = 1
  openId.value = ''
  // 对比下拉：最近 50 次运行，和当前分页无关
  http.get(`${base.value}/runs`, { page: 1, size: 50 }).then(res => { if (res.success) baselineOptions.value = res.data?.records || [] })
  await loadReport(r.id)
}
async function loadReport(id, silent = false) {
  const res = await http.get(`${base.value}/runs/${encodeURIComponent(id)}`, { baseline: baselineId.value })
  if (!res.success) {
    if (!silent) showToast(res.message || '加载报告失败', 'error')
    return
  }
  report.value = res.data
}
function toggleResult(r) {
  openId.value = openId.value === r.id ? '' : r.id
}
async function loadTrace(r) {
  if (traces[r.id]) {
    delete traces[r.id]
    return
  }
  const res = await http.get(`${base.value}/runs/${encodeURIComponent(report.value.id)}/results/${encodeURIComponent(r.id)}/trace`)
  if (!res.success || !res.data) {
    showToast(res.message || '没有链路记录', 'info')
    return
  }
  try {
    traces[r.id] = JSON.parse(res.data)
  } catch {
    traces[r.id] = { raw: res.data }
  }
}
function exportCsv() {
  downloadFile(`${base.value}/runs/${encodeURIComponent(report.value.id)}/export`, `问答评测结果-${report.value.id}.csv`)
}

onMounted(() => { loadCases(); loadRuns() })
onBeforeUnmount(() => { clearTimeout(timer); clearTimeout(baselineTimer) })
</script>

<style scoped>
.qae { display: flex; flex-direction: column; gap: 14px; }
.qae-switch { display: inline-flex; gap: 2px; padding: 3px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); align-self: flex-start; }
.qae-switch button { display: inline-flex; align-items: center; gap: 6px; padding: 5px 16px; font: inherit; font-size: 13px; color: var(--text-secondary); background: transparent; border: none; border-radius: 8px; cursor: pointer; }
.qae-switch button.active { color: var(--text-primary); font-weight: 600; background: var(--bg-card); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.qae-count { padding: 0 6px; font-size: 11px; line-height: 16px; border-radius: 8px; color: var(--text-muted); background: var(--bg-input); }
.qae-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent-blue); }
.qae-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.qae-right { margin-left: auto; }
.qae-btn { height: 32px; padding: 0 12px; font-size: 12.5px; }
.qae-danger { color: var(--accent-rose, #f43f5e) !important; }
.qae-left { margin-right: auto; }
.qae-search { display: flex; align-items: center; gap: 6px; min-width: 220px; height: 32px; padding: 0 10px; color: var(--text-muted); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; margin-right: auto; }
.qae-search input { flex: 1; border: none; background: transparent; font: inherit; font-size: 13px; color: var(--text-primary); }
.qae-search input:focus { outline: none; }
.qae-muted { font-size: 12px; color: var(--text-muted); }
.qae-empty { padding: 44px 0; text-align: center; color: var(--text-muted); font-size: 13px; }
.qae-empty i { font-size: 26px; opacity: 0.5; }
.qae-table-card { border: 1px solid var(--border-color); border-radius: 12px; overflow: hidden; background: var(--bg-card); }
.qae-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.qae-table th { padding: 9px 12px; text-align: left; font-size: 12px; font-weight: 500; color: var(--text-muted); background: var(--bg-input); }
.qae-table td { padding: 9px 12px; border-top: 1px solid var(--border-color); color: var(--text-primary); vertical-align: middle; }
.qae-table tbody tr { cursor: pointer; }
.qae-table tbody tr:hover { background: var(--bg-input); }
.qae-table tr.off td { opacity: 0.55; }
.qae-check { width: 34px; }
.qae-q { max-width: 420px; }
.qae-tag { display: inline-block; margin-left: 4px; padding: 0 7px; font-size: 11px; line-height: 18px; border-radius: 9px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); white-space: nowrap; }
.qae-tag.is-faq { color: var(--accent-blue); border-color: transparent; background: rgba(59, 130, 246, 0.12); }
.qae-tag.is-not_faq, .qae-tag.is-refuse { color: var(--accent-amber, #d97706); border-color: transparent; background: rgba(217, 119, 6, 0.12); }
.qae-tag.is-hold { color: #8b5cf6; border-color: transparent; background: rgba(139, 92, 246, 0.12); }
.qae-tag.is-warn, .qae-tag.st-interrupted, .qae-tag.st-failed { color: var(--accent-amber, #d97706); border-color: transparent; background: rgba(217, 119, 6, 0.12); }
.qae-tag.st-done { color: var(--accent-emerald); border-color: transparent; background: rgba(16, 185, 129, 0.12); }
.qae-tag.st-running, .qae-tag.st-queued { color: var(--accent-blue); border-color: transparent; background: rgba(59, 130, 246, 0.12); }
.qae-run { display: flex; align-items: center; gap: 16px; padding: 12px 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); cursor: pointer; }
.qae-run:hover { border-color: color-mix(in srgb, var(--accent-blue) 40%, var(--border-color)); }
.qae-run-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.qae-run-title { display: flex; align-items: center; gap: 4px; font-size: 13.5px; color: var(--text-primary); }
.qae-run-title strong { margin-right: 4px; }
.qae-run-stats { display: flex; gap: 12px; font-size: 12.5px; }
.is-pass { color: var(--accent-emerald); }
.is-fail { color: var(--accent-rose, #f43f5e); }
.is-err { color: var(--accent-amber, #d97706); }
.qae-run-actions { display: flex; gap: 12px; }
.qae-link { padding: 0; margin-left: 8px; font: inherit; font-size: 12px; color: var(--brand-text, var(--accent-blue)); background: none; border: none; cursor: pointer; }
.qae-link.is-muted { color: var(--text-muted); }
.qae-link:disabled { opacity: 0.5; cursor: not-allowed; }
.qae-progress { width: 220px; height: 5px; border-radius: 3px; background: var(--bg-input); overflow: hidden; }
.qae-progress span { display: block; height: 100%; background: var(--accent-blue); transition: width 0.3s ease; }
.qae-back { padding: 0; font: inherit; font-size: 13px; color: var(--text-secondary); background: none; border: none; cursor: pointer; }
.qae-report-title { margin-left: 8px; font-size: 14px; color: var(--text-primary); }
.qae-warn { margin: 0; padding: 8px 12px; font-size: 12.5px; color: var(--accent-amber, #d97706); background: rgba(217, 119, 6, 0.08); border-radius: 8px; }
.qae-warn-text { color: var(--accent-amber, #d97706); }
.qae-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; }
.qae-card { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-card); }
.qae-card span { font-size: 12px; color: var(--text-muted); }
.qae-card strong { font-size: 22px; font-weight: 700; color: var(--text-primary); }
.qae-card em { font-style: normal; font-size: 11.5px; color: var(--text-muted); }
.qae-card.bad strong { color: var(--accent-rose, #f43f5e); }
.qae-baseline { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-input); font-size: 12.5px; }
.qae-baseline select { height: 28px; padding: 0 8px; font: inherit; font-size: 12.5px; color: var(--text-primary); background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; }
.qae-diff { font-weight: 600; }
.qae-diff.is-warn { color: var(--accent-amber, #d97706); font-weight: 500; }
.qae-filter { display: flex; flex-wrap: wrap; gap: 6px; }
.qae-filter button { display: inline-flex; align-items: center; gap: 5px; padding: 4px 12px; font: inherit; font-size: 12.5px; color: var(--text-secondary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 999px; cursor: pointer; }
.qae-filter button.active { color: var(--brand-text, var(--accent-blue)); border-color: var(--brand, var(--accent-blue)); font-weight: 600; }
.qae-results { display: flex; flex-direction: column; gap: 6px; }
.qae-result { border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-card); }
.qae-result.open { border-color: color-mix(in srgb, var(--accent-blue) 35%, var(--border-color)); }
.qae-result-head { display: flex; align-items: center; gap: 10px; padding: 9px 14px; cursor: pointer; font-size: 13px; }
.qae-result-head > i { color: var(--text-muted); font-size: 11px; }
.qae-st { flex: none; width: 52px; text-align: center; padding: 1px 0; font-size: 11.5px; border-radius: 9px; color: var(--text-secondary); background: var(--bg-input); }
.qae-st.is-pass { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.qae-st.is-fail { color: var(--accent-rose, #f43f5e); background: rgba(244, 63, 94, 0.1); }
.qae-st.is-error { color: var(--accent-amber, #d97706); background: rgba(217, 119, 6, 0.12); }
.qae-result-q { flex: 1; min-width: 0; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qae-result-path { white-space: nowrap; }
.qae-result-body { display: flex; flex-direction: column; gap: 8px; padding: 0 14px 12px 76px; }
.qae-checks { display: flex; flex-direction: column; gap: 3px; }
.qae-checkline { display: flex; align-items: baseline; gap: 8px; font-size: 12.5px; color: var(--text-secondary); }
.qae-checkline strong { color: var(--text-primary); font-weight: 600; }
.qae-checkline.ok i { color: var(--accent-emerald); }
.qae-checkline.no i, .qae-checkline.no strong { color: var(--accent-rose, #f43f5e); }
.qae-reply { padding: 8px 12px; font-size: 12.5px; line-height: 1.6; white-space: pre-wrap; color: var(--text-secondary); background: var(--bg-input); border-radius: 8px; max-height: 200px; overflow: auto; }
.qae-pre { margin: 0; padding: 8px 12px; font-size: 11.5px; color: var(--text-secondary); background: var(--bg-input); border-radius: 8px; max-height: 260px; overflow: auto; }
.qae-dialog { width: min(640px, 96vw); }
.qae-dialog-sm { width: min(520px, 96vw); }
.qae-form { display: flex; flex-direction: column; gap: 10px; }
.qae-field { display: flex; align-items: center; gap: 10px; font-size: 13px; }
.qae-field.qae-top { align-items: flex-start; }
.qae-field > span:first-child { flex: none; width: 84px; color: var(--text-muted); }
.qae-field input:not([type="checkbox"]):not([type="radio"]), .qae-field select, .qae-field textarea { flex: 1; min-width: 0; padding: 6px 10px; font: inherit; font-size: 13px; color: var(--text-primary); background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 8px; }
.qae-field textarea { resize: vertical; line-height: 1.6; }
.qae-inline { display: inline-flex; align-items: center; gap: 6px; color: var(--text-secondary); }
.qae-radios { display: flex; flex-wrap: wrap; gap: 6px 16px; }
.qae-radios label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.qae-modes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.qae-modes label { display: flex; flex-direction: column; gap: 4px; padding: 12px; border: 1px solid var(--border-color); border-radius: 10px; cursor: pointer; font-size: 12.5px; color: var(--text-muted); }
.qae-modes label.active { border-color: var(--brand, var(--accent-blue)); background: color-mix(in srgb, var(--accent-blue) 6%, transparent); }
.qae-modes input { display: none; }
.qae-modes strong { font-size: 14px; color: var(--text-primary); }
.qae-est { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; font-size: 13px; color: var(--text-secondary); background: var(--bg-input); border-radius: 10px; }
.qae-baseline-start { display: inline-flex; gap: 8px; align-items: center; }
.qae-baseline-start select { padding: 6px 9px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.qae-table-card + .qae-table-card { margin-top: 12px; }
</style>
