import path from 'node:path';
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { enableSupabaseStub, waitForSupabaseStub } from './utils/supabase';
import { independentPricingControl, independentActivationSnapshot, postConversionPricingControl } from '../fixtures/hotels-v2-114415-client';

const HOTEL = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const PARTNER = '22222222-2222-4222-8222-222222222222';
const ASSIGNMENT = '33333333-3333-4333-8333-333333333333';
const ADMIN = '44444444-4444-4444-8444-444444444444';
const PROPOSAL = '55555555-5555-4555-8555-555555555555';
const REVIEW = '66666666-6666-4666-8666-666666666666';
const BOOKING = '77777777-7777-4777-8777-777777777777';
const UPPER_ROOM = 'b4ef504f-cdeb-4e3c-a54d-932146ef4e94';
const UPPER_RATE = '7e420964-9cbf-4f1b-abd3-09840af5240f';
const UPPER_SCHEDULE = 'aec20731-7a56-35f0-334e-92b363351f02';
const GROUND_ROOM = '825c01b7-9f82-492a-9c81-9b1d5cd7acd3';
const GROUND_RATE = '3320590d-632d-423f-80d0-fd021cba7293';
const GROUND_SCHEDULE = '9d109336-64f3-3c57-4684-968b59c94c3b';
const ACTIVATION_PLAN = '22e47a63-a630-4fb6-8f43-816f2d3fdc17';
const ACTIVATION_SHARED_SCHEDULE = 'b0a3104f-7b31-5265-a59f-c2d166f11a23';
const ACTIVATION_PREVIEW_SCHEDULE = '443065c0-984a-5de3-a22a-d03042c41107';
const HASH = 'a'.repeat(64);
const MD5 = 'b'.repeat(32);

type RoomKey = 'upper' | 'ground';

const identities = {
  upper: { roomTypeId: UPPER_ROOM, roomRateId: UPPER_RATE, scheduleId: UPPER_SCHEDULE },
  ground: { roomTypeId: GROUND_ROOM, roomRateId: GROUND_RATE, scheduleId: GROUND_SCHEDULE },
} as const;

function tierRows() {
  let sequence = 1;
  return (Object.entries(identities) as Array<[RoomKey, typeof identities.upper]>).flatMap(([roomKey, identity]) => (
    [2, 3, 4].flatMap((guestCount) => Array.from({ length: 9 }, (_unused, index) => {
      const minimumNights = index + 2;
      return {
        roomKey,
        identity,
        id: `10000000-0000-0000-0000-${String(sequence++).padStart(12, '0')}`,
        guest_count: guestCount,
        threshold_nights: minimumNights,
        nightly_rate: 100 + guestCount + minimumNights,
        is_active: true,
        version: 1,
      };
    }))
  ));
}

function schedules() {
  const tiers = tierRows();
  return (Object.entries(identities) as Array<[RoomKey, typeof identities.upper]>).map(([roomKey, identity]) => ({
    id: identity.scheduleId as string,
    hotel_id: HOTEL,
    code: `${roomKey}-independent`,
    name_i18n: { en: `${roomKey === 'upper' ? 'Upper' : 'Ground'} independent schedule` },
    application_scope: 'room_occupancy',
    currency: 'EUR',
    maximum_party_size: 4,
    minimum_billable_occupancy: 2,
    is_active: true,
    review_status: 'reviewed',
    lifecycle_status: 'active',
    source: 'manual',
    source_reference: {
      kind: 'manual', cloned_from_schedule_id: null, pricing_model: null,
      pricing_fingerprint: null, rule_count: null, guest_counts: null, migration_blocker: null,
    },
    sharing_mode: 'independent',
    linked_room_rate_ids: [identity.roomRateId] as string[],
    tiers: tiers.filter((tier) => tier.roomKey === roomKey).map(({ roomKey: _roomKey, identity: _identity, ...tier }) => ({
      ...tier,
      schedule_id: identity.scheduleId as string,
    })),
    tiers_fingerprint: MD5,
    link_fingerprint: MD5,
    immutable_contract: { locked: true },
    activation_blockers: [],
    version: 1,
    updated_at: '2026-08-30T10:00:00.000Z',
  }));
}

function currentItems() {
  return tierRows().map((tier) => ({
    room_key: tier.roomKey,
    hotel_id: HOTEL,
    room_type_id: tier.identity.roomTypeId,
    room_rate_id: tier.identity.roomRateId,
    pricing_schedule_id: tier.identity.scheduleId,
    schedule_tier_id: tier.id,
    guest_count: tier.guest_count,
    minimum_nights: tier.threshold_nights,
    currency: 'EUR',
    current_price: tier.nightly_rate,
    tier_version: tier.version,
  }));
}

function commercialImpacts(roomKey: RoomKey = 'upper') {
  return [{
    scope: 'single_room', room_key: roomKey, guest_count: 2, minimum_nights: 2,
    customer_before: 104, customer_after: 114, cypruseye_commission: 10,
    partner_net_before: 94, partner_net_after: 104, currency: 'EUR',
  }, {
    scope: 'bundle', requested_guest_count: 5, minimum_nights: 2,
    customer_before: 208, customer_after: 218, cypruseye_commission: 20,
    partner_net_before: 188, partner_net_after: 198, currency: 'EUR',
  }];
}

function partnerWorkspace() {
  const scheduleRows = schedules();
  const room = (roomKey: RoomKey) => ({
    id: identities[roomKey].roomTypeId,
    hotel_id: HOTEL,
    code: roomKey,
    name_i18n: { en: `${roomKey === 'upper' ? 'Upper' : 'Ground'} Floor Apartment` },
    description_i18n: { en: 'Exact apartment' },
    gallery: [], capacity_adults: null, capacity_children: null, max_occupancy: 4,
    bed_configuration: [], bathrooms: 1, size_sqm: 40, amenities: [],
    inventory_mode: 'pooled', base_inventory_count: 1, status: 'active', sort_order: 10,
    floor_label_i18n: {}, version: 1, updated_at: '2026-08-30T10:00:00.000Z',
  });
  return {
    contract_version: 'hotels_v2_h3_2b_partner_workspace_v1',
    partner: { id: PARTNER, role: 'partner' },
    hotel_id: HOTEL,
    assignment: {
      id: ASSIGNMENT, permission_version: 7, access_snapshot_token: HASH,
      capabilities: {
        edit_property_content: false, edit_property_photos: false, edit_room_content: false,
        edit_room_photos: false, create_rooms: false, edit_room_structure: false,
        manage_prices: true, manage_availability: false, process_bookings: false,
        request_booking_changes: false, view_payment_status: false, initiate_stripe_onboarding: false,
      },
    },
    feature_flags: {
      hotel_rooms_v2_enabled: false, hotel_external_sync_enabled: true,
      hotel_instant_booking_enabled: false, hotel_stripe_connect_enabled: false,
    },
    content_snapshot_token: HASH,
    property: {
      id: HOTEL, slug: 'seven-arches-hotel', title_i18n: { en: '7 Arches Hotel' },
      description_i18n: { en: 'Two exact apartments' }, city: 'Paphos', address_line: '',
      district: '', postal_code: '', country: 'Cyprus', latitude: null, longitude: null,
      google_maps_url: null, amenities: [], check_in_from: '14:00:00', check_out_until: '11:00:00',
      cover_image_url: null, photos: [], architecture_version: 'legacy', status: 'active',
      is_published: true, updated_at: '2026-08-30T10:00:00.000Z',
    },
    property_draft: { exists: false, id: null, status: null, version: 0, content: {}, photos: {} },
    rooms: [room('upper'), room('ground')],
    units: [],
    pricing: {
      snapshot_token: HASH,
      currency: 'EUR',
      rate_plans: [],
      room_rates: (Object.entries(identities) as Array<[RoomKey, typeof identities.upper]>).map(([_roomKey, identity]) => ({
        id: identity.roomRateId, hotel_id: HOTEL, room_type_id: identity.roomTypeId,
        pricing_schedule_id: identity.scheduleId, is_active: true, currency: 'EUR', review_status: 'reviewed',
        base_nightly_rate_authoritative: false,
      })),
      schedules: scheduleRows,
      schedule_tiers: scheduleRows.flatMap((schedule) => schedule.tiers),
      room_rate_tiers: [], exact_date_prices: [], allocation_rules: [],
      commission_policy: {
        id: '88888888-8888-4888-8888-888888888888', code: 'CE10',
        commission_mode: 'per_allocated_room_per_night', amount: 10, currency: 'EUR',
      },
      mutation_blocked_reasons: [],
    },
    availability: null,
    sections: {
      overview: { visible: true, available: true, status: 'available' },
      property_content: { visible: false, available: false, status: 'unavailable' },
      property_photos: { visible: false, available: false, status: 'unavailable' },
      rooms: { visible: false, available: false, status: 'unavailable' },
      rates_pricing: { visible: true, available: true, status: 'available' },
      calendar_availability: { visible: false, available: false, status: 'unavailable' },
      bookings: { visible: false, available: false, status: 'unavailable' },
      payments: { visible: false, available: false, status: 'unavailable' },
    },
    recent_activity: [], legacy_authoritative: true, public_change: false,
  };
}

function partnerWorkspaceAt114405() {
  const workspace = partnerWorkspace();
  const sharedSchedule = {
    ...workspace.pricing.schedules[0],
    id: ACTIVATION_SHARED_SCHEDULE,
    code: 'shared-apartment-occupancy-los',
    application_scope: 'room_occupancy',
    sharing_mode: 'shared',
    linked_room_rate_ids: [UPPER_RATE, GROUND_RATE],
    is_active: false,
    review_status: 'reviewed',
    lifecycle_status: 'inactive',
    tiers: workspace.pricing.schedules[0].tiers.map((tier: any) => ({
      ...tier,
      schedule_id: ACTIVATION_SHARED_SCHEDULE,
    })),
  };
  workspace.pricing.room_rates = workspace.pricing.room_rates.map((rate: any) => ({
    ...rate,
    pricing_schedule_id: ACTIVATION_SHARED_SCHEDULE,
    is_active: false,
  }));
  workspace.pricing.schedules = [sharedSchedule];
  workspace.pricing.schedule_tiers = sharedSchedule.tiers;
  return workspace;
}

async function installPartnerHarness(page: Page, options: { boundary114405?: boolean; language?: string } = {}) {
  const workspace = options.boundary114405 ? partnerWorkspaceAt114405() : partnerWorkspace();
  const control = {
    contract_version: 'hotels_v2_seven_arches_reviewed_pricing_partner_control_v1',
    partner_id: PARTNER, hotel_id: HOTEL, assignment_id: ASSIGNMENT, assignment_version: 7,
    access_snapshot_token: HASH, pricing_snapshot_token: HASH, evolution_snapshot_token: HASH,
    commission_policy: { commission_mode: 'per_allocated_room_per_night', amount: 10, currency: 'EUR' },
    current_items: currentItems(), proposals: [],
  };
  await page.setContent(`<!doctype html><html lang="${options.language || 'en'}"><body>
    <main id="partnerPortalView"></main>
    <section id="partnerHotelWorkspaceView" class="partner-hotel-workspace" hidden></section>
    <dialog id="partnerHotelWorkspaceReview" class="partner-hotel-workspace-review"></dialog>
  </body></html>`);
  await page.addScriptTag({ path: path.join(process.cwd(), 'admin/hotels-v2-workspace-core.js') });
  await page.addStyleTag({ path: path.join(process.cwd(), 'partners/hotels-v2-workspace.css') });
  await page.addStyleTag({ content: 'body { margin: 0; background: #090d18; }' });
  await page.addScriptTag({ path: path.join(process.cwd(), 'js/hotels-v2-partner-workspace-core.js') });
  await page.evaluate(({ workspaceValue, controlValue, proposalId, boundary114405 }) => {
    const root = window as any;
    const clone = (value: any) => JSON.parse(JSON.stringify(value));
    let uuidSequence = 1;
    Object.defineProperty(root.crypto, 'randomUUID', {
      configurable: true,
      value: () => `dddddddd-dddd-4ddd-8ddd-${String(uuidSequence++).padStart(12, '0')}`,
    });
    const store: any = {
      calls: [], control: clone(controlValue), genericCalls: 0,
      stageClassification: boundary114405
        && root.HotelsV2PartnerWorkspaceCore.hasSevenArchesReviewedPricingIdentity(workspaceValue)
        && !root.HotelsV2PartnerWorkspaceCore.isSevenArchesReviewedPricingWorkspace(workspaceValue)
        ? 'FUTURE_STAGE_NOT_INSTALLED'
        : null,
    };
    root.__reviewedPartner = store;
    root.HotelsV2PartnerMedia = {};
    root.HotelsV2PartnerWorkspaceRepository = {
      getWorkspace: async (...args: any[]) => { store.calls.push({ name: 'get', args: clone(args) }); return clone(workspaceValue); },
      getSevenArchesPricingControl: async (...args: any[]) => {
        store.calls.push({ name: 'control', args: clone(args) });
        if (boundary114405) {
          const error: any = new Error('Independent reviewed Room pricing becomes available after the 114415 stage.');
          error.classification = 'FUTURE_STAGE_NOT_INSTALLED';
          throw error;
        }
        return clone(store.control);
      },
      previewSevenArchesPricingProposal: async (draft: any) => {
        store.calls.push({ name: 'preview', draft: clone(draft) });
        const changed = draft.items[0];
        return {
          changed: true,
          commercial_impacts: [{
            scope: 'single_room', room_key: 'upper', guest_count: changed.guest_count,
            minimum_nights: changed.minimum_nights, customer_before: changed.before_price,
            customer_after: changed.requested_price, cypruseye_commission: 10,
            partner_net_before: changed.before_price - 10,
            partner_net_after: changed.requested_price - 10, currency: 'EUR',
          }],
          reviewed_plan: {
            contract_version: 'hotels_v2_seven_arches_reviewed_pricing_partner_plan_v1',
            partner_id: draft.partner_id, hotel_id: draft.hotel_id, items: clone(draft.items),
            reason: draft.reason, plan_fingerprint: 'a'.repeat(64),
            commission_policy: { commission_mode: 'per_allocated_room_per_night', amount: 10, currency: 'EUR' },
          },
        };
      },
      submitSevenArchesPricingProposal: async (plan: any, correlationId: string, idempotencyKey: string) => {
        store.calls.push({ name: 'submit', plan: clone(plan), correlationId, idempotencyKey });
        const result = { proposal_id: proposalId, status: 'pending_admin_review' };
        store.control.proposals = [{ ...result, reason: plan.reason, item_count: plan.items.length,
          created_at: '2099-09-01T10:00:00.000000Z', expires_at: '2099-09-01T10:30:00.000000Z', consumed_at: null }];
        return clone(result);
      },
      previewPricingPlan: async () => { store.genericCalls += 1; throw new Error('generic pricing must remain locked'); },
      applyPricingPlan: async () => { store.genericCalls += 1; throw new Error('generic pricing must remain locked'); },
      clearReviewedPlans: () => {},
    };
  }, {
    workspaceValue: workspace, controlValue: control, proposalId: PROPOSAL,
    boundary114405: options.boundary114405 === true,
  });
  await page.addScriptTag({ path: path.join(process.cwd(), 'js/hotels-v2-partner-workspace.js') });
  await page.evaluate(async ({ partnerId, assignmentId, hotelId }) => {
    await (window as any).HotelsV2PartnerWorkspace.open({
      partnerId,
      assignment: { assignment_id: assignmentId, hotel_id: hotelId },
    });
  }, { partnerId: PARTNER, assignmentId: ASSIGNMENT, hotelId: HOTEL });
}

