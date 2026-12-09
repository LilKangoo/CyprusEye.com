import { test, expect } from './fixtures';
import { enableSupabaseStub, waitForSupabaseStub } from './utils/supabase';

function buildSeedScript(withAdminSession = false) {
  return ({ withAdminSessionFlag = false }) => {
    const now = Date.now();
    const isoDaysAgo = (days: number) => new Date(now - days * 86400000).toISOString();
    const isoDaysAhead = (days: number) => new Date(now + days * 86400000).toISOString();

    (window as any).__supabaseStub = {
      ...(window as any).__supabaseStub,
      onReady: (stub: any) => {
        stub.clearPersistence?.();
        stub.reset?.();

        const admin = stub.seedUser({
          email: 'lilkangoomedia@gmail.com',
          password: 'super-secret',
          profile: {
            id: 'profile-admin',
            name: 'CyprusEye Admin',
            username: 'cyadmin',
            is_admin: true,
          },
        });

        const author = stub.seedUser({
          email: 'author@example.com',
          password: 'super-secret',
          profile: {
            id: 'profile-author',
            name: 'Maria Guide',
            username: 'mariaguide',
            avatar_url: 'https://stub.local/avatar-author.png',
          },
        });

        stub.seedTable('partners', [
          {
            id: 'partner-1',
            name: 'Lefkara Partner',
            slug: 'lefkara-partner',
            status: 'active',
            can_manage_blog: true,
            can_auto_publish_blog: false,
            updated_at: isoDaysAgo(1),
          },
        ]);

        stub.seedTable('blog_taxonomy_terms', [
          {
            id: 'term-guide',
            type: 'category',
            key: 'guides',
            label_pl: 'Przewodniki',
            label_en: 'Guides',
            label_he: 'מדריכים',
            is_active: true,
            is_complete: true,
          },
          {
            id: 'term-cyprus',
            type: 'category',
            key: 'cyprus',
            label_pl: 'Cypr',
            label_en: 'Cyprus',
            label_he: 'קפריסין',
            is_active: true,
            is_complete: true,
          },
        ]);

        const blogPosts = Array.from({ length: 13 }).map((_, index) => ({
          id: `blog-${index + 1}`,
          status: 'published',
          submission_status: 'approved',
          published_at: isoDaysAgo(index + 1) as string | null,
          cover_image_url: `https://stub.local/blog/cover-${index + 1}.webp`,
          cover_image_alt: { en: `Cover ${index + 1}`, pl: `Okładka ${index + 1}` },
          featured: index === 0,
          allow_comments: false,
          categories: [index % 2 === 0 ? 'Lefkara' : 'Cyprus'],
          categories_pl: [index % 2 === 0 ? 'Lefkara' : 'Cypr'],
          categories_en: [index % 2 === 0 ? 'Lefkara' : 'Cyprus'],
          tags: [index % 3 === 0 ? 'guide' : 'local-tip'],
          tags_pl: [index % 3 === 0 ? 'przewodnik' : 'lokalne-porady'],
          tags_en: [index % 3 === 0 ? 'guide' : 'local-tip'],
          cta_services: [
            { type: 'trips', resource_id: 'trip-1' },
            { type: 'hotels', resource_id: 'hotel-1' },
            { type: 'pois', resource_id: 'poi-1' },
          ],
          author_profile_id: 'profile-author',
          owner_partner_id: null as string | null,
          reviewed_at: isoDaysAgo(index + 1) as string | null,
          reviewed_by: 'profile-admin' as string | null,
          rejection_reason: null,
          created_by: 'profile-admin',
          updated_by: 'profile-admin',
          created_at: isoDaysAgo(index + 2),
          updated_at: isoDaysAgo(index + 1),
        }));

        blogPosts.push({
          id: 'blog-pending',
          status: 'draft',
          submission_status: 'pending',
          published_at: null,
          cover_image_url: 'https://stub.local/blog/pending.webp',
          cover_image_alt: { en: 'Partner pending cover', pl: 'Okładka partnera' },
          featured: false,
          allow_comments: false,
          categories: ['Partner'],
          categories_pl: ['Partner'],
          categories_en: ['Partner'],
          tags: ['partner-story'],
          tags_pl: ['historia-partnera'],
          tags_en: ['partner-story'],
          cta_services: [{ type: 'cars', resource_id: 'car-1' }],
          author_profile_id: '',
          owner_partner_id: 'partner-1',
          reviewed_at: null,
          reviewed_by: null,
          rejection_reason: null,
          created_by: 'profile-admin',
          updated_by: 'profile-admin',
          created_at: isoDaysAgo(1),
          updated_at: isoDaysAgo(1),
        });

        stub.seedTable('blog_posts', blogPosts);

        const translations = Array.from({ length: 13 }).flatMap((_, index) => ([
          {
            id: `blog-${index + 1}-en`,
            blog_post_id: `blog-${index + 1}`,
            lang: 'en',
            slug: `cyprus-guide-${index + 1}`,
            title: `Cyprus Guide ${index + 1}`,
            meta_title: '',
            meta_description: `Meta EN ${index + 1}`,
            summary: `Summary EN ${index + 1}`,
            lead: `Lead EN ${index + 1}`,
            author_name: index === 0 ? '' : `Editor ${index + 1}`,
            author_url: index === 0 ? '' : `https://example.com/editor-${index + 1}`,
            content_json: { type: 'doc', content: [] },
            content_html: `<p>English content ${index + 1}</p>`,
            og_image_url: '',
            created_at: isoDaysAgo(index + 2),
            updated_at: isoDaysAgo(index + 1),
          },
          {
            id: `blog-${index + 1}-pl`,
            blog_post_id: `blog-${index + 1}`,
            lang: 'pl',
            slug: `przewodnik-cypr-${index + 1}`,
            title: `Przewodnik Cypr ${index + 1}`,
            meta_title: '',
            meta_description: `Meta PL ${index + 1}`,
            summary: `Podsumowanie PL ${index + 1}`,
            lead: `Lead PL ${index + 1}`,
            author_name: '',
            author_url: '',
            content_json: { type: 'doc', content: [] },
            content_html: `<p>Polska treść ${index + 1}</p>`,
            og_image_url: '',
            created_at: isoDaysAgo(index + 2),
            updated_at: isoDaysAgo(index + 1),
          },
        ]));

        translations.push(
          {
            id: 'blog-pending-en',
            blog_post_id: 'blog-pending',
            lang: 'en',
            slug: 'partner-pending-story',
            title: 'Partner Pending Story',
            meta_title: '',
            meta_description: 'Partner pending meta',
            summary: 'Partner pending summary',
            lead: 'Partner pending lead',
            author_name: 'Partner Lefkara',
            author_url: 'https://partner.example.com',
            content_json: { type: 'doc', content: [] },
            content_html: '<p>Pending partner article</p>',
            og_image_url: '',
            created_at: isoDaysAgo(1),
            updated_at: isoDaysAgo(1),
          },
          {
            id: 'blog-pending-pl',
            blog_post_id: 'blog-pending',
            lang: 'pl',
            slug: 'partnerska-opowiesc-oczekujaca',
            title: 'Partnerska opowieść oczekująca',
            meta_title: '',
            meta_description: 'Meta partner oczekujący',
            summary: 'Podsumowanie partnera',
            lead: 'Lead partnera',
            author_name: 'Partner Lefkara',
            author_url: 'https://partner.example.com',
            content_json: { type: 'doc', content: [] },
            content_html: '<p>Oczekujący artykuł partnera</p>',
            og_image_url: '',
            created_at: isoDaysAgo(1),
            updated_at: isoDaysAgo(1),
          }
        );

        stub.seedTable('blog_post_translations', translations);
        stub.seedTable('trips', [
          {
            id: 'trip-1',
            slug: 'lefkara-day-trip',
            title: { en: 'Lefkara Day Trip', pl: 'Wycieczka Lefkara' },
            description: { en: 'Trip EN', pl: 'Trip PL' },
            cover_image_url: 'https://stub.local/trip.webp',
            photos: [],
            pricing_model: 'per_person',
            start_city: 'Larnaca',
            is_published: true,
            updated_at: isoDaysAgo(1),
          },
        ]);
        stub.seedTable('hotels', [
          {
            id: 'hotel-1',
            slug: 'lefkara-stay',
            title: { en: 'Lefkara Stay', pl: 'Nocleg Lefkara' },
            description: { en: 'Stay EN', pl: 'Stay PL' },
            city: 'Lefkara',
            cover_image_url: 'https://stub.local/hotel.webp',
            photos: [],
            is_published: true,
            updated_at: isoDaysAgo(1),
          },
        ]);
        stub.seedTable('car_offers', [
          {
            id: 'car-1',
            car_model: 'Kia Picanto',
            car_type: 'Mini',
            location: 'Larnaca',
            image_url: 'https://stub.local/car.webp',
            price_per_day: 40,
            is_published: true,
            is_available: true,
            updated_at: isoDaysAgo(1),
          },
        ]);
        stub.seedTable('pois', [
          {
            id: 'poi-1',
            slug: 'lefkara-center',
            name_en: 'Lefkara Center',
            name_pl: 'Centrum Lefkary',
            description_en: 'POI EN',
            description_pl: 'POI PL',
            main_image_url: 'https://stub.local/poi.webp',
            photos: [],
            city: 'Lefkara',
            status: 'published',
            updated_at: isoDaysAgo(1),
          },
        ]);
        stub.seedTable('recommendations', [
          {
            id: 'rec-1',
            title_en: 'Local cafe',
            title_pl: 'Lokalna kawiarnia',
            description_en: 'Recommendation EN',
            description_pl: 'Rekomendacja PL',
            image_url: 'https://stub.local/rec.webp',
            photos: [],
            location_name: 'Lefkara',
            active: true,
            updated_at: isoDaysAgo(1),
          },
        ]);

        if (withAdminSessionFlag) {
          stub.setSession({ id: admin.id, email: admin.email, user_metadata: { name: 'CyprusEye Admin' } });
        } else {
          stub.setSession(null);
        }

        stub.__blogTestMeta = {
          adminId: admin.id,
          authorId: author.id,
          scheduledAt: isoDaysAhead(7),
        };
      },
    };
  };
}

