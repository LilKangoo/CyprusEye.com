/**
 * Shop Admin CRUD Tests
 * 
 * Comprehensive tests for all shop management functionality in admin panel:
 * - Categories: hierarchical, i18n, images, SEO
 * - Vendors: contact info, commission, stats
 * - Discounts: all types, validity rules, usage limits
 * - Shipping: zones, methods, classes, tax classes
 * - Customer Groups: pricing tiers
 * - Attributes: product variations
 */

import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { enableSupabaseStub } from './utils/supabase';

const ADMIN_URL = '/admin/dashboard.html';

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Shop Admin tests require a local application URL');
  const app = new URL(baseURL);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(app.hostname)) {
    throw new Error('Shop Admin tests are restricted to a loopback application URL');
  }
  await page.route('**/*', route => new URL(route.request().url()).origin === app.origin
    ? route.continue()
    : route.abort());
  await page.clock.setFixedTime(new Date('2026-09-10T12:00:00Z'));
  await page.addInitScript(() => {
    (window as any).__supabaseStub = {
      ...(window as any).__supabaseStub,
      onReady(stub: any) {
        const profile = {
          id: 'shop-admin', email: 'shop.admin@example.invalid', username: 'testshopadmin',
          name: 'Shop Admin', is_admin: true,
        };
        stub.seedUser({ email: profile.email, password: 'offline-shop-test', profile });
        stub.seedTable('profiles', [profile]);
        stub.seedTable('admin_users_overview', [profile]);
        stub.seedTable('site_settings', [{ id: 1, force_refresh_version: 0 }]);
        stub.seedTable('shop_categories', [
          { id: 'category-test', name: 'Testowa półka', slug: 'test-shelf', sort_order: 0, is_active: true },
          { id: 'category-child', name: 'Akcesoria', slug: 'accessories', sort_order: 1, is_active: false, parent_id: 'category-test', parent: { name: 'Testowa półka' } },
        ]);
        stub.seedTable('shop_vendors', [
          { id: 'vendor-test', name: 'Testowy sprzedawca', slug: 'test-seller', is_active: true },
          { id: 'vendor-inactive', name: 'Archiwalny sprzedawca', slug: 'archived-seller', is_active: false },
        ]);
        stub.seedTable('shop_discounts', [
          { id: 'discount-active', code: 'ONLINE10', discount_type: 'percentage', discount_value: 10, is_active: true },
          { id: 'discount-expired', code: 'EXPIRED5', discount_type: 'fixed', discount_value: 5, is_active: true, expires_at: '2026-09-01T00:00:00Z' },
        ]);
        stub.seedTable('shop_shipping_zones', [
          { id: 'zone-europe', name: 'Europa', countries: ['PL', 'DE'], is_active: true, sort_order: 0, methods: [] },
        ]);
        stub.seedTable('shop_shipping_classes', [{ id: 'shipping-basic', name: 'Zwykła', slug: 'basic', is_active: true }]);
        stub.seedTable('shop_tax_classes', [{ id: 'tax-basic', name: 'Standardowa', slug: 'standard', is_active: true }]);
        stub.seedTable('shop_customer_groups', [{ id: 'group-retail', name: 'Detaliczni', slug: 'retail', is_active: true }]);
        stub.seedTable('shop_attributes', [{ id: 'attribute-size', name: 'Rozmiar', slug: 'size', type: 'select', values: [] }]);
        stub.seedTable('shop_settings', [{ id: 1, shop_name: 'Offline Shop', order_number_prefix: 'TEST', default_currency: 'EUR' }]);
        stub.setSession({ id: profile.id, email: profile.email, user_metadata: { name: profile.name } });
      },
    };
  });
  await enableSupabaseStub(page);
  await page.goto(ADMIN_URL, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('button.admin-nav-item[data-view="shop"]')).toBeVisible();
});

