<template>
  <Teleport to="body">
    <div class="detail-overlay" @click.self="$emit('close')">
      <div class="detail-modal">

        <!-- Close -->
        <button class="detail-close" :aria-label="t('common.close')" @click="$emit('close')">×</button>

        <!-- Image -->
        <div class="detail-image-wrap">
          <img v-if="img" :src="img" :alt="card.title" class="detail-image" />
          <div v-else class="detail-image-placeholder">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#C4B9AC" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
          </div>
        </div>

        <!-- Body -->
        <div class="detail-body">

          <!-- Category -->
          <div v-if="category" class="detail-category">{{ category }}</div>
          <CardLockBadge :card="card" />
          <CardKindBadge :card="card" class="detail-kind" />

          <!-- Title (User Content - not translated) -->
          <h2 class="detail-title">{{ card.title }}</h2>

          <!-- Price -->
          <div v-if="price" class="detail-price">{{ price }}</div>

          <!-- Description (User Content - not translated) -->
          <p v-if="card.description" class="detail-desc">{{ card.description }}</p>

          <!-- Website link -->
          <a
            v-if="cardLink(card.website)"
            :href="cardLink(card.website)"
            target="_blank"
            rel="noopener"
            class="detail-website"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
            <span>{{ card.website }}</span>
          </a>
          <p v-else-if="card.website" class="detail-desc">{{ card.website }}</p>

          <!-- Tags (User Content - not translated) -->
          <div v-if="tags.length" class="detail-tags">
            <span v-for="tTag in tags" :key="tTag" class="detail-tag">{{ tTag }}</span>
          </div>

          <!-- Meta: collection + date -->
          <div class="detail-meta">
            <div v-if="collectionName" class="detail-meta-row">
              <span class="detail-meta-label">{{ folderIds.length > 1 ? t('cardDetail.collections') : t('cardDetail.collection') }}</span>
              <span class="detail-meta-value">{{ collectionName }}</span>
            </div>
            <div v-if="card.created_at" class="detail-meta-row">
              <span class="detail-meta-label">{{ t('cardDetail.savedOn') }}</span>
              <span class="detail-meta-value">{{ formatDate(card.created_at) }}</span>
            </div>
          </div>

          <!-- Related cards & collections (hidden in guest mode) -->
          <div v-if="canRelated" class="detail-related" data-testid="card-related-section">
            <div class="related-header">
              <span class="related-title">{{ t('related.title') }}</span>
              <button class="related-link-btn" data-testid="link-related-btn" @click="openPicker">
                {{ t('related.linkBtn') }}
              </button>
            </div>
            <div v-if="relatedError" class="related-error">{{ relatedError }}</div>
            <div v-if="loadingRelated" class="related-empty">{{ t('common.loading') }}</div>
            <div v-else-if="!related.length" class="related-empty">{{ t('related.empty') }}</div>
            <ul v-else class="related-list">
              <li v-for="item in related" :key="`${item.kind}-${item.id}`" class="related-row">
                <button class="related-item-btn" @click="openRelatedItem(item)">
                  <img v-if="item.image" :src="item.image" :alt="item.title" class="related-thumb" />
                  <span v-else class="related-thumb-placeholder">{{ item.kind === 'collection' ? '🗂️' : '📄' }}</span>
                  <span class="related-item-text">
                    <span class="related-item-title">{{ item.title }}</span>
                    <span class="related-item-kind">{{ item.kind === 'collection' ? t('related.kindCollection') : t('related.kindCard') }}</span>
                  </span>
                </button>
                <button
                  class="related-remove-btn"
                  :aria-label="t('related.remove')"
                  :title="t('related.remove')"
                  @click.stop="onRemoveRelated(item)"
                >×</button>
              </li>
            </ul>
          </div>

          <hr class="detail-divider" />

          <!-- Add to collections -->
          <div v-if="collections.length" class="detail-cols">
            <button class="det-btn det-btn-edit" @click="toggleCols">
              {{ colsOpen ? t('cardDetail.closeCollections') : t('cardDetail.addToCollections') }}
            </button>
            <div v-if="colsOpen" class="cols-panel">
              <label v-for="c in collections" :key="c.id" class="cols-row">
                <input type="checkbox" :value="String(c.id)" v-model="selected" />
                <span class="cols-name">{{ c.name }}</span>
                <span v-if="String(c.id) === primaryId" class="cols-primary">{{ t('cardDetail.primary') }}</span>
              </label>
              <div v-if="colsError" class="cols-error">{{ colsError }}</div>
              <button class="det-btn det-btn-url cols-save" :disabled="!selected.length || savingCols || !colsChanged" @click="saveCols">
                {{ savingCols ? t('cardDetail.savingCollections') : t('cardDetail.saveCollections') }}
              </button>
            </div>
          </div>

          <!-- Delete confirm -->
          <div v-if="confirmingDelete" class="detail-confirm">
            <p class="detail-confirm-msg">{{ t('cardDetail.deleteConfirm', { title: card.title }) }}</p>
            <div class="detail-confirm-btns">
              <button class="btn btn-ghost btn-sm" @click="confirmingDelete = false">{{ t('common.cancel') }}</button>
              <button class="btn btn-danger-solid btn-sm" @click="$emit('delete', card.id)">{{ t('common.delete') }}</button>
            </div>
          </div>

          <!-- Actions -->
          <div v-else class="detail-actions">
            <button class="det-btn det-btn-edit" @click="$emit('edit', card)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              {{ t('common.edit') }}
            </button>
            <button class="det-btn det-btn-share" data-testid="card-share" @click="sharing = true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
              {{ t('common.share') }}
            </button>
            <button class="det-btn det-btn-delete" @click="confirmingDelete = true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
              {{ t('common.delete') }}
            </button>
            <a
              v-if="cardLink(card.website)"
              :href="cardLink(card.website)"
              target="_blank"
              rel="noopener"
              class="det-btn det-btn-url"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                <polyline points="15 3 21 3 21 9"/>
                <line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
              {{ t('common.openUrl') }}
            </a>
          </div>

        </div>
      </div>
    </div>
    <ShareDialog v-if="sharing" kind="card" :item="card" @changed="onShared" @close="sharing = false" />
    <div v-if="pickerOpen" class="overlay related-picker-overlay" @click.self="pickerOpen = false">
      <div class="related-picker-box" role="dialog" :aria-label="t('related.pickerTitle')">
        <div class="related-picker-head">
          <span class="related-picker-title">{{ t('related.pickerTitle') }}</span>
          <button class="related-picker-close" :aria-label="t('common.close')" @click="pickerOpen = false">×</button>
        </div>
        <input
          v-model="pickerQuery"
          type="text"
          class="related-picker-search"
          :placeholder="t('related.searchPlaceholder')"
          autofocus
        />
        <div v-if="pickerError" class="related-error">{{ pickerError }}</div>
        <div v-if="pickerLoading" class="related-empty">{{ t('common.loading') }}</div>
        <div v-else-if="!candidates.cards.length && !candidates.collections.length" class="related-empty">
          {{ t('related.noMatches') }}
        </div>
        <div v-else class="related-picker-list">
          <template v-if="candidates.cards.length">
            <div class="related-picker-group">{{ t('related.cardsGroup') }}</div>
            <button
              v-for="c in candidates.cards"
              :key="`card-${c.id}`"
              class="related-picker-item"
              :disabled="busyTarget === `card:${c.id}`"
              @click="pickCandidate('card', c)"
            >
              <span class="related-item-title">{{ c.title }}</span>
              <span class="related-item-kind">{{ t('related.kindCard') }}</span>
            </button>
          </template>
          <template v-if="candidates.collections.length">
            <div class="related-picker-group">{{ t('related.collectionsGroup') }}</div>
            <button
              v-for="col in candidates.collections"
              :key="`col-${col.id}`"
              class="related-picker-item"
              :disabled="busyTarget === `collection:${col.id}`"
              @click="pickCandidate('collection', col)"
            >
              <span class="related-item-title">{{ col.name }}</span>
              <span class="related-item-kind">{{ t('related.kindCollection') }}</span>
            </button>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { setCardFolders, fetchRelated, addRelated, removeRelated, fetchAllCards, fetchCollections } from '../api.js'
