// Pure merge rule for completing a link card after AI permission is granted (S4).
import { CONTENT_KINDS } from './contentKind.js'

const TEXT_FIELDS = ['title', 'description', 'price']

export function mergeLinkAI({ current, filled, kindTouched, ai, collections, types, keepFolder }) {
  const out = { ...current }
  if (!ai || ai.ai !== true) return out

  for (const field of TEXT_FIELDS) {
    const val = typeof ai[field] === 'string' ? ai[field].trim() : ''
    if (val && current[field] === filled?.[field]) out[field] = val
  }

  const aiType = typeof ai.type === 'string' ? ai.type.trim() : ''
  if (aiType && Array.isArray(types) && types.includes(aiType) && current.type === filled?.type) {
    out.type = aiType
  }

  if (!kindTouched && !current.contentKind && CONTENT_KINDS.includes(ai.content_kind)) {
    out.contentKind = ai.content_kind
  }

  const sid = ai.suggested_collection_id
  if (!keepFolder && sid != null && (collections || []).some(c => String(c.id) === String(sid))) {
    out.folderId = String(sid)
  }

  return out
}
