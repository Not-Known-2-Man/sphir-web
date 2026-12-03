<template>
  <div class="sphirs-page" @click="openFilter = null">
  <div class="page-body">
    <!-- Page hero -->
    <div class="page-hero">
      <h1 class="page-title">{{ t('dashboard.title') }}</h1>
      <div class="toolbar">
        <div class="toolbar-left">
          <div class="search-wrap">
            <input v-model="search" class="search-input" type="text" :placeholder="t('dashboard.searchPlaceholder')" />
            <button v-if="search" class="search-clear" @click="search = ''" :aria-label="t('common.clear')">×</button>
            <img v-else class="search-icon" src="/assets/search.svg" alt="" width="20" height="20" />
          </div>
          <div class="toolbar-filters">
            <div v-for="f in FILTERS" :key="f.key" class="toolbar-dropdown">
              <button class="toolbar-dropdown-btn" @click.stop="openFilter = openFilter === f.key ? null : f.key">
                {{ (f.options.find(o => o.value === filters[f.key]) || f.options[0]).label }}
                <img src="/assets/dropdown-arrow.svg" alt="" width="20" height="20" />
              </button>
              <div v-if="openFilter === f.key" class="toolbar-dropdown-menu" @click.stop>
                <button v-for="o in f.options" :key="o.value"
                  @click="filters[f.key] = o.value; openFilter = null">{{ o.label }}</button>
              </div>
            </div>
          </div>
        </div>
        <div class="toolbar-right">
          <button class="create-btn" @click="openCollectionModal(null)">
            <img src="/assets/plus.svg" alt="" width="20" height="20" />
            {{ t('dashboard.createSphir') }}
          </button>
          <a href="#" class="what-link" @click.prevent>{{ t('dashboard.whatIsSphir') }}</a>
        </div>
      </div>
    </div>

    <!-- My clips first (odd/tasks/clips.md S5, L12) -->
    <ClipsSection ref="clipsSection" compact class="dashboard-clips" @promoted="onClipPromoted" />

    <!-- Loading / error -->
    <div v-if="loadingCollections" class="state-loading">
      <div class="spinner-page"></div><p>{{ t('common.loading') }}</p>
    </div>
    <div v-else-if="colError" class="error-msg">{{ colError }}</div>

    <!-- Main content -->
    <template v-else>

      <!-- ─── SEARCH MODE ──────────────────────────────────────── -->
      <template v-if="search">
        <!-- No results at all -->
        <div v-if="!activeList.length && !searchedCards.length" class="state-empty">
          <div class="state-empty-icon">🔎</div>
          <p class="search-noresults">{{ t('dashboard.noResults', { query: search }) }}</p>
        </div>

        <template v-else>
          <!-- Collections section -->
          <div v-if="activeList.length" class="search-section">
            <div class="search-section-label">{{ t('dashboard.collectionsSection') }}</div>
            <div class="sphir-grid" @click="closeMenu">
              <div v-for="col in activeList" :key="col.id" class="sphir-card">
                <div class="sphir-card-top">
                  <span :class="['sphir-badge', privacyClass(col.privacy)]">
                    <template v-if="col.privacy === 'public'">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <line x1="10" y1="2" x2="10" y2="18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                        <line x1="2" y1="10" x2="18" y2="10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                        <line x1="4.1" y1="4.1" x2="15.9" y2="15.9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                        <line x1="15.9" y1="4.1" x2="4.1" y2="15.9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                      </svg>
                      <span>{{ t('privacy.public') }}</span>
                    </template>
                    <template v-else>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <circle cx="8" cy="5.5" r="3" stroke="currentColor" stroke-width="1.5"/>
                        <path d="M2 17C2 13.69 4.69 11 8 11S14 13.69 14 17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        <circle cx="15" cy="5.5" r="2.2" stroke="currentColor" stroke-width="1.3"/>
                        <path d="M14.5 17c0-2.07 1.07-3.9 2.7-5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
                      </svg>
                      <span>{{ col.privacy === 'connections' ? t('privacy.connections') : t('privacy.private') }}</span>
                    </template>
                  </span>
                  <div class="menu-wrap">
                    <button class="dots-btn" @click.stop="toggleMenu(col.id)">···</button>
                    <div v-if="openMenuId === col.id" class="card-menu">
                      <button @click.stop="openCollectionModal(col); openMenuId = null">{{ t('common.edit') }}</button>
                      <button v-if="!col.is_default" class="menu-danger" @click.stop="askDeleteCollection(col); openMenuId = null">{{ t('common.delete') }}</button>
                    </div>
                  </div>
                </div>
                <router-link :to="`/c/${col.id}`" class="sphir-card-body" @click="closeMenu">
                  <div class="sphir-circle"><span class="sphir-initial">{{ (col.name || '?')[0].toUpperCase() }}</span></div>
                  <div class="sphir-name">{{ col.name }}</div>
                  <div v-if="col.description" class="sphir-desc">{{ col.description }}</div>
                  <div class="sphir-share-row" @click.prevent.stop>
                    <button class="share-btn" :title="t('common.share')" @click.prevent.stop="shareTarget = col">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                      </svg>
                      <span>{{ t('common.share') }}</span>
                    </button>
                  </div>
                </router-link>
              </div>
            </div>
          </div>

          <!-- Cards section -->
          <div v-if="searchedCards.length" class="search-section">
            <div class="search-section-label">{{ t('dashboard.cardsSection') }}</div>
            <div class="uncat-list">
              <div v-for="card in searchedCards" :key="card.id" class="uncat-row" @click="detailCard = card">
                <div class="uncat-row-body">
                  <span class="uncat-category">{{ cardCategory(card) }}</span>
                  <CardLockBadge :card="card" />
                  <CardKindBadge :card="card" />
                  <span class="uncat-title">{{ card.title }}</span>
                  <span v-if="cardPrice(card)" class="uncat-price">{{ cardPrice(card) }}</span>
                  <span v-if="card.description" class="uncat-desc">{{ card.description }}</span>
                </div>
                <span v-if="card.created_at" class="uncat-date">{{ formatDate(card.created_at) }}</span>
              </div>
            </div>
          </div>
        </template>
      </template>

      <!-- ─── NORMAL MODE ─────────────────────────────────────── -->
      <template v-else>
        <!-- Collections grid -->
        <div v-if="displayList.length > 0" class="sphir-grid" @click="closeMenu">
          <div v-for="col in displayList" :key="col.id" class="sphir-card">
            <div class="sphir-card-top">
              <span :class="['sphir-badge', privacyClass(col.privacy)]">
                <template v-if="col.privacy === 'public'">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <line x1="10" y1="2" x2="10" y2="18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="2" y1="10" x2="18" y2="10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="4.1" y1="4.1" x2="15.9" y2="15.9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="15.9" y1="4.1" x2="4.1" y2="15.9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                  </svg>
                  <span>{{ t('privacy.public') }}</span>
                </template>
                <template v-else>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="8" cy="5.5" r="3" stroke="currentColor" stroke-width="1.5"/>
                    <path d="M2 17C2 13.69 4.69 11 8 11S14 13.69 14 17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    <circle cx="15" cy="5.5" r="2.2" stroke="currentColor" stroke-width="1.3"/>
                    <path d="M14.5 17c0-2.07 1.07-3.9 2.7-5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
                  </svg>
                  <span>{{ col.privacy === 'connections' ? t('privacy.connections') : t('privacy.private') }}</span>
                </template>
              </span>
              <div class="menu-wrap">
                <button class="dots-btn" @click.stop="toggleMenu(col.id)">···</button>
                <div v-if="openMenuId === col.id" class="card-menu">
                  <button @click.stop="openCollectionModal(col); openMenuId = null">{{ t('common.edit') }}</button>
                  <button v-if="!col.is_default" class="menu-danger" @click.stop="askDeleteCollection(col); openMenuId = null">{{ t('common.delete') }}</button>
                </div>
              </div>
            </div>
            <router-link :to="`/c/${col.id}`" class="sphir-card-body" @click="closeMenu">
              <div class="sphir-circle"><span class="sphir-initial">{{ (col.name || '?')[0].toUpperCase() }}</span></div>
              <div class="sphir-name">{{ col.name }}</div>
              <div v-if="col.description" class="sphir-desc">{{ col.description }}</div>
              <div class="sphir-share-row" @click.prevent.stop>
                <button class="share-btn" :title="t('common.share')" @click.prevent.stop="shareTarget = col">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                  </svg>
                  <span>{{ t('common.share') }}</span>
                </button>
              </div>
            </router-link>
          </div>
        </div>
      </template>
    </template>

    <!-- Modals -->
    <CardDetailModal
      v-if="detailCard"
      :card="detailCard"
      :collections="collections"
      @close="detailCard = null"
      @updated="onDetailUpdated"
      @edit="onDetailEdit"
      @delete="onDetailDelete"
      @open-card="onOpenRelatedCard"
    />
    <CollectionModal
      v-if="collectionModalOpen"
      :collection="editingCollection"
      @saved="onCollectionSaved"
      @cancel="collectionModalOpen = false"
    />
    <CardModal
      v-if="cardModalOpen"
      :card="editingCard"
      :collections="collections"
      :default-folder-id="''"
      @saved="onCardSaved"
      @cancel="cardModalOpen = false"
    />
    <ShareDialog
      v-if="shareTarget"
      kind="collection"
      :item="shareTarget"
      @changed="loadCollections"
      @close="shareTarget = null"
    />
    <ConfirmDialog
      v-if="confirmTarget"
      :message="t('dashboard.deleteSphirConfirm')"
      :sub="confirmTarget.name"
      :loading="deleting"
      @confirm="doDelete"
      @cancel="confirmTarget = null"
    />
  </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { fetchCollections, deleteCollection, fetchAllCards, deleteCard } from '../api.js'
