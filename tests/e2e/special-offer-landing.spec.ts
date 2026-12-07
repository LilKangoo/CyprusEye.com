import { test, expect } from './fixtures';
import { waitForSupabaseStub } from './utils/supabase';
import type { Page } from '@playwright/test';

const ADMIN_ID = '15f3d442-092d-4eb8-9627-db90da0283eb';
const DRAFT_OFFER_ID = '4c38a187-8a68-4eb0-9b46-1cd923e06d31';
const PUBLIC_OFFER_ID = '5b2a50bd-3d34-4513-9288-9eb85ef24619';
const PUBLIC_EMPTY_FORM_OFFER_ID = '6a6b166e-fb18-4b3e-a69c-a1f25722a301';
const PUBLIC_OPTIONS_FORM_OFFER_ID = '7f50b732-9c87-402a-b0b1-afbd7a34e401';
const PUBLIC_SUBMIT_FORM_OFFER_ID = '8d89c4c9-c0de-4d6e-9a18-0ad8d376e3a4';

async function prepareSpecialOfferLandingStub(page: Page, options: { adminSession?: boolean; participantSession?: boolean; unconfirmedSession?: boolean; rpcError?: string; rpcReference?: string; existingEntryStatus?: string; existingCorrectionCount?: number; insertEntryOnSubmit?: boolean } = {}) {
  await page.clock.setFixedTime(new Date('2026-12-06T12:00:00Z'));
  await page.addInitScript(({ adminId, draftOfferId, publicOfferId, publicEmptyFormOfferId, publicOptionsFormOfferId, publicSubmitFormOfferId, adminSession, participantSession, unconfirmedSession, rpcError, rpcReference, existingEntryStatus, existingCorrectionCount, insertEntryOnSubmit }) => {
    (window as any).__supabaseStub = {
      ...(window as any).__supabaseStub,
      onReady: (stub: any) => {
        stub.clearPersistence?.();
        stub.reset?.();

        const adminProfile = {
          id: adminId,
          email: 'lilkangoomedia@gmail.com',
          name: 'CyprusEye Admin',
          username: 'cyadmin',
          is_admin: true,
        };

        stub.seedUser({
          email: 'lilkangoomedia@gmail.com',
          password: 'super-secret',
          profile: adminProfile,
        });
        stub.seedUser({
          email: 'participant@example.com',
          password: 'super-secret',
          profile: {
            id: 'participant-user-1',
            email: 'participant@example.com',
            name: 'Test Participant',
            username: 'participant',
            is_admin: false,
          },
        });
        stub.seedUser({
          email: 'unconfirmed@example.com',
          password: 'super-secret',
          profile: {
            id: 'unconfirmed-user-1',
            email: 'unconfirmed@example.com',
            name: 'Unconfirmed Participant',
            username: 'unconfirmed',
            is_admin: false,
            confirmed_at: null,
          },
        });
        if (adminSession) {
          stub.setSession({ id: adminId, email: 'lilkangoomedia@gmail.com', user_metadata: { username: 'cyadmin' } });
        } else if (participantSession) {
          stub.setSession({ id: 'participant-user-1', email: 'participant@example.com', user_metadata: { username: 'participant' } });
        } else if (unconfirmedSession) {
          stub.setSession({ id: 'unconfirmed-user-1', email: 'unconfirmed@example.com', user_metadata: { username: 'unconfirmed' }, confirmed_at: null, email_confirmed_at: null });
        } else {
          stub.setSession(null);
        }

        stub.setRpcHandler('submit_special_offer_entry', async (params: any, ctx: any) => {
          if (rpcError) {
            return { data: null, error: { message: rpcError } };
          }
          const reference = rpcReference || 'SO-TEST12345';
          if (insertEntryOnSubmit) {
            const entries = ctx.getTableRows('special_offer_entries') || [];
            if (!entries.some((row: any) => row.id === 'entry-hidden-id')) {
              ctx.setTableRows('special_offer_entries', entries.concat([{
                id: 'entry-hidden-id',
                offer_id: publicSubmitFormOfferId,
                user_id: 'participant-user-1',
                reference,
                status: 'pending_review',
                submitted_lang: params?.p_lang || 'en',
                correction_count: 0,
                corrected_at: null,
                correction_client_submission_id: null,
                created_at: '2026-07-13T12:00:00.000Z',
                reviewed_at: null,
              }]));
            }
          }
          return {
            data: [{
              entry_id: 'entry-hidden-id',
              status: 'pending_review',
              reference,
              idempotent: false,
            }],
            error: null,
          };
        });
        stub.setRpcHandler('update_special_offer_entry_once', async (params: any, ctx: any) => {
          const entryId = params?.p_entry_id;
          const rows = ctx.getTableRows('special_offer_entries') || [];
          const entry = rows.find((row: any) => row.id === entryId);
          if (!entry) return { data: null, error: { message: 'entry_not_found' } };
          if (Number(entry.correction_count || 0) >= 1 && entry.correction_client_submission_id !== params?.p_client_correction_id) {
            return { data: null, error: { message: 'correction_already_used' } };
          }
          entry.status = 'pending_review';
          entry.correction_count = 1;
          entry.corrected_at = new Date().toISOString();
          entry.correction_client_submission_id = params?.p_client_correction_id;
          const answers = ctx.getTableRows('special_offer_entry_answers') || [];
          for (const answer of answers.filter((row: any) => row.entry_id === entryId)) {
            if (params?.p_answers && Object.prototype.hasOwnProperty.call(params.p_answers, answer.field_key)) {
              answer.value_json = params.p_answers[answer.field_key];
              answer.value_text = Array.isArray(answer.value_json) ? answer.value_json.join(', ') : String(answer.value_json ?? '');
            }
          }
          ctx.setTableRows('special_offer_entries', rows);
          ctx.setTableRows('special_offer_entry_answers', answers);
          return {
            data: [{
              entry_id: entry.id,
              status: entry.status,
              reference: entry.reference,
              correction_count: entry.correction_count,
              idempotent: false,
            }],
            error: null,
          };
        });
        stub.setRpcHandler('special_offer_entry_score_summary', (params: any) => ({
          data: [{
            offer_id: params?.p_offer_id,
            entry_id: params?.p_entry_id,
            reference: rpcReference || 'SO-TEST12345',
            entry_status: 'pending_review',
            base_points: 0,
            share_points: 0,
            comment_points: 0,
            bonus_points: 0,
            total_points: 0,
            approved_activity_count: 0,
          }],
          error: null,
        }));
        stub.setRpcHandler('get_public_special_offer_landing', async (params: any, ctx: any) => {
          const slug = String(params?.p_slug || '').trim();
          const now = new Date();
          const offers = ctx.getTableRows('special_offers') || [];
          const offer = offers.find((row: any) => {
            if (row.slug !== slug) return false;
            if (row.status !== 'active' || row.visibility !== 'public') return false;
            if (!row.start_at || !row.end_at) return false;
            return now >= new Date(row.start_at) && now <= new Date(row.end_at);
          });
          if (!offer) return { data: null, error: null };
          const offerId = offer.id;
          const translations = (ctx.getTableRows('special_offer_translations') || []).filter((row: any) => row.offer_id === offerId);
          const prizes = (ctx.getTableRows('special_offer_prizes') || []).filter((row: any) => row.offer_id === offerId).sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));
          const prizeIds = new Set(prizes.map((row: any) => row.id));
          const prizeTranslations = (ctx.getTableRows('special_offer_prize_translations') || []).filter((row: any) => prizeIds.has(row.prize_id));
          const links = (ctx.getTableRows('special_offer_links') || []).filter((row: any) => row.offer_id === offerId).sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));
          const linkIds = new Set(links.map((row: any) => row.id));
          const linkTranslations = (ctx.getTableRows('special_offer_link_translations') || []).filter((row: any) => linkIds.has(row.link_id));
          const formFields = offer.requires_form === true
            ? (ctx.getTableRows('special_offer_form_fields') || []).filter((row: any) => row.offer_id === offerId && row.active === true).sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
            : [];
          const fieldIds = new Set(formFields.map((row: any) => row.id));
          const formFieldTranslations = (ctx.getTableRows('special_offer_form_field_translations') || []).filter((row: any) => fieldIds.has(row.field_id));
          return {
            data: {
              campaign: offer,
              translations,
              prizes,
              prizeTranslations,
              links,
              linkTranslations,
              formFields,
              formFieldTranslations,
            },
            error: null,
          };
        });

        stub.seedTable('special_offers', [
          {
            id: draftOfferId,
            slug: 'lefkara-giveaway-2026',
            type: 'contest',
            winner_selection_mode: 'manual_selection',
            status: 'draft',
            visibility: 'private',
            start_at: '2026-07-14T21:00:00.000Z',
            end_at: '2026-09-15T20:59:00.000Z',
            winner_announce_at: '2026-09-20T09:00:00.000Z',
            timezone: 'Asia/Nicosia',
            requires_form: true,
          },
          {
            id: publicOfferId,
            slug: 'published-sample-2026',
            type: 'giveaway',
            winner_selection_mode: 'none',
            status: 'active',
            visibility: 'public',
            start_at: '2026-07-01T09:00:00.000Z',
            end_at: '2026-12-31T18:00:00.000Z',
            winner_announce_at: '2026-08-24T10:00:00.000Z',
            timezone: 'Asia/Nicosia',
            requires_form: false,
          },
          {
            id: publicEmptyFormOfferId,
            slug: 'published-empty-form-2026',
            type: 'contest',
            winner_selection_mode: 'manual_selection',
            status: 'active',
            visibility: 'public',
            start_at: '2026-07-01T09:00:00.000Z',
            end_at: '2026-12-31T18:00:00.000Z',
            winner_announce_at: '2026-08-24T10:00:00.000Z',
            timezone: 'Asia/Nicosia',
            requires_form: true,
          },
          {
            id: publicOptionsFormOfferId,
            slug: 'published-options-form-2026',
            type: 'contest',
            winner_selection_mode: 'manual_selection',
            status: 'active',
            visibility: 'public',
            start_at: '2026-07-01T09:00:00.000Z',
            end_at: '2026-12-31T18:00:00.000Z',
            winner_announce_at: '2026-08-24T10:00:00.000Z',
            timezone: 'Asia/Nicosia',
            requires_form: true,
          },
          {
            id: publicSubmitFormOfferId,
            slug: 'published-submit-form-2026',
            type: 'contest',
            winner_selection_mode: 'manual_selection',
            status: 'active',
            visibility: 'public',
            start_at: '2026-07-01T09:00:00.000Z',
            end_at: '2026-12-31T18:00:00.000Z',
            winner_announce_at: '2026-08-24T10:00:00.000Z',
            timezone: 'Asia/Nicosia',
            requires_form: true,
            requires_login: true,
            allow_bonus_points: Boolean(insertEntryOnSubmit),
          },
        ]);

        stub.seedTable('special_offer_translations', [
          {
            id: 'draft-pl',
            offer_id: draftOfferId,
            lang: 'pl',
            title: 'Wygraj 3 dni w Lefkarze + auto na 3 dni',
            short_description: 'Konkurs z pobytem w 7 Kamares oraz autem na 3 dni.',
            full_description: 'Polski opis kampanii Lefkara.',
            prize_description: '3 dni / 2 noce w 7 Kamares.',
            rules_html: '<section><h3>Zasady</h3><ul><li>Zaloguj się przed startem.</li></ul></section>',
            faq_json: [{ question: 'Kto może wziąć udział?', answer: 'Zalogowani użytkownicy.' }],
            seo_title: 'Konkurs Lefkara 2026',
            seo_description: 'Wygraj pobyt w Lefkarze.',
          },
          {
            id: 'draft-en',
            offer_id: draftOfferId,
            lang: 'en',
            title: 'Win 3 days in Lefkara + a car for 3 days',
            short_description: 'A giveaway with a stay at 7 Kamares and a car for 3 days.',
            full_description: 'Spend three days in Lefkara.',
            prize_description: '3 days / 2 nights at 7 Kamares.',
            rules_html: '<section><h3>Rules</h3><ul><li>Sign in before launch.</li></ul></section><script>alert("x")</script>',
            faq_json: [{ question: 'Is the car included?', answer: 'Yes.' }],
            seo_title: 'Lefkara giveaway 2026',
            seo_description: 'Win a Lefkara stay.',
          },
          {
            id: 'draft-he',
            offer_id: draftOfferId,
            lang: 'he',
            title: 'זכו ב-3 ימים בלפקרה + רכב ל-3 ימים',
            short_description: 'הגרלה עם שהייה ורכב.',
            full_description: 'שהייה בלפקרה עם רכב.',
            prize_description: '3 ימים / 2 לילות.',
            rules_html: '<section><h3>כללים</h3><ul><li>יש להתחבר לפני ההשקה.</li></ul></section>',
            faq_json: [{ question: 'האם הרכב כלול?', answer: 'כן.' }],
            seo_title: 'הגרלת לפקרה',
            seo_description: 'זכו בשהייה.',
          },
          {
            id: 'public-pl',
            offer_id: publicOfferId,
            lang: 'pl',
            title: 'Publiczna kampania testowa',
            short_description: 'Publiczny opis kampanii.',
            full_description: 'Pełny publiczny opis kampanii.',
            rules_html: '<section><h3>Publiczne zasady</h3><ul><li>Bez formularza na tym etapie.</li></ul></section>',
            faq_json: [{ question: 'Czy formularz działa?', answer: 'Jeszcze nie.' }],
          },
          {
            id: 'public-en',
            offer_id: publicOfferId,
            lang: 'en',
            title: 'Published public campaign',
            short_description: 'A public read-only Special Offer.',
            full_description: 'This public landing page renders campaign copy without entries.',
            rules_html: '<section><h3>Public rules</h3><ul><li>No entry form in this stage.</li></ul></section>',
            faq_json: [{ question: 'Can I enter now?', answer: 'Not yet.' }],
          },
          {
            id: 'public-he',
            offer_id: publicOfferId,
            lang: 'he',
            title: 'קמפיין ציבורי לדוגמה',
            short_description: 'קמפיין ציבורי לקריאה בלבד.',
            full_description: 'עמוד הקמפיין מציג תוכן ללא טופס הרשמה.',
            rules_html: '<section><h3>כללים ציבוריים</h3><ul><li>אין טופס הרשמה בשלב זה.</li></ul></section>',
            faq_json: [{ question: 'האם אפשר להירשם עכשיו?', answer: 'עדיין לא.' }],
          },
          {
            id: 'empty-form-en',
            offer_id: publicEmptyFormOfferId,
            lang: 'en',
            title: 'Public campaign without configured fields',
            short_description: 'Requires a form but has no active fields.',
            full_description: 'This is an empty form state.',
            rules_html: '<section><h3>Rules</h3><ul><li>No fields yet.</li></ul></section>',
            faq_json: [],
          },
          {
            id: 'options-form-en',
            offer_id: publicOptionsFormOfferId,
            lang: 'en',
            title: 'Public campaign with options',
            short_description: 'Form options test.',
            full_description: 'This campaign renders select and checkbox options.',
            rules_html: '<section><h3>Rules</h3><ul><li>Preview only.</li></ul></section>',
            faq_json: [],
          },
          {
            id: 'submit-form-en',
            offer_id: publicSubmitFormOfferId,
            lang: 'en',
            title: 'Public submit test campaign',
            short_description: 'Submit test campaign.',
            full_description: 'This campaign is used for RPC submit tests.',
            rules_html: '<section><h3>Rules</h3><ul><li>Submit safely.</li></ul></section>',
            faq_json: [],
          },
          {
            id: 'submit-form-pl',
            offer_id: publicSubmitFormOfferId,
            lang: 'pl',
            title: 'Publiczna kampania testowa submit',
            short_description: 'Test wysyłki.',
            full_description: 'Kampania do testów RPC.',
            rules_html: '<section><h3>Zasady</h3><ul><li>Wyślij bezpiecznie.</li></ul></section>',
            faq_json: [],
          },
          {
            id: 'submit-form-he',
            offer_id: publicSubmitFormOfferId,
            lang: 'he',
            title: 'קמפיין בדיקת שליחה',
            short_description: 'בדיקת שליחה.',
            full_description: 'קמפיין לבדיקות RPC.',
            rules_html: '<section><h3>כללים</h3><ul><li>שליחה בטוחה.</li></ul></section>',
            faq_json: [],
          },
        ]);

        stub.seedTable('special_offer_prizes', [
          {
            id: 'draft-prize-1',
            offer_id: draftOfferId,
            name: 'Global draft prize',
            description: 'Global prize fallback.',
            sponsor_name: '7 Kamares',
            quantity: 1,
            currency: 'EUR',
            sort_order: 0,
          },
          {
            id: 'public-prize-1',
            offer_id: publicOfferId,
            name: 'Global public prize',
            description: 'Global public fallback.',
            sponsor_name: 'CyprusEye',
            quantity: 1,
            currency: 'EUR',
            sort_order: 0,
          },
        ]);

        stub.seedTable('special_offer_prize_translations', [
          { id: 'draft-prize-pl', prize_id: 'draft-prize-1', lang: 'pl', name: '3 dni / 2 noce w 7 Kamares + auto na 3 dni', description: 'Polski opis nagrody.', restrictions: 'Dla osoby pełnoletniej.', fulfillment_notes: 'Sponsor: 7 Kamares.' },
          { id: 'draft-prize-en', prize_id: 'draft-prize-1', lang: 'en', name: '3 days / 2 nights at 7 Kamares + a car for 3 days', description: 'English prize description.', restrictions: 'Adult winner only.', fulfillment_notes: 'Sponsor: 7 Kamares.' },
          { id: 'draft-prize-he', prize_id: 'draft-prize-1', lang: 'he', name: '3 ימים / 2 לילות ב-7 Kamares + רכב ל-3 ימים', description: 'תיאור הפרס בעברית.', restrictions: 'לזוכה בגיר.', fulfillment_notes: 'נותן החסות: 7 Kamares.' },
          { id: 'public-prize-pl', prize_id: 'public-prize-1', lang: 'pl', name: 'Nagroda publiczna PL', description: 'Opis nagrody publicznej.', restrictions: 'Bez zapisów.', fulfillment_notes: 'Czytaj szczegóły.' },
          { id: 'public-prize-en', prize_id: 'public-prize-1', lang: 'en', name: 'Public prize EN', description: 'Public prize description.', restrictions: 'No entries yet.', fulfillment_notes: 'Read details.' },
          { id: 'public-prize-he', prize_id: 'public-prize-1', lang: 'he', name: 'פרס ציבורי בעברית', description: 'תיאור הפרס הציבורי.', restrictions: 'אין הרשמה עדיין.', fulfillment_notes: 'קראו את הפרטים.' },
        ]);

        stub.seedTable('special_offer_links', [
          { id: 'draft-link-custom', offer_id: draftOfferId, link_type: 'custom', resource_id: null, url: '/special-offers/lefkara-giveaway-2026?lang=pl', label: 'Kampania Lefkara 2026', image_url: '/assets/cyprus_logo-128.png', is_primary: true, sort_order: 0 },
          { id: 'public-link-cars', offer_id: publicOfferId, link_type: 'cars', resource_id: null, url: '/car.html?lang=pl', label: 'Auta', image_url: '/assets/cyprus_logo-128.png', is_primary: true, sort_order: 0 },
          { id: 'public-link-transport', offer_id: publicOfferId, link_type: 'transport', resource_id: null, url: '/transport.html?lang=pl', label: 'Transport', image_url: null, is_primary: false, sort_order: 10 },
        ]);
        stub.seedTable('special_offer_link_translations', [
          { id: 'draft-link-pl', link_id: 'draft-link-custom', lang: 'pl', label: 'Kampania Lefkara 2026', description: 'Strona kampanii.', url: '/special-offers/lefkara-giveaway-2026?lang=pl' },
          { id: 'draft-link-en', link_id: 'draft-link-custom', lang: 'en', label: 'Lefkara Campaign 2026', description: 'Campaign page.', url: '/special-offers/lefkara-giveaway-2026?lang=en' },
          { id: 'draft-link-he', link_id: 'draft-link-custom', lang: 'he', label: 'קמפיין לפקרה 2026', description: 'עמוד הקמפיין.', url: '/special-offers/lefkara-giveaway-2026?lang=he' },
          { id: 'public-link-pl', link_id: 'public-link-cars', lang: 'pl', label: 'Auta na Cyprze', description: 'Wynajem auta na Cyprze.', url: '/car.html?lang=pl' },
          { id: 'public-link-en', link_id: 'public-link-cars', lang: 'en', label: 'Cars in Cyprus', description: 'Car rental in Cyprus.', url: '/car.html?lang=en' },
          { id: 'public-link-he', link_id: 'public-link-cars', lang: 'he', label: 'רכבים בקפריסין', description: 'השכרת רכב בקפריסין.', url: '/car.html?lang=he' },
          { id: 'public-link-transport-pl', link_id: 'public-link-transport', lang: 'pl', label: 'Transport na Cyprze', description: 'Transfery i transport na Cyprze.', url: '/transport.html?lang=pl' },
          { id: 'public-link-transport-en', link_id: 'public-link-transport', lang: 'en', label: 'Transport in Cyprus', description: 'Transfers and transport in Cyprus.', url: '/transport.html?lang=en' },
          { id: 'public-link-transport-he', link_id: 'public-link-transport', lang: 'he', label: 'הסעות בקפריסין', description: 'הסעות וטרנספרים בקפריסין.', url: '/transport.html?lang=he' },
        ]);

        const formFields = [
          ['field-first-name', draftOfferId, 'first_name', 'text', true, true, 10, {}],
          ['field-last-name', draftOfferId, 'last_name', 'text', true, true, 20, {}],
          ['field-email', draftOfferId, 'email', 'email', true, true, 30, {}],
          ['field-phone', draftOfferId, 'phone', 'phone', true, true, 40, {}],
          ['field-dob', draftOfferId, 'date_of_birth', 'date_of_birth', true, true, 50, { min_age: 18 }],
          ['field-country', draftOfferId, 'country', 'country', true, true, 60, {}],
          ['field-city', draftOfferId, 'city', 'city', false, true, 70, {}],
          ['field-answer', draftOfferId, 'contest_answer', 'contest_answer', true, true, 80, { min_length: 10 }],
          ['field-facebook', draftOfferId, 'facebook_profile_url', 'facebook_profile_url', true, true, 90, {}],
          ['field-shared-post', draftOfferId, 'shared_post_url', 'shared_post_url', true, true, 100, {}],
          ['field-terms', draftOfferId, 'terms_accepted', 'consent', true, true, 110, { must_be_true: true }],
          ['field-inactive', draftOfferId, 'internal_note', 'text', false, false, 120, {}],
          ['field-favorite', publicOptionsFormOfferId, 'favorite_activity', 'select', true, true, 10, {}],
          ['field-services', publicOptionsFormOfferId, 'interested_services', 'checkbox_group', false, true, 20, {}],
          ['submit-first-name', publicSubmitFormOfferId, 'first_name', 'text', true, true, 10, {}],
          ['submit-last-name', publicSubmitFormOfferId, 'last_name', 'text', true, true, 20, {}],
          ['submit-email', publicSubmitFormOfferId, 'email', 'email', true, true, 30, {}],
          ['submit-phone', publicSubmitFormOfferId, 'phone', 'phone', true, true, 40, {}],
          ['submit-dob', publicSubmitFormOfferId, 'date_of_birth', 'date_of_birth', true, true, 50, { min_age: 18 }],
          ['submit-country', publicSubmitFormOfferId, 'country', 'country', true, true, 60, {}],
          ['submit-city', publicSubmitFormOfferId, 'city', 'city', false, true, 70, {}],
          ['submit-answer', publicSubmitFormOfferId, 'contest_answer', 'contest_answer', true, true, 80, { min_length: 10 }],
          ['submit-facebook', publicSubmitFormOfferId, 'facebook_profile_url', 'facebook_profile_url', true, true, 90, {}],
          ['submit-shared-post', publicSubmitFormOfferId, 'shared_post_url', 'shared_post_url', true, true, 100, {}],
          ['submit-terms', publicSubmitFormOfferId, 'terms_accepted', 'consent', true, true, 110, { must_be_true: true }],
          ['submit-favorite', publicSubmitFormOfferId, 'favorite_activity', 'select', true, true, 120, {}],
          ['submit-services', publicSubmitFormOfferId, 'interested_services', 'checkbox_group', false, true, 130, {}],
        ].map(([id, offer_id, field_key, field_type, required, active, sort_order, validation_json]) => ({
          id,
          offer_id,
          field_key,
          field_type,
          required,
          active,
          sort_order,
          validation_json,
          admin_note: null,
        }));
        stub.seedTable('special_offer_form_fields', formFields);
        const formLabels: Record<string, Record<string, string>> = {
          first_name: { pl: 'Imię', en: 'First name', he: 'שם פרטי' },
          last_name: { pl: 'Nazwisko', en: 'Last name', he: 'שם משפחה' },
          email: { pl: 'E-mail', en: 'Email', he: 'אימייל' },
          phone: { pl: 'Telefon', en: 'Phone', he: 'טלפון' },
          date_of_birth: { pl: 'Data urodzenia', en: 'Date of birth', he: 'תאריך לידה' },
          country: { pl: 'Kraj', en: 'Country', he: 'מדינה' },
          city: { pl: 'Miasto', en: 'City', he: 'עיר' },
          contest_answer: { pl: 'Odpowiedź konkursowa', en: 'Contest answer', he: 'תשובת תחרות' },
          facebook_profile_url: { pl: 'Link do profilu Facebook', en: 'Facebook profile URL', he: 'קישור לפרופיל פייסבוק' },
          shared_post_url: { pl: 'Link do udostępnionego posta', en: 'Shared post URL', he: 'קישור לפוסט ששיתפתם' },
          terms_accepted: { pl: 'Akceptuję regulamin kampanii', en: 'I accept the campaign rules', he: 'אני מאשר/ת את כללי הקמפיין' },
          internal_note: { pl: 'Notatka wewnętrzna', en: 'Internal note', he: 'הערה פנימית' },
          favorite_activity: { pl: 'Ulubiona aktywność', en: 'Favorite activity', he: 'פעילות מועדפת' },
          interested_services: { pl: 'Interesujące usługi', en: 'Interested services', he: 'שירותים מעניינים' },
        };
        const optionRows: Record<string, Record<string, Array<{ value: string; label: string }>>> = {
          favorite_activity: {
            pl: [{ value: 'walking', label: 'Spacer' }, { value: 'food', label: 'Jedzenie' }],
            en: [{ value: 'walking', label: 'Walking' }, { value: 'food', label: 'Food' }],
            he: [{ value: 'walking', label: 'הליכה' }, { value: 'food', label: 'אוכל' }],
          },
          interested_services: {
            pl: [{ value: 'cars', label: 'Auta' }, { value: 'trips', label: 'Wycieczki' }],
            en: [{ value: 'cars', label: 'Cars' }, { value: 'trips', label: 'Trips' }],
            he: [{ value: 'cars', label: 'רכבים' }, { value: 'trips', label: 'טיולים' }],
          },
        };
        stub.seedTable('special_offer_form_field_translations', formFields.flatMap((field: any) => ['pl', 'en', 'he'].map((lang) => ({
          id: `${field.id}-${lang}`,
          field_id: field.id,
          lang,
          label: formLabels[field.field_key][lang],
          placeholder: field.field_key === 'email'
            ? 'name@example.com'
            : field.field_key === 'favorite_activity'
              ? (lang === 'pl' ? 'Wybierz aktywność' : lang === 'en' ? 'Choose activity' : 'בחרו פעילות')
              : '',
          help_text: lang === 'pl' ? 'Wypełnij to pole formularza.' : lang === 'en' ? 'Fill in this form field.' : 'יש למלא שדה זה.',
          options_json: optionRows[field.field_key]?.[lang] || [],
        }))));

        stub.seedTable('special_offer_entries', existingEntryStatus ? [{
          id: 'existing-entry-1',
          offer_id: publicSubmitFormOfferId,
          user_id: 'participant-user-1',
          reference: 'SO-EXISTING1',
          status: existingEntryStatus,
          submitted_lang: 'en',
          correction_count: Number(existingCorrectionCount || 0),
          corrected_at: Number(existingCorrectionCount || 0) > 0 ? '2026-07-10T12:00:00.000Z' : null,
          correction_client_submission_id: Number(existingCorrectionCount || 0) > 0 ? '11111111-1111-4111-8111-111111111111' : null,
          created_at: '2026-07-10T10:00:00.000Z',
          reviewed_at: existingEntryStatus === 'approved' ? '2026-07-10T11:00:00.000Z' : null,
        }] : []);
        const answerSnapshots = formFields
          .filter((field: any) => field.offer_id === publicSubmitFormOfferId && ['first_name', 'email', 'terms_accepted'].includes(field.field_key))
          .map((field: any) => ({
            id: `existing-answer-${field.field_key}`,
            entry_id: 'existing-entry-1',
            field_id: field.id,
            field_key: field.field_key,
            value_text: field.field_key === 'first_name' ? 'Existing' : field.field_key === 'email' ? 'participant@example.com' : 'true',
            value_json: field.field_key === 'terms_accepted' ? true : field.field_key === 'first_name' ? 'Existing' : 'participant@example.com',
            field_snapshot_json: {
              field_key: field.field_key,
              field_type: field.field_type,
              required: field.required,
              sort_order: field.sort_order,
              label: formLabels[field.field_key].en,
              options_json: [],
            },
            created_at: '2026-07-10T10:00:01.000Z',
          }));
        stub.seedTable('special_offer_entry_answers', existingEntryStatus ? answerSnapshots : []);
        stub.seedTable('special_offer_official_posts', [{
          id: 'official-post-submit-1',
          offer_id: publicSubmitFormOfferId,
          post_order: 1,
          week_number: 1,
          admin_title: 'Official Facebook post',
          platform: 'facebook',
          official_url: 'https://facebook.com/cypruseye/posts/test',
          published_at: '2026-07-10T10:00:00.000Z',
          comment_deadline_at: '2026-12-30T20:59:00.000Z',
          active: true,
          created_at: '2026-07-10T10:00:00.000Z',
          updated_at: '2026-07-10T10:00:00.000Z',
        }]);
        stub.seedTable('special_offer_entry_activities', []);
        stub.seedTable('special_offer_tasks', []);
        stub.seedTable('special_offer_entry_tasks', []);
        stub.seedTable('special_offer_draws', []);
        stub.seedTable('special_offer_draw_entries', []);
        stub.seedTable('special_offer_winners', []);
      },
    };
  }, {
    adminId: ADMIN_ID,
    draftOfferId: DRAFT_OFFER_ID,
    publicOfferId: PUBLIC_OFFER_ID,
    publicEmptyFormOfferId: PUBLIC_EMPTY_FORM_OFFER_ID,
    publicOptionsFormOfferId: PUBLIC_OPTIONS_FORM_OFFER_ID,
    publicSubmitFormOfferId: PUBLIC_SUBMIT_FORM_OFFER_ID,
    adminSession: Boolean(options.adminSession),
    participantSession: Boolean(options.participantSession),
    unconfirmedSession: Boolean(options.unconfirmedSession),
    rpcError: options.rpcError || '',
    rpcReference: options.rpcReference || '',
    existingEntryStatus: options.existingEntryStatus || '',
    existingCorrectionCount: options.existingCorrectionCount || 0,
    insertEntryOnSubmit: Boolean(options.insertEntryOnSubmit),
  });
}

