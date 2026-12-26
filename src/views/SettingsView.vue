<template>
  <div class="page-body-narrow">
    <div class="breadcrumb">
      <router-link to="/">{{ t('settings.back') }}</router-link>
    </div>

    <h1 class="settings-title">{{ t('settings.title') }}</h1>

    <!-- Profile -->
    <section class="settings-card">
      <div class="section-label">{{ t('settings.accountSection') }}</div>
      <div class="profile-row">
        <div class="avatar">{{ avatarLetter }}</div>
        <div class="profile-info">
          <div class="profile-name">{{ store.isGuest ? t('common.guest') : store.displayName }}</div>
          <div v-if="!store.isGuest && store.username" class="profile-username">@{{ store.username }}</div>
          <div class="profile-uid">{{ store.uid }}</div>
          <span v-if="store.isGuest" class="guest-chip">{{ t('settings.guestMode') }}</span>
        </div>
      </div>
      <div v-if="!store.isGuest && (store.firstName || store.lastName)" class="info-row">
        <span class="info-label">{{ t('settings.nameLabel') }}</span>
        <span class="info-value">{{ [store.firstName, store.lastName].filter(Boolean).join(' ') }}</span>
      </div>
      <div v-if="store.isGuest" class="guest-notice">
        <p>{{ t('settings.guestNotice') }}</p>
        <router-link to="/login" class="btn btn-primary btn-sm" style="margin-top:12px;display:inline-flex">
          {{ t('settings.signIn') }}
        </router-link>
      </div>
    </section>

    <!-- Username (signed-in non-guests only) -->
    <section v-if="!store.isGuest" class="settings-card" data-testid="username-section">
      <div class="section-label">{{ t('settings.usernameLabel') }}</div>

      <div v-if="store.username && !editingUsername" class="username-display-row">
        <span class="username-value" data-testid="current-username">@{{ store.username }}</span>
        <button type="button" class="btn btn-ghost btn-sm" @click="startEditUsername">
          {{ t('settings.usernameChangeBtn') }}
        </button>
      </div>

      <form v-else class="username-form" @submit.prevent="submitUsername">
        <div class="username-input-row">
          <span class="username-at" aria-hidden="true">@</span>
          <input
            v-model="usernameInput"
            type="text"
            class="username-input"
            :placeholder="t('settings.usernamePlaceholder')"
            autocomplete="username"
            autocapitalize="off"
            spellcheck="false"
            data-testid="username-input"
          />
        </div>
        <p class="field-hint username-hint">{{ t('settings.usernameHint') }}</p>
        <div v-if="usernameError" class="error-msg" data-testid="username-error">{{ usernameError }}</div>
        <div class="username-actions">
          <button
            type="submit"
            class="btn btn-primary btn-sm"
            :disabled="savingUsername"
            data-testid="username-submit"
          >
            <span v-if="savingUsername" class="spinner"></span>
            <span v-else>{{ store.username ? t('settings.usernameSaveBtn') : t('settings.usernameSetBtn') }}</span>
          </button>
          <button
            v-if="store.username"
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="savingUsername"
            @click="cancelEditUsername"
          >
            {{ t('common.cancel') }}
          </button>
        </div>
      </form>
    </section>

    <!-- Followers & Following (signed-in non-guests only) -->
    <section v-if="!store.isGuest" class="settings-card" data-testid="connections-section">
      <div class="section-label">{{ t('settings.connectionsSection') }}</div>
      <div class="conn-tabs">
        <button
          type="button"
          class="btn btn-sm"
          :class="activeTab === 'followers' ? 'btn-primary' : 'btn-ghost'"
          data-testid="followers-tab"
          @click="toggleTab('followers')"
        >{{ t('settings.followersLink') }}</button>
        <button
          type="button"
          class="btn btn-sm"
          :class="activeTab === 'following' ? 'btn-primary' : 'btn-ghost'"
          data-testid="following-tab"
          @click="toggleTab('following')"
        >{{ t('settings.followingLink') }}</button>
      </div>

      <div v-if="activeTab" class="conn-panel">
        <div v-if="loadingList" class="conn-state">{{ t('common.loading') }}</div>
        <div v-else-if="listError" class="error-msg">{{ listError }}</div>

        <template v-else-if="activeTab === 'followers'">
          <div v-if="!followersList.length" class="conn-state">{{ t('settings.noFollowers') }}</div>
          <ul v-else class="conn-list">
            <li v-for="user in followersList" :key="user.username" class="conn-row">
              <router-link :to="`/u/${encodeURIComponent(user.username)}`" class="conn-user">
                <span class="conn-name">{{ formatUserIdentity(user).title }}</span>
                <span v-if="formatUserIdentity(user).handle" class="conn-handle">{{ formatUserIdentity(user).handle }}</span>
              </router-link>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                :disabled="busyUser === user.username"
                @click="askRemoveFollower(user)"
              >{{ t('settings.removeFollower') }}</button>
            </li>
          </ul>
        </template>

        <template v-else-if="activeTab === 'following'">
          <div v-if="!followingList.length" class="conn-state">{{ t('settings.noFollowing') }}</div>
          <ul v-else class="conn-list">
            <li v-for="user in followingList" :key="user.username" class="conn-row">
              <router-link :to="`/u/${encodeURIComponent(user.username)}`" class="conn-user">
                <span class="conn-name">{{ formatUserIdentity(user).title }}</span>
                <span v-if="formatUserIdentity(user).handle" class="conn-handle">{{ formatUserIdentity(user).handle }}</span>
              </router-link>
              <div class="conn-row-right">
                <span class="status-chip" :class="user.status === 'pending' ? 'status-pending' : 'status-approved'">
                  {{ user.status === 'pending' ? t('settings.statusPending') : t('settings.statusApproved') }}
                </span>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  :disabled="busyUser === user.username"
                  @click="handleFollowingAction(user)"
                >{{ user.status === 'pending' ? t('profile.cancelRequest') : t('profile.unfollow') }}</button>
              </div>
            </li>
          </ul>
        </template>
      </div>
    </section>

    <!-- Language selector -->
    <section class="settings-card">
      <div class="section-label">{{ t('lang.selector') }}</div>
      <div class="lang-switch" role="group" :aria-label="t('lang.selector')">
        <button
          type="button"
          class="lang-btn"
          :class="{ active: locale === 'en' }"
          :aria-pressed="locale === 'en'"
          @click="setLocale('en')"
        >{{ t('lang.en') }}</button>
        <span class="lang-divider">/</span>
        <button
          type="button"
          class="lang-btn"
          :class="{ active: locale === 'es' }"
          :aria-pressed="locale === 'es'"
          @click="setLocale('es')"
        >{{ t('lang.es') }}</button>
      </div>
    </section>

    <!-- Session -->
    <section class="settings-card">
      <div class="section-label">{{ t('settings.sessionSection') }}</div>
      <div v-if="signOutError" class="error-msg">{{ signOutError }}</div>
      <button class="btn-pill-lg sign-out-btn" :disabled="signingOut" @click="doSignOut">
        <span v-if="signingOut" class="spinner spinner-dark"></span>
        <span v-else>{{ t('settings.signOut') }}</span>
      </button>
      <p class="sign-out-note">{{ t('settings.signOutNote') }}</p>
    </section>

    <!-- Legal & Support -->
    <section class="settings-card">
      <div class="section-label">{{ t('settings.legalSection') }}</div>
      <div class="legal-links">
        <router-link to="/privacy" class="legal-link">{{ t('legal.privacyTitle') }}</router-link>
        <router-link to="/terms" class="legal-link">{{ t('legal.termsTitle') }}</router-link>
        <router-link to="/support" class="legal-link">{{ t('legal.supportTitle') }}</router-link>
      </div>
    </section>

    <!-- AI (signed-in non-guests only) -->
    <section v-if="!store.isGuest" class="settings-card">
      <div class="section-label">{{ t('aiConsent.section') }}</div>
      <label class="ai-toggle-row">
        <input
          type="checkbox"
          :checked="aiEnabled"
          data-testid="ai-toggle"
          @change="onToggleAi"
        />
        <span>{{ t('aiConsent.toggle') }}</span>
      </label>
      <p class="field-hint ai-toggle-hint">
        {{ aiEnabled ? t('aiConsent.settingsOn') : t('aiConsent.settingsOff') }}
      </p>
    </section>

    <!-- Blocked accounts (signed-in non-guests only) -->
    <BlockedAccounts v-if="!store.isGuest" />

    <!-- Delete account (signed-in non-guests only) -->
    <section v-if="!store.isGuest" class="settings-card">
      <div class="section-label">{{ t('deleteAccount.title') }}</div>
      <p class="delete-section-desc">{{ t('deleteAccount.warning') }}</p>
      <button
        type="button"
        class="btn btn-danger-solid btn-sm"
        data-testid="delete-account-btn"
        @click="showDeleteDialog = true"
      >{{ t('deleteAccount.title') }}</button>
    </section>

    <!-- App info -->
    <section class="settings-card app-info-row">
      <span class="app-name">{{ t('settings.appName') }}</span>
      <span class="app-version">{{ t('settings.appVersion') }}</span>
    </section>

    <DeleteAccountDialog v-if="showDeleteDialog" @close="showDeleteDialog = false" />

    <ConfirmDialog
      v-if="confirmState"
      :message="confirmState.message"
      :confirm-text="confirmState.confirmText"
      :icon="confirmState.icon"
      :loading="busyUser === confirmState.username"
      @confirm="runConfirm"
      @cancel="confirmState = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  signOut,
  setUsername as apiSetUsername,
  followers as apiFollowers,
  following as apiFollowing,
  removeFollower as apiRemoveFollower,
  unfollow as apiUnfollow,
} from '../api.js'
import { normalizeUsername, formatUserIdentity } from '../follow.js'
import { createLatest } from '../latestOnly.js'
import { aiConsent, setAiConsent } from '../aiConsent.js'
import { store } from '../store.js'
import { t, locale, setLocale } from '../i18n.js'
import { useToast } from '../composables/useToast.js'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import BlockedAccounts from '../components/BlockedAccounts.vue'
import DeleteAccountDialog from '../components/DeleteAccountDialog.vue'