import { store } from '../store.js'
import { useToast } from '../composables/useToast.js'
import CollectionModal  from '../components/CollectionModal.vue'
import CardModal        from '../components/CardModal.vue'
import ClipsSection     from '../components/ClipsSection.vue'
import ConfirmDialog    from '../components/ConfirmDialog.vue'
import ShareDialog      from '../components/ShareDialog.vue'
import CardDetailModal  from '../components/CardDetailModal.vue'
import CardLockBadge    from '../components/CardLockBadge.vue'
import CardKindBadge    from '../components/CardKindBadge.vue'
import { typeLabel, parseTags, visibleTags, cardPrice } from '../cardTypes.js'
import { t, formatDate } from '../i18n.js'

const { success, error: toastError } = useToast()

const FILTERS = computed(() => [
  { key: 'privacy', options: [
    { value: 'all', label: t('dashboard.filterAllSphirs') }, { value: 'public', label: t('dashboard.filterPublic') }, { value: 'private', label: t('dashboard.filterPrivate') }
  ] },
  { key: 'owner', options: [
    { value: 'all', label: t('dashboard.filterAll') }, { value: 'mine', label: t('dashboard.filterMine') }, { value: 'joined', label: t('dashboard.filterJoined') }
  ] }
])

const filters         = reactive({ privacy: 'all', owner: 'all' })
const openFilter      = ref(null)
const search          = ref('')
const collections     = ref([])
const loadingCollections = ref(true)
const colError        = ref('')

