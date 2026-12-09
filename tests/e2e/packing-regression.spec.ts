import { expect, test } from './fixtures';

test.describe('Packing planner regressions', () => {
  test('shows seasons and changes checklist without unrelated rental scripts', async ({ page }) => {
    const rentalRequests: string[] = [];
    page.on('request', request => {
      if (new URL(request.url()).pathname === '/car-rental.js') rentalRequests.push(request.url());
    });
    await page.addInitScript(() => {
      document.addEventListener('wakacjecypr:languagechange', event => {
        (window as any).__packingLanguageReady = (event as CustomEvent).detail.language;
      });
    });
    await page.goto('/packing.html?lang=pl');
    await expect(page.locator('#packingView')).toBeVisible();
    await page.waitForFunction(() => (window as any).__packingLanguageReady === 'pl');
    const heading = page.locator('#packingChecklist .packing-season-header h3');
    await expect(heading).not.toBeEmpty();
    const initialHeading = await heading.textContent();
    const target = page.locator('#packingSeasonToggle button[aria-selected="false"]').first();
    await expect(target).toBeVisible();
    const targetId = await target.getAttribute('id');
    expect(targetId).toBeTruthy();
    await target.click();
    await expect(page.locator(`[id="${targetId}"]`)).toHaveAttribute('aria-selected', 'true');
    await expect(heading).not.toHaveText(initialHeading || '');
    const universalList = page.locator('#packingChecklist .packing-list-section').first();
    await expect(universalList).toContainText('Uniwersalne');
    const firstItem = universalList.locator('input[type="checkbox"]').first();
    await firstItem.check();
    await expect(firstItem).toBeChecked();
    // A repeated notification with unchanged translations must retain the actual
    // checkbox node and its state, not just recreate an identical-looking list.
    const unchangedNode = await firstItem.elementHandle();
    await page.evaluate(() => window.dispatchEvent(new Event('i18n:updated')));
    expect(await firstItem.evaluate((node, original) => node === original, unchangedNode)).toBe(true);
    await expect(firstItem).toBeChecked();
    await unchangedNode?.dispose();
    await expect(page.locator('script[src*="car-rental.js"]')).toHaveCount(0);
    expect(rentalRequests).toEqual([]);

    // A real language change must still update checklist and navigation after
    // the initial early rendering and memoized translation pass.
    await page.evaluate(() => (window as any).appI18n.setLanguage('en'));
    await page.waitForFunction(() => (window as any).__packingLanguageReady === 'en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(universalList.locator('h4')).toHaveText('Universal essentials');
    await expect(firstItem).toBeChecked();
    await expect(page.locator(`[id="${targetId}"]`)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#openAdventureFromPacking')).toHaveAttribute('href', /lang=en/);
  });
});
