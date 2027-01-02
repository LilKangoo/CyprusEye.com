import path from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const HOTEL_ID = '11111111-1111-4111-8111-111111111111';
const PARTNER_ID = '22222222-2222-4222-8222-222222222222';
const ASSIGNMENT_ID = '33333333-3333-4333-8333-333333333333';
const ROOM_ID = '44444444-4444-4444-8444-444444444444';
const PLAN_ID = '55555555-5555-4555-8555-555555555555';
const RATE_ID = '66666666-6666-4666-8666-666666666666';
const SCHEDULE_ID = '443065c0-984a-5de3-a22a-d03042c41107';
const SCHEDULE_TIER_ID = '2aa13aac-b0c1-a4c5-7183-ddedd93dee57';
const PROPOSAL_ID = '77777777-7777-4777-8777-777777777777';
const REVIEW_ID = '88888888-8888-4888-8888-888888888888';
const ACTIVITY_ID = '99999999-9999-4999-8999-999999999999';
const POLICY_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EXTERNAL_SOURCE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const TOKEN = 'a'.repeat(64);
const NEXT_TOKEN = 'b'.repeat(64);
const PLAN_FINGERPRINT = 'c'.repeat(64);

type BrowserIssues = { console: string[]; page: string[]; requests: string[] };
const browserIssues = new WeakMap<Page, BrowserIssues>();

