// Username normalization and follow button state helpers (S1-S5).

const USERNAME_RE = /^[a-z0-9_.]{3,30}$/

/**
 * Normalize a raw username input: strip one leading `@`, lowercase,
 * and return `null` unless it matches 3-30 chars of `[a-z0-9_.]`.
 * @param {unknown} raw
 * @returns {string|null}
 */
export function normalizeUsername(raw) {
  if (typeof raw !== 'string') return null
  const cleaned = (raw.startsWith('@') ? raw.slice(1) : raw).toLowerCase()
  return USERNAME_RE.test(cleaned) ? cleaned : null
}

const BUTTON_STATES = {
  self: 'self',
  approved: 'following',
  pending: 'requested',
  none: 'follow',
}

/**
 * Map API `follow_status` to UI button state.
 * @param {string|undefined|null} followStatus
 * @returns {'follow'|'requested'|'following'|'self'}
 */
export function followButtonState(followStatus) {
  return BUTTON_STATES[followStatus] || 'follow'
}

/**
 * Append a paginated profile response onto the currently loaded profile,
 * preserving previously loaded collections and updating `next_offset`.
 * @param {object|null|undefined} currentProfile
 * @param {object} nextPage
 * @returns {object}
 */
export function appendProfilePage(currentProfile, nextPage) {
  if (!currentProfile) return nextPage
  return {
    ...currentProfile,
    ...nextPage,
    collections: [
      ...(currentProfile.collections || []),
      ...(nextPage?.collections || []),
    ],
  }
}

/**
 * Return `{ title, handle }` for a user object.
 * When `display_name` is non-empty, `title` is the display name and `handle` is `@username`.
 * Otherwise `title` is `@username` and `handle` is `null` (so `@username` is shown once).
 * @param {{ username?: string, display_name?: string|null }|null|undefined} user
 * @returns {{ title: string, handle: string|null }}
 */
export function formatUserIdentity(user) {
  const username = user?.username || ''
  const atHandle = username ? `@${username}` : ''
  const name = typeof user?.display_name === 'string' ? user.display_name.trim() : ''
  if (name) {
    return { title: name, handle: atHandle || null }
  }
  return { title: atHandle, handle: null }
}
