import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CLIP_LIFETIME_DAYS, clipWarningLevel, daysLeft, promoteClip } from '../src/clips.js'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-03T12:00:00.000Z')
// A clip whose expiry is `ms` milliseconds after NOW.
const clipIn = (ms) => ({ id: 1, clip_expires_at: new Date(NOW + ms).toISOString() })

describe('clip lifetime', () => {
  it('is 30 days', () => {
    assert.equal(CLIP_LIFETIME_DAYS, 30)
  })
})

describe('clipWarningLevel (S3: 80% and 95% of a 30-day lifetime)', () => {
  it('a fresh clip has no warning', () => {
    assert.equal(clipWarningLevel(clipIn(30 * DAY), NOW), 'none')
  })

  it('just under 80% elapsed (6 days + 1 ms left) has no warning', () => {
    assert.equal(clipWarningLevel(clipIn(6 * DAY + 1), NOW), 'none')
  })

  it('exactly 80% elapsed (6 days left) is a warning', () => {
    assert.equal(clipWarningLevel(clipIn(6 * DAY), NOW), 'warning')
  })

  it('just under 95% elapsed (1.5 days + 1 ms left) is still a warning', () => {
    assert.equal(clipWarningLevel(clipIn(1.5 * DAY + 1), NOW), 'warning')
  })

  it('exactly 95% elapsed (1.5 days left) is urgent', () => {
    assert.equal(clipWarningLevel(clipIn(1.5 * DAY), NOW), 'urgent')
  })

  it('an already expired clip is urgent', () => {
    assert.equal(clipWarningLevel(clipIn(-DAY), NOW), 'urgent')
  })

  it('a regular card (clip_expires_at null) or a bad date has no warning', () => {
    assert.equal(clipWarningLevel({ id: 2, clip_expires_at: null }, NOW), 'none')
    assert.equal(clipWarningLevel({ id: 3, clip_expires_at: 'nope' }, NOW), 'none')
  })

  it('accepts a Date for now', () => {
    assert.equal(clipWarningLevel(clipIn(DAY), new Date(NOW)), 'urgent')
  })
})

describe('daysLeft', () => {
  it('rounds partial days up', () => {
    assert.equal(daysLeft(clipIn(30 * DAY), NOW), 30)
    assert.equal(daysLeft(clipIn(6 * DAY), NOW), 6)
    assert.equal(daysLeft(clipIn(5 * DAY + 1), NOW), 6)
    assert.equal(daysLeft(clipIn(1.5 * DAY), NOW), 2)
    assert.equal(daysLeft(clipIn(1), NOW), 1)
  })

  it('is 0 once expired', () => {
    assert.equal(daysLeft(clipIn(0), NOW), 0)
    assert.equal(daysLeft(clipIn(-3 * DAY), NOW), 0)
  })

  it('is null without a valid clip_expires_at', () => {
    assert.equal(daysLeft({ clip_expires_at: null }, NOW), null)
    assert.equal(daysLeft({ clip_expires_at: 'nope' }, NOW), null)
  })
})

describe('sunsetLabel, clipSite (display)', () => {
  it('names the days left and the date', async () => {
    const { setLocale } = await import('../src/i18n.js')
    setLocale('en')
    const { sunsetLabel } = await import('../src/clips.js')
    assert.match(sunsetLabel(clipIn(5 * DAY), NOW), /^Deletes in 5 days · /)
    assert.match(sunsetLabel(clipIn(DAY), NOW), /^Deletes in 1 day · /)
    assert.match(sunsetLabel(clipIn(-DAY), NOW), /^Deletes today · /)
    assert.equal(sunsetLabel({ clip_expires_at: null }, NOW), '')
  })

  it('uses the site name, else the link host', async () => {
    const { clipSite } = await import('../src/clips.js')
    assert.equal(clipSite({ site: 'The Verge', website: 'https://www.theverge.com/x' }), 'The Verge')
    assert.equal(clipSite({ site: '', website: 'https://www.theverge.com/x' }), 'theverge.com')
    assert.equal(clipSite({ website: 'example.org/a' }), 'example.org')
    assert.equal(clipSite({}), '')
  })
})

// L8: the web "+ Card" defaults to My clips; a picked collection makes a True Card.
import { MY_CLIPS, destinationPayload } from '../src/clips.js'

describe('destinationPayload (+ Card destination)', () => {
  it('My clips creates a clip with no collection', () => {
    assert.deepEqual(destinationPayload(MY_CLIPS), { clip: true })
  })
  it('a collection id saves a regular card in it', () => {
    assert.deepEqual(destinationPayload('12'), { folder_id: '12' })
  })
  it('nothing picked sends no destination (the API falls back to Unfiled Cards)', () => {
    assert.deepEqual(destinationPayload(''), {})
  })
})

describe('promoteClip (Save to collection(s) from the clip editor)', () => {
  const clip = { id: 7, title: 'Coral reef', description: 'Old text', clip_expires_at: '2026-12-30T00:00:00.000Z' }

  function fakeApi() {
    const calls = []
    return {
      calls,
      updateCard: async (id, body) => { calls.push(['updateCard', id, body]) },
      setCardFolders: async (id, ids) => { calls.push(['setCardFolders', id, ids]) },
    }
  }

  it('saves the edits first, then files the clip in the picked collections', async () => {
    const api = fakeApi()
    await promoteClip(api, clip, { title: ' Coral reef wonders ', description: 'Old text' }, ['3', '9'])
    assert.deepEqual(api.calls, [
      ['updateCard', 7, { title: 'Coral reef wonders' }],
      ['setCardFolders', 7, ['3', '9']],
    ])
  })

  it('skips the edit request when nothing changed', async () => {
    const api = fakeApi()
    await promoteClip(api, clip, { title: 'Coral reef', description: 'Old text' }, ['3'])
    assert.deepEqual(api.calls, [['setCardFolders', 7, ['3']]])
  })

  it('refuses without a collection and sends nothing', async () => {
    const api = fakeApi()
    await assert.rejects(() => promoteClip(api, clip, { title: 'X', description: '' }, []))
    assert.deepEqual(api.calls, [])
  })

  it('refuses an empty title and sends nothing', async () => {
    const api = fakeApi()
    await assert.rejects(() => promoteClip(api, clip, { title: '  ', description: '' }, ['3']))
    assert.deepEqual(api.calls, [])
  })

  it('does not file the clip when saving the edits fails', async () => {
    const api = fakeApi()
    api.updateCard = async () => { throw new Error('boom') }
    await assert.rejects(() => promoteClip(api, clip, { title: 'New', description: '' }, ['3']), /boom/)
    assert.deepEqual(api.calls, [])
  })
})
