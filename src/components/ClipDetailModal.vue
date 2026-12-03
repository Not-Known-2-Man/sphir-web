<template>
  <Teleport to="body">
    <div class="overlay" @click.self="$emit('close')">
      <div class="modal clip-modal" role="dialog" :aria-label="clip.title">
        <div v-if="img" class="clip-modal-img-wrap">
          <img :src="img" :alt="clip.title" class="clip-modal-img" />
        </div>

        <div class="modal-body">
          <div v-if="site" class="clip-modal-site">{{ site }}</div>
          <!-- Sphir Clip editor (S5): edit before saving to collection(s). -->
          <div class="field">
            <label>{{ t('cardModal.titleLabel') }}</label>
            <input v-model="draft.title" type="text" />
          </div>
          <div class="field">
            <label>{{ t('cardModal.descriptionLabel') }}</label>
            <textarea v-model="draft.description" rows="3"></textarea>
          </div>
          <a v-if="clip.website" :href="link" target="_blank" rel="noopener" class="clip-modal-link">{{ t('common.openUrl') }}</a>

          <div class="clip-modal-sunset" :class="`sunset-${level}`">
            {{ sunsetLabel(clip, now) }}
            <span v-if="level === 'urgent'" class="clip-modal-hint"> — {{ t('clips.urgentHint') }}</span>
          </div>

          <!-- Save to collection(s): Unfiled Cards counts as a collection (S6). -->
          <div v-if="collections.length" class="clip-cols">
            <div class="clip-cols-label">{{ t('clips.saveTo') }}</div>
            <label v-for="c in collections" :key="c.id" class="clip-cols-row">
              <input type="checkbox" :value="String(c.id)" v-model="selected" />
              <span class="clip-cols-name">{{ c.name }}</span>
            </label>
          </div>
          <div v-if="saveError" class="error-msg">{{ saveError }}</div>

          <div class="clip-actions">
            <button class="btn btn-primary btn-sm" :disabled="!selected.length || !draft.title.trim() || saving || deleting" @click="save">
              {{ saving ? t('clips.saving') : t('clips.saveTo') }}
            </button>
            <button class="btn btn-ghost btn-sm" @click="$emit('close')">{{ t('clips.back') }}</button>
            <button class="btn btn-danger-solid btn-sm" :disabled="saving || deleting" @click="$emit('delete', clip.id)">
              {{ deleting ? t('clips.deleting') : t('clips.delete') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { updateCard, setCardFolders } from '../api.js'
import { clipWarningLevel, clipImage, clipSite, sunsetLabel, promoteClip } from '../clips.js'
import { t } from '../i18n.js'

const props = defineProps({
  clip:        { type: Object,  required: true },
  collections: { type: Array,   default: () => [] },
  now:         { type: Number,  default: () => Date.now() },
  deleting:    { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'saved', 'delete'])

const selected  = ref([])
const draft     = reactive({ title: props.clip.title ?? '', description: props.clip.description ?? '' })
const saving    = ref(false)
const saveError = ref('')

const img   = computed(() => clipImage(props.clip))
const site  = computed(() => clipSite(props.clip))
const level = computed(() => clipWarningLevel(props.clip, props.now))
const link  = computed(() => {
  const url = props.clip.website || ''
  return url.startsWith('http') ? url : `https://${url}`
})

async function save() {
  saving.value = true
  saveError.value = ''
  try {
    await promoteClip({ updateCard, setCardFolders }, props.clip, draft, selected.value)
    emit('saved', props.clip.id)
  } catch (e) {
    saveError.value = e.message || t('clips.failedSave')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.clip-modal { max-width: 520px; }
.clip-modal-img-wrap { background: var(--surface-2); border-radius: var(--radius-xl) var(--radius-xl) 0 0; overflow: hidden; }
.clip-modal-img { display: block; width: 100%; max-height: 300px; object-fit: cover; }
.clip-modal-site { font-size: 13px; color: var(--text-muted); margin-bottom: 10px; }
.clip-modal-link { display: inline-block; font-size: 13px; color: var(--accent); margin-bottom: 14px; }
.clip-modal-link:hover { text-decoration: underline; }
.clip-modal-sunset { font-size: 13px; color: var(--text-light); margin-bottom: 18px; }
.sunset-warning { color: #8A5A00; background: #FFF4DC; border-radius: 10px; padding: 8px 12px; font-weight: 600; }
.sunset-urgent  { color: var(--danger); background: var(--danger-bg); border: 1px solid var(--danger-bd); border-radius: 10px; padding: 8px 12px; font-weight: 700; }
.clip-modal-hint { font-weight: 500; }

.clip-cols { border: 1px solid var(--border); border-radius: var(--radius); padding: 10px 14px; margin-bottom: 14px; }
.clip-cols-label { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: .06em; margin-bottom: 4px; }
.clip-cols-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; font-size: 14px; color: var(--title); cursor: pointer; min-height: 40px; }
.clip-cols-row input { width: 18px; height: 18px; flex-shrink: 0; accent-color: var(--accent); }
.clip-cols-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.clip-actions { display: flex; flex-wrap: wrap; gap: 10px; }
</style>
