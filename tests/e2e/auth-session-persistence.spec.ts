import { expect, test } from './fixtures';
import { disableTutorial } from './utils/disable-tutorial';
import { enableSupabaseStub, resetSupabaseStub, waitForSupabaseStub } from './utils/supabase';

type StubSnapshot = {
  user: { id: string; email: string; password: string };
  profile: Record<string, unknown> | null;
  xpEvents: Array<Record<string, unknown>>;
} | null;

test.describe('Auth session persistence', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true }),
    );
    await enableSupabaseStub(page);
    await disableTutorial(page);
    await page.addInitScript(() => {});
  });

  test('registration and login persist session across navigation until logout', async ({ page }) => {
    const credentials = {
      firstName: 'Zosia',
      email: `persist-user-${Date.now()}@example.com`,
      password: 'TrudneHaslo123',
    };

    await page.goto('/auth/');
    await waitForSupabaseStub(page);
    await resetSupabaseStub(page);

    await page.click('[data-auth-tab="register"]');
    await page.fill('#form-register input[name="firstName"]', credentials.firstName);
    await page.fill('#form-register input[name="email"]', credentials.email);
    await page.fill('#form-register input[name="password"]', credentials.password);
    await page.fill('#form-register input[name="passwordConfirm"]', credentials.password);
    await page.fill('#registerUsername', 'QAtest123');
    await page.click('#form-register button[type="submit"]');

    const registerToast = page
      .getByRole('status')
      .filter({ hasText: /Konto zostało utworzone|Account created/ });
    await expect(registerToast).toContainText(/Konto zostało utworzone|Sprawdź e-mail|Account created/);

    const snapshot = await page.evaluate<StubSnapshot, string>((email) => {
      const stub = (window as any).__supabaseStub;
      if (!stub) {
        return null;
      }
      const user = stub.state.users[email];
      if (!user) {
        return null;
      }
      return {
        user,
        profile: stub.state.profiles[user.id] || null,
        xpEvents: stub.state.xpEvents[user.id] || [],
      };
    }, credentials.email);

    expect(snapshot).not.toBeNull();

    await page.goto('/auth/');
    await waitForSupabaseStub(page);
    if (snapshot) {
      await page.evaluate(
        ({ email, password, profile, xpEvents }) => {
          const stub = (window as any).__supabaseStub;
          stub.reset();
          stub.seedUser({ email, password, profile: profile || {}, xpEvents });
        },
        {
          email: snapshot.user.email,
          password: snapshot.user.password,
          profile: snapshot.profile,
          xpEvents: snapshot.xpEvents,
        },
      );
    }

    await page.fill('#form-login input[name="email"]', credentials.email);
    await page.fill('#form-login input[name="password"]', credentials.password);
    await Promise.all([
      page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated'),
      page.click('#form-login button[type="submit"]'),
    ]);

    const pagesToCheck = ['/', '/tasks.html', '/packing.html', '/achievements.html', '/vip.html'];

    for (const target of pagesToCheck) {
      {
        await page.goto(target);
      }
      await page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated');
      await expect(page.locator('[data-auth="login"]').first()).toBeHidden();
      await expect(page.locator('.compact-header__profile:visible').first()).toBeVisible();
    }

    await page.locator('[data-compact-profile-trigger]:visible').first().click();
    await Promise.all([
      page.waitForURL((url) => url.pathname === '/' || url.pathname === '/index.html'),
      page.locator('[data-auth=logout]:visible').first().click(),
    ]);

    await expect(page.locator('html')).toHaveAttribute('data-auth-state', 'anonymous');
  });

  test('restores session when getUser initially returns null but auth event provides session', async ({
    page,
  }) => {
    const credentials = {
      email: `queued-session-${Date.now()}@example.com`,
      password: 'StabilneHaslo456!',
    };

    await page.addInitScript(({ email, password }) => {
      const existing = (window as any).__supabaseStub || {};
      existing.getUserQueue = [{ data: { user: null }, error: null }];
      existing.initialSessionEventDelay = 100;
      existing.onReady = (stub: {
        reset?: () => void;
        seedUser: (input: { email: string; password: string; profile: { name: string; xp: number } }) => {
          id: string;
          email: string;
        };
        setSession: (user: { id: string; email: string; user_metadata: { name: string } }) => void;
      }) => {
        if (typeof stub.reset === 'function') {
          stub.reset();
        }
        const seeded = stub.seedUser({
          email,
          password,
          profile: { name: 'Queued Session User', xp: 150 },
        });
        stub.setSession({
          id: seeded.id,
          email: seeded.email,
          user_metadata: { name: 'Queued Session User' },
        });
        localStorage.setItem(
          'ce_auth_session_v1',
          JSON.stringify({
            version: 1,
            savedAt: Date.now(),
            session: (stub as any).state.currentSession,
            profile: (stub as any).state.profiles[(stub as any).state.currentSession.user.id],
            displayName: (stub as any).state.currentSession.user.email,
          }),
        );
      };
      (window as any).__supabaseStub = existing;
    }, credentials);

    await page.goto('/');
    await waitForSupabaseStub(page);

    await page.locator('.compact-profile__trigger:visible').first().click();
    const logoutButton = page.locator('[data-auth="logout"]:visible').first();
    await expect(logoutButton).toBeVisible();
    await expect(page.locator('[data-auth="login"]').first()).toBeHidden();

    await page.waitForFunction((storageKey) => {
      return !!(window as any).CE_STATE?.session?.user?.id && !!localStorage.getItem(storageKey);
    }, 'ce_auth_session_v1');

    const currentSessionEmail = await page.evaluate(() => {
      const stub = (window as any).__supabaseStub;
      return stub?.state?.currentSession?.user?.email || null;
    });
    expect(currentSessionEmail).toBe(credentials.email);

    const queueLength = await page.evaluate(() => {
      const stub = (window as any).__supabaseStub;
      return Array.isArray(stub?.getUserQueue) ? stub.getUserQueue.length : null;
    });
    expect(queueLength).toBe(0);

    await page.evaluate(() => {
      const stub = (window as any).__supabaseStub;
      if (stub) {
        stub.initialSessionEventDelay = undefined;
        if (Array.isArray(stub.getUserQueue)) {
          stub.getUserQueue.length = 0;
        }
        if (typeof stub.onReady === 'function') {
          stub.onReady = undefined;
        }
      }
    });
  });
});
