// Followers & @username helpers, API wrappers, and i18n copy (S1-S7).
import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeUsername,
  followButtonState,
  appendProfilePage,
  formatUserIdentity,
} from '../src/follow.js'
import {
  me,
  setUsername,
  searchUsers,
  follow,
  unfollow,
  followRequests,
  approveFollow,
  rejectFollow,
  followers,
  following,
  removeFollower,
  userProfile,
  userCollection,
} from '../src/api.js'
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

describe('normalizeUsername (S1, S2)', () => {
  it('accepts valid lowercase, digits, underscore, and dot', () => {
    assert.equal(normalizeUsername('alice'), 'alice')
    assert.equal(normalizeUsername('a_b.1'), 'a_b.1')
    assert.equal(normalizeUsername('abc'), 'abc')
    assert.equal(normalizeUsername('a'.repeat(30)), 'a'.repeat(30))
  })

  it('strips one leading @ and lowercases', () => {
    assert.equal(normalizeUsername('@Alice_1'), 'alice_1')
    assert.equal(normalizeUsername('Alice.Bob'), 'alice.bob')
    assert.equal(normalizeUsername('@abc'), 'abc')
    assert.equal(normalizeUsername('@' + 'A'.repeat(30)), 'a'.repeat(30))
  })

  it('returns null when shorter than 3 or longer than 30 characters', () => {
    assert.equal(normalizeUsername(''), null)
    assert.equal(normalizeUsername('@'), null)
    assert.equal(normalizeUsername('ab'), null)
    assert.equal(normalizeUsername('@ab'), null)
    assert.equal(normalizeUsername('a'.repeat(31)), null)
    assert.equal(normalizeUsername('@' + 'a'.repeat(31)), null)
  })

  it('returns null for spaces, dashes, emojis, extra @, or non-strings', () => {
    for (const bad of ['alice bob', ' alice', 'alice ', 'alice-1', '@a-b', 'alice😀', '@@alice', 'a@b', null, undefined, 123]) {
      assert.equal(normalizeUsername(bad), null)
    }
  })
})

describe('followButtonState (S3, S4, S5)', () => {
  it('maps each follow_status to the expected button state', () => {
    assert.equal(followButtonState('none'), 'follow')
    assert.equal(followButtonState('pending'), 'requested')
    assert.equal(followButtonState('approved'), 'following')
    assert.equal(followButtonState('self'), 'self')
    assert.equal(followButtonState(undefined), 'follow')
  })
})

