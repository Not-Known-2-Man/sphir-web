import { t } from './i18n.js'
import { reportPayload } from './safety.js'

const BASE = '/api/v1'

function authHeaders(authed) {
  const h = { 'Content-Type': 'application/json' }
  let token = null
  if (authed) {
    token        = localStorage.getItem('sphir_token')
    const uid    = localStorage.getItem('sphir_uid')
    const client = localStorage.getItem('sphir_client')
    if (token)  h['Authorization'] = `Bearer ${token}`
    if (uid)    h['uid'] = uid
    if (client) h['client'] = client
  }
  return { headers: h, token }
}

function clearSession() {
  localStorage.removeItem('sphir_token')
  localStorage.removeItem('sphir_uid')
  localStorage.removeItem('sphir_client')
}

async function req(path, { method = 'GET', body, authed = true, query } = {}) {
  let url = `${BASE}${path}`
  if (query) url += '?' + new URLSearchParams(query)
  const { headers, token: sentToken } = authHeaders(authed)
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  })
  if (res.status === 401 && authed) {
    if (localStorage.getItem('sphir_token') === sentToken) {
      clearSession()
      window.location.href = '/login?reason=session_expired'
    }
    throw new Error(t('api.sessionExpired'))
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const msg  = data.message || data.error || data.errors?.join(', ') || `Error ${res.status}`
    const err  = new Error(msg)
    err.status = res.status
    throw err
  }
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export const signIn  = (email, password) =>
  req('/auth/sign_in', { method: 'POST', body: { email, password }, authed: false })

export const signUp = (email, password, firstName = '', lastName = '') =>
  req('/auth', {
    method: 'POST',
    body: {
      email, password, password_confirmation: password,
      first_name: firstName, last_name: lastName,
      account_type: 'personal', domain: 'sphir.io'
    },
    authed: false
  })

export const signOut = () => req('/auth/sign_out', { method: 'DELETE' })

export const guestLogin = () => req('/auth/guest', { authed: false })

// ── Collections (folders) ────────────────────────────────────────────────────

export const fetchCollections     = ()          => req('/folders')
export const createCollection     = (body)      => req('/folders',     { method: 'POST',   body })
export const updateCollection     = (id, body)  => req(`/folders/${id}`, { method: 'PUT', body })
export const deleteCollection     = (id)        => req(`/folders/${id}`, { method: 'DELETE' })

// ── Cards (businesses) ───────────────────────────────────────────────────────

export async function fetchAllCards(page = 1, perPage = 100) {
  const data = await req('/users/get_businesses', { query: { page, per_page: perPage } })
  if (Array.isArray(data)) return data
  for (const key of ['data', 'businesses', 'results']) {
    if (Array.isArray(data?.[key])) return data[key]
  }
  return []
}

export const createCard = (body)      => req('/businesses',      { method: 'POST',   body })
export const updateCard = (id, body)  => req(`/businesses/${id}`, { method: 'PUT',   body })
export const deleteCard = (id)        => req(`/businesses/${id}`, { method: 'DELETE' })

// Temporary clips (odd/tasks/clips.md): the user's live clips, newest first. Saving a clip to
// collections (setCardFolders) makes it a regular card; deleteCard removes it.
export async function fetchClips() {
  const data = await req('/clips')
  return Array.isArray(data) ? data : []
}

// Replace a card's collection membership (first id = primary folder_id). Returns the card.
export const setCardFolders = (id, folderIds) =>
  req(`/businesses/${id}/folders`, { method: 'PUT', body: { folder_ids: folderIds } })

// Public share link: POST /api/v1/share {kind, id, make_public?} → { token, visible, collection }
export const shareItem = (kind, id, makePublic = false) =>
  req('/share', { method: 'POST', body: makePublic ? { kind, id, make_public: true } : { kind, id } })

// GET /api/v1/public/:token (no login) → { kind, card | collection, shared_by }; null when not available.
export async function fetchPublicShare(token) {
  const res = await fetch(`${BASE}/public/${encodeURIComponent(token)}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Error ${res.status}`)
  return res.json()
}

// Upload a (resized) image: POST /api/v1/images {data: dataUrl} → { id, url }
export const uploadImage = (dataUrl) =>
  req('/images', { method: 'POST', body: { data: dataUrl } })

// AI from OCR text: POST /api/v1/ai/card-from-text {text} → { ai, title, description, type, tags,
// content_kind, suggested_collection_id } (ai:false when unavailable). Needs a non-guest user.
export const cardFromText = (text) =>
  req('/ai/card-from-text', { method: 'POST', body: { text } })

// Preview: GET /api/v1/preview?url=... → { url, title, description, image, type, tags, price, site, published }
// Newer: already_on_sphir (null | {count,title,image,price}), ai (bool), suggested_collection_id (int|null)
// (older API: only title/description/image — callers must tolerate missing fields)
export async function previewUrl(url, { ai = false } = {}) {
  try {
    const query = ai === true ? { url } : { url, ai: 'false' }
    return await req('/preview', { query })
  } catch {
    return null
  }
}

// Related cards and collections (S3, S4): owner only.
export async function fetchRelated(kind, id) {
  const data = await req('/related', { query: { kind, id } })
  return Array.isArray(data?.related) ? data.related : []
}

export const addRelated = (cardId, targetKind, targetId) =>
  req('/related', { method: 'POST', body: { card_id: cardId, target_kind: targetKind, target_id: targetId } })

export const removeRelated = (cardId, targetKind, targetId) =>
  req('/related', { method: 'DELETE', body: { card_id: cardId, target_kind: targetKind, target_id: targetId } })

// ── Users & Followers ────────────────────────────────────────────────────────

export const me = () => req('/users/me')

export const setUsername = (username) =>
  req('/users/me/username', { method: 'PUT', body: { username } })

export const searchUsers = (q) =>
  req('/users/search', { query: { q } })

export const follow = (username) =>
  req('/follows', { method: 'POST', body: { username } })

export const unfollow = (username) =>
  req(`/follows/${encodeURIComponent(username)}`, { method: 'DELETE' })

export const followRequests = () => req('/follows/requests')

export const approveFollow = (username) =>
  req(`/follows/requests/${encodeURIComponent(username)}/approve`, { method: 'POST' })

export const rejectFollow = (username) =>
  req(`/follows/requests/${encodeURIComponent(username)}/reject`, { method: 'POST' })

export const followers = () => req('/followers')

export const following = () => req('/following')

export const removeFollower = (username) =>
  req(`/followers/${encodeURIComponent(username)}`, { method: 'DELETE' })

export const userProfile = (username, { offset, limit } = {}) => {
  const query = {}
  if (offset !== undefined && offset !== null) query.offset = offset
  if (limit !== undefined && limit !== null) query.limit = limit
  return req(
    `/users/${encodeURIComponent(username)}/profile`,
    Object.keys(query).length ? { query } : {},
  )
}

export const userCollection = (username, id) =>
  req(`/users/${encodeURIComponent(username)}/collections/${encodeURIComponent(id)}`)

// ── Safety & Account Deletion ────────────────────────────────────────────────

export const blockUser = (username) =>
  req('/blocks', { method: 'POST', body: { username } })

export const unblockUser = (username) =>
  req(`/blocks/${encodeURIComponent(username)}`, { method: 'DELETE' })

export async function blockedUsers() {
  const data = await req('/blocks')
  return Array.isArray(data) ? data : []
}

export const reportContent = (target, reason, details) =>
  req('/reports', { method: 'POST', body: reportPayload(target, reason, details) })

export const deleteAccount = (password) =>
  req('/auth', { method: 'DELETE', body: { password } })