function adminPricingControl() {
  return {
    contract_version: 'hotels_v2_admin_c_pricing_control_v1', hotel_id: HOTEL,
    property: {
      id: HOTEL, updated_at: '2026-08-30T10:00:00.000Z', architecture_version: 'legacy',
      currency: 'EUR', minimum_stay_nights: 2, maximum_stay_nights: 30,
      children_policy: 'allowed', minimum_child_age: null, booking_mode: 'request_confirmation',
    },
    feature_flags: {
      hotel_rooms_v2_enabled: false, hotel_external_sync_enabled: true,
      hotel_instant_booking_enabled: false, hotel_stripe_connect_enabled: false,
    },
    legacy_safety: {
      architecture_version: 'legacy', legacy_pricing_authoritative: false,
      legacy_pricing_rule_count: 63, legacy_pricing_fingerprint: MD5, public_change: false,
    },
    snapshot_token: HASH, rate_plans: [], room_types: [], room_rates: [],
    pricing_schedules: schedules(), rate_rules: [], exact_date_prices: [], allocation_rules: [],
    property_pricing_default: null, recent_activity: [],
  };
}

function reviewedAdminControl() {
  const first = currentItems()[0];
  return {
    contract_version: 'hotels_v2_seven_arches_reviewed_pricing_admin_control_v1', hotel_id: HOTEL,
    proposals: [{
      id: PROPOSAL, initiator_type: 'partner', partner_id: PARTNER, assignment_id: ASSIGNMENT,
      status: 'pending_admin_review', version: 1, reason: 'Partner requests one Upper tier change',
      item_count: 1, created_at: '2026-08-30T10:00:00.000000Z',
      expires_at: '2099-09-01T10:30:00.000000Z', fresh: true,
      items: [{
        item_index: 1, room_key: first.room_key, hotel_id: HOTEL,
        room_type_id: first.room_type_id, room_rate_id: first.room_rate_id,
        pricing_schedule_id: first.pricing_schedule_id, schedule_tier_id: first.schedule_tier_id,
        guest_count: first.guest_count, minimum_nights: first.minimum_nights,
        currency: 'EUR', before_price: first.current_price, requested_price: first.current_price + 10,
      }],
    }],
    commission_policy: { commission_mode: 'per_allocated_room_per_night', amount: 10, currency: 'EUR' },
    current_state: {
      contract_version: 'hotels_v2_seven_arches_reviewed_pricing_state_v1',
      normalized_fingerprint: HASH, authority_fingerprint: HASH, legacy_fingerprint: HASH,
      oracle: {
        contract_version: 'hotels_v2_seven_arches_reviewed_pricing_oracle_v1',
        core_case_count: 100, core_mismatch_count: 0, guest_one_case_count: 20,
        guest_one_mismatch_count: 0, total_case_count: 120, fingerprint: MD5,
      },
      commission_fingerprint: HASH, payment_fingerprint: HASH, unrelated_fingerprint: HASH,
      room_fingerprints: { ground: HASH, upper: HASH }, last_receipt_hash: HASH,
      receipt_count: 1, snapshot_token: HASH,
    },
  };
}

function readyActivationSnapshot(snapshotToken: string) {
  return {
    contract_version: 'hotels_v2_seven_arches_pricing_activation_snapshot_v1',
    hotel_id: HOTEL, status: 'ready', snapshot_token: snapshotToken,
    public_change: false, legacy_authoritative: true,
    feature_flags: {
      hotel_rooms_v2_enabled: false, hotel_external_sync_enabled: true,
      hotel_instant_booking_enabled: false, hotel_stripe_connect_enabled: false,
    },
    h3_1p: {
      promotion_review_id: PROPOSAL,
      source_fingerprint: '7208ab4ecc0e47abd64d87ca1ac53a03',
      parity: {
        threshold_case_count: 63, threshold_mismatch_count: 0,
        long_stay_case_count: 7, long_stay_mismatch_count: 0,
        total_case_count: 70, total_mismatch_count: 0, fingerprint: MD5,
      },
      allocation_exact: true,
    },
    rate_plan: {
      id: ACTIVATION_PLAN, version: 3, name_i18n: { en: 'Standard' },
      description_i18n: {}, cancellation_policy: { type: 'non_refundable' },
      is_active: false, review_status: 'reviewed',
    },
    room_rates: [
      { id: UPPER_RATE, room_type_id: UPPER_ROOM, base_nightly_rate: 0, currency: 'EUR', is_active: false, review_status: 'reviewed', version: 4 },
      { id: GROUND_RATE, room_type_id: GROUND_ROOM, base_nightly_rate: 0, currency: 'EUR', is_active: false, review_status: 'reviewed', version: 4 },
    ],
    shared_schedule: {
      id: ACTIVATION_SHARED_SCHEDULE, version: 3, name_i18n: { en: 'Shared apartment pricing' },
      is_active: false, review_status: 'reviewed', active_tier_count: 27,
    },
    preview_schedule: {
      id: ACTIVATION_PREVIEW_SCHEDULE, version: 2,
      is_active: false, review_status: 'requires_review',
    },
    payment_policy: {
      id: BOOKING, code: 'seven-kamares-request-confirmation', currency: 'EUR',
      is_active: true, review_status: 'reviewed', version: 3, terms_fingerprint: MD5,
    },
    commission_policy: {
      id: ADMIN, code: 'seven-kamares-room-night',
      commission_mode: 'per_allocated_room_per_night', amount: 10, currency: 'EUR',
      version: 2, updated_at: '2026-08-30T10:00:00.000Z', read_only: true,
    },
    blocking_reasons: [],
  };
}