async function prepareBlogStub(page: any, withAdminSession = false) {
  await page.addInitScript(() => {
    try {
      window.localStorage.removeItem('ce_lang');
      window.localStorage.removeItem('cypruseye-language');
      window.localStorage.removeItem('selectedLanguage');
      window.sessionStorage.removeItem('ce_hidden_language');
      window.sessionStorage.removeItem('ce_hidden_language_preview_lang');
    } catch {
      // ignore storage failures in hardened browser contexts
    }
  });
  await page.addInitScript(buildSeedScript(withAdminSession), { withAdminSessionFlag: withAdminSession });
  await enableSupabaseStub(page);
}

test.describe('Blog smoke', () => {
  test('public blog list renders cards, filters and pagination', async ({ page }) => {
    await prepareBlogStub(page, false);
    await page.goto('/blog?lang=en');
    await waitForSupabaseStub(page);

    await page.waitForSelector('#blogGrid:not([hidden])');
    await expect(page.locator('.blog-card').first()).toBeVisible();
    await expect(page.locator('.blog-card__title').first()).not.toHaveText('');

    const secondaryFilter = page.locator('.blog-filter-chip').nth(1);
    await expect(secondaryFilter).toBeVisible();
    const filterKind = await secondaryFilter.getAttribute('data-filter-kind');
    const filterValue = await secondaryFilter.getAttribute('data-filter-value');
    await secondaryFilter.click();

    const currentUrl = new URL(page.url());
    if (filterKind === 'featured') {
      expect(currentUrl.searchParams.get('featured')).toBe('1');
    } else if (filterKind === 'category') {
      expect(currentUrl.searchParams.get('category')).toBe(filterValue);
    } else if (filterKind === 'tag') {
      expect(currentUrl.searchParams.get('tag')).toBe(filterValue);
    }
  });

  test('public blog post renders author byline, CTA cards and language switch', async ({ page }) => {
    await prepareBlogStub(page, false);
    await page.goto('/blog/cyprus-guide-1?lang=en');
    await waitForSupabaseStub(page);

    await page.waitForSelector('#blogPostView:not([hidden])');
    await expect(page.locator('#blogPostTitle')).toContainText('Cyprus Guide 1');
    await expect(page.locator('#blogPostByline')).toBeVisible();
    await expect(page.locator('#blogPostAuthorName')).toContainText('Maria Guide');
    await expect(page.locator('#blogBackLink')).toHaveAttribute('href', '/blog?lang=en');
    await expect(page.locator('#blogCtaGrid .blog-cta-card')).toHaveCount(3);
    const poiCtaLink = page.locator('#blogCtaGrid .blog-cta-card a[href*="/community.html?poi=poi-1"]').first();
    await expect(poiCtaLink).toHaveCount(1);
    await expect(poiCtaLink).toHaveAttribute('href', '/community.html?poi=poi-1&lang=en');
    await expect(page.locator('#blogRelatedSection')).toBeVisible();
    await expect(page.locator('#blogRelatedGrid .blog-card')).toHaveCount(3);

    // languageChanged is a notification, not the command that changes
    // appI18n, storage and navigation. Exercise the real user-facing switch
    // after its initial setup instead of dispatching an inconsistent event.
    const languageGroup = page.locator('[data-language-toggle][data-language-init="true"]');
    const english = languageGroup.locator('[data-language-pill="en"]');
    const polish = languageGroup.locator('[data-language-pill="pl"]');
    await expect(english).toHaveAttribute('aria-pressed', 'true');
    await polish.click();
    await expect(polish).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect.poll(() => page.evaluate(() => ({
      applied: (window as any).appI18n?.language,
      stored: window.localStorage.getItem('ce_lang'),
    }))).toEqual({ applied: 'pl', stored: 'pl' });

    await expect(page.locator('#blogPostTitle')).toContainText('Przewodnik Cypr 1');
    await expect(page).toHaveURL(/lang=pl/);
    await expect(page.locator('#blogBackLink')).toHaveAttribute('href', '/blog?lang=pl');
    await expect(poiCtaLink).toHaveAttribute('href', '/community.html?poi=poi-1&lang=pl');
    await expect(poiCtaLink).toBeVisible();

    await poiCtaLink.click();
    await expect(page).toHaveURL(/\/community\.html\?poi=poi-1&lang=pl/);
    await page.waitForSelector('#commentsModal:not([hidden])');
    await expect(page.locator('#commentsModalTitle')).toContainText('Centrum Lefkary');
  });

	  test('admin blog view supports approve and create flow', async ({ page }) => {
	    await prepareBlogStub(page, true);
    await page.route('https://esm.sh/@tiptap/**', async (route) => {
      await route.abort();
    });

    await page.goto('/admin/dashboard.html');
    await waitForSupabaseStub(page);

    await page.click('button.admin-nav-item[data-view="blog"]');
    await page.waitForSelector('#viewBlog.active');
    await expect(page.locator('#blogTableBody')).toContainText('Partner Pending Story');

    await page.locator('tr:has-text("Partner Pending Story") button:has-text("Approve")').click();
    await expect(page.locator('tr:has-text("Partner Pending Story")')).toContainText('approved');

    await page.click('#btnAddBlog');
    await page.waitForSelector('#blogFormModal:not([hidden])');

	    const blogModal = page.locator('#blogFormModal');
	    const modalBox = await blogModal.locator('.blog-modal-content').boundingBox();
	    expect(modalBox?.width || 0).toBeGreaterThan(1000);

	    await expect(blogModal.locator('#blogFormCategoriesPlInput')).toHaveCount(0);
	    await expect(blogModal.locator('#blogFormTagsPlInput')).toHaveCount(0);
	    await blogModal.locator('#blogFormCategorySearch').fill('guide');
	    await blogModal.locator('[data-blog-category-pick="term-guide"]').click();
	    await expect(blogModal.locator('#blogFormSelectedCategories')).toContainText('Guides');
	    await expect(blogModal.locator('#blogFormSelectedCategories')).toContainText('Przewodniki');
	    await expect(blogModal.locator('#blogFormSelectedCategories')).toContainText('מדריכים');

	    await blogModal.locator('#btnBlogCategoryCreateToggle').click();
	    await expect(blogModal.locator('#blogCategoryCreatePanel')).toBeVisible();
	    await blogModal.locator('#blogCategoryCreateLabelEn').fill('Guides');
	    await expect(blogModal.locator('#blogCategoryCreateKey')).toHaveValue('guides');
	    await blogModal.locator('#blogCategoryCreateLabelPl').fill('Przewodniki');
	    await blogModal.locator('#blogCategoryCreateLabelHe').fill('מדריכים');
	    await blogModal.locator('#btnBlogCategoryCreateSave').click();
	    await expect(blogModal.locator('#blogCategoryCreateFeedback')).toContainText('Duplicate category found');

	    await blogModal.locator('#btnBlogCategoryCreateReset').click();
	    await blogModal.locator('#blogCategoryCreateLabelEn').fill('Family travel');
	    await expect(blogModal.locator('#blogCategoryCreateKey')).toHaveValue('family-travel');
	    await blogModal.locator('#blogCategoryCreateLabelPl').fill('Rodzinne podróże');
	    await blogModal.locator('#blogCategoryCreateLabelHe').fill('טיולי משפחות');
	    await blogModal.locator('#btnBlogCategoryCreateSave').click();
	    await expect(blogModal.locator('#blogCategoryCreatePanel')).toBeHidden();
	    await expect(blogModal.locator('#blogFormSelectedCategories')).toContainText('Family travel');
	    await expect(blogModal.locator('#blogFormSelectedCategories')).toContainText('Rodzinne podróże');
	    await expect(blogModal.locator('#blogFormSelectedCategories')).toContainText('טיולי משפחות');
	    const createdTerm = await page.evaluate(() => {
	      const rows = (window as any).__supabaseStub?.getTableRows?.('blog_taxonomy_terms') || [];
	      return rows.find((row: any) => row.key === 'family-travel') || null;
	    });
	    expect(createdTerm).toMatchObject({
	      type: 'category',
	      key: 'family-travel',
	      label_pl: 'Rodzinne podróże',
	      label_en: 'Family travel',
	      label_he: 'טיולי משפחות',
	      is_active: true,
	      is_complete: true,
	    });

	    await blogModal.locator('[name="title_pl"]').fill('Nowy wpis testowy');
    await blogModal.locator('[name="summary_pl"]').fill('Podsumowanie PL');
    await blogModal.locator('[name="lead_pl"]').fill('Lead PL. Dalsza część leadu.');
    await expect(blogModal.locator('[data-blog-editor-fallback="pl"]')).toBeVisible();
    await blogModal.locator('[data-blog-editor-fallback="pl"]').fill('<p>Treść PL</p>');

    await blogModal.locator('[data-blog-section-toggle="seo"]').click();
    await blogModal.locator('[name="meta_description_pl"]').fill('Meta opis PL');

    await blogModal.locator('#blogFormTranslationContent .lang-tab[data-field="blogTranslation"][data-lang="en"]').click();
    await blogModal.locator('[name="title_en"]').fill('New smoke post');
    await blogModal.locator('[name="summary_en"]').fill('Summary EN');
    await blogModal.locator('[name="lead_en"]').fill('Lead EN. More copy follows.');
    await expect(blogModal.locator('[data-blog-editor-fallback="en"]')).toBeVisible();
    await blogModal.locator('[data-blog-editor-fallback="en"]').fill('<p>Content EN</p>');
    await blogModal.locator('[name="meta_description_en"]').fill('Meta description EN');

    await page.click('#btnPublishBlog');
    await expect(blogModal).toBeHidden();
    await expect(page.locator('#blogTableBody')).toContainText('New smoke post');
    const createdPost = await page.evaluate(() => {
      const rows = (window as any).__supabaseStub?.getTableRows?.('blog_posts') || [];
	      return rows.find((row: any) => Array.isArray(row.categories_en) && row.categories_en.includes('Family travel')) || null;
	    });
	    expect(createdPost?.categories_pl).toEqual(['Przewodniki', 'Rodzinne podróże']);
	    expect(createdPost?.categories_en).toEqual(['Guides', 'Family travel']);
	    expect(createdPost?.categories_he).toEqual(['מדריכים', 'טיולי משפחות']);
    expect(createdPost?.tags_pl || []).toEqual([]);
	    expect(createdPost?.tags_en || []).toEqual([]);
	    expect(createdPost?.tags_he || []).toEqual([]);
	  });

	  test('admin blog modal remains usable on mobile viewport', async ({ page }) => {
	    await prepareBlogStub(page, true);
	    await page.route('https://esm.sh/@tiptap/**', async (route) => {
	      await route.abort();
	    });

	    await page.goto('/admin/dashboard.html');
	    await waitForSupabaseStub(page);
	    await page.click('button.admin-nav-item[data-view="blog"]');
	    await page.waitForSelector('#viewBlog.active');
	    await page.click('#btnAddBlog');
	    await page.waitForSelector('#blogFormModal:not([hidden])');
	    await page.setViewportSize({ width: 390, height: 844 });

	    const modalContent = page.locator('#blogFormModal .blog-modal-content');
	    await expect.poll(async () => (await modalContent.boundingBox())?.width ?? 0).toBeGreaterThan(340);
	    const modalBox = await modalContent.boundingBox();
	    expect(modalBox?.width || 0).toBeLessThanOrEqual(390);
	    await expect(page.locator('#blogFormCategorySearch')).toBeVisible();

	    const modalOverflow = await page.evaluate(() => {
	      const modal = document.querySelector('#blogFormModal .blog-modal-content');
	      const body = document.querySelector('#blogFormModal .blog-modal-body');
	      return {
	        modalClientWidth: modal?.clientWidth || 0,
	        modalScrollWidth: modal?.scrollWidth || 0,
	        bodyClientWidth: body?.clientWidth || 0,
	        bodyScrollWidth: body?.scrollWidth || 0,
	      };
	    });
	    expect(modalOverflow.modalScrollWidth).toBeLessThanOrEqual(modalOverflow.modalClientWidth + 1);
	    expect(modalOverflow.bodyScrollWidth).toBeLessThanOrEqual(modalOverflow.bodyClientWidth + 1);
	  });
	});
