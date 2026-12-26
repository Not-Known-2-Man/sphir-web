<template>
  <div class="page-body">
    <div class="breadcrumb">
      <router-link :to="`/u/${encodeURIComponent(username)}`">← @{{ username }}</router-link>
    </div>

    <div v-if="loading" class="state-loading">
      <div class="spinner-page"></div>
      <p>{{ t('common.loading') }}</p>
    </div>

    <div v-else-if="notFound" class="error-page" data-testid="user-collection-not-found">
      <p>{{ t('userCol.notFound') }}</p>
    </div>

    <div v-else-if="error" class="error-page">
      <p>{{ error }}</p>
    </div>

    <template v-else-if="collection">
      <header class="col-header">
        <span :class="['badge', collection.privacy === 'connections' ? 'badge-connections' : 'badge-public']">
          {{ collection.privacy === 'connections' ? t('privacy.connections') : t('privacy.public') }}
        </span>
        <div class="col-header-row">
          <h1 class="col-title">{{ collection.name }}</h1>
          <button
            v-if="canReport"
            type="button"
            class="btn btn-ghost btn-sm"
            data-testid="report-collection-btn"
            @click="openCollectionReport"
          >{{ t('report.collection') }}</button>
        </div>
        <p class="col-count">{{ cardCountLabel(cards.length) }}</p>
      </header>

      <div v-if="!cards.length" class="state-empty" style="padding:48px 0">
        <p>{{ t('userCol.noCards') }}</p>
      </div>

      <div v-else class="cards-grid">
        <article v-for="(card, idx) in cards" :key="card.id ?? idx" class="card-tile">
          <div class="card-img-wrap">
            <img v-if="safeLink(card.image)" :src="safeLink(card.image)" :alt="card.title" class="card-img" loading="lazy" />
            <div v-else class="card-img-placeholder">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#C4B9AC" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
            </div>
          </div>
          <div class="card-body">
            <div v-if="label(card) || card.content_kind" class="card-labels">
              <span v-if="label(card)" class="card-type">{{ label(card) }}</span>
              <CardKindBadge :card="card" />
            </div>
            <h2 class="card-title">{{ card.title }}</h2>
            <p v-if="card.site" class="card-site">{{ card.site }}</p>
            <p v-if="card.price" class="card-price">{{ card.price }}</p>
            <p v-if="card.description" class="card-desc">{{ card.description }}</p>
            <div v-if="visibleTags(card).length" class="card-tags">
              <span v-for="tag in visibleTags(card)" :key="tag" class="tag">{{ tag }}</span>
            </div>
            <div class="card-footer">
              <a
                v-if="safeLink(card.url)"
                :href="safeLink(card.url)"
                target="_blank"
                rel="noopener noreferrer"
                class="card-link"
              >{{ t('common.openLink') }}</a>
              <button
                v-if="canReport && card.id != null"
                type="button"
                class="btn btn-ghost btn-sm"
                data-testid="report-card-btn"
                @click="openCardReport(card)"
              >{{ t('report.action') }}</button>
            </div>
          </div>
        </article>
      </div>
    </template>

    <ReportDialog
      v-if="reportTarget"
      :target="reportTarget"
      :offers-block="true"
      @close="reportTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { userCollection } from '../api.js'
import { safeLink } from '../share.js'
import { createLatest } from '../latestOnly.js'
import { typeLabel } from '../cardTypes.js'
import { store } from '../store.js'
import CardKindBadge from '../components/CardKindBadge.vue'
import ReportDialog from '../components/ReportDialog.vue'
import { t } from '../i18n.js'

const route = useRoute()

const collection   = ref(null)
const cards        = ref([])
const loading      = ref(true)
const notFound     = ref(false)
const error        = ref('')
const reportTarget = ref(null)

const username = computed(() => String(route.params.username || '').replace(/^@/, ''))
const canReport = computed(() => {
  if (!store.isLoggedIn || store.isGuest || !username.value) return false
  return username.value.toLowerCase() !== (store.username || '').toLowerCase()
})

function openCollectionReport() {
  const colId = collection.value?.id ?? route.params.id
  reportTarget.value = {
    username: username.value,
    collectionId: colId,
    label: collection.value?.name || `@${username.value}`,
  }
}

function openCardReport(card) {
  const colId = collection.value?.id ?? route.params.id
  reportTarget.value = {
    username: username.value,
    collectionId: colId,
    cardId: card.id,
    label: card.title || `@${username.value}`,
  }
}

const label = (card) => (card.type ? typeLabel({ tags: [`_${card.type}`], website: card.url }) : '')
const cardCountLabel = (n) => (n === 1 ? t('profile.cardCountOne') : t('profile.cardCount', { count: n }))

function visibleTags(card) {
  const raw = Array.isArray(card.tags) ? card.tags : []
  return raw.filter(tag => typeof tag === 'string' && !tag.startsWith('_'))
}

const latestLoad = createLatest()

async function load() {
  const req = latestLoad.next()
  loading.value = true
  notFound.value = false
  error.value = ''
  collection.value = null
  cards.value = []
  try {
    const data = await userCollection(username.value, String(route.params.id || ''))
    if (!req.isCurrent()) return
    collection.value = data?.collection || null
    cards.value = Array.isArray(data?.cards) ? data.cards : []
    if (!collection.value) notFound.value = true
  } catch (e) {
    if (!req.isCurrent()) return
    if (e.status === 404) notFound.value = true
    else error.value = e.message
  } finally {
    if (req.isCurrent()) loading.value = false
  }
}

watch(() => [route.params.username, route.params.id], load, { immediate: true })
</script>

<style scoped>
.breadcrumb { margin-bottom: 24px; }
.breadcrumb a { font-size: 14px; font-weight: 500; color: var(--accent); }
.breadcrumb a:hover { text-decoration: underline; }

.col-header { margin-bottom: 28px; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.col-header-row { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.col-title { font-size: 28px; font-weight: 700; color: var(--title); }
.col-count { font-size: 13px; color: var(--text-muted); }

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 18px;
}
.card-tile {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  display: flex; flex-direction: column;
}
.card-img-wrap { width: 100%; height: 160px; background: var(--surface-2); }
.card-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.card-img-placeholder {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: center;
}
.card-body { padding: 16px; display: flex; flex-direction: column; gap: 7px; flex: 1; }
.card-labels { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.card-type { font-size: 11px; font-weight: 600; letter-spacing: .04em; color: var(--accent); }
.card-title { font-size: 16px; font-weight: 600; color: var(--title); overflow-wrap: anywhere; }
.card-site { font-size: 12px; color: var(--text-muted); }
.card-price { font-size: 14px; font-weight: 600; color: var(--title); }
.card-desc { font-size: 13px; color: var(--text-muted); line-height: 1.5; overflow-wrap: anywhere; }
.card-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 2px; }
.card-footer { margin-top: auto; padding-top: 6px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.card-link { font-size: 13px; font-weight: 600; color: var(--accent); }
.card-link:hover { text-decoration: underline; }
</style>
