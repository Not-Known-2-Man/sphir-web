// Content kind (odd/tasks/content-kind.md S2, S6): a second label beside the card type,
// stored by the API in `content_kind` (one of these keys, or null when not set).
// Labels live in the locales under `contentKind.<key>`.

export const CONTENT_KINDS = [
  'book', 'podcast', 'academic_paper', 'article', 'video', 'course',
  'tool', 'news', 'recipe', 'event', 'place', 'other',
]

// The card's kind, or null when it has none (or one this client does not know).
export function cardKind(card) {
  const kind = card?.content_kind
  return CONTENT_KINDS.includes(kind) ? kind : null
}

// Kinds that appear in `cards`, in list order: the options of the filter after "All".
export function kindsPresent(cards) {
  const present = new Set((cards || []).map(cardKind))
  return CONTENT_KINDS.filter(k => present.has(k))
}

// An empty kind means "All".
export function filterByKind(cards, kind) {
  if (!kind) return cards
  return cards.filter(c => cardKind(c) === kind)
}

// Body field for create/update: the key, or null for "None".
export function kindPayload(value) {
  return { content_kind: CONTENT_KINDS.includes(value) ? value : null }
}