import { store } from '../store.js'
import { filterRelatedCandidates } from '../related.js'
import { createLatest } from '../latestOnly.js'
import { cardLink } from '../cardLink.js'
import { typeLabel, parseTags, cardPrice, cardFolderIds } from '../cardTypes.js'
import CardLockBadge from './CardLockBadge.vue'
import CardKindBadge from './CardKindBadge.vue'
import ShareDialog from './ShareDialog.vue'
import { t, formatDate } from '../i18n.js'

const props = defineProps({
  card:        { type: Object, required: true },
  collections: { type: Array,  default: () => [] },
})

const emit = defineEmits(['close', 'edit', 'delete', 'updated', 'shared', 'open-card', 'related-changed'])
const router = useRouter()

const canRelated = computed(() => store.isLoggedIn && !store.isGuest)
const related = ref([])
const loadingRelated = ref(false)
const relatedError = ref('')

const latestRelated = createLatest()

async function loadRelated() {
  if (!canRelated.value || !props.card?.id) {
    latestRelated.invalidate()
    related.value = []
    loadingRelated.value = false
    return
  }
  const req = latestRelated.next()
  loadingRelated.value = true; relatedError.value = ''
  try {
    const res = await fetchRelated('card', props.card.id)
    if (!req.isCurrent()) return
    related.value = res
  } catch (e) {
    if (!req.isCurrent()) return
    relatedError.value = e.message || t('related.loadError')
  } finally {
    if (req.isCurrent()) loadingRelated.value = false
  }
}