const collectionModalOpen  = ref(false)
const editingCollection    = ref(null)
const cardModalOpen        = ref(false)
const editingCard          = ref(null)
const confirmTarget        = ref(null)
const deleting             = ref(false)
const openMenuId           = ref(null)
const allCards             = ref([])
const loadingUncat         = ref(false)
const detailCard           = ref(null)
const shareTarget          = ref(null)

// The local API only returns Sphirs the user created, so "Joined by Me" is always empty.
const filteredCollections = computed(() => {
  if (filters.owner === 'joined') return []
  if (filters.privacy === 'public')  return collections.value.filter(c => c.privacy === 'public')
  if (filters.privacy === 'private') return collections.value.filter(c => c.privacy !== 'public')
  return collections.value
})

function filterBySearch(list) {
  if (!search.value) return list
  const q = search.value.toLowerCase()
  return list.filter(c => c.name?.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q))
}

const activeList  = computed(() => filterBySearch(filteredCollections.value))
const displayList = activeList

const searchedCards = computed(() => {
  if (!search.value) return []
  const q = search.value.toLowerCase()
  return allCards.value.filter(c =>
    c.title?.toLowerCase().includes(q) ||
    c.description?.toLowerCase().includes(q) ||
    c.website?.toLowerCase().includes(q) ||
    parseTags(c.tags).some(tTag => tTag.toLowerCase().includes(q))
  )
})

