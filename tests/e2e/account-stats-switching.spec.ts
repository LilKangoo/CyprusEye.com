import { expect, test } from './fixtures';
import { disableTutorial } from './utils/disable-tutorial';
import { enableSupabaseStub, resetSupabaseStub, waitForSupabaseStub } from './utils/supabase';

test.describe('Account stats switching', () => {
  test.beforeEach(async ({ page }) => {
    await enableSupabaseStub(page);
    await disableTutorial(page);
  });

  test.afterEach(async ({ page }) => {
    await resetSupabaseStub(page);
  });

  test('account stats refresh when switching between guest and authenticated sessions', async ({ page }) => {
    // The local Supabase fixture is reachable even on a loopback-only CI runner.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
      window.localStorage.setItem('ce_guest', JSON.stringify({ active: true, since: Date.now() }));
    });

    await page.goto('/index.html');
    await page.waitForFunction(() => document.readyState === 'complete');
    await waitForSupabaseStub(page);
    // Initial session restoration must finish before the guest signs in.
    await page.waitForFunction(() => typeof (window as any).waitForAuthReady === 'function');
    await page.evaluate(() => (window as any).waitForAuthReady().then(() => undefined));
    await page.evaluate(() => {
      const stub = (window as any).__supabaseStub;
      if (!stub?.seedUser) throw new Error('Missing test auth client');
      stub.reset();
      stub.seedUser({
        email: 'qa@example.com',
        password: 'super-secret',
        profile: { name: 'QA Account', xp: 275, level: 3, visited_places: ['a', 'b'] },
      });
    });
    await page.waitForFunction(() => document.documentElement.dataset.authState === 'guest');

    await expect(page.locator('#headerXpPoints')).toHaveText('0');
    await expect(page.locator('#headerBadgesCount')).toHaveText('0');

    await page.evaluate(async () => {
      const { data, error } = await (window as any).getSupabase().auth.signInWithPassword({
        email: 'qa@example.com',
        password: 'super-secret',
      });
      if (error || !data?.session?.user) throw new Error(error?.message || 'Missing signed-in session');
    });

    await page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated');
    await expect(page.locator('#headerXpPoints')).toHaveText('275');
    await expect(page.locator('#headerBadgesCount')).toHaveText('2');

    await page.evaluate(async () => {
      await (window as any).getSupabase().auth.signOut();
    });

    await page.waitForFunction(() => document.documentElement.dataset.authState === 'guest');
    await expect(page.locator('#headerXpPoints')).toHaveText('0');
    await expect(page.locator('#headerBadgesCount')).toHaveText('0');
  });

  test('offline guest keeps zero stats when the auth client cannot connect', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
      localStorage.setItem('ce_guest', JSON.stringify({ active: true, since: Date.now() }));
    });
    await page.goto('/index.html');
    await expect(page.locator('html')).toHaveAttribute('data-auth-state', 'guest');
    await expect(page.locator('#headerXpPoints')).toHaveText('0');
    await expect(page.locator('#headerBadgesCount')).toHaveText('0');
    expect(await page.evaluate(() => (window as any).CE_STATE?.session?.user ?? null)).toBeNull();
  });
});
