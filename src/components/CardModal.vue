<template>
  <Teleport to="body">
    <div class="overlay" @click.self="$emit('cancel')">
      <div class="modal" :class="{ 'modal-type-sel': step === 1 }">

        <!-- ── Step 1: Card Type Selector ─────────────────────────── -->
        <template v-if="step === 1">
          <button class="modal-close-abs" :aria-label="t('common.close')" @click="$emit('cancel')">×</button>
          <div class="type-sel-head">
            <h2 class="type-sel-title">{{ t('cardTypeSelector.title') }}</h2>
            <p class="type-sel-sub">
              {{ t('cardTypeSelector.subtitle', { link: '___LINK___' }).split('___LINK___')[0] }}<a href="#" class="type-sel-link" @click.prevent>{{ t('cardTypeSelector.here') }}</a>{{ t('cardTypeSelector.subtitle', { link: '___LINK___' }).split('___LINK___')[1] }}
            </p>
          </div>
          <div class="type-rows">
            <div v-if="canScreenshot" class="type-row">
              <button class="type-pill type-pill-shot" data-testid="type-screenshot-btn" @click="shotInputStart?.click()">
                {{ t('cardTypeSelector.screenshot') }}
              </button>
              <span class="type-row-desc">{{ t('cardTypeSelector.screenshotDesc') }}</span>
              <input ref="shotInputStart" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onShotPicked" />
            </div>
            <div v-for="tItem in CARD_TYPES" :key="tItem.key" class="type-row">
              <button class="type-pill" @click="pickType(tItem.key)">{{ tItem.label }}</button>
              <span class="type-row-desc">{{ tItem.desc }}</span>
            </div>
          </div>
        </template>

        <!-- ── Step 2: Form ────────────────────────────────────────── -->
        <template v-else>
          <div class="modal-head">
            <button v-if="!isEdit" class="modal-back" @click="step = 1">{{ t('common.back') }}</button>
            <span class="modal-title">{{ isEdit ? t('cardModal.editCard') : (currentType?.label ?? t('cardModal.newCard')) }}</span>
            <button class="modal-close" :aria-label="t('common.close')" @click="$emit('cancel')">×</button>
          </div>
          <div class="modal-body">

            <!-- Link already saved by other people (count only, never who) -->
            <div v-if="alreadyOnSphir" class="sphir-notice">{{ alreadyOnSphirText }}</div>
            <div v-if="filledByAi" class="ai-hint">{{ t('cardModal.filledByAi') }}</div>

            <!-- Inline AI permission card (S4) -->
            <div v-if="showAiConsent" class="ai-consent-card" data-testid="ai-consent">
              <div class="ai-consent-title">{{ t('aiConsent.title') }}</div>
              <p class="ai-consent-body">{{ t('aiConsent.body') }}</p>
              <div class="ai-consent-actions">
                <button type="button" class="btn btn-primary btn-sm" data-testid="ai-consent-allow" @click="allowAi">
                  {{ t('aiConsent.allow') }}
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-testid="ai-consent-decline" @click="declineAi">
                  {{ t('aiConsent.decline') }}
                </button>
              </div>
            </div>

            <!-- Image upload / paste -->
            <div class="field">
              <label>{{ t('cardModal.imageLabel') }} <span class="field-hint">{{ t('cardModal.imageHint') }}</span></label>
              <div class="image-upload-row">
                <button class="btn btn-ghost" type="button" :disabled="uploading" @click="fileInput?.click()">
                  <span v-if="uploading" class="spinner"></span>
                  <span v-else>{{ t('cardModal.chooseImage') }}</span>
                </button>
                <span v-if="uploading" class="field-hint">{{ uploadStageText }}</span>
                <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onFilePicked" />
                <button v-if="canScreenshot" class="btn btn-ghost" type="button"
                  :disabled="uploading || ocrBusy" data-testid="screenshot-btn" @click="shotInput?.click()">
                  <span v-if="ocrBusy" class="spinner"></span>
                  <span v-else>{{ t('cardModal.screenshotBtn') }}</span>
                </button>
                <span v-if="ocrBusy" class="field-hint">{{ ocrStage === 'ai' ? t('cardModal.screenshotAnalyzing') : t('cardModal.screenshotReading') }}</span>
                <input v-if="canScreenshot" ref="shotInput" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onShotPicked" />
              </div>
              <span v-if="canScreenshot" class="field-hint">{{ t('cardModal.screenshotHint') }}</span>
              <span v-if="ocrMessage" class="field-hint-err">{{ ocrMessage }}</span>
              <span v-if="uploadError" class="field-hint-err">{{ uploadError }}</span>
            </div>

            <!-- OG image preview -->
            <div v-if="form.image" class="preview-thumb-wrap">
              <img :src="form.image" class="preview-thumb" :alt="t('cardModal.imagePreviewAlt')" />
              <button class="preview-remove" @click="form.image = ''" :title="t('cardModal.removeImage')">×</button>
            </div>

            <div class="field">
              <label>{{ t('cardModal.titleLabel') }}</label>
              <input v-model="form.title" type="text"
                :placeholder="currentType?.titlePlaceholder ?? t('cardModal.defaultTitlePlaceholder')"
                autofocus />
            </div>

            <div class="field">
              <label>{{ t('cardModal.descriptionLabel') }}</label>
              <textarea v-model="form.description" rows="3"
                :placeholder="currentType?.descPlaceholder ?? t('cardModal.defaultDescPlaceholder')" />
            </div>

            <div class="field">
              <label>
                {{ t('cardModal.websiteLabel') }}
                <span v-if="fetching" class="field-hint">{{ t('cardModal.fetchingMeta') }}</span>
              </label>
              <div class="url-input-wrap">
                <input
                  v-model="form.website"
                  type="url"
                  :placeholder="t('cardModal.urlPlaceholder')"
                  @blur="onUrlBlur"
                  @paste.prevent="onUrlPaste"
                />
                <span v-if="fetching" class="url-fetch-spinner spinner spinner-muted"></span>
              </div>
              <span v-if="fetchError" class="field-hint-err">{{ fetchError }}</span>
            </div>

            <div class="field">
              <label>{{ t('cardModal.priceLabel') }} <span class="field-hint">({{ t('common.optional') }})</span></label>
              <input v-model="form.price" type="text" :placeholder="t('cardModal.pricePlaceholder')" />
            </div>

            <div class="field">
              <label>{{ t('contentKind.label') }} <span class="field-hint">({{ t('common.optional') }})</span></label>
              <select v-model="form.contentKind" data-testid="content-kind-select" @change="kindTouched = true">
                <option value="">{{ t('contentKind.none') }}</option>
                <option v-for="k in CONTENT_KINDS" :key="k" :value="k">{{ t(`contentKind.${k}`) }}</option>
              </select>
            </div>

            <div class="field">
              <label>{{ t('cardModal.tagsLabel') }} <span class="field-hint">({{ t('common.commaSeparated') }})</span></label>
              <input v-model="form.tagsRaw" type="text" :placeholder="t('cardModal.tagsPlaceholder')" />
            </div>

            <div class="field">
              <label>{{ t('cardModal.collectionLabel') }} <span v-if="loadingFolders" class="field-hint">{{ t('common.loading') }}</span></label>
              <select v-if="allCollections.length > 0" v-model="form.folderId" :class="{ 'select-required': !form.folderId }">
                <option value="" disabled>{{ t('cardModal.selectCollection') }}</option>
                <option v-if="!isEdit" :value="MY_CLIPS">{{ t('nav.myClips') }}</option>
                <option v-for="c in allCollections" :key="c.id" :value="String(c.id)">{{ c.name }}</option>
              </select>
              <button v-if="!loadingFolders && allCollections.length > 0 && !showNewCollection"
                class="btn btn-ghost new-collection-btn" type="button" @click="showNewCollection = true">
                {{ t('cardModal.newCollectionBtn') }}
              </button>
              <div v-if="!loadingFolders && (showNewCollection || allCollections.length === 0)" class="new-collection">
                <span v-if="allCollections.length === 0" class="field-hint">{{ t('cardModal.noCollectionsHint') }}</span>
                <div class="new-collection-row">
                  <input v-model="newCollectionName" type="text" :placeholder="t('cardModal.newCollectionPlaceholder')"
                    @keydown.enter.prevent="createNewCollection" />
                  <button class="btn btn-ghost" type="button"
                    :disabled="!newCollectionName.trim() || creatingCollection"
                    @click="createNewCollection">
                    <span v-if="creatingCollection" class="spinner"></span>
                    <span v-else>{{ t('common.create') }}</span>
                  </button>
                  <button v-if="allCollections.length > 0" class="btn btn-ghost" type="button"
                    @click="showNewCollection = false; newCollectionName = ''">{{ t('common.cancel') }}</button>
                </div>
              </div>
            </div>

            <div class="field">
              <label class="private-row">
                <input v-model="form.isPrivate" type="checkbox" />
                <span>{{ t('cardModal.privateLabel') }}</span>
              </label>
              <span class="field-hint">{{ t('cardModal.privateHint') }}</span>
            </div>

            <div v-if="error" class="error-msg">{{ error }}</div>

            <div class="modal-actions">
              <button class="btn btn-ghost" @click="$emit('cancel')">{{ t('common.cancel') }}</button>
              <button class="btn btn-primary"
                :disabled="!form.title.trim() || !form.folderId || saving || uploading"
                @click="save">
                <span v-if="saving" class="spinner"></span>
                <span v-else>{{ isEdit ? t('common.saveChanges') : t('cardModal.addCard') }}</span>
              </button>
            </div>
          </div>
        </template>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { createCard, updateCard, fetchCollections, createCollection, previewUrl, uploadImage, cardFromText } from '../api.js'