async function navigateToShopTab(page: Page, tab: 'categories' | 'vendors' | 'discounts' | 'shipping' | 'settings' | 'products') {
  await page.locator('button.admin-nav-item[data-view="shop"]').click();
  await expect(page.locator('#viewShop')).toBeVisible();
  await page.locator(`#viewShop [data-shop-tab="${tab}"]`).click();
  if (tab === 'discounts') await page.locator('#btnCouponsToggleAdvanced').click();
  const panel = page.locator(`#shopTab${tab[0].toUpperCase()}${tab.slice(1)}`);
  await expect(panel).toBeVisible();
  const ready: Partial<Record<typeof tab, [string, string]>> = {
    categories: ['#shopCategoriesTableBody', 'Testowa półka'],
    vendors: ['#shopVendorsTableBody', 'Testowy sprzedawca'],
    discounts: ['#shopDiscountsTableBody', 'ONLINE10'],
    shipping: ['#shopShippingZonesContainer', 'Europa'],
  };
  const row = ready[tab];
  if (row) await expect(panel.locator(row[0])).toContainText(row[1]);
  if (tab === 'discounts') await expect(page.locator('#couponsCenterShopTab').locator(panel)).toBeVisible();
  if (tab === 'settings') await expect(panel.locator('#shopSettingName')).toHaveValue('Offline Shop');
}

