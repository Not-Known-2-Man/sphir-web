<template>
  <section class="clips-section">
    <div class="clips-head">
      <h2 v-if="compact" class="clips-heading">{{ t('clips.title') }}</h2>
      <h1 v-else class="page-heading">{{ t('clips.title') }}</h1>
      <router-link v-if="compact && clips.length > limit" to="/clips" class="clips-see-all">{{ t('clips.seeAll') }}</router-link>
    </div>
    <p class="clips-note">{{ t('clips.note') }}</p>

    <div v-if="loading" class="state-loading">
      <div class="spinner-page"></div>
      <p>{{ t('common.loading') }}</p>
    </div>

    <div v-else-if="error" class="error-msg">{{ error }}</div>

    <div v-else-if="!clips.length" class="state-empty">{{ t('clips.empty') }}</div>

    <div v-else class="clips-grid">
      <button
        v-for="clip in shown"
        :key="clip.id"
        type="button"
        class="clip-card"
        :class="`clip-${clipWarningLevel(clip, now)}`"
        @click="openClip = clip"
      >
        <div class="clip-img-wrap">
          <img v-if="clipImage(clip)" :src="clipImage(clip)" :alt="clip.title" class="clip-img" loading="lazy" />
        </div>
        <div class="clip-body">
          <div class="clip-title">{{ clip.title }}</div>
          <div v-if="clipSite(clip)" class="clip-site">{{ clipSite(clip) }}</div>
          <div class="clip-sunset" :class="`sunset-${clipWarningLevel(clip, now)}`">
            {{ sunsetLabel(clip, now) }}
          </div>
        </div>
      </button>
    </div>

    <ClipDetailModal
      v-if="openClip"
      :clip="openClip"
      :collections="collections"
      :now="now"
      :deleting="deleting"
      @close="openClip = null"
      @saved="onSaved"
      @delete="onDelete"
    />
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { fetchClips, fetchCollections, deleteCard } from '../api.js'
import { clipWarningLevel, clipImage, clipSite, sunsetLabel } from '../clips.js'
import { createLatest } from '../latestOnly.js'
import { t } from '../i18n.js'
import { useToast } from '../composables/useToast.js'
import ClipDetailModal from './ClipDetailModal.vue'

const props = defineProps({
  // Dashboard section (S5, L12): smaller heading, first `limit` clips, "See all" link to /clips.
  compact: { type: Boolean, default: false },
  limit:   { type: Number,  default: 8 },
})
const emit = defineEmits(['promoted'])

const { success, error: toastError } = useToast()

const clips       = ref([])
const collections = ref([])
const loading     = ref(true)
const error       = ref('')
const openClip    = ref(null)
const deleting    = ref(false)
const now         = ref(Date.now())
const latestLoad  = createLatest()
const shown       = computed(() => props.compact ? clips.value.slice(0, props.limit) : clips.value)

defineExpose({ reload: load })

onMounted(load)

async function load() {
  const req = latestLoad.next()
  loading.value = true
  error.value = ''
  try {
    const [list, cols] = await Promise.all([fetchClips(), fetchCollections().catch(() => [])])
    if (!req.isCurrent()) return
    clips.value = list
    collections.value = Array.isArray(cols) ? cols : []
    now.value = Date.now()
  } catch (e) {
    if (!req.isCurrent()) return
    error.value = e.message || t('clips.loadError')
  } finally {
    if (req.isCurrent()) loading.value = false
  }
}

function removeClip(id) {
  clips.value = clips.value.filter(c => String(c.id) !== String(id))
  openClip.value = null
}

function onSaved(id) {
  removeClip(id)
  success(t('clips.saved'))
  emit('promoted', id)
}

async function onDelete(id) {
  deleting.value = true
  try {
    await deleteCard(id)
    removeClip(id)
    success(t('clips.deleted'))
  } catch {
    toastError(t('clips.failedDelete'))
  } finally {
    deleting.value = false
  }
}
</script>

<style scoped>
.clips-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
.page-heading { font-size: 26px; font-weight: 600; color: var(--title); }
.clips-heading { font-size: 18px; font-weight: 600; color: var(--title); }
.clips-see-all { font-size: 14px; font-weight: 500; color: var(--accent); }
.clips-see-all:hover { text-decoration: underline; }
.clips-note { font-size: 13px; color: var(--text-muted); margin-bottom: 28px; }

.clips-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
}
.clip-card {
  display: flex; flex-direction: column;
  background: #fff; text-align: left;
  border: 1px solid var(--border); border-radius: var(--radius-lg);
  overflow: hidden; box-shadow: var(--shadow);
  transition: box-shadow .15s, transform .15s;
}
.clip-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
.clip-card.clip-warning { border-color: #E8C77A; }
.clip-card.clip-urgent  { border-color: var(--danger-bd); }
.clip-img-wrap { aspect-ratio: 16 / 10; background: var(--surface-2); }
.clip-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.clip-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.clip-title {
  font-size: 15px; font-weight: 600; color: var(--title);
  overflow-wrap: anywhere;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.clip-site { font-size: 12px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clip-sunset { margin-top: 6px; font-size: 12px; color: var(--text-light); }
.sunset-warning {
  align-self: flex-start; color: #8A5A00; background: #FFF4DC;
  border-radius: 20px; padding: 2px 10px; font-weight: 600;
}
.sunset-urgent {
  align-self: flex-start; color: #fff; background: var(--danger);
  border-radius: 20px; padding: 2px 10px; font-weight: 700;
}

@media (max-width: 600px) {
  .clips-grid { grid-template-columns: 1fr 1fr; gap: 12px; }
}
</style>
