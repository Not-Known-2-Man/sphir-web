import { safeLink } from './share.js'

// A card's `website` holds either a link or free text (iOS stores the text of notes and
// photos there). These helpers keep that text from being treated as an address.

/** The card's link as an http(s) URL, or '' when `website` is not one. */
export function cardLink(raw) {
  const value = typeof raw === 'string' ? raw.trim() : ''
  // Without a scheme, only a single word with a dotted host is an address.
  if (!/^https?:\/\//i.test(value) && !/^[^\s/?#]+\.[^\s/?#]+\S*$/.test(value)) return ''
  return safeLink(value)
}

/** Icon for a link. Google only ever receives the domain; '' when there is no link. */
export function faviconUrl(raw) {
  const link = cardLink(raw)
  return link && `https://www.google.com/s2/favicons?domain=${encodeURIComponent(new URL(link).hostname)}&sz=16`
}