import { resizeToJpegDataUrl, IMAGE_TYPES } from '../utils/imageResize.js'
import { useToast } from '../composables/useToast.js'
import { t } from '../i18n.js'
import { isCardPrivate, privatePayload } from '../cardPrivacy.js'
import { CONTENT_KINDS, cardKind, kindPayload } from '../contentKind.js'
import { store } from '../store.js'
import { firstLine, mergeScreenshotAI } from '../screenshotAI.js'
import { aiConsent, setAiConsent } from '../aiConsent.js'
import { mergeLinkAI } from '../linkAI.js'
import { MY_CLIPS, destinationPayload } from '../clips.js'

const CARD_TYPES = computed(() => [
  {
    key: 'article',
    label: t('cardTypes.article.label'),
    desc: t('cardTypes.article.desc'),
    titlePlaceholder: t('cardTypes.article.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.article.descPlaceholder'),
  },
  {
    key: 'video',
    label: t('cardTypes.video.label'),
    desc: t('cardTypes.video.desc'),
    titlePlaceholder: t('cardTypes.video.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.video.descPlaceholder'),
  },
  {
    key: 'recipe',
    label: t('cardTypes.recipe.label'),
    desc: t('cardTypes.recipe.desc'),
    titlePlaceholder: t('cardTypes.recipe.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.recipe.descPlaceholder'),
  },
  {
    key: 'social',
    label: t('cardTypes.social.label'),
    desc: t('cardTypes.social.desc'),
    titlePlaceholder: t('cardTypes.social.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.social.descPlaceholder'),
  },
  {
    key: 'text',
    label: t('cardTypes.text.label'),
    desc: t('cardTypes.text.desc'),
    titlePlaceholder: t('cardTypes.text.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.text.descPlaceholder'),
  },
  {
    key: 'media',
    label: t('cardTypes.media.label'),
    desc: t('cardTypes.media.desc'),
    titlePlaceholder: t('cardTypes.media.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.media.descPlaceholder'),
  },
  {
    key: 'business',
    label: t('cardTypes.business.label'),
    desc: t('cardTypes.business.desc'),
    titlePlaceholder: t('cardTypes.business.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.business.descPlaceholder'),
  },
  {
    key: 'product',
    label: t('cardTypes.product.label'),
    desc: t('cardTypes.product.desc'),
    titlePlaceholder: t('cardTypes.product.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.product.descPlaceholder'),
  },
  {
    key: 'scribe',
    label: t('cardTypes.scribe.label'),
    desc: t('cardTypes.scribe.desc'),
    titlePlaceholder: t('cardTypes.scribe.titlePlaceholder'),
    descPlaceholder:  t('cardTypes.scribe.descPlaceholder'),
  },
])