export async function installHarness(
  page: Page,
  viewport: { width: number; height: number },
  language = 'en',
  options: { externalCalendar?: boolean; commercialOwnerPreset?: boolean; providerTypes?: boolean; secretConfigured?: boolean; failExternalPreview?: boolean } = {},
): Promise<void> {
  await page.route('**/__h3_2b_partner_workspace_harness__', async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html></html>' });
  });
  await page.goto('/__h3_2b_partner_workspace_harness__');
  const issues: BrowserIssues = { console: [], page: [], requests: [] };
  browserIssues.set(page, issues);
  page.on('console', (message) => { if (message.type() === 'error') issues.console.push(message.text()); });
  page.on('pageerror', (error) => issues.page.push(error.message));
  page.on('requestfailed', (request) => issues.requests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText || ''}`));
  await page.route('https://example.test/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
    });
  });
  await page.setViewportSize(viewport);
  await page.setContent(`<!doctype html><html lang="${language}" dir="${language === 'he' ? 'rtl' : 'ltr'}"><head></head><body class="partners-page">
    <header class="admin-header">Portal navigation</header><div class="admin-container"><aside id="adminSidebar" class="admin-sidebar">Portal sections</aside><main class="admin-main">
    <div id="partnerPortalView"><button id="workspaceOpener">Open</button></div>
    <section id="partnerHotelWorkspaceView" class="partner-hotel-workspace" aria-labelledby="partnerHotelWorkspaceTitle" hidden></section>
    <dialog id="partnerHotelWorkspaceReview" class="partner-hotel-workspace-review" aria-labelledby="partnerHotelWorkspaceReviewTitle"></dialog>
  </main></div></body></html>`);
  await page.addStyleTag({ path: path.join(process.cwd(), 'admin/admin.css') });
  await page.addStyleTag({ path: path.join(process.cwd(), 'partners/hotels-v2-workspace.css') });
  await page.addStyleTag({ content: 'body { margin: 0; background: #090d18; }' });
  await page.addScriptTag({ path: path.join(process.cwd(), 'js/hotels-v2-workspace-help.js') });
  await page.addScriptTag({ path: path.join(process.cwd(), 'admin/hotels-v2-workspace-core.js') });
  await page.addScriptTag({ path: path.join(process.cwd(), 'js/hotels-v2-partner-workspace-core.js') });
  await page.addScriptTag({ path: path.join(process.cwd(), 'js/hotels-v2-partner-workspace-repository.js') });
  await page.evaluate(({ hotelId, partnerId, assignmentId, roomId, planId, rateId, scheduleId, scheduleTierId, proposalId, reviewId, activityId, policyId, externalSourceId, token, nextToken, planFingerprint, externalCalendar, commercialOwnerPreset, providerTypes, secretConfigured, failExternalPreview }) => {
    const root = window as any;
    let uuidSequence = 1;
    Object.defineProperty(root.crypto, 'randomUUID', {
      configurable: true,
      value: () => `dddddddd-dddd-4ddd-8ddd-${String(uuidSequence++).padStart(12, '0')}`,
    });
    const clone = (value: any) => JSON.parse(JSON.stringify(value));
    const availabilityEnabled = externalCalendar || commercialOwnerPreset;
    const capabilities = {
      edit_property_content: true, edit_property_photos: true, edit_room_content: true,
      edit_room_photos: true, create_rooms: true, edit_room_structure: true,
      manage_prices: true, manage_availability: availabilityEnabled, process_bookings: true,
      request_booking_changes: !commercialOwnerPreset, view_payment_status: true,
      initiate_stripe_onboarding: !commercialOwnerPreset,
    };
    const section = (visible: boolean, available: boolean, status: string) => ({ visible, available, status });
    const property = {
      id: hotelId, slug: 'exact-partner-hotel',
      title_i18n: { pl: 'Hotel partnerski', en: 'Partner Hotel', he: 'מלון שותף' },
      description_i18n: { pl: 'Opis', en: 'Description', he: 'תיאור' },
      city: 'Paphos', address_line: '1 Harbour Street', district: 'Harbour', postal_code: '8041', country: 'Cyprus',
      latitude: 34.77, longitude: 32.42, google_maps_url: 'https://maps.google.com/example', amenities: ['wifi'],
      check_in_from: '14:00:00', check_out_until: '11:00:00', cover_image_url: 'https://example.test/property-a.webp',
      photos: ['https://example.test/property-a.webp'], architecture_version: 'legacy', status: 'active',
      is_published: true, updated_at: '2026-08-25T10:00:00Z',
    };
    const room = {
      id: roomId, hotel_id: hotelId, code: 'upper',
      name_i18n: { pl: 'Górny apartament', en: 'Upper Apartment', he: 'הדירה העליונה' },
      description_i18n: { pl: 'Opis pokoju', en: 'Room description', he: 'תיאור החדר' },
      gallery: ['https://example.test/property-a.webp'], capacity_adults: null, capacity_children: null,
      max_occupancy: 4, bed_configuration: [], bathrooms: 1, size_sqm: 42, amenities: ['wifi'],
      inventory_mode: 'pooled', base_inventory_count: 1, status: 'active', sort_order: 10,
      floor_label_i18n: {}, version: 3,
      updated_at: '2026-08-25T10:00:00Z',
    };
    const roomRate = {
      id: rateId, hotel_id: hotelId, room_type_id: roomId, rate_plan_id: planId,
      pricing_schedule_id: null, pricing_source: 'base_nightly_rate', base_nightly_rate: 120,
      base_nightly_rate_authoritative: true, currency: 'EUR', is_active: false,
      review_status: 'reviewed', sort_order: 10, version: 2, updated_at: '2026-08-25T10:00:00Z',
    };
    const policy = {
      id: policyId, code: 'CE10', commission_mode: 'percent_booking_total', amount: 10,
      currency: 'EUR', version: 1, updated_at: '2026-08-25T10:00:00Z', fingerprint: token, read_only: true,
    };
    const externalSource = {
      id: externalSourceId, hotel_id: hotelId, room_type_id: roomId,
      code: providerTypes ? 'airbnb-upper' : 'ical-upper', source_type: providerTypes ? 'airbnb' : 'ical',
      is_enabled: false, review_status: 'reviewed', priority: 100, version: 1, updated_at: '2026-08-25T10:00:00Z',
      secret_configured: secretConfigured, binding_version: secretConfigured ? 1 : null,
      sync_interval_minutes: 60, units_per_event: 1,
      health: {
        status: 'never_synced', last_attempt_at: null, last_success_at: null, last_failure_at: null, next_retry_at: null,
        consecutive_failures: 0, last_event_count: 0, last_active_event_count: 0, last_block_count: 0,
        last_error_code: null, last_error_message: null, state_version: 0,
      },
    };
    const externalControl = {
      contract_version: providerTypes ? 'hotels_v2_external_calendar_control_v2' : 'hotels_v2_external_calendar_control_v1', hotel_id: hotelId,
      partner_id: partnerId, assignment_id: assignmentId, permission_version: 1,
      access_snapshot_token: token, snapshot_token: token, hotel_external_sync_enabled: false,
      ...(providerTypes ? { provider_capability: {
        contract_version: 'hotels_v2_external_calendar_provider_capability_v1',
        stage: 'provider_types_active', supported_providers: ['booking_com', 'airbnb', 'ical'],
        source_review_available: true, private_url_management_available: true,
        activation_available: false, manual_sync_available: false, worker_scheduler_ready: true,
      }, provider_proposals: [] } : {}),
      rooms: [{ id: roomId, name_i18n: clone(room.name_i18n), status: 'active', version: room.version }],
      sources: [externalSource], public_change: false,
    };
    const emptyDraft = { exists: false, id: null, status: null, version: 0, source_property_updated_at: null, content: {}, photos: {}, updated_at: null };
    const store: any = {
      rpcCalls: [], nextContent: 'changed', bookingEvents: 0, mediaCalls: 0,
      privateIcalUrl: 'https://private.example.test/never-render-this.ics',
      externalControl,
      workspace: {
        contract_version: 'hotels_v2_h3_2b_partner_workspace_v1', partner: { id: partnerId, role: commercialOwnerPreset ? 'owner' : 'partner' }, hotel_id: hotelId,
        assignment: { id: assignmentId, permission_version: 1, capabilities, access_snapshot_token: token },
        feature_flags: { hotel_rooms_v2_enabled: false, hotel_external_sync_enabled: false, hotel_instant_booking_enabled: false, hotel_stripe_connect_enabled: false },
        content_snapshot_token: token, property, property_draft: emptyDraft, rooms: [room], units: [],
        pricing: {
          snapshot_token: token, currency: 'EUR',
          rate_plans: [{ id: planId, hotel_id: hotelId, code: 'STANDARD', name_i18n: { en: 'Standard' }, is_active: false, review_status: 'reviewed', sort_order: 10, version: 1, updated_at: '2026-08-25T10:00:00Z' }],
          room_rates: [roomRate],
          schedules: [{
            id: scheduleId, hotel_id: hotelId, code: 'legacy-property-party-preview',
            name_i18n: { en: 'Full legacy pricing preview' },
            application_scope: 'property_booking_party', currency: 'EUR', maximum_party_size: 8,
            minimum_billable_occupancy: 1, is_active: false, review_status: 'requires_review',
            sharing_mode: 'shared', version: 1, updated_at: '2026-08-25T10:00:00Z',
          }],
          schedule_tiers: [{
            id: scheduleTierId, schedule_id: scheduleId, guest_count: 2, threshold_nights: 2,
            nightly_rate: 100, is_active: true, version: 1, updated_at: '2026-08-25T10:00:00Z',
          }],
          room_rate_tiers: [], exact_date_prices: [], allocation_rules: [],
          commission_policy: policy, mutation_blocked_reasons: [],
        },
        availability: null,
        sections: {
          overview: section(true, true, 'available'), property_content: section(true, true, 'available'), property_photos: section(true, true, 'available'),
          rooms: section(true, true, 'available'), rates_pricing: section(true, true, 'available'), calendar_availability: section(availabilityEnabled, availabilityEnabled, availabilityEnabled ? 'available' : 'unavailable'),
          bookings: section(true, true, 'existing_flow'), payments: section(true, true, 'existing_flow'),
          booking_changes: section(!commercialOwnerPreset, false, 'future_stage'), stripe_onboarding: section(!commercialOwnerPreset, false, 'future_stage'),
        },
        recent_activity: [], legacy_authoritative: true, public_change: false,
      },
    };
    const canonical = (value: any): string => Array.isArray(value)
      ? `[${value.map(canonical).join(',')}]`
      : value && typeof value === 'object'
        ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`
        : JSON.stringify(value);
    const contentSource = () => Object.keys(store.workspace.property_draft.content).length
      ? store.workspace.property_draft.content : store.workspace.property;
    const contentPreview = (draft: any) => {
      if (store.nextContent === 'stale') {
        store.nextContent = 'changed';
        return { data: null, error: { code: 'PT409', message: 'hotels_v2_h3_2b_stale_content_snapshot' } };
      }
      const fields = Object.keys(draft.intent.payload).sort();
      const before = Object.fromEntries(fields.map((field) => [field, clone(contentSource()[field])]));
      const after = Object.fromEntries(fields.map((field) => [field, clone(draft.intent.payload[field])]));
      if (store.nextContent === 'noop' || canonical(before) === canonical(after)) {
        store.nextContent = 'changed';
        return { data: { contract_version: 'hotels_v2_h3_2b_content_preview_v1', partner_id: partnerId, hotel_id: hotelId, changed: false, blocking_reasons: [], impacts: [], reviewed_plan: null }, error: null };
      }
      const operation = {
        entity: draft.intent.entity, action: 'update', id: store.workspace.property_draft.id || proposalId,
        expected_version: store.workspace.property_draft.version, expected_original: clone(store.workspace.property_draft),
        payload: clone(draft.intent.payload), reason: draft.intent.reason,
      };
      const reviewedPlan = {
        contract_version: 'hotels_v2_h3_2b_content_plan_v1', review_id: reviewId, partner_id: partnerId, hotel_id: hotelId,
        assignment_id: assignmentId, permission_version: 1, access_snapshot_token: token,
        domain_snapshot_token: store.workspace.content_snapshot_token, reviewed_at: '2026-08-25T12:00:00Z',
        expires_at: '2026-08-25T12:05:00Z', operations: [operation], plan_fingerprint: planFingerprint,
      };
      return { data: {
        contract_version: 'hotels_v2_h3_2b_content_preview_v1', partner_id: partnerId, hotel_id: hotelId,
        changed: true, blocking_reasons: [], reviewed_plan: reviewedPlan,
        impacts: [{ entity: operation.entity, action: operation.action, id: operation.id, changed: true, fields, before, after, affected_room_type_ids: [], affected_room_rate_ids: [], from: null, to: null }],
      }, error: null };
    };
    const pricingPreview = (draft: any) => {
      const operation = { entity: 'room_rate_price', action: 'update', id: rateId, expected_version: roomRate.version, expected_original: clone(roomRate), payload: clone(draft.intent.payload), reason: draft.intent.reason };
      const commercial = (customer: number) => ({
        policy: Object.fromEntries(Object.entries(clone(policy)).filter(([key]) => key !== 'updated_at')),
        calculation_basis: { code: 'booking_total', quantity: 1, unit_amount: 10, booking_total: customer },
        customer_price: customer, cypruseye_commission: customer / 10, partner_net: customer - customer / 10, currency: 'EUR',
      });
      return { data: {
        contract_version: 'hotels_v2_h3_2b_pricing_preview_v1', partner_id: partnerId, hotel_id: hotelId,
        changed: true, blocking_reasons: [],
        impacts: [{ entity: operation.entity, action: operation.action, id: rateId, changed: true, fields: ['nightly_rate'], before: { nightly_rate: 120 }, after: { nightly_rate: draft.intent.payload.nightly_rate }, affected_room_type_ids: [roomId], affected_room_rate_ids: [rateId], from: null, to: null }],
        reviewed_plan: { contract_version: 'hotels_v2_h3_2b_pricing_plan_v1', review_id: reviewId, partner_id: partnerId, hotel_id: hotelId, assignment_id: assignmentId, permission_version: 1, access_snapshot_token: token, domain_snapshot_token: token, reviewed_at: '2026-08-25T12:00:00Z', expires_at: '2026-08-25T12:05:00Z', operations: [operation], plan_fingerprint: planFingerprint },
        commercial_before: commercial(120), commercial_after: commercial(draft.intent.payload.nightly_rate), example_before: null, example_after: null,
      }, error: null };
    };
    const externalCalendarPreview = (draft: any) => {
      const current = store.externalControl.sources[0];
      const fields = ['code', 'priority', 'room_type_id', 'source_type', 'sync_interval_minutes', 'units_per_event'];
      const operation = {
        entity: 'calendar_source', action: 'update', id: current.id, expected_version: current.version,
        expected_original: clone(current), payload: clone(draft.intent.payload), reason: draft.intent.reason,
      };
      const plan = {
        contract_version: 'hotels_v2_external_calendar_plan_v1', review_id: reviewId, actor_type: 'partner',
        partner_id: partnerId, hotel_id: hotelId, assignment_id: assignmentId, permission_version: 1,
        access_snapshot_token: token, snapshot_token: store.externalControl.snapshot_token,
        reviewed_at: '2026-08-25T12:00:00Z', expires_at: '2026-08-25T12:30:00Z',
        operations: [operation], plan_fingerprint: planFingerprint,
      };
      return { data: {
        contract_version: 'hotels_v2_external_calendar_preview_v1', hotel_id: hotelId, partner_id: partnerId,
        changed: true, blocking_reasons: [],
        impacts: [{
          entity: 'calendar_source', action: 'update', id: current.id, changed: true, fields,
          before: Object.fromEntries(fields.map((field) => [field, clone(current[field])])),
          after: Object.fromEntries(fields.map((field) => [field, clone(draft.intent.payload[field])])),
          affected_room_type_ids: [roomId], from: null, to: null,
        }],
        reviewed_plan: plan,
      }, error: null };
    };
    root.__h32b = store;
    root.addEventListener('ce:partner-hotel-bookings', () => { store.bookingEvents += 1; });
    root.getSupabase = () => ({
      rpc: async (name: string, params: any) => {
        store.rpcCalls.push({ name, params: clone(params) });
        if (name === 'ce_partner_stay_desk' && params.p_op==='month') {
          if (!availabilityEnabled || params.p_partner !== partnerId || params.p_hotel !== hotelId ||
              params.p_access !== store.workspace.assignment.access_snapshot_token) return {error:{code:'42501'}};
          const month=clone(store.workspace.availability);
          month.from=params.p_data.start;
          const end=new Date(month.from+'T12:00:00Z');
          end.setUTCMonth(end.getUTCMonth()+1,0);
          month.to=end.toISOString().slice(0,10);
          for(const key of ['cells','product_cells']){
            const template=month[key][0];
            month[key]=Array.from({length:end.getUTCDate()},(_,i)=>({...template,stay_date:month.from.slice(0,8)+String(i+1).padStart(2,'0')}));
          }
          (store as any).lastMonth=month;
          return {data:{month:clone(month),external:Object.fromEntries(store.workspace.rooms.map((r:any)=>[r.id,[]])),manual:[]},error:null};
        }
        if (name === 'hotel_v2_partner_get_workspace') {
          if (availabilityEnabled) {
            const dates: string[] = [];
            for (let cursor = new Date(`${params.p_from}T00:00:00Z`), end = new Date(`${params.p_to}T00:00:00Z`);
              cursor <= end; cursor = new Date(cursor.getTime() + 86400000)) {
              dates.push(cursor.toISOString().slice(0, 10));
            }
            store.workspace.availability = {
              contract_version: 'hotels_v2_admin_d_availability_control_v1', hotel_id: hotelId,
              from: params.p_from, to: params.p_to, snapshot_token: token,
              snapshot_as_of: '2026-08-25T10:00:00Z', snapshot_valid_until: null,
              property: {
                id: hotelId, name_i18n: clone(property.title_i18n), architecture_version: 'legacy',
                timezone: 'Europe/Nicosia', currency: 'EUR', booking_mode: 'request_confirmation',
                minimum_stay_nights: 2, maximum_stay_nights: null, updated_at: property.updated_at,
              },
              room_types: [{
                id: roomId, hotel_id: hotelId, code: room.code, name_i18n: { en: room.name_i18n.en },
                inventory_mode: 'pooled', base_inventory_count: 1, status: 'active', sort_order: 10,
                max_occupancy: 4, capacity_adults: null, capacity_children: null,
                version: room.version, updated_at: room.updated_at,
              }],
              room_rates: [{
                id: rateId, hotel_id: hotelId, room_type_id: roomId, rate_plan_id: planId,
                is_active: false, review_status: 'reviewed', sort_order: 10,
                version: roomRate.version, updated_at: roomRate.updated_at,
              }],
              units: [],
              cells: dates.map((stayDate) => ({
                room_type_id: roomId, stay_date: stayDate, inventory_mode: 'pooled',
                physical_capacity: 1, configured_sellable_units: 1, blocked_unit_count: 0,
                blocked_unit_ids: [], operational_closed: false, safety_closed: false,
                held_units: 0, booked_units: 0, committed_units: 0, available_units: 1,
                requestable: false, blocking_reasons: ['public_activation_off'], earliest_hold_expiry: null,
                provenance: { capacity: 'room_type_or_active_units', inventory: 'hotel_daily_inventory', commitments: 'server_authoritative' },
                inventory_version: 0,
              })),
              product_cells: dates.map((stayDate) => ({
                room_type_id: roomId, room_rate_id: rateId, rate_plan_id: planId, stay_date: stayDate,
                operational_closed: false, closed_to_arrival: false, closed_to_departure: false,
                safety_closed: false, requestable: false,
                blocking_reasons: ['room_rate_inactive', 'public_activation_off'],
                provenance: { exact_override_id: null, daily_rate: false, availability_version: null },
              })),
              daily_inventory: [],
              unit_calendar_blocks: [], operational_overrides: [], rate_rule_operational_restrictions: [],
              booking_allocations: clone(store.bookingAllocations || []), holds: [], unmapped_booking_blockers: [], recent_activity: [], public_change: false,
            };
          }
          return { data: clone(store.workspace), error: null };
        }
        if (name === 'hotel_v2_partner_get_external_calendar_control') return { data: clone(store.externalControl), error: null };
        if (name === 'hotel_v2_partner_preview_external_calendar_plan') {
          if (failExternalPreview) return { data: null, error: { message: 'Focused provider Preview rejection.' } };
          return externalCalendarPreview(params.p_draft);
        }
        if (name === 'hotel_v2_partner_apply_external_calendar_plan') {
          const operation = params.p_reviewed_plan.operations[0];
          const source = store.externalControl.sources.find((row: any) => row.id === operation.id);
          const summary = {
            proposal_id: proposalId, hotel_id: hotelId, partner_id: partnerId, assignment_id: assignmentId,
            entity: operation.entity === 'calendar_sync' ? 'sync_job' : operation.entity,
            action: operation.action === 'trigger' ? 'enqueue' : operation.action,
            source_id: operation.id,
            source_type: operation.payload.source_type || source?.source_type || null,
            room_type_id: operation.payload.room_type_id || source?.room_type_id || null,
            reason: operation.reason, plan_fingerprint: operation.plan_fingerprint || params.p_reviewed_plan.plan_fingerprint,
            status: 'pending_admin_review', submitted_at: '2026-08-25T12:01:00Z',
            expires_at: '2026-08-25T12:31:00Z', is_fresh: true,
            reviewed_at: null, reviewed_by: null, admin_reason: null,
          };
          store.externalControl.provider_proposals = [summary];
          return { data: {
            contract_version: 'hotels_v2_external_calendar_partner_proposal_submit_v1',
            proposal: clone(summary), replayed: false, control: clone(store.externalControl),
          }, error: null };
        }
        if (name === 'hotel_v2_partner_preview_content_plan') return contentPreview(params.p_draft);
        if (name === 'hotel_v2_partner_preview_pricing_plan') return pricingPreview(params.p_draft);
        if (name === 'hotel_v2_partner_apply_content_plan') {
          const operation = params.p_reviewed_plan.operations[0];
          store.workspace.property_draft = {
            exists: true, id: operation.id, status: 'pending_admin_review', version: operation.expected_version + 1,
            source_property_updated_at: store.workspace.property.updated_at,
            content: operation.entity === 'property_content' ? clone(operation.payload) : {},
            photos: operation.entity === 'property_photos' ? clone(operation.payload) : {}, updated_at: '2026-08-25T12:01:00Z',
          };
          store.workspace.content_snapshot_token = nextToken;
          return { data: {
            contract_version: 'hotels_v2_h3_2b_content_apply_result_v1', partner_id: partnerId, hotel_id: hotelId,
            correlation_id: params.p_correlation_id, idempotency_key: params.p_idempotency_key, replayed: false, changed: true,
            activity: [{ id: activityId, hotel_id: hotelId, entity_type: 'property', entity_id: hotelId, action: 'update', actor_type: 'partner', source: 'hotels_v2_h3_2b_partner_workspace', correlation_id: params.p_correlation_id, created_at: '2026-08-25T12:01:00Z' }], workspace: null,
          }, error: null };
        }
        throw new Error(`Unexpected exact RPC ${name}`);
      },
    });
    root.HotelsV2PartnerMedia = {
      uploadProperty: async () => {
        store.mediaCalls += 1;
        throw Object.assign(new Error('Controlled partial upload'), { partialUpload: true, uploadedUrls: ['https://example.test/property-partial.webp'] });
      },
      uploadRoom: async () => [],
    };
  }, { hotelId: HOTEL_ID, partnerId: PARTNER_ID, assignmentId: ASSIGNMENT_ID, roomId: ROOM_ID, planId: PLAN_ID, rateId: RATE_ID, scheduleId: SCHEDULE_ID, scheduleTierId: SCHEDULE_TIER_ID, proposalId: PROPOSAL_ID, reviewId: REVIEW_ID, activityId: ACTIVITY_ID, policyId: POLICY_ID, externalSourceId: EXTERNAL_SOURCE_ID, token: TOKEN, nextToken: NEXT_TOKEN, planFingerprint: PLAN_FINGERPRINT, externalCalendar: options.externalCalendar === true, commercialOwnerPreset: options.commercialOwnerPreset === true, providerTypes: options.providerTypes !== false, secretConfigured: options.secretConfigured !== false, failExternalPreview: options.failExternalPreview === true });
  await page.addStyleTag({path:path.join(process.cwd(),'assets/css/hotel-album-editor.css')});
  await page.addScriptTag({path:path.join(process.cwd(),'js/hotel-album-editor.js')});
  await page.addScriptTag({ path: path.join(process.cwd(), 'js/hotels-v2-partner-workspace.js') });
  await page.evaluate(async ({ partnerId, assignmentId, hotelId }) => {
    await (window as any).HotelsV2PartnerWorkspace.open({ partnerId, assignment: { assignment_id: assignmentId, hotel_id: hotelId } });
  }, { partnerId: PARTNER_ID, assignmentId: ASSIGNMENT_ID, hotelId: HOTEL_ID });
}