const router       = useRouter()
const toast        = useToast()
const signingOut   = ref(false)
const signOutError = ref('')

const editingUsername = ref(false)
const usernameInput   = ref(store.username || '')
const savingUsername  = ref(false)
const usernameError   = ref('')

const activeTab     = ref(null) // null | 'followers' | 'following'
const loadingList   = ref(false)
const listError     = ref('')
const followersList = ref([])
const followingList = ref([])
const busyUser         = ref('')
const confirmState     = ref(null)
const aiEnabled        = ref(aiConsent() === true)
const showDeleteDialog = ref(false)

function onToggleAi(e) {
  const checked = Boolean(e.target.checked)
  setAiConsent(checked)
  aiEnabled.value = checked
}

const avatarLetter = computed(() => {
  const name = store.isGuest ? t('common.guest') : store.displayName
  return (name || 'U').charAt(0).toUpperCase()
})

onMounted(() => {
  if (!store.isGuest) store.refreshUsername()
})

function startEditUsername() {
  usernameInput.value = store.username || ''
  usernameError.value = ''
  editingUsername.value = true
}

function cancelEditUsername() {
  editingUsername.value = false
  usernameError.value = ''
}

async function submitUsername() {
  usernameError.value = ''
  const normalized = normalizeUsername(usernameInput.value)
  if (!normalized) {
    usernameError.value = t('settings.usernameInvalid')
    return
  }
  savingUsername.value = true
  try {
    const res = await apiSetUsername(normalized)
    store.setUsername(res?.username || normalized)
    editingUsername.value = false
    usernameInput.value = store.username || normalized
    toast.success(t('settings.usernameSaved'))
  } catch (e) {
    usernameError.value = e.message
  } finally {
    savingUsername.value = false
  }
}

