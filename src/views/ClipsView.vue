<template>
  <div class="page-body clips-page">
    <div class="breadcrumb">
      <router-link to="/">{{ t('settings.back') }}</router-link>
    </div>
    <ClipsSection />
  </div>
</template>

<script setup>
import { t } from '../i18n.js'
import ClipsSection from '../components/ClipsSection.vue'
</script>

<style scoped>
.clips-page { max-width: 1100px; }
.breadcrumb { margin-bottom: 24px; }
.breadcrumb a { font-size: 14px; font-weight: 500; color: var(--accent); }
.breadcrumb a:hover { text-decoration: underline; }
</style>
