import fs from 'node:fs';

const dashboard = fs.readFileSync('admin/dashboard.html', 'utf8');
const admin = fs.readFileSync('admin/admin.js', 'utf8');
const core = fs.readFileSync('admin/hotels-v2-workspace-core.js', 'utf8');
const repository = fs.readFileSync('admin/hotels-v2-workspace-repository.js', 'utf8');
const ui = fs.readFileSync('admin/hotels-v2-workspace.js', 'utf8');
const css = fs.readFileSync('admin/admin.css', 'utf8');

function functionBody(source: string, name: string, nextName: string): string {
  const start = source.indexOf(`async function ${name}(`);
  const end = source.indexOf(`async function ${nextName}(`, start + 1);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

describe('Hotels V2 ADMIN-B Admin client/static gate', () => {
  test('loads the versioned post-Stripe content read while keeping legacy writers unchanged', () => {
    expect(repository).toContain("contentControl: 'hotel_v2_admin_get_content_control_114490'");
    expect(repository).toContain("'architecture_version', 'assignment_snapshot', 'commercial_owner', 'contract_version'");
    expect(repository).toContain("? featureFlags[key] !== (key !== 'hotel_instant_booking_enabled')");
    expect(repository).toContain('postStripeRead ? { postStripeContentReadOnly: true } : { contentReadOnly: true }');
    expect(repository).toContain("applyPropertyControl: 'hotel_v2_admin_apply_property_control_plan'");
    expect(repository).toContain("applyRoomControl: 'hotel_v2_admin_apply_room_control_plan'");
    expect(repository).toContain("applyOperationalAssignment: 'hotel_v2_admin_apply_operational_assignment_plan'");
    for (const asset of [
      '/admin/admin.css?v=20261207_blog_mobile_gutter',
      '/admin/hotels-v2-workspace-core.js?v=20270101_stay',
      '/admin/hotels-v2-workspace-repository.js?v=20270102albums',
      '/admin/hotel-desk.js?v=20270102approval',
      '/admin/hotel-desk-shell.css?v=20270102approval',
      '/admin/hotels-v2-workspace.js?v=20270102albums',
      '/admin/admin.js?v=20270102rooms',
    ]) expect(dashboard).toContain(asset);
  });

  test('registers the dedicated Hotels payment-request template in the existing email editor and production mirror', () => {
    const dist = fs.readFileSync('dist/admin/admin.js', 'utf8');
    for (const source of [admin, dist]) {
      expect(source).toContain('hotel_reservation_fee_requested');
      expect(source).toContain('Hotel reservation fee request');
      // Production inlines the helper. Assert what the guest preview actually contains.
      expect(source).toContain('Payment deadline (Cyprus time)');
      expect(source).toContain('Your stay is confirmed only after verified payment.');
      expect(source).toContain('{{reservation_fee}}');
      expect(source).toContain('{{payment_deadline}}');
    }
    expect(admin).toContain('renderHotelFeePreviewDetails');
    expect(fs.readFileSync('dist/admin/dashboard.html', 'utf8')).toContain('/admin/admin.js?v=20270102rooms');
  });

  test('uses structured PL/EN/HE property and Room controls with private profile concurrency', () => {
    expect(ui).toContain("i18nFields('title', 'Property name'");
    expect(ui).toContain("i18nFields('guest_instructions', 'Guest information'");
    expect(ui).toContain("i18nFields('check_in_instructions', 'Check-in instructions'");
    expect(ui).toContain("i18nFields('check_out_instructions', 'Check-out instructions'");
    expect(ui).toContain("i18nFields('floor_label', 'Floor / location label'");
    expect(ui).toContain('dir="${language === \'he\' ? \'rtl\' : \'ltr\'}"');
    expect(core).toContain('expected_operational_profile_version');
    expect(core).toContain('expected_original: expectedOriginal');
    expect(ui).toContain('state.contentControl = result.content_control');
    expect(ui).toContain('Core.reconcilePropertyControl(currentProperty, freshProperty, validated)');
    expect(ui).not.toContain("property.country || 'Cyprus'");
    expect(ui).not.toContain("property.timezone || 'Europe/Nicosia'");
    expect(ui).toContain('name="currency" maxlength="3" value="${escapeAttr(property.currency || \'\')}"');
    expect(ui).toContain("'textarea', 8000");
    expect(ui).toContain('name="address_line" maxlength="500"');
    expect(ui).toContain('name="country" maxlength="100" placeholder="Enter reviewed country" required');
    expect(ui).toContain("country: String(fd.get('country') || '').trim()");
    expect(ui).not.toContain("timezone: String(fd.get('timezone') || '').trim() || 'Europe/Nicosia'");
    expect(repository).toContain("const requiredText = ['slug', 'city', 'country', 'timezone', 'currency']");
    expect(core).toContain('isSupportedGoogleMapsUrl(nextState.google_maps_url)');
    expect(ui).toContain('Google Maps URL must use a supported Google Maps domain.');
    expect(ui).toContain('name="code" maxlength="80"');
    expect(ui).toContain("'input', 160");
    expect(ui).toContain('Beds · MISSING / UNKNOWN · REQUIRES REVIEW');
    expect(ui).toContain('Bathrooms · MISSING / UNKNOWN · REQUIRES REVIEW');
    expect(ui).toContain('Size · MISSING / UNKNOWN · REQUIRES REVIEW');
    expect(ui).toContain("Gallery · ${room.gallery.length} photo");
    expect(ui).toContain('Amenities · ${escapeHtml(room.amenities.join');
    expect(ui).toContain('no exact bed configuration is confirmed');
    expect(ui).toContain('no exact bathroom count is confirmed');
    expect(ui).toContain('no exact room size is confirmed');
    expect(repository).toContain("partnerPropertyProposals: 'hotel_v2_admin_get_partner_property_proposals'");
    expect(repository).toContain("previewPartnerPropertyProposalPlan: 'hotel_v2_admin_preview_partner_property_proposal_plan'");
    expect(repository).toContain("applyPartnerPropertyProposalPlan: 'hotel_v2_admin_apply_partner_property_proposal_plan'");
    expect(ui).toContain('Partner property proposals');
    expect(ui).toContain('data-partner-proposal-action="accept"');
    expect(ui).toContain('data-partner-proposal-action="reject"');
    expect(ui).toContain('Canonical Hotel');
    expect(ui).toContain('Partner proposal');
    expect(ui).toContain('Fresh values were loaded; prepare a new explicit Review.');
    expect(ui).toContain('Reject remains available to terminalize this obsolete exact-version proposal');
    expect(repository).toContain('reviewedPartnerPropertyProposalPlans.delete(fingerprint)');
  });

  test('keeps normal Room media exact, optimized and independent from legacy preparation', () => {
    const uploadBatch = functionBody(admin, 'uploadHotelPhotosBatch', 'uploadHotelRoomGallery');
    expect(ui).toContain('data-edit-room=');
    expect(ui).toContain('Select existing property photos');
    expect(ui).toContain('bindOrderedGalleryEditor(form)');
    expect(ui).toContain('window.HotelsV2AdminMedia?.uploadRoomGallery');
    expect(repository).toContain('No raw Storage upload was attempted.');
    expect(repository).not.toContain(".from('hotel-media')");
    expect(admin).toContain('removeHotelPropertyGalleryUploads(safeSlug, results)');
    expect(admin).toContain('removeHotelRoomGalleryUploads(safeSlug, roomTypeId, results)');
    expect(admin).toContain('candidate.origin !== trustedPrefix.origin');
    expect(admin).toContain('candidate.search || candidate.hash');
    expect(admin).toContain('`rooms/${exactRoomId}`');
    expect(uploadBatch).toContain("new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])");
    expect(uploadBatch).toContain('const maximumBytes = 20 * 1024 * 1024');
    expect(uploadBatch).toContain('reviewedFiles.length > 30');
    expect(uploadBatch).not.toContain("file.type.startsWith('image/')");
    expect(admin).toContain('uploadHotelPhotosBatch(propertySlug, Array.from(files || []), { roomTypeId })');
    expect(admin).toContain('uploadHotelPhotosBatch(propertySlug, Array.from(files || []))');
    expect(core).toContain("inventory_mode: 'pooled'");
    expect(core).toContain('base_inventory_count: 0');
    expect(ui).toContain('inert draft with pooled inventory set to 0');
    expect(ui).toContain('Disabled · choose a reviewed reactivation state');
    expect(ui).toContain('Use the separate Disable action for dependency-aware removal');
    expect(ui).toContain('if (reviewOpened === false) await cleanupUploaded()');
    expect(ui).toContain('Pending uploads were removed.');
  });

  test('routes every normal Hotel assignment mutation away from raw Partner resource DML', () => {
    const remove = functionBody(admin, 'removePartnerResourceAssignment', 'backfillPartnerResourceFulfillments');
    const backfill = functionBody(admin, 'backfillPartnerResourceFulfillments', 'addPartnerResourceAssignment');
    const addStart = admin.indexOf('async function addPartnerResourceAssignment(');
    const addEnd = admin.indexOf('async function searchPartnerResources(', addStart);
    const add = admin.slice(addStart, addEnd);
    expect(remove.indexOf("if (t === 'hotels')")).toBeLessThan(remove.indexOf(".from('partner_resources')"));
    expect(backfill.indexOf("if (t === 'hotels')")).toBeLessThan(backfill.indexOf("admin_backfill_partner_service_fulfillments_for_resource"));
    expect(add.indexOf("if (t === 'hotels')")).toBeLessThan(add.indexOf(".from('partner_resources')"));
    expect(admin).toContain('openHotelPartnerAccessControl');
    expect(admin).toContain('Hotel assignments are Review-only in the Hotel Workspace');
    expect(ui).toContain('expected_staff_scope_ids');
    expect(ui).toContain('Historical bookings and fulfillment routing are never rewritten.');
  });

  test('keeps responsive, keyboard-safe, dark and structured Review UX', () => {
    expect(ui).toContain("if (event.key !== 'Tab') return");
    expect(ui).toContain("['ArrowLeft', 'ArrowRight', 'Home', 'End']");
    expect(ui).toContain('aria-controls="hotelWorkspaceActivePanel"');
    expect(ui).toContain('tabindex="${state.activeTab === key ? \'0\' : \'-1\'}"');
    expect(ui).toContain('input.disabled = !isOther');
    expect(ui).toContain('reviewValueMarkup');
    expect(ui).not.toContain('displayReviewValue');
    expect(ui).not.toContain('accept="image/*"');
    expect(ui).toContain('image/jpeg,image/png,image/webp,image/avif');
    expect(css).toContain('.hotel-workspace-modal__dialog');
    expect(css).toContain('max-height:min(92dvh,960px)');
    expect(css).toMatch(/@media \(max-width:760px\)[\s\S]*\.hotel-room-control-conflict > div \{ grid-template-columns:1fr; \}/);
    expect(ui).not.toContain('pattern="[a-z0-9_-]*"');
    expect(ui).not.toContain('pattern="[a-z0-9-]*"');
    expect(ui).toContain('pattern="[a-z0-9](?:[a-z0-9_]|-)*"');
  });
});

test('Hotels Dashboard reads native status and distinguishes payment expiry without hiding history',()=>{
 const dist=fs.readFileSync('dist/admin/admin.js','utf8');
 expect(admin).toContain('getAllOrdersHotelDeadline');
 for(const source of [admin,dist]){
  expect(source).toContain('hotel_v2_admin_dashboard_status_stage42');
  expect(source).toMatch(/payment_pending:\s*(['"])Awaiting payment\1/);
  expect(source).toMatch(/expired:\s*(['"])Payment expired\1/);
  expect(source).toContain('hotel_awaiting_payment');
  expect(source).toContain('hotel_payment_expired');
  expect(source).toContain('Payment deadline: ');
  expect(source).toContain('new Date(row.payment_deadline).toLocaleString');
  expect(source).toContain('Asia/Nicosia');
 }
 for(const source of [dashboard,fs.readFileSync('dist/admin/dashboard.html','utf8')]){
  expect(source).toContain('value="hotel_payment_expired"');
  expect(source).toContain('value="hotel_awaiting_payment"');
 }
});
