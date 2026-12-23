<template>
  <img
    class="agent-logo-mark"
    src="../assets/agentmatrix.png"
    :width="size"
    :height="size"
    alt=""
    draggable="false"
  >
</template>

<script setup>
defineProps({
  size: {
    type: Number,
    default: 32
  }
})
</script>

<style scoped>
.agent-logo-mark {
  display: block;
  flex-shrink: 0;
}
</style>