// Map legacy type tags to new types for edit mode
const LEGACY_TYPE_MAP = { url: 'text', note: 'text', photo: 'media', screenshot: 'media', contact: 'business' }

const props = defineProps({
  card:            { type: Object,           default: null },
  collections:     { type: Array,            default: () => [] },
  defaultFolderId: { type: [String, Number], default: '' },
})
const emit = defineEmits(['saved', 'cancel'])

const { error: toastError } = useToast()

const isEdit         = computed(() => !!props.card)
const step           = ref(isEdit.value ? 2 : 1)
const selectedTypeKey = ref(isEdit.value ? inferType(props.card) : null)

const currentType = computed(() => CARD_TYPES.value.find(tItem => tItem.key === selectedTypeKey.value) ?? null)

const fetching   = ref(false)
const fetchError = ref('')
const alreadyOnSphir = ref(null)   // { count, title, image, price } from the preview, or null
const filledByAi     = ref(false)
const alreadyOnSphirText = computed(() => {
  const n = Number(alreadyOnSphir.value?.count) || 0
  if (n === 1) return t('cardModal.alreadyOnSphirOne')
  return t('cardModal.alreadyOnSphirMany', { count: n })
})

const form = reactive({
  title:       props.card?.title       ?? '',
  description: props.card?.description ?? '',
  website:     props.card?.website     ?? '',
  image:       props.card?.og_image    ?? props.card?.image ?? '',
  price:       props.card?.price       ?? '',
  tagsRaw:     parseTags(props.card?.tags ?? []).filter(tTag => !tTag.startsWith('_')).join(', '),
  // A new card starts on My clips unless it was opened from a collection.
  folderId:    props.card ? String(props.card.folder_id ?? '') : String(props.defaultFolderId || MY_CLIPS),
  isPrivate:   isCardPrivate(props.card),
  contentKind: cardKind(props.card) ?? '',
})