describe('followers API wrappers (S1-S6)', () => {
  it('me sends GET /api/v1/users/me (S1)', async () => {
    const calls = mockEnv({ username: null, display_name: 'Alice' }, 200)
    const res = await me()
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/users/me')
    assert.equal(calls[0].init.headers.Authorization, 'Bearer tok')
    assert.deepEqual(res, { username: null, display_name: 'Alice' })
  })

  it('setUsername sends PUT /api/v1/users/me/username with body and surfaces server errors (S1)', async () => {
    const calls = mockEnv({ username: 'alice_1' }, 200)
    const res = await setUsername('alice_1')
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'PUT')
    assert.equal(calls[0].url, '/api/v1/users/me/username')
    assert.deepEqual(JSON.parse(calls[0].init.body), { username: 'alice_1' })
    assert.deepEqual(res, { username: 'alice_1' })

    mockEnv({ error: 'Username already taken' }, 409)
    await assert.rejects(() => setUsername('alice_1'), { message: 'Username already taken' })
  })

  it('searchUsers sends GET /api/v1/users/search?q= (S2)', async () => {
    const calls = mockEnv([{ username: 'alice', display_name: 'Alice' }], 200)
    const res = await searchUsers('ali')
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/users/search?q=ali')
    assert.deepEqual(res, [{ username: 'alice', display_name: 'Alice' }])

    const atCalls = mockEnv([], 200)
    await searchUsers('@ali')
    assert.ok(atCalls[0].url.startsWith('/api/v1/users/search?'))
    assert.equal(new URL(atCalls[0].url, 'http://localhost').searchParams.get('q'), '@ali')
  })

  it('follow sends POST /api/v1/follows with username (S3)', async () => {
    const payload = { username: 'alice', display_name: 'Alice', status: 'pending', created_at: '2026-01-01T00:00:00Z' }
    const calls = mockEnv(payload, 201)
    const res = await follow('alice')
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'POST')
    assert.equal(calls[0].url, '/api/v1/follows')
    assert.deepEqual(JSON.parse(calls[0].init.body), { username: 'alice' })
    assert.deepEqual(res, payload)
  })

  it('unfollow sends DELETE /api/v1/follows/:username with encoded username (S3, S4)', async () => {
    const calls = mockEnv(null, 204)
    const res = await unfollow('alice')
    assert.equal(calls[0].init.method, 'DELETE')
    assert.equal(calls[0].url, '/api/v1/follows/alice')
    assert.equal(res, null)

    const encCalls = mockEnv(null, 204)
    await unfollow('a/b?c')
    assert.equal(encCalls[0].url, '/api/v1/follows/a%2Fb%3Fc')
  })

  it('followRequests sends GET /api/v1/follows/requests (S6)', async () => {
    const payload = [{ username: 'bob', display_name: 'Bob', created_at: '2026-01-01T00:00:00Z' }]
    const calls = mockEnv(payload, 200)
    const res = await followRequests()
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/follows/requests')
    assert.deepEqual(res, payload)
  })

  it('approveFollow sends POST /api/v1/follows/requests/:username/approve with encoded username (S3, S6)', async () => {
    const calls = mockEnv({ username: 'bob', status: 'approved' }, 200)
    const res = await approveFollow('bob')
    assert.equal(calls[0].init.method, 'POST')
    assert.equal(calls[0].url, '/api/v1/follows/requests/bob/approve')
    assert.deepEqual(res, { username: 'bob', status: 'approved' })

    const encCalls = mockEnv({ status: 'approved' }, 200)
    await approveFollow('a/b?c')
    assert.equal(encCalls[0].url, '/api/v1/follows/requests/a%2Fb%3Fc/approve')
  })

  it('rejectFollow sends POST /api/v1/follows/requests/:username/reject with encoded username (S3, S6)', async () => {
    const calls = mockEnv(null, 204)
    const res = await rejectFollow('bob')
    assert.equal(calls[0].init.method, 'POST')
    assert.equal(calls[0].url, '/api/v1/follows/requests/bob/reject')
    assert.equal(res, null)

    const encCalls = mockEnv(null, 204)
    await rejectFollow('a/b?c')
    assert.equal(encCalls[0].url, '/api/v1/follows/requests/a%2Fb%3Fc/reject')
  })

  it('followers sends GET /api/v1/followers (S4)', async () => {
    const payload = [{ username: 'bob', display_name: 'Bob' }]
    const calls = mockEnv(payload, 200)
    const res = await followers()
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/followers')
    assert.deepEqual(res, payload)
  })

  it('following sends GET /api/v1/following (S4)', async () => {
    const payload = [{ username: 'alice', display_name: 'Alice', status: 'approved' }]
    const calls = mockEnv(payload, 200)
    const res = await following()
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/following')
    assert.deepEqual(res, payload)
  })

  it('removeFollower sends DELETE /api/v1/followers/:username with encoded username (S4)', async () => {
    const calls = mockEnv(null, 204)
    const res = await removeFollower('bob')
    assert.equal(calls[0].init.method, 'DELETE')
    assert.equal(calls[0].url, '/api/v1/followers/bob')
    assert.equal(res, null)

    const encCalls = mockEnv(null, 204)
    await removeFollower('a/b?c')
    assert.equal(encCalls[0].url, '/api/v1/followers/a%2Fb%3Fc')
  })

  it('userProfile sends GET /api/v1/users/:username/profile with encoded username (S5)', async () => {
    const payload = {
      username: 'alice',
      display_name: 'Alice',
      follow_status: 'approved',
      followers_count: 1,
      following_count: 2,
      collections: [{ id: 10, name: 'Reads', privacy: 'connections', card_count: 3 }],
    }
    const calls = mockEnv(payload, 200)
    const res = await userProfile('alice')
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/users/alice/profile')
    assert.deepEqual(res, payload)

    const encCalls = mockEnv(payload, 200)
    await userProfile('a/b?c')
    assert.equal(encCalls[0].url, '/api/v1/users/a%2Fb%3Fc/profile')
  })

  it('userCollection sends GET /api/v1/users/:username/collections/:id with encoded params (S5)', async () => {
    const payload = { collection: { id: 42, name: 'Reads', privacy: 'connections' }, cards: [] }
    const calls = mockEnv(payload, 200)
    const res = await userCollection('alice', 42)
    assert.equal(calls[0].init.method, 'GET')
    assert.equal(calls[0].url, '/api/v1/users/alice/collections/42')
    assert.deepEqual(res, payload)

    const encCalls = mockEnv(payload, 200)
    await userCollection('a/b?c', '9/1')
    assert.equal(encCalls[0].url, '/api/v1/users/a%2Fb%3Fc/collections/9%2F1')
  })
})

