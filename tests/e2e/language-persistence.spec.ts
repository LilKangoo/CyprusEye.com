import { expect, test } from './fixtures';
import { disableTutorial } from './utils/disable-tutorial';

test('language selection persists between packing and achievements pages', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__supabaseStub = {
      onReady(stub: any) {
        const u = stub.seedUser({
          email: 'lang@example.com',
          password: 'OfflineTest1',
          profile: { name: 'Lang' },
        });
        stub.setSession(u);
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
      },
    };
  });
  await disableTutorial(page);
  await page.goto('/packing.html');
  const languageToggle = page.locator('[data-language-toggle]').first();
  await languageToggle.waitFor();

  await expect(page.locator('html')).toHaveAttribute('lang', /en|pl/);

  const initialLanguage = (await page.locator('html').getAttribute('lang')) ?? 'pl';
  const targetLanguage = initialLanguage === 'pl' ? 'en' : 'pl';

  const targetPill = languageToggle.locator(`[data-language-pill="${targetLanguage}"]`);
  await targetPill.waitFor();
  await targetPill.click();

  await page.waitForFunction((lang) => document.documentElement.lang === lang, targetLanguage);
  await expect(targetPill).toHaveAttribute('aria-pressed', 'true');

  await page.waitForTimeout(700);
  const achievementsLink = page.locator('a[data-ce-route=achievements]:visible').first();
  await Promise.all([page.waitForNavigation(), achievementsLink.click()]);

  const toggleAfterNav = page.locator('[data-language-toggle]').first();
  await toggleAfterNav.waitFor({ state: 'attached' });
  await expect(page).toHaveURL(/achievements\.html/);
  await expect(page.locator('html')).toHaveAttribute('lang', targetLanguage);
  await expect(toggleAfterNav.locator(`[data-language-pill="${targetLanguage}"]`)).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.goto('/packing.html');
  const toggleAfterReturn = page.locator('[data-language-toggle]').first();
  await toggleAfterReturn.waitFor();
  await expect(page.locator('html')).toHaveAttribute('lang', targetLanguage);
  await expect(toggleAfterReturn.locator(`[data-language-pill="${targetLanguage}"]`)).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
