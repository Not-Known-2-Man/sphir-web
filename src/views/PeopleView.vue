<template>
  <div class="page-body-narrow">
    <div class="breadcrumb">
      <router-link to="/">{{ t('settings.back') }}</router-link>
    </div>

    <h1 class="page-heading">{{ t('people.title') }}</h1>

    <section v-if="store.isGuest" class="notice-card">
      <p>{{ t('settings.guestNotice') }}</p>
      <router-link to="/login" class="btn btn-primary btn-sm">{{ t('settings.signIn') }}</router-link>
    </section>

    <div v-else-if="checkingUsername" class="state-loading">
      <div class="spinner-page"></div>
      <p>{{ t('common.loading') }}</p>
    </div>

    <section v-else-if="!store.username" class="notice-card" data-testid="username-required-notice">
      <p>{{ t('settings.usernameRequired') }}</p>
      <router-link to="/settings" class="btn btn-primary btn-sm">{{ t('settings.goToSettings') }}</router-link>
    </section>

    <template v-else>
      <div class="search-bar-wrap">
        <input
          v-model="query"
          type="text"
          class="people-search-input"
          :placeholder="t('people.searchPlaceholder')"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          data-testid="people-search-input"
          autofocus
        />
        <button v-if="query" type="button" class="clear-btn" :aria-label="t('common.clear')" @click="query = ''">×</button>
      </div>

      <div v-if="error" class="error-msg">{{ error }}</div>

      <div v-if="loading" class="state-loading" style="padding:40px 0">
        <div class="spinner-page"></div>
        <p>{{ t('common.loading') }}</p>
      </div>

      <div v-else-if="!hasTerm" class="state-empty" style="padding:48px 0">
        <p>{{ t('people.hint') }}</p>
      </div>

      <div v-else-if="!results.length" class="state-empty" style="padding:48px 0">
        <p>{{ t('people.noResults', { query: query.trim() }) }}</p>
      </div>

      <ul v-else class="people-list" data-testid="people-results">
        <li v-for="user in results" :key="user.username">
          <router-link :to="`/u/${encodeURIComponent(user.username)}`" class="person-card">
            <div class="person-avatar">{{ (user.display_name || user.username || '?').charAt(0).toUpperCase() }}</div>
            <div class="person-info">
              <div class="person-name">{{ formatUserIdentity(user).title }}</div>
              <div v-if="formatUserIdentity(user).handle" class="person-handle">{{ formatUserIdentity(user).handle }}</div>
            </div>
          </router-link>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { searchUsers } from '../api.js'
import { formatUserIdentity } from '../follow.js'
import { store } from '../store.js'
import { t } from '../i18n.js'

const checkingUsername = ref(!store.isGuest && !store.username)
const query            = ref('')
const results          = ref([])
const loading          = ref(false)
const error            = ref('')

let debounceTimer = null
let searchSeq = 0

const cleanTerm = computed(() => query.value.trim().replace(/^@/, ''))
const hasTerm   = computed(() => cleanTerm.value.length > 0)

onMounted(async () => {
  if (!store.isGuest && !store.username) {
    await store.refreshUsername()
  }
  checkingUsername.value = false
})

watch(query, (val) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  const raw = val.trim()
  const stripped = raw.replace(/^@/, '')
  if (!stripped) {
    searchSeq++
    results.value = []
    loading.value = false
    error.value = ''
    return
  }

  const seq = ++searchSeq
  loading.value = true
  error.value = ''
  debounceTimer = setTimeout(async () => {
    try {
      const data = await searchUsers(raw)
      if (seq !== searchSeq) return
      results.value = Array.isArray(data) ? data : []
    } catch (e) {
      if (seq !== searchSeq) return
      error.value = e.message
      results.value = []
    } finally {
      if (seq === searchSeq) loading.value = false
    }
  }, 250)
})

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})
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

.notice-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 22px 24px;
  display: flex; flex-direction: column; align-items: flex-start; gap: 14px;
}
.notice-card p { font-size: 14px; color: var(--text-muted); line-height: 1.55; }

.search-bar-wrap { position: relative; margin-bottom: 20px; }
.people-search-input {
  width: 100%;
  padding: 13px 40px 13px 18px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 15px;
  transition: border-color .15s, box-shadow .15s;
}
.people-search-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(138,122,94,.1);
}
.clear-btn {
  position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
  width: 26px; height: 26px; border-radius: 50%;
  background: var(--border); color: var(--text-muted);
  font-size: 16px; display: flex; align-items: center; justify-content: center;
}

.people-list { list-style: none; display: flex; flex-direction: column; gap: 10px; }
.person-card {
  display: flex; align-items: center; gap: 14px;
  padding: 14px 18px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  transition: border-color .15s, box-shadow .15s;
}
.person-card:hover { border-color: var(--accent); box-shadow: var(--shadow); }
.person-avatar {
  width: 42px; height: 42px; border-radius: 50%;
  background: var(--accent); color: #fff;
  font-family: 'Poppins', sans-serif; font-size: 17px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.person-info { min-width: 0; }
.person-name { font-size: 15px; font-weight: 600; color: var(--title); overflow-wrap: anywhere; }
.person-handle { font-size: 13px; color: var(--accent); }
</style>