// =====================================================
// CATEGORIES CRUD TESTS
// =====================================================
test.describe('Shop Categories CRUD', () => {
  
  test.beforeEach(async ({ page }) => {
    await navigateToShopTab(page, 'categories');
  });

  test('should display categories table with correct columns', async ({ page }) => {
    // Expected columns: Obraz, Nazwa, Slug, Nadrzędna, Produkty, Kolejność, Status, Akcje
    const headers = await page.locator('#shopCategoriesTable th').allTextContents();
    expect(headers).toContain('Obraz');
    expect(headers).toContain('Nazwa');
    expect(headers).toContain('Slug');
    expect(headers).toContain('Kategoria nadrzędna');
    expect(headers).toContain('Produkty');
    expect(headers).toContain('Kolejność');
    expect(headers).toContain('Status');
    expect(headers).toContain('Akcje');
  });

  test('should open new category modal with correct fields', async ({ page }) => {
    await page.locator('#btnAddShopCategory').click();
    await page.waitForSelector('#shopCategoryModal', { state: 'visible' });
    
    // Check modal title
    const title = await page.locator('#shopCategoryModalTitle').textContent();
    expect(title).toBe('Nowa kategoria');
    
    // Check required fields exist
    await expect(page.locator('#shopCategoryName')).toBeVisible();
    await expect(page.locator('#shopCategoryNameEn')).toBeVisible();
    await expect(page.locator('#shopCategoryDescription')).toBeVisible();
    await expect(page.locator('#shopCategoryDescriptionEn')).toBeVisible();
    await expect(page.locator('#shopCategorySlug')).toBeVisible();
    await expect(page.locator('#shopCategoryParent')).toBeVisible();
    await expect(page.locator('#shopCategorySortOrder')).toBeVisible();
    await expect(page.locator('#shopCategoryImage')).toBeVisible();
    await expect(page.locator('#shopCategoryActive')).toBeVisible();
  });

  test('should validate required fields on category form', async ({ page }) => {
    await page.locator('#btnAddShopCategory').click();
    await page.waitForSelector('#shopCategoryModal', { state: 'visible' });
    
    // Try to submit empty form
    await page.click('button:has-text("Zapisz kategorię")');
    
    // Should show error
    const error = await page.locator('#shopCategoryFormError');
    await expect(error).toBeVisible();
  });

  test('should create category with all fields', async ({ page }) => {
    await page.locator('#btnAddShopCategory').click();
    await page.waitForSelector('#shopCategoryModal', { state: 'visible' });
    
    // Fill Polish content
    await page.fill('#shopCategoryName', 'Testowa Kategoria');
    await page.fill('#shopCategoryDescription', 'Opis testowej kategorii');
    
    // Switch to English tab
    await page.locator('#shopCategoryModal button[data-lang="en"]').click();
    await page.fill('#shopCategoryNameEn', 'Test Category');
    await page.fill('#shopCategoryDescriptionEn', 'Test category description');
    
    // Fill common fields
    await page.fill('#shopCategorySlug', 'test-category');
    await page.fill('#shopCategorySortOrder', '10');
    await page.fill('#shopCategoryImage', 'https://example.com/image.jpg');
    
    // Submit
    await page.click('button:has-text("Zapisz kategorię")');
    
    // Modal should close
    await expect(page.locator('#shopCategoryModal')).toBeHidden();
    
    // New category should appear in table
    await expect(page.locator('td:has-text("Testowa Kategoria")')).toBeVisible();
  });

  test('should filter categories by status', async ({ page }) => {
    const statusFilter = page.locator('#shopCategoryStatusFilter');
    await expect(statusFilter).toBeVisible();
    
    // Filter by active only
    await statusFilter.selectOption('active');
    await expect(page.locator('#shopCategoriesTableBody .badge')).toHaveCount(1);
    
    // All visible badges should be "Aktywna"
    const badges = await page.locator('#shopCategoriesTableBody .badge').allTextContents();
    badges.forEach(badge => {
      expect(badge).toBe('Aktywna');
    });
  });

  test('should filter categories by parent level', async ({ page }) => {
    const parentFilter = page.locator('#shopCategoryParentFilter');
    await expect(parentFilter).toBeVisible();
    
    // Filter by root categories only
    await parentFilter.selectOption('root');
    await expect(page.locator('#shopCategoriesTableBody tr')).toHaveCount(1);
    
    // No "↳" symbol should be visible (indicates child category)
    const parentCells = await page.locator('#shopCategoriesTableBody tr td:nth-child(4)').allTextContents();
    parentCells.forEach(cell => {
      expect(cell.trim()).toBe('—');
    });
  });

  test('should search categories by name', async ({ page }) => {
    const searchInput = page.locator('#shopCategorySearch');
    await expect(searchInput).toBeVisible();
    
    await searchInput.fill('test');
    await expect(page.locator('#shopCategoriesTableBody tr')).toHaveCount(1);
    
    // All visible categories should contain "test" in name
    const names = await page.locator('#shopCategoriesTableBody tr td:nth-child(2)').allTextContents();
    names.forEach(name => {
      expect(name.toLowerCase()).toContain('test');
    });
  });

  test('should edit existing category', async ({ page }) => {
    // Click edit on first category
    await page.click('#shopCategoriesTableBody tr:first-child button[title="Edytuj"]');
    await page.waitForSelector('#shopCategoryModal', { state: 'visible' });
    
    // Title should indicate editing
    const title = await page.locator('#shopCategoryModalTitle').textContent();
    expect(title).toBe('Edytuj kategorię');
    
    // Form should be populated
    const name = await page.locator('#shopCategoryName').inputValue();
    expect(name).not.toBe('');
  });

  test('should delete category with confirmation', async ({ page }) => {
    // Count categories before
    const countBefore = await page.locator('#shopCategoriesTableBody tr').count();
    
    // Mock window.confirm
    page.on('dialog', async dialog => {
      expect(dialog.type()).toBe('confirm');
      await dialog.accept();
    });
    
    // Click delete on first category
    await page.click('#shopCategoriesTableBody tr:first-child button:has-text("🗑️")');
    
    await expect(page.locator('#shopCategoriesTableBody tr')).toHaveCount(countBefore - 1);
  });
});

