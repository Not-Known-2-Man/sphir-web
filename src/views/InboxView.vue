<template>
  <div class="page-body-narrow">
    <div class="breadcrumb">
      <router-link to="/">{{ t('settings.back') }}</router-link>
    </div>

    <h1 class="page-heading">{{ t('inbox.title') }}</h1>

    <section v-if="store.isGuest" class="notice-card">
      <p>{{ t('settings.guestNotice') }}</p>
      <router-link to="/login" class="btn btn-primary btn-sm">{{ t('settings.signIn') }}</router-link>
    </section>

    <div v-else-if="loading" class="state-loading">
      <div class="spinner-page"></div>
      <p>{{ t('common.loading') }}</p>
    </div>

    <section v-else-if="!store.username" class="notice-card">
      <p>{{ t('settings.usernameRequired') }}</p>
      <router-link to="/settings" class="btn btn-primary btn-sm">{{ t('settings.goToSettings') }}</router-link>
    </section>

    <template v-else>
      <div v-if="error" class="error-msg">{{ error }}</div>

      <div v-if="!requests.length" class="empty-card" data-testid="inbox-empty">
        <p>{{ t('inbox.empty') }}</p>
      </div>

      <ul v-else class="req-list" data-testid="inbox-list">
        <li v-for="req in requests" :key="req.username" class="req-row">
          <router-link :to="`/u/${encodeURIComponent(req.username)}`" class="req-user">
            <div class="req-avatar">{{ (req.display_name || req.username || '?').charAt(0).toUpperCase() }}</div>
            <div class="req-info">
              <div class="req-name">{{ formatUserIdentity(req).title }}</div>
              <div v-if="formatUserIdentity(req).handle" class="req-handle">{{ formatUserIdentity(req).handle }}</div>
              <div v-if="req.created_at" class="req-date">{{ formatDate(req.created_at) }}</div>
            </div>
          </router-link>
          <div class="req-actions">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="busyUser === req.username"
              @click="onApprove(req.username)"
            >{{ t('inbox.approve') }}</button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="busyUser === req.username"
              @click="onReject(req.username)"
            >{{ t('inbox.reject') }}</button>
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { followRequests, approveFollow, rejectFollow } from '../api.js'
import { formatUserIdentity } from '../follow.js'
import { store } from '../store.js'
import { t, formatDate } from '../i18n.js'
import { useToast } from '../composables/useToast.js'

const toast = useToast()

const requests = ref([])
const loading  = ref(!store.isGuest)
const error    = ref('')
const busyUser = ref('')

onMounted(async () => {
  if (store.isGuest) return
  loading.value = true
  error.value = ''
  try {
    if (!store.username) await store.refreshUsername()
    if (!store.username) return
    const data = await followRequests()
    requests.value = Array.isArray(data) ? data : []
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})

async function onApprove(username) {
  busyUser.value = username
  error.value = ''
  try {
    await approveFollow(username)
    requests.value = requests.value.filter(r => r.username !== username)
    toast.success(t('inbox.approved'))
  } catch (e) {
    error.value = e.message
  } finally {
    busyUser.value = ''
  }
}

async function onReject(username) {
  busyUser.value = username
  error.value = ''
  try {
    await rejectFollow(username)
    requests.value = requests.value.filter(r => r.username !== username)
    toast.info(t('inbox.rejected'))
  } catch (e) {
    error.value = e.message
  } finally {
    busyUser.value = ''
  }
}
</script>

<style scoped>
.breadcrumb { margin-bottom: 24px; }
.breadcrumb a { font-size: 14px; font-weight: 500; color: var(--accent); }
.breadcrumb a:hover { text-decoration: underline; }

.page-heading {
  font-family: 'Poppins', sans-serif;
  font-size: 30px; font-weight: 700; color: var(--title);
  margin-bottom: 22px;
}

.notice-card, .empty-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 24px;
  display: flex; flex-direction: column; align-items: flex-start; gap: 14px;
}
.notice-card p, .empty-card p { font-size: 14px; color: var(--text-muted); line-height: 1.55; }
.empty-card { align-items: center; text-align: center; padding: 48px 24px; }

.req-list { list-style: none; display: flex; flex-direction: column; gap: 12px; }
.req-row {
  display: flex; align-items: center; justify-content: space-between;
  gap: 14px; flex-wrap: wrap;
  padding: 16px 18px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}
.req-user { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1; }
.req-avatar {
  width: 42px; height: 42px; border-radius: 50%;
  background: var(--accent); color: #fff;
  font-family: 'Poppins', sans-serif; font-size: 17px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.req-info { min-width: 0; }
.req-name { font-size: 15px; font-weight: 600; color: var(--title); overflow-wrap: anywhere; }
.req-handle { font-size: 13px; color: var(--accent); }
.req-date { font-size: 11px; color: var(--text-light); margin-top: 2px; }
.req-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
</style>
