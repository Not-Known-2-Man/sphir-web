<template>
  <div class="pub-page">
    <header class="pub-top">
      <router-link to="/" class="pub-logo"><img src="/assets/sphir-logo.svg" alt="Sphir" width="110" height="25" /></router-link>
    </header>

    <main class="pub-main">
      <div v-if="status === 'loading'" class="state-loading"><div class="spinner-page"></div><p>{{ t('common.loading') }}</p></div>

      <div v-else-if="status === 'missing'" class="pub-empty" data-testid="public-not-found">
        <h1>{{ t('publicShare.notFound') }}</h1>
        <p>{{ t('publicShare.notFoundHint') }}</p>
      </div>

      <div v-else-if="status === 'error'" class="pub-empty"><p>{{ t('publicShare.error') }}</p></div>

      <template v-else-if="data">
        <p v-if="data.shared_by" class="pub-shared-by" data-testid="public-shared-by">{{ t('publicShare.sharedBy', { name: data.shared_by }) }}</p>

        <article v-if="data.kind === 'card'" class="pub-card pub-card-single" data-testid="public-card">
          <img v-if="safeLink(data.card.image)" :src="safeLink(data.card.image)" alt="" class="pub-card-img" />
          <div class="pub-card-body">
            <div class="pub-labels">
              <span v-if="label(data.card)" class="pub-type">{{ label(data.card) }}</span>
              <CardKindBadge :card="data.card" />
            </div>
            <h1 class="pub-title">{{ data.card.title }}</h1>
            <p v-if="data.card.site" class="pub-site">{{ data.card.site }}</p>
            <p v-if="data.card.price" class="pub-price">{{ data.card.price }}</p>
            <p v-if="data.card.description" class="pub-desc">{{ data.card.description }}</p>
            <a v-if="safeLink(data.card.url)" :href="safeLink(data.card.url)" target="_blank" rel="noopener noreferrer" class="pub-link">{{ t('common.openLink') }}</a>
          </div>
        </article>

        <section v-else-if="data.kind === 'collection'" data-testid="public-collection">
          <h1 class="pub-title">{{ data.collection.name }}</h1>
          <p v-if="data.collection.description" class="pub-desc">{{ data.collection.description }}</p>
          <p class="pub-count">{{ countLabel(data.collection.card_count) }}</p>
          <div class="pub-grid">
            <article v-for="(card, i) in data.collection.cards" :key="i" class="pub-card">
              <img v-if="safeLink(card.image)" :src="safeLink(card.image)" alt="" class="pub-card-img" loading="lazy" />
              <div class="pub-card-body">
                <div class="pub-labels">
                  <span v-if="label(card)" class="pub-type">{{ label(card) }}</span>
                  <CardKindBadge :card="card" />
                </div>
                <h2 class="pub-card-title">{{ card.title }}</h2>
                <p v-if="card.price" class="pub-price">{{ card.price }}</p>
                <p v-if="card.description" class="pub-desc pub-desc-clamp">{{ card.description }}</p>
                <a v-if="safeLink(card.url)" :href="safeLink(card.url)" target="_blank" rel="noopener noreferrer" class="pub-link">{{ t('common.openLink') }}</a>
              </div>
            </article>
          </div>
        </section>
      </template>

      <aside v-if="status !== 'loading'" class="pub-join">
        <p>{{ t('publicShare.joinPitch') }}</p>
        <router-link to="/login?mode=signup" class="btn btn-primary" data-testid="public-join">{{ t('publicShare.join') }}</router-link>
      </aside>
    </main>
  </div>
</template>

<script setup>
// Public share page (odd/tasks/public-share-link.md S6): read-only, no login needed.
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchPublicShare } from '../api.js'
import { safeLink } from '../share.js'
import { typeLabel } from '../cardTypes.js'
import CardKindBadge from '../components/CardKindBadge.vue'
import { t } from '../i18n.js'

const route = useRoute()
const status = ref('loading') // loading | ready | missing | error
const data = ref(null)

const label = (card) => (card.type ? typeLabel({ tags: [`_${card.type}`], website: card.url }) : '')
const countLabel = (n) => (n === 1 ? t('publicShare.cardCountOne') : t('publicShare.cardCount', { count: n }))

async function load(token) {
  status.value = 'loading'
  data.value = null
  try {
    data.value = await fetchPublicShare(token)
    status.value = data.value ? 'ready' : 'missing'
  } catch {
    status.value = 'error'
  }
}

watch(() => route.params.token, (token) => load(String(token || '')), { immediate: true })
</script>

<style scoped>
.pub-page { min-height: 100vh; background: var(--bg-page, #fafafa); }
.pub-top { padding: 18px 24px; }
.pub-main { max-width: 960px; margin: 0 auto; padding: 8px 20px 60px; }
.pub-shared-by { font-size: 13px; color: var(--text-muted); margin-bottom: 10px; }
.pub-title { font-family: 'Poppins', sans-serif; font-size: 26px; font-weight: 600; color: var(--title); margin: 6px 0; overflow-wrap: anywhere; }
.pub-desc { font-size: 15px; color: var(--text); line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.pub-desc-clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; }
.pub-count { font-size: 13px; color: var(--text-muted); margin: 8px 0 18px; }
.pub-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.pub-card { background: var(--bg, #fff); border-radius: 14px; box-shadow: var(--shadow-sm, 0 1px 4px rgba(0,0,0,.08)); overflow: hidden; display: flex; flex-direction: column; }
.pub-card-single { max-width: 640px; }
.pub-card-img { width: 100%; max-height: 320px; object-fit: cover; background: #eee; }
.pub-card-body { padding: 16px; display: flex; flex-direction: column; gap: 6px; }
.pub-labels { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.pub-type { font-size: 11px; font-weight: 600; letter-spacing: .04em; color: var(--accent); }
.pub-card-title { font-size: 16px; font-weight: 600; color: var(--title); overflow-wrap: anywhere; }
.pub-site { font-size: 13px; color: var(--text-muted); }
.pub-price { font-size: 14px; font-weight: 600; color: var(--title); }
.pub-link { font-size: 14px; color: var(--accent); font-weight: 500; margin-top: 4px; }
.pub-empty { text-align: center; padding: 60px 10px 20px; }
.pub-empty h1 { font-family: 'Poppins', sans-serif; font-size: 22px; color: var(--title); margin-bottom: 8px; }
.pub-empty p { color: var(--text-muted); }
.pub-join { margin-top: 40px; padding: 24px; border-radius: 16px; background: var(--bg, #fff); box-shadow: var(--shadow-sm, 0 1px 4px rgba(0,0,0,.08)); text-align: center; display: flex; flex-direction: column; gap: 14px; align-items: center; }
.pub-join p { color: var(--text); font-size: 15px; }
</style>