watch(() => props.card?.id, loadRelated, { immediate: true })

function openRelatedItem(item) {
  if (item.kind === 'collection') {
    emit('close')
    router.push(`/c/${item.id}`)
    return
  }
  emit('open-card', item)
}

async function onRemoveRelated(item) {
  relatedError.value = ''
  try {
    await removeRelated(props.card.id, item.kind, item.id)
    related.value = related.value.filter(r => !(r.kind === item.kind && String(r.id) === String(item.id)))
    emit('related-changed')
  } catch (e) {
    relatedError.value = e.message || t('related.removeError')
  }
}

const pickerOpen = ref(false)
const pickerQuery = ref('')
const pickerLoading = ref(false)
const pickerError = ref('')
const pickerCards = ref([])
const pickerCols = ref([])
const busyTarget = ref('')

const candidates = computed(() => filterRelatedCandidates({
  cardId: props.card?.id,
  cards: pickerCards.value,
  collections: pickerCols.value,
  related: related.value,
  query: pickerQuery.value,
}))

async function openPicker() {
  pickerOpen.value = true
  pickerQuery.value = ''
  pickerError.value = ''
  pickerLoading.value = true
  try {
    const [cardsRes, colsRes] = await Promise.all([
      fetchAllCards(),
      props.collections?.length ? Promise.resolve(props.collections) : fetchCollections(),
    ])
    pickerCards.value = cardsRes ?? []
    pickerCols.value = colsRes ?? []
  } catch (e) {
    pickerError.value = e.message || t('related.loadError')
  } finally {
    pickerLoading.value = false
  }
}

async function pickCandidate(kind, item) {
  pickerError.value = ''
  busyTarget.value = `${kind}:${item.id}`
  try {
    await addRelated(props.card.id, kind, item.id)
    await loadRelated()
    emit('related-changed')
    pickerOpen.value = false
  } catch (e) {
    pickerError.value = e.message || t('related.addError')
  } finally {
    busyTarget.value = ''
  }
}

const confirmingDelete = ref(false)
const sharing = ref(false)

// "Make public and copy link" unlocked the card and may have opened a collection (S3).
function onShared() {
  emit('updated', { ...props.card, is_private: false })
  emit('shared')
}

const price = computed(() => cardPrice(props.card))
const folderIds = computed(() => cardFolderIds(props.card))
const primaryId = computed(() => folderIds.value[0] ?? '')

const colsOpen   = ref(false)
const selected   = ref([])
const savingCols = ref(false)
const colsError  = ref('')

function toggleCols() {
  colsOpen.value = !colsOpen.value
  colsError.value = ''
  if (colsOpen.value) selected.value = [...folderIds.value]
}

// Keep the current order (primary first) for ids that stay; append newly added ones.
const nextIds = computed(() => [
  ...folderIds.value.filter(id => selected.value.includes(id)),
  ...selected.value.filter(id => !folderIds.value.includes(id)),
])
const colsChanged = computed(() => nextIds.value.join(',') !== folderIds.value.join(','))

async function saveCols() {
  savingCols.value = true; colsError.value = ''
  try {
    const updated = await setCardFolders(props.card.id, nextIds.value)
    emit('updated', { ...props.card, ...(updated ?? { folder_id: nextIds.value[0], folder_ids: nextIds.value }) })
    colsOpen.value = false
  } catch (e) {
    colsError.value = e.message || t('cardDetail.colsError')
  } finally { savingCols.value = false }
}

const tags = computed(() => parseTags(props.card.tags).filter(tTag => !tTag.startsWith('_')))

const category = computed(() => {
  const label = typeLabel(props.card)
  if (label) return label
  const first = tags.value[0]
  if (first) return first.toUpperCase()
  return props.card.website ? t('cardType.url') : t('cardType.note')
})

