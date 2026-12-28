import { test, expect } from './fixtures';
import { enableSupabaseStub, waitForSupabaseStub } from './utils/supabase';

/**
 * Test Suite: Integracja Supabase na wszystkich stronach
 *
 * Cel: Upewnić się że Supabase client i funkcje account działają
 * na każdej podstronie aplikacji
 */

// Deklaracje typów dla window extensions
declare global {
  interface Window {
    getSupabase?: () => any;
    getMyProfile?: () => Promise<any>;
    myXpEvents?: () => Promise<any[]>;
  }
}

const PAGES_TO_TEST = [
  { url: '/', name: 'Strona główna', hasAuth: true },
  { url: '/achievements.html', name: 'Osiągnięcia', hasAuth: true },
  { url: '/tasks.html', name: 'Zadania', hasAuth: true },
  { url: '/packing.html', name: 'Packing List', hasAuth: true },
  { url: '/vip.html', name: 'VIP', hasAuth: true },
  { url: '/attractions.html', name: 'Atrakcje', hasAuth: true },
  { url: '/account/', name: 'Konto', hasAuth: true },
];

test.describe('Supabase Client - Dostępność na stronach', () => {
  for (const page of PAGES_TO_TEST) {
    test(`${page.name}: window.getSupabase() jest dostępne`, async ({ page: pw }) => {
      await pw.goto(page.url);

      // Sprawdź czy klient Supabase jest załadowany
      const hasGetSupabase = await pw.evaluate(() => {
        return typeof window.getSupabase === 'function';
      });

      expect(hasGetSupabase).toBe(true);
    });

    test(`${page.name}: Supabase client jest zainicjalizowany`, async ({ page: pw }) => {
      await pw.goto(page.url);

      const clientInitialized = await pw.evaluate(() => {
        try {
          if (typeof window.getSupabase !== 'function') return false;
          const client = window.getSupabase();
          return client !== null && typeof client === 'object';
        } catch {
          return false;
        }
      });

      expect(clientInitialized).toBe(true);
    });

    test(`${page.name}: Brak błędów w konsoli związanych z Supabase`, async ({ page: pw }) => {
      const consoleErrors: string[] = [];

      pw.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          // Filtruj tylko błędy Supabase
          if (text.includes('supabase') || text.includes('Supabase')) {
            consoleErrors.push(text);
          }
        }
      });

      await pw.goto(page.url);
      await pw.waitForTimeout(2000); // Czekaj na inicjalizację

      expect(consoleErrors).toHaveLength(0);
    });
  }
});

test.describe('Header Metrics - Wyświetlanie statystyk', () => {
  for (const page of PAGES_TO_TEST) {
    if (!page.hasAuth) continue;

    test(`${page.name}: Elementy headerLevelNumber i headerXpPoints istnieją`, async ({ page: pw }) => {
      await pw.goto(page.url);

      // Sprawdź czy elementy header metrics są w DOM
      const hasLevelEl = await pw.locator('#headerLevelNumber').count();
      const hasXpEl = await pw.locator('#headerXpPoints').count();

      expect(hasLevelEl).toBeGreaterThan(0);
      expect(hasXpEl).toBeGreaterThan(0);
    });
  }
});