// =====================================================
// VENDORS CRUD TESTS
// =====================================================
test.describe('Shop Vendors CRUD', () => {
  
  test.beforeEach(async ({ page }) => {
    await navigateToShopTab(page, 'vendors');
  });

  test('should display vendors table with correct columns', async ({ page }) => {
    // Expected: Logo, Nazwa, Email, Produkty, Sprzedaż, Przychód, Prowizja, Status, Akcje
    const headers = await page.locator('#shopVendorsTable th').allTextContents();
    expect(headers).toContain('Logo');
    expect(headers).toContain('Nazwa');
    expect(headers).toContain('Email');
    expect(headers).toContain('Produkty');
    expect(headers).toContain('Sprzedaż');
    expect(headers).toContain('Przychód');
    expect(headers).toContain('Prowizja');
    expect(headers).toContain('Status');
    expect(headers).toContain('Akcje');
  });

  test('should open new vendor modal with all fields', async ({ page }) => {
    await page.locator('#btnAddShopVendor').click();
    await page.waitForSelector('#shopVendorModal', { state: 'visible' });
    
    // Check title
    const title = await page.locator('#shopVendorModalTitle').textContent();
    expect(title).toBe('Nowy vendor');
    
    // Check fields - Polish tab
    await expect(page.locator('#shopVendorName')).toBeVisible();
    await expect(page.locator('#shopVendorDescription')).toBeVisible();
    
    // Common fields
    await expect(page.locator('#shopVendorSlug')).toBeVisible();
    await expect(page.locator('#shopVendorEmail')).toBeVisible();
    await expect(page.locator('#shopVendorPhone')).toBeVisible();
    await expect(page.locator('#shopVendorCommission')).toBeVisible();
    await expect(page.locator('#shopVendorWebsite')).toBeVisible();
    await expect(page.locator('#shopVendorLogo')).toBeVisible();
    await expect(page.locator('#shopVendorActive')).toBeVisible();
  });

  test('should create vendor with full contact info', async ({ page }) => {
    await page.locator('#btnAddShopVendor').click();
    await page.waitForSelector('#shopVendorModal', { state: 'visible' });
    
    // Fill form
    await page.fill('#shopVendorName', 'Testowy Dostawca');
    await page.fill('#shopVendorDescription', 'Opis testowego dostawcy');
    
    // Switch to English
    await page.locator('#shopVendorModal button[data-lang="en"]').click();
    await page.fill('#shopVendorNameEn', 'Test Vendor');
    await page.fill('#shopVendorDescriptionEn', 'Test vendor description');
    
    // Common fields
    await page.fill('#shopVendorSlug', 'test-vendor');
    await page.fill('#shopVendorEmail', 'vendor@test.com');
    await page.fill('#shopVendorPhone', '+48 123 456 789');
    await page.fill('#shopVendorCommission', '15');
    await page.fill('#shopVendorWebsite', 'https://vendor.test.com');
    await page.fill('#shopVendorLogo', 'https://example.com/logo.png');
    
    // Submit
    await page.click('button:has-text("Zapisz dostawcę")');
    
    // Should close and refresh
    await expect(page.locator('#shopVendorModal')).toBeHidden();
    await expect(page.locator('td:has-text("Testowy Dostawca")')).toBeVisible();
  });

  test('should filter vendors by status', async ({ page }) => {
    const statusFilter = page.locator('#shopVendorStatusFilter');
    await expect(statusFilter).toBeVisible();
    
    await statusFilter.selectOption('active');
    await expect(page.locator('#shopVendorsTableBody .badge')).toHaveCount(1);
    
    const badges = await page.locator('#shopVendorsTableBody .badge').allTextContents();
    badges.forEach(badge => {
      expect(badge).toBe('Aktywny');
    });
  });

  test('should search vendors by name', async ({ page }) => {
    const searchInput = page.locator('#shopVendorSearch');
    await expect(searchInput).toBeVisible();
    
    await searchInput.fill('test');
    await expect(page.locator('#shopVendorsTableBody tr')).toHaveCount(1);
    
    const names = await page.locator('#shopVendorsTableBody tr td:nth-child(2)').allTextContents();
    names.forEach(name => {
      expect(name.toLowerCase()).toContain('test');
    });
  });
});

