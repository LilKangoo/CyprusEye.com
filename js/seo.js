(function () {
  'use strict';

  const FALLBACK_SEO_LANGUAGES = ['pl', 'en']; // HE remains hidden until rollout guard enables it.
  const DEFAULT_SEO_LANGUAGE = 'en';
  const DEFAULT_IMAGE = 'assets/cyprus_logo-1000x1054.png';
  const CANONICAL_ORIGIN = 'https://www.cypruseye.com';
  const HEBREW_LANGUAGE = 'he';
  const HE_SEO_CLIENT_READY_PAGES = new Set([
    'home',
    'transport',
    'hotels',
    'hotel',
    'recommendations',
    'car',
    'carRentalLanding',
    'trips',
    'trip',
  ]);
  const HE_SEO_CLIENT_BLOCKED_PAGES = new Set([
    'blog',
    'blogPost',
    'shop',
    'plan',
    'community',
    'accountAuth',
    'legal',
    'partners',
    'admin',
    'notFound',
    'unknown',
  ]);
  const LOCALE_FALLBACK = {
    pl: 'pl_PL',
    en: 'en_GB',
    el: 'el_GR',
    he: 'he_IL',
  };

  const head = document.head || document.getElementsByTagName('head')[0];

  function ensureMeta(attribute, value) {
    const selector = `meta[${attribute}="${value}"]`;
    let element = head.querySelector(selector);
    if (!element) {
      element = document.createElement('meta');
      element.setAttribute(attribute, value);
      head.appendChild(element);
    }
    return element;
  }

  function ensureLocalizedMeta(attribute, value, language) {
    const selector = `meta[${attribute}="${value}"][lang="${language}"]`;
    let element = head.querySelector(selector);
    if (!element) {
      element = document.createElement('meta');
      element.setAttribute(attribute, value);
      element.setAttribute('lang', language);
      head.appendChild(element);
    }
    return element;
  }

  function ensureLink(rel) {
    let link = head.querySelector(`link[rel="${rel}"]`);
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', rel);
      head.appendChild(link);
    }
    return link;
  }

  function ensureAlternate(hreflang) {
    let link = head.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`);
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('hreflang', hreflang);
      head.appendChild(link);
    }
    return link;
  }

  function toAbsoluteUrl(value) {
    if (!value) {
      return '';
    }
    try {
      return new URL(value, CANONICAL_ORIGIN).toString();
    } catch (error) {
      return value;
    }
  }

  const meta = {
    description: ensureMeta('name', 'description'),
    ogTitle: ensureMeta('property', 'og:title'),
    ogDescription: ensureMeta('property', 'og:description'),
    ogUrl: ensureMeta('property', 'og:url'),
    ogImage: ensureMeta('property', 'og:image'),
    ogLocale: ensureMeta('property', 'og:locale'),
  };

  const canonicalLink = ensureLink('canonical');

  const fallback = {
    title: document.title,
    description: meta.description.getAttribute('content') || '',
    ogTitle: meta.ogTitle.getAttribute('content') || document.title,
    ogDescription: meta.ogDescription.getAttribute('content') || '',
    ogImage: meta.ogImage.getAttribute('content') || DEFAULT_IMAGE,
    ogLocale: meta.ogLocale.getAttribute('content') || '',
  };

  function getTranslations(language) {
    const i18n = window.appI18n;
    if (!i18n || !i18n.translations) {
      return {};
    }
    return i18n.translations[language] || {};
  }

  function getTranslationString(translations, key) {
    if (!translations) {
      return null;
    }

    let entry = translations[key];
    if (typeof entry === 'undefined' && key.indexOf('.') !== -1) {
      const parts = key.split('.');
      let cursor = translations;
      for (const part of parts) {
        if (cursor && typeof cursor === 'object' && Object.prototype.hasOwnProperty.call(cursor, part)) {
          cursor = cursor[part];
        } else {
          cursor = undefined;
          break;
        }
      }
      entry = cursor;
    }

    if (typeof entry === 'string') {
      return entry;
    }
    if (entry && typeof entry === 'object') {
      if (typeof entry.text === 'string') {
        return entry.text;
      }
      if (typeof entry.html === 'string') {
        return entry.html;
      }
    }
    return null;
  }

  function normalizeLanguage(value) {
    return String(value || '').trim().toLowerCase().split('-')[0];
  }

  function getCurrentPageKey() {
    const body = document.body || null;
    if (body?.classList?.contains('blog-post-page')) {
      return 'blogPost';
    }
    if (body?.classList?.contains('blog-page')) {
      return 'blog';
    }
    if (String(body?.dataset?.adminPanel || '') === 'true') {
      const pathname = window.location?.pathname || '';
      return pathname.startsWith('/partners') ? 'partners' : 'admin';
    }

    const heKey = window.CELanguageRollout?.getHePageKeyForUrl?.(window.location.href)
      || window.CELanguage?.getHePageKeyForUrl?.(window.location.href);
    if (heKey) {
      return heKey;
    }

    const seoPage = String(body?.dataset?.seoPage || '').trim();
    if (seoPage === 'carRentalLanding') {
      return 'carRentalLanding';
    }
    return seoPage || 'home';
  }

  function isCurrentPageHeSeoCandidate() {
    const pageKey = getCurrentPageKey();
    if (HE_SEO_CLIENT_BLOCKED_PAGES.has(pageKey)) {
      return false;
    }
    return HE_SEO_CLIENT_READY_PAGES.has(pageKey);
  }

  function isCurrentHeSeoAllowed() {
    const requestedLanguage = normalizeLanguage(new URLSearchParams(window.location.search).get('lang'));
    const htmlLanguage = normalizeLanguage(document.documentElement.lang);
    const appLanguage = normalizeLanguage(window.appI18n?.language);
    const activeLanguage = appLanguage || htmlLanguage || requestedLanguage;
    if (activeLanguage !== HEBREW_LANGUAGE && htmlLanguage !== HEBREW_LANGUAGE && requestedLanguage !== HEBREW_LANGUAGE) {
      return false;
    }
    if (document.body?.dataset?.disableHiddenLanguage === 'true') {
      return false;
    }
    if (!isCurrentPageHeSeoCandidate()) {
      return false;
    }
    if (htmlLanguage !== HEBREW_LANGUAGE && appLanguage !== HEBREW_LANGUAGE) {
      return false;
    }
    return true;
  }

  function isHomePage() {
    return document.body?.dataset?.seoPage === 'home' && ['/', '/index.html'].includes(window.location.pathname);
  }

  function isCarLanding() {
    return document.body?.dataset?.seoPage === 'carRentalLanding';
  }

  function buildCanonicalUrl(language) {
    if (isHomePage() || isCarLanding()) {
      const localized = language === 'pl' || (language === HEBREW_LANGUAGE && isCurrentHeSeoAllowed());
      return CANONICAL_ORIGIN + (isCarLanding() ? '/car.html' : '/') + (localized ? '?lang=' + language : '');
    }
    if (document.body?.dataset?.seoPage === 'plan') {
      return CANONICAL_ORIGIN + '/plan.html' + (language === 'pl' ? '?lang=pl' : '');
    }
    const url = new URL(window.location.pathname, CANONICAL_ORIGIN);
    if (language === HEBREW_LANGUAGE && isCurrentHeSeoAllowed()) {
      url.searchParams.set('lang', HEBREW_LANGUAGE);
    }
    return url.toString();
  }

  function buildLanguageUrl(language) {
    if (isHomePage() || isCarLanding() || document.body?.dataset?.seoPage === 'plan') return buildCanonicalUrl(language);
    const url = new URL(window.location.pathname, CANONICAL_ORIGIN);
    const params = new URLSearchParams(window.location.search);
    params.delete('ce_he_preview');
    if (language) {
      params.set('lang', language);
    }
    params.forEach((value, key) => {
      if (value) {
        url.searchParams.set(key, value);
      }
    });
    if (language) {
      url.searchParams.set('lang', language);
    } else {
      url.searchParams.delete('lang');
    }
    return url.toString();
  }

  function getSupportedSeoLanguages() {
    const guarded = window.CELanguageRollout?.getPublicLanguageCodes?.('seo')
      || window.CELanguage?.getPublicLanguageCodes?.('seo');
    const languages = Array.isArray(guarded) && guarded.length
      ? guarded.filter((code) => typeof code === 'string' && code.trim())
      : FALLBACK_SEO_LANGUAGES.slice();
    if (isCurrentHeSeoAllowed() && !languages.includes(HEBREW_LANGUAGE)) {
      languages.push(HEBREW_LANGUAGE);
    }
    return languages;
  }

  function normalizeSeoLanguage(language) {
    const normalized = normalizeLanguage(language);
    if (normalized === HEBREW_LANGUAGE && isCurrentHeSeoAllowed()) {
      return HEBREW_LANGUAGE;
    }
    return getSupportedSeoLanguages().includes(normalized) ? normalized : DEFAULT_SEO_LANGUAGE;
  }

  function updateAlternateLinks(activeLanguage) {
    getSupportedSeoLanguages().forEach((code) => {
      const link = ensureAlternate(code);
      link.setAttribute('href', buildLanguageUrl(code));
    });

    const defaultLink = ensureAlternate('x-default');
    defaultLink.setAttribute('href', buildCanonicalUrl());

    canonicalLink.setAttribute('href', buildCanonicalUrl(activeLanguage));

    if (meta.ogUrl) {
      meta.ogUrl.setAttribute('content', buildLanguageUrl(activeLanguage));
    }
  }

  function updateSeo(language) {
    const pageKey = document.body?.dataset?.seoPage || 'home';
    if (isCarLanding() && new URLSearchParams(location.search).get('offer_id')) return;
    if (pageKey === 'trip' && document.body?.hasAttribute('data-trip-record-seo')) return;
    const seoLanguage = normalizeSeoLanguage(language);
    const translations = getTranslations(seoLanguage);
    const baseKey = `seo.${pageKey}`;

    const title = getTranslationString(translations, `${baseKey}.title`) || fallback.title;
    if (title) {
      document.title = title;
    }

    const description =
      getTranslationString(translations, `${baseKey}.description`) || fallback.description;
    if (description && meta.description) {
      meta.description.setAttribute('content', description);
    }

    const ogTitle = getTranslationString(translations, `${baseKey}.ogTitle`) || title || fallback.ogTitle;
    if (ogTitle && meta.ogTitle) {
      meta.ogTitle.setAttribute('content', ogTitle);
    }

    const ogDescription =
      getTranslationString(translations, `${baseKey}.ogDescription`) || description || fallback.ogDescription;
    if (ogDescription && meta.ogDescription) {
      meta.ogDescription.setAttribute('content', ogDescription);
    }

    const ogImageValue =
      getTranslationString(translations, `${baseKey}.ogImage`) ||
      (isHomePage() && fallback.ogImage) ||
      getTranslationString(translations, 'seo.ogImage') ||
      fallback.ogImage ||
      DEFAULT_IMAGE;
    if (ogImageValue && meta.ogImage) {
      meta.ogImage.setAttribute('content', toAbsoluteUrl(ogImageValue));
    }

    if (pageKey === 'plan' || isHomePage() || isCarLanding()) {
      const alt = getTranslationString(translations, `${baseKey}.ogImageAlt`);
      if (alt) ensureMeta('property', 'og:image:alt').setAttribute('content', alt);
    }
    const localeValue =
      getTranslationString(translations, `${baseKey}.locale`) ||
      getTranslationString(translations, 'seo.locale') ||
      fallback.ogLocale ||
      LOCALE_FALLBACK[seoLanguage] ||
      LOCALE_FALLBACK.en;
    if (localeValue && meta.ogLocale) {
      meta.ogLocale.setAttribute('content', localeValue);
    }

    const titleElement = head.querySelector('title');
    if (titleElement) {
      titleElement.setAttribute('lang', seoLanguage);
    }

    if (pageKey !== 'plan' && !isHomePage() && !isCarLanding()) getSupportedSeoLanguages().forEach((code) => {
      const localizedTranslations = getTranslations(code);
      const localizedBaseKey = `seo.${pageKey}`;
      const localizedTitle =
        getTranslationString(localizedTranslations, `${localizedBaseKey}.title`) || fallback.title;
      const localizedDescription =
        getTranslationString(localizedTranslations, `${localizedBaseKey}.description`) || fallback.description;
      const localizedOgTitle =
        getTranslationString(localizedTranslations, `${localizedBaseKey}.ogTitle`) || localizedTitle;
      const localizedOgDescription =
        getTranslationString(localizedTranslations, `${localizedBaseKey}.ogDescription`) ||
        localizedDescription;

      const titleMeta = ensureLocalizedMeta('name', 'title', code);
      titleMeta.setAttribute('content', localizedTitle);

      const descriptionMeta = ensureLocalizedMeta('name', 'description', code);
      descriptionMeta.setAttribute('content', localizedDescription);

      const ogTitleMeta = ensureLocalizedMeta('property', 'og:title', code);
      ogTitleMeta.setAttribute('content', localizedOgTitle);

      const ogDescriptionMeta = ensureLocalizedMeta('property', 'og:description', code);
      ogDescriptionMeta.setAttribute('content', localizedOgDescription);
    });

    head
      .querySelectorAll('meta[property="og:locale:alternate"]')
      .forEach((node) => node.parentNode?.removeChild(node));
    getSupportedSeoLanguages().filter((code) => code !== seoLanguage).forEach((code) => {
      const locale = LOCALE_FALLBACK[code] || code;
      const alternate = ensureLocalizedMeta('property', 'og:locale:alternate', code);
      alternate.setAttribute('content', locale);
    });

    updateAlternateLinks(seoLanguage);
  }

  function getActiveLanguage() {
    if (window.appI18n && window.appI18n.language) {
      return normalizeSeoLanguage(window.appI18n.language);
    }
    return normalizeSeoLanguage(document.documentElement.lang || DEFAULT_SEO_LANGUAGE);
  }

  function applyForCurrentLanguage() {
    updateSeo(getActiveLanguage());
    try { ensureTripsQuickAction(); } catch(e) { /* noop */ }
  }

  document.addEventListener('wakacjecypr:languagechange', (event) => {
    const language = event?.detail?.language || getActiveLanguage();
    updateSeo(language);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyForCurrentLanguage, { once: true });
  } else {
    applyForCurrentLanguage();
  }
})();

// Inject "Wycieczki" link into header quick actions if missing
function ensureTripsQuickAction() {
  const container = document.querySelector('.header-actions-primary');
  if (!container) return;
  const already = Array.from(container.querySelectorAll('a')).some(a => /\btrips\.html\b/i.test(a.getAttribute('href')||''));
  if (already) return;
  const a = document.createElement('a');
  a.className = 'ghost header-link';
  a.href = 'trips.html';
  a.setAttribute('aria-label', 'Wycieczki');
  a.textContent = '🧭 Wycieczki';
  // Insert before VIP if present, else append
  const vip = Array.from(container.querySelectorAll('a')).find(x => (x.textContent||'').includes('VIP') || /vip\.html/i.test(x.getAttribute('href')||''));
  if (vip && vip.parentNode === container) {
    container.insertBefore(a, vip);
  } else {
    container.appendChild(a);
  }
}

// Mobile navigation moved to separate file: js/mobile-nav.js
