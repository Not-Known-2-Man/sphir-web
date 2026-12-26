import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { firstLine, mergeScreenshotAI } from '../src/screenshotAI.js'

const ocr = { title: 'Raw first line', description: 'Raw first line\nsecond line' }
const collections = [{ id: 1, name: 'A' }, { id: 2, name: 'B' }]
const base = () => ({
  current: { title: ocr.title, description: ocr.description, contentKind: '', folderId: '1' },
  ocr, kindTouched: false, collections,
  ai: { ai: true, title: 'AI title', description: 'AI desc', content_kind: 'book', suggested_collection_id: 2 },
})
const run = (over = {}) => mergeScreenshotAI({ ...base(), ...over })

describe('firstLine', () => {
  it('returns the first non-empty trimmed line', () => {
    assert.equal(firstLine('\n  \n  Hello  \nworld'), 'Hello')
    assert.equal(firstLine(''), '')
    assert.equal(firstLine(null), '')
  })
})

describe('mergeScreenshotAI', () => {
  it('untouched fields get the AI values', () => {
    assert.deepEqual(run(), { title: 'AI title', description: 'AI desc', contentKind: 'book', folderId: '2' })
  })
  it('edited title and description are kept', () => {
    const r = run({ current: { ...base().current, title: 'Mine', description: 'My text' } })
    assert.equal(r.title, 'Mine')
    assert.equal(r.description, 'My text')
  })
  it('empty AI values never blank the OCR text', () => {
    const r = run({ ai: { ...base().ai, title: '', description: '   ' } })
    assert.equal(r.title, ocr.title)
    assert.equal(r.description, ocr.description)
  })
  it('ai:false keeps everything', () => {
    const r = run({ ai: { ai: false, title: '', description: '', content_kind: null, suggested_collection_id: null } })
    assert.deepEqual(r, base().current)
  })
  it('null AI keeps everything', () => {
    assert.deepEqual(run({ ai: null }), base().current)
  })
  it('kind is applied only when untouched', () => {
    assert.equal(run({ kindTouched: true }).contentKind, '')
    assert.equal(run({ kindTouched: true, current: { ...base().current, contentKind: 'video' } }).contentKind, 'video')
  })
  it('an explicit None counts as a choice', () => {
    assert.equal(run({ kindTouched: true, current: { ...base().current, contentKind: '' } }).contentKind, '')
  })
  it('unknown or null AI kind is ignored', () => {
    assert.equal(run({ ai: { ...base().ai, content_kind: 'nonsense' } }).contentKind, '')
    assert.equal(run({ ai: { ...base().ai, content_kind: null } }).contentKind, '')
  })
  it('keeps a collection the user chose since OCR', () => {
    assert.equal(run({ keepFolder: true }).folderId, '1')
  })

  it('suggested collection applies only when it exists', () => {
    assert.equal(run({ ai: { ...base().ai, suggested_collection_id: 99 } }).folderId, '1')
    assert.equal(run({ ai: { ...base().ai, suggested_collection_id: null } }).folderId, '1')
    assert.equal(run({ ai: { ...base().ai, suggested_collection_id: '2' } }).folderId, '2')
  })
})
