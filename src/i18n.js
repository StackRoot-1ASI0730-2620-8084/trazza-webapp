import {watch} from "vue";
import {createI18n} from "vue-i18n";
import enUS from "./locales/en-US.json";
import es419 from "./locales/es-419.json";

/** English (United States) is the default language; Latin American Spanish is the alternative. */
export const DEFAULT_LOCALE = 'en-US';

const i18n = createI18n({
    legacy: false,
    locale: DEFAULT_LOCALE,
    fallbackLocale: DEFAULT_LOCALE,
    messages: { 'en-US': enUS, 'es-419': es419 }
});

// Keeps <html lang> in sync with the active language for screen readers.
watch(i18n.global.locale, value => { document.documentElement.lang = value; }, { immediate: true });

export default i18n;