const img = computed(() =>
  props.card.image || props.card.photo_url || props.card.og_image || props.card.thumbnail || null
)

const collectionName = computed(() => {
  if (!props.collections?.length) return ''
  return folderIds.value
    .map(id => props.collections.find(c => String(c.id) === id)?.name)
    .filter(Boolean).join(', ')
})

</script>

<style scoped>
/* ── Overlay ─────────────────────────────────────────────────── */
.detail-overlay {
  position: fixed; inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex; align-items: center; justify-content: center;
  z-index: 300; padding: 20px;
  animation: overlay-in .15s ease;
}
@keyframes overlay-in { from { opacity: 0 } to { opacity: 1 } }

/* ── Modal ───────────────────────────────────────────────────── */
.detail-modal {
  position: relative;
  background: #FFFFFF;
  border-radius: 20px;
  width: 100%; max-width: 540px;
  max-height: 90vh; overflow-y: auto;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.22);
  animation: modal-in .18s ease;
}
@keyframes modal-in { from { transform: translateY(16px); opacity: 0 } to { transform: none; opacity: 1 } }

/* ── Close button ────────────────────────────────────────────── */
.detail-close {
  position: absolute; top: 12px; right: 12px;
  width: 32px; height: 32px; border-radius: 50%;
  background: rgba(0, 0, 0, 0.35); color: #fff;
  font-size: 18px; line-height: 1;
  display: flex; align-items: center; justify-content: center;
  z-index: 2; transition: background .15s;
}
.detail-close:hover { background: rgba(0, 0, 0, 0.55); }

/* ── Image ───────────────────────────────────────────────────── */
.detail-image-wrap {
  width: 100%; height: 260px;
  border-radius: 20px 20px 0 0; overflow: hidden;
  flex-shrink: 0;
}
.detail-image {
  width: 100%; height: 100%; object-fit: cover; display: block;
}
.detail-image-placeholder {
  width: 100%; height: 100%;
  background: #F6F5F2;
  display: flex; align-items: center; justify-content: center;
}

/* ── Body ────────────────────────────────────────────────────── */
.detail-body { padding: 24px 28px 28px; }

/* Category */
.detail-category {
  font-size: 12px; font-weight: 600;
  text-transform: uppercase; letter-spacing: .08em;
  color: #8A7A5E; margin-bottom: 10px;
}
.detail-kind { margin: 0 0 10px 8px; }

/* Title */
.detail-title {
  font-family: 'Poppins', sans-serif;
  font-size: 28px; font-weight: 700; color: #000000;
  line-height: 1.2; margin-bottom: 14px;
}

