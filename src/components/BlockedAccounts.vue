<template>
  <section class="settings-card" data-testid="blocked-accounts">
    <div class="section-label">{{ t('blocked.title') }}</div>

    <div v-if="loading" class="blocked-state">{{ t('common.loading') }}</div>

    <div v-else-if="loadError" class="blocked-error">
      <div class="error-msg">{{ loadError }}</div>
      <button type="button" class="btn btn-ghost btn-sm" data-testid="blocked-retry" @click="load">
        {{ t('blocked.retry') }}
      </button>
    </div>

    <div v-else-if="!list.length" class="blocked-state">{{ t('blocked.empty') }}</div>

    <template v-else>
      <div v-if="actionError" class="error-msg" style="margin-bottom:12px">{{ actionError }}</div>
      <ul class="blocked-list">
        <li v-for="user in list" :key="user.username" class="blocked-row">
          <div class="blocked-user">
            <span class="blocked-name">{{ formatUserIdentity(user).title }}</span>
            <span v-if="formatUserIdentity(user).handle" class="blocked-handle">
              {{ formatUserIdentity(user).handle }}
            </span>
          </div>
          <div class="blocked-actions">
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="busyUsername === user.username"
              data-testid="unblock-btn"
              @click="doUnblock(user)"
            >{{ t('blocked.unblock') }}</button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              data-testid="blocked-report-btn"
              @click="reportTarget = { username: user.username, label: `@${user.username}` }"
            >{{ t('report.action') }}</button>
          </div>
        </li>
      </ul>
    </template>

    <ReportDialog
      v-if="reportTarget"
      :target="reportTarget"
      :offers-block="false"
      @close="reportTarget = null"
    />
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { blockedUsers, unblockUser } from '../api.js'
import { formatUserIdentity } from '../follow.js'
import { createLatest } from '../latestOnly.js'
import { t } from '../i18n.js'
import ReportDialog from './ReportDialog.vue'

const loading      = ref(true)
const loadError    = ref('')
const actionError  = ref('')
const list         = ref([])
const busyUsername = ref('')
const reportTarget = ref(null)

const latest = createLatest()

async function load() {
  const req = latest.next()
  loading.value = true
  loadError.value = ''
  actionError.value = ''
  try {
    const data = await blockedUsers()
    if (!req.isCurrent()) return
    list.value = data
  } catch {
    if (!req.isCurrent()) return
    loadError.value = t('blocked.failed')
  } finally {
    if (req.isCurrent()) loading.value = false
  }
}

async function doUnblock(user) {
  if (busyUsername.value) return
  busyUsername.value = user.username
  actionError.value = ''
  try {
    await unblockUser(user.username)
    list.value = list.value.filter(u => u.username !== user.username)
  } catch {
    actionError.value = t('blocked.unblockFailed')
  } finally {
    busyUsername.value = ''
  }
}

onMounted(load)
</script>

<style scoped>
.section-label {
  font-size: 11px; font-weight: 600;
  text-transform: uppercase; letter-spacing: .08em;
  color: var(--text-muted); margin-bottom: 18px;
}
.blocked-state {
  font-size: 13px;
  color: var(--text-muted);
}
.blocked-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}
.blocked-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.blocked-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--bg);
  border: 1px solid var(--border);
}
.blocked-user {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.blocked-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--title);
  overflow-wrap: anywhere;
}
.blocked-handle {
  font-size: 12px;
  color: var(--accent);
}
.blocked-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
</style>