export async function navigatePartner(page: Page, section: string): Promise<void> {
  if(section==='rooms'){
    await navigatePartner(page,'property_content');
    await page.locator('[data-phw-property-tab="rooms"]').click();
    return;
  }
  const direct = page.locator(`.phw-sidebar [data-phw-section="${section}"]:visible, .phw-mobile-nav [data-phw-section="${section}"]:visible`).first();
  if (await direct.count()) { await direct.click(); return; }
  await page.locator('[data-phw-more]').click();
  await page.locator(`[data-phw-drawer] [data-phw-section="${section}"]`).click();
}

test.describe('Audited capability lifecycle: Partner separation', () => {
  for (const scenario of [
    { rooms: false, stripe: false, permission: false, status: 'NOT_CONNECTED', label: 'Partner onboarding is not authorized', connect: false },
    { rooms: true, stripe: false, permission: true, status: 'NOT_CONNECTED', label: 'Partner authorized — global Stripe capability is disabled', connect: false },
    { rooms: true, stripe: true, permission: false, status: 'NOT_CONNECTED', label: 'Partner onboarding is not authorized', connect: false },
    { rooms: true, stripe: true, permission: true, status: 'NOT_CONNECTED', label: 'Ready to connect — server scope authorized', connect: true },
    { rooms: false, stripe: true, permission: true, status: 'ONBOARDING_INCOMPLETE', label: 'Onboarding incomplete', connect: true },
    { rooms: false, stripe: true, permission: true, status: 'CONNECTED', label: 'Connected — server verified', connect: false },
    { rooms: true, stripe: true, permission: true, status: 'RESTRICTED', label: 'Account requires attention', connect: false },
    ...['MISSING', 'NOT_READY', 'STALE'].map(attestation => ({ rooms:false,stripe:true,permission:true,status:'NOT_CONNECTED',label:'Partner authorized — platform is not ready',connect:false,attestation })),
    { rooms:false,stripe:true,permission:true,status:'NOT_CONNECTED',label:'Platform readiness unavailable',connect:false,attestation:'LEGACY' },
  ]) test(`capabilities ${JSON.stringify(scenario)}`, async ({ page }) => {
    await installHarness(page, { width: 1280, height: 900 }, 'en', { commercialOwnerPreset: true });
    await page.evaluate(async ({ scenario, partnerId, hotelId, assignmentId }) => {
      const root = window as any; const w = root.__h32b.workspace;
      w.feature_flags = { hotel_rooms_v2_enabled: scenario.rooms, hotel_external_sync_enabled: true,
        hotel_instant_booking_enabled: false, hotel_stripe_connect_enabled: scenario.stripe };
      w.capability_lifecycle = { contract_version: 'hotels_v2_capability_lifecycle_v1', version: 3,
        feature_flags: { ...w.feature_flags }, public_booking_enabled: false, architecture: 'legacy',
        expected_public_change: false, audit_chain_exact: true };
      w.stripe_connection = { contract_version: 'hotels_partner_stripe_capability_v1', partner_id: partnerId,
        hotel_id: hotelId, platform_enabled: scenario.stripe, onboarding_authorized: scenario.permission,
        account_status: scenario.status, checked_at: scenario.status === 'NOT_CONNECTED' ? null : '2026-09-07T10:00:00Z',
        can_connect: scenario.stripe && scenario.permission && ['NOT_CONNECTED','ONBOARDING_INCOMPLETE'].includes(scenario.status) };
      const attestation = 'attestation' in scenario ? scenario.attestation : 'READY';
      if (attestation !== 'LEGACY') Object.assign(w.stripe_connection, { platform_ready: attestation === 'READY', attestation_status: attestation });
      await root.HotelsV2PartnerWorkspace.open({ partnerId, assignment: { assignment_id: assignmentId, hotel_id: hotelId } });
    }, { scenario, partnerId: PARTNER_ID, hotelId: HOTEL_ID, assignmentId: ASSIGNMENT_ID });
    await navigatePartner(page, 'rooms');
    await expect(page.locator('[data-phw-panel="rooms"]')).toBeVisible();
    await navigatePartner(page, 'payments');
    await expect(page.locator('[data-phw-stripe-lifecycle]')).toContainText(scenario.label);
    const attestation = 'attestation' in scenario ? scenario.attestation : 'READY';
    await expect(page.locator('[data-phw-stripe-lifecycle]')).toContainText(attestation === 'LEGACY' ? 'UNKNOWN' : attestation);
    await expect(page.locator('[data-phw-stripe-connection]')).toHaveCount(scenario.connect ? 1 : 0);
    const report = await page.evaluate(() => ({ calls: (window as any).__h32b.rpcCalls,
      publicBooking: (window as any).__h32b.workspace.capability_lifecycle.public_booking_enabled }));
    expect(report.publicBooking).toBe(false);
    expect(report.calls.filter((call: any) => /preview|apply|submit|create_booking/.test(call.name))).toHaveLength(0);
    await expectNoBrowserErrors(page);
  });
});

