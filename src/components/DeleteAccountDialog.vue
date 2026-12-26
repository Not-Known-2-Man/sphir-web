<template>
  <Teleport to="body">
    <div class="overlay" @click.self="closeIfAllowed">
      <div
        class="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        data-testid="delete-account-dialog"
      >
        <div class="modal-head">
          <span id="delete-account-title" class="modal-title">{{ t('deleteAccount.title') }}</span>
          <button
            type="button"
            class="modal-close"
            :disabled="sending"
            :aria-label="t('common.close')"
            @click="closeIfAllowed"
          >×</button>
        </div>

        <form class="modal-body" @submit.prevent="submit">
          <p class="delete-warning">{{ t('deleteAccount.warning') }}</p>

          <div class="field">
            <label for="delete-account-password-input">{{ t('deleteAccount.password') }}</label>
            <input
              id="delete-account-password-input"
              v-model="password"
              type="password"
              autocomplete="current-password"
              :disabled="sending"
              data-testid="delete-account-password"
            />
          </div>

          <div v-if="errorMsg" class="error-msg" data-testid="delete-account-error">{{ errorMsg }}</div>

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" :disabled="sending" @click="closeIfAllowed">
              {{ t('common.cancel') }}
            </button>
            <button
              type="submit"
              class="btn btn-danger-solid"
              :disabled="!password || sending"
              data-testid="delete-account-confirm"
            >
              <span v-if="sending" class="spinner"></span>
              <span v-else>{{ t('deleteAccount.title') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { deleteAccount } from '../api.js'
import { store } from '../store.js'
import { t } from '../i18n.js'
import { useToast } from '../composables/useToast.js'

const emit = defineEmits(['close'])
const router = useRouter()
const toast = useToast()

const password = ref('')
const sending  = ref(false)
const errorMsg = ref('')

function closeIfAllowed() {
  if (!sending.value) emit('close')
}

async function submit() {
  if (!password.value || sending.value) return
  sending.value = true
  errorMsg.value = ''
  try {
    await deleteAccount(password.value)
    store.logout()
    toast.success(t('deleteAccount.done'))
    router.push('/login')
  } catch (e) {
    errorMsg.value = e.status === 422 ? t('deleteAccount.wrongPassword') : t('deleteAccount.failed')
  } finally {
    sending.value = false
  }
}

function onKeydown(e) {
  if (e.key === 'Escape') closeIfAllowed()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.delete-warning {
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.55;
  margin-bottom: 16px;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
</style>