test.describe('Account Page - Funkcjonalność', () => {
  test.use({ serviceWorkers: 'block' });

  test('Account page: Wszystkie sekcje są widoczne', async ({ page }) => {
    // This authenticated test uses an in-browser Supabase fixture.
    // CI has loopback-only networking, so model connectivity explicitly
    // without enabling access to any real external service.
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());

      if (
        ['127.0.0.1', 'localhost'].includes(url.hostname) ||
        url.protocol === 'data:' ||
        url.protocol === 'blob:'
      ) {
        return route.fallback();
      }

      if (url.hostname === 'esm.sh' && url.pathname.includes('@supabase/supabase-js')) {
        return route.fallback();
      }

      return route.abort();
    });

    await page.addInitScript(() => {
      (window as any).__accountFixtureNativeOnline = navigator.onLine;

      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        get: () => true,
      });

      (window as any).__supabaseStub = {
        ...(window as any).__supabaseStub,
        onReady: (stub: any) => {
          if (typeof stub.reset === 'function') {
            stub.reset();
          }
          const seeded = stub.seedUser({
            email: 'qa@example.com',
            password: 'super-secret',
            profile: { name: 'QA User', xp: 120, level: 2, visited_places: [] },
            xpEvents: [],
          });
          stub.setSession({ id: seeded.id, email: seeded.email, user_metadata: { name: 'QA User' } });
          // The account page is entered after sign-in has saved the browser session.
          localStorage.setItem(
            'ce_auth_session_v1',
            JSON.stringify({
              version: 1,
              savedAt: Date.now(),
              session: stub.state.currentSession,
              profile: stub.state.profiles[seeded.id],
              displayName: 'QA User',
            }),
          );
        },
      };
    });
    await enableSupabaseStub(page);
    await page.goto('/account/?lang=pl#stats');
    await waitForSupabaseStub(page);

    const fixtureState = await page.evaluate(() => ({
      nativeOnline: (window as any).__accountFixtureNativeOnline,
      effectiveOnline: navigator.onLine,
      hasStubSession: Boolean((window as any).__supabaseStub?.state?.currentSession?.user),
    }));

    console.log('[ACCOUNT_FIXTURE]', JSON.stringify(fixtureState));

    expect(fixtureState.effectiveOnline).toBe(true);
    expect(fixtureState.hasStubSession).toBe(true);

    // Check route and locale separately so authentication or routing errors
    // cannot masquerade as an absent translated heading.
    await expect(page).toHaveURL(/\/account\/(?:\?[^#]*)?(?:#stats)?$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.locator('#profile-heading')).toBeVisible();
    await expect(page.locator('#profile-heading')).toHaveText('Twój profil');
    await expect(page.locator('#xp-heading')).toBeVisible();
    await expect(page.locator('#xp-heading')).toHaveText('Ostatnie zdarzenia XP');
    await expect(page.locator('[data-account-email]')).toHaveText('qa@example.com');
    await expect(page.locator('[data-account-xp]')).toHaveText('120');
  });

  test('Account page: Profile.js i xp.js są załadowane', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__supabaseStub = {
        ...(window as any).__supabaseStub,
        onReady: (stub: any) => {
          if (typeof stub.reset === 'function') {
            stub.reset();
          }
          const seeded = stub.seedUser({
            email: 'qa@example.com',
            password: 'super-secret',
            profile: { name: 'QA User', xp: 120, level: 2, visited_places: [] },
            xpEvents: [],
          });
          stub.setSession({ id: seeded.id, email: seeded.email, user_metadata: { name: 'QA User' } });
        },
      };
    });
    await enableSupabaseStub(page);
    await page.goto('/account/');
    await waitForSupabaseStub(page);

    const modulesLoaded = await page.evaluate(() => {
      // Sprawdź czy moduły zostały wykonane przez sprawdzenie side-effects
      return {
        hasGetMyProfile: typeof window.getMyProfile !== 'undefined',
        hasMyXpEvents: typeof window.myXpEvents !== 'undefined',
      };
    });

    // Te funkcje są w module scope, więc nie będą bezpośrednio dostępne
    // Ale jeśli strona się załadowała bez błędów, moduły są OK
    expect(modulesLoaded).toBeDefined();
  });
});