const saving           = ref(false)
const error            = ref('')
const loadingFolders   = ref(false)
const localCollections = ref([])
const newCollectionName  = ref('')
const creatingCollection = ref(false)
const showNewCollection  = ref(false)

async function createNewCollection() {
  const name = newCollectionName.value.trim()
  if (!name || creatingCollection.value) return
  creatingCollection.value = true
  error.value = ''
  try {
    const created = await createCollection({ name, description: '', privacy: 'private' })
    if (!created?.id) throw new Error(t('cardModal.collectionNotCreated'))
    localCollections.value = [...localCollections.value, created]
    showNewCollection.value = false
    form.folderId = String(created.id)
    newCollectionName.value = ''
  } catch (e) {
    error.value = e?.message || t('cardModal.collectionCreateError')
  } finally {
    creatingCollection.value = false
  }
}

const allCollections = computed(() => {
  const ids = new Set(props.collections.map(c => String(c.id)))
  return [...props.collections, ...localCollections.value.filter(c => !ids.has(String(c.id)))]
})

const fileInput   = ref(null)
const uploading   = ref(false)
const uploadStage = ref('')
const uploadError = ref('')

const uploadStageText = computed(() => {
  if (uploadStage.value === 'Resizing…') return t('cardModal.resizing')
  if (uploadStage.value === 'Uploading…') return t('cardModal.uploading')
  return uploadStage.value
})

async function addImage(file) {
  if (!file || uploading.value) return
  uploadError.value = ''
  if (!IMAGE_TYPES.includes(file.type)) {
    uploadError.value = t('cardModal.imageTypeError')
    return
  }
  // No type chosen yet (e.g. pasted on the type selector): default to Media
  if (!selectedTypeKey.value) selectedTypeKey.value = 'media'
  if (step.value === 1) step.value = 2
  uploading.value = true
  try {
    uploadStage.value = 'Resizing…'
    const dataUrl = await resizeToJpegDataUrl(file)
    uploadStage.value = 'Uploading…'
    const res = await uploadImage(dataUrl)
    if (!res?.url) throw new Error(t('cardModal.noImageUrl'))
    form.image = res.url
  } catch (e) {
    uploadError.value = t('cardModal.imageUploadError', { error: e?.message || 'unknown error' })
  } finally {
    uploading.value = false
    uploadStage.value = ''
  }
}

