(function attachHotelsV2PartnerWorkspaceRepository(root, factory) {
  const api = factory(root.HotelsV2PartnerWorkspaceCore);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HotelsV2PartnerWorkspaceRepository = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function createHotelsV2PartnerWorkspaceRepository(Core) {
  'use strict';

  if (!Core) throw new Error('HotelsV2PartnerWorkspaceCore is required.');

  const RPC = Object.freeze({
    workspace: 'hotel_v2_partner_get_workspace',
    workspace114493: 'hotel_v2_partner_get_workspace_114493',
    previewContent: 'hotel_v2_partner_preview_content_plan',
    previewContentStage40: 'hotel_v2_partner_preview_content_plan_stage40',
    applyContent: 'hotel_v2_partner_apply_content_plan',
    applyContentStage40: 'hotel_v2_partner_apply_content_plan_stage40',
    previewRoomPhotosStage41: 'hotel_v2_partner_preview_room_photos_stage41',
    applyRoomPhotosStage41: 'hotel_v2_partner_apply_room_photos_stage41',
    applyPropertyNoticeStage41: 'hotel_v2_partner_apply_property_notice_stage41',
    getRoomPhotoReviewStage41: 'hotel_v2_partner_get_room_photo_review_stage41',
    removeRoomPhotoStorageStage41: 'hotel_v2_partner_remove_room_photo_storage_stage41',
    previewPricing: 'hotel_v2_partner_preview_pricing_plan',
    applyPricing: 'hotel_v2_partner_apply_pricing_plan',
    previewSevenArchesPricingProposal: 'hotel_v2_partner_preview_seven_arches_pricing_proposal',
    previewSevenArchesPricingProposal114493: 'hotel_v2_partner_preview_seven_arches_pricing_proposal_114493',
    submitSevenArchesPricingProposal: 'hotel_v2_partner_submit_seven_arches_pricing_proposal',
    submitSevenArchesPricingProposal114493: 'hotel_v2_partner_submit_seven_arches_pricing_proposal_114493',
    sevenArchesPricingControl: 'hotel_v2_partner_get_seven_arches_reviewed_pricing_114488',
    sevenArchesPricingControl114493: 'hotel_v2_partner_get_seven_arches_reviewed_pricing_114493',
    previewCommercialStay: 'hotel_v2_partner_preview_commercial_stay',
    calendarMonth: 'ce_partner_calendar_month',
    previewAvailability: 'hotel_v2_partner_preview_availability_plan',
    applyAvailability: 'hotel_v2_partner_apply_availability_plan',
    externalCalendarControl: 'hotel_v2_partner_get_external_calendar_control',
    externalCalendarControl114493: 'hotel_v2_partner_get_external_calendar_control_114493',
    previewExternalCalendar: 'hotel_v2_partner_preview_external_calendar_plan',
    previewExternalCalendar114493: 'hotel_v2_partner_preview_external_calendar_plan_114493',
    submitExternalCalendarProposal: 'hotel_v2_partner_apply_external_calendar_plan',
    submitExternalCalendarProposal114493: 'hotel_v2_partner_apply_external_calendar_plan_114493',
    pendingRequests114497: 'hotel_v2_partner_pending_requests_114497',
    acceptRequest114497: 'hotel_v2_partner_accept_request_114497',
    declineRequest114497: 'hotel_v2_partner_decline_request_114497',
    applyExternalCalendarDirect114496: 'hotel_v2_partner_apply_external_calendar_direct_114496',
    externalCalendarDirectCapability114496: 'hotel_v2_partner_external_calendar_direct_capability_114496',
  });

  const reviewedPlans = new Map();
  const workspaceRanges = new Map();
  const currentWorkspaces = new Map();
  const reviewedExternalCalendarPlans = new Map();
  const reviewedSevenArchesPricingPlans = new Map();
  const currentRequestOnlyOrders = new Map();
  const workspaceLoads = new Map();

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
      : (typeof window !== 'undefined' ? (window.sb || window.__SB__) : null);
    if (!client || typeof client.rpc !== 'function') throw new Error('Partner Hotel database connection is not available.');
    return client;
  }

  function exactUuid(value, label) {
    return Core.requireCanonicalUuid(value, label);
  }

  function exactDate(value, label) {
    return Core.requireIsoDate(value, label);
  }

  function planKey(domain, plan) {
    return `${domain}:${plan.partner_id}:${plan.hotel_id}:${plan.plan_fingerprint}`;
  }

  function stable(value) {
    if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value);
  }

  function errorText(error) {
    return [error?.code, error?.message, error?.details, error?.hint].filter(Boolean).join(' ').trim();
  }

  function toPartnerError(error, domain, context = {}) {
    const raw = errorText(error) || 'Partner Hotel request failed.';
    const key = raw.toLowerCase();
    const wrapped = new Error(raw);
    wrapped.code = String(error?.code || 'PARTNER_HOTEL_ERROR');
    wrapped.domain = domain;
    wrapped.rpcName = context.rpcName || null;
    wrapped.httpStatus = Number.isInteger(context.httpStatus) ? context.httpStatus : null;
    wrapped.isWorkspace114493NotInstalled = context.rpcName === RPC.workspace114493
      && context.httpStatus === 404 && error?.code === 'PGRST202'
      && /schema cache/i.test(raw)
      && /^(?:could not find the function|function)\s+(?:public\.)?hotel_v2_partner_get_workspace_114493(?=[\s(]|$)/i.test(error.message || '');
    wrapped.isStale = /(?:stale|snapshot|version|review_expired|permission_changed|assignment_changed)/.test(key);
    wrapped.isAmbiguousOutcome = /(?:timeout|network|fetch|connection|gateway|econn|abort)/.test(key)
      && !/(?:invalid|denied|forbidden|unauthorized|stale|conflict)/.test(key);
    wrapped.isDefinitiveFailure = !wrapped.isAmbiguousOutcome;
    if (wrapped.isWorkspace114493NotInstalled) {
      wrapped.userMessage = `The Partner workspace RPC ${RPC.workspace114493} is unavailable in the API schema cache. No fallback was attempted.`;
    } else if (wrapped.isStale) {
      wrapped.userMessage = 'The exact Partner Hotel state changed after Review. Reload it and prepare a fresh explicit Review; nothing was retried.';
    } else if (/(?:permission|assignment|forbidden|unauthorized|denied)/.test(key)) {
      wrapped.userMessage = 'This exact Hotel assignment no longer permits that action. No change was saved.';
    } else if (/(?:commission|payment|deposit|owner|partner_assignment|public_activation|architecture|smuggl)/.test(key)) {
      wrapped.userMessage = 'The request contained protected commercial or public fields. No change was saved.';
    } else if (wrapped.isAmbiguousOutcome) {
      wrapped.userMessage = 'The Save result is not yet known. Nothing was retried. Reload the exact workspace and inspect activity before deciding again.';
    } else {
      wrapped.userMessage = raw;
    }
    return wrapped;
  }

  async function call(name, payload, domain) {
    // Deliberately one request only. Mutations are never automatically retried.
    const { data, error, status } = await getClient().rpc(name, payload);
    if (error) throw toPartnerError(error, domain, { rpcName: name, httpStatus: status });
    return Array.isArray(data) && data.length === 1 ? data[0] : data;
  }

  async function getWorkspace(partnerId, hotelId, from, to) {
    const expectedPartnerId = exactUuid(partnerId, 'partner_id');
    const expectedHotelId = exactUuid(hotelId, 'hotel_id');
    const start = exactDate(from, 'from');
    const end = exactDate(to, 'to');
    const payload = {
      p_partner_id: expectedPartnerId,
      p_hotel_id: expectedHotelId,
      p_from: start,
      p_to: end,
    };
    const expected = { partnerId: expectedPartnerId, hotelId: expectedHotelId, from: start, to: end };
    const workspaceKey = expectedPartnerId+':'+expectedHotelId;
    const loadToken = Symbol('workspace-load');
    workspaceLoads.set(workspaceKey, loadToken);
    currentRequestOnlyOrders.delete(workspaceKey);
    currentWorkspaces.delete(workspaceKey);
    workspaceRanges.delete(workspaceKey);
    let workspace;
    if (expectedHotelId === Core.PUBLISHED_ARCHITECTURE_TARGET) {
      // The converted target requires its real installed-path successor. Never
      // retry the frozen legacy guard or query raw tables when it is unavailable.
      workspace = Core.validateWorkspace114492(await call(RPC.workspace114493, payload, 'workspace'), expected);
    } else {
      workspace = Core.validateWorkspace(await call(RPC.workspace, payload, 'workspace'), expected);
    }
    if (workspaceLoads.get(workspaceKey) !== loadToken) throw new Error('The workspace load was superseded.');
    workspaceLoads.delete(workspaceKey);
    workspaceRanges.set(workspaceKey, { from: start, to: end });
    currentWorkspaces.set(workspaceKey, workspace);
    return workspace;
  }

  // The server checks this exact assignment again inside each write transaction.
  function approvalRevision(current, partnerId, hotelId, mode) {
    if (!current || currentWorkspaces.get(`${partnerId}:${hotelId}`) !== current) return null;
    if (mode?.hotel_id !== hotelId || mode.partner_id !== partnerId
        || mode.assignment_id !== current.assignment.id || mode.permission_version !== current.assignment.permission_version
        || mode.approval_required !== false) return null;
    return exactUuid(mode.revision, 'approval_revision');
  }

  function readApproval(partnerId, hotelId) {
    return call('ce_hotel_approval', { p_hotel: hotelId, p_partner: partnerId }, 'workspace');
  }

  async function getApproval(partnerId, hotelId) {
    const current = currentWorkspaces.get(`${partnerId}:${hotelId}`);
    if (!current || hotelId !== Core.PUBLISHED_ARCHITECTURE_TARGET) return null;
    return approvalRevision(current, partnerId, hotelId, await readApproval(partnerId, hotelId));
  }

  async function getWorkspaceAndApproval(partnerId, hotelId, from, to) {
    exactUuid(partnerId, 'partner_id');
    exactUuid(hotelId, 'hotel_id');
    exactDate(from, 'from');
    exactDate(to, 'to');
    // Run independent reads together. A failed or outdated approval read never
    // enables direct publishing, and must not hide an otherwise valid workspace.
    const [workspace, mode] = await Promise.all([
      getWorkspace(partnerId, hotelId, from, to),
      hotelId === Core.PUBLISHED_ARCHITECTURE_TARGET ? readApproval(partnerId, hotelId).catch(() => null) : null,
    ]);
    if (currentWorkspaces.get(`${partnerId}:${hotelId}`) !== workspace) throw new Error('The workspace load was superseded.');
    let revision = null;
    if (mode) {
      try { revision = approvalRevision(workspace, partnerId, hotelId, mode); }
      catch { /* Invalid revision: require review. */ }
    }
    return { workspace, revision };
  }

  // Existing 111500, exact-partner, non-PII operational context; no table fallback.
  const BOOKING_HISTORY_RPC = 'partner_get_hotel_booking_operational_context';
  const BOOKING_HISTORY_LIMIT = 1000;
  async function getBookingHistory(partnerId, hotelId, from, to) {
    const partner = exactUuid(partnerId, 'partner_id');
    const hotel = exactUuid(hotelId, 'hotel_id');
    const start = exactDate(from, 'from');
    const end = exactDate(to, 'to');
    const days = (Date.parse(end+'T00:00:00Z') - Date.parse(start+'T00:00:00Z')) / 86400000;
    if (!Number.isInteger(days) || days < 0 || days > 1096) throw new Error('Invalid booking history dates.');
    const key = partner+':'+hotel;
    const workspace = currentWorkspaces.get(key);
    if (!workspace || workspace.assignment?.capabilities?.process_bookings !== true || workspace.sections?.bookings?.available !== true) {
      throw new Error('The exact Hotel booking history is unavailable.');
    }
    // Do not use call(): its singleton-array unwrapping is for object RPCs.
    const {data,error,status} = await getClient().rpc(BOOKING_HISTORY_RPC, {
      p_partner_id:partner, p_booking_ids:null, p_hotel_ids:[hotel],
      p_start_date:start, p_end_date:end, p_limit:BOOKING_HISTORY_LIMIT,
    });
    if (currentWorkspaces.get(key) !== workspace) throw new Error('The booking history read was superseded.');
    if (error) throw toPartnerError(error,'booking_history',{rpcName:BOOKING_HISTORY_RPC,httpStatus:status});
    if (!Array.isArray(data) || data.length > BOOKING_HISTORY_LIMIT) throw new Error('Invalid booking history response.');
    const keys = 'fulfillment_id,booking_id,hotel_id,arrival_date,departure_date,nights,num_adults,num_children,total_price,base_price,final_price,extras_price,selected_extras,room_type_id,room_type_name,rate_plan_id,rate_plan_name,cancellation_policy_type,room_inventory_units,status,currency'.split(',').sort().join(',');
    const seen = new Set();
    const rows = data.map(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).sort().join(',') !== keys || row.hotel_id !== hotel) throw new Error('Invalid or foreign booking history row.');
      const id = exactUuid(row.booking_id,'booking_id');
      exactUuid(row.fulfillment_id,'fulfillment_id');
      const arrival = exactDate(row.arrival_date,'arrival_date'), departure = exactDate(row.departure_date,'departure_date');
      // Same inclusive overlap as the existing SQL; not a new availability calculation.
      if (seen.has(id) || departure <= arrival || departure < start || arrival > end) throw new Error('Duplicate or out-of-range booking history row.');
      seen.add(id);
      const count = v => v === null || (Number.isSafeInteger(v) && v >= 0);
      if (!count(row.num_adults) || !count(row.num_children) || !(row.total_price === null || (typeof row.total_price === 'number' && Number.isFinite(row.total_price) && row.total_price >= 0)) || typeof row.currency !== 'string' || !/^[A-Z]{3}$/.test(row.currency)) throw new Error('Invalid booking history values.');
      const roomName = {};
      for (const lang of ['en','pl','he']) {
        const v = row.room_type_name?.[lang];
        if (typeof v === 'string' && v.trim() && v.length <= 250) roomName[lang] = v;
      }
      return {booking_id:id,arrival_date:arrival,departure_date:departure,
        guest_count:row.num_adults === null || row.num_children === null ? null : row.num_adults+row.num_children,
        total_price:row.total_price,currency:row.currency,room_name_i18n:roomName,
        status:['pending','confirmed','completed','cancelled'].includes(row.status)?row.status:'unknown'};
    });
    rows.sort((a,b)=>b.arrival_date.localeCompare(a.arrival_date)||a.booking_id.localeCompare(b.booking_id));
    return {from:start,to:end,rows,limitReached:data.length===BOOKING_HISTORY_LIMIT};
  }

  async function getBookingsPaymentsPresentation(partnerId, hotelId, options = {}) {
    exactUuid(partnerId, 'partner_id');
    const expectedHotelId = exactUuid(hotelId, 'hotel_id');
    const settings = options && typeof options === 'object' ? options : { limit: options };
    const boundedLimit = Number(settings.limit ?? 100);
    if (!Number.isInteger(boundedLimit) || boundedLimit < 1 || boundedLimit > 200) {
      throw new Error('Bookings presentation limit must be between 1 and 200.');
    }
    const Presentation = typeof globalThis !== 'undefined'
      ? globalThis.HotelsV2WorkspaceHelp
      : null;
    if (!Presentation?.unavailablePresentation) {
      throw new Error('Bookings and Payments presentation validator is unavailable.');
    }
    const presentationOptions = {
      hotelId: expectedHotelId,
      scope: 'partner',
      bookingsVisible: settings.bookingsVisible === true,
      paymentsVisible: false,
      fullBookingManagement: settings.fullBookingManagement === true,
      fullPaymentManagement: settings.fullPaymentManagement === true,
      upcomingBookings: null,
    };
    return settings.availability && Presentation.presentationFromAvailability
      ? Presentation.presentationFromAvailability({
        hotelId: expectedHotelId, scope: 'partner',
        bookingsVisible: presentationOptions.bookingsVisible,
        paymentsVisible: false,
        fullBookingManagement: presentationOptions.fullBookingManagement,
        fullPaymentManagement: presentationOptions.fullPaymentManagement,
        upcomingBookings: null,
        availability: settings.availability,
        rooms: settings.availability.room_types || settings.rooms || [],
      })
      : Presentation.unavailablePresentation({ ...presentationOptions, bookingsVisible: false });
  }

  async function preview(domain, draft, revision) {
    const names = {
      content: RPC.previewContent,
      pricing: RPC.previewPricing,
      availability: RPC.previewAvailability,
    };
    if (!names[domain]) throw new Error('Unsupported Partner Hotel review domain.');
    const cleanDraft = Core.validateDraft(domain, draft);
    const current = currentWorkspaces.get(`${cleanDraft.partner_id}:${cleanDraft.hotel_id}`);
    if (!current) throw new Error('Load the exact Partner Hotel workspace before Review.');
    const exactProperty = domain === 'content' && cleanDraft.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && ['property_content', 'property_photos'].includes(cleanDraft.intent?.entity);
    const roomPhotos = domain === 'content' && cleanDraft.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && cleanDraft.intent?.entity === 'room_photos';
    const direct = revision && cleanDraft.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
      && (domain === 'availability' || (domain === 'content' && !roomPhotos && !exactProperty));
    const value = direct
      ? await call('ce_partner_hotel_direct_preview', { p_draft: cleanDraft, p_revision: exactUuid(revision, 'approval_revision') }, domain)
      : await call(roomPhotos ? RPC.previewRoomPhotosStage41 : exactProperty ? RPC.previewContentStage40 : names[domain], { p_draft: cleanDraft }, domain);
    const result = Core.validatePlanPreview(domain, value, cleanDraft, current);
    const plan = result.reviewed_plan;
    if (result.changed) {
      if (!current || plan.assignment_id !== current.assignment.id
          || plan.permission_version !== current.assignment.permission_version
          || plan.access_snapshot_token !== current.assignment.access_snapshot_token) {
        throw new Error('Server Review is not bound to the exact loaded Partner assignment and permission version.');
      }
      const key = planKey(domain, plan);
      reviewedPlans.set(key, { bytes: stable(plan), plan });
    }
    return result;
  }

  async function apply(domain, reviewedPlan, correlationId, idempotencyKey, revision) {
    const names = {
      content: RPC.applyContent,
      pricing: RPC.applyPricing,
      availability: RPC.applyAvailability,
    };
    if (!names[domain]) throw new Error('Unsupported Partner Hotel Save domain.');
    const plan = Core.validateReviewedPlan(domain, reviewedPlan);
    const correlation = exactUuid(correlationId, 'correlation_id');
    const idempotency = exactUuid(idempotencyKey, 'idempotency_key');
    const key = planKey(domain, plan);
    const cached = reviewedPlans.get(key);
    if (!cached || cached.plan !== reviewedPlan || cached.bytes !== stable(reviewedPlan)) {
      throw new Error('Only the exact unchanged server-reviewed Partner Hotel plan can be saved. Run Review again.');
    }
    let value;
    try {
      const exactProperty = domain === 'content' && plan.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && ['property_content', 'property_photos'].includes(plan.operations?.[0]?.entity);
      const roomPhotos = domain === 'content' && plan.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && plan.operations?.[0]?.entity === 'room_photos';
      const direct = revision && plan.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET && ['content', 'availability'].includes(domain);
      value = await call(direct ? 'ce_partner_hotel_direct_save' : roomPhotos ? RPC.applyRoomPhotosStage41 : exactProperty ? RPC.applyPropertyNoticeStage41 : names[domain], {
        ...(direct ? { p_revision: exactUuid(revision, 'approval_revision') } : {}),
        p_reviewed_plan: plan,
        p_correlation_id: correlation,
        p_idempotency_key: idempotency,
      }, domain);
    } finally {
      reviewedPlans.delete(key);
    }
    let receipt;
    try {
      receipt = Core.validateApplyResult(domain, value, { plan, correlationId: correlation, idempotencyKey: idempotency });
    } catch (error) {
      const wrapped = error instanceof Error ? error : new Error(String(error));
      wrapped.saveSucceeded = true;
      wrapped.isAmbiguousOutcome = false;
      wrapped.userMessage = 'Save returned success, but its exact receipt could not be verified. Nothing was retried. Reload the workspace and inspect activity.';
      throw wrapped;
    }
    const range = workspaceRanges.get(`${plan.partner_id}:${plan.hotel_id}`);
    if (!range) {
      const error = new Error('Save completed, but the exact workspace refresh range is unavailable. Reload before another action; nothing was retried.');
      error.saveSucceeded = true;
      error.isAmbiguousOutcome = false;
      error.userMessage = error.message;
      throw error;
    }
    try {
      const workspace = await getWorkspace(plan.partner_id, plan.hotel_id, range.from, range.to);
      if (workspace.assignment.id !== plan.assignment_id
          || workspace.assignment.permission_version !== plan.permission_version
          || workspace.assignment.access_snapshot_token !== plan.access_snapshot_token) {
        throw new Error('The exact Partner permission changed during Save refresh.');
      }
      return Object.freeze({ ...receipt, workspace });
    } catch (error) {
      const wrapped = error instanceof Error ? error : new Error(String(error));
      wrapped.saveSucceeded = true;
      wrapped.isAmbiguousOutcome = false;
      wrapped.userMessage = 'Save completed, but the refreshed exact workspace could not be verified. Nothing was retried. Reload before another action.';
      throw wrapped;
    }
  }

  async function previewCommercialStay(request) {
    const clean = Core.validateCommercialStayRequest(request);
    const value = await call(RPC.previewCommercialStay, { p_request: clean }, 'commercial_stay');
    return Core.validateCommercialStayPreview(value, clean);
  }

  async function previewSevenArchesPricingProposal(draft) {
    const current = currentWorkspaces.get(`${draft?.partner_id}:${draft?.hotel_id}`);
    const cleanDraft = Core.validateSevenArchesReviewedPricingDraft(draft, current);
    const rpc = cleanDraft.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
      ? RPC.previewSevenArchesPricingProposal114493 : RPC.previewSevenArchesPricingProposal;
    const value = await call(rpc, { p_draft: cleanDraft }, 'seven_arches_pricing');
    const preview = Core.validateSevenArchesReviewedPricingPreview(value, cleanDraft, current);
    const plan = preview.reviewed_plan;
    reviewedSevenArchesPricingPlans.clear();
    reviewedSevenArchesPricingPlans.set(plan.plan_fingerprint, {
      bytes: stable(plan),
      plan,
    });
    return preview;
  }

  async function getSevenArchesPricingControl(partnerId, hotelId) {
    const expectedPartnerId = exactUuid(partnerId, 'partner_id');
    const expectedHotelId = exactUuid(hotelId, 'hotel_id');
    const current = currentWorkspaces.get(`${expectedPartnerId}:${expectedHotelId}`);
    if (!current) throw new Error('Load the exact Partner Hotel workspace before reviewed pricing control.');
    const rpc = expectedHotelId === Core.PUBLISHED_ARCHITECTURE_TARGET
      ? RPC.sevenArchesPricingControl114493 : RPC.sevenArchesPricingControl;
    const value = await call(rpc, {
      p_partner_id: expectedPartnerId,
      p_hotel_id: expectedHotelId,
    }, 'seven_arches_pricing');
    return Core.validateSevenArchesReviewedPricingControl(value, current);
  }

  async function submitSevenArchesPricingProposal(planValue, correlationId, idempotencyKey, revision) {
    const correlation = exactUuid(correlationId, 'correlation_id');
    const idempotency = exactUuid(idempotencyKey, 'idempotency_key');
    const cache = reviewedSevenArchesPricingPlans.get(planValue?.plan_fingerprint);
    if (!cache || cache.plan !== planValue || cache.bytes !== stable(planValue)) {
      throw new Error('Only the exact unchanged server-reviewed 7 Arches pricing proposal can be submitted. Run Preview again.');
    }
    const direct = revision && planValue.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET;
    let value;
    try {
      const rpc = planValue.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
        ? RPC.submitSevenArchesPricingProposal114493 : RPC.submitSevenArchesPricingProposal;
      value = await call(direct ? 'ce_partner_hotel_direct_save' : rpc, {
        ...(direct ? { p_revision: exactUuid(revision, 'approval_revision') } : {}),
        p_reviewed_plan: planValue,
        p_correlation_id: correlation,
        p_idempotency_key: idempotency,
      }, 'seven_arches_pricing');
    } finally {
      reviewedSevenArchesPricingPlans.delete(planValue.plan_fingerprint);
    }
    try {
      if (direct && (value?.published !== true || value.revision !== revision || value.proposal_id !== value.submission?.proposal_id)) {
        throw new Error('Unverified price publication.');
      }
      const receipt = Core.validateSevenArchesReviewedPricingSubmit(direct ? value.submission : value, {
        plan: planValue,
        correlationId: correlation,
        idempotencyKey: idempotency,
      });
      return direct ? { ...receipt, status: 'accepted', changed: true } : receipt;
    } catch (error) {
      const wrapped = error instanceof Error ? error : new Error(String(error));
      wrapped.saveSucceeded = true;
      wrapped.isAmbiguousOutcome = false;
      wrapped.userMessage = direct ? 'Refresh to check the current prices before trying again.' : 'Proposal submission returned success, but its exact pending-review receipt could not be verified. Nothing was retried.';
      throw wrapped;
    }
  }

  async function rateCalendar(partnerId,workspace,revision,op,data) {
    const partner=exactUuid(partnerId,'partner_id'),hotel=exactUuid(workspace.hotel_id,'hotel_id');
    const key=partner+':'+hotel;
    if(currentWorkspaces.get(key)!==workspace || !workspace.assignment.access_snapshot_token ||
       workspace.assignment.capabilities.manage_prices!==true || !['list','review','save'].includes(op)) {
      throw new Error('Current pricing access required.');
    }
    const result=await call('ce_partner_rate_calendar',{
      p_partner:partner,p_hotel:hotel,p_access:workspace.assignment.access_snapshot_token,
      p_revision:revision,p_op:op,p_data:data
    },'pricing');
    if(currentWorkspaces.get(key)!==workspace||result?.hotel!==hotel)throw new Error('Expired workspace.');
    return result;
  }

  async function reservations(partnerId,workspace,revision,op,data) {
    const partner=exactUuid(partnerId,'partner_id'),hotel=exactUuid(workspace.hotel_id,'hotel_id');
    const key=partner+':'+hotel;
    if(currentWorkspaces.get(key)!==workspace || !workspace.assignment.access_snapshot_token ||
       workspace.sections?.bookings?.available!==true || workspace.assignment.capabilities.process_bookings!==true ||
       !['list','week','review','save'].includes(op) ||
       (['review','save'].includes(op) && (workspace.assignment.capabilities.manage_availability!==true ||
        workspace.assignment.capabilities.request_booking_changes!==true))) {
      throw new Error('Current booking access required.');
    }
    const result=await call('ce_partner_reservations',{
      p_partner:partner,p_hotel:hotel,p_access:workspace.assignment.access_snapshot_token,
      p_revision:revision,p_op:op,p_data:data
    },'bookings');
    if(currentWorkspaces.get(key)!==workspace||result?.hotel!==hotel)throw new Error('Expired workspace.');
    return result;
  }

  async function stayDesk(partnerId, workspace, revision, op, data) {
    const partner = exactUuid(partnerId,'partner_id'), hotel = exactUuid(workspace.hotel_id,'hotel_id');
    const key = partner+':'+hotel;
    const permission = op === 'rules' || data.kind === 'notes' ? 'edit_property_content' : 'manage_availability';
    if (currentWorkspaces.get(key) !== workspace || !workspace.assignment.access_snapshot_token ||
        workspace.assignment.capabilities[permission] !== true || !['month','rules','review','save'].includes(op)) {
      throw new Error('Current workspace required.');
    }
    const result = await call('ce_partner_stay_desk', {
      p_partner:partner,p_hotel:hotel,p_access:workspace.assignment.access_snapshot_token,
      p_revision:revision,p_op:op,p_data:data
    },permission === 'manage_availability' ? 'availability' : 'content');
    if (currentWorkspaces.get(key) !== workspace) throw new Error('Expired workspace.');
    return result;
  }

  async function getCalendarMonth(partnerId, hotelId, start, end) {
    const partner = exactUuid(partnerId, 'partner_id');
    const hotel = exactUuid(hotelId, 'hotel_id');
    const key = partner + ':' + hotel;
    const workspace = currentWorkspaces.get(key);
    if (!workspace || workspace.assignment.capabilities.manage_availability !== true || !workspace.assignment.access_snapshot_token)
      throw new Error('Current calendar access is required.');
    const from = exactDate(start, 'from');
    const to = exactDate(end, 'to');
    const last = new Date(from + 'T12:00:00Z');
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    if (!from.endsWith('-01') || to !== last.toISOString().slice(0, 10)) throw new Error('Invalid calendar month.');
    const data = await call(RPC.calendarMonth, {
      p_partner: partner, p_hotel: hotel, p_start: from, p_access: workspace.assignment.access_snapshot_token,
    }, 'availability');
    if (currentWorkspaces.get(key) !== workspace || data?.hotel_id !== hotel || data.from !== from || data.to !== to)
      throw new Error('Calendar response is out of date or belongs to another assignment.');
    return data;
  }

  async function getExternalCalendarControl(partnerId, hotelId) {
    const expectedPartnerId = exactUuid(partnerId, 'partner_id');
    const expectedHotelId = exactUuid(hotelId, 'hotel_id');
    const workspace = currentWorkspaces.get(`${expectedPartnerId}:${expectedHotelId}`);
    if (!workspace || workspace.assignment.capabilities.manage_availability !== true) {
      throw new Error('Load the exact Partner Hotel assignment with manage_availability before external calendars.');
    }
    const rpc = expectedHotelId === Core.PUBLISHED_ARCHITECTURE_TARGET
      ? RPC.externalCalendarControl114493 : RPC.externalCalendarControl;
    const value = await call(rpc, {
      p_partner_id: expectedPartnerId,
      p_hotel_id: expectedHotelId,
    }, 'external_calendar');
    return Core.normalizeExternalCalendarControl(value, {
      partnerId: expectedPartnerId,
      hotelId: expectedHotelId,
      assignmentId: workspace.assignment.id,
      permissionVersion: workspace.assignment.permission_version,
      accessSnapshotToken: workspace.assignment.access_snapshot_token,
    });
  }

  async function getExternalCalendarDirectCapability114496(partnerId, hotelId) {
    const partner = exactUuid(partnerId, 'partner_id');
    const hotel = exactUuid(hotelId, 'hotel_id');
    if (hotel !== Core.PUBLISHED_ARCHITECTURE_TARGET) return false;
    const value = await call(RPC.externalCalendarDirectCapability114496, {
      p_partner_id: partner, p_hotel_id: hotel,
    }, 'external_calendar');
    if (value?.contract_version !== 'hotels_v2_calendar_direct_capability_114496_v1'
      || value.partner_id !== partner || value.hotel_id !== hotel
      || typeof value.can_apply !== 'boolean') {
      throw new Error('Invalid direct calendar capability.');
    }
    return value.can_apply;
  }

  async function previewExternalCalendarPlan(draft, control) {
    const cleanDraft = Core.buildExternalCalendarDraft(control, draft.intent);
    if (stable(cleanDraft) !== stable(draft)) {
      throw new Error('External calendar Review requires the exact loaded access and snapshot tokens.');
    }
    const secretUrl = cleanDraft.intent.entity === 'ical_secret'
      && ['set', 'rotate'].includes(cleanDraft.intent.action)
      ? cleanDraft.intent.payload.ical_url : null;
    const rpc = cleanDraft.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
      ? RPC.previewExternalCalendar114493 : RPC.previewExternalCalendar;
    const value = await call(rpc, { p_draft: cleanDraft }, 'external_calendar');
    const preview = Core.validateExternalCalendarPreview(value, cleanDraft, control);
    reviewedExternalCalendarPlans.clear();
    if (preview.reviewed_plan) {
      if (secretUrl && await sha256Hex(secretUrl) !== preview.reviewed_plan.operations[0].payload.url_fingerprint) {
        throw new Error('The server-reviewed calendar URL fingerprint differs from the exact transient URL.');
      }
      reviewedExternalCalendarPlans.set(preview.reviewed_plan.plan_fingerprint, {
        bytes: stable(preview.reviewed_plan),
        plan: preview.reviewed_plan,
        secretUrl,
      });
    }
    return preview;
  }

  async function submitExternalCalendarProposal(planValue, correlationId, idempotencyKey, icalUrl = null) {
    const plan = planValue;
    const correlation = exactUuid(correlationId, 'correlation_id');
    const idempotency = exactUuid(idempotencyKey, 'idempotency_key');
    const cache = reviewedExternalCalendarPlans.get(plan?.plan_fingerprint);
    if (!cache || cache.plan !== planValue || cache.bytes !== stable(plan)) {
      throw new Error('Only the exact unchanged server-reviewed external-calendar plan can be submitted. Run Review again.');
    }
    const secretOperation = plan.operations?.[0]?.entity === 'ical_secret';
    const secretWrite = secretOperation && ['set', 'rotate'].includes(plan.operations[0].action);
    if ((secretWrite && (typeof icalUrl !== 'string' || icalUrl !== cache.secretUrl))
        || (!secretWrite && icalUrl !== null)
        || (secretWrite && await sha256Hex(icalUrl) !== plan.operations[0].payload.url_fingerprint)) {
      throw new Error('The transient calendar URL changed after Review. Run Review again.');
    }
    reviewedExternalCalendarPlans.delete(plan.plan_fingerprint);
    cache.secretUrl = null;
    const rpc = plan.hotel_id === Core.PUBLISHED_ARCHITECTURE_TARGET
      ? RPC.submitExternalCalendarProposal114493 : RPC.submitExternalCalendarProposal;
    const value = await call(rpc, {
      p_reviewed_plan: plan,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
      p_ical_url: secretWrite ? icalUrl : null,
    }, 'external_calendar');
    try {
      return Core.validateExternalCalendarPartnerProposalSubmit(value, {
        plan, correlationId: correlation, idempotencyKey: idempotency,
      });
    } catch (error) {
      const wrapped = error instanceof Error ? error : new Error(String(error));
      wrapped.saveSucceeded = true;
      wrapped.isAmbiguousOutcome = false;
      wrapped.userMessage = 'Provider proposal submission returned success, but its exact pending-review receipt could not be verified. Nothing was retried.';
      throw wrapped;
    }
  }


  const REQUEST_ONLY_PILOT='9b6d99a0-923a-4fbc-be54-c066e856e6ca';

  function requireRequestOnlyPartner(partnerId, hotelId) {
    const partner=exactUuid(partnerId,'partner_id');
    const hotel=exactUuid(hotelId,'hotel_id');
    const workspace=currentWorkspaces.get(partner+':'+hotel);
    if (hotel!==REQUEST_ONLY_PILOT
      || !workspace
      || workspace.assignment.capabilities.process_bookings!==true) {
      throw new Error('This exact Partner Hotel assignment cannot process request-only bookings.');
    }
    return {partner,hotel,workspace};
  }

  async function getRequestOnlyCapability114497(hotelId) {
    const hotel = exactUuid(hotelId, 'hotel_id');
    if (hotel !== REQUEST_ONLY_PILOT) return null;
    const value = await call('hotel_v2_public_request_capability_114497', {}, 'booking_requests');
    if (!value || Array.isArray(value) || Object.keys(value).sort().join(',') !== 'can_submit,contract_version,hotel_id'
      || value.contract_version !== 'hotels_v2_public_request_only_capability_114497_v1'
      || value.hotel_id !== hotel || typeof value.can_submit !== 'boolean') {
      throw new Error('Invalid request-only capability.');
    }
    return value.can_submit;
  }

  async function listPendingRequests114497(partnerId, hotelId) {
    const {partner,hotel,workspace}=requireRequestOnlyPartner(partnerId,hotelId);
    const key=partner+':'+hotel, pending=new Set();
    currentRequestOnlyOrders.set(key,pending);
    const value=await call(RPC.pendingRequests114497,{p_partner_id:partner},'booking_requests');
    if (!value
      || value.contract_version!=='hotels_v2_partner_pending_requests_114497_v1'
      || value.hotel_id!==hotel || value.partner_id!==partner
      || !Array.isArray(value.requests)||value.requests.length>100) {
      throw new Error('Request inbox returned an invalid scoped read contract.');
    }
    const ids=new Set();
    const requests=value.requests.map(item=>{
      if (!item||!Core.requireCanonicalUuid(item.order_id,'order_id')
        || !Core.requireCanonicalUuid(item.booking_id,'booking_id')
        || item.status!=='request_pending'
        || exactDate(item.departure_date,'departure_date')<=exactDate(item.arrival_date,'arrival_date')
        || item.currency!=='EUR' || !Number.isFinite(item.total_price) || item.total_price<0
        || !Array.isArray(item.room_allocation) || ![1,2].includes(item.room_allocation.length)
        || new Set(item.room_allocation.map(r=>r?.room_type_id)).size!==item.room_allocation.length
        || item.room_allocation.some(r=>!workspace.rooms.some(room=>room.id===r?.room_type_id)
            || !Number.isInteger(r.allocated_guests) || r.allocated_guests<1 || r.allocated_guests>4)
        || ids.has(item.order_id)) {
        throw new Error('Request inbox contains an invalid order.');
      }
      ids.add(item.order_id);
      // The pending inbox is an operational view, not a customer-contact API.
      // Do not retain contact or unexpected fields even with an older backend.
      return Object.freeze({
        order_id:item.order_id,booking_id:item.booking_id,status:item.status,
        arrival_date:item.arrival_date,departure_date:item.departure_date,
        currency:item.currency,total_price:item.total_price,
        room_allocation:Object.freeze(item.room_allocation.map(r=>Object.freeze({
          room_type_id:r.room_type_id,allocated_guests:r.allocated_guests
        })))
      });
    });
    if(currentRequestOnlyOrders.get(key)!==pending || currentWorkspaces.get(key)!==workspace)
      throw new Error('The request inbox was superseded.');
    currentRequestOnlyOrders.set(key,ids);
    return Object.freeze(requests);
  }

  async function acceptRequest114497(partnerId,hotelId,orderId) {
    const {partner,hotel}=requireRequestOnlyPartner(partnerId,hotelId);
    const order=exactUuid(orderId,'order_id');
    const key=partner+':'+hotel;
    const allowed=currentRequestOnlyOrders.get(key);
    if (!allowed?.has(order)) throw new Error('Refresh the exact request inbox before accepting.');
    // Consume before the mutation; do not automatically retry after a timeout.
    allowed.delete(order);
    const value=await call(RPC.acceptRequest114497,{
      p_order_id:order,p_partner_id:partner,
    },'booking_requests');
    if (!value || value.order_id!==order || value.mode!=='A'
      || value.checkout_url!=null
      || !((value.status==='confirmed'&&value.payment_required===false)
        || (['payment_pending','confirmed'].includes(value.status)&&value.payment_required===true))) {
      const error=new Error('Accept returned an unverifiable receipt. Reload the inbox; no retry was sent.');
      error.saveSucceeded=true;
      throw error;
    }
    return Object.freeze(value);
  }

  async function declineRequest114497(partnerId,hotelId,orderId,reason) {
    const {partner,hotel}=requireRequestOnlyPartner(partnerId,hotelId);
    const order=exactUuid(orderId,'order_id');
    const cleanReason=typeof reason==='string'?reason.trim():'';
    if(cleanReason.length<3||cleanReason.length>500) throw new Error('Invalid decline reason.');
    const allowed=currentRequestOnlyOrders.get(partner+':'+hotel);
    if(!allowed?.has(order)) throw new Error('Refresh the exact request inbox before declining.');
    allowed.delete(order);
    const value=await call(RPC.declineRequest114497,{
      p_order_id:order,p_partner_id:partner,p_reason:cleanReason,
    },'booking_requests');
    if(!value||value.order_id!==order||value.mode!=='A'||value.status!=='declined'||value.payment_required!==false){
      const error=new Error('Decline returned an unverifiable receipt. Reload the inbox; no retry was sent.');
      error.saveSucceeded=true;
      throw error;
    }
    return Object.freeze(value);
  }


  async function applyExternalCalendarDirect114496(planValue, correlationId, idempotencyKey, icalUrl = null) {
    const plan = planValue;
    // Pilot-only until separate authenticated and denied-access acceptance for other Hotels.
    if (!plan || plan.hotel_id !== Core.PUBLISHED_ARCHITECTURE_TARGET) {
      throw new Error('Direct calendar connection is not enabled for this Hotel. No fallback was attempted.');
    }
    const correlation = exactUuid(correlationId, 'correlation_id');
    const idempotency = exactUuid(idempotencyKey, 'idempotency_key');
    const cache = reviewedExternalCalendarPlans.get(plan.plan_fingerprint);
    if (!cache || cache.plan !== planValue || cache.bytes !== stable(plan)) {
      throw new Error('Only the exact unchanged server-reviewed calendar plan can be applied. Run Review again.');
    }
    const secretOperation = plan.operations?.[0]?.entity === 'ical_secret';
    const secretWrite = secretOperation && ['set', 'rotate'].includes(plan.operations[0].action);
    if ((secretWrite && (typeof icalUrl !== 'string' || icalUrl !== cache.secretUrl))
        || (!secretWrite && icalUrl !== null)
        || (secretWrite && await sha256Hex(icalUrl) !== plan.operations[0].payload.url_fingerprint)) {
      throw new Error('The transient calendar URL changed after Review. Run Review again.');
    }
    // Consume the exact plan before sending any write; never automatically retry
    // or reuse it after a 403, 404, conflict, network failure, or invalid receipt.
    reviewedExternalCalendarPlans.delete(plan.plan_fingerprint);
    cache.secretUrl = null;
    const value = await call(RPC.applyExternalCalendarDirect114496, {
      p_reviewed_plan: plan,
      p_correlation_id: correlation,
      p_idempotency_key: idempotency,
      p_ical_url: secretWrite ? icalUrl : null,
    }, 'external_calendar');
    try {
      return Core.validateExternalCalendarApplyResult(value, {
        plan, correlationId: correlation, idempotencyKey: idempotency,
      });
    } catch (error) {
      const wrapped = error instanceof Error ? error : new Error(String(error));
      wrapped.saveSucceeded = true;
      wrapped.isAmbiguousOutcome = false;
      wrapped.userMessage = 'The direct calendar Save returned success, but its exact receipt could not be verified. Nothing was retried. Reload and inspect the source state.';
      throw wrapped;
    }
  }

  function resetWorkspaceSession() {
    workspaceLoads.clear();
    currentWorkspaces.clear();
    workspaceRanges.clear();
    clearReviewedPlans();
  }

  function clearReviewedPlans() {
    currentRequestOnlyOrders.clear();
    reviewedPlans.clear();
    reviewedExternalCalendarPlans.clear();
    reviewedSevenArchesPricingPlans.clear();
  }

  async function getRoomPhotoReview(partnerId, hotelId, roomId) {
    const partner = exactUuid(partnerId, 'partner_id');
    const hotel = exactUuid(hotelId, 'hotel_id');
    const room = exactUuid(roomId, 'room_id');
    if (hotel !== Core.PUBLISHED_ARCHITECTURE_TARGET) throw new Error('Room gallery review is not available for this property.');
    const value = await call(RPC.getRoomPhotoReviewStage41, { p_partner_id: partner, p_hotel_id: hotel, p_room_id: room }, 'content');
    const strings = items => Array.isArray(items) && items.length <= 250 && items.every(v => typeof v === 'string' && v.length <= 4096);
    if (!value || value.room_id !== room || !strings(value.uploads)
      || (value.pending !== null && (!value.pending || !exactUuid(value.pending.id, 'proposal_id') || !strings(value.pending.gallery) || typeof value.pending.reason !== 'string'))
      || ![null, 'pending_admin_review', 'accepted', 'rejected'].includes(value.latest_status)) throw new Error('Invalid room gallery review response.');
    if (value.removed !== undefined && (!Array.isArray(value.removed) || value.removed.length > 1000 || value.removed.some(v => typeof v !== 'string' || v.length > 4096))) throw new Error('Invalid removed room photos.');
    return { ...value, removed: value.removed || [] };
  }

  async function removeRoomPhoto(partnerId, hotelId, roomId, url) {
    const partner = exactUuid(partnerId, 'partner_id');
    const hotel = exactUuid(hotelId, 'hotel_id');
    const room = exactUuid(roomId, 'room_id');
    if (hotel !== Core.PUBLISHED_ARCHITECTURE_TARGET || typeof url !== 'string' || !url.length || url.length > 4096) throw new Error('Invalid room photo removal.');
    const value = await call(RPC.removeRoomPhotoStorageStage41, {p_partner_id:partner,p_hotel_id:hotel,p_room_id:room,p_url:url}, 'content');
    if (!value || value.room_id !== room || value.url !== url) throw new Error('Room photo removal could not be verified. Reload the editor.');
    if (value.disposition === 'exclude_only' && value.removed === true) return value;
    const prefix = 'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/';
    const storagePath = value.storage_path;
    if (value.disposition !== 'delete_storage' || value.removed !== false || typeof storagePath !== 'string'
      || !storagePath.startsWith('hotels/') || !storagePath.includes('/rooms/' + room + '/partner-')
      || prefix + storagePath !== url) throw new Error('Room photo removal capability is unavailable. Reload the editor.');
    // RLS rechecks the owner, assignment and all protected references during the actual Storage operation.
    const bucket = getClient().storage?.from('poi-photos');
    if (!bucket) throw new Error('Photo storage is unavailable. Nothing was removed.');
    const { data, error } = await bucket.remove([storagePath]);
    if (error || !Array.isArray(data) || !data.some(item => item?.name === storagePath)) {
      throw new Error('Photo deletion could not be verified. Reload the editor before retrying.');
    }
    return { ...value, removed: true, disposition: 'storage_deleted' };
  }

  return Object.freeze({
    RPC,
    getWorkspace,
    getWorkspaceAndApproval,
    getApproval,
    getRoomPhotoReview,
    removeRoomPhoto,
    getBookingsPaymentsPresentation,
    getBookingHistory,
    getRequestOnlyCapability114497,
    listPendingRequests114497,
    acceptRequest114497,
    declineRequest114497,
    previewContentPlan: (draft, revision) => preview('content', draft, revision),
    applyContentPlan: (plan, correlationId, idempotencyKey, revision) => apply('content', plan, correlationId, idempotencyKey, revision),
    previewPricingPlan: (draft) => preview('pricing', draft),
    applyPricingPlan: (plan, correlationId, idempotencyKey) => apply('pricing', plan, correlationId, idempotencyKey),
    previewSevenArchesPricingProposal,
    submitSevenArchesPricingProposal,
    getSevenArchesPricingControl,
    previewCommercialStay,
    previewAvailabilityPlan: (draft, revision) => preview('availability', draft, revision),
    applyAvailabilityPlan: (plan, correlationId, idempotencyKey, revision) => apply('availability', plan, correlationId, idempotencyKey, revision),
    getCalendarMonth,
    reservations,
    stayDesk,
    rateCalendar,
    getExternalCalendarControl,
    getExternalCalendarDirectCapability114496,
    previewExternalCalendarPlan,
    submitExternalCalendarProposal,
    applyExternalCalendarDirect114496,
    clearReviewedPlans,
    resetWorkspaceSession,
  });
});
