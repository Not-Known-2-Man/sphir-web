import { describe, it } from 'node:test'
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