// ── Screenshot: OCR in the browser (Tesseract.js, lazy) → AI from the text ──
const canScreenshot = computed(() => !isEdit.value && !store.isGuest)
const shotInput  = ref(null)
const shotInputStart = ref(null)   // same picker, offered on the type step
const ocrBusy    = ref(false)
const ocrStage   = ref('')      // 'ocr' | 'ai'
const ocrMessage = ref('')
const kindTouched = ref(false)
let shotRun = 0                 // a late answer for an older screenshot is ignored
let linkRun = 0                 // a late answer for an older link is ignored
const showAiConsent = ref(false)
let pendingLink = null
let pendingShot = null
let askedUid = null             // the account the AI question was shown to
let pageFilled = {}             // text the last page put in the form
let filledUrl = ''              // the link whose page data is already in the form

function dropPending({ link, shot }) {
  if (link) pendingLink = null
  if (shot) pendingShot = null
  showAiConsent.value = Boolean(pendingLink || pendingShot)
}

function askAi() {
  askedUid = localStorage.getItem('sphir_uid')
  showAiConsent.value = true
}

async function runOcr(file) {
  const { recognize } = await import('tesseract.js')
  const { data } = await recognize(file, 'eng+spa')
  return (data?.text || '').trim()
}

async function addScreenshot(file) {
  if (!file || ocrBusy.value || uploading.value) return
  ocrMessage.value = ''
  if (!IMAGE_TYPES.includes(file.type)) { ocrMessage.value = t('cardModal.imageTypeError'); return }
  const run = ++shotRun
  const folderBefore = form.folderId
  dropPending({ shot: true })
  if (!selectedTypeKey.value) selectedTypeKey.value = 'media'
  if (step.value === 1) step.value = 2
  ocrBusy.value = true; ocrStage.value = 'ocr'
  const saveImage = addImage(file)          // the screenshot is also the card image
  try {
    const text = await runOcr(file)
    if (run !== shotRun) return
    if (!text) { ocrMessage.value = t('cardModal.screenshotNone'); return }
    const ocr = { title: firstLine(text), description: text }
    form.title = ocr.title; form.description = ocr.description
    kindTouched.value = false
    const consent = aiConsent()
    if (consent === true) {
      await completeShotAI({ text, ocr, run, folderId: folderBefore })
    } else if (consent === null) {
      pendingShot = { text, ocr, run, folderId: folderBefore }
      askAi()
    }
  } catch (e) {
    if (run === shotRun) ocrMessage.value = t('cardModal.screenshotErr', { error: e?.message || 'unknown error' })
  } finally {
    await saveImage
    if (run === shotRun) { ocrBusy.value = false; ocrStage.value = '' }
  }
}

function onShotPicked(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  addScreenshot(file)
}

function onFilePicked(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  addImage(file)
}

function onDocPaste(e) {
  const item = [...(e.clipboardData?.items ?? [])].find(i => i.kind === 'file' && i.type.startsWith('image/'))
  const file = item?.getAsFile()
  if (!file) return          // plain text paste: leave to the focused field
  e.preventDefault()
  addImage(file)
}

onMounted(() => document.addEventListener('paste', onDocPaste))
onBeforeUnmount(() => document.removeEventListener('paste', onDocPaste))

onMounted(async () => {
  if (props.collections.length === 0) {
    loadingFolders.value = true
    try { localCollections.value = await fetchCollections() ?? [] }
    catch { localCollections.value = [] }
    finally { loadingFolders.value = false }
  }
  if (!isEdit.value && !form.folderId && allCollections.value.length > 0) {
    form.folderId = String(allCollections.value[0].id)
  }
})

function inferType(card) {
  if (!card) return 'text'
  const tags = parseTags(card.tags)
  for (const tItem of CARD_TYPES.value) { if (tags.includes(`_${tItem.key}`)) return tItem.key }
  for (const [old, neo] of Object.entries(LEGACY_TYPE_MAP)) { if (tags.includes(`_${old}`)) return neo }
  return 'text'
}

function parseTags(tags) {
  if (Array.isArray(tags)) return tags.filter(Boolean)
  if (typeof tags === 'string') {
    try { const p = JSON.parse(tags); if (Array.isArray(p)) return p.filter(Boolean) } catch {}
    return tags.split(',').map(tTag => tTag.trim()).filter(Boolean)
  }
  return []
}