function privacyClass(p) { return `badge-${p || 'private'}` }

onMounted(async () => {
  await Promise.all([loadCollections(), loadAllCards()])
  if (store.pendingCreateCard) { store.pendingCreateCard = false; openCardModal(null) }
})

watch(() => store.pendingCreateCard, (val) => {
  if (val) { store.pendingCreateCard = false; openCardModal(null) }
})

async function loadCollections() {
  loadingCollections.value = true; colError.value = ''
  try { collections.value = await fetchCollections() ?? [] }
  catch (e) { colError.value = e.message }
  finally { loadingCollections.value = false }
}

async function loadAllCards() {
  loadingUncat.value = true
  try { allCards.value = await fetchAllCards() ?? [] }
  catch { allCards.value = [] }
  finally { loadingUncat.value = false }
}

function cardCategory(card) {
  const label = typeLabel(card)
  if (label) return label
  const first = visibleTags(card)[0]
  if (first) return first.toUpperCase()
  return card.website ? t('cardType.url') : t('cardType.note')
}

function onDetailUpdated(card) {
  detailCard.value = card
  const idx = allCards.value.findIndex(c => String(c.id) === String(card.id))
  if (idx !== -1) allCards.value[idx] = { ...allCards.value[idx], ...card }
}
function onDetailEdit(card) { detailCard.value = null; openCardModal(card) }
async function onOpenRelatedCard(item) {
  let found = allCards.value.find(c => String(c.id) === String(item.id))
  if (!found) {
    try {
      allCards.value = await fetchAllCards() ?? []
      found = allCards.value.find(c => String(c.id) === String(item.id))
    } catch { /* ignore */ }
  }
  if (found) detailCard.value = found
}
async function onDetailDelete(id) {
  try {
    await deleteCard(id)
    allCards.value = allCards.value.filter(c => String(c.id) !== String(id))
    success(t('dashboard.cardDeleted'))
  } catch { toastError(t('dashboard.failedDeleteCard')) }
  detailCard.value = null
}

function toggleMenu(id) { openMenuId.value = openMenuId.value === id ? null : id }
function closeMenu() { openMenuId.value = null }

onMounted(() => document.addEventListener('keydown', onEsc))
onUnmounted(() => document.removeEventListener('keydown', onEsc))
function onEsc(e) { if (e.key === 'Escape') { openMenuId.value = null; openFilter.value = null } }

function openCollectionModal(col) { editingCollection.value = col; collectionModalOpen.value = true }

function onCollectionSaved(result) {
  if (editingCollection.value) {
    const idx = collections.value.findIndex(c => String(c.id) === String(editingCollection.value.id))
    if (idx !== -1) collections.value[idx] = { ...collections.value[idx], ...result }
    success(t('dashboard.changesSaved'))
  } else {
    if (result) collections.value.unshift(result)
    else loadCollections()
    success(t('dashboard.collectionCreated'))
  }
  collectionModalOpen.value = false
}

function askDeleteCollection(col) { confirmTarget.value = col }
const clipsSection = ref(null)

// A clip saved to collection(s) is now a True Card: show it in its collections.
function onClipPromoted() { loadCollections(); loadAllCards() }

function openCardModal(card) { editingCard.value = card; cardModalOpen.value = true }

function onCardSaved(result) {
  // A new clip lives in My clips, never in the dashboard's card lists.
  if (result?.clip_expires_at) {
    success(t('clips.savedToMyClips'))
    cardModalOpen.value = false
    clipsSection.value?.reload()
    return
  }
  if (result?.id && result?.folder_id) {
    allCards.value = allCards.value.filter(c => String(c.id) !== String(result.id))
  } else if (result?.id && !result?.folder_id) {
    const idx = allCards.value.findIndex(c => String(c.id) === String(result.id))
    if (idx !== -1) allCards.value[idx] = { ...allCards.value[idx], ...result }
    else allCards.value.unshift(result)
  }
  // The card modal can create the first collection inline; show it without a reload.
  if (result?.folder_id && !collections.value.some(c => String(c.id) === String(result.folder_id))) {
    loadCollections()
  }
  success(editingCard.value ? t('dashboard.changesSaved') : t('dashboard.cardSaved'))
  cardModalOpen.value = false
}