// =====================================================
// DISCOUNTS CRUD TESTS
// =====================================================
test.describe('Shop Discounts CRUD', () => {
  
  test.beforeEach(async ({ page }) => {
    await navigateToShopTab(page, 'discounts');
  });

  test('should display discounts table with correct columns', async ({ page }) => {
    // Expected: Kod, Nazwa, Typ, Wartość, Użycia, Min. kwota, Ważność, Status, Akcje
    const headers = await page.locator('#shopDiscountsTable th').allTextContents();
    expect(headers).toContain('Kod');
    expect(headers).toContain('Nazwa');
    expect(headers).toContain('Typ');
    expect(headers).toContain('Wartość');
    expect(headers).toContain('Użycia');
    expect(headers).toContain('Min. kwota');
    expect(headers).toContain('Ważność');
    expect(headers).toContain('Status');
    expect(headers).toContain('Akcje');
  });

  test('should open new discount modal with all fields', async ({ page }) => {
    await page.locator('#btnAddShopDiscount').click();
    await page.waitForSelector('#shopDiscountModal', { state: 'visible' });
    
    // Check title
    const title = await page.locator('#shopDiscountModalTitle').textContent();
    expect(title).toBe('Nowy rabat');
    
    // Check fields
    await expect(page.locator('#shopDiscountCode')).toBeVisible();
    await expect(page.locator('#shopDiscountDescription')).toBeVisible();
    await expect(page.locator('#shopDiscountType')).toBeVisible();
    await expect(page.locator('#shopDiscountValue')).toBeVisible();
    await expect(page.locator('#shopDiscountMinOrder')).toBeVisible();
    await expect(page.locator('#shopDiscountMaxDiscount')).toBeVisible();
    await expect(page.locator('#shopDiscountUsageLimit')).toBeVisible();
    await expect(page.locator('#shopDiscountPerUserLimit')).toBeVisible();
    await expect(page.locator('#shopDiscountStartDate')).toBeVisible();
    await expect(page.locator('#shopDiscountExpiryDate')).toBeVisible();
    await expect(page.locator('#shopDiscountActive')).toBeVisible();
  });

  test('should have correct discount type options', async ({ page }) => {
    await page.locator('#btnAddShopDiscount').click();
    await page.waitForSelector('#shopDiscountModal', { state: 'visible' });
    
    const options = await page.locator('#shopDiscountType option').allTextContents();
    expect(options).toContain('Procentowy (%)');
    expect(options).toContain('Kwotowy (€)');
    expect(options).toContain('Darmowa wysyłka');
  });

  test('should create percentage discount', async ({ page }) => {
    await page.locator('#btnAddShopDiscount').click();
    await page.waitForSelector('#shopDiscountModal', { state: 'visible' });
    
    await page.fill('#shopDiscountCode', 'TEST20');
    await page.fill('#shopDiscountDescription', 'Testowy rabat 20%');
    await page.selectOption('#shopDiscountType', 'percentage');
    await page.fill('#shopDiscountValue', '20');
    await page.fill('#shopDiscountMinOrder', '50');
    
    await page.click('button:has-text("Zapisz kod")');
    
    await expect(page.locator('#shopDiscountModal')).toBeHidden();
    await expect(page.locator('code:has-text("TEST20")')).toBeVisible();
  });

  test('should create fixed amount discount', async ({ page }) => {
    await page.locator('#btnAddShopDiscount').click();
    await page.waitForSelector('#shopDiscountModal', { state: 'visible' });
    
    await page.fill('#shopDiscountCode', 'SAVE10');
    await page.selectOption('#shopDiscountType', 'fixed');
    await page.fill('#shopDiscountValue', '10');
    
    await page.click('button:has-text("Zapisz kod")');
    
    await expect(page.locator('#shopDiscountModal')).toBeHidden();
  });

  test('should create free shipping discount', async ({ page }) => {
    await page.locator('#btnAddShopDiscount').click();
    await page.waitForSelector('#shopDiscountModal', { state: 'visible' });
    
    await page.fill('#shopDiscountCode', 'FREESHIP');
    await page.selectOption('#shopDiscountType', 'free_shipping');
    await page.fill('#shopDiscountMinOrder', '100');
    
    await page.click('button:has-text("Zapisz kod")');
    
    await expect(page.locator('#shopDiscountModal')).toBeHidden();
  });

  test('should filter discounts by type', async ({ page }) => {
    const typeFilter = page.locator('#shopDiscountTypeFilter');
    await expect(typeFilter).toBeVisible();
    
    await typeFilter.selectOption('percentage');
    await expect(page.locator('#shopDiscountsTableBody tr')).toHaveCount(1);
    
    const types = await page.locator('#shopDiscountsTableBody tr td:nth-child(3)').allTextContents();
    types.forEach(type => {
      expect(type).toBe('Procentowy');
    });
  });

  test('should filter discounts by status', async ({ page }) => {
    const statusFilter = page.locator('#shopDiscountStatusFilter');
    await expect(statusFilter).toBeVisible();
    
    await statusFilter.selectOption('active');
    await expect(page.locator('#shopDiscountsTableBody .badge')).toHaveCount(1);
    
    const badges = await page.locator('#shopDiscountsTableBody .badge').allTextContents();
    badges.forEach(badge => {
      expect(badge).toBe('Aktywny');
    });
  });

  test('should show expired status for past discounts', async ({ page }) => {
    const expiredRow = page.locator('#shopDiscountsTableBody tr').filter({ hasText: 'EXPIRED5' });
    await expect(expiredRow.locator('.badge')).toHaveText('Wygasł');
    await expect(expiredRow).toHaveCSS('opacity', '0.6');
  });
});

