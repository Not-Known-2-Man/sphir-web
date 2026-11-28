<template>
  <Teleport to="body">
    <div v-if="mode !== 'loading'" class="overlay" @click.self="$emit('close')">
      <div class="share-box" role="dialog" :aria-label="t('share.title')">
        <p class="share-title">{{ t('share.title') }}</p>

        <template v-if="mode === 'private'">
          <p class="share-msg" data-testid="share-private-notice">{{ t(notice.key, notice.params) }}</p>
          <div class="share-actions">
            <button class="btn btn-ghost btn-sm" @click="$emit('close')">{{ t('common.cancel') }}</button>
            <button class="btn btn-primary btn-sm" :disabled="busy" data-testid="share-make-public" @click="makePublic">
              <span v-if="busy" class="spinner"></span>
              <span v-else>{{ t('share.makePublic') }}</span>
            </button>
          </div>
        </template>

        <template v-else-if="mode === 'manual'">
          <p class="share-msg">{{ t('share.copyPrompt') }}</p>
          <input ref="linkInput" class="share-link" :value="link" readonly data-testid="share-link" @focus="$event.target.select()" />
          <div class="share-actions">
            <button class="btn btn-ghost btn-sm" @click="$emit('close')">{{ t('common.close') }}</button>
            <button class="btn btn-primary btn-sm" @click="copyAgain">{{ t('share.copy') }}</button>
          </div>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
// Share action (odd/tasks/public-share-link.md S3, S7): copies the item's public link, and for a
// private item first offers "Make public and copy link".
import { ref, computed, onMounted, nextTick } from 'vue'
import { shareItem } from '../api.js'
import { shareUrl, makePublicNotice, copyText } from '../share.js'
import { useToast } from '../composables/useToast.js'
import { t } from '../i18n.js'

const props = defineProps({
  kind: { type: String, required: true },
  item: { type: Object, required: true },
})
const emit = defineEmits(['close', 'changed'])
const { success, error: toastError } = useToast()

const mode = ref('loading') // loading | private | manual
const state = ref(null)
const busy = ref(false)
const link = ref('')
const linkInput = ref(null)
const notice = computed(() => makePublicNotice(props.kind, state.value))

async function deliver(token) {
  link.value = shareUrl(window.location.origin, token)
  if (await copyText(link.value)) {
    success(t('share.copied'))
    emit('close')
  } else {
    mode.value = 'manual'
    await nextTick()
    linkInput.value?.select()
  }
}

onMounted(async () => {
  try {
    state.value = await shareItem(props.kind, props.item.id)
    if (state.value.visible) await deliver(state.value.token)
    else mode.value = 'private'
  } catch {
    toastError(t('share.failed'))
    emit('close')
  }
})

async function makePublic() {
  busy.value = true
  try {
    state.value = await shareItem(props.kind, props.item.id, true)
    emit('changed', state.value)
    await deliver(state.value.token)
  } catch {
    toastError(t('share.failed'))
    emit('close')
  } finally {
    busy.value = false
  }
}

async function copyAgain() {
  if (await copyText(link.value)) {
    success(t('share.copied'))
    emit('close')
  } else {
    linkInput.value?.select()
  }
}
</script>

<style scoped>
/* Above the card detail modal (z-index 300), which can open this dialog. */
.overlay { z-index: 400; }
.share-box {
  background: var(--bg);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
  padding: 28px 26px 22px;
  width: 100%; max-width: 400px;
  animation: modal-in .18s ease;
}
@keyframes modal-in { from { transform: translateY(10px); opacity: 0 } to { transform: none; opacity: 1 } }
.share-title { font-family: 'Poppins', sans-serif; font-size: 16px; font-weight: 600; color: var(--title); margin-bottom: 10px; }
.share-msg { font-size: 14px; color: var(--text-muted); line-height: 1.5; }
.share-link {
  width: 100%; margin-top: 10px; padding: 8px 10px; font-size: 13px;
  border: 1px solid var(--border, #ddd); border-radius: 8px; background: var(--bg-subtle, #f7f7f7);
}
.share-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; flex-wrap: wrap; }
</style>
