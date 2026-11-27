import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CONTENT_KINDS, cardKind, kindsPresent, filterByKind, kindPayload } from '../src/contentKind.js'
import en from '../src/locales/en.js'
import es from '../src/locales/es.js'

// odd/tasks/content-kind.md S2, S6
const S2 = {
  book: ['Book', 'Libro'], podcast: ['Podcast', 'Podcast'], academic_paper: ['Academic paper', 'Artículo académico'],
  article: ['Article', 'Artículo'], video: ['Video', 'Video'], course: ['Course', 'Curso'],
  tool: ['Tool/App', 'Herramienta/App'], news: ['News', 'Noticia'], recipe: ['Recipe', 'Receta'],
  event: ['Event', 'Evento'], place: ['Place', 'Lugar'], other: ['Other', 'Otro'],
}

describe('content kinds (S2)', () => {
  it('has the 12 keys in order', () => {
    assert.deepStrictEqual(CONTENT_KINDS, Object.keys(S2))
  })
  it('has the en and es labels exactly as S2', () => {
    for (const [k, [enLabel, esLabel]] of Object.entries(S2)) {
      assert.strictEqual(en[`contentKind.${k}`], enLabel)
      assert.strictEqual(es[`contentKind.${k}`], esLabel)
    }
    for (const key of ['contentKind.all', 'contentKind.none', 'contentKind.label']) {
      assert.ok(en[key] && es[key], key)
    }
  })
})

describe('cardKind', () => {
  it('returns a known kind, else null (not shown)', () => {
    assert.strictEqual(cardKind({ content_kind: 'book' }), 'book')
    assert.strictEqual(cardKind({ content_kind: null }), null)
    assert.strictEqual(cardKind({ content_kind: 'movie' }), null)
    assert.strictEqual(cardKind({}), null)
    assert.strictEqual(cardKind(null), null)
  })
})

describe('kind filter (S6)', () => {
  const cards = [
    { id: 1, content_kind: 'podcast' }, { id: 2, content_kind: 'book' },
    { id: 3 }, { id: 4, content_kind: 'podcast' }, { id: 5, content_kind: 'movie' },
  ]
  it('lists the kinds present, in S2 order, without duplicates', () => {
    assert.deepStrictEqual(kindsPresent(cards), ['book', 'podcast'])
    assert.deepStrictEqual(kindsPresent([]), [])
  })
  it('"All" (empty) keeps every card; a kind keeps only its cards', () => {
    assert.strictEqual(filterByKind(cards, ''), cards)
    assert.strictEqual(filterByKind(cards, null), cards)
    assert.deepStrictEqual(filterByKind(cards, 'podcast').map(c => c.id), [1, 4])
    assert.deepStrictEqual(filterByKind(cards, 'event'), [])
  })
})

describe('kindPayload (CardModal save)', () => {
  it('sends the key, or null for None', () => {
    assert.deepStrictEqual(kindPayload('course'), { content_kind: 'course' })
    assert.deepStrictEqual(kindPayload(''), { content_kind: null })
    assert.deepStrictEqual(kindPayload(null), { content_kind: null })
    assert.deepStrictEqual(kindPayload('movie'), { content_kind: null })
  })
})