// =====================================================
// SHIPPING CRUD TESTS
// =====================================================
test.describe('Shop Shipping CRUD', () => {
  
  test.beforeEach(async ({ page }) => {
    await navigateToShopTab(page, 'shipping');
  });

  test('should display shipping zones section', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Strefy wysyłki/i, level: 3 })).toBeVisible();
    await expect(page.locator('#shopShippingZonesContainer')).toBeVisible();
  });

  test('should display shipping classes section', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Klasy wysyłkowe/i, level: 3 })).toBeVisible();
    await expect(page.locator('#shopShippingClassesTableBody')).toBeVisible();
  });

  test('should display tax classes section', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Klasy podatkowe/i, level: 3 })).toBeVisible();
    await expect(page.locator('#shopTaxClassesTableBody')).toBeVisible();
  });

  test('should display customer groups section', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Grupy klientów/i, level: 3 })).toBeVisible();
    await expect(page.locator('#shopCustomerGroupsTableBody')).toContainText('Detaliczni');
  });

  test('should display product attributes section', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Atrybuty produktów/i, level: 3 })).toBeVisible();
    await expect(page.locator('#shopAttributesTableBody')).toBeVisible();
  });

  test('should open add shipping zone modal', async ({ page }) => {
    await page.locator('#shopTabShipping').getByRole('button', { name: /Nowa strefa/ }).click();
    await page.waitForSelector('#shopShippingZoneModal', { state: 'visible' });
    
    await expect(page.locator('#shippingZoneName')).toBeVisible();
    await expect(page.locator('#shippingZoneCountries')).toBeVisible();
  });

  test('should create shipping zone with methods', async ({ page }) => {
    await page.locator('#shopTabShipping').getByRole('button', { name: /Nowa strefa/ }).click();
    await page.waitForSelector('#shopShippingZoneModal', { state: 'visible' });
    
    await page.fill('#shippingZoneName', 'Strefa Testowa');
    await page.fill('#shippingZoneNameEn', 'Test Zone');
    await page.fill('#shippingZoneCountries', 'PL,DE');
    
    await page.click('button:has-text("Zapisz strefę")');
    
    await expect(page.locator('#shopShippingZoneModal')).toBeHidden();
    const zone = page.locator('#shopShippingZonesContainer .admin-card').filter({ hasText: 'Strefa Testowa' });
    await expect(zone).toContainText('PL, DE');
    await expect(zone.getByRole('button', { name: /Dodaj metodę dostawy/ })).toBeVisible();
  });

  test('should open shipping method modal from zone', async ({ page }) => {
    const zone = page.locator('#shopShippingZonesContainer .admin-card').filter({ hasText: 'Europa' });
    await zone.getByRole('button', { name: /Dodaj metodę dostawy/ }).click();
    const modal = page.locator('#shopShippingMethodModal');
    await expect(modal).toBeVisible();
    await expect(modal.locator('#shippingMethodName')).toBeVisible();
    await expect(modal.locator('#shippingMethodType')).toBeVisible();
    await expect(modal.locator('#shippingMethodCost')).toBeVisible();
  });

  test('should create shipping class', async ({ page }) => {
    await page.locator('button[onclick="showShippingClassForm()"]').click();
    await page.waitForSelector('#shopShippingClassModal', { state: 'visible' });
    
    await page.fill('#shippingClassName', 'Klasa Testowa');
    await page.fill('#shippingClassExtraCost', '5');
    
    await page.locator('#shopShippingClassForm button[type="submit"]').click();
    await expect(page.locator('#shopShippingClassModal')).toBeHidden();
    await expect(page.locator('#shopShippingClassesTableBody')).toContainText('Klasa Testowa');
  });

  test('should create tax class', async ({ page }) => {
    await page.locator('button[onclick="showTaxClassForm()"]').click();
    await page.waitForSelector('#shopTaxClassModal', { state: 'visible' });
    
    await page.fill('#taxClassName', 'VAT 23%');
    
    await page.locator('#shopTaxClassForm button[type="submit"]').click();
    await expect(page.locator('#shopTaxClassModal')).toBeHidden();
    await expect(page.locator('#shopTaxClassesTableBody')).toContainText('VAT 23%');
  });

  test('should create customer group', async ({ page }) => {
    await page.locator('#shopTabShipping').getByRole('button', { name: /Nowa grupa/ }).click();
    await page.waitForSelector('#shopCustomerGroupModal', { state: 'visible' });
    
    await page.fill('#customerGroupName', 'Grupa Testowa');
    await page.selectOption('#customerGroupDiscountType', 'percentage');
    await page.fill('#customerGroupDiscountValue', '10');
    
    await page.locator('#shopCustomerGroupForm button[type="submit"]').click();
    await expect(page.locator('#shopCustomerGroupModal')).toBeHidden();
    await expect(page.locator('#shopCustomerGroupsTableBody')).toContainText('Grupa Testowa');
  });

  test('should create product attribute', async ({ page }) => {
    await page.locator('#shopTabShipping').getByRole('button', { name: /Nowy atrybut/ }).click();
    await page.waitForSelector('#shopAttributeModal', { state: 'visible' });
    
    await page.fill('#attributeName', 'Kolor');
    await page.selectOption('#attributeType', 'select');
    
    await page.locator('#shopAttributeForm button[type="submit"]').click();
    await expect(page.locator('#shopAttributeModal')).toBeHidden();
    await expect(page.locator('#shopAttributesTableBody')).toContainText('Kolor');
  });
});

