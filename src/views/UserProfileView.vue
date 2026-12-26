<template>
  <div class="page-body">
    <div class="breadcrumb">
      <router-link to="/people">{{ t('profile.backPeople') }}</router-link>
    </div>

    <div v-if="loading" class="state-loading">
      <div class="spinner-page"></div>
      <p>{{ t('common.loading') }}</p>
    </div>

    <div v-else-if="notFound" class="error-page" data-testid="profile-not-found">
      <p>{{ t('profile.notFound') }}</p>
      <button
        v-if="canReportRouteUser"
        type="button"
        class="btn btn-ghost btn-sm"
        style="margin-top:14px"
        data-testid="profile-report-btn"
        @click="openReport(false)"
      >{{ t('report.action') }}</button>
    </div>

    <div v-else-if="error" class="error-page">
      <p>{{ error }}</p>
    </div>

    <template v-else-if="profile">
      <section class="profile-header-card">
        <div class="profile-main">
          <div class="profile-avatar">{{ (profile.display_name || profile.username || '?').charAt(0).toUpperCase() }}</div>
          <div class="profile-meta">
            <h1 class="profile-display">{{ profileIdentity.title }}</h1>
            <div v-if="profileIdentity.handle" class="profile-handle">{{ profileIdentity.handle }}</div>
            <div class="profile-counts">
              <span>{{ followerLabel(profile.followers_count) }}</span>
              <span class="dot">·</span>
              <span>{{ t('profile.followingCount', { count: profile.following_count ?? 0 }) }}</span>
            </div>
          </div>
        </div>

        <div v-if="buttonState !== 'self' && store.isLoggedIn && !store.isGuest" class="profile-actions">
          <div v-if="!store.username" class="username-needed">
            <span>{{ t('settings.usernameRequired') }}</span>
            <router-link to="/settings" class="btn btn-primary btn-sm">{{ t('settings.goToSettings') }}</router-link>
          </div>
          <button
            v-else
            type="button"
            class="btn"
            :class="buttonState === 'follow' ? 'btn-primary' : 'btn-ghost'"
            :disabled="busyFollow"
            data-testid="follow-action-btn"
            @click="onFollowAction"
          >
            <span v-if="busyFollow" class="spinner" :class="{ 'spinner-muted': buttonState !== 'follow' }"></span>
            <span v-else>{{ buttonLabel }}</span>
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            data-testid="profile-report-btn"
            @click="openReport(true)"
          >{{ t('report.action') }}</button>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            data-testid="profile-block-btn"
            @click="confirmingBlock = true"
          >{{ t('block.action') }}</button>
        </div>
      </section>

      <div v-if="actionError" class="error-msg">{{ actionError }}</div>

      <h2 class="section-heading">{{ t('profile.collectionsTitle') }}</h2>

      <div v-if="!profile.collections?.length" class="state-empty" style="padding:48px 0">
        <p>{{ t('profile.noCollections') }}</p>
      </div>

      <div v-else class="col-grid">
        <router-link
          v-for="col in profile.collections"
          :key="col.id"
          :to="`/u/${encodeURIComponent(profile.username)}/c/${encodeURIComponent(col.id)}`"
          class="col-card"
        >
          <span :class="['badge', col.privacy === 'connections' ? 'badge-connections' : 'badge-public']">
            {{ col.privacy === 'connections' ? t('privacy.connections') : t('privacy.public') }}
          </span>
          <div class="col-card-title">{{ col.name }}</div>
          <div class="col-card-count">{{ cardCountLabel(col.card_count) }}</div>
        </router-link>
      </div>

      <div v-if="profile.next_offset !== null && profile.next_offset !== undefined" class="load-more-wrap">
        <button
          type="button"
          class="btn btn-ghost"
          :disabled="loadingMore"
          data-testid="load-more-btn"
          @click="loadMore"
        >
          <span v-if="loadingMore" class="spinner spinner-muted"></span>
          <span v-else>{{ t('profile.loadMore') }}</span>
        </button>
      </div>
    </template>

    <ConfirmDialog
      v-if="confirmingUnfollow && profile"
      :message="t('profile.unfollowConfirm', { username: profile.username })"
      :confirm-text="t('profile.unfollow')"
      icon="👤"
      :loading="busyFollow"
      @confirm="doUnfollow"
      @cancel="confirmingUnfollow = false"
    />

    <ConfirmDialog
      v-if="confirmingBlock && profile"
      :message="t('block.confirm', { username: profile.username })"
      :sub="t('block.explain')"
      :confirm-text="t('block.action')"
      icon="🚫"
      :loading="busyBlock"
      @confirm="doBlock"
      @cancel="confirmingBlock = false"
    />

    <ReportDialog
      v-if="reportState"
      :target="reportState.target"
      :offers-block="reportState.offersBlock"
      @close="reportState = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { userProfile, follow, unfollow, blockUser } from '../api.js'
import { followButtonState, appendProfilePage, formatUserIdentity } from '../follow.js'
import { createLatest } from '../latestOnly.js'
import { store } from '../store.js'
import { t } from '../i18n.js'
import { useToast } from '../composables/useToast.js'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import ReportDialog from '../components/ReportDialog.vue'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()

const profile            = ref(null)
const loading            = ref(true)
const loadingMore        = ref(false)
const notFound           = ref(false)
const error              = ref('')
const actionError        = ref('')
const busyFollow         = ref(false)
const confirmingUnfollow = ref(false)
const confirmingBlock    = ref(false)
const busyBlock          = ref(false)
const reportState        = ref(null)

const routeUsername = computed(() => String(route.params.username || '').replace(/^@/, ''))
const canReportRouteUser = computed(() => {
  if (!store.isLoggedIn || store.isGuest || !routeUsername.value) return false
  return routeUsername.value.toLowerCase() !== (store.username || '').toLowerCase()
})

