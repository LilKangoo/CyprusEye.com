import { expect, test } from './fixtures';
import { disableTutorial } from './utils/disable-tutorial';

test.describe('Home page regressions', () => {
  test.beforeEach(async ({ page }) => {
    await disableTutorial(page);
    await page.addInitScript(() => {
      (window as any).__supabaseStub = {
        onReady(stub: any) {
          stub.state.tables.recommendations = [
            {
              id: 'one',
              title_pl: 'Wyspa',
              active: true,
              featured: true,
              category_id: 'one',
              latitude: 35,
              longitude: 33,
            },
          ];
          stub.state.tables.recommendation_categories = [{ id: 'one', active: true, name_pl: 'Natura' }];
        },
      };
    });
    await page.goto('/index.html?lang=pl');
    await page.waitForSelector('body[data-seo-page="home"]');
  });

  test('displays the interactive map container', async ({ page }) => {
    const map = page.locator('#map:visible').first();
    await expect(map).toBeVisible();

    const boundingBox = await map.boundingBox();
    expect(boundingBox?.height ?? 0).toBeGreaterThan(200);
    expect(boundingBox?.width ?? 0).toBeGreaterThan(200);
  });

  test('displays recommendation cards section', async ({ page }) => {
    // The explorer modal was replaced with inline recommendations section
    await expect(page.getByText('Polecane na wyspie', { exact: true }).first()).toBeVisible({ timeout: 15000 });
  });

  test('SOS quick access button reveals emergency information', async ({ page }) => {
    const sosButton = page.locator('.sos:visible').first();
    await sosButton.click();

    const sosModal = page.locator('#sosModal');
    await expect(sosModal).toBeVisible();
    await expect(sosModal).toContainText('112');
  });
});
