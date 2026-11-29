// Related cards and collections (S3, S4, S5).
import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { fetchRelated, addRelated, removeRelated } from '../src/api.js'
import { filterRelatedCandidates } from '../src/related.js'
import en from '../src/locales/en.js'
import es from '../src/locales/es.js'

const origFetch = globalThis.fetch
const origStorage = globalThis.localStorage

function mockEnv(responseBody, status = 200) {
  const calls = []
  globalThis.localStorage = {
    getItem: (k) => ({ sphir_token: 'tok', sphir_uid: 'u@x.com', sphir_client: 'cli' })[k] ?? null,
    removeItem: () => {},
  }
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init })
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => (responseBody === null ? '' : JSON.stringify(responseBody)),
      json: async () => responseBody ?? {},
    }
  }
  return calls
}

afterEach(() => {
  globalThis.fetch = origFetch
  globalThis.localStorage = origStorage
})

describe('related API helpers (S3, S4)', () => {
  it('fetchRelated sends GET /api/v1/related with kind and id', async () => {
    const calls = mockEnv({ related: [{ kind: 'card', id: 2, title: 'B' }] }, 200)
    const res = await fetchRelated('card', 1)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/related?kind=card&id=1')
    assert.equal(calls[0].init.headers.Authorization, 'Bearer tok')
    assert.deepEqual(res, [{ kind: 'card', id: 2, title: 'B' }])
  })

  it('addRelated sends POST /api/v1/related with card_id, target_kind, target_id', async () => {
    const calls = mockEnv({ link: { id: 9 } }, 201)
    const res = await addRelated(1, 'collection', 5)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'POST')
    assert.equal(calls[0].url, '/api/v1/related')
    assert.deepEqual(JSON.parse(calls[0].init.body), {
      card_id: 1,
      target_kind: 'collection',
      target_id: 5,
    })
    assert.deepEqual(res, { link: { id: 9 } })
  })

  it('removeRelated sends DELETE /api/v1/related with card_id, target_kind, target_id', async () => {
    const calls = mockEnv(null, 204)
    const res = await removeRelated(1, 'card', 2)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'DELETE')
    assert.equal(calls[0].url, '/api/v1/related')
    assert.deepEqual(JSON.parse(calls[0].init.body), {
      card_id: 1,
      target_kind: 'card',
      target_id: 2,
    })
    assert.equal(res, null)
  })
})

describe('filterRelatedCandidates (S3)', () => {
  const cards = [
    { id: 1, title: 'Self Card' },
    { id: 2, title: 'Already Linked Card' },
    { id: 3, title: 'Espresso Guide' },
    { id: 4, title: 'Matcha Recipe' },
  ]
  const collections = [
    { id: 10, name: 'Already Linked Col' },
    { id: 11, name: 'Coffee Spots' },
  ]
  const related = [
    { kind: 'card', id: 2, title: 'Already Linked Card' },
    { kind: 'collection', id: 10, title: 'Already Linked Col' },
  ]

  it('excludes self and already-linked cards and collections', () => {
    const res = filterRelatedCandidates({ cardId: 1, cards, collections, related })
    assert.deepEqual(res.cards.map(c => c.id), [3, 4])
    assert.deepEqual(res.collections.map(c => c.id), [11])
  })

  it('filters remaining candidates by search query (case-insensitive)', () => {
    const res = filterRelatedCandidates({ cardId: '1', cards, collections, related, query: 'coffee' })
    assert.deepEqual(res.cards.map(c => c.id), [])
    assert.deepEqual(res.collections.map(c => c.id), [11])

    const res2 = filterRelatedCandidates({ cardId: 1, cards, collections, related, query: 'ESPRESSO' })
    assert.deepEqual(res2.cards.map(c => c.id), [3])
    assert.deepEqual(res2.collections.map(c => c.id), [])
  })
})

describe('related strings (S5)', () => {
  it('every related.* key exists in English and Spanish', () => {
    const keys = (dict) => Object.keys(dict).filter(k => k.startsWith('related.')).sort()
    assert.ok(keys(en).length >= 6)
    assert.deepEqual(keys(es), keys(en))
  })
})
