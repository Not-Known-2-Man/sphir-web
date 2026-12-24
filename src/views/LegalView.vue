<template>
  <div class="pub-page">
    <header class="pub-top">
      <router-link to="/" class="pub-logo">
        <img src="/assets/sphir-logo.svg" alt="Sphir" width="110" height="25" />
      </router-link>

      <div class="lang-switch" role="group" :aria-label="t('lang.selector')">
        <button
          type="button"
          class="lang-btn"
          :class="{ active: locale === 'en' }"
          :aria-pressed="locale === 'en'"
          @click="setLocale('en')"
        >{{ t('lang.en') }}</button>
        <span class="lang-divider">/</span>
        <button
          type="button"
          class="lang-btn"
          :class="{ active: locale === 'es' }"
          :aria-pressed="locale === 'es'"
          @click="setLocale('es')"
        >{{ t('lang.es') }}</button>
      </div>
    </header>

    <main v-if="pageData" class="legal-main">
      <nav class="legal-nav" :aria-label="t('nav.legal')">
        <router-link to="/privacy" class="legal-tab" :class="{ active: page === 'privacy' }">{{ t('legal.privacyTitle') }}</router-link>
        <router-link to="/terms" class="legal-tab" :class="{ active: page === 'terms' }">{{ t('legal.termsTitle') }}</router-link>
        <router-link to="/support" class="legal-tab" :class="{ active: page === 'support' }">{{ t('legal.supportTitle') }}</router-link>
      </nav>

      <article class="legal-card">
        <h1 class="legal-title">{{ pageData.title }}</h1>
        <p v-if="pageData.updated" class="legal-updated">{{ pageData.updated }}</p>

        <section v-for="(section, idx) in pageData.sections" :key="idx" class="legal-section">
          <h2 class="legal-heading">{{ section.heading }}</h2>
          <p v-for="(p, pIdx) in (section.paragraphs || [])" :key="'p' + pIdx" class="legal-p">{{ p }}</p>
          <ul v-if="section.items?.length" class="legal-list">
            <li v-for="(item, iIdx) in section.items" :key="'i' + iIdx">{{ item }}</li>
          </ul>
        </section>

        <div class="legal-contact">
          <span>{{ t('legal.contactLabel') }}</span>
          <a :href="`mailto:${SUPPORT_EMAIL}`" class="legal-email">{{ SUPPORT_EMAIL }}</a>
        </div>
      </article>

      <div class="legal-back">
        <router-link to="/" class="legal-back-link">{{ t('legal.backToApp') }}</router-link>
      </div>
    </main>
  </div>
</template>

<script setup>
// Public legal and support pages (S4): rendered from structured data as plain text.
import { computed } from 'vue'
import { getLegalPage, SUPPORT_EMAIL } from '../legal.js'
import { t, locale, setLocale } from '../i18n.js'

const props = defineProps({
  page: {
    type: String,
    required: true,
  },
})

const pageData = computed(() => getLegalPage(props.page, locale.value))
</script>

<style scoped>
.pub-page {
  min-height: 100vh;
  background: var(--bg-page, #fafafa);
}

.pub-top {
  max-width: 760px;
  margin: 0 auto;
  padding: 18px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.legal-main {
  max-width: 760px;
  margin: 0 auto;
  padding: 8px 20px 60px;
}

.legal-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 18px;
}

.legal-tab {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-muted);
  padding: 6px 14px;
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--bg, #fff);
  text-decoration: none;
  transition: color .15s, border-color .15s, background .15s;
}

.legal-tab:hover {
  color: var(--title);
  border-color: var(--accent);
}

.legal-tab.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.legal-card {
  background: var(--bg, #fff);
  border: 1px solid var(--border);
  border-radius: 16px;
  box-shadow: var(--shadow-sm, 0 1px 4px rgba(0, 0, 0, .08));
  padding: 28px 28px 24px;
}

.legal-title {
  font-family: 'Poppins', sans-serif;
  font-size: 26px;
  font-weight: 600;
  color: var(--title);
  margin: 0 0 6px;
}

.legal-updated {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0 0 22px;
}

.legal-section {
  margin-top: 22px;
}

.legal-heading {
  font-family: 'Poppins', sans-serif;
  font-size: 16px;
  font-weight: 600;
  color: var(--title);
  margin: 0 0 8px;
}

.legal-p {
  font-size: 15px;
  color: var(--text);
  line-height: 1.6;
  margin: 0 0 10px;
}

.legal-list {
  margin: 0 0 10px;
  padding-left: 20px;
  color: var(--text);
  font-size: 15px;
  line-height: 1.6;
}

.legal-list li + li {
  margin-top: 6px;
}

.legal-contact {
  margin-top: 26px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
  font-size: 14px;
  color: var(--text-muted);
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.legal-email {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.legal-email:hover {
  text-decoration: underline;
}

.legal-back {
  margin-top: 18px;
}

.legal-back-link {
  font-size: 14px;
  font-weight: 500;
  color: var(--accent);
  text-decoration: none;
}

.legal-back-link:hover {
  text-decoration: underline;
}
</style>