async function installAdminHarness(page: Page, real114415 = false, postConversion = false) {
  const pricingControl = postConversion ? postConversionPricingControl()
    : real114415 ? independentPricingControl(true) : adminPricingControl();
  const reviewedControl = reviewedAdminControl();
  const activation = independentActivationSnapshot(readyActivationSnapshot(HASH));
  activation.rate_plan.is_active = true;
  activation.rate_plan.name_i18n = { pl: 'Standard', en: 'Standard', he: 'סטנדרטי' };
  activation.rate_plan.description_i18n = { pl: 'Standard', en: 'Standard', he: 'Standard' };
  activation.room_rates.forEach((rate: any) => { rate.is_active = true; rate.base_nightly_rate = 100; });
  activation.shared_schedule.is_active = true;
  activation.shared_schedule.name_i18n = { pl: 'Wspólny cennik apartamentu', en: 'Shared apartment pricing', he: 'תמחור דירה משותף' };
  if (real114415) { reviewedControl.proposals = []; reviewedControl.current_state.receipt_count = 0; }
  const workspace = {
    property: {
      id: HOTEL, slug: 'seven-arches-hotel', architecture_version: 'legacy',
      title: { en: '7 Arches Hotel' }, title_i18n: { en: '7 Arches Hotel' },
      description: { en: 'Two apartments' }, city: 'Paphos', timezone: 'Europe/Nicosia',
      currency: 'EUR', booking_mode: 'request_confirmation', children_policy: 'allowed',
      pricing_tiers: { rules: [] }, room_types: [], photos: [], amenities: [],
      status: 'active', is_published: true, updated_at: '2026-08-30T10:00:00.000Z',
    },
    room_types: [], units: [], rate_plans: [], room_rates: [], pricing_schedules: [],
    pricing_schedule_tiers: [], amenities_catalog: [], partners: [], operational_partners: [],
    payment_due: {}, counts: { upcoming_bookings: 0, daily_inventory_by_room: {} },
    flags: {
      hotel_rooms_v2_enabled: false, hotel_external_sync_enabled: true,
      hotel_instant_booking_enabled: false, hotel_stripe_connect_enabled: false,
    },
    activity: [], readiness: {},
  };
  if (postConversion) {
    workspace.property.architecture_version = 'rooms_v2';
    workspace.flags = { ...pricingControl.feature_flags };
    workspace.readiness = { state: 'BLOCKED', preparation_state: 'BLOCKED', blockers: ['h2b1_schedule_product_not_executable'], preparation_blockers: ['h2b1_schedule_product_not_executable'] };
  }
  await page.setContent(`<!doctype html><html lang="en"><body>
    <section id="hotelPropertyDirectory"></section>
    <section id="hotelPropertyWorkspace" hidden></section>
    <div id="hotelPropertyList"></div>
  </body></html>`);
  await page.addScriptTag({ path: path.join(process.cwd(), 'admin/hotels-v2-workspace-core.js') });
  await page.addScriptTag({ path: path.join(process.cwd(), 'admin/hotels-v2-workspace-repository.js') });
  await page.evaluate(({ workspaceValue, pricingValue, reviewedValue, adminId, reviewId, hash, useReal, activationValue }) => {
    const root = window as any;
    const realRepository = root.HotelsV2WorkspaceRepository;
    const clone = (value: any) => JSON.parse(JSON.stringify(value));
    let uuidSequence = 1;
    Object.defineProperty(root.crypto, 'randomUUID', {
      configurable: true,
      value: () => `eeeeeeee-eeee-4eee-8eee-${String(uuidSequence++).padStart(12, '0')}`,
    });
    const store: any = {
      previews: [], applies: [], genericCalls: 0, toasts: [],
      pricing: clone(pricingValue), reviewed: clone(reviewedValue),
    };
    root.__reviewedAdmin = store;
    store.realRepository = realRepository;
    root.showToast = (message: string, type: string) => store.toasts.push({ message, type });
    root.CE_HOTEL_PRICING = { normalizeHotelRoomTypes: () => [], getHotelMinPricePerNight: () => null };
    const previewFor = (request: any) => {
      const proposal = store.reviewed.proposals.find((entry: any) => entry.id === request.proposal_id);
      const sourceItems = proposal ? proposal.items.map(({ item_index: _index, room_key: _roomKey, ...item }: any) => item) : request.items;
      const roomKeyFor = (item: any) => item.room_type_id === 'b4ef504f-cdeb-4e3c-a54d-932146ef4e94' ? 'upper' : 'ground';
      const canonicalItems = sourceItems.map((item: any) => ({
        ...clone(item), room_key: roomKeyFor(item), before_tier_version: 1,
      }));
      const impacts = sourceItems.map((item: any) => ({
        scope: 'single_room', room_key: roomKeyFor(item), guest_count: item.guest_count,
        minimum_nights: item.minimum_nights, customer_before: item.before_price,
        customer_after: item.requested_price, cypruseye_commission: 10,
        partner_net_before: item.before_price - 10, partner_net_after: item.requested_price - 10,
        currency: 'EUR',
      }));
      return {
        contract_version: 'hotels_v2_seven_arches_reviewed_pricing_admin_preview_v1',
        hotel_id: request.hotel_id, proposal_id: request.proposal_id || null,
        action: request.action, changed: request.action === 'accept', proposal_fresh: true,
        commercial_impacts: impacts,
        commission_policy: { commission_mode: 'per_allocated_room_per_night', amount: 10, currency: 'EUR' },
        reviewed_plan: {
          contract_version: 'hotels_v2_seven_arches_reviewed_pricing_admin_plan_v1',
          review_id: reviewId, hotel_id: request.hotel_id, proposal_id: request.proposal_id || null,
          proposal_version: request.proposal_version || null,
          initiator_type: proposal ? 'partner' : 'admin', partner_id: proposal?.partner_id || null,
          assignment_id: proposal?.assignment_id || null, actor_id: adminId,
          action: request.action, admin_reason: request.reason,
          proposal_reason: proposal?.reason || request.reason, canonical_items: canonicalItems,
          commercial_impacts: impacts,
          commission_policy: { commission_mode: 'per_allocated_room_per_night', amount: 10, currency: 'EUR' },
          evolution_snapshot_token: hash, reviewed_at: '2026-08-30T10:01:00.000000Z',
          expires_at: '2099-09-01T10:31:00.000000Z', plan_fingerprint: hash,
        },
      };
    };
    root.HotelsV2WorkspaceRepository = {
      setPostConversionWorkspace: realRepository.setPostConversionWorkspace,
      listProperties: async () => [],
      getWorkspace: async () => clone(workspaceValue),
      getPublishedBookingRuntime: realRepository.getPublishedBookingRuntime,
      getH3Configuration: async () => { throw new Error('not needed by focused pricing harness'); },
      getContentControl: async () => { throw new Error('not needed by focused pricing harness'); },
      getPartnerPropertyProposals: async () => [],
      getSevenArchesPricingActivation: async () => { throw new Error('not needed by focused pricing harness'); },
      getPartnerHotelPermissions: async () => ({}),
      getPricingControl: async () => clone(store.pricing),
      getSevenArchesReviewedPricing: async () => clone(store.reviewed),
      previewSevenArchesReviewedPricing: async (request: any) => {
        store.previews.push(clone(request));
        return previewFor(request);
      },
      applySevenArchesReviewedPricing: async (plan: any, correlationId: string, idempotencyKey: string) => {
        store.applies.push({ plan: clone(plan), correlationId, idempotencyKey });
        store.reviewed.proposals = store.reviewed.proposals.filter((entry: any) => entry.id !== plan.proposal_id);
        const accepted = plan.action === 'accept';
        // Local server simulation: active tiers change only in explicit Apply.
        if (accepted) for (const item of plan.canonical_items) {
          const schedule = store.pricing.pricing_schedules.find((s: any) => s.id === item.pricing_schedule_id);
          const tier = schedule?.tiers.find((t: any) => t.id === item.schedule_tier_id);
          if (!tier || tier.nightly_rate !== item.before_price) throw new Error('synthetic_stale_tier');
          tier.nightly_rate = item.requested_price;
          tier.version += 1;
        }
        return {
          contract_version: 'hotels_v2_seven_arches_reviewed_pricing_admin_apply_v1',
          hotel_id: plan.hotel_id, proposal_id: plan.proposal_id, review_id: plan.review_id,
          action: plan.action, status: accepted ? 'accepted' : 'rejected', changed: accepted, replayed: false,
          correlation_id: correlationId, idempotency_key: idempotencyKey,
          receipt_sequence: accepted ? store.applies.length + 1 : null,
          receipt_id: accepted ? '99999999-9999-4999-8999-999999999999' : null,
          receipt_hash: accepted ? hash : null,
          changed_items: [], commercial_impacts: clone(plan.commercial_impacts),
          commission_policy: clone(plan.commission_policy), activity_ids: [],
          control: clone(store.reviewed), pricing_control: clone(store.pricing),
        };
      },
      applyPricingControlPlan: async () => { store.genericCalls += 1; throw new Error('generic pricing must remain locked'); },
    };
    if (useReal) {
      store.rpcCalls = [];
      root.getSupabase = () => ({ rpc: async (name: string, payload: any) => {
        store.rpcCalls.push({ name, payload: clone(payload) });
        if (['hotel_v2_admin_preview_seven_arches_reviewed_pricing','hotel_v2_admin_preview_seven_arches_reviewed_pricing_114493'].includes(name)) {
          if (store.deferBuild) await new Promise<void>((resolve) => { store.releaseBuild = resolve; });
          if (store.buildFailure === 'transport') throw new TypeError('Failed to fetch private-response-marker');
          if (store.buildFailure) return { data: null, status: store.buildFailure, error: {
            code: store.buildFailure === 403 ? '42501' : 'PGRST000', message: 'Request rejected',
          } };
          const response = previewFor(payload.p_request);
          // 114415 creates an Admin proposal during Preview, even when the
          // request has no proposal_id; its Review lasts exactly 30 minutes.
          response.proposal_id = '99999999-9999-4999-8999-999999999999';
          response.reviewed_plan.proposal_id = response.proposal_id;
          response.reviewed_plan.proposal_version = 1;
          response.reviewed_plan.expires_at = '2026-08-30T10:31:00.000000Z';
          if (store.httpTransport) {
            store.httpResponse = response;
            const result = await fetch(`http://127.0.0.1:4317/rest/v1/rpc/${name}`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
            });
            return { data: await result.json(), error: null, status: result.status };
          }
          return { data: response, error: null, status: 200 };
        }
        const responses: any = {
          hotel_v2_admin_get_pricing_control_114490: store.pricing,
          hotel_v2_admin_get_seven_arches_reviewed_pricing: store.reviewed,
          hotel_v2_admin_get_seven_arches_reviewed_pricing_114493: store.reviewed,
          hotel_v2_public_request_context_114497: { contract_version:'hotels_v2_public_request_context_114497_v1',hotel_id:workspaceValue.property.id,booking_gate_snapshot_version:'hotels_v2_gate_snapshot_v1',booking_codes_version:'hotels_v2_mode_a_codes_v1',can_submit:true,auto_enabled:true,paid_enabled:true,rooms:[{id:'room'}],allocation_rules:[{id:'allocation'}] },
          hotel_v2_admin_get_seven_arches_pricing_activation_114483: activationValue,
        };
        if (!Object.hasOwn(responses, name)) throw new Error(`Unexpected RPC: ${name}`);
        // Transport stub only: the actual repository and Core parser run.
        return { data: clone(responses[name]), error: null, status: 200 };
      } });
      for (const name of ['getPricingControl', 'getSevenArchesReviewedPricing', 'getSevenArchesPricingActivation',
        'getLegacyPricingPromotionPreview', 'previewSevenArchesReviewedPricing', 'applySevenArchesReviewedPricing']) {
        root.HotelsV2WorkspaceRepository[name] = realRepository[name];
      }
    }
  }, { workspaceValue: workspace, pricingValue: pricingControl, reviewedValue: reviewedControl, adminId: ADMIN, reviewId: REVIEW, hash: HASH, useReal: real114415, activationValue: activation });
  await page.addScriptTag({ path: path.join(process.cwd(), 'admin/hotel-desk.js') });
  await page.addScriptTag({ path: path.join(process.cwd(), 'admin/hotels-v2-workspace.js') });
  await page.evaluate(async (hotelId) => {
    await (window as any).HotelsV2Workspace.openWorkspace(hotelId, { tab: 'pricing' });
  }, HOTEL);
}

test.describe('Audited global Hotels capability controls', () => {
  for (const outcome of ['success', 'lost response', 'stale version']) {
    test(`explicit confirmation, fresh state and no pricing mutation: ${outcome}`, async ({ page }) => {
      await installAdminHarness(page, true);
      await page.evaluate(async ({ hotel, outcome }) => {
        const root = window as any, store = root.__reviewedAdmin;
        const clone = (v: any) => JSON.parse(JSON.stringify(v));
        store.lifecycleCalls = [];
        store.lifecycle = { contract_version: 'hotels_v2_capability_lifecycle_v1', version: 0,
          feature_flags: { hotel_rooms_v2_enabled: false, hotel_external_sync_enabled: true,
            hotel_instant_booking_enabled: false, hotel_stripe_connect_enabled: false },
          public_booking_enabled: false, architecture: 'legacy', expected_public_change: false, audit_chain_exact: true,
          capabilities: ['rooms', 'external', 'stripe', 'instant', 'public_booking'].map(key => ({ key,
            enabled: key === 'external', requires_confirmation: true,
            blocked_reasons: key === 'rooms' ? [] : [key === 'stripe' ? 'verified_server_configuration_required' : 'separate_contract_required'] })) };
        const previousClient = root.getSupabase;
        root.getSupabase = () => ({ rpc: async (name: string, payload: any) => {
          if (!name.includes('capability_lifecycle')) return previousClient().rpc(name, payload);
          store.lifecycleCalls.push({ name, payload: clone(payload || {}) });
          if (name === 'hotel_v2_admin_get_capability_lifecycle_114490') {
            if (outcome === 'stale version' && store.lifecycleCalls.length > 1) store.lifecycle.version = 1;
            return { data: clone(store.lifecycle), error: null, status: 200 };
          }
          if (outcome === 'lost response') throw new Error('Synthetic lost response; inspect state before another decision.');
          store.lifecycle.version += 1;
          store.lifecycle.feature_flags.hotel_rooms_v2_enabled = true;
          store.lifecycle.capabilities[0].enabled = true;
          return { data: { replayed: false, decision_version: 1, current: clone(store.lifecycle) }, error: null, status: 200 };
        } });
        for (const name of ['getCapabilityLifecycle', 'setCapabilityLifecycle']) root.HotelsV2WorkspaceRepository[name] = store.realRepository[name];
        await root.HotelsV2Workspace.openWorkspace(hotel, { tab: 'overview' });
      }, { hotel: HOTEL, outcome });
      const panel = page.locator('[data-capability-lifecycle]');
      await panel.locator('summary').click();
      for (const key of ['external', 'stripe', 'instant', 'public_booking']) await expect(panel.locator(`[data-capability-request="${key}"]`)).toBeDisabled();
      await panel.locator('[data-capability-request="rooms"]').click();
      await expect(panel.locator('[data-capability-decision]')).toBeVisible();
      await panel.locator('[name="reason"]').fill('Explicit isolated browser test decision only.');
      await panel.locator('[name="confirmation"]').check();
      expect(await page.evaluate(() => (window as any).__reviewedAdmin.lifecycleCalls.length)).toBe(1);
      await panel.getByRole('button', { name: 'Confirm capability decision', exact: true }).click();
      if (outcome === 'success') await expect(panel.locator('[data-capability-audit]')).toHaveText('Audit version 1');
      else await expect(panel.locator('[role="alert"]')).toBeAttached();
      const evidence = await page.evaluate(() => {
        const s = (window as any).__reviewedAdmin;
        return { gets: s.lifecycleCalls.filter((c: any) => c.name.startsWith('hotel_v2_admin_get')).length,
          writes: s.lifecycleCalls.filter((c: any) => c.name.startsWith('hotel_v2_admin_set')).length,
          previews: s.previews.length, applies: s.applies.length, generic: s.genericCalls,
          public: s.lifecycle.public_booking_enabled };
      });
      expect(evidence).toEqual({ gets: 2, writes: outcome === 'stale version' ? 0 : 1, previews: 0, applies: 0, generic: 0, public: false });
    });
  }
});