// =====================================================
// SETTINGS TESTS
// =====================================================
test.describe('Shop Settings', () => {
  
  test.beforeEach(async ({ page }) => {
    await navigateToShopTab(page, 'settings');
  });

  test('should display all settings sections', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Ustawienia ogólne/i, level: 3 })).toBeVisible();
    await expect(page.getByRole('heading', { name: /XP i Gamifikacja/i, level: 3 })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Recenzje i społeczność/i, level: 3 })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Powiadomienia/i, level: 3 })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Magazyn/i, level: 3 })).toBeVisible();
  });

  test('should have general settings fields', async ({ page }) => {
    await expect(page.locator('#shopSettingName')).toBeVisible();
    await expect(page.locator('#shopSettingEmail')).toBeVisible();
    await expect(page.locator('#shopSettingOrderPrefix')).toBeVisible();
    await expect(page.locator('#shopSettingCurrency')).toBeVisible();
  });

  test('should have XP settings fields', async ({ page }) => {
    await expect(page.locator('#shopSettingXpEnabled')).toBeVisible();
    await expect(page.locator('#shopSettingXpPerEuro')).toBeVisible();
    await expect(page.locator('#shopSettingXpPerReview')).toBeVisible();
  });

  test('should have review settings fields', async ({ page }) => {
    await expect(page.locator('#shopSettingReviewsEnabled')).toBeVisible();
    await expect(page.locator('#shopSettingReviewsModeration')).toBeVisible();
    await expect(page.locator('#shopSettingReviewsVerifiedOnly')).toBeVisible();
  });

  test('should have notification settings fields', async ({ page }) => {
    await expect(page.locator('#shopSettingAbandonedCart')).toBeVisible();
    await expect(page.locator('#shopSettingOrderConfirmation')).toBeVisible();
    await expect(page.locator('#shopSettingShippingNotification')).toBeVisible();
    await expect(page.locator('#shopSettingReviewReminder')).toBeVisible();
  });

  test('should have inventory settings fields', async ({ page }) => {
    await expect(page.locator('#shopSettingLowStockThreshold')).toBeVisible();
    await expect(page.locator('#shopSettingCartReservation')).toBeVisible();
    await expect(page.locator('#shopSettingHideOutOfStock')).toBeVisible();
    await expect(page.locator('#shopSettingBackorders')).toBeVisible();
  });

  test('should save settings successfully', async ({ page }) => {
    await page.fill('#shopSettingName', 'Test Shop Name');
    await page.fill('#shopSettingOrderPrefix', 'TST-');
    
    await page.click('button:has-text("Zapisz ustawienia")');
    
    // Should show success toast
    await expect(page.getByRole('status').filter({ hasText: /Ustawienia zapisane|Settings saved/ })).toBeVisible();
    const settings = await page.evaluate(() => (window as any).__supabaseStub.getTableRows('shop_settings'));
    expect(settings).toEqual([expect.objectContaining({ id: 1, shop_name: 'Test Shop Name', order_number_prefix: 'TST-' })]);
  });
});

