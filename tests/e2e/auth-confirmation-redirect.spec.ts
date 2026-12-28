import { expect, test } from './fixtures';
import { Page } from '@playwright/test';
import { disableTutorial } from './utils/disable-tutorial';
import { enableSupabaseStub, resetSupabaseStub, waitForSupabaseStub } from './utils/supabase';

test.describe('Auth confirmation redirect', () => {
  const TEST_USER = {
    email: 'michael@example.com',
    password: 'super-secret-password',
    name: 'Michael',
  };

  async function seedAuthenticatedUser(page: Page) {
    await waitForSupabaseStub(page);
    await page.evaluate(({ email, password, name }) => {
      const stub = (window as any).__supabaseStub;
      stub.seedUser({
        email,
        password,
        profile: { username: name, name },
      });
    }, TEST_USER);

    await page.waitForFunction(() => (window as any).getSupabase?.()?.auth?.signInWithPassword);
    await page.evaluate(async ({ email, password }) => {
      await (window as any).getSupabase().auth.signInWithPassword({ email, password });
    }, TEST_USER);

    await page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated');
  }

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true }),
    );
    await enableSupabaseStub(page);
    await disableTutorial(page);
  });

  test.afterEach(async ({ page }) => {
    await resetSupabaseStub(page);
  });

  test('return link opens home and keeps the session across pages', async ({ page }) => {
    await page.goto('/auth/index.html');
    await seedAuthenticatedUser(page);
    await page.evaluate(() => {
      const stub = (window as any).__supabaseStub;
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
    });
    await page.waitForTimeout(500);

    if (await page.locator('[data-auth-success-overlay]:visible').count())
      await page.locator('[data-auth-success-overlay]:visible').click();
    await page.waitForSelector('.auth-page__return', {
      state: 'visible',
    });

    await Promise.all([page.waitForNavigation(), page.click('.auth-page__return')]);

    const currentUrl = new URL(page.url());
    expect(['/', '/index.html']).toContain(currentUrl.pathname);

    await waitForSupabaseStub(page);
    await page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated');
    await expect(page.locator('.compact-header__profile').first()).toContainText(TEST_USER.name);

    await page.goto('/tasks.html');
    await waitForSupabaseStub(page);
    await page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated');
    await expect(page.locator('.compact-header__profile').first()).toContainText(TEST_USER.name);
  });
});