function pickType(key) {
  selectedTypeKey.value = key
  step.value = 2
}

async function completeShotAI({ text, ocr, run, folderId }) {
  if (aiConsent() !== true || run !== shotRun) return
  ocrBusy.value = true; ocrStage.value = 'ai'
  let ai = null
  try { ai = await cardFromText(text) } catch { ai = null }   // AI failure: keep the OCR result
  if (run !== shotRun) return
  const merged = mergeScreenshotAI({
    current: { title: form.title, description: form.description, contentKind: form.contentKind, folderId: form.folderId },
    ocr, kindTouched: kindTouched.value, ai, collections: allCollections.value,
    keepFolder: form.folderId !== folderId,
  })
  form.title = merged.title; form.description = merged.description
  form.contentKind = merged.contentKind; form.folderId = merged.folderId
  filledByAi.value = ai?.ai === true
  ocrBusy.value = false; ocrStage.value = ''
}

async function completeLinkAI(link) {
  if (aiConsent() !== true) return
  if (link.run !== linkRun || form.website.trim() !== link.url) return
  fetching.value = true
  try {
    const data = await previewUrl(link.url, { ai: true })
    if (!data || link.run !== linkRun || form.website.trim() !== link.url) return
    const merged = mergeLinkAI({
      current: {
        title: form.title,
        description: form.description,
        price: form.price,
        type: selectedTypeKey.value,
        contentKind: form.contentKind,
        folderId: form.folderId,
      },
      filled: link.filled,
      kindTouched: kindTouched.value,
      ai: data,
      collections: allCollections.value,
      types: CARD_TYPES.value.map(x => x.key),
      keepFolder: form.folderId === MY_CLIPS || form.folderId !== link.folderId,
    })
    form.title = merged.title
    form.description = merged.description
    form.price = merged.price
    selectedTypeKey.value = merged.type
    form.contentKind = merged.contentKind
    form.folderId = merged.folderId
    if (data.ai === true) filledByAi.value = true
  } catch {
    // Keep page data silently if AI completion fails.
  } finally {
    if (link.run === linkRun) fetching.value = false
  }
}

// Another tab may have signed in as someone else: this answer is not theirs.
function askedAccountLeft() {
  if (localStorage.getItem('sphir_uid') === askedUid) return false
  dropPending({ link: true, shot: true })
  return true
}

async function allowAi() {
  if (askedAccountLeft()) return
  setAiConsent(true)
  const link = pendingLink
  const shot = pendingShot
  dropPending({ link: true, shot: true })
  await Promise.all([
    link ? completeLinkAI(link) : Promise.resolve(),
    shot ? completeShotAI(shot) : Promise.resolve(),
  ])
}

function declineAi() {
  if (askedAccountLeft()) return
  setAiConsent(false)
  dropPending({ link: true, shot: true })
}

