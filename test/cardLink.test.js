// Card text must never be sent to the favicon service or opened as a link.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { cardLink, faviconUrl } from '../src/cardLink.js'

const TEXTS = [
  'amazon music\nObtén 3 meses gratis de Amazon Music Unlimited',
  'Etiqueta de oferta (Dept. 55) con precio nuevo de $740',
  'Nota/ my private plan',
  'example.com is where I saw it',
  'example.com/a then my private note',
  'Reminder: call the doctor',
  'secret',
  'javascript:alert(1)',
  '   ', '', null, undefined,
]

describe('cardLink', () => {
  it('is empty for text that is not a web address', () => {
    for (const text of TEXTS) assert.equal(cardLink(text), '', JSON.stringify(text))
  })
  it('keeps links, with or without a scheme', () => {
    assert.equal(cardLink('https://example.com/a?b=1'), 'https://example.com/a?b=1')
    assert.equal(cardLink('  www.example.com/a '), 'https://www.example.com/a')
    assert.equal(cardLink('http://localhost:3000/x'), 'http://localhost:3000/x')
    assert.equal(cardLink('https://example.com/my file.pdf'), 'https://example.com/my%20file.pdf')
  })
})

describe('faviconUrl', () => {
  it('requests nothing for text', () => {
    for (const text of TEXTS) assert.equal(faviconUrl(text), '', JSON.stringify(text))
  })
  it('sends only the domain of a link', () => {
    assert.equal(faviconUrl('https://user:pw@example.com/private/path?token=abc#x'),
      'https://www.google.com/s2/favicons?domain=example.com&sz=16')
  })
})

it('no component builds a favicon request or a card link by itself', () => {
  for (const dir of ['../src/views/', '../src/components/']) {
    const base = new URL(dir, import.meta.url)
    for (const file of readdirSync(base).filter(f => f.endsWith('.vue'))) {
      const source = readFileSync(new URL(file, base), 'utf8')
      assert.doesNotMatch(source, /s2\/favicons|normalizeUrl/, file)
    }
  }
})
