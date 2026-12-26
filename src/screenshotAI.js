// Screenshot cards: OCR text first, then the AI answer from POST /ai/card-from-text.
// Pure merge rule (mirrors the iOS app). The AI never overwrites what the user edited
// since OCR, and an empty AI value never blanks the OCR text.
import { CONTENT_KINDS } from './contentKind.js'

// First non-empty line of the OCR text (used as the title).
export function firstLine(text) {
  return String(text ?? '').split('\n').map(l => l.trim()).find(Boolean) ?? ''
}

// current: { title, description, contentKind, folderId } as in the form now
// ocr:     { title, description } as filled right after OCR
// kindTouched: the user changed the kind select since OCR ("None" counts)
// keepFolder: the user chose a collection since OCR
// Returns the new { title, description, contentKind, folderId }.
export function mergeScreenshotAI({ current, ocr, kindTouched, ai, collections, keepFolder = false }) {
  const out = { ...current }
  if (!ai || ai.ai !== true) return out
  const aiTitle = typeof ai.title === 'string' ? ai.title.trim() : ''
  const aiDesc  = typeof ai.description === 'string' ? ai.description.trim() : ''
  if (aiTitle && current.title === ocr.title) out.title = aiTitle
  if (aiDesc && current.description === ocr.description) out.description = aiDesc
  if (!kindTouched && CONTENT_KINDS.includes(ai.content_kind)) out.contentKind = ai.content_kind
  const sid = ai.suggested_collection_id
  if (!keepFolder && sid != null && (collections || []).some(c => String(c.id) === String(sid))) out.folderId = String(sid)
  return out
}
