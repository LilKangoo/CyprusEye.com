import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const source = fs.readFileSync(path.join(process.cwd(), 'js/i18n.js'), 'utf8');

function harness(readyState = 'complete') {
  function extract(start: string, end: string) {
    const a = source.indexOf(start);
    const b = source.indexOf(end, a);
    if (a < 0 || b <= a) throw new Error('i18n function boundary changed');
    return source.slice(a, b);
  }
  const timers: Array<() => void> = [];
  const domReady: Array<() => void> = [];
  const changes: string[] = [];
  const links: string[] = [];
  const switchers: string[] = [];
  const pending = new Map<string, () => void>();
  const document = {
    readyState,
    documentElement: { lang: 'en', dir: 'ltr', dataset: {}, setAttribute: jest.fn() },
    querySelectorAll: () => [],
    dispatchEvent: (event: any) => changes.push(event.detail.language),
    addEventListener: (name: string, callback: () => void) => {
      if (name === 'DOMContentLoaded') domReady.push(callback);
    },
  };
  const appI18n = { language: 'en', translations: {} };
  const scope = {
    document, appI18n, DEFAULT_LANGUAGE: 'en',
    LANGUAGE_CONFIG: { en: { dir: 'ltr' }, pl: { dir: 'ltr' }, he: { dir: 'rtl' } },
    normalizeRuntimeLanguage: (language: string) => language,
    persistLanguage: jest.fn(), syncProfileLanguagePreference: jest.fn(),
    isPublicLanguage: () => true, isHiddenLanguage: () => false, syncUrl: jest.fn(),
    updateInternalLinks: (language: string) => links.push(language),
    ensureLanguageSwitcher: jest.fn(),
    updateSwitcherValue: (language: string) => switchers.push(language),
    applyTranslationToElement: jest.fn(),
    loadTranslationChain: (language: string) => new Promise(resolve => {
      pending.set(language, () => resolve({}));
    }),
    window: { setTimeout: (callback: () => void) => timers.push(callback) },
    CustomEvent: class { detail: any; constructor(_name: string, init: any) { this.detail = init.detail; } },
  };
  const setLanguage = vm.runInNewContext(
    'let languageRequestGeneration = 0;\n' +
    extract('  function applyTranslations(', '  function updateInternalLinks(') +
    extract('  function setLanguage(', '  function maybeApplyDeferredBetaLanguage(') +
    '\nsetLanguage;', scope);
  async function resolve(language: string) {
    const finish = pending.get(language);
    if (!finish) throw new Error('No pending translation: ' + language);
    finish();
    await Promise.resolve();
    await Promise.resolve();
  }
  return { setLanguage, resolve, appI18n, links, timers, changes, switchers, domReady };
}

test('older translation fetch cannot overwrite a newer language', async () => {
  const h = harness();
  h.setLanguage('en');
  h.setLanguage('pl');
  await h.resolve('pl');
  await h.resolve('en');
  h.timers.forEach(run => run());
  expect(h.appI18n.language).toBe('pl');
  expect(h.changes).toEqual(['pl']);
  expect(h.switchers).toEqual(['pl']);
  expect(h.links.slice(1).every(language => language === 'pl')).toBe(true);
});

test('older delayed link refresh cannot overwrite the selected language', async () => {
  const h = harness();
  h.setLanguage('en');
  await h.resolve('en');
  h.setLanguage('pl');
  const start = h.links.length;
  // Old EN timers fire while the PL translation request is still in flight.
  h.timers.forEach(run => run());
  expect(h.links.slice(start)).toEqual([]);
  await h.resolve('pl');
  h.timers.forEach(run => run());
  expect(h.appI18n.language).toBe('pl');
  expect(h.links.slice(start).every(language => language === 'pl')).toBe(true);
});

test('deferred DOM callbacks apply only the latest language selection', async () => {
  const h = harness('loading');
  h.setLanguage('en');
  await h.resolve('en');
  h.setLanguage('pl');
  await h.resolve('pl');
  h.domReady.forEach(run => run());
  expect(h.appI18n.language).toBe('pl');
  expect(h.changes).toEqual(['pl']);
  expect(h.switchers).toEqual(['pl']);
});
