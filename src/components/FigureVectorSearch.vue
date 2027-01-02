<template>
  <dialog ref="dlg" class="fvs" aria-labelledby="fvs-title" @close="$emit('close')">
    <div class="fvs-shell">
      <header class="fvs-head">
        <div>
          <h1 id="fvs-title">{{ $t('m1049') }}</h1>
          <p>{{ $t('m1050') }}</p>
        </div>
        <button type="button" class="fvs-x" :aria-label="$t('m0381')" @click="close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      </header>

      <div class="fvs-query">
        <form class="fvs-text" @submit.prevent="searchText">
          <label class="fvs-sr" for="fvs-input">{{ $t('m1051') }}</label>
          <input id="fvs-input" v-model="query" type="search" maxlength="200" autocomplete="off" :placeholder="$t('m1052')" autofocus>
          <button type="submit" class="btn-create-agent" :disabled="busy || !query.trim()">
            <i :class="busy && mode === 'text' ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-magnifying-glass'" aria-hidden="true"></i> {{ $t('m1053') }}
          </button>
        </form>
        <label
          class="fvs-drop"
          :class="{ over: dragOver }"
          @dragover.prevent="dragOver = true"
          @dragleave="dragOver = false"
          @drop.prevent="onDrop"
        >
          <input type="file" accept="image/png,image/jpeg,image/webp,image/bmp" class="fvs-sr" @change="onPick">
          <img v-if="preview" :src="preview" :alt="$t('m1054')">
          <i v-else class="fa-regular fa-image" aria-hidden="true"></i>
          <span>{{ preview ? $t('m1055') : $t('m1056') }}<small>{{ $t('m1057') }}</small></span>
        </label>
      </div>

      <p class="fvs-meta" role="status" aria-live="polite">
        <template v-if="busy">{{ $t('m1058') }}</template>
        <template v-else-if="error"><i class="fa-solid fa-circle-xmark" aria-hidden="true"></i> {{ error }}</template>
        <template v-else-if="results">
          {{ $t('m1059') }} {{ results.length }} {{ $t('m1060') }} {{ threshold }}{{ $t('m1061') }} {{ passedCount }} {{ $t('m1062') }}
        </template>
        <template v-else>{{ $t('m1063') }}</template>
      </p>

      <ul v-if="results && results.length" class="fvs-grid">
        <li v-for="r in results" :key="r.figure.figureId" :class="{ dim: !r.passed }">
          <a :href="r.figure.url" target="_blank" rel="noopener" class="fvs-thumb">
            <img :src="r.figure.thumbnailUrl || r.figure.url" :alt="r.figure.caption || $t('m1064')" loading="lazy">
          </a>
          <div class="fvs-info">
            <span class="fvs-score" :class="r.passed ? 'ok' : 'low'">{{ r.score.toFixed(2) }}</span>
            <span class="fvs-tag">{{ r.passed ? $t('m1065') : $t('m1066') }}</span>
          </div>
          <p class="fvs-cap" :title="r.figure.caption || ''">{{ r.figure.caption || r.figure.sectionTitle || $t('m1067') }}</p>
          <p class="fvs-doc">{{ r.figure.documentName }}<template v-if="r.figure.pageNumber"> {{ $t('m1068') }} {{ r.figure.pageNumber }} {{ $t('m0244') }}</template></p>
        </li>
      </ul>
      <p v-else-if="results" class="fvs-empty">{{ $t('m1069') }}</p>
    </div>
  </dialog>
</template>

<script setup>
import { t } from '../i18n'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { http } from '../api/http'

const props = defineProps({
  open: { type: Boolean, default: false },
  kbId: { type: String, default: '' },
  threshold: { type: Number, default: 0.4 }
})
const emit = defineEmits(['close'])

const dlg = ref(null)
const query = ref('')
const busy = ref(false)
const mode = ref('')
const error = ref('')
const results = ref(null)
const preview = ref('')
const dragOver = ref(false)
const passedCount = computed(() => (results.value || []).filter(r => r.passed).length)
const url = computed(() => `/api/knowledge-bases/${encodeURIComponent(props.kbId)}/figures/vector-search`)

watch(() => props.open, async v => {
  if (v) {
    results.value = null
    error.value = ''
    await nextTick()
    if (!dlg.value.open) dlg.value.showModal()
  } else if (dlg.value?.open) {
    dlg.value.close()
  }
})

onBeforeUnmount(() => { if (preview.value) URL.revokeObjectURL(preview.value) })

function close() {
  if (dlg.value?.open) dlg.value.close()
  else emit('close')
}

