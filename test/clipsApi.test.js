import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { fetchClips } from '../src/api.js'

const globalKeys = ['fetch', 'localStorage', 'window']
let saved = {}

function createStorage(initial = {}) {
  const store = new Map(Object.entries(initial))
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
    removeItem: (k) => { store.delete(k) },
  }
}

function makeResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === null ? '' : JSON.stringify(body)),
    json: async () => body ?? {},
  }
}

beforeEach(() => {
  saved = {}
  for (const k of globalKeys) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k)
  globalThis.localStorage = createStorage({ sphir_token: 'tok', sphir_uid: 'u@example.com', sphir_client: 'cli' })
  globalThis.window = { location: { href: '/clips' } }
})

afterEach(() => {
  for (const k of globalKeys) {
    if (saved[k]) Object.defineProperty(globalThis, k, saved[k])
    else delete globalThis[k]
  }
})

describe('fetchClips', () => {
  it('GETs /api/v1/clips with the session headers and returns the clips', async () => {
    const clips = [{ id: 7, title: 'A', clip_expires_at: '2026-12-30T00:00:00.000Z' }]
    let call
    globalThis.fetch = async (url, init) => { call = { url, init }; return makeResponse(200, clips) }

    const result = await fetchClips()

    assert.deepEqual(result, clips)
    assert.equal(call.url, '/api/v1/clips')
    assert.equal(call.init.method, 'GET')
    assert.equal(call.init.headers.Authorization, 'Bearer tok')
    assert.equal(call.init.headers.uid, 'u@example.com')
  })

  it('returns [] when the body is not an array', async () => {
    globalThis.fetch = async () => makeResponse(200, null)
    assert.deepEqual(await fetchClips(), [])
  })

  it('throws the API error on failure', async () => {
    globalThis.fetch = async () => makeResponse(500, { error: 'Server error' })
    await assert.rejects(() => fetchClips(), (err) => {
      assert.equal(err.message, 'Server error')
      assert.equal(err.status, 500)
      return true
    })
  })
})