async function fetchMeta() {
  alreadyOnSphir.value = null; filledByAi.value = false
  const url = form.website?.trim()
  const run = ++linkRun
  filledUrl = ''
  if (!url) { dropPending({ link: true }); fetching.value = false; return }
  // The question stays on screen while a new link loads, so a click on it is not lost.
  pendingLink = null
  const folderBefore = form.folderId
  let link = null
  fetching.value = true; fetchError.value = ''
  try {
    const allowAiNow = !isEdit.value && aiConsent() === true
    const data = await previewUrl(url, { ai: allowAiNow })
    if (run !== linkRun) return
    if (!data) throw new Error(t('cardModal.fetchMetaError'))
    filledUrl = url

    // Text the user wrote; what an earlier fetch filled in does not count.
    const isUsers  = (field) => Boolean(form[field].trim()) && form[field] !== pageFilled[field]
    const hadTitle = isUsers('title')
    const hadDesc  = isUsers('description')
    const hadPrice = isUsers('price')

    if (data.title       && !form.title)       form.title       = data.title
    if (data.description && !form.description) form.description = data.description
    if (data.image)                            form.image       = data.image
    // Newer API fields (all optional; an older API just omits them)
    if (!isEdit.value) {
      if (data.type && data.type !== 'link' && CARD_TYPES.value.some(tItem => tItem.key === data.type)) {
        selectedTypeKey.value = data.type
      }
      if (data.price && !form.price.trim()) form.price = data.price
      // The AI (or a stored card) suggests a kind; the user's choice wins.
      const suggestedKind = cardKind(data)
      if (suggestedKind && !form.contentKind) form.contentKind = suggestedKind
      // Already on Sphir: stored info only fills what the page left empty
      const known = data.already_on_sphir && Number(data.already_on_sphir.count) > 0 ? data.already_on_sphir : null
      alreadyOnSphir.value = known
      if (known) {
        if (known.title && !form.title.trim())  form.title = known.title
        if (known.image && !form.image)         form.image = known.image
        if (known.price && !form.price.trim())  form.price = known.price
      }
      filledByAi.value = data.ai === true
      const sid = data.suggested_collection_id
      if (sid != null && form.folderId !== MY_CLIPS && form.folderId === folderBefore && allCollections.value.some(c => String(c.id) === String(sid))) {
        form.folderId = String(sid)
      }
      const incoming = (Array.isArray(data.tags) ? data.tags : []).filter(tTag => tTag && !String(tTag).startsWith('_'))
      if (incoming.length) {
        const have = form.tagsRaw.split(',').map(tTag => tTag.trim()).filter(Boolean)
        const lower = new Set(have.map(tTag => tTag.toLowerCase()))
        for (const tTag of incoming) if (!lower.has(String(tTag).toLowerCase())) { have.push(String(tTag)); lower.add(String(tTag).toLowerCase()) }
        form.tagsRaw = have.join(', ')
      }

      pageFilled = {
        title: hadTitle ? null : form.title,
        description: hadDesc ? null : form.description,
        price: hadPrice ? null : form.price,
      }
      if (!allowAiNow && aiConsent() !== false && !data.already_on_sphir?.title && form.website.trim() === url) {
        link = {
          url,
          run,
          filled: { ...pageFilled, type: selectedTypeKey.value },
          folderId: folderBefore,
        }
        if (aiConsent() === null) { pendingLink = link; askAi() }
      }
    }
  } catch {
    if (run === linkRun) {
      fetchError.value = t('cardModal.fetchMetaError')
      toastError(t('cardModal.fetchMetaToast'))
    }
  } finally {
    if (run === linkRun) { fetching.value = false; dropPending({}) }
  }
  // Allowed while the page was loading: complete it now.
  if (link && run === linkRun && !pendingLink) await completeLinkAI(link)
}

function onUrlBlur() {
  // Leaving the field without a new link must not ask for the same page again.
  const url = form.website?.trim() ?? ''
  if (url !== filledUrl && !fetching.value) fetchMeta()
}

function onUrlPaste(e) {
  const pasted = (e.clipboardData || window.clipboardData).getData('text').trim()
  if (pasted) { form.website = pasted; setTimeout(() => fetchMeta(), 50) }
}

async function save() {
  error.value = ''; saving.value = true
  try {
    const userTags = form.tagsRaw.split(',').map(tTag => tTag.trim()).filter(Boolean)
    const typeTags = selectedTypeKey.value ? [`_${selectedTypeKey.value}`] : []
    const payload = {
      title:       form.title.trim(),
      description: form.description.trim(),
      website:     form.website.trim(),
      email:       '',
      tags:        [...typeTags, ...userTags],
      og_image:    form.image || '',
      price:       form.price.trim(),
      ...destinationPayload(form.folderId),
      ...privatePayload(form.isPrivate),
      ...kindPayload(form.contentKind),
    }
    let result
    if (isEdit.value) {
      await updateCard(props.card.id, payload)
      result = { ...props.card, ...payload, folder_id: form.folderId }
      // Primary collection changed: drop the stale folder_ids (consumers fall back to folder_id)
      if (String(props.card.folder_id ?? '') !== String(form.folderId ?? '')) delete result.folder_ids
    } else {
      result = await createCard(payload)
      if (!result) result = { id: Date.now(), ...payload }
    }
    // The parent view shows the "Card saved" toast.
    emit('saved', result)
  } catch (e) {
    error.value = e.message
    toastError(t('cardModal.failedToSave'))
  } finally { saving.value = false }
}
</script>