// =====================================================
// INTEGRATION TESTS
// =====================================================
test.describe('Shop Admin Integration', () => {
  
  test('should load category dropdown in product form', async ({ page }) => {
    await navigateToShopTab(page, 'products');
    
    await page.locator('#btnAddShopProduct').click();
    await page.waitForSelector('#shopProductModal', { state: 'visible' });
    
    // Category dropdown should have options
    await expect(page.locator('#shopProductCategory option').filter({ hasText: 'Testowa półka' })).toHaveCount(1);
  });

  test('should load vendor dropdown in product form', async ({ page }) => {
    await navigateToShopTab(page, 'products');
    
    await page.locator('#btnAddShopProduct').click();
    await page.waitForSelector('#shopProductModal', { state: 'visible' });
    
    // Vendor dropdown should have options
    await expect(page.locator('#shopProductVendor option').filter({ hasText: 'Testowy sprzedawca' })).toHaveCount(1);
  });

  test('should load shipping class dropdown in product form', async ({ page }) => {
    await navigateToShopTab(page, 'products');
    
    await page.locator('#btnAddShopProduct').click();
    await page.waitForSelector('#shopProductModal', { state: 'visible' });
    
    // Shipping class dropdown should have options
    await expect(page.locator('#shopProductShippingClass option').filter({ hasText: 'Zwykła' })).toHaveCount(1);
  });

  test('should load tax class dropdown in product form', async ({ page }) => {
    await navigateToShopTab(page, 'products');
    
    await page.locator('#btnAddShopProduct').click();
    await page.waitForSelector('#shopProductModal', { state: 'visible' });
    
    // Tax class dropdown should have options
    await expect(page.locator('#shopProductTaxClass option').filter({ hasText: 'Standardowa' })).toHaveCount(1);
  });

  test('should load parent dropdown in category form', async ({ page }) => {
    await navigateToShopTab(page, 'categories');
    
    await page.locator('#btnAddShopCategory').click();
    await page.waitForSelector('#shopCategoryModal', { state: 'visible' });
    
    const rootOption = page.locator('#shopCategoryParent option').first();
    await expect(rootOption).toHaveText('None (Top Level)');
    await expect(rootOption).toHaveAttribute('value', '');
    await expect(page.locator('#shopCategoryParent option[value="category-test"]')).toHaveText('Testowa półka');
  });
});