const latestList = createLatest()

async function toggleTab(tab) {
  if (activeTab.value === tab) {
    latestList.invalidate()
    activeTab.value = null
    loadingList.value = false
    return
  }
  const req = latestList.next()
  activeTab.value = tab
  loadingList.value = true
  listError.value = ''
  try {
    const data = tab === 'followers' ? await apiFollowers() : await apiFollowing()
    if (!req.isCurrent()) return
    if (tab === 'followers') {
      followersList.value = data || []
    } else {
      followingList.value = data || []
    }
  } catch (e) {
    if (!req.isCurrent()) return
    listError.value = e.message
  } finally {
    if (req.isCurrent()) loadingList.value = false
  }
}

function askRemoveFollower(user) {
  confirmState.value = {
    type: 'removeFollower',
    username: user.username,
    message: t('settings.removeFollowerConfirm', { username: user.username }),
    confirmText: t('settings.removeFollower'),
    icon: '👤',
  }
}

async function handleFollowingAction(user) {
  if (user.status === 'pending') {
    await doUnfollow(user.username)
    return
  }
  confirmState.value = {
    type: 'unfollow',
    username: user.username,
    message: t('profile.unfollowConfirm', { username: user.username }),
    confirmText: t('profile.unfollow'),
    icon: '👤',
  }
}

async function runConfirm() {
  if (!confirmState.value) return
  const { type, username } = confirmState.value
  if (type === 'removeFollower') {
    busyUser.value = username
    try {
      await apiRemoveFollower(username)
      followersList.value = followersList.value.filter(u => u.username !== username)
      confirmState.value = null
      toast.success(t('settings.followerRemoved'))
    } catch (e) {
      listError.value = e.message
      confirmState.value = null
    } finally {
      busyUser.value = ''
    }
  } else {
    confirmState.value = null
    await doUnfollow(username)
  }
}

async function doUnfollow(username) {
  busyUser.value = username
  listError.value = ''
  try {
    await apiUnfollow(username)
    followingList.value = followingList.value.filter(u => u.username !== username)
  } catch (e) {
    listError.value = e.message
  } finally {
    busyUser.value = ''
  }
}

async function doSignOut() {
  signingOut.value = true; signOutError.value = ''
  try {
    if (!store.isGuest) await signOut().catch(() => {})
  } finally {
    store.logout()
    router.push('/login')
    signingOut.value = false
  }
}
</script>

