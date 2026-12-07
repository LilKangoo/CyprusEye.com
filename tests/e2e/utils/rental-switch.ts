import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export async function setRentalSwitch(page: Page, id: string, checked: boolean) {
  const input = page.locator(`#${id}`);
  if ((await input.isChecked()) !== checked) {
    const label = page.locator(`label[for="${id}"], label:has(#${id})`);
    await label.click();
  }
  await expect(input).toBeChecked({ checked });
}
