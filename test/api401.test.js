import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { me, signIn } from '../src/api.js'
import { t } from '../src/i18n.js'

const globalKeys = ['fetch', 'localStorage', 'window']
let savedGlobals = {}

function createStorage(initial = {}) {
  const store = new Map(Object.entries(initial))
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
    removeItem: (k) => { store.delete(k) },
  }
}

function makeResponse(status, body = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === null ? '' : JSON.stringify(body)),
    json: async () => body ?? {},
  }
}

beforeEach(() => {
  savedGlobals = {}
  for (const k of globalKeys) {
    savedGlobals[k] = Object.getOwnPropertyDescriptor(globalThis, k)
  }
})

afterEach(() => {
  for (const k of globalKeys) {
    if (savedGlobals[k]) Object.defineProperty(globalThis, k, savedGlobals[k])
    else delete globalThis[k]
  }
})

describe('req() 401 stale-token handling', () => {
  it('(a) clears session, redirects, and throws when stored token matches sent token', async () => {
    const storage = createStorage({
      sphir_token: 'old-tok',
      sphir_uid: 'old@example.com',
      sphir_client: 'old-cli',
    })
    const location = { href: '/dashboard' }
    globalThis.localStorage = storage
    globalThis.window = { location }
    globalThis.fetch = async () => makeResponse(401, { error: 'Unauthorized' })

    await assert.rejects(() => me(), (err) => {
      assert.ok(err instanceof Error)
      assert.equal(err.message, t('api.sessionExpired'))
      return true
    })

    assert.equal(storage.getItem('sphir_token'), null)
    assert.equal(storage.getItem('sphir_uid'), null)
    assert.equal(storage.getItem('sphir_client'), null)
    assert.equal(location.href, '/login?reason=session_expired')
  })

  it('(b) preserves new session and does not redirect when token changed before 401 resolves, while still throwing', async () => {
    const storage = createStorage({
      sphir_token: 'old-tok',
      sphir_uid: 'old@example.com',
      sphir_client: 'old-cli',
    })
    const location = { href: '/dashboard' }
    globalThis.localStorage = storage
    globalThis.window = { location }
    globalThis.fetch = async (_url, init) => {
      assert.equal(init.headers.Authorization, 'Bearer old-tok')
      // Simulate user signing into a new session while this request is in flight
      storage.setItem('sphir_token', 'new-tok')
      storage.setItem('sphir_uid', 'new@example.com')
      storage.setItem('sphir_client', 'new-cli')
      return makeResponse(401, { error: 'Unauthorized' })
    }

    await assert.rejects(() => me(), (err) => {
      assert.ok(err instanceof Error)
      assert.equal(err.message, t('api.sessionExpired'))
      return true
    })

    assert.equal(storage.getItem('sphir_token'), 'new-tok')
    assert.equal(storage.getItem('sphir_uid'), 'new@example.com')
    assert.equal(storage.getItem('sphir_client'), 'new-cli')
    assert.equal(location.href, '/dashboard')
  })

  it('(c) redirects and clears session when no token was present at send time and still none on 401', async () => {
    const storage = createStorage()
    const location = { href: '/dashboard' }
    globalThis.localStorage = storage
    globalThis.window = { location }
    globalThis.fetch = async () => makeResponse(401, { error: 'Unauthorized' })

    await assert.rejects(() => me(), (err) => {
      assert.ok(err instanceof Error)
      assert.equal(err.message, t('api.sessionExpired'))
      return true
    })

    assert.equal(storage.getItem('sphir_token'), null)
    assert.equal(location.href, '/login?reason=session_expired')
  })

  it('preserves newly written token when request was sent with no token and 401 resolves after sign-in', async () => {
    const storage = createStorage()
    const location = { href: '/dashboard' }
    globalThis.localStorage = storage
    globalThis.window = { location }
    globalThis.fetch = async () => {
      storage.setItem('sphir_token', 'new-tok')
      storage.setItem('sphir_uid', 'new@example.com')
      storage.setItem('sphir_client', 'new-cli')
      return makeResponse(401, { error: 'Unauthorized' })
    }

    await assert.rejects(() => me(), (err) => {
      assert.ok(err instanceof Error)
      assert.equal(err.message, t('api.sessionExpired'))
      return true
    })

    assert.equal(storage.getItem('sphir_token'), 'new-tok')
    assert.equal(storage.getItem('sphir_uid'), 'new@example.com')
    assert.equal(storage.getItem('sphir_client'), 'new-cli')
    assert.equal(location.href, '/dashboard')
  })

  it('leaves non-authed 401 and non-401 responses unchanged', async () => {
    const storage = createStorage({
      sphir_token: 'tok',
      sphir_uid: 'u@example.com',
      sphir_client: 'cli',
    })
    const location = { href: '/login' }
    globalThis.localStorage = storage
    globalThis.window = { location }
    globalThis.fetch = async () => makeResponse(401, { error: 'Invalid credentials' })

    await assert.rejects(() => signIn('u@example.com', 'bad'), (err) => {
      assert.equal(err.message, 'Invalid credentials')
      assert.equal(err.status, 401)
      return true
    })

    assert.equal(storage.getItem('sphir_token'), 'tok')
    assert.equal(location.href, '/login')

    globalThis.fetch = async () => makeResponse(500, { error: 'Server error' })
    await assert.rejects(() => me(), (err) => {
      assert.equal(err.message, 'Server error')
      assert.equal(err.status, 500)
      return true
    })

    assert.equal(storage.getItem('sphir_token'), 'tok')
    assert.equal(location.href, '/login')
  })
})