async function run(request, kind) {
  busy.value = true
  mode.value = kind
  error.value = ''
  try {
    const res = await request()
    if (res.success) {
      results.value = res.data || []
    } else {
      results.value = null
      error.value = res.message || t('m1070')
    }
  } finally {
    busy.value = false
  }
}

function searchText() {
  const q = query.value.trim()
  if (!q || busy.value) return
  run(() => http.post(url.value, { query: q }), 'text')
}

function searchImage(file) {
  if (!file || busy.value) return
  if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
    error.value = t('m1071')
    return
  }
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = URL.createObjectURL(file)
  const fd = new FormData()
  fd.append('file', file)
  run(() => http.upload(url.value, fd), 'image')
}

function onPick(e) {
  searchImage(e.target.files?.[0])
  e.target.value = ''
}

function onDrop(e) {
  dragOver.value = false
  searchImage(e.dataTransfer?.files?.[0])
}
</script>

<style scoped>
.fvs { position: fixed; inset: 0; margin: auto; height: fit-content; width: min(820px, 94vw); max-height: 90vh; padding: 0; border: none; border-radius: 16px; background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .3); }
.fvs:modal { overscroll-behavior: contain; }
.fvs::backdrop { background: rgba(15, 23, 42, .45); overflow: hidden; overscroll-behavior: contain; }
.fvs[open] { display: flex; }
.fvs-shell { display: flex; flex-direction: column; width: 100%; min-height: 0; overflow: auto; }
.fvs-head { display: flex; align-items: flex-start; gap: 12px; padding: 18px 22px 14px; border-bottom: 1px solid var(--border-color); }
.fvs-head h1 { margin: 0; font-size: 17px; }
.fvs-head p { margin: 4px 0 0; font-size: 12.5px; color: var(--text-muted); }
.fvs-x { margin-left: auto; width: 32px; height: 32px; border: none; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.fvs-x:hover { background: var(--bg-input, rgba(148, 163, 184, .15)); color: var(--text-primary, inherit); }
.fvs-query { display: grid; grid-template-columns: 1fr minmax(200px, 240px); gap: 12px; padding: 16px 22px 4px; }
.fvs-text { display: flex; gap: 8px; align-items: center; }
.fvs-text input { flex: 1; min-width: 0; padding: 9px 11px; border: 1px solid var(--border-color); border-radius: 10px; font-size: 13px; background: var(--bg-input, var(--bg-card, #fff)); color: var(--text-primary, inherit); }
.fvs-text input:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 1px; }
.fvs-drop { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px dashed var(--border-color); border-radius: 12px; cursor: pointer; font-size: 13px; transition: border-color .15s, background .15s; }
.fvs-drop:hover, .fvs-drop.over { border-color: var(--accent-blue, #3b82f6); background: rgba(59, 130, 246, .06); }
.fvs-drop:has(input:focus-visible) { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.fvs-drop > i { font-size: 20px; color: var(--accent-blue, #3b82f6); }
.fvs-drop img { width: 40px; height: 40px; object-fit: cover; border-radius: 8px; }
.fvs-drop small { display: block; font-size: 11px; color: var(--text-muted); }
.fvs-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.fvs-meta { margin: 8px 22px 0; font-size: 12px; color: var(--text-muted); }
.fvs-meta i { color: #e11d48; }
.fvs-grid { list-style: none; margin: 0; padding: 12px 22px 20px; display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; }
.fvs-grid li { display: flex; flex-direction: column; gap: 4px; padding: 8px; border: 1px solid var(--border-color); border-radius: 12px; min-width: 0; transition: opacity .15s; }
.fvs-grid li.dim { opacity: .6; }
.fvs-thumb { display: block; aspect-ratio: 4 / 3; border-radius: 8px; overflow: hidden; background: var(--bg-input, rgba(148, 163, 184, .12)); }
.fvs-thumb img { width: 100%; height: 100%; object-fit: contain; }
.fvs-info { display: flex; align-items: center; gap: 6px; }
.fvs-score { font-variant-numeric: tabular-nums; font-weight: 700; font-size: 14px; }
.fvs-score.ok { color: #059669; }
.fvs-score.low { color: var(--text-muted); }
.fvs-tag { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: var(--bg-input, rgba(148, 163, 184, .14)); color: var(--text-secondary, var(--text-muted)); }
.fvs-cap { margin: 0; font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fvs-doc { margin: 0; font-size: 11.5px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fvs-empty { margin: 12px 22px 22px; font-size: 13px; color: var(--text-muted); }
@media (max-width: 640px) {
  .fvs-query { grid-template-columns: 1fr; }
}
</style>
