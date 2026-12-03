// Temporary clips (odd/tasks/clips.md S3): a clip lives 30 days from creation; the server sends
// `clip_expires_at`. Warnings start at 80% of the lifetime (6 days left) and turn urgent at 95%
// (1.5 days left). An expired clip that the server has not swept yet counts as urgent.

import { t, formatDate } from './i18n.js'

export const CLIP_LIFETIME_DAYS = 30

// "+ Card" destination: My clips (the default for a new card) or a collection id (odd/tasks/clips.md S4).
export const MY_CLIPS = 'my-clips'

export function destinationPayload(folderId) {
  if (folderId === MY_CLIPS) return { clip: true }
  return folderId ? { folder_id: folderId } : {}
}

const DAY_MS = 24 * 60 * 60 * 1000
const LIFETIME_MS = CLIP_LIFETIME_DAYS * DAY_MS
const WARNING_AT = 0.8
const URGENT_AT = 0.95

function msLeft(clip, now) {
  const expires = Date.parse(clip?.clip_expires_at ?? '')
  if (Number.isNaN(expires)) return null
  return expires - (now instanceof Date ? now.getTime() : now)
}

/** Whole days left, rounded up; 0 once expired; null when the card is not a clip. */
export function daysLeft(clip, now = Date.now()) {
  const left = msLeft(clip, now)
  if (left === null) return null
  return left <= 0 ? 0 : Math.ceil(left / DAY_MS)
}

/** 'none' | 'warning' (>= 80% of the lifetime elapsed) | 'urgent' (>= 95%, or expired). */
export function clipWarningLevel(clip, now = Date.now()) {
  const left = msLeft(clip, now)
  if (left === null) return 'none'
  const elapsed = 1 - left / LIFETIME_MS
  if (elapsed >= URGENT_AT) return 'urgent'
  if (elapsed >= WARNING_AT) return 'warning'
  return 'none'
}

/** "Deletes in N days · Dec 8" (the sunset shown on a clip). */
export function sunsetLabel(clip, now = Date.now()) {
  const n = daysLeft(clip, now)
  if (n === null) return ''
  const when = n === 0 ? t('clips.deletesToday')
    : n === 1 ? t('clips.deletesInOne')
    : t('clips.deletesIn', { n })
  const date = formatDate(clip.clip_expires_at, { month: 'short', day: 'numeric' })
  return date ? `${when} · ${date}` : when
}

export function clipImage(clip) {
  return clip?.image || clip?.photo_url || clip?.og_image || clip?.thumbnail || null
}

/** The page's site name, else the link's host. */
export function clipSite(clip) {
  if (clip?.site) return clip.site
  if (!clip?.website) return ''
  try {
    const url = clip.website.startsWith('http') ? clip.website : `https://${clip.website}`
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return clip.website
  }
}

/**
 * Save to collection(s) from the clip editor (odd/tasks/clips.md S5, S6): saves the changed title and
 * description (the clip stays a clip if this fails), then files it in the picked collections, which
 * makes it a True Card. `api` is { updateCard, setCardFolders } from api.js.
 */
export async function promoteClip(api, clip, draft, folderIds) {
  const title = (draft?.title ?? '').trim()
  const description = (draft?.description ?? '').trim()
  if (!title) throw new Error(t('clips.needTitle'))
  if (!folderIds?.length) throw new Error(t('clips.needCollection'))
  const edits = {}
  if (title !== (clip.title ?? '')) edits.title = title
  if (description !== (clip.description ?? '')) edits.description = description
  if (Object.keys(edits).length) await api.updateCard(clip.id, edits)
  await api.setCardFolders(clip.id, folderIds)
}
