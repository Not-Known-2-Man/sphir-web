// Report, block, delete account and AI permission (odd/tasks/web-safety-and-restore.md S1-S5).
import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  blockUser, unblockUser, blockedUsers, reportContent, deleteAccount, previewUrl,
} from '../src/api.js'
import { REPORT_REASONS, limitDetails, reportPayload } from '../src/safety.js'
import { aiConsent, setAiConsent, clearAiConsent } from '../src/aiConsent.js'
import { mergeLinkAI } from '../src/linkAI.js'
import en from '../src/locales/en.js'
import es from '../src/locales/es.js'

const saved = {}
function storage(initial = {}) {
  const m = new Map(Object.entries(initial))
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)) },
    removeItem: (k) => { m.delete(k) },
  }
}
let calls
function respond(status, body) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body) })
    return {
      ok: status < 300, status,
      text: async () => (body === null ? '' : JSON.stringify(body)),
      json: async () => body ?? {},
    }
  }
}
beforeEach(() => {
  for (const k of ['fetch', 'localStorage']) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k)
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage({ sphir_token: 'tok', sphir_uid: 'a@x.com' }), configurable: true, writable: true,
  })
  calls = []
})
afterEach(() => {
  for (const k of ['fetch', 'localStorage']) {
    if (saved[k]) Object.defineProperty(globalThis, k, saved[k])
    else delete globalThis[k]
  }
})

describe('report (S1)', () => {
  it('sends a profile, a collection or a card, and drops empty details', async () => {
    respond(201, { id: 7 })
    await reportContent({ username: 'bob' }, 'spam', '  ')
    await reportContent({ username: 'bob', collectionId: 3 }, 'other', ' why ')
    await reportContent({ username: 'bob', collectionId: 3, cardId: 9 }, 'illegal')
    assert.deepEqual(calls.map(c => [c.method, c.url]), Array(3).fill(['POST', '/api/v1/reports']))
    assert.deepEqual(calls.map(c => c.body), [
      { username: 'bob', reason: 'spam' },
      { username: 'bob', collection_id: 3, reason: 'other', details: 'why' },
      { username: 'bob', collection_id: 3, card_id: 9, reason: 'illegal' },
    ])
  })
  it('offers the reasons of the API, all translated', () => {
    assert.deepEqual(REPORT_REASONS, ['spam', 'harassment', 'sexual', 'violence', 'illegal', 'other'])
    for (const r of REPORT_REASONS) for (const d of [en, es]) assert.ok(d[`report.reason.${r}`], r)
  })
  it('limits details to 1000 UTF-16 units without splitting an emoji', () => {
    assert.equal(limitDetails('a'.repeat(1200)).length, 1000)
    const cut = limitDetails('a'.repeat(999) + '😀')
    assert.equal(cut, 'a'.repeat(999))
    assert.equal(reportPayload({ username: 'b' }, 'spam', '😀'.repeat(600)).details.length, 1000)
  })
})

describe('block (S2)', () => {
  it('blocks, unblocks and lists', async () => {
    respond(201, { username: 'bob' })
    await blockUser('bob')
    respond(204, null)
    await unblockUser('b.ob')
    respond(200, [{ username: 'bob' }])
    assert.deepEqual(await blockedUsers(), [{ username: 'bob' }])
    assert.deepEqual(calls.map(c => [c.method, c.url, c.body]), [
      ['POST', '/api/v1/blocks', { username: 'bob' }],
      ['DELETE', '/api/v1/blocks/b.ob', undefined],
      ['GET', '/api/v1/blocks', undefined],
    ])
  })
})

describe('delete account (S3)', () => {
  it('sends the password', async () => {
    respond(200, { success: true })
    await deleteAccount('secret')
    assert.deepEqual(calls, [{ url: '/api/v1/auth', method: 'DELETE', body: { password: 'secret' } }])
  })
  it('a wrong password is a 422 and keeps the session', async () => {
    respond(422, { error: 'Incorrect password' })
    await assert.rejects(() => deleteAccount('no'), (e) => e.status === 422)
    assert.equal(localStorage.getItem('sphir_token'), 'tok')
  })
})