async function doDelete() {
  deleting.value = true
  const target = confirmTarget.value
  try {
    await deleteCollection(target.id)
    collections.value = collections.value.filter(c => String(c.id) !== String(target.id))
    confirmTarget.value = null
    success(t('dashboard.collectionDeleted'))
  } catch (e) { toastError(e?.message || t('dashboard.failedDelete')); confirmTarget.value = null }
  finally { deleting.value = false }
}
</script>

<style scoped>
.dashboard-clips { margin-bottom: 40px; }
/* Page background */
.sphirs-page {
  min-height: calc(100vh - var(--header-h));
  background: linear-gradient(180deg, #FFFFFF 0%, #F3F1ED 100%);
}
.sphirs-page .page-body { max-width: none; padding: 4px 60px 80px; }

/* Hero */
.page-hero { margin-bottom: 40px; }

.page-title {
  font-family: 'Gilroy', 'Poppins', sans-serif;
  font-size: 60px; font-weight: 600;
  letter-spacing: -2.4px; line-height: 64px;
  text-align: center; margin: 15px 0;
  background: url('/assets/title-background.png') center / cover;
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}

.toolbar {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; margin-top: 25px;
}
.toolbar-left { display: flex; align-items: center; gap: 12px; }
.toolbar-filters { display: flex; gap: 4px; }
.toolbar-right { display: flex; align-items: center; gap: 12px; }

.search-wrap { position: relative; width: 300px; }
.search-input {
  width: 100%; height: 36px; border: none; border-radius: 200px;
  background: rgba(255,255,255,0.9);
  box-shadow: rgba(0,0,0,0.05) 30px 30px 100px 0px;
  padding: 10px 48px 10px 20px;
  font-size: 14px; color: #000;
}
.search-input::placeholder { color: #9CA3AF; }
.search-icon { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); pointer-events: none; }

.toolbar-dropdown { position: relative; }
.toolbar-dropdown-btn {
  display: inline-flex; align-items: center; gap: 8px;
  height: 38px; padding: 0 16px;
  background: #fff; border: 1px solid #E5E7EB; border-radius: 200px;
  font-size: 14px; font-weight: 500; color: #374151; white-space: nowrap;
}
.toolbar-dropdown-menu {
  position: absolute; top: calc(100% + 2px); right: 0;
  min-width: 180px; padding: 8px 0;
  background: #fff; border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.12);
  z-index: 50;
}
.toolbar-dropdown-menu button {
  display: block; width: 100%; text-align: left;
  padding: 8px 20px; background: none;
  font-size: 14px; color: #374151;
}
.toolbar-dropdown-menu button:hover { background: #F9FAFB; }

.create-btn {
  display: inline-flex; align-items: center; gap: 8px;
  height: 44px; padding: 10px 18px;
  background: var(--accent); color: #fff; border-radius: 200px;
  box-shadow: rgba(16,24,40,0.05) 0px 1px 2px 0px;
  font-size: 16px; font-weight: 600; white-space: nowrap;
  transition: background .15s;
}
.create-btn:hover { background: var(--accent-dk); }

.what-link { font-size: 18px; color: var(--accent); white-space: nowrap; }
.what-link:hover { text-decoration: underline; }

@media (max-width: 900px) {
  .sphirs-page .page-body { padding: 25px 20px 60px; }
  .toolbar { flex-direction: column; gap: 12px; margin-top: 30px; }
  .toolbar-left { flex-direction: column; width: 100%; }
  .search-wrap { width: 100%; max-width: 300px; }
}

.search-clear {
  position: absolute; right: 14px; top: 50%; transform: translateY(-50%);
  width: 22px; height: 22px; border-radius: 50%;
  background: var(--border-dk); color: var(--text-muted);
  font-size: 15px; line-height: 22px; text-align: center;
  transition: background .12s;
}
.search-clear:hover { background: var(--border-dk); color: var(--text); }

/* Search results */
.search-section { margin-bottom: 44px; }
.search-section-label {
  font-family: 'Poppins', sans-serif; font-size: 13px; font-weight: 600;
  color: var(--text-muted); text-transform: uppercase;
  letter-spacing: .07em; margin-bottom: 16px;
}
.search-noresults { font-size: 15px; color: var(--text-muted); margin-top: 4px; }

/* Grid */
.sphir-grid {
  /* minmax(0, 1fr): a long Sphir name must ellipsize, not widen the column past the screen */
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px;
}
@media (max-width: 1024px) { .sphir-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 620px)  { .sphir-grid { grid-template-columns: minmax(0, 1fr); gap: 20px; } }

/* Sphir card — System 1 */
.sphir-card {
  background: linear-gradient(180deg, #F6F5F2 0%, rgba(246,245,242,0) 100%);
  border-radius: 28px; position: relative;
}
.sphir-card-top {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 24px;
}
.sphir-badge {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 14px; font-weight: 600; color: #414651;
}
.sphir-card-body {
  display: block; background: rgba(255,255,255,0.92);
  border-radius: 28px; padding: 14px;
  margin: 0 12px 12px; text-decoration: none;
}
.sphir-circle {
  width: 100%; aspect-ratio: 1; border-radius: 50%;
  background: linear-gradient(135deg, #C4A882 0%, #8A7A5E 100%);
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 16px; overflow: hidden;
}
.sphir-initial {
  font-family: 'Poppins', sans-serif;
  font-size: clamp(36px, 8vw, 64px); font-weight: 700;
  color: rgba(255,255,255,0.9); line-height: 1; user-select: none;
}
.sphir-name {
  font-family: 'Poppins', sans-serif; font-size: 24px; font-weight: 700;
  color: #414651; text-align: center; padding-bottom: 4px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.sphir-desc {
  font-size: 14px; color: var(--text-muted); text-align: center;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  overflow: hidden; margin-top: 4px; padding: 0 4px;
}
.sphir-share-row {
  display: flex; justify-content: flex-end;
  padding: 10px 4px 2px; margin-top: 10px;
  border-top: 1px solid rgba(230,231,232,0.7);
}
.share-btn {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 12px; font-weight: 500; color: var(--text-muted);
  background: none; transition: color .15s;
}
.share-btn:hover { color: var(--accent); }

/* ··· menu */
.menu-wrap { position: relative; }
.dots-btn {
  width: 24px; height: 24px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 6px; background: transparent;
  font-size: 16px; font-weight: 700; letter-spacing: 0.5px;
  color: var(--text-muted); line-height: 1;
  transition: background .15s, color .15s;
}
.dots-btn:hover { background: var(--surface); color: var(--text); }
.card-menu {
  position: absolute; top: calc(100% + 4px); right: 0;
  background: #fff; border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.12);
  border: 1px solid var(--border);
  padding: 6px; min-width: 130px; z-index: 50;
  animation: menu-in .12s ease;
}
@keyframes menu-in { from { opacity: 0; transform: translateY(-6px) } to { opacity: 1; transform: none } }
.card-menu button {
  display: block; width: 100%; text-align: left;
  padding: 9px 13px; font-size: 13px; font-weight: 500;
  color: var(--text); border-radius: 8px; transition: background .12s;
}
.card-menu button:hover { background: var(--surface); }
.card-menu button.menu-danger:hover { background: var(--danger-bg); color: var(--danger); }

/* Card rows (search results) */
.uncat-list { display: flex; flex-direction: column; gap: 8px; }
.uncat-row {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 14px 18px; background: #FFFFFF;
  border: 1px solid var(--border); border-radius: 14px;
  cursor: pointer; transition: box-shadow .12s, border-color .12s;
}
.uncat-row:hover { border-color: var(--accent); box-shadow: 0 2px 12px rgba(138,122,94,.1); }
.uncat-row-body { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.uncat-category {
  font-size: 11px; font-weight: 600; text-transform: uppercase;
  letter-spacing: .07em; color: #8A7A5E;
}
.uncat-title {
  font-family: 'Montserrat', sans-serif; font-size: 15px; font-weight: 700; color: #000000;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.uncat-price { font-size: 13px; font-weight: 600; color: #8A7A5E; }
.uncat-desc {
  font-size: 13px; color: #666666;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.uncat-date { font-size: 12px; color: var(--text-light); white-space: nowrap; flex-shrink: 0; }
</style>