async function expectNoBrowserErrors(page: Page): Promise<void> {
  await page.waitForTimeout(20);
  expect(browserIssues.get(page)).toEqual({ console: [], page: [], requests: [] });
}

test.describe('Hotels V2 H3.2B Partner workspace', () => {
  for (const width of [1024, 768]) {
    test(`visual fidelity V2 responsive Overview ${width}`, async ({ page }) => {
      await installHarness(page, { width, height: 900 }, 'en', { commercialOwnerPreset: true });
      await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
      await expect(page.locator('.phw-status-cell')).toHaveCount(5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      if (width === 768) await expect(page.locator('.phw-mobile-nav')).toBeVisible();
      else await expect(page.locator('.phw-sidebar')).toBeVisible();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      expect(await page.locator('.phw-desk-actions button').first().evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
      await expectNoBrowserErrors(page);
    });
  }
  for (const [language, width] of [['en', 1440], ['en', 1536], ['en', 390], ['he', 390], ['pl', 1440]] as const) {
    test(`visual fidelity V2 Overview ${language} ${width}`, async ({ page }, testInfo) => {
      await installHarness(page, { width, height: 1000 }, language, { commercialOwnerPreset: true });
      await page.evaluate(() => {
        // Synthetic presentation fixture only; no production snapshot or runtime defaults.
        const workspace = (window as any).__h32b.workspace;
        workspace.property.title_i18n = { en: '7 Arches', pl: '7 Arches', he: '7 Arches' };
        workspace.property.city = 'Lefkara';
        workspace.feature_flags.hotel_external_sync_enabled = true;
        workspace.pricing.commission_policy.commission_mode = 'per_allocated_room_per_night';
      });
      await page.locator('[data-phw-refresh]').click();
      const overview = page.locator('[data-phw-panel="overview"]');
      await expect(overview).toBeVisible();
      await expect(page.locator('.phw-status-cell')).toHaveCount(5);
      await expect(overview.locator('.phw-metric,.phw-status-summary')).toHaveCount(0);
      await expect(overview.locator('.phw-desk-actions button')).toHaveCount(4);
      await expect(overview.locator('.phw-week [data-stock]')).toHaveCount(7);
      await expect(overview.locator('[data-phw-public-status]')).toBeHidden();
      await expect(overview.locator('.phw-access summary time')).toBeVisible();
      await overview.locator('.phw-access summary').click();
      await expect(overview.locator('[data-phw-public-status]')).toBeVisible();
      await expect(overview.locator('.phw-permission-list li')).toHaveCount(10);
      await expect(overview.locator('form')).toHaveCount(0);
      await expect(page.locator('.phw-refresh-banner,.phw-mobile-workspace-state,.phw-sidebar-status .phw-badge')).toHaveCount(0);
      await overview.locator('.phw-access summary').click();
      const columns = await overview.locator('.phw-desk-actions').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
      expect(columns).toBe(width === 390 ? 2 : 4);
      await expect(page.locator('#partnerHotelWorkspaceView')).toHaveAttribute('dir', language === 'he' ? 'rtl' : 'ltr');
      if (width === 390) {
        await expect(page.locator('.phw-sidebar')).not.toBeVisible();
        await expect(page.locator('.phw-mobile-header')).toBeVisible();
        await expect(page.locator('.phw-mobile-nav')).toBeVisible();
        await expect(overview.locator('.phw-desk-actions')).toBeVisible();
        await page.locator('[data-phw-menu]').click();
        await expect(page.locator('[data-phw-drawer] [data-phw-section]')).toHaveCount(6);
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-phw-menu]')).toBeFocused();
      } else {
        await expect(page.locator('.phw-sidebar')).toBeVisible();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await page.locator('#partnerHotelWorkspaceTitle').click();
      await page.screenshot({ path: testInfo.outputPath(`overview-${language}-${width}.png`), fullPage: true });
      const calls = await page.evaluate(() => (window as any).__h32b.rpcCalls);
      expect(calls.filter((call: any) => /preview|apply|submit|create_booking/.test(call.name))).toHaveLength(0);
      expect(calls.filter((call: any) => call.name === 'hotel_v2_partner_get_workspace')).toHaveLength(2);
      await expectNoBrowserErrors(page);
    });
  }
  for (const language of ['en', 'pl', 'he']) {
    for (const width of [1440, 1024, 768, 390]) {
      test(`redesign all seven pages ${language} ${width}`, async ({ page }, testInfo) => {
        await installHarness(page, { width, height: 960 }, language, { commercialOwnerPreset: true });
        await page.evaluate(() => {
          const root = window as any;
          // Explicit synthetic presentation fixture, never loaded by application runtime.
          root.__h32b.workspace.property.title_i18n = { en: '7 Arches', pl: '7 Arches', he: '7 Arches' };
          root.__h32b.workspace.property.city = 'Lefkara';
          root.__h32b.workspace.rooms[0].size_sqm = null;
          root.__h32b.workspace.rooms[0].gallery = [];
          root.__h32b.workspace.rooms[0].name_i18n = { en: 'Upper Floor Apartment', pl: 'Apartament na piętrze', he: 'דירה בקומה העליונה' };
          root.__h32b.workspace.rooms.push({ ...JSON.parse(JSON.stringify(root.__h32b.workspace.rooms[0])), id: '77777777-7777-4777-8777-777777777777', code: 'ground', name_i18n: { en: 'Ground Floor Apartment', pl: 'Apartament na parterze', he: 'דירה בקומת הקרקע' } });
          root.__h32b.workspace.feature_flags.hotel_external_sync_enabled = true;
          root.__h32b.workspace.pricing.commission_policy.commission_mode = 'per_allocated_room_per_night';
        });
        await page.locator('[data-phw-refresh]').click();
        await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
        await expect(page.locator('#partnerHotelWorkspaceView')).toHaveAttribute('dir', language === 'he' ? 'rtl' : 'ltr');
        for (const section of ['overview', 'property_content', 'rooms', 'rates_pricing', 'calendar_availability', 'bookings', 'payments']) {
          await navigatePartner(page, section);
          const panel = page.locator(`[data-phw-panel="${section}"]`);
          await expect(panel).toBeVisible();
          await expect(panel.locator(':scope > h2 [data-hv2-section-help]')).toHaveCount(1);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
          if (section === 'rooms') await expect(panel).toContainText({ en: 'Not provided', pl: 'Nie podano', he: 'לא נמסר' }[language]!);
          if (section === 'payments') {
            await expect(panel).toContainText('10');
            await expect(panel).not.toContainText('10%');
          }
          await page.screenshot({ path: testInfo.outputPath(`${section}-${language}-${width}.png`), fullPage: true });
        }
        const calls = await page.evaluate(() => (window as any).__h32b.rpcCalls);
        expect(calls.filter((call: any) => /preview|apply|submit|create_booking/.test(call.name))).toHaveLength(0);
        expect(calls.filter((call: any) => call.name === 'hotel_v2_partner_get_workspace')).toHaveLength(2);
        await expectNoBrowserErrors(page);
      });
    }
  }

  test('redesign mobile More and help preserve focus without RPC polling', async ({ page }) => {
    await installHarness(page, { width: 390, height: 844 }, 'he', { commercialOwnerPreset: true });
    const before = await page.evaluate(() => (window as any).__h32b.rpcCalls.length);
    await page.locator('[data-phw-more]').click();
    await expect(page.locator('[data-phw-diagnostics]')).toHaveCount(0);
    await expect(page.locator('[data-phw-drawer]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-phw-more]')).toBeFocused();
    await navigatePartner(page, 'property_content');
    await page.locator('[data-phw-panel="property_content"] > h2 [data-hv2-section-help]').click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => (window as any).__h32b.rpcCalls.length)).toBe(before);
  });

  test('redesign loading and denied refresh expose no stale data and never auto-retry', async ({ page }) => {
    await installHarness(page, { width: 390, height: 844 });
    await page.evaluate(() => {
      const root = window as any;
      root.__deniedCalls = 0;
      root.getSupabase = () => ({ rpc: () => { root.__deniedCalls += 1; return new Promise((resolve) => { root.__denyRefresh = () => resolve({ data: null, error: { code: '42501', message: 'Fixture permission denied' } }); }); } });
    });
    await page.locator('[data-phw-refresh]').click();
    await expect(page.locator('[aria-busy="true"]')).toBeVisible();
    await expect(page.locator('[data-phw-panel]')).toHaveCount(0);
    await page.evaluate(() => (window as any).__denyRefresh());
    await expect(page.locator('[role="alert"]')).toBeVisible();
    await expect(page.locator('[data-phw-panel]')).toHaveCount(0);
    await expect(page.locator('[data-phw-refresh]')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__deniedCalls)).toBe(1);
    await page.locator('[data-phw-close]').click();
    await expect(page.locator('body')).not.toHaveClass(/phw-open/);
    await expect(page.locator('#partnerPortalView')).toBeVisible();
  });

  test('hotel overview uses the Cyprus date and routes directly to photos and the selected room', async ({page}) => {
    await page.clock.setFixedTime(new Date('2027-01-31T23:30:00Z'));
    await installHarness(page, { width: 360, height: 800 }, 'pl', { commercialOwnerPreset: true });
    const desk = page.locator('.phw-desk');
    await expect(desk.locator('h2 time')).toHaveAttribute('datetime','2027-02-01');
    await expect(desk.locator('.phw-week-dates b')).toHaveText(['1','2','3','4','5','6','7']);
    await desk.locator('[data-phw-open-photos]').click();
    await expect(page.locator('[data-phw-property-pane="photos"]')).toBeVisible();
    await navigatePartner(page, 'overview');
    await desk.locator('[data-phw-week-room]').click();
    await expect(page.locator('[data-phw-calendar-room]')).toHaveValue(ROOM_ID);
    await expect(page.locator('[data-phw-calendar-grid]:visible')).toHaveAttribute('data-month', '2027-02');
    await expectNoBrowserErrors(page);
  });

  test('redesign authorized booking rows adapt to desktop/mobile without invented financial data', async ({ page }, testInfo) => {
    await page.clock.setFixedTime(new Date('2027-01-02T09:00:00Z'));
    await installHarness(page, { width: 1440, height: 960 }, 'en', { commercialOwnerPreset: true });
    await page.evaluate(({ roomId, planId, rateId }) => {
      const dates = (window as any).__h32b.workspace.availability;
      (window as any).__h32b.bookingAllocations = [{
        id: 'dddddddd-dddd-4ddd-8ddd-111111111111', booking_id: 'eeeeeeee-eeee-4eee-8eee-111111111111',
        arrival_date: dates.from, departure_date: dates.to,
        current_booking_updated_at: '2026-09-06T10:00:00Z', current_booking_status: 'confirmed',
        room_type_id: roomId, rate_plan_id: planId, room_rate_id: rateId,
        unit_ids: [], units_required: 1, allocated_guest_counts: [2], pricing_guest_counts: [2],
        booking_updated_at: '2026-09-06T10:00:00Z', status: 'active', version: 1,
        updated_at: '2026-09-06T10:00:00Z', active_commitment_from: null, active_commitment_to: null, active_commitments: [],
      }];
    }, { roomId: ROOM_ID, planId: PLAN_ID, rateId: RATE_ID });
    await page.locator('[data-phw-refresh]').click();
    await expect(page.locator('[data-phw-count="arriveToday"]')).toHaveText('1');
    await expect(page.locator('[data-phw-count="inHouse"]')).toHaveText('1');
    await expect(page.locator('[data-phw-count="leaveTomorrow"]')).toHaveText('0');
    await page.locator('.phw-desk-actions [data-phw-section="bookings"]').click();
    await expect(page.locator('.phw-booking-table')).toBeVisible();
    await expect(page.locator('.phw-booking-table')).toContainText('#eeeeeeee');
    await expect(page.locator('.phw-booking-table')).not.toContainText('Customer pays');
    await expect(page.locator('.phw-booking-table')).not.toContainText('Unavailable');
    await page.locator('[data-phw-booking-search]').fill('not-a-real-reference');
    await expect(page.locator('[data-phw-no-booking-results]')).toBeVisible();
    await page.locator('[data-phw-booking-search]').fill('upper');
    await expect(page.locator('.phw-booking-table tbody tr:visible')).toHaveCount(1);
    await page.screenshot({ path: testInfo.outputPath('bookings-populated-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.phw-booking-table')).not.toBeVisible();
    await expect(page.locator('.phw-booking-mobile')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('bookings-populated-mobile.png'), fullPage: true });
    await navigatePartner(page, 'overview');
    await page.evaluate(() => {
      const store = (window as any).__h32b;
      const row = store.bookingAllocations[0];
      row.departure_date = '2027-01-03';
      store.bookingAllocations.push({ ...row, current_booking_status: 'pending',
        id: 'dddddddd-dddd-4ddd-8ddd-222222222222', booking_id: 'eeeeeeee-eeee-4eee-8eee-222222222222' },
        { ...row, current_booking_status: 'cancelled', status: 'released',
        id: 'dddddddd-dddd-4ddd-8ddd-333333333333', booking_id: 'eeeeeeee-eeee-4eee-8eee-333333333333' });
    });
    await page.locator('[data-phw-refresh]').click();
    await expect(page.locator('[data-phw-count="leaveTomorrow"]')).toHaveText('1');
    await expect(page.locator('[data-phw-count="inHouse"]')).toHaveText('1');
    await expect(page.locator('.phw-stays li')).toHaveCount(1);
    const calls = await page.evaluate(() => (window as any).__h32b.rpcCalls);
    expect(calls.filter((call: any) => /preview|apply|submit|create_booking/.test(call.name))).toHaveLength(0);
  });

  test('V2 Property tabs retain unsaved fields and Calendar filters only select returned data', async ({ page }) => {
    await installHarness(page, { width: 390, height: 844 }, 'en', { commercialOwnerPreset: true });
    await navigatePartner(page, 'property_content');
    await page.locator('[data-phw-property-content] [name="city"]').fill('Unsaved local proposal');
    const callsBefore = await page.evaluate(() => (window as any).__h32b.rpcCalls.length);
    await page.locator('[data-phw-property-tab="photos"]').click();
    await expect(page.locator('[data-phw-property-content]')).not.toBeVisible();
    await page.locator('[data-phw-property-tab="content"]').click();
    await expect(page.locator('[data-phw-property-content] [name="city"]')).toHaveValue('Unsaved local proposal');
    await navigatePartner(page, 'calendar_availability');
    await expect(page.locator('[data-phw-calendar-grid]:visible')).toHaveCount(1);
    await expect(page.locator('[data-phw-calendar-month] option')).toHaveCount(12);
    await page.locator('[data-ce-shift="1"]').click();
    const activeMonth=(await page.locator('[data-phw-calendar-year]').inputValue())+'-'+(await page.locator('[data-phw-calendar-month]').inputValue());
    await expect(page.locator('[data-phw-calendar-grid]:visible')).toHaveAttribute('data-month', activeMonth);
    const data = await page.evaluate(() => (window as any).__h32b);
    const reads=data.rpcCalls.slice(callsBefore);
    expect(reads.map((call:any)=>call.name)).toEqual(['ce_partner_stay_desk','ce_partner_stay_desk']);
    expect(reads[1].params.p_data.start).toBe(activeMonth+'-01');
    expect(await page.locator('[data-calendar-state="open"]').count()).toBe(data.lastMonth.cells.filter((cell: any) => cell.available_units > 0 && !cell.operational_closed && !cell.safety_closed).length);
    await expect(page.locator('[data-phw-availability]')).not.toBeVisible();
    await page.locator('.phw-availability-editor > summary').click();
    await expect(page.locator('[data-phw-availability]')).toBeVisible();
    expect(data.rpcCalls.filter((call: any) => /preview|apply|submit/.test(call.name))).toHaveLength(0);
  });

  test('redesign Room tabs retain permission-bound editors and draft-only creation controls', async ({ page }) => {
    await installHarness(page, { width: 390, height: 844 }, 'en', { commercialOwnerPreset: true });
    await navigatePartner(page, 'rooms');
    await expect(page.locator('[data-phw-section="rooms"]')).toHaveCount(0);
    await expect(page.locator('[data-phw-room-edit="photos"]')).toBeVisible();
    await expect(page.locator('[data-phw-room-edit="content"]')).toBeVisible();
    await page.locator('[data-phw-room-edit="photos"]').click();
    await expect(page.locator('[data-phw-room-form="photos"]')).toBeVisible();
    await page.locator('[data-phw-property-tab="rooms"]').click();
    await expect(page.locator('[data-phw-room-edit="structure"]')).toBeVisible();
    await page.locator('[data-phw-room-edit="structure"]').click();
    await expect(page.locator('[data-phw-room-form="structure"] [name="max_occupancy"]')).toHaveValue('4');
    await page.getByText('Create draft Room', { exact: true }).filter({ hasNot: page.locator('span') }).last().click();
    await expect(page.locator('[data-phw-room-create]')).toBeVisible();
    await expect(page.locator('[data-phw-room-create] [name="size_sqm"]')).toBeEmpty();
    await expect(page.locator('[data-phw-panel="rooms"]').getByRole('button', { name: /publish|activate/i })).toHaveCount(0);
    const calls = await page.evaluate(() => (window as any).__h32b.rpcCalls);
    expect(calls.filter((call: any) => /preview|apply|submit/.test(call.name))).toHaveLength(0);
  });

  test('calendar export controls bind on early navigation while the provider read is pending', async ({page}) => {
    await installHarness(page, {width:1280, height:850}, 'en', {externalCalendar:true, secretConfigured:true});
    await page.evaluate(()=>{
      const w=window as any, db=w.getSupabase();
      const delay=new Promise<void>(resolve=>{w.__finishProviderRead=resolve;});
      w.__boundExports=0;
      w.CEHotelIcal={mark(){},bind(node:Element){w.__boundExports+=node.querySelectorAll('[data-ce-export]').length;}};
      w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
        if(name==='hotel_v2_partner_get_external_calendar_control')await delay;
        return db.rpc(name,args);
      }});
    });
    await page.locator('[data-phw-refresh]').click();
    await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
    await navigatePartner(page,'calendar_availability');
    await expect(page.locator('[data-phw-provider-slot]')).toContainText('Checking');
    await page.evaluate(()=>(window as any).__finishProviderRead());
    await expect(page.locator('[data-phw-provider-slot] [data-ce-export]').first()).toBeAttached();
    expect(await page.evaluate(()=>(window as any).__boundExports)).toBe(await page.locator('[data-ce-export]').count());
  });

  test('partner album shortcuts keep apartment and property drafts separate on mobile',async ({page})=>{
    await installHarness(page,{width:375,height:760});
    await page.evaluate(()=>{
      const w=window as any;
      w.HotelsV2PartnerMedia.uploadRoom=async (options:any)=>['https://example.test/'+options.roomId+'.webp'];
    });
    await expect(page.locator('.partner-hotel-workspace__body > [data-phw-panel]')).toHaveCount(1);
    await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
    await expect(page.locator('[data-phw-panel] form, [data-phw-panel] .cea-quick')).toHaveCount(0);
    await expect(page.locator('.phw-mobile-wordmark img')).toHaveAttribute('src','/assets/cyprus_logo-128.png');
    await navigatePartner(page,'property_content');
    const city = page.locator('[data-phw-property-content] [name="city"]');
    await expect(page.locator('.partner-hotel-workspace__body > [data-phw-panel]')).toHaveCount(1);
    await city.fill('Local change');
    await page.getByRole('button',{name:'Photos',exact:true}).click();
    await expect(page.locator('[data-phw-album="property"]')).toHaveAttribute('aria-pressed','true');
    await page.locator('[data-phw-album="'+ROOM_ID+'"]').click();
    const room=page.locator('[data-phw-room-form="photos"]');
    await expect(room).toBeVisible();
    await expect(room.locator('.cea-toolbar')).toHaveCSS('background-color','rgb(21, 29, 48)');
    await expect(page.locator('[data-phw-property-photos]')).toBeHidden();
    await expect(page.locator('[data-phw-property-pane="photos"]')).toBeVisible();
    await room.locator('input[type=file]').setInputFiles({name:'photo.png',mimeType:'image/png',buffer:Buffer.from('synthetic')});
    await room.locator('[data-phw-upload-room]').click();
    const list=room.locator('.cea-editor > .cea-list');
    await expect(list.locator('img')).toHaveCount(2);
    await list.locator('.cea-next').first().click();
    await expect(list.locator('img').first()).toHaveAttribute('src','https://example.test/'+ROOM_ID+'.webp');
    expect(await list.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await list.locator('.cea-remove').last().click();
    await expect(list.locator('img')).toHaveCount(1);
    await room.locator('summary').click();
    await room.locator('.cea-add').first().click();
    await expect(list.locator('img')).toHaveCount(2);
    await page.locator('[data-phw-album="property"]').click();
    await expect(page.locator('[data-phw-property-photos] .cea-editor > .cea-list img')).toHaveCount(1);
    await page.locator('[data-phw-album="'+ROOM_ID+'"]').click();
    await expect(list.locator('img').first()).toHaveAttribute('src','https://example.test/'+ROOM_ID+'.webp');
    await page.locator('[data-phw-property-tab="content"]').click();
    await expect(city).toHaveValue('Local change');
  });
  test('redesign Property photos remain a reviewed proposal distinct from active photos', async ({ page }) => {
    await installHarness(page, { width: 390, height: 844 });
    await page.evaluate(() => (window as any).__h32b.workspace.property.photos.push('https://example.test/property-b.webp'));
    await page.locator('[data-phw-refresh]').click();
    await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
    await navigatePartner(page, 'property_content');
    const form = page.locator('[data-phw-property-photos]');
    await page.locator('[data-phw-property-tab="photos"]').click();
    await form.locator('.cea-remove').last().click();
    await form.locator('[name="reason"]').fill('Synthetic photo proposal for local UI validation');
    await form.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.locator('#partnerHotelWorkspaceReview')).toBeVisible();
    let store = await page.evaluate(() => (window as any).__h32b);
    expect(store.rpcCalls.filter((call: any) => call.name === 'hotel_v2_partner_apply_content_plan')).toHaveLength(0);
    await page.locator('[data-phw-review-save]').click();
    await expect(page.locator('[data-phw-panel="property_content"]')).toContainText('Pending Admin review');
    store = await page.evaluate(() => (window as any).__h32b);
    expect(store.workspace.property.photos).toHaveLength(2);
    expect(store.workspace.property_draft.photos.photos).toHaveLength(1);
    expect(store.rpcCalls.filter((call: any) => call.name === 'hotel_v2_partner_preview_content_plan')).toHaveLength(1);
    expect(store.rpcCalls.filter((call: any) => call.name === 'hotel_v2_partner_apply_content_plan')).toHaveLength(1);
  });
  test('exact 7 Arches commercial-owner preset exposes operational tabs without future capabilities', async ({ page }) => {
    await installHarness(page, { width: 1440, height: 1000 }, 'en', { commercialOwnerPreset: true });
    const workspace = page.locator('#partnerHotelWorkspaceView');

    await expect(workspace.locator('.phw-sidebar [data-phw-section]')).toHaveText([
      'Overview', 'Property & rooms', 'Rates & Pricing', 'Calendar', 'Bookings', 'Payments',
    ]);
    await expect(workspace).not.toContainText('Booking changes');
    await expect(workspace).not.toContainText('Stripe onboarding');
    await expect(workspace.getByRole('button', { name: /Stripe onboarding|Request booking change/i })).toHaveCount(0);

    const access = await page.evaluate(() => {
      const workspaceValue = (window as any).__h32b.workspace;
      return { role: workspaceValue.partner.role, capabilities: workspaceValue.assignment.capabilities };
    });
    expect(access).toEqual({
      role: 'owner',
      capabilities: {
        edit_property_content: true,
        edit_property_photos: true,
        edit_room_content: true,
        edit_room_photos: true,
        create_rooms: true,
        edit_room_structure: true,
        manage_prices: true,
        manage_availability: true,
        process_bookings: true,
        request_booking_changes: false,
        view_payment_status: true,
        initiate_stripe_onboarding: false,
      },
    });
    await expectNoBrowserErrors(page);
  });

  test('desktop uses exact capability sections and Review/Save, no-op and stale flows without retry', async ({ page }) => {
    await installHarness(page, { width: 1440, height: 1000 }, 'en');
    const workspace = page.locator('#partnerHotelWorkspaceView');
    await expect(workspace).toBeVisible();
    await expect(workspace).toHaveAttribute('dir', 'ltr');
    await expect(workspace.locator('.phw-sidebar [data-phw-section]')).toHaveText(['Overview', 'Property & rooms', 'Rates & Pricing', 'Bookings', 'Payments']);
    await expect(workspace.locator('[data-phw-section="calendar_availability"]')).toHaveCount(0);
    await expect(workspace).toContainText('Booking changes');
    await expect(workspace).toContainText('Stripe onboarding');
    await expect(workspace.getByRole('button', { name: /Stripe|calendar sync|external calendar/i })).toHaveCount(0);

    await navigatePartner(page, 'property_content');
    const content = workspace.locator('[data-phw-property-content]');
    await content.locator('input[name="city"]').fill('Larnaca');
    await content.locator('input[name="reason"]').fill('Reviewed partner content');
    await content.getByRole('button', { name: 'Review', exact: true }).click();
    const dialog = page.locator('#partnerHotelWorkspaceReview');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Review exact Hotel change');
    await dialog.getByRole('button', { name: 'Save reviewed change' }).click();
    await expect(dialog).toBeHidden();
    await expect(workspace.locator('[data-phw-status]')).toContainText('Reviewed change saved');
    await expect(workspace).toContainText('Pending Admin review');

    await workspace.locator('[data-phw-property-content] input[name="reason"]').fill('Reviewed semantic no-op');
    await workspace.locator('[data-phw-property-content]').evaluate((form: HTMLFormElement) => form.requestSubmit());
    await expect(workspace.locator('[data-phw-status]')).toContainText('No semantic change');

    await page.evaluate(() => { (window as any).__h32b.nextContent = 'stale'; });
    await workspace.locator('[data-phw-property-content] input[name="city"]').fill('Limassol');
    await workspace.locator('[data-phw-property-content] input[name="reason"]').fill('Reviewed stale content');
    await workspace.locator('[data-phw-property-content]').evaluate((form: HTMLFormElement) => form.requestSubmit());
    await expect(workspace.locator('[data-phw-status]')).toContainText('Reload it and prepare a fresh explicit Review');
    const audit = await page.evaluate(() => (window as any).__h32b.rpcCalls);
    expect(audit.filter((call: any) => call.name === 'hotel_v2_partner_apply_content_plan')).toHaveLength(1);

    await navigatePartner(page, 'rates_pricing');
    const priceForm = workspace.locator('[data-phw-pricing]');
    await priceForm.locator('select[name="entity"]').selectOption('schedule_tier_price');
    await expect(priceForm.locator('select[name="target"]')).toHaveValue(SCHEDULE_TIER_ID);
    await priceForm.locator('select[name="entity"]').selectOption('room_rate_price');
    await priceForm.locator('input[name="nightly_rate"]').fill('130');
    await priceForm.locator('input[name="reason"]').fill('Reviewed authoritative rate');
    await priceForm.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(dialog).toContainText('€120.00');
    await expect(dialog).toContainText('€130.00');
    await expect(dialog).toContainText('10% of booking total');
    await expect(dialog).toContainText('CyprusEye commission');
    await expect(dialog).toContainText('Partner net');
    await dialog.getByRole('button', { name: 'Cancel' }).last().click();

    await navigatePartner(page, 'property_content');
    const mediaForm = workspace.locator('[data-phw-property-photos]');
    await page.locator('[data-phw-property-tab="photos"]').click();
    await mediaForm.locator('input[type="file"]').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('synthetic') });
    await mediaForm.locator('[data-phw-upload-property]').click();
    await expect(workspace.locator('[data-phw-status]')).toContainText('Only some photos uploaded');
    await expect(mediaForm.locator('.cea-editor > .cea-list img').last()).toHaveAttribute('src','https://example.test/property-partial.webp');

    await navigatePartner(page, 'bookings');
    await workspace.locator('[data-phw-panel="bookings"] [data-phw-existing-flow]').click();
    expect(await page.evaluate(() => (window as any).__h32b.bookingEvents)).toBe(1);
    await page.evaluate(async ({ partnerId, assignmentId, hotelId }) => {
      await (window as any).HotelsV2PartnerWorkspace.open({ partnerId, assignment: { assignment_id: assignmentId, hotel_id: hotelId } });
    }, { partnerId: PARTNER_ID, assignmentId: ASSIGNMENT_ID, hotelId: HOTEL_ID });
    await navigatePartner(page, 'payments');
    // Payments now owns its read-only presentation; only Bookings delegates to
    // the historical booking flow. Missing Stripe state must not offer a write.
    const payments = workspace.locator('[data-phw-panel="payments"]');
    await expect(payments.getByRole('heading', { name: 'Stripe Connect', exact: true })).toBeVisible();
    await expect(payments).toContainText('Stripe state unavailable');
    await expect(payments).toContainText('10% of booking total');
    await expect(payments).toContainText('Commission is server-derived and read-only.');
    await expect(payments.locator('[data-phw-existing-flow], form')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).__h32b.bookingEvents)).toBe(1);
    expect((await page.evaluate(() => (window as any).__h32b.rpcCalls))
      .filter((call: any) => call.name === 'hotel_v2_partner_apply_content_plan')).toHaveLength(1);
    await expectNoBrowserErrors(page);
  });

  test('Polish mobile keeps primary workflow localized and unclipped', async ({ page }) => {
    await installHarness(page, { width: 390, height: 844 }, 'pl');
    const workspace = page.locator('#partnerHotelWorkspaceView');
    await expect(workspace).toHaveAttribute('dir', 'ltr');
    await expect(workspace).toContainText('Panel Partnera');
    await expect(workspace).toContainText('Panel Partnera nie publikuje rezerwacji publicznych');
    await navigatePartner(page, 'property_content');
    await expect(workspace).toContainText('Propozycja treści obiektu');
    await expect(workspace.locator('[data-phw-property-tab="photos"]')).toHaveText('Zdjęcia');
    await expect(workspace).toContainText('Zdjęcia obiektu');
    expect(await workspace.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await expectNoBrowserErrors(page);
  });

  test('Stage 2D Partner calendar control is redacted, review-first and activation-gated in PL/HE', async ({ page }) => {
    await installHarness(page, { width: 1024, height: 820 }, 'pl', { externalCalendar: true });
    const workspace = page.locator('#partnerHotelWorkspaceView');
    const privateUrl = await page.evaluate(() => (window as any).__h32b.privateIcalUrl);

    await navigatePartner(page, 'calendar_availability');
    const calendars = workspace.locator('[data-phw-external-calendars]');
    const source = calendars.locator(`[data-phw-external-source="${EXTERNAL_SOURCE_ID}"]`);
    await expect(calendars).toBeVisible();
    await expect(calendars).toContainText('Kalendarze zewnętrzne');
    await expect(source).toContainText('Airbnb');
    await expect(source).toContainText('Skonfigurowano (URL ukryty)');
    await expect(source).toContainText('Nigdy nie synchronizowano');
    await expect(source.locator('[data-phw-external-lifecycle="enable"]')).toBeDisabled();
    await expect(source).toContainText('globalna flaga kalendarza zewnętrznego jest WYŁĄCZONA');
    expect(await page.locator('html').evaluate((node) => node.outerHTML)).not.toContain(privateUrl);

    const form = source.locator('[data-phw-external-source-form]');
    await source.locator('.phw-source-settings > summary').click();
    await form.locator('input[name="priority"]').fill('101');
    await form.locator('input[name="reason"]').fill('Sprawdzona zmiana priorytetu');
    await form.getByRole('button', { name: 'Sprawdź' }).click();
    const dialog = page.locator('#partnerHotelWorkspaceReview');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Sprawdź dokładną zmianę hotelu');
    await expect(dialog).toContainText('URL jest wysyłany tylko dla tego sprawdzonego zapisu');
    expect(await dialog.evaluate((node) => node.outerHTML)).not.toContain(privateUrl);
    await dialog.locator('[data-phw-review-save]').click();
    await expect(dialog).toBeHidden();
    await expect(workspace.locator('[data-phw-status]')).toContainText('wysłano do Admina');
    await expect(workspace.locator(`[data-phw-external-proposal="${PROPOSAL_ID}"]`)).toContainText('Oczekuje na Admina');

    const audit = await page.evaluate(() => ({
      calls: (window as any).__h32b.rpcCalls,
      source: (window as any).__h32b.externalControl.sources[0],
    }));
    expect(audit.calls.filter((call: any) => call.name === 'hotel_v2_partner_preview_external_calendar_plan')).toHaveLength(1);
    const applies = audit.calls.filter((call: any) => call.name === 'hotel_v2_partner_apply_external_calendar_plan');
    expect(applies).toHaveLength(1);
    expect(applies[0].params.p_ical_url).toBeNull();
    expect(audit.source.priority).toBe(100);
    expect(await page.locator('html').evaluate((node) => node.outerHTML)).not.toContain(privateUrl);

    await page.evaluate(async ({ partnerId, assignmentId, hotelId }) => {
      (window as any).HotelsV2PartnerWorkspace.close({ restorePortal: false });
      document.documentElement.lang = 'he';
      document.documentElement.dir = 'rtl';
      await (window as any).HotelsV2PartnerWorkspace.open({
        partnerId,
        assignment: { assignment_id: assignmentId, hotel_id: hotelId },
      });
    }, { partnerId: PARTNER_ID, assignmentId: ASSIGNMENT_ID, hotelId: HOTEL_ID });
    await navigatePartner(page, 'calendar_availability');
    await expect(workspace).toHaveAttribute('dir', 'rtl');
    await expect(workspace.locator('[data-phw-external-calendars]')).toContainText('יומנים חיצוניים');
    await expect(workspace.locator('[data-phw-external-lifecycle="enable"]')).toBeDisabled();
    expect(await page.locator('html').evaluate((node) => node.outerHTML)).not.toContain(privateUrl);
    await expectNoBrowserErrors(page);
  });

  test('pre-provider contract remains explicit read-only with no provider or secret mutation controls', async ({ page }) => {
    await installHarness(page, { width: 1024, height: 820 }, 'en', {
      externalCalendar: true,
      providerTypes: false,
    });
    const workspace = page.locator('#partnerHotelWorkspaceView');
    await navigatePartner(page, 'calendar_availability');
    const calendars = workspace.locator('[data-phw-external-calendars]');
    await expect(calendars).toHaveAttribute('data-provider-stage', 'provider_types_unavailable');
    await expect(calendars).toContainText('Provider controls are read-only');
    await expect(calendars.locator('[data-phw-external-create]')).toHaveCount(0);
    await expect(calendars.locator('[data-phw-external-source-form] fieldset')).toHaveAttribute('disabled', '');
    const secretButtons = calendars.locator('[data-phw-external-secret]');
    await expect(secretButtons).toHaveCount(2);
    await expect(secretButtons.nth(0)).toBeDisabled();
    await expect(secretButtons.nth(1)).toBeDisabled();
    await expect(calendars.locator('[data-phw-external-lifecycle="enable"]')).toBeDisabled();
    expect(await page.locator('html').evaluate((node) => node.outerHTML)).not.toContain('private.example.test');
    await expectNoBrowserErrors(page);
  });

  test('post-provider source without a private URL allows reviewed configuration but not activation', async ({ page }) => {
    await installHarness(page, { width: 1024, height: 820 }, 'en', {
      externalCalendar: true,
      secretConfigured: false,
    });
    const workspace = page.locator('#partnerHotelWorkspaceView');
    await navigatePartner(page, 'calendar_availability');
    const source = workspace.locator(`[data-phw-external-source="${EXTERNAL_SOURCE_ID}"]`);
    await expect(workspace.locator('[data-phw-external-calendars]')).toHaveAttribute('data-provider-stage', 'provider_types_active');
    await expect(source).toContainText('Not configured');
    await expect(source).toContainText('A private export URL is required before activation.');
    await expect(source.locator('[data-phw-external-source-form] fieldset')).toBeEnabled();
    await expect(source.locator('[data-phw-external-secret="set"]')).toBeEnabled();
    await expect(source.locator('[data-phw-external-lifecycle="enable"]')).toBeDisabled();
    await expectNoBrowserErrors(page);
  });

  test('failed Partner private-URL Preview clears the transient field and never renders the URL', async ({ page }) => {
    await installHarness(page, { width: 1024, height: 820 }, 'en', {
      externalCalendar: true,
      secretConfigured: false,
      failExternalPreview: true,
    });
    const privateUrl = 'https://private.example.test/transient-partner-feed.ics';
    const workspace = page.locator('#partnerHotelWorkspaceView');
    await navigatePartner(page, 'calendar_availability');
    await workspace.locator(`[data-phw-external-source="${EXTERNAL_SOURCE_ID}"] [data-phw-external-secret="set"]`).click();
    const dialog = page.locator('#partnerHotelWorkspaceReview');
    await dialog.locator('input[name="ical_url"]').fill(privateUrl);
    await dialog.locator('input[name="reason"]').fill('Set exact private provider URL');
    await dialog.locator('button[type="submit"]').click();
    await expect(workspace.locator('[data-phw-status]')).toContainText('Focused provider Preview rejection');
    await expect(dialog.locator('input[name="ical_url"]')).toHaveCount(0);
    expect(await page.locator('html').evaluate((node) => node.outerHTML)).not.toContain(privateUrl);
    const calls = await page.evaluate(() => (window as any).__h32b.rpcCalls);
    expect(calls.filter((call: any) => call.name === 'hotel_v2_partner_apply_external_calendar_plan')).toHaveLength(0);
    await expectNoBrowserErrors(page);
  });

  test('Hebrew mobile is RTL, localized and exposes no deferred action controls', async ({ page }) => {
    await installHarness(page, { width: 412, height: 915 }, 'he');
    const workspace = page.locator('#partnerHotelWorkspaceView');
    await expect(workspace).toHaveAttribute('dir', 'rtl');
    await expect(workspace).toContainText('סביבת השותף');
    await expect(workspace).toContainText('כלי השותף אינם מפעילים הזמנות לציבור');
    await expect(workspace).toContainText('שינויים בהזמנה');
    await expect(workspace).toContainText('הגדרת Stripe');
    await expect(workspace.getByRole('button', { name: /Stripe|סנכרון|לוח שנה חיצוני/i })).toHaveCount(0);
    await navigatePartner(page, 'rates_pricing');
    await expect(workspace).toContainText('מחיר בסיס ללילה');
    expect(await workspace.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await expectNoBrowserErrors(page);
  });
});
