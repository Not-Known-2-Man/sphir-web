// Public share link helpers (odd/tasks/public-share-link.md).

// S1: the public page of a share token.
export const shareUrl = (origin, token) => `${String(origin).replace(/\/+$/, '')}/s/${encodeURIComponent(token)}`

// S3: what the share dialog says about a private item before "Make public and copy link".
// `state` is the POST /share answer: { visible, collection } (collection = the card's primary
// collection that would become public, or null).
export function makePublicNotice(kind, state) {
  if (kind === 'collection') return { key: 'share.privateCollection', params: {} }
  if (state?.collection) return { key: 'share.privateCardOpensCollection', params: { name: state.collection.name } }
  return { key: 'share.privateCard', params: {} }
}

// S6: a link from a shared card, kept only when it is a real http(s) URL.
export function safeLink(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return ''
  const value = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw.trim() : `https://${raw.trim()}`
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname ? url.href : ''
  } catch {
    return ''
  }
}

// S7: copy to the clipboard; false when the browser refuses (the dialog then shows the link).
export async function copyText(text, clipboard = globalThis.navigator?.clipboard) {
  try {
    if (!clipboard?.writeText) return false
    await clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
