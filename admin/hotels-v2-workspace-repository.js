(function attachHotelsV2WorkspaceRepository(root, factory) {
  const api = factory(root.HotelsV2WorkspaceCore);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HotelsV2WorkspaceRepository = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function createHotelsV2WorkspaceRepository(Core) {
  'use strict';

  if (!Core) throw new Error('HotelsV2WorkspaceCore is required.');

  const RPC = Object.freeze({
    list: 'hotel_v2_admin_get_property_list',
    workspace: 'hotel_v2_admin_get_property_workspace',
    apply: 'hotel_v2_admin_apply_workspace_plan',
    createProperty: 'hotel_v2_admin_create_property_draft',
    calendar: 'hotel_v2_admin_get_calendar',
    applyCalendar: 'hotel_v2_admin_apply_calendar_plan',
    resolveRate: 'hotel_v2_admin_resolve_rate',
    applyGuestPolicy: 'hotel_v2_admin_apply_guest_policy_plan',
    applyRoomType: 'hotel_v2_admin_apply_room_type_plan',
    applyPropertyControl: 'hotel_v2_admin_apply_property_control_plan',
    applyPropertyControl114489: 'hotel_v2_admin_apply_property_control_plan_114489',
    publishedConversionReadiness: 'hotel_v2_admin_get_published_architecture_conversion_114489',
    publishedConversionApply: 'hotel_v2_admin_convert_legacy_hotel_to_v2_114489',
    applyRoomControl: 'hotel_v2_admin_apply_room_control_plan',
    applyOperationalAssignment: 'hotel_v2_admin_apply_operational_assignment_plan',
    contentControl: 'hotel_v2_admin_get_content_control_114490',
    prepareLegacyShadowRooms: 'hotel_v2_admin_prepare_legacy_shadow_rooms',
    shadowPreparationState: 'hotel_v2_admin_get_shadow_preparation_state_114483',
    prepareShadowRoomsSuccessor: 'hotel_v2_admin_prepare_shadow_rooms_successor',
    h3Configuration: 'hotel_v2_admin_get_h3_1_configuration',
    applyH3Configuration: 'hotel_v2_admin_apply_h3_1_configuration',
    legacyPricingPromotionPreview: 'hotel_v2_admin_get_legacy_pricing_promotion_preview_114483',
    applyLegacyPricingPromotion: 'hotel_v2_admin_apply_legacy_pricing_promotion',
    partnerHotelPermissions: 'hotel_v2_admin_get_partner_hotel_permissions',
    applyPartnerHotelPermissions: 'hotel_v2_admin_apply_partner_hotel_permissions',
    pricingControl: 'hotel_v2_admin_get_pricing_control_114490',
    applyPricingControl: 'hotel_v2_admin_apply_pricing_control_plan_114490',
    previewPricingQuote: 'hotel_v2_admin_preview_pricing_quote_114490',
    availabilityControl: 'hotel_v2_admin_get_availability_control_114490',
    previewAvailabilityPlan: 'hotel_v2_admin_preview_availability_plan_114490',
    applyAvailabilityControl: 'hotel_v2_admin_apply_availability_control_plan_114490',
    previewAvailabilityStay: 'hotel_v2_admin_preview_stay_114490',
    externalCalendarControl: 'hotel_v2_admin_get_external_calendar_control_114490',
    previewExternalCalendarPlan: 'hotel_v2_admin_preview_external_calendar_plan_114490',
    applyExternalCalendarPlan: 'hotel_v2_admin_apply_external_calendar_plan_114490',
    externalCalendarProviderReviews: 'hotel_v2_admin_get_external_calendar_provider_reviews_114490',
    previewExternalCalendarPartnerProposal: 'hotel_v2_admin_preview_extcal_partner_proposal_114490',
    applyExternalCalendarPartnerProposal: 'hotel_v2_admin_apply_external_calendar_partner_proposal_114490',
    rejectExternalCalendarPartnerProposal: 'hotel_v2_admin_reject_external_calendar_partner_proposal',
    partnerPropertyProposals: 'hotel_v2_admin_get_partner_property_proposals',
    previewPartnerPropertyProposalPlan: 'hotel_v2_admin_preview_partner_property_proposal_plan',
    previewPartnerPropertyProposalPlan114489: 'hotel_v2_admin_preview_partner_property_proposal_plan_114489',
    applyPartnerPropertyProposalPlan: 'hotel_v2_admin_apply_partner_property_proposal_plan',
    applyPartnerPropertyProposalPlan114489: 'hotel_v2_admin_apply_partner_property_proposal_plan_114489',
    applyPartnerPropertyProposalPlanStage41: 'hotel_v2_admin_apply_partner_property_proposal_plan_stage41',
    sevenArchesPricingActivation: 'hotel_v2_admin_get_seven_arches_pricing_activation_114483',
    previewSevenArchesPricingActivation: 'hotel_v2_admin_preview_seven_arches_pricing_activation',
    applySevenArchesPricingActivation: 'hotel_v2_admin_apply_seven_arches_pricing_activation',
    sevenArchesReviewedPricing: 'hotel_v2_admin_get_seven_arches_reviewed_pricing',
    sevenArchesReviewedPricingSuccessor: 'hotel_v2_admin_get_seven_arches_reviewed_pricing_114493',
    previewSevenArchesReviewedPricing: 'hotel_v2_admin_preview_seven_arches_reviewed_pricing',
    previewSevenArchesReviewedPricingSuccessor: 'hotel_v2_admin_preview_seven_arches_reviewed_pricing_114493',
    applySevenArchesReviewedPricing: 'hotel_v2_admin_apply_seven_arches_reviewed_pricing',
    applySevenArchesReviewedPricingSuccessor: 'hotel_v2_admin_apply_seven_arches_reviewed_pricing_114493',
  });

  let postConversionWorkspace = false;

  function setPostConversionWorkspace(enabled) {
    postConversionWorkspace = enabled === true;
  }

  const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
  const reviewedAvailabilityPlans = new Map();
  const reviewedExternalCalendarPlans = new Map();
  const reviewedExternalCalendarPartnerProposalPlans = new Map();
  const reviewedPartnerPropertyProposalPlans = new Map();
  const reviewedSevenArchesPricingActivationPlans = new Map();
  const reviewedSevenArchesReviewedPricingPlans = new Map();
  const publishedConversionPlans = new Map();
  const PUBLISHED_CONVERSION_HOTEL = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  const PUBLISHED_CONVERSION_CONFIRMATION = 'CONVERT 7 KAMARES TO ROOMS_V2';

  function validatePublishedConversionReadiness(value) {
    const keys = ['blocking_reasons', 'contract_version', 'conversion_allowed', 'hotel_id', 'plan', 'status'];
    if (!value || typeof value !== 'object' || Array.isArray(value)
        || stableJson(Object.keys(value).sort()) !== stableJson(keys)
        || value.contract_version !== 'hotels_v2_published_conversion_readiness_v1'
        || value.hotel_id !== PUBLISHED_CONVERSION_HOTEL
        || !['READY', 'BLOCKED', 'ALREADY_CONVERTED'].includes(value.status)
        || !Array.isArray(value.blocking_reasons) || value.blocking_reasons.some((x) => typeof x !== 'string' || !x)
        || value.conversion_allowed !== (value.status === 'READY')
        || (value.status === 'BLOCKED') !== (value.blocking_reasons.length > 0)) {
      throw new Error('Published conversion readiness is invalid. No conversion is available.');
    }
    const plan = value.plan;
    if (value.status === 'READY') {
      const planKeys = ['actor_id', 'contract_version', 'expires_at', 'from', 'hotel_id', 'is_published', 'issued_at', 'public_booking_enabled', 'signature', 'snapshot_hash', 'to'];
      if (!plan || stableJson(Object.keys(plan).sort()) !== stableJson(planKeys)
          || plan.contract_version !== 'hotels_v2_published_conversion_plan_v1'
          || plan.hotel_id !== PUBLISHED_CONVERSION_HOTEL || !Core.normalizeUuid(plan.actor_id)
          || plan.from !== 'legacy' || plan.to !== 'rooms_v2' || plan.is_published !== true
          || plan.public_booking_enabled !== false || !/^[0-9a-f]{64}$/.test(plan.signature)
          || !/^[0-9a-f]{64}$/.test(plan.snapshot_hash)
          || !Number.isFinite(Date.parse(plan.issued_at)) || !Number.isFinite(Date.parse(plan.expires_at))
          || Date.parse(plan.expires_at) <= Date.parse(plan.issued_at)) {
        throw new Error('The server conversion plan is invalid.');
      }
    } else if (plan !== null) throw new Error('Blocked conversion must not contain an executable plan.');
    return Core.clone(value);
  }

  async function getPublishedArchitectureConversion(hotelId) {
    if (hotelId !== PUBLISHED_CONVERSION_HOTEL) throw new Error('Published conversion is restricted to 7 Kamares.');
    publishedConversionPlans.clear();
    const value = validatePublishedConversionReadiness(await runRpc(RPC.publishedConversionReadiness,
      { p_hotel_id: hotelId }, 'Read published architecture conversion readiness'));
    if (value.status === 'READY') publishedConversionPlans.set(value.plan.signature, stableJson(value.plan));
    return value;
  }

  async function applyPublishedArchitectureConversion(planValue, requestId, confirmation) {
    const plan = Core.clone(planValue);
    const request = Core.normalizeUuid(requestId);
    if (!request || confirmation !== PUBLISHED_CONVERSION_CONFIRMATION
        || !plan || publishedConversionPlans.get(plan.signature) !== stableJson(plan)) {
      throw new Error('A fresh server-held conversion plan and separate explicit confirmation are required.');
    }
    // Consume locally before transport, including timeout/ambiguous failures.
    // No automatic retry, fallback writer or implicit second readiness call.
    publishedConversionPlans.delete(plan.signature);
    const result = await runRpc(RPC.publishedConversionApply,
      { p_plan: plan, p_request_id: request, p_confirmation: confirmation }, 'Convert published 7 Kamares architecture');
    if (!result || stableJson(Object.keys(result).sort()) !== stableJson(['architecture_version', 'contract_version', 'hotel_id', 'is_published', 'public_booking_enabled', 'replayed', 'request_id'])
        || result.contract_version !== 'hotels_v2_published_conversion_result_v1'
        || result.hotel_id !== PUBLISHED_CONVERSION_HOTEL || result.request_id !== request
        || result.architecture_version !== 'rooms_v2' || result.is_published !== true
        || result.public_booking_enabled !== false || typeof result.replayed !== 'boolean') {
      const error = new Error('Conversion outcome could not be validated. Refresh current state; do not retry this plan.');
      error.isAmbiguousOutcome = true;
      throw error;
    }
    return Core.clone(result);
  }

  function stableJson(value) {
    if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value);
  }

  async function sha256Hex(value) {
    if (typeof crypto === 'undefined' || !crypto.subtle || typeof TextEncoder === 'undefined') {
      throw new Error('Secure external-calendar URL fingerprint validation is unavailable.');
    }
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function getClient() {
    const client = typeof window !== 'undefined' && typeof window.getSupabase === 'function'
      ? window.getSupabase()
      : (typeof window !== 'undefined' ? window.sb || window.__SB__ : null);
    if (!client) throw new Error('Database connection is not available.');
    return client;
  }

  function reviewedShadowUserMessage(message) {
    if (message === 'hotels_v2_h2b1_capability_flag_enabled') {
      return 'Apartment preparation is blocked by the current capability state. Refresh and inspect Rooms V2; no preparation was saved.';
    }
    if (message === 'hotels_114482_preparation_already_complete') {
      return 'The two apartments are already prepared. Refresh to view the verified successor configuration; no preparation was saved.';
    }
    const key = String(message || '').trim().toLowerCase();
    if (/hotels_v2_seven_arches_reviewed_pricing_(?:proposal_stale|assignment_stale|tier_stale|review_expired|review_consumed)/.test(key)) {
      return 'This reviewed 7 Arches pricing proposal changed or expired. Fresh server values must be loaded and explicitly reviewed again; nothing was retried.';
    }
    if (/hotels_v2_seven_arches_reviewed_pricing_(?:apply_identity_conflict|idempotency|correlation)/.test(key)) {
      return 'This reviewed pricing correlation or idempotency identity is already bound to another operation. Reload current state and prepare a new Review.';
    }
    if (/hotels_v2_seven_arches_reviewed_pricing_(?:topology|parity|commission|payment|receipt|authority|untouched|postcondition)/.test(key)) {
      return 'The protected 7 Arches pricing topology or commercial evidence no longer matches the reviewed plan. The entire save was rolled back.';
    }
    if (/hotels_v2_seven_arches_reviewed_pricing_/.test(key)) {
      return 'The reviewed 7 Arches pricing request is invalid, incomplete or outside the exact independent Room topology. No pricing change was saved.';
    }
    if (/hotels_v2_admin_d_(?:stale_availability_snapshot|stale_hold|stale_daily_inventory|stale_unit_calendar_block|stale_operational_override|stale_rate_rule_operational_restriction|stale_booking_allocation|booking_stale|concurrent_availability_conflict|review_required|expiry_elapsed_since_review|reviewed_operation_state_changed)/.test(key)) {
      return 'Availability changed after Review. Reload the exact range and explicitly review fresh values; nothing was retried.';
    }
    if (/hotels_v2_admin_d_(?:idempotency_conflict|correlation_conflict)/.test(key)) {
      return 'This availability request identifier was already used for different reviewed values. Reload and prepare a new Review.';
    }
    if (/hotels_v2_admin_d_(?:insufficient_availability|capacity_below_commitments|unit_blocked|unit_already_committed)/.test(key)) {
      return 'The reviewed availability would conflict with committed bookings or active holds. Inspect the server blockers; nothing was changed.';
    }
    if (/hotels_v2_admin_d_booking_mapping_required/.test(key)) {
      return 'An exact booking allocation must be reviewed before this inventory change can be saved.';
    }
    if (/hotels_v2_admin_d_[a-z0-9_]*scope[a-z0-9_]*locked/.test(key)) {
      return 'This shared pricing scope still has reviewed availability restrictions. Clear those availability fields in Calendar first, then prepare a fresh separate pricing Review.';
    }
    if (/hotels_v2_admin_d_(?:pricing_smuggling_denied|public_activation_guard)/.test(key)) {
      return 'Availability may not change prices, public activation, architecture, payments, commission or Partner assignment.';
    }
    if (/hotels_v2_admin_d_(?:hold_not_found|foreign|invalid)/.test(key)) {
      return 'The reviewed availability target is invalid, missing or outside this exact property. Reload the authoritative range.';
    }
    if (/hotels_v2_admin_c_(?:stale|version|children_fingerprint|link_fingerprint|snapshot|[a-z0-9_]*original_mismatch)/.test(key)) {
      return 'Pricing changed after Review. Fresh exact values must be loaded and explicitly reviewed before a separate Save; nothing was retried.';
    }
    if (/hotels_v2_admin_c_(?:idempotency_conflict|correlation_conflict)/.test(key)) {
      return 'This pricing request identifier was already used for different reviewed values. Refresh and prepare a new Review.';
    }
    if (/hotels_v2_admin_c_(?:h3_1p|immutable|protected)/.test(key)) {
      return 'This pricing object belongs to the accepted legacy-parity contract and cannot be changed through ADMIN-C.';
    }
    if (/hotels_v2_admin_c_(?:cross_property|relationship|foreign|room_rate_missing|schedule_relink)/.test(key)) {
      return 'The reviewed pricing relationships no longer match this exact property. Refresh and inspect the Room Type, Rate Plan and pricing source links.';
    }
    if (/hotels_v2_admin_c_(?:active|activation|readiness|not_ready|external_redirect)/.test(key)) {
      return 'The requested active pricing state is not ready. Review the server readiness blockers and required external redirect before activating.';
    }
    if (/hotels_v2_admin_c_technical_limit_exceeded/.test(key)) {
      return 'This pricing snapshot or reviewed plan exceeds the supported technical capacity. Narrow or archive the configuration, then prepare a new explicit Review; nothing was retried.';
    }
    if (/hotels_v2_admin_c_(?:invalid|unsupported|duplicate|overlap|requires)/.test(key)) {
      return 'The reviewed pricing values are invalid or incomplete. Inspect the structured fields and server readiness blockers; no pricing change was saved.';
    }
    if (/hotels_v2_h3_pricing_promotion_stale_review/.test(key)) {
      return 'The legacy source, shadow pricing schedule or reviewed allocation changed after Review. Fresh exact values are required before an explicit second Save.';
    }
    if (/hotels_v2_h3_pricing_promotion_already_reviewed/.test(key)) {
      return 'This exact shadow pricing schedule has already been reviewed. Refresh the workspace to see its current state.';
    }
    if (/hotels_v2_h3_pricing_promotion_(?:pricing_occupancy_ack|required_ack)/.test(key)) {
      return 'Explicitly acknowledge the reviewed physical-allocation and pricing-occupancy mapping before saving.';
    }
    if (/hotels_v2_h3_1_(?:stale|version|children_fingerprint|property_changed)/.test(key)) {
      return 'This booking configuration changed after Review. Fresh exact values are required before you can review and save it again.';
    }
    if (/hotels_v2_h3_1_(?:invalid|relationship|cross_property|external_source)/.test(key)) {
      return 'The reviewed booking configuration no longer matches this exact property. Refresh the workspace and inspect the highlighted setup fields.';
    }
    if (/hotels_v2_h3_2a_stale_partner_permissions/.test(key)) {
      return 'This exact partner permission changed after Review. Fresh values are required before an explicit second Save.';
    }
    if (/hotels_v2_h3_2a_mutating_assignment_conflict/.test(key)) {
      return 'Another exact Hotel assignment already holds mutation access. Disable it in a separate reviewed save before transferring access.';
    }
    if (/hotels_v2_h3_2a_idempotency_key_reused/.test(key)) {
      return 'This reviewed Partner & Access request identifier was already used for different values. Refresh and prepare a new Review.';
    }
    if (/hotels_v2_seven_arches_property_proposal_(?:stale|review_expired|review_consumed)/.test(key)) {
      return 'This Partner property proposal or canonical Hotel changed after Review. Reload both exact states and prepare a fresh explicit Review; nothing was retried.';
    }
    if (/hotels_v2_seven_arches_property_proposal_(?:correlation_conflict|plan_invalid)/.test(key)) {
      return 'This Partner proposal Save identifier or reviewed plan is no longer valid. Reload the exact pending proposal; nothing was retried.';
    }
    if (/hotels_v2_seven_arches_property_proposal_(?:not_found|empty|review_request_invalid)/.test(key)) {
      return 'The exact pending Partner property proposal is missing or invalid. Reload the Admin workspace before reviewing it.';
    }
    if (/hotels_v2_seven_arches_pricing_activation_(?:stale_snapshot|review_mismatch|review_consumed|review_expired)/.test(key)) {
      return 'The exact 7 Arches pricing graph changed after Review. Reload the activation snapshot and explicitly review fresh values; nothing was retried.';
    }
    if (/hotels_v2_seven_arches_pricing_activation_(?:idempotency_conflict|correlation_conflict)/.test(key)) {
      return 'This activation Save identifier was already used for different reviewed values. Reload and prepare a new explicit Review.';
    }
    if (/hotels_v2_seven_arches_pricing_activation_(?:foundation_drift|state_invalid|postcondition_failed|delta_scope_mismatch)/.test(key)) {
      return '7 Arches pricing activation failed its protected server safety contract. No client retry is allowed; inspect the exact foundation and protected fingerprints.';
    }
    if (/hotels_v2_seven_arches_pricing_activation_(?:invalid_draft|invalid_plan)/.test(key)) {
      return 'The activation values or reviewed plan are incomplete or invalid. Enter exact PL/EN/HE content and two positive reviewed base rates.';
    }
    if (/guest_policy_already_reviewed/.test(key)) {
      return 'This property already has a different reviewed children policy. Refresh the workspace and explicitly review the current policy and age before making a separate guest-policy change.';
    }
    if (/property.*policy.*(?:snapshot|stale|changed)|stale.*property.*policy/.test(key)) {
      return 'The property children-policy snapshot changed after Review. Refresh the workspace and review the current policy and minimum age again.';
    }
    if (/shadow_(?:property_policy|policy_preservation)_mismatch/.test(key)) {
      return 'Room/photo preparation cannot replace the separately reviewed property children policy. Refresh the workspace, review the current property policy, then prepare the apartments again.';
    }
    if (/room_photo_not_in_property_gallery|foreign.*gallery|invalid.*gallery/.test(key)) {
      return 'A selected room photo is not in the current 7 Arches property gallery. Refresh the workspace and select the room photos again.';
    }
    if (/invalid_shadow_room/.test(key)) {
      return 'A reviewed apartment name, photo selection, capacity or exact identity is invalid. Reopen the preparation and review both apartments again.';
    }
    if (/shadow_rooms_exact_set_required|missing.*shadow.*room|shadow.*room.*missing/.test(key)) {
      return 'The reviewed package no longer contains exactly the two expected 7 Arches apartments. Refresh and reopen the two-apartment preparation.';
    }
    if (/shadow_room_identity_conflict/.test(key)) {
      return 'An expected 7 Arches Room Type is missing or its deterministic identity conflicts with another row. Refresh and inspect the exact Room Types before retrying.';
    }
    if (/shadow_room_three_way_conflict/.test(key)) {
      return 'A reviewed room value changed in two different ways. Current data must be refreshed so you can compare the original, current and requested values; nothing was saved.';
    }
    if (/stale_shadow_room/.test(key)) {
      return 'This room was updated after this review was prepared. Current data must be refreshed and reviewed again; no partial save was kept.';
    }
    if (/room_expected_version_mismatch|stale_pricing_schedule|stale_property_party_preview|stale_rate_plan|stale_(?:upper|ground)_room_rate|relationship.*mismatch/.test(key)) {
      return 'A shadow Room Type or one of its pricing relationships changed after Review. Refresh and review the current configuration; no partial save was kept.';
    }
    if (/unknown_room_amenity|confirmed_room_amenity_mismatch/.test(key)) {
      return 'The confirmed terrace/balcony amenity mapping no longer matches the current Hotel amenity catalogue. Refresh and review the room configuration.';
    }
    return null;
  }

  function asRpcPayload(data) {
    if (Array.isArray(data) && data.length === 1 && data[0] && typeof data[0] === 'object') return data[0];
    return data;
  }

  function isExactFutureStageMissingRpc(error, rpcName, httpStatus) {
    if (rpcName !== RPC.sevenArchesReviewedPricing
        || Number(httpStatus) !== 404
        || String(error?.code || '').trim().toUpperCase() !== 'PGRST202') return false;
    const evidence = [error?.message, error?.details, error?.hint]
      .filter((value) => typeof value === 'string' && value.trim())
      .join(' ');
    return evidence.includes(RPC.sevenArchesReviewedPricing)
      && /could not find the function|function[^.]*not found/i.test(evidence)
      && /schema cache/i.test(evidence);
  }

  function repositoryError(error, action, context = {}) {
    const code = String(error?.code || '').trim();
    const message = String(error?.message || error?.details || 'Unknown database error').trim();
    const normalized = new Error(`${action}: ${message}`);
    normalized.code = code;
    normalized.details = error?.details || null;
    normalized.hint = error?.hint || null;
    normalized.rpcName = typeof context.rpcName === 'string' ? context.rpcName : null;
    normalized.httpStatus = Number.isInteger(context.httpStatus) ? context.httpStatus : null;
    normalized.isFutureStageNotInstalled = isExactFutureStageMissingRpc(
      error, normalized.rpcName, normalized.httpStatus,
    );
    normalized.classification = normalized.isFutureStageNotInstalled
      ? 'FUTURE_STAGE_NOT_INSTALLED'
      : null;
    normalized.userMessage = reviewedShadowUserMessage(message);
    if (code === '57014') {
      normalized.userMessage = 'The database canceled this operation. No partial changes were kept. Refresh the workspace before preparing a new Review.';
    }
    normalized.diagnosticReason = /^(?:hotels_v2_admin_[cd]|hotels_v2_h2b(?:1|2)|hotels_v2_h3(?:_1|_2a|_pricing_promotion)|hotels_v2_seven_arches_(?:property_proposal|pricing_activation|reviewed_pricing))_[a-z0-9_]+$/i.test(message)
      ? message
      : null;
    // H2B.1 uses PostgREST's explicit HTTP-conflict SQLSTATE for reviewed
    // optimistic-concurrency failures. Keep 40001 recognition for the older
    // H2A/H2B RPCs until their contracts are migrated independently.
    normalized.isStale = code === 'PT409'
      || code === '40001'
      || /stale|version|original_mismatch|concurrent|changed after review/i.test(message);
    normalized.isFoundationMissing = code === '42883' || /hotel_v2_admin_|schema cache|could not find the function/i.test(message);
    // A structured PostgreSQL/PostgREST rejection is returned only after the
    // request transaction has failed. Network/transport failures are
    // deliberately classified as ambiguous because the transaction may have
    // committed before its response was lost. Callers must not delete uploaded
    // media or retry a reviewed plan blindly when the outcome is ambiguous.
    normalized.isDefinitiveFailure = normalized.isStale
      || /^[0-9A-Z]{5}$/.test(code)
      || /^PGRST[0-9A-Z]+$/i.test(code);
    normalized.isAmbiguousOutcome = !normalized.isDefinitiveFailure;
    return normalized;
  }

  async function runRpc(name, payload, action, options = {}) {
    const client = getClient();
    let response;
    try {
      response = await client.rpc(name, payload || {});
    } catch (error) {
      throw repositoryError(error, action, { rpcName: name });
    }
    const { data, error } = response || {};
    if (error) throw repositoryError(error, action, {
      rpcName: name,
      httpStatus: Number.isInteger(response?.status) ? response.status : null,
    });
    return options.preserveArray ? data : asRpcPayload(data);
  }

  async function listProperties() {
    const data = await runRpc(RPC.list, {}, 'Load property directory', { preserveArray: true });
    const rows = Array.isArray(data) ? data : Core.asArray(data?.properties);
    return rows.map((row) => ({ ...Core.clone(row), id: Core.normalizeUuid(row?.id) })).filter((row) => row.id);
  }

  // Exact scoped runtime: independent of the historical global release switch.
  async function getPublishedBookingRuntime(hotelId) {
    if (hotelId !== PUBLISHED_CONVERSION_HOTEL) throw new Error('Published booking runtime is scoped to 7 Kamares.');
    const data = await runRpc('hotel_v2_public_request_context_114497', {}, 'Load published booking runtime');
    if (!data || data.hotel_id !== hotelId || data.contract_version !== 'hotels_v2_public_request_context_114497_v1'
        || data.booking_gate_snapshot_version !== 'hotels_v2_gate_snapshot_v1'
        || data.booking_codes_version !== 'hotels_v2_mode_a_codes_v1'
        || ['can_submit','auto_enabled','paid_enabled'].some(key => typeof data[key] !== 'boolean')
        || !Array.isArray(data.rooms) || !data.rooms.length || !Array.isArray(data.allocation_rules) || !data.allocation_rules.length) {
      throw new Error('Published booking runtime could not be verified.');
    }
    return Object.freeze({ hotel_id: hotelId, request_enabled: data.can_submit, auto_enabled: data.auto_enabled, paid_enabled: data.paid_enabled });
  }

  async function getWorkspace(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id) throw new Error('A valid property ID is required.');
    const data = await runRpc(RPC.workspace, { p_hotel_id: id }, 'Load Property Workspace');
    const workspace = Core.normalizeWorkspace(data);
    if (workspace.property.id !== id) throw new Error('Property Workspace returned a different property ID.');
    return workspace;
  }

  // Admin-only cancellation review. Keep financial and contact follow-up explicit.
  function validateCancellationV1(row,reference) {
    const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
    const iso=v=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v+'T12:00:00Z')) && new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
    const money=v=>typeof v==='number' && Number.isFinite(v) && v>=0 && Number.isSafeInteger(Math.round(v*100)) && Math.abs(v*100-Math.round(v*100))<1e-6;
    const allowed=['gate_off','global_booking_on','not_confirmed','not_future','quote_mismatch','allocation_mismatch','fulfillment_mismatch','confirmation_mail_unresolved','payment_mismatch'];
    const reasons=['customer_request','property_request','operational_issue'];
    if(!row || row.contract_version!=='hotel_cancel_v1' || row.hotel_id!=='9b6d99a0-923a-4fbc-be54-c066e856e6ca' || typeof reference!=='string' || !uuid.test(reference) || typeof row.order_id!=='string' || !uuid.test(row.order_id) || typeof row.booking_id!=='string' || !uuid.test(row.booking_id) || ![row.order_id,row.booking_id].includes(reference)
      || !['A','B','C'].includes(row.mode) || !['request_pending','payment_pending','confirmed','payment_failed','expired','compensation_required','compensated','declined','cancelled'].includes(row.status)
      || !iso(row.arrival_date) || !iso(row.departure_date) || row.departure_date<=row.arrival_date || row.currency!=='EUR' || !money(row.gross) || !money(row.original_online_due) || row.original_online_due>row.gross
      || typeof row.can_cancel!=='boolean' || !Array.isArray(row.blockers) || row.blockers.some(x=>!allowed.includes(x)) || new Set(row.blockers).size!==row.blockers.length
      || !Number.isSafeInteger(row.allocations) || row.allocations<0 || !Number.isSafeInteger(row.room_nights) || row.room_nights<0 || row.finance_status!=='review_required' || row.contact_status!=='review_required') throw Error('Invalid cancellation response');
    if(row.status==='cancelled'){
      if(row.can_cancel || row.fingerprint!==null || row.blockers.length || !reasons.includes(row.reason) || typeof row.cancelled_at!=='string' || !Number.isFinite(Date.parse(row.cancelled_at)) || row.allocations<1 || row.room_nights<1)throw Error('Invalid cancellation receipt');
    }else if(typeof row.fingerprint!=='string' || !/^[0-9a-f]{64}$/.test(row.fingerprint) || row.can_cancel!==(row.blockers.length===0) || (row.can_cancel&&(row.status!=='confirmed'||row.allocations<1||row.room_nights<1)))throw Error('Invalid cancellation review');
    return Object.freeze({order_id:row.order_id,booking_id:row.booking_id,hotel_id:row.hotel_id,mode:row.mode,status:row.status,arrival_date:row.arrival_date,departure_date:row.departure_date,gross:row.gross,original_online_due:row.original_online_due,currency:row.currency,can_cancel:row.can_cancel,fingerprint:row.fingerprint,blockers:Object.freeze([...row.blockers]),allocations:row.allocations,room_nights:row.room_nights,finance_status:row.finance_status,contact_status:row.contact_status,reason:row.status==='cancelled'?row.reason:null,cancelled_at:row.status==='cancelled'?row.cancelled_at:null});
  }
  async function previewCancellationV1(reference){
    if(typeof reference!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(reference))throw Error('Invalid reference');
    return validateCancellationV1(await runRpc('hotel_v2_admin_preview_cancellation_v1',{p_reference:reference},'Review confirmed hotel cancellation'),reference);
  }
  async function cancelConfirmedV1(review,reason,reviewed){
    if(reviewed!==true||review?.can_cancel!==true||review.status!=='confirmed'||typeof review.fingerprint!=='string'||!/^[0-9a-f]{64}$/.test(review.fingerprint)||!['customer_request','property_request','operational_issue'].includes(reason))throw Error('Cancellation review required');
    const result=validateCancellationV1(await runRpc('hotel_v2_admin_cancel_confirmed_v1',{p_order_id:review.order_id,p_fingerprint:review.fingerprint,p_reason:reason,p_reviewed:true},'Cancel confirmed hotel booking'),review.order_id);
    if(result.status!=='cancelled'||result.booking_id!==review.booking_id||result.reason!==reason||result.mode!==review.mode||result.arrival_date!==review.arrival_date||result.departure_date!==review.departure_date||result.gross!==review.gross||result.original_online_due!==review.original_online_due||result.allocations!==review.allocations||result.room_nights!==review.room_nights)throw Error('Unverified cancellation receipt');
    return result;
  }

  // Read only: the existing server function performs the Admin authorization.
  function validatePaymentEscalations114494(value) {
    const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
    if (!Array.isArray(value)) throw new Error('Invalid payment escalation response');
    const seen = new Set();
    return value.map(row => {
      if (!row || typeof row.job_id !== 'string' || !uuid.test(row.job_id)
        || typeof row.order_id !== 'string' || !uuid.test(row.order_id) || seen.has(row.job_id)
        || !['checkout','expire_session','refund','reversal'].includes(row.kind)
        || !['pending','processing','failed','uncertain','succeeded'].includes(row.status)
        || !Number.isSafeInteger(row.attempts) || row.attempts < 0
        || row.priority !== 'urgent' || row.processor_cost_bearer !== 'platform') {
        throw new Error('Invalid payment escalation row');
      }
      seen.add(row.job_id);
      return Object.freeze({job_id:row.job_id,order_id:row.order_id,kind:row.kind,status:row.status,attempts:row.attempts});
    });
  }
  async function getPaymentEscalations114494() {
    const rows = await runRpc('hotel_v2_admin_get_payment_escalations_114494', {}, 'Load hotel payment escalations', {preserveArray:true});
    return validatePaymentEscalations114494(rows);
  }

  async function getBookingsPaymentsPresentation(hotelId, options = {}) {
    const id = Core.normalizeUuid(hotelId);
    const settings = options && typeof options === 'object' ? options : { limit: options };
    const boundedLimit = Number(settings.limit ?? 100);
    if (!id) throw new Error('A valid property ID is required.');
    if (!Number.isInteger(boundedLimit) || boundedLimit < 1 || boundedLimit > 200) {
      throw new Error('Bookings presentation limit must be between 1 and 200.');
    }
    const Presentation = typeof globalThis !== 'undefined'
      ? globalThis.HotelsV2WorkspaceHelp
      : null;
    if (!Presentation?.unavailablePresentation) {
      throw new Error('Bookings and Payments presentation validator is unavailable.');
    }
    if (settings.publishedRoomsV2 === true) {
      try {
        const data = await runRpc('hotel_v2_admin_get_bookings_payments_v1', { p_hotel_id: id, p_limit: boundedLimit }, 'Load published Hotel history');
        return Presentation.validatePresentation(data, { hotelId: id, scope: 'admin' });
      } catch (_) {
        throw new Error('Booking and payment history could not be verified. Reload the property and try again.');
      }
    }
    const presentationOptions = {
      hotelId: id,
      scope: 'admin',
      bookingsVisible: true,
      paymentsVisible: false,
      fullBookingManagement: settings.fullBookingManagement === true,
      fullPaymentManagement: settings.fullPaymentManagement === true,
      upcomingBookings: Number.isInteger(settings.upcomingBookings) && settings.upcomingBookings >= 0
        ? settings.upcomingBookings
        : null,
    };
    return settings.availability && Presentation.presentationFromAvailability
      ? Presentation.presentationFromAvailability({
        hotelId: id, scope: 'admin', bookingsVisible: true,
        paymentsVisible: false,
        fullBookingManagement: presentationOptions.fullBookingManagement,
        fullPaymentManagement: presentationOptions.fullPaymentManagement,
        upcomingBookings: presentationOptions.upcomingBookings,
        availability: settings.availability,
        rooms: settings.availability.room_types || settings.rooms || [],
      })
      : Presentation.unavailablePresentation({
        ...presentationOptions, bookingsVisible: false, upcomingBookings: null,
      });
  }

  async function getRoomPhotoProposals(hotelId) {
    if (hotelId !== Core.SEVEN_ARCHES_PROPERTY_ID) throw new Error('Room gallery review is restricted to the converted pilot.');
    const rows = await runRpc('hotel_v2_admin_get_room_photo_proposals_stage41', { p_hotel_id: hotelId }, 'Load room gallery proposals', { preserveArray: true });
    const gallery = a => Array.isArray(a) && a.length <= 250 && a.every(x => typeof x === 'string' && x.length <= 4096);
    if (!Array.isArray(rows) || !rows.every(r => r && Core.normalizeUuid(r.id) === r.id && Core.normalizeUuid(r.room_id) === r.room_id
      && Number.isSafeInteger(r.expected_room_version) && r.expected_room_version > 0 && typeof r.stale === 'boolean'
      && gallery(r.before_gallery) && gallery(r.after_gallery) && typeof r.reason === 'string')) throw new Error('Invalid room gallery proposal response.');
    return rows;
  }
  async function decideRoomPhotoProposal(proposal, action, reason) {
    if (!proposal || !['accept','reject'].includes(action) || Core.normalizeUuid(proposal.id) !== proposal.id) throw new Error('Invalid room gallery decision.');
    const result = await runRpc('hotel_v2_admin_decide_room_photo_proposal_stage41', {
      p_proposal_id: proposal.id, p_expected_room_version: proposal.expected_room_version,
      p_decision: action, p_reason: reason, p_correlation_id: Core.newUuid(),
    }, 'Decide room gallery proposal');
    if (result?.id !== proposal.id || result.status !== (action === 'accept' ? 'accepted' : 'rejected') || typeof result.replayed !== 'boolean') throw new Error('Room gallery decision receipt could not be verified. Reload before retrying.');
    return result;
  }

  async function getPartnerPropertyProposals(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id || id !== Core.SEVEN_ARCHES_PROPERTY_ID) throw new Error('Partner property proposals are available only for the exact reviewed 7 Arches Hotel.');
    return Core.validatePartnerPropertyProposalsControl(await runRpc(RPC.partnerPropertyProposals, {
      p_hotel_id: id,
    }, 'Load pending Partner property proposals'), id);
  }

  async function previewPartnerPropertyProposalPlan(requestValue, controlValue) {
    const request = Core.validatePartnerPropertyProposalReviewRequest(requestValue, controlValue);
    const preview = Core.validatePartnerPropertyProposalPreview(await runRpc(
      request.hotel_id === PUBLISHED_CONVERSION_HOTEL
        ? RPC.previewPartnerPropertyProposalPlan114489
        : RPC.previewPartnerPropertyProposalPlan, {
      p_request: request,
    }, 'Review Partner property proposal'), request, controlValue);
    reviewedPartnerPropertyProposalPlans.set(preview.reviewed_plan.plan_fingerprint, {
      bytes: stableJson(preview.reviewed_plan),
      plan: preview.reviewed_plan,
    });
    return preview;
  }

  async function applyPartnerPropertyProposalPlan(planValue, correlationId) {
    const fingerprint = String(planValue?.plan_fingerprint || '');
    const cached = reviewedPartnerPropertyProposalPlans.get(fingerprint);
    if (!cached || cached.bytes !== stableJson(planValue)) {
      throw new Error('Partner property proposal Save requires the exact server-reviewed plan from the current explicit Review.');
    }
    reviewedPartnerPropertyProposalPlans.delete(fingerprint);
    const plan = cached.plan;
    const correlation = correlationId == null ? Core.newUuid() : Core.normalizeUuid(correlationId);
    if (!correlation || correlation !== correlationId) {
      throw new Error('7 Arches activation correlation ID must be an exact lowercase canonical UUID.');
    }
    let receipt;
    try {
      receipt = await runRpc(plan.hotel_id === PUBLISHED_CONVERSION_HOTEL ? RPC.applyPartnerPropertyProposalPlanStage41 : RPC.applyPartnerPropertyProposalPlan, {
        p_reviewed_plan: plan,
        p_correlation_id: correlation,
      }, 'Save reviewed Partner property proposal');
    } catch (error) {
      throw error;
    }
    let validated;
    try {
      validated = Core.validatePartnerPropertyProposalApplyResult(receipt, plan, correlation);
    } catch (cause) {
      const error = new Error('The Partner proposal Save returned a response that could not be validated after the RPC completed. Refresh current state; the mutation will not be retried.');
      error.saveSucceeded = true; error.isAmbiguousOutcome = true; error.isDefinitiveFailure = false;
      error.userMessage = error.message; error.cause = cause;
      throw error;
    }
    try {
      const [workspace, contentControl, proposals] = await Promise.all([
        getWorkspace(plan.hotel_id), getContentControl(plan.hotel_id), getPartnerPropertyProposals(plan.hotel_id),
      ]);
      return { ...validated, workspace, content_control: contentControl, proposals };
    } catch (cause) {
      const error = new Error('The Partner proposal Save receipt was validated, but the canonical Admin state could not be refreshed. Refresh current state; the mutation will not be retried.');
      error.saveSucceeded = true; error.isAmbiguousOutcome = true; error.isDefinitiveFailure = false;
      error.userMessage = error.message; error.cause = cause;
      throw error;
    }
  }

  async function getSevenArchesPricingActivation() {
    if (postConversionWorkspace) return null;
    return Core.validateSevenArchesPricingActivationSnapshot(await runRpc(
      RPC.sevenArchesPricingActivation, {}, 'Load exact 7 Arches pricing activation',
    ));
  }

  async function previewSevenArchesPricingActivation(draftValue, snapshotValue) {
    const draft = Core.validateSevenArchesPricingActivationDraft(draftValue, snapshotValue);
    const preview = Core.validateSevenArchesPricingActivationPreview(await runRpc(
      RPC.previewSevenArchesPricingActivation, { p_draft: draft },
      'Review exact 7 Arches pricing activation',
    ), draft, snapshotValue);
    if (preview.changed) {
      reviewedSevenArchesPricingActivationPlans.set(preview.reviewed_plan.plan_fingerprint, {
        bytes: stableJson(preview.reviewed_plan), plan: preview.reviewed_plan,
        draft, snapshot: Core.clone(snapshotValue),
      });
    }
    return preview;
  }

  async function applySevenArchesPricingActivation(planValue, correlationId, idempotencyKey) {
    const fingerprint = String(planValue?.plan_fingerprint || '');
    const cached = reviewedSevenArchesPricingActivationPlans.get(fingerprint);
    if (!cached || cached.bytes !== stableJson(planValue)) {
      throw new Error('7 Arches pricing activation Save requires the exact server-reviewed plan from the current explicit Review.');
    }
    const plan = cached.plan;
    const correlation = correlationId == null ? Core.newUuid() : Core.normalizeUuid(correlationId);
    if (!correlation || correlation !== correlationId) {
      throw new Error('7 Arches activation correlation ID must be an exact lowercase canonical UUID.');
    }
    const idempotency = idempotencyKey == null ? Core.newUuid() : idempotencyKey;
    if (typeof idempotency !== 'string' || idempotency !== idempotency.trim()
        || !/^[A-Za-z0-9][A-Za-z0-9._:-]{7,119}$/.test(idempotency)) {
      throw new Error('7 Arches activation idempotency key must be an exact reviewed string.');
    }
    reviewedSevenArchesPricingActivationPlans.delete(fingerprint);
    let receipt;
    try {
      receipt = await runRpc(RPC.applySevenArchesPricingActivation, {
        p_reviewed_plan: plan, p_correlation_id: correlation, p_idempotency_key: idempotency,
      }, 'Save exact 7 Arches pricing activation');
    } catch (error) { throw error; }
    let validated;
    try {
      validated = Core.validateSevenArchesPricingActivationApplyResult(
        receipt, plan, correlation, idempotency,
      );
    } catch (cause) {
      const error = new Error('The activation RPC completed but its receipt could not be validated. Refresh current state; the reviewed mutation will not be retried.');
      error.saveSucceeded = true; error.isAmbiguousOutcome = true; error.isDefinitiveFailure = false;
      error.userMessage = error.message; error.cause = cause;
      throw error;
    }
    try {
      const [activation, workspace, pricingControl] = await Promise.all([
        getSevenArchesPricingActivation(), getWorkspace(plan.hotel_id), getPricingControl(plan.hotel_id),
      ]);
      const payload = plan.operation.payload;
      if (activation.status !== 'active'
          || stableJson(activation.rate_plan.name_i18n) !== stableJson(payload.rate_plan_name_i18n)
          || stableJson(activation.rate_plan.description_i18n) !== stableJson(payload.rate_plan_description_i18n)
          || stableJson(activation.shared_schedule.name_i18n) !== stableJson(payload.schedule_name_i18n)
          || activation.room_rates[0].base_nightly_rate !== payload.upper_base_nightly_rate
          || activation.room_rates[1].base_nightly_rate !== payload.ground_base_nightly_rate) {
        throw new Error('Refreshed activation state does not match the exact reviewed target.');
      }
      return { ...validated, activation, workspace, pricing_control: pricingControl };
    } catch (cause) {
      const error = new Error('The activation receipt was validated, but exact current pricing could not be refreshed. Refresh current state; the mutation will not be retried.');
      error.saveSucceeded = true; error.isAmbiguousOutcome = true; error.isDefinitiveFailure = false;
      error.userMessage = error.message; error.cause = cause;
      throw error;
    }
  }

  async function getSevenArchesReviewedPricing(hotelId = Core.SEVEN_ARCHES_PROPERTY_ID, successor = postConversionWorkspace) {
    const id = Core.normalizeUuid(hotelId);
    if (id !== Core.SEVEN_ARCHES_PROPERTY_ID) {
      throw new Error('Reviewed independent pricing is available only for the exact 7 Arches Hotel.');
    }
    return Core.validateSevenArchesReviewedPricingControl(await runRpc(
      successor ? RPC.sevenArchesReviewedPricingSuccessor : RPC.sevenArchesReviewedPricing, {}, 'Load reviewed 7 Arches pricing control',
    ), id);
  }

  async function previewSevenArchesReviewedPricing(requestValue, controlValue = null) {
    const request = Core.validateSevenArchesReviewedPricingAdminRequest(requestValue, controlValue);
    const successor = postConversionWorkspace;
    const preview = Core.validateSevenArchesReviewedPricingPreview(await runRpc(
      successor ? RPC.previewSevenArchesReviewedPricingSuccessor : RPC.previewSevenArchesReviewedPricing, { p_request: request },
      'Review 7 Arches independent pricing',
    ), request, controlValue);
    reviewedSevenArchesReviewedPricingPlans.set(preview.reviewed_plan.plan_fingerprint, {
      bytes: stableJson(preview.reviewed_plan),
      plan: preview.reviewed_plan,
      successor,
    });
    return preview;
  }

  async function applySevenArchesReviewedPricing(planValue, correlationId, idempotencyKey) {
    const fingerprint = String(planValue?.plan_fingerprint || '');
    const cached = reviewedSevenArchesReviewedPricingPlans.get(fingerprint);
    if (!cached || cached.bytes !== stableJson(planValue)) {
      throw new Error('7 Arches pricing Save requires the exact server-reviewed plan from the current explicit Review.');
    }
    const correlation = correlationId == null ? Core.newUuid() : Core.normalizeUuid(correlationId);
    const idempotency = idempotencyKey == null ? Core.newUuid() : Core.normalizeUuid(idempotencyKey);
    if (!correlation || (correlationId != null && correlation !== correlationId)
        || !idempotency || (idempotencyKey != null && idempotency !== idempotencyKey)) {
      throw new Error('7 Arches pricing correlation and idempotency IDs must be exact lowercase canonical UUIDs.');
    }
    const plan = cached.plan;
    reviewedSevenArchesReviewedPricingPlans.delete(fingerprint);
    let receipt;
    try {
      receipt = await runRpc(cached.successor ? RPC.applySevenArchesReviewedPricingSuccessor : RPC.applySevenArchesReviewedPricing, {
        p_reviewed_plan: plan,
        p_correlation_id: correlation,
        p_idempotency_key: idempotency,
      }, 'Save reviewed 7 Arches independent pricing');
    } catch (error) { throw error; }
    let validated;
    try {
      validated = Core.validateSevenArchesReviewedPricingApplyResult(
        receipt, plan, correlation, idempotency,
      );
    } catch (cause) {
      const error = new Error('The reviewed pricing RPC completed but its immutable result could not be validated. Refresh current state; the mutation will not be retried.');
      error.saveSucceeded = true; error.isAmbiguousOutcome = true; error.isDefinitiveFailure = false;
      error.userMessage = error.message; error.cause = cause;
      throw error;
    }
    try {
      const [control, pricingControl] = await Promise.all([
        getSevenArchesReviewedPricing(plan.hotel_id, cached.successor), getPricingControl(plan.hotel_id),
      ]);
      return { ...validated, control, pricing_control: pricingControl };
    } catch (cause) {
      const error = new Error('The reviewed pricing receipt was validated, but current Admin pricing state could not be refreshed. Refresh current state; the mutation will not be retried.');
      error.saveSucceeded = true; error.isAmbiguousOutcome = true; error.isDefinitiveFailure = false;
      error.userMessage = error.message; error.cause = cause;
      throw error;
    }
  }

  function normalizeContentControl(payloadValue, hotelId, options = {}) {
    const id = Core.normalizeUuid(hotelId);
    const payload = Core.asObject(payloadValue);
    const profile = Core.asObject(payload.operational_profile);
    const envelopeKeys = [
      'architecture_version', 'assignment_snapshot', 'commercial_owner', 'contract_version',
      'feature_flags', 'hotel_id', 'operational_profile', 'property_updated_at',
    ];
    const profileKeys = [
      'check_in_instructions_i18n', 'check_out_instructions_i18n', 'exists',
      'guest_instructions_i18n', 'internal_operational_notes', 'maximum_stay_nights',
      'updated_at', 'version',
    ];
    const profileVersion = Number(profile.version);
    const profileExists = profile.exists === true;
    const maximumStay = profile.maximum_stay_nights == null ? null : Number(profile.maximum_stay_nights);
    const architectureVersion = String(payload.architecture_version || '').trim();
    const featureFlags = Core.asObject(payload.feature_flags);
    const commercialOwner = payload.commercial_owner == null ? null : Core.asObject(payload.commercial_owner);
    const ownerKeys = ['can_manage_hotels', 'name', 'partner_id', 'status'];
    const requiredFlags = [
      'hotel_external_sync_enabled', 'hotel_instant_booking_enabled',
      'hotel_rooms_v2_enabled', 'hotel_stripe_connect_enabled',
    ];
    const postStripeRead = options.postStripeContentReadOnly === true;
    const i18nFields = ['guest_instructions_i18n', 'check_in_instructions_i18n', 'check_out_instructions_i18n'];
    if (JSON.stringify(Object.keys(payload).sort()) !== JSON.stringify(envelopeKeys)
        || JSON.stringify(Object.keys(profile).sort()) !== JSON.stringify(profileKeys)
        || payload.contract_version !== 'hotels_v2_admin_b_content_control_v1'
        || Core.normalizeUuid(payload.hotel_id) !== id
        || !String(payload.property_updated_at || '').trim()
        || !['legacy', 'rooms_v2'].includes(architectureVersion)
        || JSON.stringify(Object.keys(featureFlags).sort()) !== JSON.stringify(requiredFlags)
        || requiredFlags.some((key) => postStripeRead
          ? featureFlags[key] !== (key !== 'hotel_instant_booking_enabled')
          : ['hotel_rooms_v2_enabled', 'hotel_external_sync_enabled'].includes(key)
            ? typeof featureFlags[key] !== 'boolean' : featureFlags[key] !== false)
        || (commercialOwner != null && (
          JSON.stringify(Object.keys(commercialOwner).sort()) !== JSON.stringify(ownerKeys)
          || !Core.normalizeUuid(commercialOwner.partner_id)
          || typeof commercialOwner.name !== 'string'
          || typeof commercialOwner.status !== 'string'
          || typeof commercialOwner.can_manage_hotels !== 'boolean'
        ))
        || !payload.operational_profile || !payload.assignment_snapshot
        || typeof profile.exists !== 'boolean'
        || !Number.isInteger(profileVersion) || profileVersion < 0
        || (profileExists ? profileVersion < 1 : profileVersion !== 0)
        || (profileExists ? !String(profile.updated_at || '').trim() : profile.updated_at != null)
        || (maximumStay != null && (!Number.isInteger(maximumStay) || maximumStay < 1 || maximumStay > 365))
        || i18nFields.some((field) => !profile[field] || Array.isArray(profile[field]) || typeof profile[field] !== 'object'
          || Object.keys(profile[field]).some((key) => !Core.LANGUAGES.includes(key))
          || Object.values(profile[field]).some((value) => typeof value !== 'string' || value.length > 8000))
        || (profile.internal_operational_notes != null
          && (typeof profile.internal_operational_notes !== 'string' || profile.internal_operational_notes.length > 5000))) {
      throw new Error('Admin content control returned an unsupported or cross-property snapshot.');
    }
    // This successor is read-only. Permission mutation builders retain their
    // original fail-closed flag validation; no write capability is granted here.
    const assignmentSnapshot = Core.validatePartnerHotelPermissions(payload.assignment_snapshot, id,
      postStripeRead ? { postStripeContentReadOnly: true } : { contentReadOnly: true });
    if (assignmentSnapshot.property.architecture_version !== architectureVersion
        || assignmentSnapshot.property.updated_at !== String(payload.property_updated_at)
        || requiredFlags.some((key) => assignmentSnapshot.feature_flags[key] !== featureFlags[key])) {
      throw new Error('Admin content control returned inconsistent architecture, flags or property snapshot values.');
    }
    if (postStripeRead) {
      Core.normalizeOperationalAssignmentSnapshot({ ...payload, assignment_snapshot: assignmentSnapshot }, id);
    }
    return {
      ...Core.clone(payload),
      architecture_version: architectureVersion,
      feature_flags: Core.clone(featureFlags),
      commercial_owner: commercialOwner ? {
        ...Core.clone(commercialOwner),
        partner_id: Core.normalizeUuid(commercialOwner.partner_id),
      } : null,
      operational_profile: {
        ...Core.clone(profile),
        exists: profileExists,
        version: profileVersion,
        maximum_stay_nights: maximumStay,
        guest_instructions_i18n: Core.normalizeI18n(profile.guest_instructions_i18n),
        check_in_instructions_i18n: Core.normalizeI18n(profile.check_in_instructions_i18n),
        check_out_instructions_i18n: Core.normalizeI18n(profile.check_out_instructions_i18n),
        internal_operational_notes: Core.asNullableText(profile.internal_operational_notes),
      },
      assignment_snapshot: assignmentSnapshot,
    };
  }

  async function getContentControl(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id) throw new Error('A valid property ID is required.');
    return normalizeContentControl(await runRpc(RPC.contentControl, {
      p_hotel_id: id,
    }, 'Load Admin property content control'), id, { postStripeContentReadOnly: true });
  }

  async function applyWorkspacePlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    if (!id || !Array.isArray(reviewedPlan?.operations) || !reviewedPlan.operations.length) {
      throw new Error('A reviewed exact-property save plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.apply, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed Property Workspace changes');
    const payload = Core.asObject(data);
    const workspace = Core.normalizeWorkspace(payload.workspace || payload);
    if (workspace.property.id !== id) throw new Error('Saved Property Workspace returned a different property ID.');
    return { ...payload, correlation_id: payload.correlation_id || correlation, workspace };
  }

  async function createPropertyDraft(id, payload, correlationId) {
    const propertyId = Core.normalizeUuid(id) || Core.newUuid();
    const reviewedPayload = Core.asObject(Core.clone(payload || {}));
    const requiredText = ['slug', 'city', 'country', 'timezone', 'currency'];
    if (requiredText.some((field) => !String(reviewedPayload[field] || '').trim())
        || !Core.i18nText(reviewedPayload.title_i18n, 'en')
        || !/^[A-Z]{3}$/.test(String(reviewedPayload.currency || '').trim().toUpperCase())) {
      throw new Error('A reviewed slug, English name, city, country, timezone and ISO currency are required. No location value is inferred.');
    }
    try { new Intl.DateTimeFormat('en', { timeZone: String(reviewedPayload.timezone).trim() }).format(); }
    catch (_error) { throw new Error('A valid reviewed IANA timezone is required.'); }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.createProperty, {
      p_id: propertyId,
      p_payload: reviewedPayload,
      p_correlation_id: correlation,
    }, 'Create Rooms V2 property draft');
    const response = Core.asObject(data);
    const workspace = Core.normalizeWorkspace(response.workspace || response);
    if (workspace.property.id !== propertyId) throw new Error('Created property returned a different exact ID.');
    return { ...response, correlation_id: response.correlation_id || correlation, workspace };
  }

  function normalizeCalendarPayload(value) {
    const payload = Core.asObject(value);
    const property = Core.asObject(payload.property);
    const range = Core.asObject(payload.range);
    const result = {
      hotel_id: Core.normalizeUuid(payload.hotel_id || payload.property_id || property.id),
      start_date: String(payload.start_date || payload.from_date || range.from || '').trim(),
      end_date: String(payload.end_date || payload.to_date || range.to || '').trim(),
      property: Core.clone(property),
      range: Core.clone(range),
      room_types: Core.asArray(payload.room_types).map(Core.clone),
      room_rates: Core.asArray(payload.room_rates || payload.products).map(Core.clone),
      rate_rules: Core.asArray(payload.rate_rules).map(Core.clone),
      occupancy_tiers: Core.asArray(payload.occupancy_tiers).map(Core.clone),
      calendar_overrides: Core.asArray(payload.calendar_overrides).map(Core.clone),
      daily_inventory: Core.asArray(payload.daily_inventory || payload.inventory).map(Core.clone),
      daily_rates: Core.asArray(payload.daily_rates || payload.rates).map(Core.clone),
      effective_cells: Core.asArray(payload.effective_cells || payload.cells).map(Core.clone),
      activity: Core.asArray(payload.activity).map(Core.clone),
      snapshot_token: String(payload.snapshot_token || '').trim() || null,
    };
    return result;
  }

  async function getCalendar(hotelId, startDate, endDate) {
    const id = Core.normalizeUuid(hotelId);
    const from = String(startDate || '').trim();
    const to = String(endDate || '').trim();
    if (!id || !ISO_DATE.test(from) || !ISO_DATE.test(to) || to < from) {
      throw new Error('A valid exact property and calendar date range are required.');
    }
    const data = await runRpc(RPC.calendar, {
      p_hotel_id: id,
      p_start_date: from,
      p_end_date: to,
    }, 'Load Calendar & Rates');
    const calendar = normalizeCalendarPayload(data);
    if (calendar.hotel_id !== id) throw new Error('Calendar returned a different property ID.');
    if (calendar.start_date !== from || calendar.end_date !== to) {
      throw new Error('Calendar returned a different date range.');
    }
    return calendar;
  }

  async function applyCalendarPlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const from = String(reviewedPlan?.from || '').trim();
    const to = String(reviewedPlan?.to || '').trim();
    const snapshotToken = String(reviewedPlan?.snapshot_token || '').trim();
    if (!id || !ISO_DATE.test(from) || !ISO_DATE.test(to) || to < from || !snapshotToken
        || !Array.isArray(reviewedPlan?.operations) || !reviewedPlan.operations.length) {
      throw new Error('A reviewed exact-property calendar plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.applyCalendar, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed Calendar & Rates changes');
    const payload = Core.asObject(data);
    const calendar = normalizeCalendarPayload(payload.calendar || payload);
    if (calendar.hotel_id && calendar.hotel_id !== id) {
      throw new Error('Saved Calendar returned a different property ID.');
    }
    return {
      ...payload,
      correlation_id: payload.correlation_id || correlation,
      calendar: calendar.hotel_id ? calendar : null,
    };
  }

  async function getAvailabilityControl(hotelId, startDate, endDate) {
    const id = Core.normalizeUuid(hotelId);
    const from = String(startDate || '').trim();
    const to = String(endDate || '').trim();
    if (!id || !Core.isExactIsoDate(from) || !Core.isExactIsoDate(to) || to < from) {
      throw new Error('A valid exact property and availability range are required.');
    }
    const data = await runRpc(RPC.availabilityControl, {
      p_hotel_id: id,
      p_from: from,
      p_to: to,
    }, 'Load Admin availability control');
    const control = Core.normalizeAvailabilityControl(data);
    if (control.hotel_id !== id || control.from !== from || control.to !== to) {
      throw new Error('Availability control returned a different exact property or range.');
    }
    return control;
  }

  async function previewAvailabilityPlan(draft) {
    const reviewedDraft = Core.validateAvailabilityDraft(Core.clone(draft));
    const data = await runRpc(RPC.previewAvailabilityPlan, {
      p_draft: reviewedDraft,
    }, 'Preview reviewed availability changes');
    const preview = Core.validateAvailabilityPlanPreview(data, reviewedDraft);
    if (preview.hotel_id !== reviewedDraft.hotel_id) {
      throw new Error('Availability preview returned a different exact property.');
    }
    reviewedAvailabilityPlans.clear();
    reviewedAvailabilityPlans.set(preview.plan_fingerprint, JSON.stringify(preview.reviewed_plan));
    return preview;
  }

  async function applyAvailabilityControlPlan(plan, correlationId, idempotencyKey) {
    const reviewedPlan = Core.validateAvailabilityPlan(Core.clone(plan));
    const correlation = Core.normalizeUuid(correlationId);
    const idempotency = typeof idempotencyKey === 'string' ? idempotencyKey : '';
    const cachedPlan = reviewedAvailabilityPlans.get(reviewedPlan.plan_fingerprint);
    if (!correlation || correlation !== correlationId
        || idempotency !== idempotency.trim()
        || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{7,119}$/.test(idempotency)) {
      throw new Error('Availability Save requires the exact reviewed correlation and idempotency identifiers.');
    }
    if (!cachedPlan || cachedPlan !== JSON.stringify(reviewedPlan)) {
      throw new Error('Availability Save requires the exact server-reviewed plan from the current explicit Review.');
    }
    reviewedAvailabilityPlans.delete(reviewedPlan.plan_fingerprint);
    const data = await runRpc(RPC.applyAvailabilityControl, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
    }, 'Save reviewed Admin availability changes');
    return Core.validateAvailabilityApplyResult(data, reviewedPlan, correlation, idempotency);
  }

  async function previewAvailabilityStay(request) {
    const converted = postConversionWorkspace;
    const reviewedRequest = Core.validateAvailabilityStayRequest(Core.clone(request));
    const data = await runRpc(RPC.previewAvailabilityStay, {
      p_request: reviewedRequest,
    }, 'Preview authoritative available stay');
    return Core.validateAvailabilityStayPreview(data, reviewedRequest, converted);
  }

  const reviewedCoverage = new Map();
  async function getCalendarCoverageStage42(sourceId) {
    if (!sourceId || Core.normalizeUuid(sourceId) !== sourceId) throw Error('Invalid calendar source.');
    reviewedCoverage.delete(sourceId);
    const v = await runRpc('hotel_v2_admin_calendar_coverage_stage42', {p_source:sourceId}, 'Load calendar coverage');
    const exact='binding_version,can_approve,can_revoke,contract_version,coverage_from,coverage_until,current,hotel_id,revoked,source_id,source_version,version';
    if (!v || Object.keys(v).sort().join(',')!==exact || v.contract_version!=='hotel_calendar_coverage_stage42_v1'
      || v.hotel_id!==PUBLISHED_CONVERSION_HOTEL || v.source_id!==sourceId
      || !Number.isSafeInteger(v.version) || v.version<0 || !Number.isSafeInteger(v.source_version) || v.source_version<1
      || (v.binding_version!==null&&(!Number.isSafeInteger(v.binding_version)||v.binding_version<1))
      || ['current','revoked','can_approve','can_revoke'].some(k=>typeof v[k]!=='boolean')
      || ['coverage_from','coverage_until'].some(k=>v[k]!==null&&!ISO_DATE.test(v[k]))) throw Error('Invalid coverage receipt.');
    const snapshot=Object.freeze({...v});reviewedCoverage.set(sourceId,snapshot);return snapshot;
  }
  async function saveCalendarCoverageStage42(snapshot,from,until,basis,revoke=false) {
    if (!snapshot || reviewedCoverage.get(snapshot.source_id)!==snapshot || typeof revoke!=='boolean'
      || (revoke?!snapshot.can_revoke:!snapshot.can_approve)
      || (revoke?(from!==null||until!==null):(!ISO_DATE.test(from||'')||!ISO_DATE.test(until||'')||from>=until))
      || typeof basis!=='string'||basis.trim().length<1||basis.trim().length>1000) throw Error('Review current calendar coverage first.');
    reviewedCoverage.delete(snapshot.source_id);
    const v=await runRpc('hotel_v2_admin_save_calendar_coverage_stage42',{
      p_source:snapshot.source_id,p_version:snapshot.version,p_source_version:snapshot.source_version,
      p_binding_version:snapshot.binding_version,p_from:from,p_until:until,p_basis:basis.trim(),p_revoke:revoke
    },'Save reviewed calendar coverage');
    if(!v||Object.keys(v).sort().join(',')!=='revoked,source_id,version'||v.source_id!==snapshot.source_id||v.version!==snapshot.version+1||v.revoked!==revoke) throw Error('Coverage result not verified; reload before any further action.');
    return v;
  }

  async function getExternalCalendarControl(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id || id !== hotelId) throw new Error('A canonical exact property ID is required.');
    const data = await runRpc(RPC.externalCalendarControl, { p_hotel_id: id }, 'Load external calendars');
    return Core.normalizeExternalCalendarControl(data, { actorType: 'admin', hotelId: id });
  }

  async function previewExternalCalendarPlan(draft, control) {
    const reviewedDraft = Core.validateExternalCalendarDraft(Core.clone(draft), control);
    const secretUrl = reviewedDraft.intent.entity === 'ical_secret'
      && ['set', 'rotate'].includes(reviewedDraft.intent.action)
      ? reviewedDraft.intent.payload.ical_url : null;
    const data = await runRpc(RPC.previewExternalCalendarPlan, {
      p_draft: reviewedDraft,
    }, 'Review external calendar change');
    const preview = Core.validateExternalCalendarPreview(data, reviewedDraft, control);
    reviewedExternalCalendarPlans.clear();
    if (preview.reviewed_plan) {
      if (secretUrl) {
        const fingerprint = await sha256Hex(secretUrl);
        if (preview.reviewed_plan.operations[0].payload.url_fingerprint !== fingerprint) {
          throw new Error('The server-reviewed calendar URL fingerprint differs from the exact transient URL.');
        }
      }
      reviewedExternalCalendarPlans.set(preview.reviewed_plan.plan_fingerprint, {
        bytes: stableJson(preview.reviewed_plan),
        plan: preview.reviewed_plan,
        secretUrl,
      });
    }
    return preview;
  }

  async function applyExternalCalendarPlan(planValue, correlationId, idempotencyKey, icalUrl = null) {
    const plan = Core.clone(planValue);
    const correlation = Core.normalizeUuid(correlationId);
    const idempotency = Core.normalizeUuid(idempotencyKey);
    const cache = reviewedExternalCalendarPlans.get(plan?.plan_fingerprint);
    if (!correlation || correlation !== correlationId || !idempotency || idempotency !== idempotencyKey
        || !cache || cache.plan !== planValue || cache.bytes !== stableJson(plan)) {
      throw new Error('External calendar Save requires the exact unchanged server-reviewed plan and exact request IDs.');
    }
    const secretOperation = plan.operations?.[0]?.entity === 'ical_secret';
    const secretWrite = secretOperation && ['set', 'rotate'].includes(plan.operations[0].action);
    if ((secretWrite && (typeof icalUrl !== 'string' || icalUrl !== cache.secretUrl))
        || (!secretWrite && icalUrl !== null)) {
      throw new Error('External calendar Save transient URL does not match the explicit server Review.');
    }
    if (secretWrite && await sha256Hex(icalUrl) !== plan.operations[0].payload.url_fingerprint) {
      throw new Error('External calendar Save URL fingerprint changed after Review.');
    }
    reviewedExternalCalendarPlans.delete(plan.plan_fingerprint);
    const data = await runRpc(RPC.applyExternalCalendarPlan, {
      p_reviewed_plan: plan,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
      p_ical_url: secretWrite ? icalUrl : null,
    }, 'Save reviewed external calendar change');
    return Core.validateExternalCalendarApplyResult(data, {
      plan, correlationId: correlation, idempotencyKey: idempotency,
    });
  }

  async function getExternalCalendarProviderReviews(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id || id !== hotelId) throw new Error('A canonical exact property ID is required.');
    const data = await runRpc(RPC.externalCalendarProviderReviews, {
      p_hotel_id: id,
    }, 'Load Partner provider reviews');
    return Core.validateExternalCalendarProviderReviewList(data, id);
  }

  async function previewExternalCalendarPartnerProposal(proposalValue, adminReason) {
    const expectedProposal = Core.normalizeExternalCalendarProviderProposal(proposalValue, {
      status: 'pending_admin_review',
    });
    const proposal = expectedProposal.proposal_id;
    const hotel = expectedProposal.hotel_id;
    const reason = String(adminReason || '');
    if (expectedProposal.is_fresh !== true
        || reason !== reason.trim() || reason.length < 3 || reason.length > 500
        || /[\u0000-\u001f\u007f-\u009f]/u.test(reason)) {
      throw new Error('Provider proposal Review requires exact identities and a bounded Admin reason.');
    }
    const data = await runRpc(RPC.previewExternalCalendarPartnerProposal, {
      p_proposal_id: proposal,
      p_admin_reason: reason,
    }, 'Review Partner provider proposal');
    const preview = Core.validateExternalCalendarProviderAdminPreview(data, {
      proposalId: proposal, hotelId: hotel, proposal: expectedProposal,
      proposalPlanFingerprint: expectedProposal.plan_fingerprint, adminReason: reason,
    });
    reviewedExternalCalendarPartnerProposalPlans.clear();
    reviewedExternalCalendarPartnerProposalPlans.set(preview.preview.reviewed_plan.plan_fingerprint, {
      bytes: stableJson(preview.preview.reviewed_plan),
      plan: preview.preview.reviewed_plan,
      proposal: preview.proposal,
      adminReason: reason,
    });
    return preview;
  }

  async function applyExternalCalendarPartnerProposal(previewValue, correlationId, idempotencyKey) {
    const plan = previewValue?.preview?.reviewed_plan;
    const correlation = Core.normalizeUuid(correlationId);
    const idempotency = Core.normalizeUuid(idempotencyKey);
    const cached = reviewedExternalCalendarPartnerProposalPlans.get(plan?.plan_fingerprint);
    if (!correlation || correlation !== correlationId || !idempotency || idempotency !== idempotencyKey
        || !cached || cached.plan !== plan || cached.bytes !== stableJson(plan)
        || stableJson(cached.proposal) !== stableJson(previewValue?.proposal)) {
      throw new Error('Provider proposal Accept requires the exact unchanged Admin-reviewed plan and request IDs.');
    }
    reviewedExternalCalendarPartnerProposalPlans.delete(plan.plan_fingerprint);
    const data = await runRpc(RPC.applyExternalCalendarPartnerProposal, {
      p_proposal_id: cached.proposal.proposal_id,
      p_reviewed_plan: plan,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
      p_admin_reason: cached.adminReason,
    }, 'Accept Partner provider proposal');
    return Core.validateExternalCalendarProviderAdminApply(data, {
      status: 'accepted', proposalId: cached.proposal.proposal_id,
      hotelId: cached.proposal.hotel_id, proposal: cached.proposal, plan,
      adminReason: cached.adminReason,
      correlationId: correlation, idempotencyKey: idempotency,
    });
  }

  async function rejectExternalCalendarPartnerProposal(proposalValue, adminReason, correlationId, idempotencyKey) {
    const expectedProposal = Core.normalizeExternalCalendarProviderProposal(proposalValue, {
      status: 'pending_admin_review',
    });
    const proposal = expectedProposal.proposal_id;
    const hotel = expectedProposal.hotel_id;
    const correlation = Core.normalizeUuid(correlationId);
    const idempotency = Core.normalizeUuid(idempotencyKey);
    const reason = String(adminReason || '');
    if (expectedProposal.is_fresh !== true
        || !correlation || correlation !== correlationId || !idempotency || idempotency !== idempotencyKey
        || reason !== reason.trim() || reason.length < 3 || reason.length > 500
        || /[\u0000-\u001f\u007f-\u009f]/u.test(reason)) {
      throw new Error('Provider proposal Reject requires exact identities, request IDs and a bounded Admin reason.');
    }
    reviewedExternalCalendarPartnerProposalPlans.clear();
    const data = await runRpc(RPC.rejectExternalCalendarPartnerProposal, {
      p_proposal_id: proposal,
      p_admin_reason: reason,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
    }, 'Reject Partner provider proposal');
    return Core.validateExternalCalendarProviderAdminApply(data, {
      status: 'rejected', proposalId: proposal, hotelId: hotel, proposal: expectedProposal,
      correlationId: correlation, idempotencyKey: idempotency,
    });
  }

  function clearExternalCalendarReviewedPlan() {
    reviewedExternalCalendarPlans.clear();
    reviewedExternalCalendarPartnerProposalPlans.clear();
  }

  async function resolveRate(roomRateId, checkIn, checkOut, guestCount) {
    const productId = Core.normalizeUuid(roomRateId);
    const arrival = String(checkIn || '').trim();
    const departure = String(checkOut || '').trim();
    const guests = Number(guestCount);
    if (!productId || !ISO_DATE.test(arrival) || !ISO_DATE.test(departure) || departure <= arrival
        || !Number.isInteger(guests) || guests <= 0) {
      throw new Error('A valid exact rate product, stay and positive guest count are required.');
    }
    return Core.clone(await runRpc(RPC.resolveRate, {
      p_room_rate_id: productId,
      p_check_in: arrival,
      p_check_out: departure,
      p_guest_count: guests,
    }, 'Preview authoritative Hotel rate'));
  }

  async function applyGuestPolicyPlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const hasPropertyPolicy = reviewedPlan?.property_policy && typeof reviewedPlan.property_policy === 'object';
    const hasRoomPolicies = Array.isArray(reviewedPlan?.room_policies) && reviewedPlan.room_policies.length > 0;
    if (!id || (!hasPropertyPolicy && !hasRoomPolicies)) {
      throw new Error('A reviewed exact-property children-policy plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.applyGuestPolicy, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed children policy');
    const payload = Core.asObject(data);
    const workspace = Core.normalizeWorkspace(payload.workspace || payload);
    if (workspace.property.id !== id) throw new Error('Saved children policy returned a different property ID.');
    return { ...payload, correlation_id: payload.correlation_id || correlation, workspace };
  }

  async function applyRoomTypePlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const roomId = Core.normalizeUuid(reviewedPlan?.operation?.id);
    if (!id || !roomId || !['create', 'update', 'disable', 'duplicate'].includes(Core.asText(reviewedPlan?.operation?.type))) {
      throw new Error('A reviewed exact Room Type save plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.applyRoomType, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed Room Type');
    const payload = Core.asObject(data);
    const workspace = Core.normalizeWorkspace(payload.workspace || payload);
    if (workspace.property.id !== id) throw new Error('Saved Room Type returned a different property ID.');
    return { ...payload, correlation_id: payload.correlation_id || correlation, workspace };
  }

  async function saveRoomAlbum(hotelId, roomId, version, before, after) {
    if (hotelId !== PUBLISHED_CONVERSION_HOTEL || !Core.normalizeUuid(roomId)
        || !Number.isInteger(version) || !Array.isArray(before) || !Array.isArray(after)) throw new Error('Invalid album');
    const result = await runRpc('ce_admin_save_room_album', {
      p_hotel: hotelId, p_room: roomId, p_version: version, p_before: before, p_after: after,
    }, 'Save room album');
    if (result?.id !== roomId || JSON.stringify(result.gallery) !== JSON.stringify(after)) throw new Error('Album verification failed');
    return result;
  }

  async function applyPropertyControlPlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    if (!id || reviewedPlan?.contract_version !== 'hotels_v2_admin_b_property_control_v1'
        || !reviewedPlan?.expected_property_updated_at || !reviewedPlan?.reviewed_at
        || !Number.isInteger(Number(reviewedPlan?.expected_operational_profile_version))
        || Number(reviewedPlan.expected_operational_profile_version) < 0
        || !reviewedPlan?.expected_original || typeof reviewedPlan.expected_original !== 'object'
        || !reviewedPlan?.payload || typeof reviewedPlan.payload !== 'object'
        || !Object.keys(reviewedPlan.payload).length
        || JSON.stringify(Object.keys(reviewedPlan.expected_original).sort())
          !== JSON.stringify(Object.keys(reviewedPlan.payload).sort())) {
      throw new Error('A reviewed exact-property Admin control plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(id === PUBLISHED_CONVERSION_HOTEL ? RPC.applyPropertyControl114489 : RPC.applyPropertyControl, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed property control changes');
    const payload = Core.asObject(data);
    if (payload.contract_version !== 'hotels_v2_admin_b_property_control_v1'
        || Core.normalizeUuid(payload.hotel_id) !== id) {
      throw new Error('Saved property control returned an unsupported or cross-property result.');
    }
    const workspace = Core.normalizeWorkspace(payload.workspace || payload);
    if (workspace.property.id !== id) throw new Error('Saved property control returned a different property ID.');
    const contentControl = normalizeContentControl(payload.content_control, id, { postStripeContentReadOnly: id === PUBLISHED_CONVERSION_HOTEL });
    return {
      ...payload,
      correlation_id: payload.correlation_id || correlation,
      workspace,
      content_control: contentControl,
    };
  }

  async function applyRoomControlPlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const roomId = Core.normalizeUuid(reviewedPlan?.operation?.id);
    if (!id || reviewedPlan?.contract_version !== 'hotels_v2_admin_b_room_control_v1'
        || !roomId || !['create', 'update', 'disable', 'duplicate'].includes(Core.asText(reviewedPlan?.operation?.type))
        || !reviewedPlan.operation.expected_original || typeof reviewedPlan.operation.expected_original !== 'object'
        || !reviewedPlan.operation.payload || typeof reviewedPlan.operation.payload !== 'object') {
      throw new Error('A reviewed exact Room Type Admin control plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.applyRoomControl, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed Room Type control changes');
    const payload = Core.asObject(data);
    if (payload.contract_version !== 'hotels_v2_admin_b_room_control_v1'
        || Core.normalizeUuid(payload.hotel_id) !== id
        || Core.normalizeUuid(payload.room_type_id) !== roomId) {
      throw new Error('Saved Room Type control returned an unsupported or cross-property result.');
    }
    const workspace = Core.normalizeWorkspace(payload.workspace || payload);
    if (workspace.property.id !== id) throw new Error('Saved Room Type control returned a different property ID.');
    return { ...payload, correlation_id: payload.correlation_id || correlation, workspace };
  }

  async function applyOperationalAssignmentPlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const operation = Core.asObject(reviewedPlan?.operation);
    const assignmentId = Core.normalizeUuid(operation.assignment_id);
    const partnerId = Core.normalizeUuid(operation.partner_id);
    if (!id || reviewedPlan?.contract_version !== 'hotels_v2_admin_b_operational_assignment_v1'
        || !reviewedPlan?.reviewed_at || !String(reviewedPlan?.snapshot_token || '').trim()
        || !String(reviewedPlan?.expected_assignment_fingerprint || '').trim()
        || !assignmentId || !partnerId || !['assign', 'remove'].includes(Core.asText(operation.type))
        || !Number.isInteger(Number(operation.expected_staff_scope_count))
        || Number(operation.expected_staff_scope_count) < 0
        || !Array.isArray(operation.expected_staff_scope_ids)
        || operation.expected_staff_scope_ids.some((scopeId) => !Core.normalizeUuid(scopeId))
        || new Set(operation.expected_staff_scope_ids).size !== operation.expected_staff_scope_ids.length
        || JSON.stringify([...operation.expected_staff_scope_ids].sort()) !== JSON.stringify(operation.expected_staff_scope_ids)
        || operation.expected_staff_scope_ids.length !== Number(operation.expected_staff_scope_count)
        || typeof operation.expected_permission_exists !== 'boolean') {
      throw new Error('A reviewed exact operational-assignment plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const payload = Core.asObject(await runRpc(RPC.applyOperationalAssignment, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed Hotel operational assignment'));
    if (payload.contract_version !== 'hotels_v2_admin_b_operational_assignment_v1'
        || Core.normalizeUuid(payload.hotel_id) !== id
        || Core.normalizeUuid(payload.assignment_id) !== assignmentId
        || Core.normalizeUuid(payload.partner_id) !== partnerId
        || Core.asText(payload.operation) !== Core.asText(operation.type)) {
      throw new Error('Operational-assignment save returned an unsupported or cross-property result.');
    }
    const contentControl = normalizeContentControl(payload.content_control, id);
    return {
      ...payload,
      correlation_id: payload.correlation_id || correlation,
      content_control: contentControl,
    };
  }

  async function getShadowPreparationState(hotelId) {
    if (postConversionWorkspace) return null;
    if (hotelId !== Core.SEVEN_ARCHES_PROPERTY_ID) throw new Error('The exact 7 Arches Hotel is required.');
    const data = await runRpc(RPC.shadowPreparationState, { p_hotel_id: hotelId }, 'Check apartment preparation');
    const flags = data?.feature_flags;
    const statuses = ['PRE_H2B1_READY', 'SUCCESSOR_ALREADY_COMPLETE', 'BLOCKED'];
    const exactKeys = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
      && Object.keys(value).sort().join('|') === [...keys].sort().join('|');
    if (!exactKeys(data, ['contract_version', 'hotel_id', 'status', 'reasons', 'room_type_ids', 'feature_flags', 'public_booking_enabled', 'mutation_allowed'])
        || data.contract_version !== 'hotels_shadow_preparation_state_v1' || data.hotel_id !== hotelId
        || !statuses.includes(data.status) || data.public_booking_enabled !== false
        || data.mutation_allowed !== (data.status === 'PRE_H2B1_READY')
        || !Array.isArray(data.reasons) || !data.reasons.every((reason) => typeof reason === 'string' && /^[a-z0-9_]{1,120}$/.test(reason))
        || (data.status === 'BLOCKED' ? !data.reasons.length : data.reasons.length !== 0)
        || JSON.stringify(data.room_type_ids) !== JSON.stringify(['b4ef504f-cdeb-4e3c-a54d-932146ef4e94', '825c01b7-9f82-492a-9c81-9b1d5cd7acd3'])
        || !exactKeys(flags, ['hotel_rooms_v2_enabled', 'hotel_external_sync_enabled', 'hotel_instant_booking_enabled', 'hotel_stripe_connect_enabled'])
        || !Object.values(flags).every((value) => typeof value === 'boolean')
        || (data.status !== 'BLOCKED' && (flags.hotel_rooms_v2_enabled || flags.hotel_instant_booking_enabled || flags.hotel_stripe_connect_enabled))) {
      throw new Error('The server returned an invalid apartment preparation state. Preparation is blocked.');
    }
    return Core.clone(data);
  }

  async function prepareShadowRoomsSuccessor(plan, correlationId) {
    // A stale browser Review must recheck completion before any mutation. The
    // server wrapper repeats this decision under locks; never retry a write.
    const preparation = await getShadowPreparationState(plan?.hotel_id);
    if (preparation.status !== 'PRE_H2B1_READY') {
      const error = new Error(preparation.status === 'SUCCESSOR_ALREADY_COMPLETE'
        ? '2 apartments prepared. Successor configuration verified; no preparation was submitted.'
        : `Apartment preparation blocked: ${preparation.reasons.join(', ')}.`);
      error.userMessage = error.message;
      error.preparationState = preparation;
      error.preparationComplete = preparation.status === 'SUCCESSOR_ALREADY_COMPLETE';
      throw error;
    }
    return prepareLegacyShadowRooms(plan, correlationId, RPC.prepareShadowRoomsSuccessor);
  }

  async function prepareLegacyShadowRooms(plan, correlationId, preparationRpc = RPC.prepareLegacyShadowRooms) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const exactRoomIds = Core.asArray(reviewedPlan?.rooms).map((room) => Core.normalizeUuid(room?.id)).filter(Boolean);
    const expectedPolicy = Core.asObject(reviewedPlan?.expected_property_policy);
    const hasPolicySnapshot = Object.prototype.hasOwnProperty.call(expectedPolicy, 'children_policy')
      && Object.prototype.hasOwnProperty.call(expectedPolicy, 'minimum_child_age');
    if (!id || reviewedPlan?.source_contract !== Core.SEVEN_ARCHES_SOURCE_CONTRACT
        || exactRoomIds.length !== 2 || new Set(exactRoomIds).size !== 2 || !hasPolicySnapshot) {
      throw new Error('A reviewed exact two-apartment shadow preparation plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const diagnosticContext = {
      correlation_id: correlation,
      hotel_id: id,
      expected_property_updated_at: reviewedPlan.expected_property_updated_at || null,
      expected_property_policy: Core.clone(expectedPolicy),
      rooms: Core.asArray(reviewedPlan.rooms).map((room) => ({
        id: Core.normalizeUuid(room?.id) || null,
        expected_version: Number.isInteger(Number(room?.expected_version))
          ? Number(room.expected_version)
          : null,
      })),
      expected_versions: Core.clone(Core.asObject(reviewedPlan.expected_versions)),
    };
    let data;
    try {
      data = await runRpc(preparationRpc, {
        p_plan: reviewedPlan,
        p_correlation_id: correlation,
      }, 'Prepare reviewed 7 Arches shadow apartments');
    } catch (error) {
      error.diagnosticContext = diagnosticContext;
      throw error;
    }
    const payload = Core.asObject(data);
    const workspace = Core.normalizeWorkspace(payload.workspace || payload);
    if (workspace.property.id !== id) throw new Error('Prepared apartments returned a different property ID.');
    return { ...payload, correlation_id: payload.correlation_id || correlation, workspace };
  }

  async function getH3Configuration(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id) throw new Error('A valid property ID is required.');
    const data = await runRpc(RPC.h3Configuration, { p_hotel_id: id }, 'Load H3.1 booking configuration');
    const configuration = Core.normalizeH3Configuration(data);
    if ((configuration.hotel_id || configuration.property.id) !== id) {
      throw new Error('H3.1 configuration returned a different property ID.');
    }
    return configuration;
  }

  async function applyH3ConfigurationPlan(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const allowedEntities = [
      'property_configuration', 'pricing_schedule', 'rate_plan', 'allocation_rule',
      'payment_policy', 'commission_policy', 'calendar_source',
    ];
    if (!id || !reviewedPlan?.expected_property_updated_at
        || !Array.isArray(reviewedPlan?.operations) || !reviewedPlan.operations.length) {
      throw new Error('A reviewed exact-property H3.1 configuration plan is required.');
    }
    reviewedPlan.operations.forEach((operation) => {
      if (!Core.normalizeUuid(operation?.id)
          || !allowedEntities.includes(Core.asText(operation?.entity))
          || !['create', 'update', 'disable'].includes(Core.asText(operation?.type))
          || !Number.isInteger(Number(operation?.expected_version))
          || (operation.type === 'create' && Number(operation.expected_version) !== 0)
          || (operation.type !== 'create' && operation.entity !== 'property_configuration'
            && Number(operation.expected_version) < 1)) {
        throw new Error('Every H3.1 operation requires an exact ID, action and optimistic version.');
      }
      if ((operation.entity === 'property_configuration'
          && (operation.type !== 'update' || Number(operation.expected_version) !== 0))
          || (['pricing_schedule', 'rate_plan'].includes(operation.entity) && operation.type !== 'update')) {
        throw new Error('This H3.1 entity supports reviewed exact updates only.');
      }
      if (['allocation_rule', 'payment_policy'].includes(operation.entity)
          && operation.type !== 'create' && !Core.asText(operation.expected_children_fingerprint)) {
        throw new Error('Reviewed aggregate updates require their fresh child fingerprint.');
      }
    });
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.applyH3Configuration, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed H3.1 booking configuration');
    const payload = Core.asObject(data);
    const configuration = Core.normalizeH3Configuration(payload.configuration || payload.h3_1_configuration || payload);
    if ((configuration.hotel_id || configuration.property.id) !== id) {
      throw new Error('Saved H3.1 configuration returned a different property ID.');
    }
    return { ...payload, correlation_id: payload.correlation_id || correlation, configuration };
  }

  async function getLegacyPricingPromotionPreview(hotelId) {
    if (postConversionWorkspace) return null;
    const id = Core.normalizeUuid(hotelId);
    if (!id) throw new Error('A valid property ID is required.');
    const data = await runRpc(RPC.legacyPricingPromotionPreview, {
      p_hotel_id: id,
    }, 'Load legacy-to-H3 pricing preparation');
    const preview = Core.validateLegacyPricingPromotionPreview(data);
    if (preview.hotel_id !== id) throw new Error('Pricing preparation returned a different property ID.');
    return preview;
  }

  async function applyLegacyPricingPromotion(plan, correlationId) {
    const reviewedPlan = Core.clone(plan);
    const id = Core.normalizeUuid(reviewedPlan?.hotel_id);
    if (id !== Core.SEVEN_ARCHES_PROPERTY_ID
        || reviewedPlan?.decision !== 'promote_room_schedule_to_reviewed'
        || reviewedPlan?.acknowledge_pricing_occupancy_mapping !== true
        || !Core.asText(reviewedPlan?.snapshot_token)
        || !Object.keys(Core.asObject(reviewedPlan?.expected)).length) {
      throw new Error('A reviewed exact 7 Kamares pricing-promotion plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const data = await runRpc(RPC.applyLegacyPricingPromotion, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
    }, 'Save reviewed legacy-to-H3 pricing preparation');
    const payload = Core.asObject(data);
    if (payload.hotel_id && Core.normalizeUuid(payload.hotel_id) !== id) {
      throw new Error('Saved pricing preparation returned a different property ID.');
    }
    return { ...payload, correlation_id: payload.correlation_id || correlation };
  }

  async function getPartnerHotelPermissions(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id) throw new Error('A valid property ID is required.');
    const data = await runRpc(RPC.partnerHotelPermissions, {
      p_hotel_id: id,
    }, 'Load Partner & Access permissions');
    return Core.validatePartnerHotelPermissions(data, id);
  }

  async function applyPartnerHotelPermissionsPlan(plan, correlationId, idempotencyKey) {
    const reviewedPlan = Core.clone(plan);
    const hotelId = Core.normalizeUuid(reviewedPlan?.hotel_id);
    const assignmentId = Core.normalizeUuid(reviewedPlan?.assignment_id);
    const partnerId = Core.normalizeUuid(reviewedPlan?.partner_id);
    const capabilities = Core.asObject(reviewedPlan?.capabilities);
    const exactCapabilityKeys = Core.normalizeStringSet(Object.keys(capabilities));
    if (reviewedPlan?.contract_version !== Core.H3_2A_PARTNER_PERMISSIONS_CONTRACT
        || reviewedPlan?.decision !== 'apply_partner_hotel_permissions'
        || !hotelId || !assignmentId || !partnerId
        || !Core.asText(reviewedPlan?.reviewed_at)
        || !Core.asText(reviewedPlan?.snapshot_token)
        || !Core.asText(reviewedPlan?.expected_assignment_fingerprint)
        || !Number.isInteger(Number(reviewedPlan?.expected_permission_version))
        || Number(reviewedPlan.expected_permission_version) < 0
        || JSON.stringify(exactCapabilityKeys) !== JSON.stringify(Core.normalizeStringSet(Core.HOTEL_PARTNER_CAPABILITIES))
        || Core.HOTEL_PARTNER_CAPABILITIES.some((key) => typeof capabilities[key] !== 'boolean')) {
      throw new Error('A reviewed exact-assignment Partner & Access plan is required.');
    }
    const correlation = Core.normalizeUuid(correlationId) || Core.newUuid();
    const idempotency = Core.normalizeUuid(idempotencyKey) || Core.newUuid();
    const data = await runRpc(RPC.applyPartnerHotelPermissions, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
    }, 'Save reviewed Partner & Access permissions');
    const payload = Core.asObject(data);
    if (payload.ok !== true
        || payload.contract_version !== Core.H3_2A_PARTNER_PERMISSIONS_CONTRACT
        || payload.decision !== 'apply_partner_hotel_permissions'
        || Core.normalizeUuid(payload.hotel_id) !== hotelId
        || Core.normalizeUuid(payload.assignment_id) !== assignmentId
        || Core.normalizeUuid(payload.partner_id) !== partnerId
        || Core.normalizeUuid(payload.correlation_id) !== correlation
        || Core.normalizeUuid(payload.idempotency_key) !== idempotency) {
      throw new Error('Saved Partner & Access permissions returned a different exact assignment.');
    }
    const snapshot = Core.validatePartnerHotelPermissions(payload.snapshot, hotelId);
    const savedAssignment = snapshot.assignments.find((entry) => entry.assignment_id === assignmentId);
    if (!savedAssignment
        || JSON.stringify(savedAssignment.permission.capabilities) !== JSON.stringify(Core.normalizeHotelPartnerCapabilities(capabilities))) {
      throw new Error('Saved Partner & Access permissions were not confirmed by the fresh exact-assignment snapshot.');
    }
    return {
      ...payload,
      correlation_id: correlation,
      idempotency_key: idempotency,
      snapshot,
    };
  }

  async function uploadRoomGallery(propertySlug, roomId, files) {
    const optimizedUploader = typeof window !== 'undefined' && window.HotelsV2AdminMedia?.uploadRoomGallery;
    const safeSlug = Core.asText(propertySlug).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '');
    const exactRoomId = Core.normalizeUuid(roomId);
    if (!safeSlug || !exactRoomId) throw new Error('Property slug and exact Room Type ID are required for upload.');
    if (typeof optimizedUploader !== 'function') {
      throw new Error('The optimized exact Room Type media uploader is unavailable. No raw Storage upload was attempted.');
    }
    return optimizedUploader(safeSlug, exactRoomId, files);
  }

  async function getPricingControl(hotelId) {
    const id = Core.normalizeUuid(hotelId);
    if (!id) throw new Error('A valid property ID is required.');
    let snapshot = await runRpc(RPC.pricingControl, {
      p_hotel_id: id,
    }, 'Load Admin pricing control');
    // Never accept a changed historical hash without a new, server-verified
    // exact published receipt projection. This is a read, not a save retry.
    if (id === PUBLISHED_CONVERSION_HOTEL
        && snapshot?.hotel_id === id && snapshot?.property?.id === id
        && snapshot?.property?.architecture_version === 'rooms_v2'
        && snapshot?.legacy_safety?.legacy_pricing_fingerprint !== Core.SEVEN_KAMARES_LEGACY_PRICING_FINGERPRINT) {
      snapshot = await runRpc('hotel_v2_admin_get_published_pricing_control_v1', {
        p_hotel_id: id,
      }, 'Verify published pricing receipt and current prices');
    }
    return Core.validatePricingControl(snapshot, id);
  }

  async function getCapabilityLifecycle() {
    return Core.validateCapabilityLifecycle(await runRpc('hotel_v2_admin_get_capability_lifecycle_114490', {},
      'Load audited Hotels capability lifecycle'), null, true);
  }

  function validateStripePlatformReadiness(value) {
    const keys = 'blocked_reason,checked_at,contract_version,expires_at,observed_at,ready,request_id,state';
    const states = ['MISSING', 'NOT_READY', 'STALE', 'READY'];
    const timestamp = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(s) && Number.isFinite(Date.parse(s));
    if (!value || Object.keys(value).sort().join() !== keys
        || value.contract_version !== 'hotels_stripe_platform_readiness_admin_v1'
        || !states.includes(value.state) || value.ready !== (value.state === 'READY')
        || !timestamp(value.observed_at)) throw new Error('Stripe platform readiness response is invalid.');
    const reasons = { MISSING: 'attestation_missing', NOT_READY: 'attestation_invalid', STALE: 'attestation_expired', READY: null };
    if (value.blocked_reason !== reasons[value.state]) throw new Error('Stripe readiness reason is inconsistent.');
    if (value.state === 'MISSING') {
      if ([value.request_id, value.checked_at, value.expires_at].some(v => v !== null)) throw new Error('Missing attestation contains unexpected metadata.');
    } else {
      if (!value.request_id || Core.normalizeUuid(value.request_id) !== value.request_id) throw new Error('Stripe attestation identity is invalid.');
      const invalidTime = value.state === 'NOT_READY' && value.checked_at === null && value.expires_at === null;
      if (!invalidTime && (!timestamp(value.checked_at) || !timestamp(value.expires_at)
          || Date.parse(value.expires_at) - Date.parse(value.checked_at) !== 900000)) throw new Error('Stripe attestation TTL is invalid.');
      if ((value.state === 'READY' && Date.parse(value.expires_at) <= Date.parse(value.observed_at))
          || (value.state === 'STALE' && Date.parse(value.expires_at) > Date.parse(value.observed_at))) throw new Error('Stripe attestation age is inconsistent.');
    }
    return value;
  }

  async function getStripePlatformReadiness() {
    return validateStripePlatformReadiness(await runRpc('hotel_v2_admin_get_stripe_platform_readiness_114486', {}, 'Load Stripe platform readiness'));
  }

  let stripeVerificationPending = false;
  async function verifyStripePlatformConfiguration() {
    if (stripeVerificationPending) throw new Error('Stripe configuration verification is already pending.');
    stripeVerificationPending = true;
    try {
      const client = await getClient();
      const { data, error } = await client.functions.invoke('hotels-stripe-connect', { body: { action: 'verify_platform_configuration' } });
      if (error || !data || Object.keys(data).sort().join() !== 'account_connected,capability_enabled_by_this_request,configuration_verified,contract_version'
          || data.contract_version !== 'hotels_standard_connect_server_v1' || data.configuration_verified !== true
          || data.account_connected !== false || data.capability_enabled_by_this_request !== false) throw new Error('Configuration verification was not confirmed.');
      // Independent authoritative reads, never an inferred local READY state.
      const readiness = await getStripePlatformReadiness();
      const lifecycle = await getCapabilityLifecycle();
      const stripe = lifecycle.capabilities.find(row => row.key === 'stripe');
      if (!readiness.ready || stripe.blocked_reasons.length !== 0) throw new Error('Fresh platform readiness was not confirmed.');
      return { readiness, lifecycle };
    } catch (_) {
      throw new Error('Configuration verification or refresh failed. No automatic retry. Reload authoritative state before another decision.');
    } finally { stripeVerificationPending = false; }
  }

  function validatePartnerStripeAuthorization(value, partnerId) {
    const keys = value && Object.keys(value).sort().join();
    const accountPresent = keys === 'account_exists,account_status,contract_version,enabled,partner_id,platform_enabled,version';
    if (!value || (!accountPresent && keys !== 'contract_version,enabled,partner_id,platform_enabled,version')
        || value.contract_version !== 'hotels_v2_partner_stripe_authorization_control_v1'
        || value.partner_id !== partnerId || !Number.isSafeInteger(value.version) || value.version < 0
        || typeof value.enabled !== 'boolean' || typeof value.platform_enabled !== 'boolean') {
      throw new Error('Partner Stripe authorization could not be verified. No decision is available.');
    }
    if (accountPresent && (typeof value.account_exists !== 'boolean'
        || !['NOT_CONNECTED', 'ONBOARDING_INCOMPLETE', 'CONNECTED', 'RESTRICTED', 'ACTION_REQUIRED', 'DISABLED'].includes(value.account_status)
        || value.account_exists !== (value.account_status !== 'NOT_CONNECTED'))) {
      throw new Error('Partner Stripe account state could not be verified.');
    }
    return value;
  }

  async function getPartnerStripeAuthorization(partnerId) {
    if (!Core.normalizeUuid(partnerId) || Core.normalizeUuid(partnerId) !== partnerId) throw new Error('An exact Partner UUID is required.');
    return validatePartnerStripeAuthorization(await runRpc('hotel_v2_admin_get_partner_stripe_onboarding_authorization',
      { p_partner_id: partnerId }, 'Load audited Partner Stripe authorization'), partnerId);
  }

  const submittedStripeDecisions = new WeakSet();
  async function setPartnerStripeAuthorization(draft) {
    if (!draft || typeof draft !== 'object' || submittedStripeDecisions.has(draft)
        || Core.normalizeUuid(draft.partnerId) !== draft.partnerId || !draft.partnerId
        || typeof draft.enabled !== 'boolean' || !Number.isSafeInteger(draft.expectedVersion) || draft.expectedVersion < 0
        || typeof draft.reason !== 'string' || draft.reason !== draft.reason.trim()
        || draft.reason.length < 10 || draft.reason.length > 1000 || draft.confirmed !== true) {
      throw new Error('An exact Partner, version, reason and separate confirmation are required. Never reuse a submitted decision.');
    }
    // Claim this intent before awaiting so a double submission cannot issue two writes.
    submittedStripeDecisions.add(draft);
    const fresh = await getPartnerStripeAuthorization(draft.partnerId);
    if (fresh.version !== draft.expectedVersion || fresh.enabled === draft.enabled) {
      throw new Error('Partner authorization changed or is unchanged. Nothing was submitted; load and review fresh state.');
    }
    const result = await runRpc('hotel_v2_admin_set_partner_stripe_onboarding_authorization', {
      p_partner_id: draft.partnerId, p_enabled: draft.enabled, p_expected_version: draft.expectedVersion,
      p_request_id: Core.newUuid(), p_reason: draft.reason,
    }, 'Explicit Partner Stripe authorization decision');
    if (!result || Object.keys(result).sort().join() !== 'contract_version,current_enabled,current_version,enabled,partner_id,replayed,version'
        || result.contract_version !== 'hotels_v2_partner_stripe_authorization_result_v1'
        || result.partner_id !== draft.partnerId || result.version !== draft.expectedVersion + 1
        || result.current_version !== result.version || result.enabled !== draft.enabled
        || result.current_enabled !== draft.enabled || result.replayed !== false) {
      throw new Error('Authorization result is unverified. Do not retry the decision; inspect fresh read-only state.');
    }
    return result;
  }

  async function setCapabilityLifecycle(draft) {
    if (!draft || !['rooms', 'stripe'].includes(draft.capability) || typeof draft.enabled !== 'boolean'
        || !Number.isSafeInteger(draft.expectedVersion) || draft.expectedVersion < 0
        || typeof draft.reason !== 'string' || draft.reason.trim() !== draft.reason
        || draft.reason.length < 10 || draft.reason.length > 1000 || draft.confirmed !== true) {
      throw new Error('An exact capability, version, reason and explicit confirmation are required.');
    }
    const fresh = await getCapabilityLifecycle();
    const target = fresh.capabilities.find((row) => row.key === draft.capability);
    if (fresh.version !== draft.expectedVersion || target.enabled === draft.enabled
        || (draft.enabled && target.blocked_reasons.length)) throw new Error('Capability state changed or prerequisites are not satisfied. Nothing was submitted.');
    // One request only. Never retry a lost mutation response automatically.
    const result = await runRpc('hotel_v2_admin_set_capability_lifecycle', {
      p_capability: draft.capability, p_enabled: draft.enabled, p_expected_version: draft.expectedVersion,
      p_request_id: Core.newUuid(), p_reason: draft.reason, p_confirmation: 'CONFIRM_HOTELS_CAPABILITY_CHANGE',
    }, 'Explicit Hotels capability decision');
    if (!result || Object.keys(result).sort().join() !== 'current,decision_version,replayed'
        || typeof result.replayed !== 'boolean' || result.decision_version !== draft.expectedVersion + 1) {
      throw new Error('Capability result could not be verified. Do not retry; inspect the audit state.');
    }
    Core.validateCapabilityLifecycle(result.current, null, true);
    const expectedFlags = { ...fresh.feature_flags,
      [draft.capability === 'rooms' ? 'hotel_rooms_v2_enabled' : 'hotel_stripe_connect_enabled']: draft.enabled };
    if (result.current.version !== result.decision_version
        || Object.keys(expectedFlags).some((key) => result.current.feature_flags[key] !== expectedFlags[key])) {
      throw new Error('Capability decision target could not be verified. Do not retry; inspect the audit state.');
    }
    return result;
  }

  async function applyPricingControlPlan(plan, correlationId, idempotencyKey) {
    const reviewedPlan = Core.validatePricingControlPlan(plan);
    const correlation = correlationId === undefined || correlationId === null
      ? Core.newUuid()
      : Core.normalizeUuid(correlationId);
    if (!correlation) throw new Error('Pricing correlation ID must be an exact UUID; an invalid supplied ID is never replaced.');
    const idempotency = idempotencyKey === undefined || idempotencyKey === null
      ? Core.newUuid()
      : idempotencyKey;
    if (typeof idempotency !== 'string'
        || idempotency !== idempotency.trim()
        || idempotency.length < 8 || idempotency.length > 120
        || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(idempotency)) {
      throw new Error('Pricing idempotency key must be an exact reviewed string; an invalid supplied key is never replaced.');
    }
    const data = Core.asObject(await runRpc(RPC.applyPricingControl, {
      p_plan: reviewedPlan,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
    }, 'Save reviewed pricing changes'));
    const exactResponseKeys = [
      'contract_version', 'hotel_id', 'correlation_id', 'idempotency_key',
      'replayed', 'changed', 'activity', 'pricing_control',
    ];
    if (JSON.stringify(Object.keys(data).sort()) !== JSON.stringify(exactResponseKeys.sort())
        || data.contract_version !== Core.PRICING_CONTROL_CONTRACT
        || Core.normalizeUuid(data.hotel_id) !== reviewedPlan.hotel_id
        || Core.normalizeUuid(data.correlation_id) !== correlation
        || typeof data.idempotency_key !== 'string'
        || data.idempotency_key !== idempotency
        || typeof data.changed !== 'boolean'
        || typeof data.replayed !== 'boolean'
        || !Array.isArray(data.activity)
        || data.activity.some((entry) => !entry || typeof entry !== 'object' || Array.isArray(entry))) {
      throw new Error('Saved pricing control returned a different exact request identity.');
    }
    const activityKeys = [
      'id', 'entity_type', 'entity_id', 'action', 'correlation_id', 'actor_type',
      'actor_id', 'source', 'created_at', 'before_state', 'after_state',
    ];
    const exactActivityEntity = {
      rate_plan: 'rate_plan',
      room_rate: 'room_rate',
      pricing_schedule: 'pricing_schedule',
      room_rate_tier_set: 'occupancy_tier',
      rate_rule: 'rate_rule',
      exact_date_price: 'calendar_override',
      allocation_rule: 'allocation_rule',
      property_pricing_default: 'property_pricing_default',
    };
    const expectedActivityAction = (operation) => (
      operation.entity === 'pricing_schedule' && operation.action === 'clone'
        ? 'duplicate'
        : operation.action
    );
    const operationForActivity = (activity) => reviewedPlan.operations.find((operation) => (
      exactActivityEntity[operation.entity] === activity.entity_type
      && operation.id === Core.normalizeUuid(activity.entity_id)
      && expectedActivityAction(operation) === activity.action
    ));
    const validJsonState = (value) => value === null
      || (typeof value === 'object' && !Array.isArray(value));
    if (data.activity.some((activity) => (
      JSON.stringify(Object.keys(Core.asObject(activity)).sort()) !== JSON.stringify([...activityKeys].sort())
      || !Core.normalizeUuid(activity.id)
      || !Core.normalizeUuid(activity.entity_id)
      || Core.normalizeUuid(activity.correlation_id) !== correlation
      || activity.actor_type !== 'admin'
      || !Core.normalizeUuid(activity.actor_id)
      || activity.source !== 'hotels_v2_admin_c_pricing_control'
      || typeof activity.created_at !== 'string' || !Number.isFinite(Date.parse(activity.created_at))
      || !validJsonState(activity.before_state) || !validJsonState(activity.after_state)
      || !operationForActivity(activity)
    )) || (data.changed === false && data.activity.length > 0)
      || (data.changed === true && data.activity.length === 0)) {
      throw new Error('Saved pricing control returned invalid or unrelated activity receipts.');
    }
    const pricingControl = Core.validatePricingControl(data.pricing_control, reviewedPlan.hotel_id);
    const receiptActivityProbe = Core.clone(data.pricing_control);
    receiptActivityProbe.recent_activity = Core.clone(data.activity);
    Core.validatePricingControl(receiptActivityProbe, reviewedPlan.hotel_id);
    if (data.replayed !== true && data.activity.some((activity) => !pricingControl.recent_activity.some((recent) => (
      JSON.stringify(recent) === JSON.stringify(activity)
    )))) {
      throw new Error('Saved pricing activity was not present in the exact sanitized pricing snapshot.');
    }
    const collectionFor = (entity) => ({
      rate_plan: pricingControl.rate_plans,
      room_rate: pricingControl.room_rates,
      pricing_schedule: pricingControl.pricing_schedules,
      room_rate_tier_set: pricingControl.room_rates,
      rate_rule: pricingControl.rate_rules,
      exact_date_price: pricingControl.exact_date_prices,
      allocation_rule: pricingControl.allocation_rules,
      property_pricing_default: pricingControl.property_pricing_default
        ? [pricingControl.property_pricing_default] : [],
    }[entity] || []);
    const exactDateDeletionConfirmed = (operation) => operation.entity === 'exact_date_price'
      && operation.action === 'disable'
      && data.activity.some((activity) => activity.entity_type === 'calendar_override'
        && Core.normalizeUuid(activity.entity_id) === operation.id
        && activity.action === 'disable' && activity.after_state === null);
    if (reviewedPlan.operations.some((operation) => !collectionFor(operation.entity)
      .some((entry) => Core.normalizeUuid(entry.id) === operation.id)
      && !exactDateDeletionConfirmed(operation))) {
      throw new Error('Saved pricing control did not return every exact reviewed mutation target.');
    }
    const withoutVersions = (value) => JSON.parse(JSON.stringify(value, (key, nested) => (
      key === 'version' ? undefined : nested
    )));
    for (const operation of reviewedPlan.operations) {
      const saved = collectionFor(operation.entity)
        .find((entry) => Core.normalizeUuid(entry.id) === operation.id) || null;
      if (operation.action === 'disable') {
        const disabled = operation.entity === 'exact_date_price'
          ? (!saved || saved.pricing_configured === false)
          : operation.entity === 'rate_rule'
            ? saved?.is_active === false
            : saved?.lifecycle_status === 'disabled';
        if (!disabled) throw new Error('Saved pricing control did not confirm the reviewed disable state.');
        continue;
      }
      if (operation.action === 'clone') {
        const savedState = Core.pricingBusinessState('pricing_schedule', saved, {
          id: operation.id, hotelId: reviewedPlan.hotel_id,
        });
        const savedSource = pricingControl.pricing_schedules
          .find((entry) => entry.id === Core.normalizeUuid(operation.payload.source_schedule_id));
        const pairedRelink = reviewedPlan.operations.find((candidate) => candidate.entity === 'room_rate'
          && candidate.action === 'update'
          && Core.normalizeUuid(candidate.payload.pricing_schedule_id) === operation.id);
        const expectedLinkedIds = pairedRelink ? [pairedRelink.id] : [];
        const expectedTiers = operation.payload.tiers.map((tier) => ({ ...Core.clone(tier) }));
        if (!savedSource
            || savedState.code !== operation.payload.code
            || JSON.stringify(savedState.name_i18n) !== JSON.stringify(operation.payload.name_i18n)
            || savedState.sharing_mode !== operation.payload.sharing_mode
            || savedState.lifecycle_status !== 'draft'
            || savedState.application_scope !== savedSource.application_scope
            || savedState.currency !== savedSource.currency
            || savedState.maximum_party_size !== savedSource.maximum_party_size
            || savedState.minimum_billable_occupancy !== savedSource.minimum_billable_occupancy
            || JSON.stringify([...saved.linked_room_rate_ids].sort()) !== JSON.stringify(expectedLinkedIds.sort())
            || JSON.stringify(withoutVersions(savedState.tiers)) !== JSON.stringify(withoutVersions(expectedTiers))) {
          throw new Error('Saved pricing control did not confirm the exact reviewed schedule clone.');
        }
        continue;
      }
      const savedState = Core.pricingBusinessState(operation.entity,
        operation.entity === 'room_rate_tier_set'
          ? { ...saved, tiers: saved.independent_tiers }
          : saved,
        { id: operation.id, hotelId: reviewedPlan.hotel_id, create: operation.action === 'create' });
      if (JSON.stringify(withoutVersions(savedState)) !== JSON.stringify(withoutVersions(operation.payload))) {
        throw new Error('Saved pricing control did not confirm every exact reviewed business value.');
      }
    }
    let currentPricingControl = pricingControl;
    if (data.replayed === true) {
      try {
        currentPricingControl = await getPricingControl(reviewedPlan.hotel_id);
      } catch (cause) {
        const refreshError = new Error('The stored pricing save receipt was validated, but the current pricing state could not be refreshed. Check current state; the mutation will not be retried.');
        refreshError.isAmbiguousOutcome = true;
        refreshError.isDefinitiveFailure = false;
        refreshError.userMessage = refreshError.message;
        refreshError.cause = cause;
        throw refreshError;
      }
    }
    return {
      contract_version: data.contract_version,
      hotel_id: reviewedPlan.hotel_id,
      correlation_id: correlation,
      idempotency_key: idempotency,
      changed: data.changed,
      replayed: data.replayed,
      activity: data.activity,
      pricing_control: currentPricingControl,
    };
  }

  async function previewPricingQuote(request) {
    const converted = postConversionWorkspace;
    const reviewedRequest = Core.validatePricingPreviewRequest(request);
    return Core.validatePricingPreview(await runRpc(RPC.previewPricingQuote, {
      p_request: reviewedRequest,
    }, 'Preview server pricing'), reviewedRequest, converted);
  }

  return Object.freeze({
    setPostConversionWorkspace,
    getPublishedArchitectureConversion,
    applyPublishedArchitectureConversion,
    validatePublishedConversionReadiness,
    RPC,
    getClient,
    getCapabilityLifecycle,
    getStripePlatformReadiness,
    verifyStripePlatformConfiguration,
    getPartnerStripeAuthorization,
    setPartnerStripeAuthorization,
    setCapabilityLifecycle,
    listProperties,
    getPublishedBookingRuntime,
    getWorkspace,
    getBookingsPaymentsPresentation,
    getPaymentEscalations114494,
    previewCancellationV1,
    cancelConfirmedV1,
    getPartnerPropertyProposals,
    getRoomPhotoProposals,
    decideRoomPhotoProposal,
    previewPartnerPropertyProposalPlan,
    applyPartnerPropertyProposalPlan,
    getSevenArchesPricingActivation,
    previewSevenArchesPricingActivation,
    applySevenArchesPricingActivation,
    getSevenArchesReviewedPricing,
    previewSevenArchesReviewedPricing,
    applySevenArchesReviewedPricing,
    getContentControl,
    applyWorkspacePlan,
    createPropertyDraft,
    getCalendar,
    applyCalendarPlan,
    getAvailabilityControl,
    previewAvailabilityPlan,
    applyAvailabilityControlPlan,
    previewAvailabilityStay,
    getExternalCalendarControl,
    getCalendarCoverageStage42,
    saveCalendarCoverageStage42,
    previewExternalCalendarPlan,
    applyExternalCalendarPlan,
    getExternalCalendarProviderReviews,
    previewExternalCalendarPartnerProposal,
    applyExternalCalendarPartnerProposal,
    rejectExternalCalendarPartnerProposal,
    clearExternalCalendarReviewedPlan,
    resolveRate,
    applyGuestPolicyPlan,
    applyRoomTypePlan,
    saveRoomAlbum,
    applyPropertyControlPlan,
    applyRoomControlPlan,
    applyOperationalAssignmentPlan,
    prepareLegacyShadowRooms,
    getShadowPreparationState,
    prepareShadowRoomsSuccessor,
    getH3Configuration,
    applyH3ConfigurationPlan,
    getLegacyPricingPromotionPreview,
    applyLegacyPricingPromotion,
    getPartnerHotelPermissions,
    applyPartnerHotelPermissionsPlan,
    uploadRoomGallery,
    getPricingControl,
    applyPricingControlPlan,
    previewPricingQuote,
  });
});
