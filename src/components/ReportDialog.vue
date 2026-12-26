<template>
  <Teleport to="body">
    <div class="overlay" @click.self="close()">
      <div
        class="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-dialog-title"
        data-testid="report-dialog"
      >
        <div class="modal-head">
          <span id="report-dialog-title" class="modal-title">
            {{ sent ? t('report.thanks') : t('report.action') }}
          </span>
          <button type="button" class="modal-close" :aria-label="t('common.close')" :disabled="sending" @click="close()">×</button>
        </div>

        <div v-if="sent" class="modal-body">
          <p class="report-thanks-copy">
            {{ offersBlock ? t('report.reviewBlock') : t('report.review') }}
          </p>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary" data-testid="report-done" @click="close()">
              {{ t('report.done') }}
            </button>
          </div>
        </div>

        <form v-else class="modal-body" @submit.prevent="submit">
          <p v-if="target?.label" class="report-target">{{ target.label }}</p>

          <div class="field">
            <label>{{ t('report.why') }}</label>
            <div class="reason-list">
              <label v-for="r in REPORT_REASONS" :key="r" class="reason-row">
                <input
                  v-model="reason"
                  type="radio"
                  name="report-reason"
                  :value="r"
                  :data-testid="`report-reason-${r}`"
                />
                <span>{{ t(`report.reason.${r}`) }}</span>
              </label>
            </div>
          </div>

          <div class="field">
            <label for="report-details-input">{{ t('report.details') }}</label>
            <textarea
              id="report-details-input"
              :value="details"
              rows="3"
              data-testid="report-details"
              @input="onDetailsInput"
            />
          </div>

          <div v-if="errorMsg" class="error-msg" data-testid="report-error">{{ errorMsg }}</div>

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" :disabled="sending" @click="close()">
              {{ t('common.cancel') }}
            </button>
            <button
              type="submit"
              class="btn btn-primary"
              :disabled="!reason || sending"
              data-testid="report-send"
            >
              <span v-if="sending" class="spinner"></span>
              <span v-else>{{ t('report.send') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { reportContent } from '../api.js'
import { REPORT_REASONS, limitDetails } from '../safety.js'
import { t } from '../i18n.js'

const props = defineProps({
  target:      { type: Object,  required: true },
  offersBlock: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])

const reason   = ref('')
const details  = ref('')
const sending  = ref(false)
const sent     = ref(false)
const errorMsg = ref('')

// Stays open while sending, so a failure is always seen.
function close() {
  if (!sending.value) emit('close')
}

function onDetailsInput(e) {
  const limited = limitDetails(e.target.value)
  details.value = limited
  if (e.target.value !== limited) e.target.value = limited
}

async function submit() {
  if (!reason.value || sending.value) return
  sending.value = true
  errorMsg.value = ''
  try {
    await reportContent(props.target, reason.value, details.value)
    sent.value = true
  } catch (e) {
    errorMsg.value = e.status === 404 ? t('report.notFound') : t('report.failed')
  } finally {
    sending.value = false
  }
}

function onKeydown(e) {
  if (e.key === 'Escape') close()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.report-target {
  font-size: 13px;
  font-weight: 600;
  color: var(--title);
  margin-bottom: 14px;
}
.reason-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.reason-list .reason-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  margin: 0;
  font-size: 14px;
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  color: var(--text);
}
.reason-row input {
  width: auto;
  margin: 0;
}
.report-thanks-copy {
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.55;
  margin-bottom: 20px;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
</style>
