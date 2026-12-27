import { expect, test } from './fixtures';

test.describe('V5 replaces the legacy home walkthrough', () => {
  for (const language of ['pl', 'en', 'he']) {
    test('direct access without tutorial in ' + language, async ({ page }) => {
      await page.goto('/index.html?lang=' + language);
      await expect(page.locator('#services .service')).toHaveCount(4);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('#tutorialHelpButton, .tutorial-overlay, .tutorial-button-next, script[src*="tutorial"]')).toHaveCount(0);
      await page.locator('#cats .places17').click();
      await expect(page.locator('#modal input.search')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#modal')).toBeHidden();
    });
  }
});