async function bodyText(page: Page) {
  return page.locator('body').innerText();
}

async function fillValidSubmitForm(page: Page) {
  const form = page.locator('[data-special-offer-entry-form]');
  await form.locator('[name="first_name"]').fill('Anna');
  await form.locator('[name="last_name"]').fill('Nowak');
  await expect(form.locator('[name="email"]')).toHaveValue('participant@example.com');
  await form.locator('.ce-phone-input__local').fill('99123456');
  await form.locator('[name="date_of_birth"]').fill('1990-01-01');
  await form.locator('[name="country"]').fill('Cyprus');
  await form.locator('[name="city"]').fill('Larnaca');
  await form.locator('[name="contest_answer"]').fill('I would love to visit Lefkara because it is beautiful.');
  await form.locator('[name="facebook_profile_url"]').fill('https://facebook.com/test.profile');
  await form.locator('[name="shared_post_url"]').fill('https://facebook.com/test.post');
  await form.locator('[name="favorite_activity"]').selectOption('walking');
  await form.locator('[name="interested_services"][value="cars"]').check();
  await form.locator('[name="terms_accepted"]').check();
}

test.describe('Special Offer public read-only landing', () => {
  test('shows safe unavailable message for a missing campaign slug', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page);
    await page.goto('/special-offer.html?slug=missing-campaign&lang=en');
    await waitForSupabaseStub(page);

    await expect(page.getByRole('heading', { name: 'Campaign is not available yet.' })).toBeVisible();
    await expect(page.locator('[data-special-offer-content]')).toBeHidden();
  });

  test('blocks draft/private campaigns for public users with a safe unavailable message', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page);
    await page.goto('/special-offer.html?slug=lefkara-giveaway-2026&lang=en');
    await waitForSupabaseStub(page);

    await expect(page.getByRole('heading', { name: 'Campaign is not available yet.' })).toBeVisible();
    await expect(page.getByText('Win 3 days in Lefkara')).toHaveCount(0);
    await expect(page.locator('[data-special-offer-content]')).toBeHidden();
    await expect(page.locator('[data-special-offer-entry-placeholder]')).toBeHidden();
  });

  test('renders public active campaigns with PL/EN/HE, prize translations, CTAs and no required form state', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page);
    await page.goto('/special-offers/published-sample-2026?lang=en');
    await waitForSupabaseStub(page);

    await expect(page.getByRole('heading', { name: 'Published public campaign' })).toBeVisible();
    const landingRpcCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
    expect(landingRpcCalls).toEqual(expect.arrayContaining([
      expect.objectContaining({
        name: 'get_public_special_offer_landing',
        params: { p_slug: 'published-sample-2026' },
      }),
    ]));
    await expect(page.getByText('Public prize EN')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cars in Cyprus' })).toHaveAttribute('href', /\/car\.html\?lang=en$/);
    const carsCard = page.locator('.special-offer-link-card').filter({ hasText: 'Cars in Cyprus' });
    await expect(carsCard.locator('img')).toHaveAttribute('src', '/assets/cyprus_logo-128.png');
    await expect(carsCard.locator('img')).toHaveAttribute('loading', 'lazy');
    await expect(carsCard.locator('img')).toHaveAttribute('decoding', 'async');
    await expect(carsCard.locator('img')).toHaveAttribute('alt', 'Cars in Cyprus');
    const transportCard = page.locator('.special-offer-link-card').filter({ hasText: 'Transport in Cyprus' });
    await expect(transportCard.locator('img')).toHaveCount(0);
    await expect(transportCard.getByRole('link', { name: 'Transport in Cyprus' })).toHaveAttribute('href', /\/transport\.html\?lang=en$/);
    await expect(page.getByText('This campaign does not require an entry form.')).toBeVisible();
    await expect(page.locator('[data-special-offer-form-field]')).toHaveCount(0);

    await page.getByRole('button', { name: 'PL', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Publiczna kampania testowa' })).toBeVisible();
    await expect(page.getByText('Nagroda publiczna PL')).toBeVisible();

    await page.getByRole('button', { name: 'HE', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'קמפיין ציבורי לדוגמה' })).toBeVisible();
    await expect(page.getByText('פרס ציבורי בעברית')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('link', { name: 'רכבים בקפריסין' })).toHaveAttribute('href', /\/car\.html\?lang=he$/);
    await expect(page.locator('.special-offer-link-card').filter({ hasText: 'רכבים בקפריסין' }).locator('img')).toHaveAttribute('alt', 'רכבים בקפריסין');

    const text = await bodyText(page);
    expect(text).not.toContain('undefined');
    expect(text).not.toContain('null');
  });

  test('uses clean route SEO tags for public campaigns and keeps preview noindex', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { adminSession: true });
    await page.goto('/special-offer.html?slug=published-sample-2026&lang=en');
    await waitForSupabaseStub(page);

    const seo = await page.evaluate(() => ({
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
      alternates: Array.from(document.querySelectorAll('link[rel="alternate"][data-special-offer-hreflang]')).map((node) => ({
        lang: node.getAttribute('hreflang'),
        href: node.getAttribute('href'),
      })),
      ogUrl: document.querySelector('meta[property="og:url"]')?.getAttribute('content') || '',
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '',
      robots: document.querySelector('meta[name="robots"][data-special-offer-robots]')?.getAttribute('content') || '',
    }));

    expect(seo.canonical).toMatch(/\/special-offers\/published-sample-2026\?lang=en$/);
    expect(seo.ogUrl).toBe(seo.canonical);
    expect(seo.ogTitle).toContain('Published public campaign');
    expect(seo.robots).toBe('');
    expect(seo.alternates).toEqual(expect.arrayContaining([
      expect.objectContaining({ lang: 'pl', href: expect.stringMatching(/\/special-offers\/published-sample-2026\?lang=pl$/) }),
      expect.objectContaining({ lang: 'en', href: expect.stringMatching(/\/special-offers\/published-sample-2026\?lang=en$/) }),
      expect.objectContaining({ lang: 'he', href: expect.stringMatching(/\/special-offers\/published-sample-2026\?lang=he$/) }),
      expect.objectContaining({ lang: 'x-default', href: expect.stringMatching(/\/special-offers\/published-sample-2026\?lang=pl$/) }),
    ]));

    await page.goto('/special-offer.html?slug=lefkara-giveaway-2026&lang=en&admin_preview=1');
    await waitForSupabaseStub(page);
    await expect(page.locator('meta[name="robots"][data-special-offer-robots]')).toHaveAttribute('content', 'noindex, nofollow');
  });

  test('renders draft/private campaign through authenticated admin preview only', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { adminSession: true });
    await page.goto('/special-offers/lefkara-giveaway-2026?lang=he&admin_preview=1');
    await waitForSupabaseStub(page);

    await expect(page.getByText('תצוגה מקדימה למנהל')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'זכו ב-3 ימים בלפקרה + רכב ל-3 ימים' })).toBeVisible();
    await expect(page.getByText('3 ימים / 2 לילות ב-7 Kamares + רכב ל-3 ימים')).toBeVisible();
    await expect(page.getByText('האם הרכב כלול?')).toBeVisible();
    await expect(page.getByRole('link', { name: 'קמפיין לפקרה 2026' })).toHaveAttribute('href', /\/special-offers\/lefkara-giveaway-2026\?lang=he$/);
    await expect(page.locator('.special-offer-link-card').filter({ hasText: 'קמפיין לפקרה 2026' }).locator('img')).toHaveAttribute('src', '/assets/cyprus_logo-128.png');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('meta[name="robots"][data-special-offer-robots]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.getByText('alert("x")')).toHaveCount(0);

    const text = await bodyText(page);
    expect(text).not.toContain('undefined');
    expect(text).not.toContain('null');
  });

  test('renders admin preview form fields in PL/EN/HE with phone helper, validation hints and disabled submit', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { adminSession: true });
    await page.goto('/special-offer.html?slug=lefkara-giveaway-2026&lang=pl&admin_preview=1');
    await waitForSupabaseStub(page);

    const formSection = page.locator('[data-special-offer-entry-placeholder]');
    await expect(formSection.getByRole('heading', { name: 'Formularz zgłoszeniowy' })).toBeVisible();
    await expect(formSection.locator('[data-special-offer-form-field]')).toHaveCount(11);
    await expect(formSection.locator('[data-special-offer-form-field]').nth(0)).toContainText('Imię');
    await expect(formSection.locator('[data-special-offer-form-field]').nth(1)).toContainText('Nazwisko');
    await expect(formSection.locator('[data-special-offer-form-field]').nth(3)).toContainText('Telefon');
    await expect(formSection.locator('.ce-phone-input__button')).toBeVisible();
    await expect(formSection.locator('[name="date_of_birth"]')).toHaveAttribute('data-min-age', '18');
    const dobMax = await formSection.locator('[name="date_of_birth"]').getAttribute('max');
    expect(dobMax).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await expect(formSection.locator('[name="contest_answer"]')).toHaveAttribute('minlength', '10');
    await expect(formSection.locator('[name="terms_accepted"]')).toBeVisible();
    await expect(formSection.locator('[name="terms_accepted"]')).toHaveAttribute('required', '');
    await expect(formSection.getByRole('button', { name: 'Wyślij zgłoszenie' })).toBeDisabled();
    await expect(formSection).toContainText('Podgląd formularza. Wysyłanie zgłoszeń nie jest jeszcze dostępne.');

    const beforeClickRows = await page.evaluate(() => ({
      entries: (window as any).__supabaseStub.getTableRows('special_offer_entries').length,
      answers: (window as any).__supabaseStub.getTableRows('special_offer_entry_answers').length,
    }));
    await page.evaluate(() => {
      const button = document.querySelector('[data-special-offer-entry-placeholder] button');
      if (button instanceof HTMLButtonElement) button.click();
    });
    const afterClickRows = await page.evaluate(() => ({
      entries: (window as any).__supabaseStub.getTableRows('special_offer_entries').length,
      answers: (window as any).__supabaseStub.getTableRows('special_offer_entry_answers').length,
    }));
    expect(afterClickRows).toEqual(beforeClickRows);

    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(formSection.locator('[data-special-offer-form-field]').nth(0)).toContainText('First name');
    await expect(formSection.getByRole('button', { name: 'Submit entry' })).toBeDisabled();

    await page.getByRole('button', { name: 'HE', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(formSection).toHaveAttribute('dir', 'rtl');
    await expect(formSection.locator('[data-special-offer-form-field]').nth(0)).toContainText('שם פרטי');
    await expect(formSection.locator('[data-special-offer-form-field]').nth(3)).toContainText('טלפון');
    await expect(formSection.getByRole('button', { name: 'שליחת הרשמה' })).toBeDisabled();
    await expect(formSection).toContainText('תצוגה מקדימה של הטופס. שליחת הרשמות עדיין אינה זמינה.');
  });

  test('renders form option fields for confirmed signed-in users and safe empty form states', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { participantSession: true });
    await page.goto('/special-offers/published-options-form-2026?lang=en');
    await waitForSupabaseStub(page);

    const formSection = page.locator('[data-special-offer-entry-placeholder]');
    await expect(formSection.locator('[data-special-offer-form-field]')).toHaveCount(2);
    await expect(formSection.locator('select[name="favorite_activity"]')).toBeVisible();
    await expect(formSection.locator('select[name="favorite_activity"] option')).toContainText(['Choose activity', 'Walking', 'Food']);
    await expect(formSection.locator('[data-special-offer-form-field="interested_services"]')).toContainText('Cars');
    await expect(formSection.locator('[data-special-offer-form-field="interested_services"]')).toContainText('Trips');
    await expect(formSection.getByRole('button', { name: 'Submit entry' })).toBeEnabled();

    await page.goto('/special-offers/published-empty-form-2026?lang=en');
    await waitForSupabaseStub(page);
    await expect(page.getByText('The entry form has not been configured yet.')).toBeVisible();
    await expect(page.locator('[data-special-offer-form-field]')).toHaveCount(0);
  });

  for (const status of ['submitted', 'pending_review', 'approved', 'rejected', 'disqualified', 'withdrawn']) {
    test(`hides the main form when the confirmed user already has a ${status} entry`, async ({ page }) => {
      await prepareSpecialOfferLandingStub(page, { participantSession: true, existingEntryStatus: status });
      await page.goto('/special-offers/published-submit-form-2026?lang=en');
      await waitForSupabaseStub(page);

      const formSection = page.locator('[data-special-offer-entry-placeholder]');
      await expect(formSection.locator('[data-special-offer-existing-entry]')).toBeVisible();
      await expect(formSection).toContainText('Your entry has already been submitted.');
      await expect(formSection).toContainText('SO-EXISTING1');
      await expect(formSection).toContainText(status);
      await expect(formSection.locator('[data-special-offer-entry-form]')).toHaveCount(0);
      await expect(formSection.getByRole('button', { name: 'Submit entry' })).toHaveCount(0);

      const rpcCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
      expect(rpcCalls.filter((call: any) => call.name === 'submit_special_offer_entry')).toHaveLength(0);
    });
  }

  test('lets a confirmed participant view and save the only correction once', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { participantSession: true, existingEntryStatus: 'approved' });
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);

    const formSection = page.locator('[data-special-offer-entry-placeholder]');
    await expect(formSection.locator('[data-special-offer-existing-entry]')).toBeVisible();
    await expect(formSection.getByRole('button', { name: 'View form' })).toBeVisible();
    await expect(formSection.getByRole('button', { name: 'Edit form' })).toBeVisible();

    await formSection.getByRole('button', { name: 'View form' }).click();
    await expect(page.locator('[data-special-offer-entry-form-modal="view"]')).toBeVisible();
    await expect(page.locator('[data-special-offer-entry-form-modal="view"]')).toContainText('Existing');
    await page.locator('.special-offer-claim-modal__close[data-special-offer-entry-form-close]').click();
    await expect(page.locator('[data-special-offer-entry-form-modal="view"]')).toHaveCount(0);

    await formSection.getByRole('button', { name: 'Edit form' }).click();
    await expect(page.locator('[data-special-offer-entry-form-modal="edit"]')).toBeVisible();
    await page.locator('[data-special-offer-entry-form-modal="edit"] input[name="first_name"]').fill('Corrected');
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('[data-special-offer-entry-correction-submit]').click();
    await expect(formSection).toContainText('The only correction has already been used.');
    await expect(formSection.getByRole('button', { name: 'Edit form' })).toHaveCount(0);

    const state = await page.evaluate(() => ({
      entry: (window as any).__supabaseStub.getTableRows('special_offer_entries')[0],
      answers: (window as any).__supabaseStub.getTableRows('special_offer_entry_answers'),
      calls: (window as any).__supabaseStub.getRpcCalls().filter((call: any) => call.name === 'update_special_offer_entry_once'),
    }));
    expect(state.entry.status).toBe('pending_review');
    expect(state.entry.correction_count).toBe(1);
    expect(state.answers.find((row: any) => row.field_key === 'first_name')?.value_json).toBe('Corrected');
    expect(state.calls).toHaveLength(1);
    expect(state.calls[0].params).toMatchObject({
      p_entry_id: 'existing-entry-1',
    });
  });

  test('keeps existing corrected entries permanently read-only in the public UI', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { participantSession: true, existingEntryStatus: 'pending_review', existingCorrectionCount: 1 });
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);

    const formSection = page.locator('[data-special-offer-entry-placeholder]');
    await expect(formSection.locator('[data-special-offer-existing-entry]')).toBeVisible();
    await expect(formSection).toContainText('The only correction has already been used.');
    await expect(formSection.getByRole('button', { name: 'View form' })).toBeVisible();
    await expect(formSection.getByRole('button', { name: 'Edit form' })).toHaveCount(0);
    await expect(formSection.getByRole('button', { name: 'Submit entry' })).toHaveCount(0);
  });

  test('keeps public campaign visible but locks active form for anonymous users', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page);
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);

    await expect(page.getByRole('heading', { name: 'Public submit test campaign' })).toBeVisible();
    await expect(page.locator('[data-special-offer-entry-form]')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Sign in to submit your entry' })).toBeVisible();
    await page.getByRole('button', { name: 'Fill in the form' }).click();
    await expect(page.locator('#auth-modal')).toHaveClass(/is-open/);
    const rpcCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
    expect(rpcCalls.filter((call: any) => call.name === 'submit_special_offer_entry')).toHaveLength(0);
  });

  test('keeps active form locked for signed-in users without confirmed email', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { unconfirmedSession: true });
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);

    await expect(page.getByRole('heading', { name: 'Public submit test campaign' })).toBeVisible();
    await expect(page.locator('[data-special-offer-entry-form]')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Confirm your email address' })).toBeVisible();
    await page.getByRole('button', { name: 'I confirmed my email / Refresh access' }).click();
    await expect(page.getByRole('heading', { name: 'Confirm your email address' })).toBeVisible();
    const rpcCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
    expect(rpcCalls.filter((call: any) => call.name === 'submit_special_offer_entry')).toHaveLength(0);
  });

  test('hides broken linked-service images without breaking the card layout', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page);
    await page.goto('/special-offers/published-sample-2026?lang=en');
    await waitForSupabaseStub(page);

    const carsCard = page.locator('.special-offer-link-card').filter({ hasText: 'Cars in Cyprus' });
    await expect(carsCard.locator('img')).toBeVisible();
    await carsCard.locator('img').dispatchEvent('error');
    await expect(carsCard.locator('img')).toHaveCount(0);
    await expect(carsCard).toContainText('Cars in Cyprus');
    await expect(carsCard.getByRole('link', { name: 'Cars in Cyprus' })).toHaveAttribute('href', /\/car\.html\?lang=en$/);
  });

  test('does not expose admin preview for anonymous users', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page);
    await page.goto('/special-offer.html?slug=lefkara-giveaway-2026&lang=en&admin_preview=1');
    await waitForSupabaseStub(page);

    await expect(page.getByRole('heading', { name: 'Campaign is not available yet.' })).toBeVisible();
    await expect(page.getByText('Admin preview')).toHaveCount(0);
  });

  test('keeps admin preview submit disabled and never calls RPC', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { adminSession: true });
    await page.goto('/special-offer.html?slug=lefkara-giveaway-2026&lang=en&admin_preview=1');
    await waitForSupabaseStub(page);

    await expect(page.locator('[data-special-offer-entry-form]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Submit entry' })).toBeDisabled();
    await page.getByRole('button', { name: 'Submit entry' }).click({ force: true });
    const rpcCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
    expect(rpcCalls).toHaveLength(0);
  });

  test('unlocks active form after login and keeps data across language changes', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page);
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);

    await expect(page.locator('[data-special-offer-entry-form]')).toHaveCount(0);
    // Prove the real session wrapper does not retain its first anonymous read.
    const beforeLogin = await page.evaluate(async () => (
      (await (window as any).supabase.auth.getSessionSafe({ force: true })).data.session
    ));
    expect(beforeLogin).toBeNull();
    await page.getByRole('button', { name: 'Fill in the form' }).click();
    await expect(page.locator('#auth-modal')).toHaveClass(/is-open/);

    await page.evaluate(() => {
      (window as any).CE_STATE = {
        ...((window as any).CE_STATE || {}),
        session: {
          user: {
            id: 'participant-user-1',
            email: 'participant@example.com',
            confirmed_at: new Date().toISOString(),
            email_confirmed_at: new Date().toISOString(),
            user_metadata: { username: 'participant' },
          },
          access_token: 'participant-test-token',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
        },
      };
      (window as any).__supabaseStub.setSession({
        id: 'participant-user-1',
        email: 'participant@example.com',
        user_metadata: { username: 'participant' },
      });
      document.dispatchEvent(new CustomEvent('ce-auth:post-login', { detail: { redirectTarget: location.href } }));
      const overlay = document.querySelector('[data-auth-success-overlay]');
      overlay?.classList.remove('is-visible');
      overlay?.setAttribute('aria-hidden', 'true');
      overlay?.setAttribute('data-visible', 'false');
    });
    const afterLogin = await page.evaluate(async () => (
      (await (window as any).supabase.auth.getSessionSafe({ force: true })).data.session?.user?.id
    ));
    expect(afterLogin).toBe('participant-user-1');
    const form = page.locator('[data-special-offer-entry-form]');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="email"]')).toHaveValue('participant@example.com');
    await expect(form.locator('[name="email"]')).toHaveAttribute('readonly', '');
    await form.locator('[name="first_name"]').fill('Maria');
    await form.locator('[name="last_name"]').fill('Tester');
    await form.locator('[name="contest_answer"]').fill('This answer should remain in memory.');

    await page.getByRole('button', { name: 'PL', exact: true }).click();
    await expect(page.locator('[name="first_name"]')).toHaveValue('Maria');
    await expect(page.locator('[name="last_name"]')).toHaveValue('Tester');
    await expect(page.locator('[name="contest_answer"]')).toHaveValue('This answer should remain in memory.');
    await page.getByRole('button', { name: 'HE', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('[name="first_name"]')).toHaveValue('Maria');
  });

  test('validates required, email, URL, phone, min age, consent and options before RPC', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { participantSession: true });
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);

    const form = page.locator('[data-special-offer-entry-form]');
    await expect(form.locator('[name="email"]')).toHaveValue('participant@example.com');
    await expect(form.locator('[name="email"]')).toHaveAttribute('readonly', '');

    await page.getByRole('button', { name: 'Submit entry' }).click();
    await expect(page.locator('[data-special-offer-error-summary]')).toContainText('Check the form fields');
    await expect(page.locator('[data-special-offer-form-field="first_name"]')).toContainText('Complete this required field.');

    await form.locator('[name="first_name"]').fill('Anna');
    await form.locator('[name="last_name"]').fill('Nowak');
    await form.locator('.ce-phone-input__local').fill('abc');
    await form.locator('[name="date_of_birth"]').fill('2020-01-01');
    await form.locator('[name="country"]').fill('Cyprus');
    await form.locator('[name="contest_answer"]').fill('short');
    await form.locator('[name="facebook_profile_url"]').fill('facebook');
    await form.locator('[name="shared_post_url"]').fill('https://facebook.com/post');
    await page.evaluate(() => {
      const select = document.querySelector('[name="favorite_activity"]') as HTMLSelectElement | null;
      if (select) {
        const option = document.createElement('option');
        option.value = 'hacked';
        option.textContent = 'Hacked';
        select.append(option);
        select.value = 'hacked';
      }
    });
    await page.getByRole('button', { name: 'Submit entry' }).click();
    await expect(page.locator('[data-special-offer-form-field="phone"]')).toContainText('Enter a valid phone number');
    await expect(page.locator('[data-special-offer-form-field="date_of_birth"]')).toContainText('minimum age');
    await expect(page.locator('[data-special-offer-form-field="facebook_profile_url"]')).toContainText('valid link');
    await expect(page.locator('[data-special-offer-form-field="terms_accepted"]')).toContainText('consent is required');
    await expect(page.locator('[data-special-offer-form-field="favorite_activity"]')).toContainText('available options');
    const rpcCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
    expect(rpcCalls.filter((call: any) => call.name === 'submit_special_offer_entry')).toHaveLength(0);
  });

  test('submits through RPC once with safe payload, idempotency key and success state', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { participantSession: true, rpcReference: 'SO-OK123456' });
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);
    await page.evaluate(() => {
      localStorage.setItem('cypruseye_referral_code', JSON.stringify({
        code: 'CYREF123',
        source: 'url',
        capturedAt: Date.now(),
        expiresAt: Date.now() + 86400000,
        locked: true,
      }));
    });
    await fillValidSubmitForm(page);

    await page.evaluate(() => {
      const button = document.querySelector('[data-special-offer-submit]') as HTMLButtonElement | null;
      button?.click();
      button?.click();
    });

    await expect(page.getByText('Entry reference: SO-OK123456')).toBeVisible();
    await expect(page.getByText('Your entry has been saved and is awaiting manual review.')).toBeVisible();
    await expect(page.getByText('entry-hidden-id')).toHaveCount(0);

    const rpcCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
    const submitCalls = rpcCalls.filter((call: any) => call.name === 'submit_special_offer_entry');
    expect(submitCalls).toHaveLength(1);
    expect(submitCalls[0].params.p_offer_slug).toBe('published-submit-form-2026');
    expect(submitCalls[0].params.p_lang).toBe('en');
    expect(submitCalls[0].params.p_client_submission_id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(submitCalls[0].params.p_referral_code).toBe('CYREF123');
    expect(submitCalls[0].params.p_referral_source).toBe('url');
    expect(submitCalls[0].params.p_answers).toMatchObject({
      first_name: 'Anna',
      last_name: 'Nowak',
      email: 'participant@example.com',
      phone: '+357 99123456',
      date_of_birth: '1990-01-01',
      country: 'Cyprus',
      city: 'Larnaca',
      contest_answer: 'I would love to visit Lefkara because it is beautiful.',
      facebook_profile_url: 'https://facebook.com/test.profile',
      shared_post_url: 'https://facebook.com/test.post',
      favorite_activity: 'walking',
      interested_services: ['cars'],
      terms_accepted: true,
    });
    const source = await page.request.get('/js/special-offer.js').then((response) => response.text());
    expect(source).not.toMatch(/\.from\(['"`]special_offer_(entries|entry_answers)['"`]\)[\s\S]{0,300}\.(insert|update|delete|upsert)\(/);
  });

  test('refreshes My Activity after successful submit without campaign payload TypeError', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await prepareSpecialOfferLandingStub(page, {
      participantSession: true,
      rpcReference: 'SO-624CF4616F',
      insertEntryOnSubmit: true,
    });
    await page.goto('/special-offers/published-submit-form-2026?lang=pl');
    await waitForSupabaseStub(page);
    await fillValidSubmitForm(page);

    await page.locator('[data-special-offer-submit]').click();

    const formSection = page.locator('[data-special-offer-entry-placeholder]');
    await expect(formSection).toContainText('SO-624CF4616F');
    await expect(formSection).toContainText('pending_review');
    await expect(page.getByText('Oficjalne posty')).toBeVisible();
    await expect(page.getByText('Official Facebook post')).toBeVisible();
    await expect(page.locator('[data-special-offer-entry-form]')).toHaveCount(0);

    const submitCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls().filter((call: any) => call.name === 'submit_special_offer_entry'));
    expect(submitCalls).toHaveLength(1);
    expect(pageErrors.join('\n')).not.toContain('Cannot read properties of undefined');
    expect(consoleErrors.join('\n')).not.toContain('Cannot read properties of undefined');
  });

  test('keeps the same submission id for retryable RPC errors and maps duplicate/max errors safely', async ({ page }) => {
    await prepareSpecialOfferLandingStub(page, { participantSession: true, rpcError: 'network_error' });
    await page.goto('/special-offers/published-submit-form-2026?lang=en');
    await waitForSupabaseStub(page);
    await fillValidSubmitForm(page);

    await page.getByRole('button', { name: 'Submit entry' }).click();
    await expect(page.locator('[data-special-offer-form-status]')).toContainText('Connection problem');
    await page.getByRole('button', { name: 'Submit entry' }).click();
    const retryCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls());
    const submitRetryCalls = retryCalls.filter((call: any) => call.name === 'submit_special_offer_entry');
    expect(submitRetryCalls).toHaveLength(2);
    expect(submitRetryCalls[0].params.p_client_submission_id).toBe(submitRetryCalls[1].params.p_client_submission_id);

    await page.evaluate(() => {
      (window as any).__supabaseStub.clearRpcCalls();
      (window as any).__supabaseStub.setRpcHandler('submit_special_offer_entry', async () => ({
        data: null,
        error: { message: 'duplicate_entry' },
      }));
    });
    await page.getByRole('button', { name: 'Submit entry' }).click();
    await expect(page.locator('[data-special-offer-form-status]')).toContainText('already have an entry');

    await page.evaluate(() => {
      (window as any).__supabaseStub.setRpcHandler('submit_special_offer_entry', async () => ({
        data: null,
        error: { message: 'max_entries_reached' },
      }));
    });
    await page.getByRole('button', { name: 'Submit entry' }).click();
    await expect(page.locator('[data-special-offer-form-status]')).toContainText('maximum number of entries');
  });

  test('handles production entry_id ambiguity RPC failure without TypeError or form data loss', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    await prepareSpecialOfferLandingStub(page, {
      participantSession: true,
      rpcError: 'column reference "entry_id" is ambiguous',
    });
    await page.goto('/special-offers/published-submit-form-2026?lang=pl');
    await waitForSupabaseStub(page);
    await fillValidSubmitForm(page);

    await page.locator('[data-special-offer-submit]').click();

    await expect(page.locator('[data-special-offer-form-status]')).toContainText('Nie udało się wysłać zgłoszenia. Spróbuj ponownie za chwilę.');
    await expect(page.locator('[data-special-offer-submit]')).toBeEnabled();
    await expect(page.locator('[name="first_name"]')).toHaveValue('Anna');
    await expect(page.locator('[name="contest_answer"]')).toHaveValue('I would love to visit Lefkara because it is beautiful.');
    expect(pageErrors.join('\n')).not.toContain('Cannot read properties of undefined');
    expect(consoleErrors.join('\n')).toContain('Special Offer entry submit failed');

    const submitCalls = await page.evaluate(() => (window as any).__supabaseStub.getRpcCalls().filter((call: any) => call.name === 'submit_special_offer_entry'));
    expect(submitCalls).toHaveLength(1);
  });

  test('keeps mobile landing within the viewport and performs no forbidden writes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await prepareSpecialOfferLandingStub(page, { adminSession: true });
    await page.goto('/special-offer.html?slug=lefkara-giveaway-2026&lang=he&admin_preview=1');
    await waitForSupabaseStub(page);
    await expect(page.getByRole('heading', { name: 'זכו ב-3 ימים בלפקרה + רכב ל-3 ימים' })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    const forbiddenCounts = await page.evaluate(() => {
      const stub = (window as any).__supabaseStub;
      return [
        'special_offer_entries',
        'special_offer_entry_answers',
        'special_offer_tasks',
        'special_offer_entry_tasks',
        'special_offer_draws',
        'special_offer_draw_entries',
        'special_offer_winners',
      ].map((table) => [table, stub.getTableRows(table).length]);
    });
    expect(Object.fromEntries(forbiddenCounts)).toEqual({
      special_offer_entries: 0,
      special_offer_entry_answers: 0,
      special_offer_tasks: 0,
      special_offer_entry_tasks: 0,
      special_offer_draws: 0,
      special_offer_draw_entries: 0,
      special_offer_winners: 0,
    });

    const source = await page.request.get('/js/special-offer.js').then((response) => response.text());
    expect(source).not.toMatch(/\.from\(['"`]special_offer_(entries|entry_answers)['"`]\)[\s\S]{0,300}\.(insert|update|delete|upsert)\(/);
    expect(source).toContain("submit_special_offer_entry");
    expect(source).not.toContain('.storage');
  });
});
