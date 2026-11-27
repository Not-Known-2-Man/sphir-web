<template>
  <span v-if="kind" class="card-kind-badge">{{ t(`contentKind.${kind}`) }}</span>
</template>

<script setup>
// Content kind label (odd/tasks/content-kind.md S6); nothing when the card has no kind.
import { computed } from 'vue'
import { t } from '../i18n.js'
import { cardKind } from '../contentKind.js'

const props = defineProps({ card: { type: Object, default: null } })
const kind = computed(() => cardKind(props.card))
</script>

<style scoped>
.card-kind-badge {
  display: inline-block; align-self: flex-start; padding: 2px 10px; border-radius: 999px;
  background: #F3EEE6; color: #8A7A5E; font-size: 12px; font-weight: 500; line-height: 1.5;
}
</style>
