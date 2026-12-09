import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relative: string): string => fs.readFileSync(path.join(root, relative), 'utf8');
const sha256 = (relative: string): string => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, relative))).digest('hex');

describe('Hotels V2 H3.2B independent Partner workspace static security', () => {
  const core = read('js/hotels-v2-partner-workspace-core.js');
  const repository = read('js/hotels-v2-partner-workspace-repository.js');
  const workspace = read('js/hotels-v2-partner-workspace.js');
  const media = read('js/hotels-v2-partner-media.js');

  test('has no browser raw normalized-table fallback or Admin mutation RPC', () => {
    const browserSource = [core, repository, workspace, media].join('\n');
    expect(repository).not.toMatch(/client\(\)\.from\s*\(/);
    expect(browserSource).not.toMatch(/hotel_v2_admin_(?:get|preview|apply|create|update|delete)/);
    expect(browserSource).not.toMatch(/(?:hotel_rate_plans|hotel_room_rates|hotel_pricing_schedules|hotel_daily_inventory)["'`]\s*\)/);
    expect(repository).not.toMatch(/commission_policy/i);
    expect(core).toContain("'commission_policy', 'commission_mode', 'commission_amount', 'commission_rate'");
    expect(core).toContain("'architecture_version', 'is_published', 'feature_flags', 'public_change', 'legacy_authoritative'");
  });

  test('keeps capability, legacy and all-flags-OFF guards in the strict workspace contract', () => {
    expect(core).toContain('const CAPABILITIES = Object.freeze([');
    expect(core).toContain('const FEATURE_FLAGS = Object.freeze([');
    expect(core).toContain("if (value.legacy_authoritative !== true || value.public_change !== false || value.property.architecture_version !== 'legacy')");
    expect(core).toContain("FEATURE_FLAGS.forEach((key) => { if (typeof value.feature_flags[key] !== 'boolean')");
    expect(core).toContain("['hotel_rooms_v2_enabled', 'hotel_instant_booking_enabled', 'hotel_stripe_connect_enabled'].forEach");
    expect(core).toContain('Loaded assignment does not permit this exact reviewed entity.');
    expect(workspace).toContain("state.root.dir = state.language === 'he' ? 'rtl' : 'ltr'");
    expect(workspace).toContain("pl: {");
    expect(workspace).toContain("he: {");
  });

  test('renders the commercial owner through exact assignment capabilities without an owner-role fallback', () => {
    const browserSource = [core, repository, workspace].join('\n');
    expect(core).toContain('property_content: capabilities.edit_property_content');
    expect(core).toContain('property_photos: capabilities.edit_property_photos');
    expect(core).toContain('rooms: capabilities.edit_room_content || capabilities.edit_room_photos || capabilities.create_rooms || capabilities.edit_room_structure');
    expect(core).toContain('rates_pricing: capabilities.manage_prices');
    expect(core).toContain('calendar_availability: capabilities.manage_availability');
    expect(core).toContain('bookings: capabilities.process_bookings');
    expect(core).toContain('payments: capabilities.view_payment_status');
    expect(workspace).toContain("state.workspace?.sections?.property_content?.visible || state.workspace?.sections?.property_photos?.visible");
    expect(core).toContain("'commercial_owner', 'owner_partner_id'");
    expect(browserSource).not.toMatch(/commercialOwnerPartner|(?:assignment|membership|partner)\??\.role\s*===\s*['\"]owner['\"]/);
    // 114489 scopes architecture-read evolution to the reviewed Hotel; it never
    // grants capabilities, substitutes the owner role, or routes a mutation.
    expect(core).toContain("const PUBLISHED_ARCHITECTURE_TARGET = '9b6d99a0-923a-4fbc-be54-c066e856e6ca'");
    expect(repository).toContain('expectedHotelId === Core.PUBLISHED_ARCHITECTURE_TARGET');
  });

  test('pins the approved pilot-scoped fulfillment guard and keeps the Partner UI out of the legacy mutation path', () => {
    expect(sha256('supabase/functions/partner-fulfillment-action/index.ts'))
      .toBe('cb7e0ee5b8f3fe6512a39d5408ce794fe495c9797e815cc3494e93d95dd7faaf');
    expect(workspace).not.toContain('partner-fulfillment-action');
    expect(core).toContain("'process_bookings'");
    expect(core).toContain("'view_payment_status'");
    expect(core).toContain("'existing_flow'");
  });

  test.each(['partners.html', 'partners/index.html'])('%s loads the same reviewed workspace modules and accessible entrypoint', (entry) => {
    const html = read(entry);
    const partnerDiscovery = read('js/partners.js');
    expect(html).toContain('id="partnerAssignedHotelsCard"');
    expect(partnerDiscovery).toContain('data-assigned-hotel-workspace');
    expect(html).toContain('/js/hotels-v2-partner-workspace-core.js?v=20260922_114492');
    expect(html).toContain('/js/hotels-v2-workspace-help.js?v=20261209_close_event_guard');
    expect(html).toContain('/js/hotels-v2-partner-workspace-repository.js?v=20261208_stage42_contact_privacy_fee');
    expect(html).toContain('/js/hotels-v2-partner-media.js?v=20261207_stage40_media');
    expect(html).toContain('/js/hotels-v2-partner-workspace.js?v=20261208_stage42_readiness');
  });
});
