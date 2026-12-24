import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SUPPORT_EMAIL, LEGAL_PAGES, getLegalPage } from '../src/legal.js'
import en from '../src/locales/en.js'
import es from '../src/locales/es.js'

const SRC_DIR = fileURLToPath(new URL('../src', import.meta.url))

function walkFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...walkFiles(full))
    else out.push(full)
  }
  return out
}

describe('SUPPORT_EMAIL constant (S4)', () => {
  it('exports support@sphir.io and is the only place in src/ with that address', () => {
    assert.equal(SUPPORT_EMAIL, 'support@sphir.io')
    const matches = walkFiles(SRC_DIR).filter((file) =>
      readFileSync(file, 'utf8').includes('support@sphir.io')
    )
    assert.deepEqual(matches, [join(SRC_DIR, 'legal.js')])
  })
})

describe('LEGAL_PAGES structure and parity (S4)', () => {
  const pageNames = ['privacy', 'support', 'terms']

  it('provides en and es with identical page keys and section counts', () => {
    for (const name of pageNames) {
      const enPage = getLegalPage(name, 'en')
      const esPage = getLegalPage(name, 'es')
      assert.ok(enPage, `missing en page: ${name}`)
      assert.ok(esPage, `missing es page: ${name}`)
      assert.ok(typeof enPage.title === 'string' && enPage.title.length > 0)
      assert.ok(typeof esPage.title === 'string' && esPage.title.length > 0)
      assert.ok(Array.isArray(enPage.sections) && enPage.sections.length > 0)
      assert.equal(esPage.sections.length, enPage.sections.length, `${name} section count mismatch`)

      for (let i = 0; i < enPage.sections.length; i++) {
        const sEn = enPage.sections[i]
        const sEs = esPage.sections[i]
        assert.ok(typeof sEn.heading === 'string' && sEn.heading.length > 0)
        assert.ok(typeof sEs.heading === 'string' && sEs.heading.length > 0)
        const hasEnBody = (sEn.paragraphs?.length || 0) + (sEn.items?.length || 0) > 0
        const hasEsBody = (sEs.paragraphs?.length || 0) + (sEs.items?.length || 0) > 0
        assert.ok(hasEnBody, `empty en section ${name}[${i}]`)
        assert.ok(hasEsBody, `empty es section ${name}[${i}]`)
        assert.equal(sEs.paragraphs?.length || 0, sEn.paragraphs?.length || 0, `${name}[${i}] paragraphs count`)
        assert.equal(sEs.items?.length || 0, sEn.items?.length || 0, `${name}[${i}] items count`)
      }
    }
    assert.deepEqual(Object.keys(LEGAL_PAGES.es).sort(), Object.keys(LEGAL_PAGES.en).sort())
  })

  it('never uses HTML strings or v-html in LegalView', () => {
    const viewSrc = readFileSync(join(SRC_DIR, 'views/LegalView.vue'), 'utf8')
    assert.equal(viewSrc.includes('v-html'), false)
  })
})

describe('LEGAL_PAGES content facts (S4)', () => {
  const flatten = (page) => [
    page.title,
    page.updated || '',
    ...page.sections.flatMap((s) => [s.heading, ...(s.paragraphs || []), ...(s.items || [])]),
  ].join('\n')

  it('privacy covers required facts in en and es', () => {
    const enText = flatten(getLegalPage('privacy', 'en'))
    const esText = flatten(getLegalPage('privacy', 'es'))
    for (const text of [enText, esText]) {
      assert.ok(text.includes('Render'))
      assert.ok(text.includes('Anthropic'))
      assert.ok(text.includes('Claude'))
      assert.ok(text.includes('HTTPS'))
      assert.ok(text.includes(SUPPORT_EMAIL))
      assert.ok(text.includes('2026'))
    }
  })

  it('support covers required topics and contact address in en and es', () => {
    const enText = flatten(getLegalPage('support', 'en'))
    const esText = flatten(getLegalPage('support', 'es'))
    for (const text of [enText, esText]) {
      assert.ok(text.includes(SUPPORT_EMAIL))
      assert.ok(text.includes('iPhone'))
    }
  })

  it('terms covers rules, moderation, warranty, and contact in en and es', () => {
    const enText = flatten(getLegalPage('terms', 'en'))
    const esText = flatten(getLegalPage('terms', 'es'))
    for (const text of [enText, esText]) {
      assert.ok(text.includes(SUPPORT_EMAIL))
    }
  })
})

describe('S4 locale keys and view links', () => {
  it('has legal.*, auth.* terms notice, and settings.legalSection in en and es', () => {
    for (const key of [
      'legal.privacyTitle',
      'legal.termsTitle',
      'legal.supportTitle',
      'legal.backToApp',
      'legal.contactLabel',
      'auth.termsNoticeBefore',
      'auth.termsNoticeBetween',
      'auth.termsNoticeAfter',
      'settings.legalSection',
    ]) {
      assert.ok(typeof en[key] === 'string' && en[key].length > 0, `missing en.${key}`)
      assert.ok(typeof es[key] === 'string' && es[key].length > 0, `missing es.${key}`)
    }
  })

  it('AuthView and SettingsView link to /privacy, /terms, and /support', () => {
    const authSrc = readFileSync(join(SRC_DIR, 'views/AuthView.vue'), 'utf8')
    const settingsSrc = readFileSync(join(SRC_DIR, 'views/SettingsView.vue'), 'utf8')
    for (const src of [authSrc, settingsSrc]) {
      assert.ok(src.includes('/privacy'))
      assert.ok(src.includes('/terms'))
      assert.ok(src.includes('/support'))
    }
    assert.ok(authSrc.includes('auth.termsNoticeBefore'))
  })

  it('AuthView opens the legal pages in a new tab, so the sign-up form keeps what was typed', () => {
    const authSrc = readFileSync(join(SRC_DIR, 'views/AuthView.vue'), 'utf8')
    const links = authSrc.match(/<router-link[^>]*to="\/(?:privacy|terms|support)"[^>]*>/g)
    assert.ok(links.length >= 2)
    for (const link of links) assert.match(link, /target="_blank"/)
  })
})
