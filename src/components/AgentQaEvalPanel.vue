<template>
  <section class="debug-workspace qae">
    <div class="workspace-heading">
      <h2>{{ $t('m0282') }}</h2>
      <p>{{ $t('m0283') }}</p>
    </div>

    <div class="qae-switch">
      <button type="button" :class="{ active: view === 'cases' }" @click="view = 'cases'">{{ $t('m0284') }}<span class="qae-count">{{ cases.length }}</span></button>
      <button type="button" :class="{ active: view !== 'cases' }" @click="view = 'runs'; report = null">{{ $t('m0285') }}<span v-if="activeRun" class="qae-dot"></span></button>
    </div>

    <!-- ========== 题目 ========== -->
    <template v-if="view === 'cases'">
      <div class="qae-toolbar">
        <div class="qae-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input v-model="keyword" :placeholder="$t('m0286')">
        </div>
        <template v-if="canManage">
          <button type="button" class="btn-create-agent qae-btn" @click="openCase(null)"><i class="fa-solid fa-plus"></i><span>{{ $t('m0287') }}</span></button>
          <button type="button" class="btn-secondary qae-btn" @click="openFromFaq"><i class="fa-solid fa-list-check"></i> {{ $t('m0288') }}</button>
          <button type="button" class="btn-secondary qae-btn" :disabled="busy" @click="pickFile"><i class="fa-solid fa-file-import"></i> {{ $t('m0289') }}</button>
          <button type="button" class="btn-secondary qae-btn" @click="downloadTemplate"><i class="fa-solid fa-download"></i> {{ $t('m0290') }}</button>
          <button v-if="selected.size" type="button" class="btn-secondary qae-btn qae-danger" :disabled="busy" @click="removeSelected">{{ $t('m0291') }} {{ selected.size }}</button>
          <input ref="fileInput" type="file" accept=".xlsx,.xls,.json" hidden @change="importFile">
        </template>
      </div>

      <div v-if="!cases.length" class="qae-empty">
        <i class="fa-solid fa-clipboard-question"></i>
        <p>{{ $t('m0292') }}</p>
      </div>
      <div v-else class="qae-table-card">
        <table class="qae-table">
          <thead>
            <tr>
              <th v-if="canManage" class="qae-check"><input type="checkbox" :checked="allSelected" @change="toggleAll"></th>
              <th>{{ $t('m0293') }}</th>
              <th>{{ $t('m0294') }}</th>
              <th>{{ $t('m0295') }}</th>
              <th>{{ $t('m0296') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pagedCases" :key="c.id" :class="{ off: !c.enabled }" @click="openCase(c)">
              <td v-if="canManage" class="qae-check" @click.stop><input type="checkbox" :checked="selected.has(c.id)" @change="toggle(c.id)"></td>
              <td class="qae-q">
                {{ c.question }}
                <span v-if="c.holdout" class="qae-tag is-hold" :title="$t('m0297')">{{ $t('m0298') }}</span>
                <span v-if="!c.enabled" class="qae-tag">{{ $t('m0185') }}</span>
              </td>
              <td class="qae-muted">{{ c.groupName || '-' }}</td>
              <td>
                <span class="qae-tag" :class="'is-' + c.expectPath.toLowerCase()">{{ PATH_TEXT[c.expectPath] }}</span>
                <span v-if="c.mustContain.length" class="qae-muted">{{ $t('m0299') }} {{ c.mustContain.length }}</span>
                <span v-if="c.mustNotContain.length" class="qae-muted"> {{ $t('m0300') }} {{ c.mustNotContain.length }}</span>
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
        <button type="button" class="qae-back" @click="closeBaseline"><i class="fa-solid fa-arrow-left"></i> {{ $t('m0285') }}</button>
        <strong class="qae-report-title">{{ $t('m0301') }}</strong>
        <span class="qae-tag" :class="baseline.finished ? 'st-done' : 'st-running'">{{ baseline.finished ? $t('m0302') : $t('m0303', { p0: baseline.done, p1: baseline.total }) }}</span>
        <button type="button" class="btn-secondary qae-btn qae-right" @click="exportBaseline"><i class="fa-solid fa-file-export"></i> {{ $t('m0304') }}</button>
      </div>
      <div class="qae-cards">
        <div v-for="(m, k) in baseline.summary" :key="k" class="qae-card">
          <span>{{ MODE_TEXT[k] }}</span><strong>{{ percent(m.passRate) }}</strong>
          <em>{{ m.pass }} / {{ m.total }} {{ $t('m0305') }} {{ m.avgLatencyMs ?? '—' }} ms</em>
          <em>{{ $t('m0306') }} {{ m.modelCalls }} {{ $t('m0307') }} {{ (m.tokens || 0).toLocaleString() }} tokens<template v-if="m.contextKnown"> {{ $t('m0308') }} {{ m.inContext }}/{{ m.contextKnown }}</template></em>
        </div>
      </div>
      <div class="qae-table-card">
        <table class="qae-table">
          <thead><tr><th>{{ $t('m0309') }}</th><th v-for="k in baselineModes" :key="k">{{ MODE_TEXT[k] }}</th></tr></thead>
          <tbody>
            <tr v-for="(cells, name) in baseline.categories" :key="name">
              <td>{{ CATEGORY_TEXT[name] || name }}</td>
              <td v-for="k in baselineModes" :key="k">{{ cells[k] ? `${percent(cells[k].passRate)}（${cells[k].pass}/${cells[k].total}）` : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="qae-toolbar">
        <select v-model="categoryFilter" :aria-label="$t('deepOps.category')" @change="baselinePage = 1">
          <option value="">{{ $t('deepOps.allCategories') }}</option>
          <option v-for="(cells, name) in baseline.categories" :key="name" :value="name">{{ CATEGORY_TEXT[name] || name }}</option>
        </select>
        <select v-if="stopReasons.length" v-model="stopFilter" :aria-label="$t('deepOps.stopReason')" @change="baselinePage = 1">
          <option value="">{{ $t('deepOps.allStops') }}</option>
          <option v-for="s in stopReasons" :key="s" :value="s">{{ stopText(s) }}</option>
        </select>
      </div>
      <div class="qae-table-card">
        <table class="qae-table">
          <thead><tr><th>{{ $t('m0293') }}</th><th>{{ $t('m0309') }}</th><th v-for="k in baselineModes" :key="k">{{ MODE_TEXT[k] }}</th></tr></thead>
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
      <Pager v-if="filteredBaselineRows.length" v-model:page="baselinePage" v-model:size="resultSize" :total="filteredBaselineRows.length" />
    </template>

    <template v-else-if="!report">
      <div class="qae-toolbar">
        <span class="qae-muted">{{ $t('m0038') }} {{ runTotal }} {{ $t('m0310') }}</span>
        <span v-if="canManage" class="qae-right qae-baseline-start">
          <select v-model="baselineGroup" :aria-label="$t('m0311')">
            <option value="">{{ $t('m0312') }}</option>
            <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
          </select>
          <button type="button" class="btn-secondary qae-btn" :disabled="!!activeRun || busy || !cases.length" :title="$t('m0313')" @click="startBaseline">
            <i class="fa-solid fa-scale-balanced"></i> {{ $t('m0314') }}
          </button>
        </span>
        <button v-if="canManage" type="button" class="btn-create-agent qae-btn" :disabled="!!activeRun" @click="openStart">
          <i class="fa-solid fa-play"></i><span>{{ $t('m0315') }}</span>
        </button>
      </div>
      <div v-if="!runs.length" class="qae-empty">
        <i class="fa-solid fa-flask"></i>
        <p>{{ $t('m0316') }}</p>
      </div>
      <div v-for="r in runs" :key="r.id" class="qae-run" @click="openReport(r)">
        <div class="qae-run-main">
          <div class="qae-run-title">
            <strong>{{ r.label || formatTime(r.createdAt) }}</strong>
            <button v-if="r.batchId" type="button" class="qae-link" @click.stop="openBaseline(r.batchId)">{{ $t('m0301') }}</button>
            <span class="qae-tag">{{ r.mode === 'FULL' ? $t('m0317') : $t('m0318') }}</span>
            <span class="qae-tag" :class="'st-' + r.status.toLowerCase()">{{ RUN_STATUS[r.status] }}</span>
            <span v-if="r.drift" class="qae-tag is-warn" :title="r.drift">{{ $t('m0319') }}</span>
          </div>
          <div class="qae-muted">
            {{ formatTime(r.createdAt) }} · {{ r.done }} / {{ r.total }} {{ $t('m0320') }}
            <template v-if="r.promptTokens + r.completionTokens"> · {{ (r.promptTokens + r.completionTokens).toLocaleString() }} tokens</template>
            <template v-if="r.errorMessage"> · {{ r.errorMessage }}</template>
          </div>
          <div v-if="['QUEUED', 'RUNNING'].includes(r.status)" class="qae-progress"><span :style="{ width: pct(r) + '%' }"></span></div>
        </div>
        <div class="qae-run-stats">
          <span class="is-pass">{{ r.passed }} {{ $t('m0321') }}</span>
          <span class="is-fail">{{ r.failed }} {{ $t('m0322') }}</span>
          <span v-if="r.errors" class="is-err">{{ r.errors }} {{ $t('m0323') }}</span>
          <span v-if="r.review" class="qae-muted">{{ r.review }} {{ $t('m0324') }}</span>
        </div>
        <div v-if="canManage" class="qae-run-actions" @click.stop>
          <button v-if="['QUEUED', 'RUNNING'].includes(r.status)" type="button" class="qae-link" @click="cancel(r)">{{ $t('m0325') }}</button>
          <button v-else-if="r.errors || r.done < r.total" type="button" class="qae-link" :disabled="!!activeRun" @click="resume(r)">{{ $t('m0326') }}</button>
          <button v-if="!['QUEUED', 'RUNNING'].includes(r.status)" type="button" class="qae-link is-muted" @click="removeRun(r)">{{ $t('m0327') }}</button>
        </div>
      </div>
      <Pager v-if="runTotal" v-model:page="runPage" v-model:size="runSize" :total="runTotal" />
    </template>

    <!-- ========== 报告 ========== -->
    <template v-else>
      <div class="qae-toolbar">
        <button type="button" class="qae-back" @click="report = null"><i class="fa-solid fa-arrow-left"></i> {{ $t('m0285') }}</button>
        <strong class="qae-report-title">{{ report.label || formatTime(report.createdAt) }}</strong>
        <span class="qae-tag">{{ report.mode === 'FULL' ? $t('m0317') : $t('m0318') }}</span>
        <span class="qae-tag" :class="'st-' + report.status.toLowerCase()">{{ RUN_STATUS[report.status] }}</span>
        <button type="button" class="btn-secondary qae-btn qae-right" @click="exportCsv"><i class="fa-solid fa-file-export"></i> {{ $t('m0304') }}</button>
      </div>
      <p v-if="report.drift" class="qae-warn"><i class="fa-solid fa-circle-exclamation"></i> {{ report.drift }}{{ $t('m0328') }}</p>

      <div class="qae-cards">
        <div class="qae-card"><span>{{ $t('m0329') }}</span><strong>{{ percent(sum.passRate) }}</strong><em>{{ sum.pass }} / {{ sum.pass + sum.fail }}{{ $t('m0330') }} {{ sum.error }} {{ $t('m0331') }}{{ sum.review }} {{ $t('m0324') }}</em></div>
        <div class="qae-card" :class="{ bad: sum.wrongDirect > 0 }"><span>{{ $t('m0332') }}</span><strong>{{ percent(sum.wrongDirectRate) }}</strong><em>{{ sum.wrongDirect }} / {{ sum.directs }} {{ $t('m0333') }}</em></div>
        <div class="qae-card"><span>{{ $t('m0334') }}</span><strong>{{ percent(sum.refuseRate) }}</strong><em>{{ sum.refuseTotal }} {{ $t('m0335') }}</em></div>
        <div class="qae-card" :class="{ bad: sum.factMiss > 0 }"><span>{{ $t('m0336') }}</span><strong>{{ sum.factTotal ? sum.factMiss : '—' }}</strong><em>{{ sum.factTotal }} {{ $t('m0337') }}</em></div>
        <div class="qae-card"><span>{{ $t('m0338') }}</span><strong>{{ percent(sum.holdoutPassRate) }}</strong><em>{{ $t('m0339') }} {{ percent(sum.mainPassRate) }}（{{ sum.mainTotal }} {{ $t('m0340') }}</em></div>
        <div class="qae-card"><span>{{ $t('m0341') }}</span><strong>{{ lat(sum.faqLatency) }}</strong><em>{{ $t('m0342') }} {{ lat(sum.modelLatency) }}</em></div>
      </div>

      <div class="qae-baseline">
        <span class="qae-muted">{{ $t('m0343') }}</span>
        <select v-model="baselineId" @change="loadReport(report.id)">
          <option value="">{{ $t('m0344') }}</option>
          <option v-for="r in baselineOptions.filter(x => x.id !== report.id && x.mode === report.mode)" :key="r.id" :value="r.id">
            {{ r.label || formatTime(r.createdAt) }}（{{ r.passed }} {{ $t('m0345') }}
          </option>
        </select>
        <template v-if="report.baseline">
          <span class="qae-diff is-fail">{{ $t('m0346') }} {{ report.baseline.newFailures.length }}</span>
          <span class="qae-diff is-pass">{{ $t('m0347') }} {{ report.baseline.fixed.length }}</span>
          <span v-if="report.baseline.configChanges.length" class="qae-muted">{{ $t('m0348') }}{{ report.baseline.configChanges.join('、') }}</span>
          <span v-if="!report.baseline.comparable" class="qae-diff is-warn">{{ $t('m0349') }}</span>
        </template>
        <span v-else class="qae-muted">{{ $t('m0350') }}</span>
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
            <span v-if="isNewFailure(r)" class="qae-tag is-warn">{{ $t('m0351') }}</span>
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
              <template v-if="r.faqQuestion">{{ r.path === 'FAQ' ? $t('m0352') : $t('m0353') }}「{{ r.faqQuestion }}」</template>
              <template v-if="r.similarity != null"> {{ $t('m0354') }} {{ Number(r.similarity).toFixed(3) }}</template>
              <template v-if="r.imageCount || r.videoCount"> · {{ r.imageCount }} {{ $t('m0355') }} {{ r.videoCount }} {{ $t('m0356') }}</template>
              <template v-if="r.tokens"> · {{ r.tokens }} tokens</template>
              <button v-if="r.hasTrace" type="button" class="qae-link" @click="loadTrace(r)">{{ traces[r.id] ? $t('m0357') : $t('m0358') }}</button>
            </div>
            <CallTracePanel v-if="traces[r.id] && traces[r.id].steps" :trace="traces[r.id]" compact />
            <pre v-else-if="traces[r.id]" class="qae-pre">{{ JSON.stringify(traces[r.id], null, 2) }}</pre>
          </div>
        </div>
        <div v-if="!filteredResults.length" class="qae-empty"><p>{{ $t('m0359') }}</p></div>
      </div>
      <Pager v-if="filteredResults.length" v-model:page="resultPage" v-model:size="resultSize" :total="filteredResults.length" />
    </template>

    <!-- 题目弹窗 -->
    <div class="modal-backdrop" :class="{ open: caseOpen }" @click.self="caseOpen = false">
      <div class="modal-dialog qae-dialog">
        <div class="modal-header">
          <h3>{{ form.id ? (canManage ? $t('m0360') : $t('m0361')) : $t('m0287') }}</h3>
          <button type="button" class="btn-modal-close" @click="caseOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body qae-form">
          <label class="qae-field"><span>{{ $t('m0293') }}</span><input v-model="form.question" maxlength="500" :disabled="!canManage"></label>
          <label class="qae-field"><span>{{ $t('m0294') }}</span><input v-model="form.groupName" :placeholder="$t('m0362')" :disabled="!canManage"></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="form.holdout" type="checkbox" :disabled="!canManage"> {{ $t('m0363') }}</span></label>
          <div class="qae-field">
            <span>{{ $t('m0295') }}</span>
            <div class="qae-radios">
              <label v-for="(t, k) in PATH_TEXT" :key="k"><input v-model="form.expectPath" type="radio" :value="k" :disabled="!canManage"> {{ t }}</label>
            </div>
          </div>
          <label v-if="form.expectPath === 'FAQ' || form.expectPath === 'ANY'" class="qae-field"><span>{{ $t('m0364') }}</span><input v-model="form.expectFaqId" :placeholder="$t('m0365')" :disabled="!canManage"></label>
          <label class="qae-field qae-top"><span>{{ $t('m0366') }}</span><textarea v-model="form.forbidText" rows="2" :placeholder="$t('m0367')" :disabled="!canManage"></textarea></label>
          <label class="qae-field qae-top"><span>{{ $t('m0368') }}</span><textarea v-model="form.mustText" rows="3" :placeholder="$t('m0369')" :disabled="!canManage"></textarea></label>
          <label class="qae-field qae-top"><span>{{ $t('m0370') }}</span><textarea v-model="form.mustNotText" rows="2" :placeholder="$t('m0371')" :disabled="!canManage"></textarea></label>
          <div class="qae-field">
            <span>{{ $t('m0372') }}</span>
            <div class="qae-radios">
              <label><input v-model="form.expectMedia" type="radio" value="ANY" :disabled="!canManage"> {{ $t('m0373') }}</label>
              <label><input v-model="form.expectMedia" type="radio" value="YES" :disabled="!canManage"> {{ $t('m0374') }}</label>
              <label><input v-model="form.expectMedia" type="radio" value="NO" :disabled="!canManage"> {{ $t('m0375') }}</label>
            </div>
          </div>
          <label class="qae-field"><span>{{ $t('m0309') }}</span>
            <select v-model="form.category" :disabled="!canManage">
              <option value="">{{ $t('m0376') }}</option>
              <option v-for="(t, k) in CATEGORY_TEXT" :key="k" :value="k">{{ t }}</option>
            </select>
          </label>
          <label class="qae-field qae-top"><span>{{ $t('m0377') }}</span><textarea v-model="form.expectedText" rows="2" :placeholder="$t('m0378')" :disabled="!canManage"></textarea></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="form.allowRefusal" type="checkbox" :disabled="!canManage"> {{ $t('m0379') }}</span></label>
          <label class="qae-field"><span>{{ $t('m0380') }}</span><input v-model="form.note" maxlength="500" :disabled="!canManage"></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="form.enabled" type="checkbox" :disabled="!canManage"> {{ $t('m0187') }}</span></label>
        </div>
        <div class="modal-footer">
          <button v-if="form.id && canManage" type="button" class="btn-secondary qae-danger qae-left" :disabled="busy" @click="removeOne">{{ $t('m0327') }}</button>
          <button type="button" class="btn-secondary" @click="caseOpen = false">{{ canManage ? $t('m0175') : $t('m0381') }}</button>
          <button v-if="canManage" type="button" class="btn-create-agent" :disabled="busy || !form.question.trim()" @click="saveCase">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i><span>{{ $t('m0382') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 从 FAQ 生成 -->
    <div class="modal-backdrop" :class="{ open: faqOpen }" @click.self="faqOpen = false">
      <div class="modal-dialog qae-dialog-sm">
        <div class="modal-header">
          <h3>{{ $t('m0383') }}</h3>
          <button type="button" class="btn-modal-close" @click="faqOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body qae-form">
          <p class="qae-muted">{{ $t('m0384') }}</p>
          <label class="qae-field"><span>{{ $t('m0385') }}</span>
            <select v-model="faqForm.knowledgeBaseId">
              <option v-for="kb in kbOptions" :key="kb.id" :value="kb.id">{{ kb.name }}</option>
            </select>
          </label>
          <label class="qae-field"><span>{{ $t('m0386') }}</span><input v-model.number="faqForm.limit" type="number" min="1" max="500"> <span class="qae-muted">{{ $t('m0387') }}</span></label>
          <label class="qae-field"><span></span><span class="qae-inline"><input v-model="faqForm.includeAliases" type="checkbox"> {{ $t('m0388') }}</span></label>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="faqOpen = false">{{ $t('m0175') }}</button>
          <button type="button" class="btn-create-agent" :disabled="busy || !faqForm.knowledgeBaseId" @click="fromFaq">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i><span>{{ $t('m0389') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 开始评测 -->
    <div class="modal-backdrop" :class="{ open: startOpen }" @click.self="startOpen = false">
      <div class="modal-dialog qae-dialog-sm">
        <div class="modal-header">
          <h3>{{ $t('m0315') }}</h3>
          <button type="button" class="btn-modal-close" @click="startOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body qae-form">
          <div class="qae-modes">
            <label :class="{ active: startForm.mode === 'MATCH' }">
              <input v-model="startForm.mode" type="radio" value="MATCH">
              <strong>{{ $t('m0318') }}</strong><span>{{ $t('m0390') }}</span>
            </label>
            <label :class="{ active: startForm.mode === 'FULL' }">
              <input v-model="startForm.mode" type="radio" value="FULL">
              <strong>{{ $t('m0317') }}</strong><span>{{ $t('m0391') }}</span>
            </label>
          </div>
          <label class="qae-field"><span>{{ $t('m0042') }}</span><input v-model="startForm.label" :placeholder="$t('m0392')" maxlength="200"></label>
          <div v-if="estimate" class="qae-est">
            <div>{{ $t('m0038') }} <strong>{{ estimate.count }}</strong> {{ $t('m0393') }}<template v-if="estimate.count > estimate.max">{{ $t('m0394') }} {{ estimate.max }} {{ $t('m0395') }}</template></div>
            <div v-if="!estimate.faqDirectEnabled" class="qae-warn-text">{{ $t('m0396') }}{{ startForm.mode === 'MATCH' ? $t('m0397') : $t('m0398') }}。</div>
            <template v-if="startForm.mode === 'FULL'">
              <div>{{ $t('m0399') }} {{ estimate.maxModelCalls }} {{ $t('m0400') }} {{ (estimate.estimatedTokens || 0).toLocaleString() }} tokens（{{ estimate.model || $t('m0401') }}）</div>
              <div v-if="estimate.skippedTools?.length" class="qae-muted">{{ $t('m0402') }}{{ estimate.skippedTools.join('、') }}</div>
              <div class="qae-muted">{{ $t('m0403') }}</div>
            </template>
            <div v-if="estimate.running" class="qae-warn-text">{{ $t('m0404') }}</div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="startOpen = false">{{ $t('m0175') }}</button>
          <button type="button" class="btn-create-agent" :disabled="busy || !estimate || !estimate.count || estimate.running" @click="start">
            <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-play'"></i><span>{{ $t('m0405') }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { stopText } from '../utils/deepTrace'
import { t } from '../i18n'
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

const PATH_TEXT = { get ANY() { return t('m0373') }, get FAQ() { return t('m0406') }, get NOT_FAQ() { return t('m0407') }, get REFUSE() { return t('m0408') } }
const SOURCE_TEXT = { JSON: 'JSON', get MANUAL() { return t('m0409') }, EXCEL: 'Excel', FAQ: 'FAQ', get CORRECTION() { return t('m0410') } }
const RUN_STATUS = { get QUEUED() { return t('m0411') }, get RUNNING() { return t('m0192') }, get DONE() { return t('m0302') }, get FAILED() { return t('m0412') }, get CANCELLED() { return t('m0413') }, get INTERRUPTED() { return t('m0414') } }
const RESULT_STATUS = { get PASS() { return t('m0321') }, get FAIL() { return t('m0322') }, get ERROR() { return t('m0323') }, get REVIEW() { return t('m0324') }, get PENDING() { return t('m0415') } }
const FILTERS = [
  { value: 'all', get label() { return t('m0223') } },
  { value: 'FAIL', get label() { return t('m0322') } },
  { value: 'new', get label() { return t('m0346') } },
  { value: 'ERROR', get label() { return t('m0323') } },
  { value: 'REVIEW', get label() { return t('m0324') } },
  { value: 'PASS', get label() { return t('m0321') } }
]

const CATEGORY_TEXT = { get SIMPLE() { return t('m0416') }, get COMPOUND() { return t('m0417') }, get ENUM() { return t('m0418') }, get MISSING() { return t('m0419') }, get CONFLICT() { return t('m0420') }, get ACCESS() { return t('m0421') } }
const MODE_TEXT = { get PRE_RETRIEVE() { return t('m0422') }, get AGENTIC() { return t('m0423') }, get VERIFIED() { return t('deep.mode') } }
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
          h('span', t('m0424', { p0: p.total })),
          h('select', {
            class: 'logs-size-select', value: p.size,
            onChange: e => { emit('update:size', Number(e.target.value)); emit('update:page', 1) }
          }, [10, 20, 50].map(n => h('option', { value: n, selected: n === p.size }, t('m0425', { p0: n }))))
        ]),
        h('div', { class: 'logs-pager-controls' }, [
          h('button', { type: 'button', disabled: p.page <= 1, onClick: () => emit('update:page', p.page - 1) },
            [h('i', { class: 'fa-solid fa-chevron-left' }), t('m0426')]),
          h('span', { class: 'logs-page-indicator' }, t('m0427', { p0: p.page, p1: pages })),
          h('button', { type: 'button', disabled: p.page >= pages, onClick: () => emit('update:page', p.page + 1) },
            [t('m0428'), h('i', { class: 'fa-solid fa-chevron-right' })])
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
  if (r.status === 'PENDING') return t('m0415')
  if (r.status === 'ERROR' && !r.path) return t('m0323')
  if (r.path === 'FAQ') return t('m0429')
  if (r.path === 'FAQ_MISS') return t('m0430')
  return t('m0431')
}
function percent(v) {
  return v == null ? t('m0432') : (v * 100).toFixed(1).replace(/\.0$/, '') + '%'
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
    showToast(res.message || t('m0181'), 'error')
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
    showToast(res.message || t('m0433'), 'error')
    return false
  }
  selected.value = new Set()
  await loadCases()
  return true
}
async function removeSelected() {
  if (!(await confirmDialog({ title: t('m0434', { p0: selected.value.size }), message: t('m0435'), confirmText: t('m0327'), tone: 'danger' }))) return
  await deleteIds([...selected.value])
}
async function removeOne() {
  if (!(await confirmDialog({ title: t('m0436'), message: form.question, confirmText: t('m0327'), tone: 'danger' }))) return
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
    showToast(res.message || t('m0437'), 'error')
    return
  }
  showToast(t('m0438', { p0: res.data.created, p1: res.data.skipped ? t('m0439', { p0: res.data.skipped }) : '' }), 'success')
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
    showToast(res.message || t('m0440'), 'error', 6000)
    return
  }
  const d = res.data
  const errs = d.errors || []
  showToast(t('m0441', { p0: d.created, p1: d.skipped ? t('m0442', { p0: d.skipped }) : '', p2: errs.length ? t('m0443', { p0: errs.length, p1: errs[0].row, p2: errs[0].message }) : '' }),
    errs.length ? 'warning' : 'success', errs.length ? 8000 : 4000)
  await loadCases()
}
function downloadTemplate() {
  downloadFile(`${base.value}/cases/template`, t('m0444'))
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
const categoryFilter = ref('')
const stopFilter = ref('')
const stopReasons = computed(() => [...new Set((baseline.value?.rows || []).map(r => r.modes.VERIFIED?.stopReason).filter(Boolean))])
const filteredBaselineRows = computed(() => (baseline.value?.rows || []).filter(r =>
  (!categoryFilter.value || (r.category || '未分类') === categoryFilter.value)
  && (!stopFilter.value || r.modes.VERIFIED?.stopReason === stopFilter.value)))
const baselineGroup = ref('')
const baselinePage = ref(1)
let baselineTimer = null
const groups = computed(() => [...new Set(cases.value.map(c => c.groupName).filter(Boolean))].sort())
const baselineModes = computed(() => Object.keys(MODE_TEXT).filter(k => baseline.value?.summary?.[k]))
const pagedBaselineRows = computed(() => filteredBaselineRows.value.slice((baselinePage.value - 1) * resultSize.value, baselinePage.value * resultSize.value))

async function startBaseline() {
  const count = cases.value.filter(c => c.enabled && (!baselineGroup.value || c.groupName === baselineGroup.value)).length
  if (!(await confirmDialog({ title: t('m0445'), message: t('m0446', { p0: count, p1: count * 6 }), confirmText: t('m0405'), tone: 'warning' }))) return
  busy.value = true
  const res = await http.post(`${base.value}/baselines`, { groupName: baselineGroup.value || null, repeats: 3 })
  busy.value = false
  if (!res.success) {
    showToast(res.message || t('m0447'), 'error')
    return
  }
  if (res.data.agenticSkipped) showToast(t('m0448'), 'warning', 5000)
  await loadRuns()
  openBaseline(res.data.batchId)
}
async function openBaseline(batchId) {
  clearTimeout(baselineTimer)
  const res = await http.get(`${base.value}/baselines/${encodeURIComponent(batchId)}`)
  if (!res.success) {
    showToast(res.message || t('m0449'), 'error')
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
  downloadFile(`${base.value}/baselines/${encodeURIComponent(baseline.value.batchId)}/export`, t('m0450', { p0: baseline.value.batchId }))
}

const startOpen = ref(false)
const startForm = reactive({ mode: 'MATCH', label: '' })
const estimate = ref(null)
async function loadEstimate() {
  estimate.value = null
  const res = await http.post(`${base.value}/estimate`, { mode: startForm.mode })
  if (res.success) estimate.value = res.data
  else showToast(res.message || t('m0451'), 'error')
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
    showToast(res.message || t('m0452'), 'error', 6000)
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
  if (!res.success) showToast(res.message || t('m0453'), 'error')
  loadRuns()
}
async function resume(r) {
  const res = await http.post(`${base.value}/runs/${encodeURIComponent(r.id)}/resume`)
  if (!res.success) showToast(res.message || t('m0454'), 'error')
  loadRuns()
}
async function removeRun(r) {
  if (!(await confirmDialog({ title: t('m0455'), message: t('m0456', { p0: r.label || formatTime(r.createdAt) }), confirmText: t('m0327'), tone: 'danger' }))) return
  const res = await http.delete(`${base.value}/runs/${encodeURIComponent(r.id)}`)
  if (!res.success) showToast(res.message || t('m0433'), 'error')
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
    if (!silent) showToast(res.message || t('m0457'), 'error')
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
    showToast(res.message || t('m0458'), 'info')
    return
  }
  try {
    traces[r.id] = JSON.parse(res.data)
  } catch {
    traces[r.id] = { raw: res.data }
  }
}
function exportCsv() {
  downloadFile(`${base.value}/runs/${encodeURIComponent(report.value.id)}/export`, t('m0459', { p0: report.value.id }))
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
