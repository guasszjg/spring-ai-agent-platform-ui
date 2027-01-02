<template>
  <section v-if="items.length" class="rf" :aria-label="$t('m3816')">
    <header v-if="title || subtitle" class="rf-head">
      <i class="fa-regular fa-images" aria-hidden="true"></i>
      <span class="rf-title">{{ title }}</span>
      <span class="rf-sub">{{ subtitle }}</span>
    </header>
    <ul class="rf-grid">
      <li v-for="(f, i) in items" :key="f.figureId || f.figure_id || i">
        <button type="button" class="rf-card" :title="label(f)" @click="open(i)">
          <span class="rf-thumb">
            <img
              v-if="!broken.has(i)"
              :src="thumb(f)"
              :alt="label(f)"
              :width="f.width || 320"
              :height="f.height || 200"
              loading="lazy"
              decoding="async"
              @error="markBroken(i)"
            >
            <span v-else class="rf-missing"><i class="fa-regular fa-image" aria-hidden="true"></i> {{ $t('m3817') }}</span>
          </span>
          <span class="rf-caption">{{ label(f) }}</span>
          <span v-if="showRelation && relation(f)" class="rf-rel">{{ relation(f) }}</span>
          <span class="rf-source"><i class="fa-regular fa-file-lines" aria-hidden="true"></i> {{ docName(f) }}</span>
        </button>
      </li>
    </ul>

    <dialog ref="dlg" class="rf-dialog" closedby="any" :aria-labelledby="titleId" @close="current = -1">
      <template v-if="active">
        <div class="rf-dialog-bar">
          <h1 :id="titleId" class="rf-dialog-title">{{ label(active) }}</h1>
          <span class="rf-dialog-source">{{ docName(active) }}<template v-if="pageOf(active)"> {{ $t('m1068') }} {{ pageOf(active) }} {{ $t('m0244') }}</template></span>
          <form method="dialog" class="rf-dialog-close">
            <button type="submit" :aria-label="$t('m0381')" autofocus><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          </form>
        </div>
        <div class="rf-stage">
          <button v-if="items.length > 1" type="button" class="rf-nav prev" :aria-label="$t('m3818')" @click="step(-1)">
            <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
          </button>
          <img :src="full(active)" :alt="label(active)" :width="active.width || undefined" :height="active.height || undefined">
          <button v-if="items.length > 1" type="button" class="rf-nav next" :aria-label="$t('m3819')" @click="step(1)">
            <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
          </button>
        </div>
        <p class="rf-note">{{ $t('m3820') }}<template v-if="items.length > 1"> {{ current + 1 }} / {{ items.length }}</template></p>
      </template>
    </dialog>
  </section>
</template>

<script setup>
import { t } from '../i18n'
import { computed, ref, nextTick } from 'vue'

const props = defineProps({
  attachments: { type: Array, default: () => [] },
  title: { type: String, get default() { return t('m3816') } },
  subtitle: { type: String, get default() { return t('m3821') } },
  // 召回测试里显示关联方式（图注 / 手动 / 识别）
  showRelation: { type: Boolean, default: false }
})

const RELATION = { get CAPTION() { return t('m3822') }, get MANUAL() { return t('m3823') }, get POSITION() { return t('m3824') }, get VLM_REVIEW() { return t('m3825') }, get IMAGE_VECTOR() { return t('m3826') }, get OCR() { return t('m3827') }, get VLM() { return t('m3828') } }
const relation = f => RELATION[f.relationType || f.relation_type] || ''

const items = computed(() => (props.attachments || []).filter(a => a && (a.url || a.thumbnailUrl || a.thumbnail_url)))
const dlg = ref(null)
const current = ref(-1)
const broken = ref(new Set())
const titleId = `rf-title-${Math.random().toString(36).slice(2, 8)}`
const active = computed(() => (current.value >= 0 ? items.value[current.value] : null))

const thumb = f => f.thumbnailUrl || f.thumbnail_url || f.url
const full = f => f.url || f.thumbnailUrl || f.thumbnail_url
const docName = f => f.documentName || f.document_name || t('m3829')
const pageOf = f => f.pageNumber ?? f.page_number ?? null

function label(f) {
  if (f.caption) return f.caption
  const section = f.sectionTitle || f.section_title
  const page = pageOf(f)
  return [section, page ? t('m0916', { p0: page }) : ''].filter(Boolean).join(' · ') || t('m0917')
}

function markBroken(i) {
  const next = new Set(broken.value)
  next.add(i)
  broken.value = next
}

