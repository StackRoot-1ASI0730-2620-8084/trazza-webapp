<script setup>
import {useI18n} from "vue-i18n";

const { t } = useI18n();
const landingUrl = import.meta.env.VITE_LANDING_PAGE_URL ?? '';
</script>

<template>
  <footer class="app-footer flex flex-column md:flex-row gap-2 justify-content-center align-items-center text-sm trazza-muted p-3">
    <span>{{ t('footer.copyright') }}</span>
    <nav :aria-label="t('footer.legal')" class="flex gap-3">
      <a :href="`${landingUrl}/terms.html`" target="_blank" rel="noopener">{{ t('footer.terms') }}</a>
      <a :href="`${landingUrl}/privacy.html`" target="_blank" rel="noopener">{{ t('footer.privacy') }}</a>
    </nav>
  </footer>
</template>

<style scoped>
.app-footer a {
  color: inherit;
  text-decoration: underline;
}
</style>