describe('followers i18n privacy copy (S7)', () => {
  it('updates privacy.connectionsOption to mean approved followers in en and es', () => {
    assert.equal(en['privacy.connectionsOption'], 'Connections — approved followers')
    assert.equal(es['privacy.connectionsOption'], 'Conexiones — seguidores aprobados')
  })
})

describe('profile pagination (S9)', () => {
  it('userProfile sends optional offset and limit query params when provided', async () => {
    const payload = {
      username: 'alice',
      display_name: 'Alice',
      follow_status: 'approved',
      followers_count: 1,
      following_count: 2,
      collections: [{ id: 20, name: 'More', privacy: 'public', card_count: 1 }],
      next_offset: null,
    }
    const calls = mockEnv(payload, 200)
    await userProfile('alice', { offset: 50 })
    assert.equal(calls[0].url, '/api/v1/users/alice/profile?offset=50')

    const bothCalls = mockEnv(payload, 200)
    await userProfile('alice', { offset: 50, limit: 25 })
    const params = new URL(bothCalls[0].url, 'http://localhost').searchParams
    assert.equal(params.get('offset'), '50')
    assert.equal(params.get('limit'), '25')
  })

  it('appendProfilePage appends collections and stops when next_offset is null', () => {
    const page1 = {
      username: 'alice',
      display_name: 'Alice',
      follow_status: 'approved',
      followers_count: 1,
      following_count: 2,
      collections: [{ id: 1, name: 'One', privacy: 'public', card_count: 2 }],
      next_offset: 1,
    }
    const page2 = {
      ...page1,
      collections: [{ id: 2, name: 'Two', privacy: 'connections', card_count: 4 }],
      next_offset: null,
    }

    const merged = appendProfilePage(page1, page2)
    assert.deepEqual(
      merged.collections.map((c) => c.id),
      [1, 2],
    )
    assert.equal(merged.next_offset, null)
  })

  it('has Load more / Cargar más copy in en and es', () => {
    assert.equal(en['profile.loadMore'], 'Load more')
    assert.equal(es['profile.loadMore'], 'Cargar más')
  })
})

describe('formatUserIdentity (S10)', () => {
  it('shows display_name as title and @username as handle when display_name is present', () => {
    assert.deepEqual(formatUserIdentity({ username: 'alice', display_name: 'Alice' }), {
      title: 'Alice',
      handle: '@alice',
    })
  })

  it('shows @username once as title with no handle when display_name is empty or missing', () => {
    assert.deepEqual(formatUserIdentity({ username: 'alice', display_name: '' }), {
      title: '@alice',
      handle: null,
    })
    assert.deepEqual(formatUserIdentity({ username: 'alice', display_name: '   ' }), {
      title: '@alice',
      handle: null,
    })
    assert.deepEqual(formatUserIdentity({ username: 'alice', display_name: null }), {
      title: '@alice',
      handle: null,
    })
    assert.deepEqual(formatUserIdentity({ username: 'alice' }), {
      title: '@alice',
      handle: null,
    })
  })
})