let lightDismissPatched = false

async function open(i) {
  current.value = i
  await nextTick()
  const d = dlg.value
  if (!d) return
  patchLightDismiss(d)
  if (!d.open) d.showModal()
}

function step(delta) {
  const n = items.value.length
  current.value = (current.value + delta + n) % n
}

// closedby="any" 的兜底：不支持的浏览器（Safari）点遮罩也能关；按指针位置判断，拖选文字到遮罩上不会误关
function patchLightDismiss(d) {
  if (lightDismissPatched || 'closedBy' in HTMLDialogElement.prototype) return
  lightDismissPatched = true
  const outside = e => {
    const r = d.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }
  let pressedOutside = false
  d.addEventListener('pointerdown', e => { pressedOutside = outside(e) })
  d.addEventListener('pointerup', e => { if (pressedOutside && outside(e)) d.close() })
}
</script>

<style scoped>
.rf { margin-top: 10px; max-width: 640px; }
.rf-head { display: flex; align-items: baseline; gap: 6px; font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }
.rf-head i { color: var(--accent-blue, #3b82f6); }
.rf-title { font-weight: 600; color: var(--text-primary, inherit); }
.rf-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 168px), 1fr)); gap: 8px; }
.rf-card {
  display: flex; flex-direction: column; gap: 4px; width: 100%; padding: 6px; text-align: start; cursor: zoom-in;
  border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-card, #fff); color: var(--text-primary, inherit);
  transition: border-color .15s, box-shadow .15s;
}
.rf-card:hover { border-color: var(--accent-blue, #3b82f6); box-shadow: 0 2px 10px rgba(59, 130, 246, .12); }
.rf-card:focus-visible { outline: 2px solid var(--accent-blue, #3b82f6); outline-offset: 2px; }
.rf-thumb { display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 6px; background: var(--bg-input, rgba(148, 163, 184, .12)); }
.rf-thumb img { width: 100%; height: 100%; object-fit: contain; }
.rf-missing { font-size: 12px; color: var(--text-muted); }
.rf-caption { font-size: 12.5px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rf-rel { align-self: flex-start; padding: 0 6px; border-radius: 999px; font-size: 11px; line-height: 18px; background: rgba(59, 130, 246, .12); color: var(--accent-blue, #3b82f6); }
.rf-source { font-size: 11.5px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.rf-dialog {
  position: fixed; inset: 0; margin: auto; height: fit-content;
  width: min(960px, 94vw); max-height: 92vh; padding: 0; border: none; border-radius: 14px;
  background: var(--bg-card, #fff); color: var(--text-primary, inherit); box-shadow: 0 24px 60px rgba(15, 23, 42, .35);
}
.rf-dialog:modal { overscroll-behavior: contain; }
.rf-dialog::backdrop { background: rgba(15, 23, 42, .55); overflow: hidden; overscroll-behavior: contain; }
.rf-dialog[open] { display: flex; flex-direction: column; }
.rf-dialog-bar { display: flex; align-items: center; gap: 10px; padding: 12px 14px 10px 18px; border-bottom: 1px solid var(--border-color); }
.rf-dialog-title { margin: 0; font-size: 15px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rf-dialog-source { font-size: 12px; color: var(--text-muted); white-space: nowrap; }
.rf-dialog-close { margin: 0 0 0 auto; }
.rf-dialog-close button { width: 32px; height: 32px; border: none; border-radius: 8px; background: transparent; color: var(--text-muted); cursor: pointer; }
.rf-dialog-close button:hover { background: var(--bg-input, rgba(148, 163, 184, .15)); color: var(--text-primary, inherit); }
.rf-stage { position: relative; display: grid; place-items: center; min-height: 240px; padding: 14px 56px; background: var(--bg-input, rgba(148, 163, 184, .08)); overflow: auto; }
.rf-stage img { max-width: 100%; max-height: 72vh; width: auto; height: auto; object-fit: contain; border-radius: 6px; background: #fff; }
.rf-nav { position: absolute; top: 50%; translate: 0 -50%; width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--border-color); background: var(--bg-card, #fff); color: var(--text-primary, inherit); cursor: pointer; }
.rf-nav.prev { left: 12px; }
.rf-nav.next { right: 12px; }
.rf-nav:hover { border-color: var(--accent-blue, #3b82f6); color: var(--accent-blue, #3b82f6); }
.rf-note { margin: 0; padding: 8px 18px 12px; font-size: 12px; color: var(--text-muted); }
</style>