<style scoped>
.breadcrumb { margin-bottom: 28px; }
.breadcrumb a { font-size: 14px; font-weight: 500; color: var(--accent); text-decoration: none; }
.breadcrumb a:hover { text-decoration: underline; }

.settings-title {
  font-family: 'Poppins', sans-serif;
  font-size: 30px; font-weight: 700; color: var(--title);
  margin-bottom: 28px;
}

.settings-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 22px 24px;
  margin-bottom: 16px;
}

.section-label {
  font-size: 11px; font-weight: 600;
  text-transform: uppercase; letter-spacing: .08em;
  color: var(--text-muted); margin-bottom: 18px;
}

.profile-row { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; }
.avatar {
  width: 48px; height: 48px; border-radius: 50%;
  background: var(--accent); color: #fff;
  font-family: 'Poppins', sans-serif; font-size: 20px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.profile-name { font-size: 16px; font-weight: 600; color: var(--title); margin-bottom: 2px; }
.profile-username { font-size: 13px; font-weight: 500; color: var(--accent-dk); margin-bottom: 2px; }
.profile-uid  { font-size: 12px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.guest-chip {
  display: inline-block; margin-top: 6px;
  font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 20px;
  background: rgba(138,122,94,0.1); color: var(--accent);
}

.info-row { display: flex; justify-content: space-between; font-size: 13px; color: var(--text-muted); }
.info-value { color: var(--text); text-align: right; }

.username-display-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.username-value { font-size: 15px; font-weight: 600; color: var(--title); }
.username-form { display: flex; flex-direction: column; gap: 10px; }
.username-input-row {
  display: flex; align-items: center;
  border: 1px solid var(--border); border-radius: 12px;
  background: var(--bg); padding: 0 14px;
}
.username-input-row:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(138,122,94,.1);
}
.username-at { font-size: 14px; font-weight: 600; color: var(--text-muted); margin-right: 4px; }
.username-input {
  flex: 1; min-width: 0; padding: 10px 4px;
  background: transparent; border: none; font-size: 14px; color: var(--text);
}
.username-hint { margin-top: -2px; }
.username-actions { display: flex; align-items: center; gap: 10px; }

.conn-tabs { display: flex; gap: 10px; flex-wrap: wrap; }
.conn-panel { margin-top: 16px; border-top: 1px solid var(--border); padding-top: 14px; }
.conn-state { font-size: 13px; color: var(--text-muted); padding: 6px 0; }
.conn-list { list-style: none; display: flex; flex-direction: column; gap: 10px; }
.conn-row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 12px; border-radius: 12px; background: var(--bg); border: 1px solid var(--border);
}
.conn-user { display: flex; flex-direction: column; min-width: 0; }
.conn-name { font-size: 14px; font-weight: 600; color: var(--title); overflow-wrap: anywhere; }
.conn-handle { font-size: 12px; color: var(--accent); }
.conn-row-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.status-chip {
  font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 20px;
}
.status-pending { background: rgba(138,122,94,0.12); color: var(--accent-dk); }
.status-approved { background: rgba(74,111,165,0.12); color: #4a6fa5; }

.guest-notice p { font-size: 13px; color: var(--text-muted); line-height: 1.55; }

.btn-pill-lg {
  background: var(--accent); color: #fff;
  border-radius: 20px; padding: 10px 28px;
  font-size: 14px; font-weight: 500;
  display: inline-flex; align-items: center; gap: 8px;
  transition: background .15s, opacity .15s;
}
.btn-pill-lg:hover:not(:disabled) { background: var(--accent-dk); }
.btn-pill-lg:disabled { opacity: .5; cursor: default; }

.sign-out-btn { background: var(--danger); }
.sign-out-btn:hover:not(:disabled) { background: #9b2222; }

.spinner-dark { border-color: rgba(255,255,255,.3); border-top-color: #fff; }

.sign-out-note { font-size: 12px; color: var(--text-light); margin-top: 10px; }

.app-info-row { display: flex; justify-content: space-between; align-items: center; }

.legal-links { display: flex; flex-wrap: wrap; gap: 14px; }
.legal-link { font-size: 14px; font-weight: 500; color: var(--accent); text-decoration: none; }
.legal-link:hover { text-decoration: underline; }
.ai-toggle-row { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 500; color: var(--title); cursor: pointer; }
.ai-toggle-row input { width: auto; margin: 0; }
.ai-toggle-hint { margin-top: 8px; line-height: 1.5; }
.delete-section-desc { font-size: 13px; color: var(--text-muted); line-height: 1.5; margin-bottom: 14px; }
.app-name {
  font-family: 'Poppins', sans-serif; font-size: 16px; font-weight: 700;
  letter-spacing: 1.5px; color: var(--text-muted);
}
.app-version { font-size: 11px; color: var(--text-light); }
</style>
