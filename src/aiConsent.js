// Per-account AI consent stored in localStorage (S4).
// Always reads localStorage directly so changes in another tab take effect immediately.

const KEY = 'sphir_ai_consent'

export function aiConsent() {
  const uid = localStorage.getItem('sphir_uid')
  if (!uid) return null
  const raw = localStorage.getItem(KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || parsed.uid !== uid || typeof parsed.allowed !== 'boolean') return null
    return parsed.allowed
  } catch {
    return null
  }
}

export function setAiConsent(allowed) {
  const uid = localStorage.getItem('sphir_uid')
  if (!uid) return
  localStorage.setItem(KEY, JSON.stringify({ uid, allowed: Boolean(allowed) }))
}

export function clearAiConsent() {
  localStorage.removeItem(KEY)
}
