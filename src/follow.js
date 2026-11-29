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