test.describe('7 Arches reviewed pricing UI integration', () => {
  test('Admin no-op has an executed handler, inline explanation and zero requests', async ({ page }) => {
    let networkCalls = 0;
    page.on('request', (request) => { if (request.url().includes('/rest/v1/rpc/')) networkCalls += 1; });
    await installAdminHarness(page, true);
    await page.locator('[data-start-reviewed-pricing]').click();
    await page.locator('#sevenArchesReviewedPricingAdminForm [name="reason"]').fill('Test');
    const checks = page.locator('[data-reviewed-pricing-select]');
    await checks.nth(0).check(); await checks.nth(1).check();
    await page.locator('#sevenArchesReviewedPricingAdminForm').evaluate((form) => {
      (window as any).__formSubmits = 0;
      form.addEventListener('submit', () => { (window as any).__formSubmits += 1; }, true);
    });
    await expect(page.getByRole('button', { name: 'Build server Review', exact: true })).toBeDisabled();
    // Programmatic submission still exercises the defensive no-op handler.
    await page.locator('#sevenArchesReviewedPricingAdminForm').evaluate((form: HTMLFormElement) => form.requestSubmit());
    const proof = await page.evaluate(() => ({ submits: (window as any).__formSubmits,
      calls: (window as any).__reviewedAdmin.rpcCalls.filter((c: any) => c.name.includes('preview')),
      toasts: (window as any).__reviewedAdmin.toasts }));
    expect(proof.submits).toBe(1); expect(proof.calls).toHaveLength(0);
    expect(networkCalls).toBe(0);
    expect(proof.toasts).toHaveLength(0);
    await expect(page.locator('[data-reviewed-pricing-feedback]')).toHaveText('Change at least one selected price before building the Review.');
    await expect(page.locator('[data-reviewed-pricing-counts]')).toHaveText('54 rows · 2 selected · 0 changed');
  });

  test('Admin bulk selection preserves 54 independent identities and every price value', async ({ page }) => {
    await installAdminHarness(page, true);
    await page.locator('[data-start-reviewed-pricing]').click();
    const rows = page.locator('[data-reviewed-pricing-tier]');
    const snapshot = () => rows.evaluateAll((elements) => elements.map((e) => ({
      identity: { ...(e as HTMLElement).dataset }, value: e.querySelector<HTMLInputElement>('[data-reviewed-pricing-price]')!.value,
    })));
    const initial = await snapshot();
    await page.getByRole('button', { name: 'Select all', exact: true }).click();
    await expect(page.locator('[data-reviewed-pricing-select]:checked')).toHaveCount(54);
    await expect(page.locator('[data-room-key="upper"] [data-reviewed-pricing-select]:checked')).toHaveCount(27);
    await expect(page.locator('[data-room-key="ground"] [data-reviewed-pricing-select]:checked')).toHaveCount(27);
    expect(await snapshot()).toEqual(initial);
    await expect(page.locator('[data-reviewed-pricing-counts]')).toHaveText('54 rows · 54 selected · 0 changed');
    const upperPrice = page.locator('[data-reviewed-pricing-tier][data-room-key="upper"]').first().locator('[data-reviewed-pricing-price]');
    await upperPrice.fill('100.00');
    await expect(page.locator('[data-reviewed-pricing-counts]')).toHaveText('54 rows · 54 selected · 0 changed');
    await page.locator('[data-reviewed-pricing-tier][data-room-key="upper"]').first().locator('[data-reviewed-pricing-price]').fill('101');
    const ground = page.locator('[data-reviewed-pricing-tier][data-room-key="ground"]').first();
    await ground.locator('[data-reviewed-pricing-price]').fill('102');
    const edited = await snapshot();
    await page.getByRole('button', { name: 'Clear all', exact: true }).click();
    await expect(page.locator('[data-reviewed-pricing-select]:checked')).toHaveCount(0);
    await expect(page.locator('[data-reviewed-pricing-counts]')).toHaveText('54 rows · 0 selected · 2 changed');
    expect(await snapshot()).toEqual(edited);
    await page.getByRole('button', { name: 'Select changed', exact: true }).click();
    await expect(page.locator('[data-reviewed-pricing-select]:checked')).toHaveCount(2);
    await expect(page.locator('[data-reviewed-pricing-counts]')).toHaveText('54 rows · 2 selected · 2 changed');
    expect(await snapshot()).toEqual(edited);
    expect(await page.evaluate(() => (window as any).__reviewedAdmin.rpcCalls.filter((c: any) => /preview|apply/.test(c.name)))).toEqual([]);
  });

  for (const selection of ['upper', 'ground', 'both', 'multiple upper']) {
    test(`Admin changed-only ${selection} makes one HTTP Preview and one render, never Apply`, async ({ page }) => {
      await installAdminHarness(page, true);
      let networkCalls = 0;
      let wirePayload: any;
      await page.route('http://127.0.0.1:4317/rest/v1/rpc/hotel_v2_admin_preview_seven_arches_reviewed_pricing', async (route) => {
        if (route.request().method() === 'OPTIONS') {
          await route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' } });
          return;
        }
        networkCalls += 1;
        wirePayload = route.request().postDataJSON();
        const data = await page.evaluate(() => (window as any).__reviewedAdmin.httpResponse);
        await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(data) });
      });
      await page.evaluate(() => { (window as any).__reviewedAdmin.httpTransport = true; });
      await page.locator('[data-start-reviewed-pricing]').click();
      await page.getByRole('button', { name: 'Select all', exact: true }).click();
      const keys = selection === 'both' ? ['upper', 'ground'] : selection === 'multiple upper' ? ['upper', 'upper'] : [selection];
      for (const [i, key] of keys.entries()) {
        const row = page.locator(`[data-reviewed-pricing-tier][data-room-key="${key}"]`).nth(selection === 'multiple upper' ? i : 0);
        if (selection !== 'multiple upper') expect(Number(await row.getAttribute('data-before-price'))).toBe(100);
        await row.locator('[data-reviewed-pricing-price]').fill(String(Number(await row.getAttribute('data-before-price')) + 1));
      }
      await page.locator('#sevenArchesReviewedPricingAdminForm [name="reason"]').fill('Test');
      await page.locator('#sevenArchesReviewedPricingAdminForm').evaluate((form) => {
        (window as any).__realSubmits = 0;
        form.addEventListener('submit', () => { (window as any).__realSubmits += 1; }, true);
      });
      await page.getByRole('button', { name: 'Build server Review', exact: true }).click();
      await expect(page.locator('.hotel-reviewed-pricing-impact')).toHaveCount(1);
      await expect(page.locator('.hotel-reviewed-pricing-impact')).toBeVisible();
      expect(networkCalls).toBe(1);
      expect(wirePayload.p_request.items).toHaveLength(keys.length);
      expect(wirePayload.p_request.items.map((entry: any) => entry.pricing_schedule_id).sort()).toEqual(
        keys.map((key) => key === 'upper' ? UPPER_SCHEDULE : GROUND_SCHEDULE).sort());
      for (const entry of wirePayload.p_request.items) {
        expect(entry.requested_price).toBe(entry.before_price + 1);
        expect(entry.room_rate_id).toBe(entry.pricing_schedule_id === UPPER_SCHEDULE ? UPPER_RATE : GROUND_RATE);
      }
      const proof = await page.evaluate(() => ({ store: (window as any).__reviewedAdmin, submits: (window as any).__realSubmits }));
      expect(proof.submits).toBe(1);
      expect(proof.store.rpcCalls.filter((c: any) => c.name.includes('preview'))).toHaveLength(1);
      expect(proof.store.rpcCalls.filter((c: any) => /apply|submit/.test(c.name))).toHaveLength(0);
      expect(proof.store.genericCalls).toBe(0);
    });
  }

  test('Admin zero selection and invalid reason/price stay local with accessible explanations', async ({ page }) => {
    await installAdminHarness(page, true);
    await page.locator('[data-start-reviewed-pricing]').click();
    const reason = page.locator('#sevenArchesReviewedPricingAdminForm [name="reason"]');
    const feedback = page.locator('[data-reviewed-pricing-feedback]');
    const button = page.getByRole('button', { name: 'Build server Review', exact: true });
    await reason.fill('Test'); await expect(button).toBeDisabled();
    await expect(feedback).toHaveText('Select at least one price.');
    const row = page.locator('[data-reviewed-pricing-tier]').first();
    await row.locator('[data-reviewed-pricing-select]').check();
    await row.locator('[data-reviewed-pricing-price]').fill('101');
    for (const value of ['', 'ab', '   ', 'Line\nbreak']) {
      await reason.fill(value); await expect(button).toBeDisabled();
      await expect(feedback).toHaveText('Enter a reason of 3–500 characters on one line.');
    }
    await reason.fill('Test');
    for (const value of ['', '9', '100.001', '10000000000']) {
      await row.locator('[data-reviewed-pricing-price]').fill(value); await expect(button).toBeDisabled();
      await expect(feedback).toContainText('Enter valid selected prices');
    }
    await row.locator('[data-reviewed-pricing-price]').fill(String(Number(await row.getAttribute('data-before-price')) + 1));
    await expect(button).toBeEnabled();
    await expect(button).toHaveAttribute('aria-describedby', 'sevenArchesReviewedPricingEditorFeedback');
    expect(await page.evaluate(() => (window as any).__reviewedAdmin.rpcCalls.filter((c: any) => /preview|apply/.test(c.name)))).toEqual([]);
  });

  for (const [language, message, selectAll] of [
    ['pl', 'Zmień co najmniej jedną zaznaczoną cenę przed przygotowaniem Review.', 'Zaznacz wszystkie'],
    ['he', 'יש לשנות לפחות מחיר נבחר אחד לפני הכנת הבדיקה.', 'בחר הכול'],
  ]) {
    test(`Admin inline no-op and bulk controls are localized in ${language}`, async ({ page }) => {
      await installAdminHarness(page, true);
      await page.evaluate((lang) => { document.documentElement.lang = lang; }, language);
      await page.locator('[data-start-reviewed-pricing]').click();
      await page.locator('#sevenArchesReviewedPricingAdminForm [name="reason"]').fill('Test');
      await page.getByRole('button', { name: selectAll, exact: true }).click();
      await expect(page.locator('button[form="sevenArchesReviewedPricingAdminForm"]')).toBeDisabled();
      await expect(page.locator('[data-reviewed-pricing-feedback]')).toHaveText(message);
    });
  }
  test('functional completion Admin Build uses real parser/repository once despite repeated submit, without Apply', async ({ page }) => {
    await installAdminHarness(page, true);
    await page.locator('[data-start-reviewed-pricing]').click();
    const row = page.locator('[data-reviewed-pricing-tier][data-room-key="upper"]').first();
    await row.locator('[data-reviewed-pricing-select]').check();
    const before = Number(await row.getAttribute('data-before-price'));
    await row.locator('[data-reviewed-pricing-price]').fill(String(before + 5));
    await page.locator('#sevenArchesReviewedPricingAdminForm [name="reason"]').fill('Reviewed independent Upper change');
    await page.evaluate(() => { (window as any).__reviewedAdmin.deferBuild = true; });
    await page.locator('#sevenArchesReviewedPricingAdminForm').evaluate((form: HTMLFormElement) => {
      form.requestSubmit(); form.requestSubmit();
    });
    const calls = await page.evaluate(() => (window as any).__reviewedAdmin.rpcCalls.filter((c: any) => c.name.includes('preview')));
    expect(calls).toHaveLength(1);
    expect(calls[0].name).toBe('hotel_v2_admin_preview_seven_arches_reviewed_pricing');
    expect(calls[0].payload).toEqual({ p_request: {
      contract_version: 'hotels_v2_seven_arches_reviewed_pricing_admin_request_v1',
      hotel_id: HOTEL, action: 'accept', reason: 'Reviewed independent Upper change',
      items: [expect.objectContaining({ hotel_id: HOTEL, room_type_id: UPPER_ROOM,
        room_rate_id: UPPER_RATE, pricing_schedule_id: UPPER_SCHEDULE,
        before_price: before, requested_price: before + 5, currency: 'EUR' })],
    } });
    await page.evaluate(() => (window as any).__reviewedAdmin.releaseBuild());
    expect(await page.evaluate(() => (window as any).__reviewedAdmin.toasts)).toEqual([]);
    await expect(page.locator('.hotel-reviewed-pricing-impact')).toBeVisible();
    const state = await page.evaluate(() => (window as any).__reviewedAdmin);
    expect(state.rpcCalls.filter((c: any) => /apply|submit/.test(c.name))).toHaveLength(0);
    expect(state.genericCalls).toBe(0);
  });

  for (const failure of ['transport', 401, 403, 500]) {
    test(`functional completion Admin Build ${failure} fails closed without retries`, async ({ page }) => {
      await installAdminHarness(page, true);
      await page.locator('[data-start-reviewed-pricing]').click();
      const row = page.locator('[data-reviewed-pricing-tier]').first();
      await row.locator('[data-reviewed-pricing-select]').check();
      await row.locator('[data-reviewed-pricing-price]').fill(String(Number(await row.getAttribute('data-before-price')) + 5));
      await page.locator('#sevenArchesReviewedPricingAdminForm [name="reason"]').fill('Reviewed local failure path');
      await page.evaluate((value) => { (window as any).__reviewedAdmin.buildFailure = value; }, failure);
      await page.getByRole('button', { name: 'Build server Review', exact: true }).click();
      await expect.poll(() => page.evaluate(() => (window as any).__reviewedAdmin.toasts.length)).toBeGreaterThan(0);
      const store = await page.evaluate(() => (window as any).__reviewedAdmin);
      expect(store.rpcCalls.filter((c: any) => c.name.includes('preview'))).toHaveLength(1);
      expect(store.rpcCalls.filter((c: any) => /apply|submit/.test(c.name))).toHaveLength(0);
      expect(store.genericCalls).toBe(0);
      expect(store.toasts.map((t: any) => t.message).join(' ')).not.toContain('private-response-marker');
      await expect(page.locator('[data-apply-reviewed-pricing]')).toHaveCount(0);
      await expect(page.locator('[data-reviewed-pricing-feedback]')).toBeVisible();
      await expect(page.locator('[data-reviewed-pricing-feedback]')).toHaveText(store.toasts.at(-1).message);
      await expect(page.locator('[data-reviewed-pricing-feedback]')).toContainText(failure === 'transport'
        ? 'Check the request status' : 'The server rejected this Review');
      const build = page.getByRole('button', { name: 'Build server Review', exact: true });
      await expect(build).toBeEnabled();
      // A distinct explicit user action in a local fixture, not an automatic
      // retry. This proves the terminal failure released the per-form guard.
      await page.evaluate(() => { (window as any).__reviewedAdmin.buildFailure = null; });
      await build.click();
      await expect(page.locator('.hotel-reviewed-pricing-impact')).toHaveCount(1);
      const after = await page.evaluate(() => (window as any).__reviewedAdmin);
      expect(after.rpcCalls.filter((c: any) => c.name.includes('preview'))).toHaveLength(2);
      expect(after.rpcCalls.filter((c: any) => /apply|submit/.test(c.name))).toHaveLength(0);
    });
  }

  test('114490 production-shaped converted Pricing loads 54 tiers through the real validator without mutations', async ({ page }) => {
    await installAdminHarness(page, true, true);
    await expect(page.getByText('Pricing control unavailable', { exact: true })).toHaveCount(0);
    await expect(page.getByText('The pricing control legacy-safety snapshot is invalid.', { exact: true })).toHaveCount(0);
    await expect(page.locator('#hotelPricingProducts .hotel-pricing-product-grid > article')).toHaveCount(2);
    await expect(page.locator('#hotelPricingProducts')).toContainText('upper · 27 tiers');
    await expect(page.locator('#hotelPricingProducts')).toContainText('ground · 27 tiers');
    // The converted property uses the exact 114493 successor, not the retired writer.
    await expect(page.locator('[data-start-reviewed-pricing]')).toBeVisible();
    await expect(page.locator('.hotel-pricing-safety-banner')).toContainText('Rooms V2 prices are authoritative');
    await expect(page.locator('.hotel-pricing-safety-banner')).not.toContainText('inert');
    await expect(page.locator('#hotelPricingSchedules')).toContainText('Current linked Room prices');
    await expect(page.locator('#hotelPricingActivityDetails')).not.toHaveAttribute('open', '');
    await expect(page.getByText('Reviewed live pricing could not be loaded.',{exact:false})).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).HotelsV2Workspace.state.pricingControl.pricing_schedules.map((s: any) => s.tiers.length))).toEqual([27, 27]);
    await page.locator('#dh-jump').selectOption('overview');
    await expect(page.locator('[data-published-runtime] .hotel-workspace-status')).toHaveText('LIVE');
    const calls = await page.evaluate(() => (window as any).__reviewedAdmin.rpcCalls.map((c: any) => c.name));
    expect(calls.filter((name: string) => name === 'hotel_v2_admin_get_pricing_control_114490')).toHaveLength(1);
    expect(calls.filter((name: string) => name === 'hotel_v2_admin_get_seven_arches_reviewed_pricing_114493')).toHaveLength(1);
    expect(calls.filter((name: string) => name === 'hotel_v2_admin_get_seven_arches_reviewed_pricing')).toHaveLength(0);
    expect(calls.filter((name: string) => /preview|apply|submit/.test(name))).toEqual([]);
    expect(await page.evaluate(() => (window as any).__reviewedAdmin.genericCalls)).toBe(0);
  });

  test('published Admin history renders actual records and refreshes the secure contract without writes', async ({ page }) => {
    await installAdminHarness(page, true, true);
    await page.addScriptTag({ path: path.join(process.cwd(), 'js/hotels-v2-workspace-help.js') });
    await page.evaluate(async (hotelId) => {
      const root = window as any;
      const store = root.__reviewedAdmin;
      const old = root.getSupabase;
      root.getSupabase = () => ({rpc:async(name:string,args:any)=>{
        if(name==='hotel_v2_admin_preview_cancellation_v1') {
          store.rpcCalls.push({name,payload:args});
          return {error:null,data:{
            contract_version:'hotel_cancel_v1',hotel_id:hotelId,order_id:'22222222-2222-4222-8222-222222222222',booking_id:'11111111-1111-4111-8111-111111111111',
            mode:'A',status:'confirmed',arrival_date:'2099-01-01',departure_date:'2099-01-03',currency:'EUR',gross:200,original_online_due:30,
            can_cancel:false,blockers:['gate_off'],fingerprint:'a'.repeat(64),allocations:1,room_nights:2,finance_status:'review_required',contact_status:'review_required',
          }};
        }
        if(name!=='hotel_v2_admin_get_bookings_payments_v1') return old().rpc(name,args);
        store.rpcCalls.push({name,payload:args});
        return {error:null,data:{
          contract_version:'hotels_v2_workspace_bookings_payments_presentation_v1',scope:'admin',hotel_id:hotelId,generated_at:'2026-12-08T23:42:12.000Z',
          capabilities:{bookings_visible:true,payments_visible:true,full_booking_management:true,full_payment_management:true},
          summary:{total_bookings:1,upcoming_bookings:0,current_recent_bookings:0},
          bookings:[{booking_id:'11111111-1111-4111-8111-111111111111',reference:'22222222-2222-4222-8222-222222222222',status:'confirmed',arrival_date:'2099-01-01',departure_date:'2099-01-03',guest_count:2,allocation:[],customer_total:200,currency:'EUR',payment:{state:'recorded_online_payment',paid:30,remaining:null,cypruseye_commission:null,partner_net:null,currency:'EUR'}}],
        }};
      }});
      root.HotelsV2WorkspaceRepository.getBookingsPaymentsPresentation=store.realRepository.getBookingsPaymentsPresentation;
      root.HotelsV2WorkspaceRepository.previewCancellationV1=store.realRepository.previewCancellationV1;
      await root.HotelsV2Workspace.openWorkspace(hotelId,{tab:'bookings'});
    }, HOTEL);
    await expect(page.locator('.hotel-workspace-booking-card')).toHaveCount(1);
    await expect(page.locator('.hotel-workspace-booking-card')).toContainText('22222222-2222-4222-8222-222222222222');
    await page.locator('[data-review-booking-cancellation]').click();
    await expect(page.locator('[data-cancel-v1-ref]')).toHaveValue('11111111-1111-4111-8111-111111111111');
    await expect(page.locator('[data-cancel-v1-feedback]')).toContainText('Not eligible for cancellation');
    await expect(page.locator('[data-cancel-v1-apply]')).toBeDisabled();
    await page.locator('#dh-jump').selectOption('payments');
    await expect(page.locator('.hotel-workspace-booking-card')).toContainText('Recorded online amount');
    await expect(page.locator('.hotel-workspace-booking-card')).toContainText('30.00');
    await page.locator('[data-refresh-published-history]').click();
    await expect(page.locator('[data-refresh-published-history]')).toBeEnabled();
    const calls = await page.evaluate(()=> (window as any).__reviewedAdmin.rpcCalls.map((c:any)=>c.name));
    expect(calls.filter((name:string)=>name==='hotel_v2_admin_get_bookings_payments_v1')).toHaveLength(2);
    expect(calls.filter((name:string)=>name==='hotel_v2_admin_preview_cancellation_v1')).toHaveLength(1);
    expect(calls.filter((name:string)=>name==='hotel_v2_admin_cancel_confirmed_v1')).toHaveLength(0);
    expect(calls.filter((name:string)=>/apply|submit/.test(name))).toEqual([]);
  });

  test('114415 real repository/parser retains independent topology and immutable activation before any Preview', async ({ page }) => {
    await installAdminHarness(page, true);
    const activation = page.locator('[data-seven-arches-pricing-activation]');
    await expect(activation).toContainText('ACTIVE');
    await expect(activation).toContainText('Activation is immutable');
    await expect(activation).toContainText('Independent Room schedules are active');
    await expect(activation).not.toContainText('Customer-price authority remains the reviewed 27-tier shared');
    await expect(page.locator('[data-open-seven-arches-pricing-activation]')).toHaveCount(0);
    await expect(page.locator('[data-review-seven-kamares-pricing]')).toHaveCount(0);
    await expect(page.locator('[data-seven-kamares-pricing-promotion-card]')).toContainText('ACTIVATED');
    await expect(page.getByText('Pricing control unavailable', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Legacy pricing Review unavailable', { exact: true })).toHaveCount(0);
    await expect(page.locator('.hotel-pricing-safety-banner')).toContainText('PUBLIC FLAGS OFF · EXTERNAL SYNC ON');
    await expect(page.locator('[data-add-pricing-plan]')).toHaveCount(0);
    await page.locator('[data-start-reviewed-pricing]').click();
    await expect(page.locator('#sevenArchesReviewedPricingAdminForm')).toBeVisible();
    await expect(page.locator('[data-reviewed-pricing-tier]')).toHaveCount(54);
    await expect(page.locator('[data-reviewed-pricing-tier][data-room-key="upper"]')).toHaveCount(27);
    await expect(page.locator('[data-reviewed-pricing-tier][data-room-key="ground"]')).toHaveCount(27);
    await expect(page.locator('[data-reviewed-pricing-room="upper"] table')).toHaveCount(1);
    await expect(page.locator('[data-reviewed-pricing-room="ground"] table')).toHaveCount(1);
    await page.locator('[data-reviewed-room-select="upper"]').click();
    await expect(page.locator('[data-room-key="upper"] [data-reviewed-pricing-select]:checked')).toHaveCount(27);
    await expect(page.locator('[data-room-key="ground"] [data-reviewed-pricing-select]:checked')).toHaveCount(0);
    await page.locator('[data-reviewed-room-clear="upper"]').click();
    await expect(page.locator('[data-reviewed-pricing-select]:checked')).toHaveCount(0);
    const calls = await page.evaluate(() => (window as any).__reviewedAdmin.rpcCalls.map((c: any) => c.name));
    expect(calls.filter((name: string) => name === 'hotel_v2_admin_get_pricing_control_114490')).toHaveLength(1);
    expect(calls.filter((name: string) => /preview|apply|submit|promotion/.test(name))).toHaveLength(0);
    expect(await page.evaluate(() => (window as any).__reviewedAdmin.genericCalls)).toBe(0);
  });

  test('keeps ready activation independent at the 114405 boundary and builds exactly one fresh Review', async ({ page }) => {
    await installAdminHarness(page);
    const initialSnapshot = readyActivationSnapshot('c'.repeat(64));
    const freshSnapshot = readyActivationSnapshot('d'.repeat(64));
    await page.evaluate(async ({ hotelId, initial, fresh, reviewId, fingerprint }) => {
      const root = window as any;
      const clone = (value: any) => JSON.parse(JSON.stringify(value));
      const store = root.__reviewedAdmin;
      store.activationGets = 0;
      store.activationPreviews = [];
      store.activationApplies = [];
      store.legacyPromotionGets = 0;
      root.HotelsV2WorkspaceRepository.getPricingControl = async () => clone(store.pricing);
      root.HotelsV2WorkspaceRepository.getLegacyPricingPromotionPreview = async () => {
        store.legacyPromotionGets += 1;
        throw new Error('The historical H3.1P preparation must not be rerun after exact activation evidence exists.');
      };
      root.HotelsV2WorkspaceRepository.getSevenArchesReviewedPricing = async () => {
        const error: any = new Error('Load reviewed 7 Arches pricing control: exact future function absent');
        error.classification = 'FUTURE_STAGE_NOT_INSTALLED';
        throw error;
      };
      root.HotelsV2WorkspaceRepository.getSevenArchesPricingActivation = async () => {
        store.activationGets += 1;
        return clone(store.activationGets === 1 ? initial : fresh);
      };
      root.HotelsV2WorkspaceRepository.previewSevenArchesPricingActivation = async (draft: any, snapshot: any) => {
        store.activationPreviews.push({ draft: clone(draft), snapshot: clone(snapshot) });
        const before = {
          rate_plan: snapshot.rate_plan, room_rates: snapshot.room_rates,
          shared_schedule: snapshot.shared_schedule, preview_schedule: snapshot.preview_schedule,
        };
        const after = {
          rate_plan: {
            id: snapshot.rate_plan.id, name_i18n: draft.rate_plan_name_i18n,
            description_i18n: draft.rate_plan_description_i18n, is_active: true,
          },
          room_rates: [
            { id: snapshot.room_rates[0].id, base_nightly_rate: draft.upper_base_nightly_rate, is_active: true },
            { id: snapshot.room_rates[1].id, base_nightly_rate: draft.ground_base_nightly_rate, is_active: true },
          ],
          shared_schedule: { id: snapshot.shared_schedule.id, name_i18n: draft.schedule_name_i18n, is_active: true },
          preview_schedule: snapshot.preview_schedule,
        };
        return {
          contract_version: 'hotels_v2_seven_arches_pricing_activation_preview_v1',
          hotel_id: hotelId, changed: true, blocking_reasons: [],
          impact: {
            entity: 'pricing_activation', action: 'activate', id: hotelId, changed: true,
            fields: ['base_nightly_rates', 'is_active', 'rate_plan_description_i18n', 'rate_plan_name_i18n', 'schedule_name_i18n'],
            before, after,
            affected_room_type_ids: [snapshot.room_rates[1].room_type_id, snapshot.room_rates[0].room_type_id],
            affected_room_rate_ids: [snapshot.room_rates[1].id, snapshot.room_rates[0].id],
            from: null, to: null,
          },
          reviewed_plan: { review_id: reviewId, plan_fingerprint: fingerprint },
        };
      };
      root.HotelsV2WorkspaceRepository.applySevenArchesPricingActivation = async (...args: any[]) => {
        store.activationApplies.push(clone(args));
        throw new Error('Apply must remain behind separate explicit confirmation');
      };
      await root.HotelsV2Workspace.openWorkspace(hotelId, { tab: 'pricing' });
    }, { hotelId: HOTEL, initial: initialSnapshot, fresh: freshSnapshot, reviewId: REVIEW, fingerprint: HASH });

    const activationCard = page.locator('[data-seven-arches-pricing-activation]');
    await expect(activationCard).toBeVisible();
    await expect(activationCard).toContainText('Ready for one explicit activation Review');
    await expect(page.locator('.hotel-reviewed-pricing-control')).toContainText(
      'Independent reviewed Room pricing becomes available after the 114415 stage.',
    );
    await expect(page.getByText('PUBLIC FLAGS OFF · EXTERNAL SYNC ON', { exact: true })).toBeVisible();
    await expect(page.getByText('FLAGS DRIFT', { exact: true })).toHaveCount(0);
    await expect(page.locator('[data-seven-kamares-pricing-promotion-card]')).toContainText('REVIEWED');
    await expect(page.locator('[data-seven-kamares-pricing-promotion-card]')).toContainText(
      'The completed 70/0 H3.1P Review is pinned by the exact activation snapshot.',
    );
    await expect(page.locator('[data-review-seven-kamares-pricing]')).toHaveCount(0);
    await expect(page.locator('[data-open-seven-arches-pricing-activation]')).toBeVisible();
    await expect(page.locator('[data-add-pricing-plan], [data-add-pricing-schedule]')).toHaveCount(0);

    await page.locator('[data-open-seven-arches-pricing-activation]').click();
    const form = page.locator('#sevenArchesPricingActivationForm');
    await form.locator('[name="upper_base_nightly_rate"]').fill('100.00');
    await form.locator('[name="ground_base_nightly_rate"]').fill('100.00');
    await form.locator('[name="rate_plan_name_pl"]').fill('Standard');
    await form.locator('[name="rate_plan_name_en"]').fill('Standard');
    await form.locator('[name="rate_plan_name_he"]').fill('סטנדרטי');
    await form.locator('[name="rate_plan_description_pl"]').fill('Standard');
    await form.locator('[name="rate_plan_description_en"]').fill('Standard');
    await form.locator('[name="rate_plan_description_he"]').fill('Standard');
    await form.locator('[name="schedule_name_pl"]').fill('Wspólny cennik apartamentu');
    await form.locator('[name="schedule_name_en"]').fill('Shared apartment pricing');
    await form.locator('[name="schedule_name_he"]').fill('תמחור דירה משותף');
    await form.locator('[name="reason"]').fill(
      'Reviewed activation using the existing authoritative minimum-stay price as the equal initial base rate for both apartments.',
    );
    await form.evaluate((element: HTMLFormElement) => element.requestSubmit());
    await expect.poll(() => page.evaluate(
      () => (window as any).__reviewedAdmin.activationPreviews.length,
    )).toBe(1);
    await expect(page.getByText('Review 7 Arches pricing activation', { exact: true })).toBeVisible();
    const confirm = page.locator('[data-hotel-review-confirm]');
    await expect(confirm).toBeVisible();

    const store = await page.evaluate(() => (window as any).__reviewedAdmin);
    expect(store.activationGets).toBe(2);
    expect(store.activationPreviews).toHaveLength(1);
    expect(store.activationPreviews[0].draft).toMatchObject({
      snapshot_token: 'd'.repeat(64),
      upper_base_nightly_rate: 100,
      ground_base_nightly_rate: 100,
    });
    expect(store.activationPreviews[0].draft.snapshot_token).not.toBe('c'.repeat(64));
    expect(store.activationPreviews[0].snapshot.snapshot_token).toBe('d'.repeat(64));
    expect(store.activationApplies).toHaveLength(0);
    expect(store.genericCalls).toBe(0);
    expect(store.legacyPromotionGets).toBe(0);
  });

  test('Partner changes one Upper tier through dedicated Preview and Submit only', async ({ page }) => {
    await installPartnerHarness(page);
    await page.locator('[data-phw-section="rates_pricing"]:visible').first().click();
    const upper = page.locator('[data-phw-reviewed-room="upper"] [data-phw-reviewed-tier]').first();
    const ground = page.locator('[data-phw-reviewed-room="ground"] [data-phw-reviewed-tier]').first();
    const upperBefore = Number(await upper.getAttribute('data-before-price'));
    const groundBefore = await ground.inputValue();
    await upper.fill(String(upperBefore + 10));
    await page.locator('[data-phw-pricing-room="ground"]').click();
    await expect(ground).toHaveValue(groundBefore);
    await page.locator('[data-phw-pricing-room="upper"]').click();
    await expect(upper).toHaveValue(String(upperBefore + 10));
    await page.locator('[data-phw-seven-arches-pricing] [name="reason"]').fill('Partner requests one Upper tier change');
    await page.locator('[data-phw-seven-arches-pricing]').evaluate((form: HTMLFormElement) => form.requestSubmit());

    const review = page.locator('#partnerHotelWorkspaceReview');
    await expect(review).toBeVisible();
    await expect(review).toContainText('CyprusEye');
    await expect(review).toContainText('10.00');
    await page.locator('[data-phw-review-save]').click();
    await expect(page.locator('[data-phw-reviewed-pricing-status]')).toContainText('pending admin review', { ignoreCase: true });
    expect(await ground.inputValue()).toBe(groundBefore);

    const calls = await page.evaluate(() => (window as any).__reviewedPartner);
    const preview = calls.calls.find((entry: any) => entry.name === 'preview');
    expect(preview.draft.items).toHaveLength(1);
    expect(preview.draft.items[0]).toMatchObject({
      room_type_id: UPPER_ROOM, room_rate_id: UPPER_RATE,
      pricing_schedule_id: UPPER_SCHEDULE, requested_price: upperBefore + 10,
    });
    expect(calls.calls.filter((entry: any) => entry.name === 'submit')).toHaveLength(1);
    expect(calls.genericCalls).toBe(0);
  });

  for (const width of [1440, 1024, 768, 390]) {
    for (const language of ['en', 'pl', 'he']) {
      test(`Partner redesign independent 27/27 matrix ${language} ${width}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 950 });
        await installPartnerHarness(page, { language });
        await page.locator('[data-phw-section="rates_pricing"]:visible').first().click();
        for (const room of ['upper', 'ground']) {
          await page.locator(`[data-phw-pricing-room="${room}"]`).click();
          const matrix = page.locator(`[data-phw-reviewed-room="${room}"]`);
          await expect(matrix).toBeVisible();
          await expect(matrix.locator('[data-phw-reviewed-tier]')).toHaveCount(27);
          await expect(matrix.locator('tbody tr')).toHaveCount(9);
          if (width <= 820) {
            await expect(matrix.locator('[data-phw-reviewed-tier]:visible')).toHaveCount(9);
            await matrix.locator('[data-phw-guest-filter]').selectOption('4');
            await expect(matrix.locator('[data-phw-reviewed-tier]:visible')).toHaveCount(9);
            await expect(matrix.locator('[data-phw-reviewed-tier]:visible').first()).toHaveAttribute('aria-label', /4/);
          }
        }
        const ids = await page.locator('[data-phw-reviewed-tier]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-tier-id')));
        await page.locator('[data-phw-pricing-room="upper"]').click();
        expect(new Set(ids).size).toBe(54);
        await expect(page.locator('[data-phw-commission-policy]')).toContainText('10');
        await expect(page.locator('[data-phw-commission-policy]')).not.toContainText('%');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        await page.screenshot({ path: testInfo.outputPath(`pricing-${language}-${width}.png`), fullPage: true });
        const store = await page.evaluate(() => (window as any).__reviewedPartner);
        expect(store.calls.filter((entry: any) => ['preview', 'submit'].includes(entry.name))).toHaveLength(0);
        expect(store.genericCalls).toBe(0);
      });
    }
  }

  test('keeps Partner pricing unavailable and unrelated workspace sections usable at the 114405 boundary', async ({ page }) => {
    await installPartnerHarness(page, { boundary114405: true });
    await page.locator('[data-phw-section="rates_pricing"]:visible').first().click();

    const panel = page.locator('[data-phw-panel="rates_pricing"]');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Exact reviewed pricing control is unavailable. No proposal can be prepared.');
    await expect(page.locator('[data-phw-lifecycle]')).toContainText(
      'Exact reviewed pricing control is unavailable. No proposal can be prepared.',
    );
    await expect(page.locator('[data-phw-seven-arches-pricing], [data-phw-pricing]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /preview proposal|submit for admin review/i })).toHaveCount(0);

    await page.locator('[data-phw-section="overview"]:visible').first().click();
    await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
    await expect(page.locator('#partnerHotelWorkspaceTitle')).toContainText('7 Arches Hotel');

    const store = await page.evaluate(() => (window as any).__reviewedPartner);
    expect(store.stageClassification).toBe('FUTURE_STAGE_NOT_INSTALLED');
    expect(store.calls.filter((entry: any) => entry.name === 'control')).toHaveLength(0);
    expect(store.calls.filter((entry: any) => ['preview', 'submit'].includes(entry.name))).toHaveLength(0);
    expect(store.genericCalls).toBe(0);
  });

  for (const failure of ['PGRST202', '42501', 'HTTP500', 'TRANSPORT']) {
    test(`Partner 114493 optional pricing failure ${failure} stays read-only without raw errors or retries`, async ({ page }) => {
      const workspace = JSON.parse(readFileSync('tests/integration/fixtures/hotels-v2-114492-synthetic-workspace.json', 'utf8'));
      const pricingRpc = 'hotel_v2_partner_get_seven_arches_reviewed_pricing_114493';
      await page.clock.setFixedTime(new Date(`${workspace.availability.from}T12:00:00Z`));
      await page.setContent('<!doctype html><html lang="en"><div id="partnerPortalView"></div><section id="partnerHotelWorkspaceView" hidden></section><dialog id="partnerHotelWorkspaceReview"></dialog></html>');
      await page.evaluate(({ workspace, code, pricingRpc }) => {
        const root = window as any;
        root.__optionalRpcCalls = [];
        root.getSupabase = () => ({ rpc: async (name: string, args: Record<string, unknown>) => {
          root.__optionalRpcCalls.push({ name, args });
          if (name === 'hotel_v2_partner_get_workspace_114493') return { data: structuredClone(workspace), error: null };
          if (name === pricingRpc) {
            if (code === 'TRANSPORT') throw new Error('fetch failed private-response-marker');
            return { data: null, status: code === 'PGRST202' ? 404 : code === '42501' ? 403 : 500,
              error: { code, message: 'pricing control failed private-response-marker' } };
          }
          return { error: { code: 'PGRST202', message: 'optional read unavailable' } };
        } });
      }, { workspace, code: failure, pricingRpc });
      for (const file of ['admin/hotels-v2-workspace-core.js', 'js/hotels-v2-partner-workspace-core.js',
        'js/hotels-v2-partner-workspace-repository.js', 'js/hotels-v2-workspace-help.js', 'js/hotels-v2-partner-workspace.js']) {
        await page.addScriptTag({ path: path.join(process.cwd(), file) });
      }
      await page.evaluate(async (dto) => {
        await (window as any).HotelsV2PartnerWorkspace.open({ partnerId: dto.partner.id,
          assignment: { assignment_id: dto.assignment.id, hotel_id: dto.hotel_id } });
      }, workspace);
      await page.locator('[data-phw-section="rates_pricing"]:visible').first().click();
      const panel = page.locator('[data-phw-panel="rates_pricing"]');
      await expect(panel).toContainText('Exact reviewed pricing control is unavailable. No proposal can be prepared.');
      await expect(panel.locator('input:enabled, [data-phw-seven-arches-pricing]')).toHaveCount(0);
      await expect(panel.locator('input:disabled')).toHaveCount(54);
      await expect(page.locator('#partnerHotelWorkspaceView')).not.toContainText('private-response-marker');
      expect(await panel.innerText()).not.toMatch(/PGRST202|404|schema cache/);
      await page.locator('[data-phw-section="overview"]:visible').first().click();
      await expect(page.locator('[data-phw-panel="overview"]')).toBeVisible();
      const calls = await page.evaluate(() => (window as any).__optionalRpcCalls as { name: string; args: unknown }[]);
      expect(calls.filter(call => call.name === pricingRpc)).toEqual([
        { name: pricingRpc, args: { p_partner_id: workspace.partner.id, p_hotel_id: workspace.hotel_id } },
      ]);
      expect(calls.filter(call => /preview|apply|submit/.test(call.name))).toEqual([]);
    });
  }

  test('Admin reviews a Partner proposal and an explicit two-Room plan through the same planner', async ({ page }) => {
    await installAdminHarness(page);
    const panel = page.locator('.hotel-reviewed-pricing-control');
    await expect(panel).toContainText('Pending proposals');
    await expect(panel).toContainText('€10.00');
    await expect(page.getByText('The generic ADMIN-C pricing editor remains read-only', { exact: true })).toBeVisible();

    await page.locator('[data-reviewed-pricing-action="accept"]').click();
    await page.locator('#sevenArchesReviewedPricingReasonForm [name="reason"]').fill('Admin accepts exact server impact');
    await page.locator('#sevenArchesReviewedPricingReasonForm').evaluate((form: HTMLFormElement) => form.requestSubmit());
    await expect(page.locator('.hotel-reviewed-pricing-impact')).toContainText('Partner net');
    await expect(page.locator('.hotel-reviewed-pricing-impact')).toContainText('€10.00');
    await page.locator('[data-apply-reviewed-pricing]').click();
    await expect(page.locator('.hotel-reviewed-pricing-control')).toContainText('No Partner or Admin pricing proposal');

    await page.locator('[data-start-reviewed-pricing]').click();
    const upperRow = page.locator('[data-reviewed-pricing-tier][data-room-key="upper"]').first();
    const groundRow = page.locator('[data-reviewed-pricing-tier][data-room-key="ground"]').first();
    await upperRow.locator('[data-reviewed-pricing-select]').check();
    await groundRow.locator('[data-reviewed-pricing-select]').check();
    const upperCurrent = Number(await upperRow.getAttribute('data-before-price'));
    const groundCurrent = Number(await groundRow.getAttribute('data-before-price'));
    await upperRow.locator('[data-reviewed-pricing-price]').fill(String(upperCurrent + 5));
    await groundRow.locator('[data-reviewed-pricing-price]').fill(String(groundCurrent + 7));
    await page.locator('#sevenArchesReviewedPricingAdminForm [name="reason"]').fill('Admin changes one exact tier in both Rooms');
    await page.locator('#sevenArchesReviewedPricingAdminForm').evaluate((form: HTMLFormElement) => form.requestSubmit());
    await expect(page.locator('.hotel-reviewed-pricing-impact')).toContainText('Upper Room');
    await expect(page.locator('.hotel-reviewed-pricing-impact')).toContainText('Ground Room');
    await page.locator('[data-apply-reviewed-pricing]').click();

    const store = await page.evaluate(() => (window as any).__reviewedAdmin);
    expect(store.previews).toHaveLength(2);
    expect(store.previews[0]).toMatchObject({ proposal_id: PROPOSAL, action: 'accept' });
    expect(store.previews[1].proposal_id).toBeUndefined();
    expect(store.previews[1].items).toHaveLength(2);
    expect(store.previews[1].items).toEqual(expect.arrayContaining([
      expect.objectContaining({
        room_type_id: UPPER_ROOM, room_rate_id: UPPER_RATE,
        pricing_schedule_id: UPPER_SCHEDULE, requested_price: upperCurrent + 5,
      }),
      expect.objectContaining({
        room_type_id: GROUND_ROOM, room_rate_id: GROUND_RATE,
        pricing_schedule_id: GROUND_SCHEDULE, requested_price: groundCurrent + 7,
      }),
    ]));
    expect(store.applies).toHaveLength(2);
    expect(store.genericCalls).toBe(0);
  });

  test('Admin rejects a Partner proposal without pricing or receipt mutation', async ({ page }) => {
    await installAdminHarness(page);
    const before = await page.evaluate(() => (window as any).__reviewedAdmin.pricing);
    await page.locator('[data-reviewed-pricing-action="reject"]').click();
    await page.locator('#sevenArchesReviewedPricingReasonForm [name="reason"]')
      .fill('Admin rejects this exact Partner proposal');
    await page.locator('#sevenArchesReviewedPricingReasonForm')
      .evaluate((form: HTMLFormElement) => form.requestSubmit());
    await expect(page.locator('.hotel-workspace-modal')).toContainText('Rejection is terminal');
    await page.locator('[data-apply-reviewed-pricing]').click();
    await expect(page.locator('.hotel-reviewed-pricing-control'))
      .toContainText('No Partner or Admin pricing proposal');

    const store = await page.evaluate(() => (window as any).__reviewedAdmin);
    expect(store.previews).toHaveLength(1);
    expect(store.previews[0]).toMatchObject({ proposal_id: PROPOSAL, action: 'reject' });
    expect(store.applies).toHaveLength(1);
    expect(store.applies[0].plan).toMatchObject({ proposal_id: PROPOSAL, action: 'reject' });
    expect(store.genericCalls).toBe(0);
    expect(store.toasts.some((entry: any) => /rejected/i.test(entry.message))).toBe(true);
    expect(store.pricing).toEqual(before);
  });

  for (const decision of ['accept', 'reject']) test(`local Partner → Admin ${decision}: shared proposal, no active change before Apply`, async ({page,context}) => {
    await installPartnerHarness(page);
    await page.locator('[data-phw-section="rates_pricing"]:visible').first().click();
    const input=page.locator('[data-phw-reviewed-room="upper"] [data-phw-reviewed-tier]').first();
    const beforePrice=Number(await input.getAttribute('data-before-price'));
    await input.fill(String(beforePrice+9));
    await page.locator('[data-phw-seven-arches-pricing] [name="reason"]').fill('Synthetic cross-flow tier proposal');
    await page.locator('[data-phw-seven-arches-pricing]').evaluate((form:HTMLFormElement)=>form.requestSubmit());
    await page.locator('[data-phw-review-save]').click();
    await expect(page.locator('[data-phw-reviewed-pricing-status]')).toContainText('pending admin review',{ignoreCase:true});
    const partnerStore=await page.evaluate(()=>(window as any).__reviewedPartner);
    const draft=partnerStore.calls.find((c:any)=>c.name==='preview').draft;
    expect(partnerStore.control.current_items[0].current_price).toBe(beforePrice);
    const admin=await context.newPage();await installAdminHarness(admin);
    await admin.evaluate(({items,reason})=>{
      const s=(window as any).__reviewedAdmin;
      s.reviewed.proposals[0].items=items.map((item:any,i:number)=>({...item,item_index:i+1,room_key:'upper'}));
      s.reviewed.proposals[0].reason=reason;s.reviewed.proposals[0].item_count=items.length;
    },draft);
    const before=await admin.evaluate(()=>(window as any).__reviewedAdmin.pricing);
    await admin.locator(`[data-reviewed-pricing-action="${decision}"]`).click();
    await admin.locator('#sevenArchesReviewedPricingReasonForm [name="reason"]').fill('Synthetic Admin cross-flow decision');
    await admin.locator('#sevenArchesReviewedPricingReasonForm').evaluate((form:HTMLFormElement)=>form.requestSubmit());
    await expect(admin.locator('[data-apply-reviewed-pricing]')).toBeVisible();
    expect(await admin.evaluate(()=>(window as any).__reviewedAdmin.pricing)).toEqual(before);
    await admin.locator('[data-apply-reviewed-pricing]').click();
    await expect(admin.locator('.hotel-reviewed-pricing-control')).toContainText('No Partner or Admin pricing proposal');
    const after=await admin.evaluate(()=>(window as any).__reviewedAdmin);
    const tiers=after.pricing.pricing_schedules.flatMap((s:any)=>s.tiers);
    const beforeTiers=before.pricing_schedules.flatMap((s:any)=>s.tiers);
    expect(tiers).toHaveLength(54);
    expect(tiers.filter((tier:any,i:number)=>tier.nightly_rate!==beforeTiers[i].nightly_rate)).toHaveLength(decision==='accept'?1:0);
    expect(after.applies).toHaveLength(1);expect(after.previews).toHaveLength(1);expect(after.genericCalls).toBe(0);
    expect(partnerStore.calls.filter((c:any)=>c.name==='preview')).toHaveLength(1);
    expect(partnerStore.calls.filter((c:any)=>c.name==='submit')).toHaveLength(1);
    expect(partnerStore.genericCalls).toBe(0);await admin.close();
  });

  for (const surface of ['detail','listing','home'] as const) test('public Hotel form selects an exact Room, switches to bundle capacity, and coalesces booking submit: '+surface, async ({ page }) => {
    const hotel = {
      id: HOTEL, slug: 'seven-arches-hotel', title: { en: '7 Arches Hotel' },
      description: { en: 'Two exact independent apartments' }, city: 'Paphos',
      cover_image_url: '/assets/cyprus_logo-128.png', photos: [], pricing_model: 'per_person_per_night',
      pricing_tiers: { rules: [{ persons: 2, price_per_night: 100, min_nights: 2 }] },
      max_persons: 8, is_published: true, sort_order: 1,
      created_at: '2026-08-30T10:00:00.000Z', updated_at: '2026-08-30T10:00:00.000Z',
      room_types: [{
        id: UPPER_ROOM, name: { en: 'Upper Floor Apartment' }, max_persons: 4, is_default: true,
        pricing_model: 'per_person_per_night', pricing_tiers: { rules: [{ persons: 2, price_per_night: 100, min_nights: 2 }] },
        rate_plans: [{ id: UPPER_RATE, name: { en: 'Upper reviewed rate' }, is_default: true }],
      }, {
        id: GROUND_ROOM, name: { en: 'Ground Floor Apartment' }, max_persons: 4,
        pricing_model: 'per_person_per_night', pricing_tiers: { rules: [{ persons: 2, price_per_night: 100, min_nights: 2 }] },
        rate_plans: [{ id: GROUND_RATE, name: { en: 'Ground reviewed rate' }, is_default: true }],
      }],
    };
    await page.clock.setFixedTime(new Date('2026-12-06T12:00:00Z'));
    await page.addInitScript(({ hotel, upperRoom, groundRoom, booking, hash }) => {
      (window as any).__supabaseStub = {
        ...(window as any).__supabaseStub,
        onReady(stub: any) {
          stub.seedTable('hotels', [hotel]);
          stub.seedTable('hotel_amenities', []);
          stub.seedTable('hotel_bookings', []);
          stub.setRpcHandler('hotel_v2_public_paid_capability_v1', () => ({ data: {
            contract_version: 'hotels_v2_paid_capability_v1', hotel_id: hotel.id, enabled: false,
          }, error: null }));
          stub.setRpcHandler('hotel_v2_public_request_context_114497', () => new Promise(resolve => {
            (window as any).__releaseHotelBookingContext = () => resolve({ data: {
            contract_version: 'hotels_v2_public_request_context_114497_v1', hotel_id: hotel.id, can_submit: true,
            booking_gate_snapshot_version: 'hotels_v2_gate_snapshot_v1', paid_enabled: false, auto_enabled: false,
            minimum_stay_nights: 2, maximum_stay_nights: 365, currency: 'EUR', children_policy: 'minimum_age',
            minimum_child_age: 15, extras: [],
            rooms: [
              { id: upperRoom, name_i18n: { en: 'Upper Floor Apartment' }, max_occupancy: 4 },
              { id: groundRoom, name_i18n: { en: 'Ground Floor Apartment' }, max_occupancy: 4 },
            ],
            allocation_rules: [
              { min_guest_count: 1, max_guest_count: 4, allocation_mode: 'customer_choice' },
              { min_guest_count: 5, max_guest_count: 8, allocation_mode: 'required_bundle' },
            ],
          }, error: null });
          }));
          function quote(request: any) {
            const guests = request.adults + request.child_ages.length;
            const selectedRooms = request.room_type_id ? [request.room_type_id] : [upperRoom, groundRoom];
            const nights = (Date.parse(request.departure_date) - Date.parse(request.arrival_date)) / 86400000;
            return { contract_version: 'hotels_public_booking_114494_v1', hotel_id: hotel.id, mode: 'A', available: true,
              adults: request.adults, child_ages: request.child_ages, arrival_date: request.arrival_date,
              departure_date: request.departure_date, currency: 'EUR', gross: selectedRooms.length * nights * 100, due_now: 0,
              allocation: selectedRooms.map((id, index) => ({ room_type_id: id, units: 1,
                allocated_guests: index === 0 ? Math.min(guests, 4) : guests - 4 })),
            };
          }
          stub.setRpcHandler('hotel_v2_public_get_request_options_114497', ({ p_request }: any) => ({
            data: { ...quote(p_request), request_only: true, can_submit: true }, error: null,
          }));
          stub.setRpcHandler('hotel_v2_public_create_request_quote_114497', ({ p_request }: any) => ({
            data: { quote_id: booking, lookup_token: hash, quote: quote(p_request) }, error: null,
          }));
          stub.setRpcHandler('hotel_v2_public_begin_request_114497', () => ({
            data: { order_id: booking, status: 'request_pending', mode: 'A', payment_required: false }, error: null,
          }));
        },
      };
    }, { hotel, upperRoom: UPPER_ROOM, groundRoom: GROUND_ROOM, booking: BOOKING, hash: HASH });
    await enableSupabaseStub(page);
    await page.goto(surface==='detail'?'/hotel.html?slug=seven-arches-hotel&lang=en':surface==='listing'?'/hotels.html?lang=en':'/index.html?lang=en');
    await waitForSupabaseStub(page);
    if(surface==='detail'){
      await expect(page.locator('#viewHotel')).toBeVisible({timeout:15000});
    }else{
      const grid=page.locator(surface==='home'?'#hotelsHomeGrid':'#cityGrid');
      if(surface==='home') await page.locator('#services [data-do*="stay"]').click();
      await grid.scrollIntoViewIfNeeded();
      const card=grid.locator(surface==='home'?'.hotel-home-card':'.city-card').filter({hasText:'7 Arches Hotel'});
      await expect(card).toBeVisible({timeout:15000});
      await card.click();
      await expect(page.locator('#hotelModal')).toBeVisible();
    }
    const draft=page.locator('[data-v2-draft-form]');
    await expect(draft).toBeVisible({timeout:15000});
    await expect(draft.locator('button[type=submit]')).toBeDisabled();
    await draft.locator('[name="name"]').fill('Ada Lovelace');
    await draft.locator('[name="arrival_date"]').fill('2027-04-10');
    await page.waitForFunction(()=>typeof (window as any).__releaseHotelBookingContext==='function');
    await page.evaluate(()=>(window as any).__releaseHotelBookingContext());
    const request=page.locator('[data-request-form]');
    await expect(request).toBeVisible({timeout:15000});
    await expect(draft).toHaveCount(0);
    await expect(request.locator('[name="name"]')).toHaveValue('Ada Lovelace');
    await expect(request.locator('[name="arrival_date"]')).toHaveValue('2027-04-10');
    const target=page.locator(surface==='detail'?'#bookingSection':'[data-hotel-v2-modal-booking]');
    await expect(target).toHaveAttribute('data-booking-state','request');
    await expect(page.locator('[data-seven-arches-public-display]')).toHaveCount(0);
    if(surface==='detail'){
      await expect(page.locator('#hotelBookingLoad')).toBeHidden();
      await expect(page.locator('#bookingSection > .offer-booking-head')).toBeHidden();
    }
    await expect(request.locator('[data-request-preview]')).toHaveCount(0);
    await expect(page.locator('[data-hotel-request-lookup-114497],[data-hotel-paid-lookup-v1],[data-paid-lookup]')).toHaveCount(0);
    await expect(request).toHaveAttribute('data-modern-booking','true');
    await expect(request.locator('button[type=submit]')).toHaveCount(1);
    await request.locator('.ce-v2-calendar-trigger').first().click();
    await expect(request.locator('dialog[open]')).toBeVisible();
    await expect(request.locator('dialog[open] .ce-v2-calendar-day').first()).toBeVisible();
    await request.locator('.ce-v2-calendar-close').click();
    await expect(request.locator('dialog')).toHaveCount(0);
    await expect(page.locator(surface==='detail'?'#bookForm':'#hotelBookingForm')).toBeHidden();
    await request.locator('[name="arrival_date"]').fill('2027-04-10');
    await request.locator('[name="departure_date"]').fill('2027-04-13');
    const room = request.locator('[name="room_type_id"]');
    const adults = request.locator('[name="adults"]');
    const children = request.locator('[name="children"]');
    const feedback = request.locator('[data-request-feedback]');
    await room.selectOption(UPPER_ROOM);
    await expect(request.locator('[data-request-total]')).toContainText('300.00');

    await adults.fill('5');
    await expect(room).toBeHidden();
    await expect(request.locator('[data-request-bundle]')).toContainText(/both apartments/i);
    await expect(request.locator('[data-request-total]')).toContainText('600.00');
    await adults.fill('8');
    await children.fill('1');
    await request.locator('[data-request-child-age]').fill('15');
    await expect(request.locator('[data-request-submit]')).toBeDisabled();
    await expect(request.locator('[data-request-summary]')).toBeHidden();
    await children.fill('0');
    // The total is unchanged from five guests; wait for the fresh visible quote, not hidden stale text.
    await expect(request.locator('[data-request-summary]')).toBeVisible();
    await expect(request.locator('[data-request-total]')).toContainText('600.00');

    await adults.fill('2');
    await expect(room).toBeVisible();
    await room.selectOption(UPPER_ROOM);
    await request.locator('[name="name"]').fill('Ada Lovelace');
    await request.locator('[name="email"]').fill('ada@example.invalid');
    await request.locator('[name="phone"]').fill('+357 22 000 000');
    await expect(request.locator('[data-request-total]')).toContainText('300.00');
    await expect(request.locator('[data-request-submit]')).toBeEnabled();
    await request.evaluate((form) => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await expect(feedback).toContainText(BOOKING);
    const evidence = await page.evaluate(() => ({
      calls: (window as any).__supabaseStub.getRpcCalls(),
      bookings: (window as any).__supabaseStub.getTableRows('hotel_bookings'),
    }));
    const options = evidence.calls.filter((call: any) => call.name === 'hotel_v2_public_get_request_options_114497');
    expect(options.map((call: any) => [call.params.p_request.adults, call.params.p_request.room_type_id]))
      .toEqual(expect.arrayContaining([[2, UPPER_ROOM], [5, null], [8, null]]));
    expect(options.every((call: any) => call.params.p_request.adults + call.params.p_request.child_ages.length <= 8)).toBe(true);
    expect(evidence.calls.filter((call: any) => call.name === 'hotel_v2_public_request_context_114497')).toHaveLength(1);
    expect(evidence.calls.filter((call: any) => ['hotel_v2_public_paid_capability_v1','hotel_v2_public_auto_capability_stage42','hotel_v2_seven_arches_public_pricing_context'].includes(call.name))).toHaveLength(0);
    const issued = evidence.calls.filter((call: any) => call.name === 'hotel_v2_public_create_request_quote_114497');
    expect(issued).toHaveLength(1);
    expect(issued[0].params.p_request).toMatchObject({ room_type_id: UPPER_ROOM, adults: 2 });
    const bookingCalls = evidence.calls.filter((call: any) => call.name === 'hotel_v2_public_begin_request_114497');
    expect(bookingCalls).toHaveLength(1);
    expect(bookingCalls[0].params.p_quote_id).toBe(BOOKING);
    expect(evidence.calls.some((call: any) => ['hotel_v2_public_create_seven_arches_booking','hotel_v2_public_get_seven_arches_display_114489','hotel_v2_public_quote_seven_arches'].includes(call.name))).toBe(false);
    expect(evidence.bookings).toHaveLength(0);
  });
});


test('published Admin navigates all eleven workspace sections without legacy booking actions or writes', async ({page}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await installAdminHarness(page, true, true);
  // This focused harness intentionally lacks optional integrations. A missing
  // validated permission snapshot is an explicit unavailable state, not {}.
  await page.evaluate(() => {
    const w = window as any;
    const state = w.HotelsV2Workspace.state;
    state.partnerPermissions = null;
    state.partnerPermissionsError = new Error('Synthetic secure permission read unavailable');
  });
  const sections = [
    ['overview','Overview'], ['rooms','Rooms & Rates'], ['pricing','Rates & Pricing'],
    ['calendar','Calendar & Availability'], ['booking_setup','Booking setup'],
    ['bookings','Bookings'], ['payments','Payments'], ['content','Content & Media'],
    ['partner','Partner & Access'], ['distribution','Distribution & Sync'], ['activity','Activity'],
  ];
  await expect(page.locator('#dh-jump option')).toHaveCount(11);
  for (const [tab, title] of sections) {
    const jump = page.locator('#dh-jump');
    await jump.selectOption(tab);
    await expect(jump).toHaveValue(tab);
    const panel = page.locator('#hotelWorkspaceActivePanel');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.hotel-workspace-panel-header h3').first()).toHaveText(title);
    if (tab === 'bookings') await expect(panel.locator('[data-open-current-hotel-bookings]')).toHaveCount(0);
    if (tab === 'payments') await expect(panel.locator('[data-open-hotel-deposit]')).toHaveCount(0);
  }
  expect(pageErrors).toEqual([]);
  const calls = await page.evaluate(() => (window as any).__reviewedAdmin.rpcCalls);
  expect(calls.filter((c:any) => /_(apply|set|save|submit|preview|convert)_/.test(c.name))).toEqual([]);
});


test('published Admin reads verified post-Stripe Partner permissions and refreshes without legacy editor', async ({page}) => {
  await installAdminHarness(page, true, true);
  await page.evaluate(async (hotelId) => {
    const root = window as any, repo = root.HotelsV2WorkspaceRepository;
    const core = root.HotelsV2WorkspaceCore, store = root.__reviewedAdmin;
    const assignmentId = '22222222-2222-4222-8222-222222222222';
    const partnerId = '44444444-4444-4444-8444-444444444444';
    const flags = {hotel_rooms_v2_enabled:true,hotel_external_sync_enabled:true,
      hotel_instant_booking_enabled:false,hotel_stripe_connect_enabled:true};
    const cap = Object.fromEntries(core.HOTEL_PARTNER_CAPABILITIES.map((key:string)=>[key,true]));
    const raw = {contract_version:'hotels_v2_h3_2a_partner_permissions_v1',
      property:{id:hotelId,architecture_version:'rooms_v2',is_published:true,status:'draft',updated_at:'2026-12-09T01:00:00Z'},
      feature_flags:flags,capability_catalog:Object.keys(cap),
      snapshot_token:'a'.repeat(32),assignment_fingerprint:'b'.repeat(32),permissions_fingerprint:'c'.repeat(32),
      assignments:[{assignment_id:assignmentId,partner_id:partnerId,hotel_id:hotelId,assignment_active:true,
        partner:{id:partnerId,name:'Verified partner',status:'active',can_manage_hotels:true},
        staff_scope_ids:[],staff_scope_count:0,permission_exists:true,
        permission:{exists:true,version:2,updated_at:'2026-09-07T00:25:50Z',capabilities:cap,has_mutation_capability:true}}]};
    store.permissionReads = 0;
    store.legacyPermissionReads = 0;
    store.failPermissionRead = false;
    repo.getContentControl = async () => {
      store.permissionReads++;
      if (store.failPermissionRead) throw Error('Secure content read unavailable');
      return {contract_version:'hotels_v2_admin_b_content_control_v1',hotel_id:hotelId,
        architecture_version:'rooms_v2',feature_flags:flags,operational_profile:{},
        assignment_snapshot:core.validatePartnerHotelPermissions(raw,hotelId,{postStripeContentReadOnly:true})};
    };
    repo.getPartnerHotelPermissions = async () => {store.legacyPermissionReads++;throw Error('Legacy writer contract rejected');};
    await root.HotelsV2Workspace.openWorkspace(hotelId,{tab:'partner'});
  }, HOTEL);
  const panel = page.locator('#hotelWorkspaceActivePanel');
  await expect(panel.locator('[data-partner-permissions-locked]')).toBeVisible();
  await expect(panel.locator('[data-saved-partner-permissions]')).toContainText('12/12 saved permissions');
  await expect(panel.locator('[data-edit-partner-permission]')).toHaveCount(0);
  expect(await page.evaluate(()=>!!(window as any).HotelsV2Workspace.state.partnerPermissions)).toBe(true);
  await panel.getByRole('button',{name:'Refresh access'}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).__reviewedAdmin.permissionReads)).toBe(2);
  await expect(panel.locator('[data-saved-partner-permissions]')).toContainText('12/12 saved permissions');
  await page.evaluate(()=>{(window as any).__reviewedAdmin.failPermissionRead=true;});
  await panel.getByRole('button',{name:'Refresh access'}).click();
  await expect(panel.locator('[data-partner-permissions-locked] .hotel-property-empty--error')).toBeVisible();
  await expect(panel.locator('[data-edit-partner-permission]')).toHaveCount(0);
  expect(await page.evaluate(()=>(window as any).HotelsV2Workspace.state.partnerPermissions)).toBeNull();
  expect(await page.evaluate(()=>(window as any).__reviewedAdmin.legacyPermissionReads)).toBe(0);
  await page.evaluate(()=>{(window as any).__reviewedAdmin.failPermissionRead=false;});
  await panel.getByRole('button',{name:'Refresh access'}).click();
  await expect(panel.locator('[data-saved-partner-permissions]')).toContainText('12/12 saved permissions');
  expect(await page.evaluate(()=>!!(window as any).HotelsV2Workspace.state.partnerPermissions)).toBe(true);
});

test.describe('Nightly calendar',()=>{
  test.use({hasTouch:true});
  for(const [width,language] of [[320,'pl'],[390,'en'],[414,'he'],[1440,'en']] as const) {
    test(`Nightly calendar ${width}px ${language}`,async({page},testInfo)=>{
      await page.setViewportSize({width,height:844});
      await installPartnerHarness(page,{language});
      await page.evaluate(()=>{
        const w=window as any;
        let rules:any[]=[];
        w.HotelsV2PartnerWorkspaceRepository.rateCalendar=async(_:string,workspace:any,revision:string,op:string,payload:any)=>{
          const hotel=workspace.hotel_id;
          if(op==='list')return {rules:structuredClone(rules),pending:[],hotel,bases:Object.fromEntries(workspace.rooms.map((r:any)=>[r.id,'revision']))};
          if(op==='review')return {immediate:Boolean(revision),hotel,stamp:'reviewed'};
          if(op!=='save'||payload.stamp!=='reviewed')throw Error('missing review');
          const d=payload.detail;
          rules=rules.filter(r=>r.id!==d.id);
          if(!d.remove)rules.push({...d,id:d.id||d.kind});
          return {immediate:Boolean(revision),hotel,id:'saved'};
        };
      });
      await page.locator('[data-phw-section="rates_pricing"]:visible').first().tap();
      const desk=page.locator('[data-rate-desk]'),modal=page.locator('.ce-pr-dialog');
      const first=desk.locator('tbody tr').first().locator('button:enabled').first();
      const second=desk.locator('tbody tr').last().locator('button:enabled').first();
      const within=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
      await expect(desk.locator('tbody tr')).toHaveCount(2);
      await within();
      await desk.locator('[data-step="1"]').tap();
      const original=await first.innerText();
      const submit=modal.locator('button[type=submit]');
      await desk.locator('[data-new=season]').tap();
      await modal.locator('[name=season]').fill('Summer');
      await modal.locator('[name=amount]').fill('177');
      await modal.locator('[name=minimum]').fill('4');
      await expect(modal).toBeVisible();
      expect(await modal.evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({path:testInfo.outputPath('dialog.png')});
      await submit.tap();
      await expect(modal.locator('[data-summary]')).toContainText('177');
      await submit.tap();
      await expect(first).toHaveAttribute('data-kind','season');
      await expect(second).toHaveAttribute('data-kind','base');
      await first.tap();
      await modal.locator('[name=amount]').fill('215.5');
      await submit.tap();await submit.tap();
      await expect(first).toHaveAttribute('data-kind','dates');
      await expect(first).toContainText('↓ 4');
      await expect(first).toContainText('215');
      await within();
      await desk.scrollIntoViewIfNeeded();
      await page.screenshot({path:testInfo.outputPath('calendar.png')});
      await first.tap();
      await modal.locator('[data-remove]').tap();
      await submit.tap();
      await expect(first).toHaveAttribute('data-kind','season');
      await second.tap();
      await modal.locator('[name=minimum]').fill('5');
      await submit.tap();await submit.tap();
      await expect(second).toContainText('↓ 5');
      await expect(first).toContainText('177');
      await desk.locator('[data-step="1"]').tap();
      await expect(first).toHaveText(original,{useInnerText:true});
    });
  }
});

test('Administrator reviews a partner season without disturbing base rates',async({page})=>{
  await installAdminHarness(page,true,true);
  await page.evaluate(({hotel,room})=>{
    const w=window as any,original=w.getSupabase;
    const proposal={id:'review1',partner:'Sample',detail:{room,label:'Spring',kind:'season',start:'2027-03-01',end:'2027-04-01',amount:157,minimum:4}};
    w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
      if(name!=='ce_review_rate_calendar')return original().rpc(name,args);
      w.__rateCall=args;
      return {data:{hotel,pending:args.p_ticket?[]:[proposal],rules:args.p_ticket?[proposal.detail]:[]}};
    }});
  },{hotel:HOTEL,room:UPPER_ROOM});
  await page.locator('[data-hd="pricing"]:visible').first().click();
  const review=page.locator('[data-rate-review]');
  await expect(review).toContainText('Spring');
  await expect(review).toContainText('157');
  await review.locator('[data-yes]').click();
  await expect(review.locator('[data-yes]')).toHaveCount(0);
  await expect(review).toContainText('Spring');
  await expect(page.locator('[data-guests]')).toBeVisible();
  expect(await page.evaluate(()=>(window as any).__rateCall)).toEqual({p_hotel:HOTEL,p_ticket:'review1',p_accept:true});
});

test('Administrator reviews a manual stay separately from website orders',async({page})=>{
  await installAdminHarness(page,true,true);
  await page.evaluate(({hotel,room})=>{
    const w=window as any,original=w.getSupabase;
    const proposal={ticket:'r1',target:'stay1',partner:'Sample',action:'add',name:'Test guest',room,start:'2027-02-01',end:'2027-02-03',total:198,guests:2};
    w.getSupabase=()=>({rpc:async(name:string,args:any)=>{
      if(name!=='ce_review_reservations')return original().rpc(name,args);
      if(args.p_ticket)w.__decision=args;
      return {data:{hotel,pending:args.p_ticket?[]:[proposal],stays:[]}};
    }});
  },{hotel:HOTEL,room:UPPER_ROOM});
  await page.locator('[data-hd="bookings"]:visible').first().click();
  const review=page.locator('[data-reservation-review]');
  await expect(review).toContainText('Test guest');
  await expect(review).toContainText('198');
  page.once('dialog',dialog=>dialog.dismiss());
  await review.locator('[data-approve]').click();
  expect(await page.evaluate(()=>(window as any).__decision)).toBeUndefined();
  page.once('dialog',dialog=>dialog.accept());
  await review.locator('[data-approve]').click();
  await expect(review).toHaveCount(0);
  expect(await page.evaluate(()=>(window as any).__decision)).toMatchObject({p_hotel:HOTEL,p_ticket:'r1',p_accept:true});
});
