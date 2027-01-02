<template>
  <figure class="nav-card">
    <figcaption>
      <strong><i class="fa-solid fa-route"></i> {{ visitor ? $t('m3134') + route.destination : route.deviceId + ' → ' + route.destination }}</strong>
      <span>{{ route.summary }}</span>
    </figcaption>
    <p v-if="failed">{{ visitor ? $t('m3135') : $t('m3136') }}<button @click="failed = false">{{ $t('m3137') }}</button></p>
    <button v-else class="nav-image" :title="$t('m3138')" @click="openMap">
      <img :src="route.mapUrl" :alt="route.destination + $t('m3139')" referrerpolicy="no-referrer"
           @load="$emit('loaded')" @error="failed = true" />
      <i class="fa-solid fa-expand"></i>
    </button>
    <dialog ref="viewer" @close="expanded = false" :aria-label="$t('m3138')" @click.self="viewer.close()">
      <button class="close-map" @click="viewer.close()">{{ $t('m0381') }}</button>
      <img v-if="expanded" :src="route.mapUrl" :alt="route.destination + $t('m3139')" referrerpolicy="no-referrer" />
    </dialog>
  </figure>
</template>

<script setup>
import { ref } from 'vue'
// visitor：给访客看的分享页，不显示设备编号等内部信息
defineProps({ route: { type: Object, required: true }, visitor: { type: Boolean, default: false } })
defineEmits(['loaded'])
const viewer = ref(null)
const failed = ref(false)
const expanded = ref(false)
function openMap() {
  expanded.value = true
  viewer.value.showModal()
  viewer.value.scrollTop = 0
}
</script>

<style scoped>
.nav-card { margin: 10px 0 0; width: min(100%, 520px); border: 1px solid #8884; border-radius: 14px; overflow: hidden; }
figcaption { padding: 12px 16px; display: grid; gap: 4px; }
figcaption i { color: var(--accent-emerald); margin-right: 6px; }
span, p { font-size: 13px; opacity: .85; }
p { padding: 0 16px 12px; }
button { cursor: pointer; color: inherit; background: transparent; border: none; }
.nav-image { position: relative; width: 100%; background: white; padding: 0; display: block; cursor: zoom-in; }
.nav-image i, .close-map { position: absolute; right: 10px; top: 10px; background: #192c3dde; color: white; padding: 9px; border-radius: 8px; }
img { display: block; width: 100%; object-fit: contain; }
dialog { margin: auto; padding: 0; border: none; border-radius: 12px; width: min(94vw, 860px); max-height: 90vh; overflow-y: auto; }
.nav-image img { max-height: min(360px, 38vh); }
dialog .close-map { position: sticky; display: block; margin: 0 10px -36px auto; }
dialog::backdrop { background: #101721a8; }
</style>
