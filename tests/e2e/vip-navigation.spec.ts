import { expect, test } from './fixtures';
test('Individual trips open the current booking form from home and the legacy VIP URL remains accessible', async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as any).__supabaseStub = {
      onReady(stub: any) {
        stub.state.tables.trips = [
          {
            id: 'bd29bf9d-8dde-4611-ad7b-b5df595a5f89',
            title: 'Foto Wyjazd Indywidualny 5h',
            title_i18n: { pl: 'Foto Wyjazd Indywidualny 5h' },
            slug: 'wyjazd-indywidualny-5h',
            is_published: true,
            pricing_model: 'base_plus_extra',
            included_people: 4,
            price_base: 400,
          },
        ];
      },
    };
  });
  await page.goto('/index.html?lang=pl');
  const offer = page
    .locator('#rail-tripsHomeGrid')
    .getByText(/Wyjazd Indywidualny/)
    .first();
  await expect(offer).toBeVisible();
  await offer.click();
  await expect(page.locator('#bookingForm')).toBeVisible();
  await expect(page.locator('#modalTripTitle')).toContainText('Wyjazd Indywidualny');
  await page.goto('/vip.html');
  await expect(page).toHaveURL(/\/vip\.html/);
  await expect(page.locator('#vipView h1')).toBeVisible();
});
