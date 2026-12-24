import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { authRedirect } from '../src/authGuard.js'

const signedOut = { isLoggedIn: false, isGuest: false }
const guest     = { isLoggedIn: true,  isGuest: true }
const member    = { isLoggedIn: true,  isGuest: false }

describe('authRedirect', () => {
  it('lets a guest open /login to sign in or sign up', () => {
    assert.equal(authRedirect({ path: '/login', meta: {} }, guest), undefined)
  })

  it('still sends a signed-in member away from /login', () => {
    assert.equal(authRedirect({ path: '/login', meta: {} }, member), '/')
  })

  it('still sends a signed-out visitor from a protected page to /login', () => {
    assert.equal(authRedirect({ path: '/', meta: { requiresAuth: true } }, signedOut), '/login')
  })

  it('lets a guest and a member open protected pages', () => {
    assert.equal(authRedirect({ path: '/settings', meta: { requiresAuth: true } }, guest), undefined)
    assert.equal(authRedirect({ path: '/settings', meta: { requiresAuth: true } }, member), undefined)
  })

  it('lets a signed-out visitor open /login', () => {
    assert.equal(authRedirect({ path: '/login', meta: {} }, signedOut), undefined)
  })
})

describe('followers routes require login (S2, S5, S6)', () => {
  let router
  const saved = {}
  const keys = ['localStorage', 'window', 'document', 'location', 'history']

  before(async () => {
    for (const k of keys) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k)
    const fakeHistory = { state: { current: '/' }, length: 1, replaceState: () => {}, pushState: () => {}, go: () => {} }
    const fakeLocation = { protocol: 'http:', host: 'localhost', pathname: '/', search: '', hash: '' }
    globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
    globalThis.document = {
      documentElement: { lang: 'en' },
      visibilityState: 'visible',
      querySelector: () => null,
      createElement: () => ({ content: {}, style: {} }),
      createTextNode: () => ({}),
      createComment: () => ({}),
      addEventListener: () => {},
      removeEventListener: () => {},
    }
    globalThis.location = fakeLocation
    globalThis.history = fakeHistory
    globalThis.window = {
      history: fakeHistory,
      location: fakeLocation,
      addEventListener: () => {},
      removeEventListener: () => {},
    }
    router = (await import('../src/router.js')).default
  })

  after(() => {
    for (const k of keys) {
      if (saved[k]) Object.defineProperty(globalThis, k, saved[k])
      else delete globalThis[k]
    }
  })

  const cases = [
    { pattern: '/people', sample: '/people', params: {} },
    { pattern: '/u/:username', sample: '/u/alice', params: { username: 'alice' } },
    { pattern: '/u/:username/c/:id', sample: '/u/alice/c/42', params: { username: 'alice', id: '42' } },
    { pattern: '/inbox', sample: '/inbox', params: {} },
  ]

  for (const { pattern, sample, params } of cases) {
    it(`${pattern} exists with requiresAuth and redirects signed-out visitors to /login`, () => {
      const record = router.getRoutes().find(r => r.path === pattern)
      assert.ok(record, `missing route ${pattern}`)
      assert.equal(record.meta?.requiresAuth, true)

      const resolved = router.resolve(sample)
      assert.equal(resolved.matched[0]?.path, pattern)
      for (const [k, v] of Object.entries(params)) {
        assert.equal(resolved.params[k], v)
      }
      assert.equal(authRedirect(resolved, signedOut), '/login')
      assert.equal(authRedirect(resolved, member), undefined)
    })
  }
})

describe('public legal routes (S4)', () => {
  let router
  const saved = {}
  const keys = ['localStorage', 'window', 'document', 'location', 'history']

  before(async () => {
    for (const k of keys) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k)
    const fakeHistory = { state: { current: '/' }, length: 1, replaceState: () => {}, pushState: () => {}, go: () => {} }
    const fakeLocation = { protocol: 'http:', host: 'localhost', pathname: '/', search: '', hash: '' }
    globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
    globalThis.document = {
      documentElement: { lang: 'en' },
      visibilityState: 'visible',
      querySelector: () => null,
      createElement: () => ({ content: {}, style: {} }),
      createTextNode: () => ({}),
      createComment: () => ({}),
      addEventListener: () => {},
      removeEventListener: () => {},
    }
    globalThis.location = fakeLocation
    globalThis.history = fakeHistory
    globalThis.window = {
      history: fakeHistory,
      location: fakeLocation,
      addEventListener: () => {},
      removeEventListener: () => {},
    }
    router = (await import('../src/router.js')).default
  })

  after(() => {
    for (const k of keys) {
      if (saved[k]) Object.defineProperty(globalThis, k, saved[k])
      else delete globalThis[k]
    }
  })

  for (const path of ['/privacy', '/support', '/terms']) {
    it(`${path} resolves as a public route for signed-out, guest, and member sessions`, () => {
      const record = router.getRoutes().find(r => r.path === path)
      assert.ok(record, `missing route ${path}`)
      assert.ok(!record.meta?.requiresAuth, `${path} must not require auth`)

      const resolved = router.resolve(path)
      assert.equal(resolved.matched[0]?.path, path)
      for (const session of [signedOut, guest, member]) {
        assert.equal(authRedirect(resolved, session), undefined)
      }
    })
  }

  it('still redirects unknown paths to /', () => {
    const resolved = router.resolve('/not-a-real-page')
    assert.equal(resolved.matched[0]?.path, '/:pathMatch(.*)*')
    assert.equal(resolved.matched[0]?.redirect, '/')
  })
})
