import { expect, test } from './fixtures';
import { disableTutorial } from './utils/disable-tutorial';

test('SOS modal opens and closes via the close button and Escape key', async ({ page }) => {
  await disableTutorial(page);
  await page.goto('/index.html');
  await page.waitForSelector('.sos:visible');

  const modal = page.locator('#sosModal');
  const openButton = page.locator('.sos:visible').first();
  const closeButton = page.locator('#sosClose');

  await openButton.click();
  await expect(modal).toBeVisible();

  await closeButton.click();
  await expect(modal).toBeHidden();

  await openButton.click();
  await expect(modal).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
});
