<template>
  <div class="gateway-policy-bar gw-policy-card gud-card">
    <div class="gw-policy-head">
      <div class="gw-policy-title"><i class="fa-solid fa-sliders"></i> {{ $t('m1459') }}</div>
      <span class="gw-policy-sub">{{ $t('m1460') }}</span>
    </div>

    <div class="gud-list">
      <div v-for="row in rows" :key="row.usage" class="gud-row" :class="{ 'is-bad': row.status === 'UNAVAILABLE' }">
        <div class="gud-head">
          <div class="gud-name">
            <i :class="ICONS[row.usage]"></i>
            <span>{{ row.label }}</span>
            <span v-if="row.requirement && row.requirement !== '无'" class="gud-req">{{ row.requirement }}</span>
          </div>
          <div class="gud-desc">{{ row.usedBy }}</div>
        </div>

        <div v-if="row.usage === 'VISION'" class="gud-fields">
          <router-link to="/dashboard?tab=gateway-vision" class="gud-link gud-goto">
            {{ $t('m1461') }} <i class="fa-solid fa-arrow-right"></i>
          </router-link>
        </div>
        <div v-else class="gud-fields">
          <div class="gud-pick">
            <select v-model="draft[row.usage].providerId" @change="onPrimaryChange(row.usage)">
              <option value="">{{ row.whenUnset }}</option>
              <option v-for="p in channelsFor(row.usage)" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
            <select v-if="draft[row.usage].providerId" v-model="draft[row.usage].model">
              <option value="">{{ defaultModelLabel(row.usage, draft[row.usage].providerId) }}</option>
              <option v-for="m in modelsFor(row.usage, draft[row.usage].providerId)" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
          <div v-if="draft[row.usage].providerId && showFallback[row.usage]" class="gud-pick gud-fallback">
            <span class="gud-fb-label">{{ $t('m1076') }}</span>
            <select v-model="draft[row.usage].fallbackProviderId" @change="draft[row.usage].fallbackModel = ''">
              <option value="">{{ $t('m1236') }}</option>
              <option v-for="p in channelsFor(row.usage).filter(x => x.id !== draft[row.usage].providerId)"
                      :key="'fb-' + p.id" :value="p.id">{{ p.name }}</option>
            </select>
            <select v-if="draft[row.usage].fallbackProviderId" v-model="draft[row.usage].fallbackModel">
              <option value="">{{ defaultModelLabel(row.usage, draft[row.usage].fallbackProviderId) }}</option>
              <option v-for="m in modelsFor(row.usage, draft[row.usage].fallbackProviderId)" :key="'fm-' + m" :value="m">{{ m }}</option>
            </select>
          </div>
          <button v-else-if="draft[row.usage].providerId" type="button" class="gud-link" @click="showFallback[row.usage] = true">
            <i class="fa-solid fa-plus"></i> {{ $t('m1462') }}
          </button>
        </div>

        <div class="gud-effect" :title="probeTitle(row)">
          <span class="gud-dot" :class="dotClass(row)"></span>
          <div class="gud-effect-text">
            <span class="gud-effect-main">
              {{ row.effectiveProvider ? row.effectiveProvider + (row.effectiveModel ? ' / ' + row.effectiveModel : '') : row.effectiveSource }}
            </span>
            <span class="gud-effect-sub">
              <template v-if="row.effectiveProvider">{{ row.effectiveSource }}</template>
              <span v-if="row.effectiveLocal === true" class="gud-tag is-local">{{ $t('m1463') }}</span>
              <span v-else-if="row.effectiveLocal === false" class="gud-tag is-cloud">{{ $t('m1464') }}</span>
            </span>
          </div>
        </div>

        <div class="gud-act">
          <template v-if="dirty(row)">
            <button type="button" class="gud-link" :disabled="saving === row.usage" @click="fill(row)">{{ $t('m1241') }}</button>
            <button type="button" class="btn-create-agent gud-save" :disabled="saving === row.usage" @click="save(row)">
              <i :class="saving === row.usage ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i><span>{{ $t('m0382') }}</span>
            </button>
          </template>
        </div>

        <p v-if="row.statusMessage || row.warning" class="gud-note" :class="row.statusMessage ? 'is-bad' : 'is-warn'">
          <i class="fa-solid fa-circle-exclamation"></i> {{ row.statusMessage || row.warning }}
        </p>
      </div>
    </div>

    <p class="gud-hint">
      {{ $t('m1465') }}
    </p>
  </div>
</template>

<script setup>
import { t } from '../../i18n'
import { reactive, ref, watch } from 'vue'
import { http } from '../../api/http'
import { useToast } from '../../composables/useToast'

const props = defineProps({
  providers: { type: Array, default: () => [] },
  reloadKey: { type: Number, default: 0 }
})
const emit = defineEmits(['saved', 'issues'])
const { showToast } = useToast()

const EDITABLE = ['ASSISTANT', 'BACKGROUND', 'VISION']
const ICONS = {
  ASSISTANT: 'fa-solid fa-robot',
  BACKGROUND: 'fa-solid fa-gears',
  VISION: 'fa-solid fa-image'
}

const rows = ref([])
const saving = ref('')
const draft = reactive(Object.fromEntries(EDITABLE.map(u => [u, { providerId: '', model: '', fallbackProviderId: '', fallbackModel: '' }])))
const showFallback = reactive(Object.fromEntries(EDITABLE.map(u => [u, false])))

function ready(p) {
  return p.enabled && p.configured && p.lastProbeStatus === 'SUCCESS'
}

function channelsFor(usage) {
  const list = props.providers.filter(ready)
  return usage === 'VISION' ? list.filter(p => (p.visionModelList || []).length) : list
}