describe('AI permission (S4)', () => {
  it('a preview does not use the AI unless it is allowed', async () => {
    respond(200, {})
    await previewUrl('https://x.com')
    await previewUrl('https://x.com', { ai: true })
    assert.deepEqual(calls.map(c => new URL(c.url, 'http://h').searchParams.get('ai')), ['false', null])
  })
  it('is unanswered at first, then remembered for that account only', () => {
    assert.equal(aiConsent(), null)
    setAiConsent(false)
    assert.equal(aiConsent(), false)
    setAiConsent(true)
    assert.equal(aiConsent(), true)
    localStorage.setItem('sphir_uid', 'other@x.com')
    assert.equal(aiConsent(), null)
    localStorage.setItem('sphir_uid', 'a@x.com')
    assert.equal(aiConsent(), true)
    clearAiConsent()
    assert.equal(aiConsent(), null)
  })
  it('treats a damaged value as unanswered', () => {
    localStorage.setItem('sphir_ai_consent', '{oops')
    assert.equal(aiConsent(), null)
    localStorage.setItem('sphir_ai_consent', '{"uid":"a@x.com","allowed":"yes"}')
    assert.equal(aiConsent(), null)
  })
  it('is forgotten on sign-out and kept when the same account signs in after an expired session', async () => {
    const { store } = await import('../src/store.js')
    const session = { token: 't2', uid: 'a@x.com' }
    setAiConsent(true)
    localStorage.removeItem('sphir_token')
    localStorage.removeItem('sphir_uid')
    store.login(session)
    assert.equal(aiConsent(), true)
    store.logout()
    store.login(session)
    assert.equal(aiConsent(), null)
  })
})

describe('completing a link card after "Allow" (S4)', () => {
  const page = { title: 'Page', description: 'Page text', price: '', type: 'article' }
  const ai = { ai: true, title: 'AI', description: 'AI text', price: '$5', type: 'product', content_kind: 'tool', suggested_collection_id: 2 }
  const base = { filled: page, kindTouched: false, ai, collections: [{ id: 1 }, { id: 2 }], types: ['article', 'product'], keepFolder: false }
  const form = (over) => ({ ...page, contentKind: '', folderId: '1', ...over })

  it('fills what the user did not change', () => {
    assert.deepEqual(mergeLinkAI({ ...base, current: form() }), {
      title: 'AI', description: 'AI text', price: '$5', type: 'product', contentKind: 'tool', folderId: '2',
    })
  })
  it('keeps what the user changed, also when cleared', () => {
    const current = form({ title: 'Mine', description: '', price: '9', type: 'recipe', contentKind: 'book', folderId: '1' })
    assert.deepEqual(mergeLinkAI({ ...base, current, kindTouched: true }), { ...current, folderId: '2' })
  })
  it('keeps text typed before the link, which the page did not fill', () => {
    const filled = { ...page, title: null }
    assert.equal(mergeLinkAI({ ...base, filled, current: form({ title: 'Typed' }) }).title, 'Typed')
  })
  it('keeps the collection when asked to, or when the suggestion is unknown', () => {
    assert.equal(mergeLinkAI({ ...base, current: form(), keepFolder: true }).folderId, '1')
    assert.equal(mergeLinkAI({ ...base, current: form(), ai: { ...ai, suggested_collection_id: 99 } }).folderId, '1')
  })
  it('changes nothing without an AI answer', () => {
    assert.deepEqual(mergeLinkAI({ ...base, current: form(), ai: { ...ai, ai: false } }), form())
    assert.deepEqual(mergeLinkAI({ ...base, current: form(), ai: null }), form())
  })
})

describe('texts (S5)', () => {
  it('has the same new keys in English and Spanish', () => {
    const mine = (d) => Object.keys(d).filter(k => /^(report|block|blocked|deleteAccount|aiConsent)\./.test(k)).sort()
    assert.ok(mine(en).length > 30)
    assert.deepEqual(mine(es), mine(en))
  })
})