<style scoped>
/* ── Type selector modal size ─────────────────────────────── */
.modal-type-sel { max-width: 600px; padding: 40px; }

.modal-close-abs {
  position: absolute; top: 20px; right: 20px;
  width: 30px; height: 30px; border-radius: 50%;
  background: var(--surface); color: var(--text-muted);
  font-size: 18px; display: flex; align-items: center; justify-content: center;
  transition: background .15s, color .15s;
}
.modal-close-abs:hover { background: var(--border); color: var(--text); }

/* Type selector head */
.type-sel-head { margin-bottom: 32px; }
.type-sel-title {
  font-family: 'Poppins', sans-serif;
  font-size: 20px; font-weight: 600; color: var(--title);
  text-align: center; margin-bottom: 16px;
}
.type-sel-sub {
  font-size: 14px; color: #666666; line-height: 1.65;
  text-align: center; max-width: 480px; margin: 0 auto;
}
.type-sel-link { color: #8A7A5E; text-decoration: underline; }
.type-sel-link:hover { color: #6F5E4E; }

/* Type rows */
.type-rows { display: flex; flex-direction: column; gap: 24px; }

.type-row {
  display: flex; align-items: center; gap: 24px;
}

.type-pill {
  flex-shrink: 0;
  width: 160px; height: 60px;
  border: 1.5px solid #d0c9be;
  border-radius: 50px;
  background: #ffffff;
  font-family: 'Poppins', sans-serif;
  font-size: 16px; font-weight: 600;
  color: #8a8279;
  transition: border-color .15s, color .15s;
  white-space: nowrap;
}
.type-pill-shot { border-color: #8A7A5E; color: #8A7A5E; }
.type-pill:hover {
  border-color: #8A7A5E;
  color: #8A7A5E;
}

.type-row-desc {
  font-size: 14px; color: #666666; line-height: 1.5;
}

/* ── Form modal ──────────────────────────────────────────── */
.modal-back {
  font-size: 13px; font-weight: 500; color: var(--text-muted);
  background: none; padding: 0; transition: color .15s;
}
.modal-back:hover { color: var(--text); }

.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }

.select-required { border-color: var(--border-dk); }

/* URL field */
.url-input-wrap { position: relative; }
.url-input-wrap input { padding-right: 40px; }
.url-fetch-spinner { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); }
.image-upload-row { display: flex; align-items: center; gap: 10px; }
.new-collection { display: flex; flex-direction: column; gap: 6px; }
.new-collection-row { display: flex; gap: 8px; }
.new-collection-btn { align-self: flex-start; margin-top: 6px; }
.new-collection-row input { flex: 1; min-width: 0; }
.field-hint-err { display: block; font-size: 12px; color: var(--danger); margin-top: 5px; }

.private-row { display: flex; align-items: center; gap: 8px; cursor: pointer; }
.private-row input { width: auto; margin: 0; }

.sphir-notice, .ai-hint { font-size: 13px; margin-bottom: 12px; }
.sphir-notice {
  padding: 8px 12px; border-radius: 8px;
  background: var(--surface); color: var(--text); font-weight: 500;
}
.ai-hint { color: var(--text-muted); }

.ai-consent-card {
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  padding: 14px 16px;
  margin-bottom: 16px;
}
.ai-consent-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--title);
  margin-bottom: 6px;
}
.ai-consent-body {
  font-size: 13px;
  color: var(--text-muted);
  line-height: 1.5;
  margin-bottom: 12px;
}
.ai-consent-actions {
  display: flex;
  gap: 8px;
}

/* Image preview */
.preview-thumb-wrap {
  position: relative; width: 100%; border-radius: 10px; overflow: hidden;
  margin-bottom: 14px; background: var(--surface); max-height: 160px;
}
.preview-thumb { width: 100%; height: 160px; object-fit: cover; display: block; }
.preview-remove {
  position: absolute; top: 8px; right: 8px;
  width: 26px; height: 26px; border-radius: 50%;
  background: rgba(0,0,0,0.5); color: #fff;
  font-size: 15px; display: flex; align-items: center; justify-content: center;
  transition: background .12s;
}
.preview-remove:hover { background: rgba(0,0,0,0.75); }
</style>
