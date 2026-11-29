// Related cards and collections helpers (S3, S4).

/**
 * Filter the user's own cards and collections for the related-item picker.
 * Excludes the card itself and any card/collection already linked, then matches `query`.
 */
export function filterRelatedCandidates({ cardId, cards = [], collections = [], related = [], query = '' }) {
  const selfId = String(cardId)
  const linked = new Set(related.map(item => `${item.kind}:${String(item.id)}`))
  const q = String(query || '').trim().toLowerCase()

  const filteredCards = cards
    .filter(c => String(c.id) !== selfId && !linked.has(`card:${String(c.id)}`))
    .filter(c => !q || String(c.title || '').toLowerCase().includes(q))

  const filteredCollections = collections
    .filter(col => !linked.has(`collection:${String(col.id)}`))
    .filter(col => !q || String(col.name || '').toLowerCase().includes(q))

  return { cards: filteredCards, collections: filteredCollections }
}