const profileIdentity = computed(() => formatUserIdentity(profile.value))
const buttonState = computed(() => followButtonState(profile.value?.follow_status))

const buttonLabel = computed(() => {
  if (buttonState.value === 'requested') return t('profile.requested')
  if (buttonState.value === 'following') return t('profile.following')
  return t('profile.follow')
})

const followerLabel = (n) => ((n ?? 0) === 1 ? t('profile.followersCountOne') : t('profile.followersCount', { count: n ?? 0 }))
const cardCountLabel = (n) => ((n ?? 0) === 1 ? t('profile.cardCountOne') : t('profile.cardCount', { count: n ?? 0 }))

const latestProfile = createLatest()

async function loadProfile(rawUsername) {
  const req = latestProfile.next()
  const username = String(rawUsername || '').replace(/^@/, '')
  loading.value = true
  loadingMore.value = false
  notFound.value = false
  error.value = ''
  actionError.value = ''
  profile.value = null
  try {
    if (!store.isGuest && !store.username) {
      await store.refreshUsername()
      if (!req.isCurrent()) return
    }
    const res = await userProfile(username)
    if (!req.isCurrent()) return
    profile.value = res
  } catch (e) {
    if (!req.isCurrent()) return
    if (e.status === 404) notFound.value = true
    else error.value = e.message
  } finally {
    if (req.isCurrent()) loading.value = false
  }
}

async function loadMore() {
  if (!profile.value || profile.value.next_offset == null || loadingMore.value) return
  const req = latestProfile.next()
  loadingMore.value = true
  actionError.value = ''
  try {
    const page = await userProfile(profile.value.username, { offset: profile.value.next_offset })
    if (!req.isCurrent()) return
    profile.value = appendProfilePage(profile.value, page)
  } catch (e) {
    if (!req.isCurrent()) return
    actionError.value = e.message
  } finally {
    if (req.isCurrent()) loadingMore.value = false
  }
}

watch(() => route.params.username, (u) => loadProfile(u), { immediate: true })

async function onFollowAction() {
  if (!profile.value || busyFollow.value) return
  actionError.value = ''

  if (buttonState.value === 'following') {
    confirmingUnfollow.value = true
    return
  }

  busyFollow.value = true
  try {
    if (buttonState.value === 'requested') {
      await unfollow(profile.value.username)
      profile.value.follow_status = 'none'
    } else {
      const res = await follow(profile.value.username)
      profile.value.follow_status = res?.status || 'pending'
    }
  } catch (e) {
    actionError.value = e.message
  } finally {
    busyFollow.value = false
  }
}

async function doUnfollow() {
  if (!profile.value) return
  busyFollow.value = true
  actionError.value = ''
  try {
    await unfollow(profile.value.username)
    confirmingUnfollow.value = false
    profile.value = await userProfile(profile.value.username)
  } catch (e) {
    confirmingUnfollow.value = false
    actionError.value = e.message
  } finally {
    busyFollow.value = false
  }
}

function openReport(offersBlock) {
  const uname = profile.value?.username || routeUsername.value
  if (!uname) return
  reportState.value = {
    target: { username: uname, label: `@${uname}` },
    offersBlock,
  }
}

async function doBlock() {
  if (!profile.value || busyBlock.value) return
  busyBlock.value = true
  actionError.value = ''
  // The user may open another page while this is sent.
  const { username } = profile.value
  const { path } = route
  try {
    await blockUser(username)
    confirmingBlock.value = false
    toast.success(t('block.done', { username }))
    if (route.path === path) router.push('/people')
  } catch (e) {
    confirmingBlock.value = false
    if (route.path === path) actionError.value = e.message
    else toast.error(e.message)
  } finally {
    busyBlock.value = false
  }
}
</script>

<style scoped>
.breadcrumb { margin-bottom: 24px; }
.breadcrumb a { font-size: 14px; font-weight: 500; color: var(--accent); }
.breadcrumb a:hover { text-decoration: underline; }

.profile-header-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 24px;
  display: flex; align-items: center; justify-content: space-between;
  gap: 20px; flex-wrap: wrap;
  margin-bottom: 28px;
}
.profile-main { display: flex; align-items: center; gap: 16px; min-width: 0; }
.profile-avatar {
  width: 60px; height: 60px; border-radius: 50%;
  background: var(--accent); color: #fff;
  font-family: 'Poppins', sans-serif; font-size: 24px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.profile-meta { min-width: 0; }
.profile-display { font-size: 24px; font-weight: 700; color: var(--title); overflow-wrap: anywhere; }
.profile-handle { font-size: 14px; font-weight: 500; color: var(--accent); margin: 2px 0 6px; }
.profile-counts { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-muted); }
.dot { opacity: .6; }

.profile-actions { display: flex; align-items: center; gap: 10px; }
.username-needed {
  display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
  font-size: 12px; color: var(--text-muted); max-width: 260px; text-align: right;
}

.section-heading {
  font-size: 16px; font-weight: 600; color: var(--title);
  margin-bottom: 16px;
}

.col-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 16px;
}
.col-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 20px;
  display: flex; flex-direction: column; align-items: flex-start; gap: 10px;
  transition: border-color .15s, box-shadow .15s;
}
.col-card:hover { border-color: var(--accent); box-shadow: var(--shadow); }
.col-card-title { font-family: 'Poppins', sans-serif; font-size: 16px; font-weight: 600; color: var(--title); overflow-wrap: anywhere; }
.col-card-count { font-size: 13px; color: var(--text-muted); }
.load-more-wrap { display: flex; justify-content: center; margin-top: 24px; }
</style>