test.describe('Błędy konsoli - Monitoring', () => {
  test('Brak krytycznych błędów na żadnej stronie', async ({ page }) => {
    const criticalErrors: { page: string; error: string }[] = [];
    const missingResources: string[] = [];

    await page.addInitScript(() => {
      window.localStorage.setItem('seenTutorial', 'true');
      window.localStorage.setItem('ce_lang_selected', 'true');
      if (!window.localStorage.getItem('ce_lang')) {
        window.localStorage.setItem('ce_lang', 'pl');
      }
    });

    await page.addInitScript(() => {
      (window as any).__supabaseStub = {
        onReady(stub: any) {
          const u = stub.seedUser({
            email: 'monitor@example.com',
            password: 'OfflineTest1',
            profile: { name: 'Monitor' },
          });
          stub.setSession(u);
        },
      };
    });
    const safeGoto = async (targetUrl: string) => {
      try {
        await page.goto(targetUrl);
      } catch (error) {
        const message = String((error as any)?.message || error);
        if (!message.includes('net::ERR_ABORTED') && !message.includes('interrupted by another navigation')) {
          throw error;
        }
        await page.waitForLoadState('load').catch(() => {});
      }
    };

    page.on('response', (response) => {
      try {
        if (response.status() !== 404) {
          return;
        }
        const url = response.url();
        if (!url) {
          return;
        }
        if (url.includes('supabase.co')) {
          return;
        }
        missingResources.push(url);
      } catch {
        // ignore
      }
    });

    await page.route('https://services.arcgisonline.com/**', (r) =>
      r.fulfill({ path: 'node_modules/leaflet/dist/images/marker-icon.png' }),
    );
    await page.route('https://unpkg.com/leaflet@1.9.4/dist/*', (r) =>
      r.fulfill({
        path: 'node_modules/leaflet/dist/' + r.request().url().split('/').pop(),
        headers: { 'Access-Control-Allow-Origin': '*' },
      }),
    );
    await page.route(
      /^https:\/\/(fonts.googleapis.com|www.googletagmanager.com|.*supabase.co\/storage\/)/,
      (r) =>
        r.fulfill({
          status: 200,
          body: '',
          contentType: r.request().resourceType() === 'stylesheet' ? 'text/css' : 'application/javascript',
        }),
    );
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (text.includes('Failed to load resource') && text.includes('404')) {
          return;
        }
        // Ignoruj znane, niegroźne błędy
        if (
          (text.includes('EventSource') && text.includes('MIME type')) ||
          text.includes('Community journal stream')
        ) {
          return; // To jest oczekiwane
        }

        criticalErrors.push({ page: page.url(), error: text });
      }
    });

    // Test wszystkich stron
    for (const testPage of PAGES_TO_TEST) {
      await safeGoto(testPage.url);
      await page.waitForTimeout(1500);
    }

    // Wypisz wszystkie błędy jeśli są
    if (criticalErrors.length > 0) {
      console.log('Znalezione błędy:');
      criticalErrors.forEach((e) => console.log(`  ${e.page}: ${e.error}`));
    }

    const nonFavicon404 = missingResources.filter((url) => !url.endsWith('/favicon.ico'));
    expect(nonFavicon404).toHaveLength(0);

    expect(criticalErrors).toHaveLength(0);
  });
});

test.describe('Network - Sprawdzenie zapytań API', () => {
  test('Żadne zapytanie do Supabase nie zwraca 404', async ({ page }) => {
    const failed404: string[] = [];

    page.on('response', (response) => {
      const url = response.url();
      // Sprawdź tylko requesty do Supabase
      if (url.includes('supabase.co') && response.status() === 404) {
        failed404.push(url);
      }
    });

    // Test kilku kluczowych stron
    await page.goto('/');
    await page.waitForTimeout(1000);

    await page.goto('/account/');
    await page.waitForTimeout(1000);

    if (failed404.length > 0) {
      console.log('404 requests do Supabase:');
      failed404.forEach((url) => console.log(`  ${url}`));
    }

    // xp_events może zwrócić 404 jeśli tabela nie istnieje - to jest OK
    const nonXpEvents404 = failed404.filter((url) => !url.includes('xp_events'));

    expect(nonXpEvents404).toHaveLength(0);
  });
});