/* Price */
.detail-price { font-size: 20px; font-weight: 600; color: #8A7A5E; margin: -6px 0 14px; }

/* Add to collections */
.detail-cols { margin-bottom: 20px; }
.cols-panel {
  margin-top: 12px; border: 1px solid #E8E3DC; border-radius: 14px;
  padding: 10px 14px; display: flex; flex-direction: column; gap: 4px;
  max-height: 240px; overflow-y: auto;
}
.cols-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; font-size: 14px; color: #414651; cursor: pointer; min-height: 40px; }
.cols-row input { width: 18px; height: 18px; flex-shrink: 0; accent-color: #8A7A5E; }
.cols-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cols-primary { font-size: 11px; color: #8A7A5E; background: #F6F5F2; border-radius: 20px; padding: 2px 8px; }
.cols-error { font-size: 13px; color: #C0392B; padding: 4px 0; }
.cols-save { margin-left: 0; align-self: flex-start; margin-top: 6px; }

/* Description */
.detail-desc {
  font-size: 16px; line-height: 1.65; color: #666666;
  margin-bottom: 16px;
}

/* Website */
.detail-website {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 13px; color: #8A7A5E; text-decoration: none;
  margin-bottom: 16px;
  word-break: break-all;
}
.detail-website:hover { text-decoration: underline; }
.detail-website svg { flex-shrink: 0; }

/* Tags */
.detail-tags {
  display: flex; flex-wrap: wrap; gap: 6px;
  margin-bottom: 20px;
}
.detail-tag {
  background: #F6F5F2; color: #8A7A5E;
  font-size: 12px; font-weight: 500;
  border-radius: 20px; padding: 4px 12px;
}

/* Meta rows */
.detail-meta { margin-bottom: 20px; display: flex; flex-direction: column; gap: 6px; }
.detail-meta-row { display: flex; align-items: center; gap: 10px; font-size: 13px; }
.detail-meta-label { color: #B0A89E; font-weight: 500; min-width: 80px; }
.detail-meta-value { color: #414651; font-weight: 500; }

/* Divider */
.detail-divider { border: none; border-top: 1px solid #E8E3DC; margin: 0 0 20px; }

/* Delete confirm */
.detail-confirm { text-align: center; }
.detail-confirm-msg { font-size: 15px; color: #333; margin-bottom: 14px; }
.detail-confirm-btns { display: flex; justify-content: center; gap: 10px; }

/* Action buttons */
.detail-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

.det-btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 9px 18px; border-radius: 200px;
  font-size: 14px; font-weight: 500; cursor: pointer;
  text-decoration: none; white-space: nowrap;
  transition: opacity .15s, background .15s;
}
.det-btn:disabled { opacity: .5; cursor: default; }

.det-btn-edit, .det-btn-share {
  background: #FFFFFF;
  border: 1.5px solid #D4CCC3;
  color: #414651;
}
.det-btn-edit:hover, .det-btn-share:hover { border-color: #8A7A5E; }

.det-btn-delete {
  background: #FFFFFF;
  border: 1.5px solid #FF4444;
  color: #FF4444;
}
.det-btn-delete:hover { background: #FFF0F0; }

.det-btn-url {
  background: #8A7A5E;
  border: none;
  color: #FFFFFF;
  margin-left: auto;
}
.det-btn-url:hover { opacity: .88; }

@media (max-width: 576px) { .detail-body { padding: 20px 18px 24px; } .detail-title { font-size: 22px; } }

/* ── Related section ─────────────────────────────────────────── */
.detail-related { margin-bottom: 18px; }
.related-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.related-title { font-size: 13px; font-weight: 600; color: #414651; text-transform: uppercase; letter-spacing: .06em; }
.related-link-btn {
  background: #F6F5F2; color: #8A7A5E; border: 1px solid #E8E3DC;
  border-radius: 200px; padding: 5px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
}
.related-link-btn:hover { border-color: #8A7A5E; }
.related-empty { font-size: 13px; color: #B0A89E; padding: 4px 0; }
.related-error { font-size: 13px; color: #C0392B; padding: 4px 0 6px; }
.related-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
.related-row {
  display: flex; align-items: center; gap: 8px;
  border: 1px solid #E8E3DC; border-radius: 12px; padding: 6px 10px; background: #FAF9F7;
}
.related-item-btn {
  flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px;
  background: none; border: none; padding: 0; text-align: left; cursor: pointer;
}
.related-thumb { width: 32px; height: 32px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
.related-thumb-placeholder {
  width: 32px; height: 32px; border-radius: 8px; background: #EFECE6;
  display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0;
}
.related-item-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.related-item-title { font-size: 14px; font-weight: 500; color: #222; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.related-item-kind { font-size: 11px; color: #8A7A5E; }
.related-remove-btn {
  background: none; border: none; color: #B0A89E; font-size: 18px; line-height: 1;
  width: 26px; height: 26px; border-radius: 50%; cursor: pointer; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.related-remove-btn:hover { background: #EFECE6; color: #C0392B; }

/* ── Related picker modal (above detail modal z-index 300) ───── */
.related-picker-overlay { z-index: 400; }
.related-picker-box {
  background: #FFFFFF; border-radius: 20px; box-shadow: 0 12px 48px rgba(0, 0, 0, 0.22);
  padding: 22px; width: 100%; max-width: 440px; max-height: 80vh;
  display: flex; flex-direction: column; gap: 12px; animation: modal-in .18s ease;
}
.related-picker-head { display: flex; align-items: center; justify-content: space-between; }
.related-picker-title { font-family: 'Poppins', sans-serif; font-size: 16px; font-weight: 600; color: #000; }
.related-picker-close {
  background: #F6F5F2; border: none; width: 28px; height: 28px; border-radius: 50%;
  font-size: 18px; line-height: 1; cursor: pointer; color: #414651;
}
.related-picker-search {
  width: 100%; padding: 9px 12px; border: 1px solid #D4CCC3; border-radius: 10px; font-size: 14px;
}
.related-picker-list { overflow-y: auto; display: flex; flex-direction: column; gap: 4px; max-height: 46vh; }
.related-picker-group { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: #8A7A5E; padding: 6px 4px 2px; }
.related-picker-item {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  width: 100%; text-align: left; background: #FAF9F7; border: 1px solid #E8E3DC;
  border-radius: 10px; padding: 9px 12px; cursor: pointer;
}
.related-picker-item:hover { border-color: #8A7A5E; }
.related-picker-item:disabled { opacity: .5; cursor: default; }
</style>
