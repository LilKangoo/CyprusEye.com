import { expect, test } from './fixtures';
import { enableSupabaseStub, resetSupabaseStub, waitForSupabaseStub } from './utils/supabase';
import { disableTutorial } from './utils/disable-tutorial';

test.describe('Auth acceptance tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true }),
    );
    await enableSupabaseStub(page);
    await disableTutorial(page);
    await page.addInitScript(() => {
      window.localStorage.setItem('seenTutorial', 'true');
    });
  });

  test('guest mode toggles UI and persists across reloads', async ({ page }) => {
    await page.goto('/auth/');
    await waitForSupabaseStub(page);
    await resetSupabaseStub(page);

    await page.click('[data-auth-tab=guest]');
    await page.click('#btn-guest');
    await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/index.html');

    await page.waitForFunction(() => document.documentElement.dataset.authState === 'guest');

    const guestActive = await page.evaluate(() => {
      try {
        const raw = window.localStorage.getItem('ce_guest');
        const parsed = raw ? JSON.parse(raw) : null;
        return Boolean(parsed?.active);
      } catch {
        return false;
      }
    });
    expect(guestActive).toBe(true);

    await expect(
      page.locator('[data-do="account()"]:visible,[data-open-auth]:visible').first(),
    ).toBeVisible();
    await expect(page.locator('[data-auth="logout"]:visible').first()).toBeHidden();

    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.authState === 'guest');

    const guestState = await page.evaluate(() => (window as any).CE_STATE?.guest?.active ?? false);
    expect(guestState).toBe(true);

    await page.goto('/packing.html');
    const packingPanel = page.locator('.packing-panel');
    await expect(packingPanel).toBeVisible();
    await expect(page.locator('#packingChecklist')).toBeVisible();

    await page.goto('/tasks.html');
    const tasksPanel = page.locator('.tasks-panel');
    await expect(tasksPanel).toBeVisible();
    await expect(page.locator('#tasksView')).toBeVisible();
  });

  test('registration uses Supabase client without leaking credentials in URL', async ({ page }) => {
    await page.goto('/auth/');
    await waitForSupabaseStub(page);
    await resetSupabaseStub(page);

    const email = `new-user-${Date.now()}@example.com`;
    await page.click('[data-auth-tab="register"]');
    await page.fill('#form-register input[name="firstName"]', 'Nowy');
    await page.fill('#form-register input[name="email"]', email);
    await page.fill('#form-register input[name="password"]', 'SekretneHaslo1');
    await page.fill('#form-register input[name="passwordConfirm"]', 'SekretneHaslo1');
    await page.fill('#registerUsername', 'QAtest123');
    await page.click('#form-register button[type="submit"]');

    const toast = page.getByRole('status').filter({ hasText: /Konto zostało utworzone|Account created/ });
    await expect(toast).toContainText(/Konto zostało utworzone|Sprawdź e-mail|Account created/);
    expect([...new URL(page.url()).searchParams.keys()].filter((k) => k !== 'lang')).toEqual([]);

    const stubState = await page.evaluate(() => {
      const stub = (window as any).__supabaseStub;
      return {
        users: stub.state.users,
        profiles: stub.state.profiles,
      };
    });
    const user = stubState.users[email];
    expect(user).toBeTruthy();
    const profile = user ? stubState.profiles[user.id] : null;
    expect(profile).toBeTruthy();
  });

  test('login updates UI, avoids 405 responses, and unlocks account dashboard', async ({ page }) => {
    const credentials = {
      email: 'qa@example.com',
      password: 'super-secret',
      profile: { name: 'QA Tester', xp: 420, level: 3 },
      xpEvents: [
        { xp_delta: 50, reason: 'check-in', created_at: '2024-05-01T12:00:00.000Z' },
        { xp_delta: 70, reason: 'quest-complete', created_at: '2024-05-02T15:30:00.000Z' },
      ],
    };

    await page.goto('/auth/');
    await waitForSupabaseStub(page);
    await page.evaluate((data) => {
      const stub = (window as any).__supabaseStub;
      stub.reset();
      stub.seedUser(data);
    }, credentials);

    const disallowedResponses: string[] = [];
    page.on('response', (response) => {
      if (response.status() === 405) {
        disallowedResponses.push(response.url());
      }
    });

    await page.fill('#form-login input[name="email"]', credentials.email);
    await page.fill('#form-login input[name="password"]', credentials.password);
    await Promise.all([
      page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated'),
      page.click('#form-login button[type="submit"]'),
    ]);

    await page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated');
    await expect(page.locator('[data-auth="login"]').first()).toBeHidden();
    await expect(page.locator('[data-auth="logout"]:visible').first()).toBeVisible();
    expect(disallowedResponses).toEqual([]);

    await page.goto('/account/');
    await page.waitForSelector('[data-account-content]:not([hidden])');
    await expect(page.locator('[data-account-email]')).toHaveText(credentials.email);
    await expect(page.locator('[data-account-xp]')).toHaveText(`${credentials.profile.xp}`);
    await expect(page.locator('[data-account-level]')).toHaveText(`${credentials.profile.level}`);
    await expect(page.locator('#xp-events li')).toHaveCount(credentials.xpEvents.length);
  });

  test('account displays only its profile and XP and blocks guest claims before RPC', async ({ page }) => {
    const player = {
      email: 'alice@example.com',
      password: 'top-secret',
      profile: { name: 'Alicja', xp: 150, level: 4 },
      xpEvents: [
        { xp_delta: 30, reason: 'daily-checkin', created_at: '2024-05-10T09:00:00.000Z' },
        { xp_delta: 45, reason: 'quest-bonus', created_at: '2024-05-11T10:15:00.000Z' },
      ],
    };
    const outsider = {
      email: 'mallory@example.com',
      password: 'bad-actor',
      profile: { name: 'Mallory', xp: 999, level: 9 },
      xpEvents: [{ xp_delta: 500, reason: 'should-not-see', created_at: '2024-05-09T12:00:00.000Z' }],
    };

    await page.goto('/auth/');
    await waitForSupabaseStub(page);
    await page.evaluate(
      ({ playerData, outsiderData }) => {
        const stub = (window as any).__supabaseStub;
        stub.reset();
        stub.seedUser(playerData);
        stub.seedUser(outsiderData);
      },
      { playerData: player, outsiderData: outsider },
    );

    await page.fill('#form-login input[name="email"]', player.email);
    await page.fill('#form-login input[name="password"]', player.password);
    await Promise.all([
      page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated'),
      page.click('#form-login button[type="submit"]'),
    ]);

    await page.goto('/account/');
    await page.waitForSelector('#xp-events');
    await expect(page.locator('[data-account-email]')).toHaveText(player.email);
    await expect(page.locator('[data-account-xp]')).toHaveText(`${player.profile.xp}`);
    await expect(page.locator('#xp-events li')).toHaveCount(player.xpEvents.length);
    await expect(page.locator('#xp-events')).not.toContainText('should-not-see');

    if (await page.locator('[data-auth-success-overlay]:visible').count())
      await page.locator('[data-auth-success-overlay]:visible').click();
    if (!(await page.locator('[data-auth=logout]:visible').count()))
      await page.locator('[data-compact-profile-trigger]:visible').first().click();
    await page.locator('[data-auth=logout]:visible').first().click();
    await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/index.html');
    await expect(page.locator('html')).toHaveAttribute('data-auth-state', 'anonymous');

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    const xpResult = await page.evaluate(async () => {
      const mod = await import('/js/xp.js');
      const stub = (window as any).__supabaseStub;
      if (!stub || stub.state.currentSession !== null) throw new Error('Expected anonymous stub session');
      const before = JSON.stringify(stub.state.xpEvents);
      const rpcCount = stub.getRpcCalls().length;
      try {
        await mod.awardPoi('guest-test');
        return { success: true, message: '', rpcObserved: false, unchanged: false };
      } catch (error) {
        const calls = stub.getRpcCalls().slice(rpcCount);
        return {
          success: false,
          message: (error as Error).message,
          rpcObserved: calls.some(
            (call: { name: string; params: { p_poi_id?: string } }) =>
              ['award_poi', 'claim_poi_visit'].includes(call.name) && call.params.p_poi_id === 'guest-test',
          ),
          unchanged: JSON.stringify(stub.state.xpEvents) === before,
        };
      }
    });
    expect(xpResult.success).toBe(false);
    expect(xpResult.message).toContain('login_required');
    expect(xpResult.rpcObserved).toBe(false);
    expect(xpResult.unchanged).toBe(true);
  });

  test('logout clears session state and restores login controls', async ({ page }) => {
    const credentials = {
      email: 'logout@example.com',
      password: 'logout-secret',
      profile: { name: 'Wyloguj', xp: 10, level: 1 },
    };

    await page.goto('/auth/');
    await waitForSupabaseStub(page);
    await page.evaluate((data) => {
      const stub = (window as any).__supabaseStub;
      stub.reset();
      stub.seedUser(data);
    }, credentials);

    await page.fill('#form-login input[name="email"]', credentials.email);
    await page.fill('#form-login input[name="password"]', credentials.password);
    await Promise.all([
      page.waitForFunction(() => document.documentElement.dataset.authState === 'authenticated'),
      page.click('#form-login button[type="submit"]'),
    ]);

    await expect(page.locator('[data-auth="user-only"]').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-auth-state', 'authenticated');
    if (await page.locator('[data-auth-success-overlay]:visible').count())
      await page.locator('[data-auth-success-overlay]:visible').click();
    if (!(await page.locator('[data-auth=logout]:visible').count()))
      await page.locator('[data-compact-profile-trigger]:visible').first().click();
    await page.locator('[data-auth=logout]:visible').first().click();
    await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/index.html');

    await expect(page.locator('html')).toHaveAttribute('data-auth-state', 'anonymous');

    const localState = await page.evaluate(() => ({
      guest: window.localStorage.getItem('ce_guest'),
      session: (window as any).CE_STATE?.session ?? null,
    }));
    expect(localState.guest).toBeNull();
    expect(localState.session).toBeFalsy();
  });
});
