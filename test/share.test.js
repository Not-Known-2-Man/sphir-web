// Public share link (odd/tasks/public-share-link.md S1, S3, S6, S7).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { shareUrl, makePublicNotice, safeLink, copyText } from '../src/share.js'
import { authRedirect } from '../src/authGuard.js'
import en from '../src/locales/en.js'
import es from '../src/locales/es.js'

describe('shareUrl (S1)', () => {
  it('builds <origin>/s/<token>', () => {
    assert.equal(shareUrl('https://sphir-web.onrender.com', 'abc_DEF-123'), 'https://sphir-web.onrender.com/s/abc_DEF-123')
    assert.equal(shareUrl('http://localhost:5173/', 'tok'), 'http://localhost:5173/s/tok')
  })
})

describe('makePublicNotice (S3)', () => {
  it('a private collection is made public', () => {
    assert.deepEqual(makePublicNotice('collection', { visible: false, collection: null }), { key: 'share.privateCollection', params: {} })
  })
  it('a card whose collections are all private names the collection that opens', () => {
    assert.deepEqual(
      makePublicNotice('card', { visible: false, collection: { id: 4, name: 'Reading' } }),
      { key: 'share.privateCardOpensCollection', params: { name: 'Reading' } })
  })
  it('a locked card already in a public collection is only unlocked', () => {
    assert.deepEqual(makePublicNotice('card', { visible: false, collection: null }), { key: 'share.privateCard', params: {} })
  })
})

describe('safeLink (S6)', () => {
  it('keeps http(s) links and adds https to bare hosts', () => {
    assert.equal(safeLink('https://example.com/a'), 'https://example.com/a')
    assert.equal(safeLink('http://example.com'), 'http://example.com/')
    assert.equal(safeLink('example.com/x'), 'https://example.com/x')
  })
  it('drops anything that is not a web link', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,hi', '', null, undefined, 'https://']) {
      assert.equal(safeLink(bad), '')
    }
  })
})

describe('copyText (S7)', () => {
  it('reports true when the clipboard accepts the text', async () => {
    let written = ''
    assert.equal(await copyText('hello', { writeText: async (s) => { written = s } }), true)
    assert.equal(written, 'hello')
  })
  it('reports false when the clipboard refuses or is missing', async () => {
    assert.equal(await copyText('x', { writeText: async () => { throw new Error('denied') } }), false)
    assert.equal(await copyText('x', undefined), false)
  })
})

describe('public page route (S6)', () => {
  const route = { path: '/s/abc', meta: {} }
  it('opens for signed-out visitors, guests and members alike', () => {
    for (const session of [{ isLoggedIn: false, isGuest: false }, { isLoggedIn: true, isGuest: true }, { isLoggedIn: true, isGuest: false }]) {
      assert.equal(authRedirect(route, session), undefined)
    }
  })
})

describe('share strings (S3, S6, S7)', () => {
  it('every share.* and publicShare.* key exists in English and Spanish', () => {
    const keys = (dict) => Object.keys(dict).filter(k => k.startsWith('share.') || k.startsWith('publicShare.')).sort()
    assert.ok(keys(en).length >= 10)
    assert.deepEqual(keys(es), keys(en))
  })
  it('uses the agreed English wording', () => {
    assert.equal(en['share.makePublic'], 'Make public and copy link')
    assert.equal(en['share.copied'], 'Link copied')
    assert.equal(en['publicShare.sharedBy'], 'Shared by {name}')
    assert.equal(en['publicShare.join'], 'Join Sphir')
  })
})
