// Safety helpers: report reasons, detail length limit, and report payload (S1).

export const REPORT_REASONS = ['spam', 'harassment', 'sexual', 'violence', 'illegal', 'other']

const MAX_DETAILS_UNITS = 1000

/**
 * Truncate text to at most 1000 UTF-16 code units without splitting a surrogate pair.
 * @param {unknown} text
 * @returns {string}
 */
export function limitDetails(text) {
  const s = String(text ?? '')
  if (s.length <= MAX_DETAILS_UNITS) return s
  const cut = s.slice(0, MAX_DETAILS_UNITS)
  const last = cut.charCodeAt(MAX_DETAILS_UNITS - 1)
  return last >= 0xD800 && last <= 0xDBFF ? cut.slice(0, MAX_DETAILS_UNITS - 1) : cut
}

/**
 * Build the POST /api/v1/reports payload with snake_case keys and omitted absent fields.
 * @param {{ username?: string, collectionId?: string|number, cardId?: string|number }} target
 * @param {string} reason
 * @param {string} [details]
 * @returns {object}
 */
export function reportPayload(target = {}, reason, details) {
  const body = {}
  if (target?.username != null) body.username = target.username
  if (target?.collectionId != null) body.collection_id = target.collectionId
  if (target?.cardId != null) body.card_id = target.cardId
  body.reason = reason
  const clean = limitDetails(String(details ?? '').trim())
  if (clean) body.details = clean
  return body
}