function modelsFor(usage, providerId) {
  const p = props.providers.find(x => x.id === providerId)
  if (!p) return []
  const list = usage === 'VISION' ? (p.visionModelList || []) : (p.modelList || [])
  return list.filter(m => m && m !== p.defaultModel)
}

function defaultModelLabel(usage, providerId) {
  const p = props.providers.find(x => x.id === providerId)
  if (!p) return t('m0182')
  if (usage === 'VISION' && !(p.visionModelList || []).includes(p.defaultModel)) return t('m1466')
  return p.defaultModel ? t('m1467', { p0: p.defaultModel }) : t('m0182')
}

function onPrimaryChange(usage) {
  const d = draft[usage]
  d.model = ''
  if (d.fallbackProviderId === d.providerId) d.fallbackProviderId = ''
}

function fill(row) {
  Object.assign(draft[row.usage], {
    providerId: row.providerId || '',
    model: row.model || '',
    fallbackProviderId: row.fallbackProviderId || '',
    fallbackModel: row.fallbackModel || ''
  })
  showFallback[row.usage] = !!row.fallbackProviderId
}

function dirty(row) {
  const d = draft[row.usage]
  return (d.providerId || '') !== (row.providerId || '')
    || (d.model || '') !== (row.model || '')
    || (d.fallbackProviderId || '') !== (row.fallbackProviderId || '')
    || (d.fallbackModel || '') !== (row.fallbackModel || '')
}

function dotClass(row) {
  if (row.status === 'UNAVAILABLE') return 'is-bad'
  if (row.status === 'OK') return 'is-ok'
  return 'is-idle'
}

function probeTitle(row) {
  if (!row.lastProbeAt) return ''
  const t = String(row.lastProbeAt).replace('T', ' ').slice(0, 16)
  return t('m1468', { p0: row.lastProbeStatus === 'SUCCESS' ? t('m0321') : t('m0322'), p1: t })
}

async function load() {
  const res = await http.get('/api/model-gateway/usage-defaults')
  if (!res.success) return
  rows.value = (res.data || []).filter(r => EDITABLE.includes(r.usage))
  rows.value.forEach(fill)
  emit('issues', rows.value.filter(r => r.status === 'UNAVAILABLE').length)
}

async function save(row) {
  const d = draft[row.usage]
  saving.value = row.usage
  const res = await http.put(`/api/model-gateway/usage-defaults/${row.usage}`, {
    providerId: d.providerId || null,
    model: d.model || null,
    fallbackProviderId: d.providerId ? (d.fallbackProviderId || null) : null,
    fallbackModel: d.providerId && d.fallbackProviderId ? (d.fallbackModel || null) : null
  })
  saving.value = ''
  if (!res.success) {
    showToast(res.message || t('m0181'), 'error')
    return
  }
  showToast(t('m1469', { p0: row.label }), 'success')
  emit('saved', row.usage)
}

watch(() => props.reloadKey, load, { immediate: true })
</script>

<style scoped src="../../assets/gateway.css"></style>

<style scoped>
.gud-list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  overflow: hidden;
}

.gud-row {
  display: grid;
  grid-template-columns: minmax(170px, 0.9fr) minmax(260px, 1.6fr) minmax(190px, 1fr) 128px;
  align-items: center;
  gap: 8px 16px;
  padding: 12px 14px;
  background: var(--bg-card);
}

.gud-row + .gud-row {
  border-top: 1px solid var(--border-color);
}

.gud-row.is-bad {
  background: rgba(244, 63, 94, 0.04);
}

.gud-name {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.gud-name i {
  width: 14px;
  font-size: 12px;
  color: var(--text-muted);
}

.gud-req {
  padding: 0 6px;
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  color: var(--text-muted);
  border: 1px solid var(--border-color);
  border-radius: 9px;
}

.gud-desc {
  margin: 3px 0 0 21px;
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.5;
}

.gud-fields {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.gud-pick {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.gud-pick select {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 8px;
  font-size: 12.5px;
  color: var(--text-primary);
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: 8px;
}

.gud-fb-label {
  flex: none;
  font-size: 12px;
  color: var(--text-muted);
}

.gud-link {
  align-self: flex-start;
  padding: 0;
  font: inherit;
  font-size: 12px;
  color: var(--brand-text, var(--accent-blue));
  background: none;
  border: none;
  cursor: pointer;
}

.gud-goto {
  text-decoration: none;
}

.gud-link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.gud-effect {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.gud-dot {
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: 5px;
  border-radius: 50%;
}

.gud-dot.is-ok { background: var(--accent-emerald); }
.gud-dot.is-bad { background: var(--accent-rose, #f43f5e); }
.gud-dot.is-idle { background: var(--text-muted); opacity: 0.5; }

.gud-effect-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.gud-effect-main {
  font-size: 12.5px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gud-effect-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.gud-tag {
  padding: 0 6px;
  font-size: 11px;
  line-height: 16px;
  border-radius: 8px;
}

.gud-tag.is-local { color: var(--accent-emerald); background: rgba(16, 185, 129, 0.12); }
.gud-tag.is-cloud { color: var(--accent-blue); background: rgba(59, 130, 246, 0.12); }

.gud-act {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.gud-save {
  height: 30px;
  padding: 0 12px;
  font-size: 12px;
}

.gud-note {
  grid-column: 1 / -1;
  margin: 0 0 0 21px;
  font-size: 12px;
}

.gud-note.is-bad { color: var(--accent-rose, #f43f5e); }
.gud-note.is-warn { color: var(--accent-amber, #d97706); }

.gud-hint {
  margin: 10px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-muted);
}

@media (max-width: 1100px) {
  .gud-row {
    grid-template-columns: 1fr 1fr;
  }
  .gud-fields {
    grid-column: 1 / -1;
    order: 3;
  }
}
</style>
