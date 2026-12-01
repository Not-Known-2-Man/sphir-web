import test from 'node:test'
import assert from 'node:assert/strict'
import { createLatest } from '../src/latestOnly.js'

function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function runLoad(latest, state, fn) {
  const req = latest.next()
  state.loading = true
  state.error = ''
  try {
    const data = await fn()
    if (!req.isCurrent()) return
    state.data = data
  } catch (e) {
    if (!req.isCurrent()) return
    state.error = e.message
  } finally {
    if (req.isCurrent()) state.loading = false
  }
}

test('single load resolves and rejects normally', async () => {
  const latest = createLatest()
  const state = { data: null, error: 'prev', loading: false }

  await runLoad(latest, state, async () => ({ id: 1 }))
  assert.deepEqual(state, { data: { id: 1 }, error: '', loading: false })

  await runLoad(latest, state, async () => {
    throw new Error('network error')
  })
  assert.deepEqual(state, { data: { id: 1 }, error: 'network error', loading: false })
})

test('overlapping loads: #2 resolves first, #1 rejects late -> keeps #2 data and no error', async () => {
  const latest = createLatest()
  const state = { data: null, error: '', loading: false }
  const d1 = deferred()
  const d2 = deferred()

  const p1 = runLoad(latest, state, () => d1.promise)
  const p2 = runLoad(latest, state, () => d2.promise)

  d2.resolve('fresh')
  await p2
  assert.deepEqual(state, { data: 'fresh', error: '', loading: false })

  d1.reject(new Error('stale error'))
  await p1
  assert.deepEqual(state, { data: 'fresh', error: '', loading: false })
})

test('overlapping loads: #2 resolves first, #1 resolves late -> does not overwrite #2', async () => {
  const latest = createLatest()
  const state = { data: null, error: '', loading: false }
  const d1 = deferred()
  const d2 = deferred()

  const p1 = runLoad(latest, state, () => d1.promise)
  const p2 = runLoad(latest, state, () => d2.promise)

  d2.resolve('second')
  await p2
  d1.resolve('first')
  await p1

  assert.deepEqual(state, { data: 'second', error: '', loading: false })
})

test('overlapping loads: #1 settles while #2 is pending -> loading stays true until #2 settles', async () => {
  const latest = createLatest()
  const state = { data: null, error: '', loading: false }
  const d1 = deferred()
  const d2 = deferred()

  const p1 = runLoad(latest, state, () => d1.promise)
  const p2 = runLoad(latest, state, () => d2.promise)

  d1.resolve('stale')
  await p1
  assert.equal(state.loading, true)
  assert.equal(state.data, null)

  d2.resolve('latest')
  await p2
  assert.deepEqual(state, { data: 'latest', error: '', loading: false })
})

test('invalidate() prevents an in-flight load from writing state', async () => {
  const latest = createLatest()
  const state = { data: null, error: '', loading: false }
  const d1 = deferred()

  const p1 = runLoad(latest, state, () => d1.promise)
  latest.invalidate()
  state.loading = false

  d1.reject(new Error('late error'))
  await p1

  assert.deepEqual(state, { data: null, error: '', loading: false })
})

test('isCurrent is false for every earlier token after next() or invalidate()', () => {
  const latest = createLatest()
  const a = latest.next()
  const b = latest.next()
  assert.equal(a.isCurrent(), false)
  assert.equal(b.isCurrent(), true)
  latest.invalidate()
  assert.equal(b.isCurrent(), false)
})

test('createLatest instances are independent', () => {
  const x = createLatest()
  const y = createLatest()
  const a = x.next()
  y.next()
  y.invalidate()
  assert.equal(a.isCurrent(), true)
})
