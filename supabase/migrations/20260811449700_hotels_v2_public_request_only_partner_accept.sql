-- DRAFT / NO DEPLOY until end-to-end isolated DB, concurrent requests, and rollback acceptance.
-- Separate request-only release from 114494 global booking/payment capability.
-- Pilot only. Default OFF. Does not change any historical function, booking mode, payment flag, or existing order.
BEGIN;
SET LOCAL statement_timeout = '60s';
SET LOCAL lock_timeout = '5s';

DO $pre_114497$
BEGIN
  IF (SELECT count(*) FROM supabase_migrations.schema_migrations
        WHERE version='20260811449400') <> 1
    OR to_regnamespace('hotels_public_booking_114494_private') IS NULL
    OR to_regnamespace('hotels_public_booking_114497_private') IS NOT NULL
    OR to_regprocedure('public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)') IS NOT NULL
    OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
    OR hotels_post_114493_private.pricing_activation_current_is_safe_114493() IS DISTINCT FROM true
    OR hotels_post_114493_private.reviewed_pricing_receipt_chain_is_exact_114493() IS DISTINCT FROM true
    OR public.hotel_v2_seven_arches_payment_policy_lineage_is_exact() IS DISTINCT FROM true
    OR public.hotel_v2_admin_c_seven_kamares_allocation_contract_is_exact() IS DISTINCT FROM true
    OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
  THEN
    RAISE EXCEPTION USING errcode='55000',
      message='hotels_114497_release_preflight_failed';
  END IF;
END
$pre_114497$;

CREATE SCHEMA hotels_public_booking_114497_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_public_booking_114497_private
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE hotels_public_booking_114497_private.request_mode_gate (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  hotel_id uuid NOT NULL UNIQUE
    CHECK (hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid),
  request_mode_enabled boolean NOT NULL DEFAULT false
);
ALTER TABLE hotels_public_booking_114497_private.request_mode_gate ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_public_booking_114497_private.request_mode_gate FORCE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_public_booking_114497_private.request_mode_gate
  FROM PUBLIC, anon, authenticated, service_role;
INSERT INTO hotels_public_booking_114497_private.request_mode_gate(singleton,hotel_id)
VALUES(true,'9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid);


-- Extend only the existing private hotel-order state machine; historical states stay valid.
-- Never treat a declined request as an expired or failed payment.
DO $decline_predecessor$
BEGIN
 IF (SELECT pg_get_constraintdef(oid,true) FROM pg_constraint
 WHERE conrelid='hotels_public_booking_114494_private.orders'::regclass
 AND conname='orders_status_check' AND contype='c') IS DISTINCT FROM
 'CHECK (status = ANY (ARRAY[''request_pending''::text, ''payment_pending''::text, ''confirmed''::text, ''payment_failed''::text, ''expired''::text, ''compensation_required''::text, ''compensated''::text]))'
 THEN RAISE EXCEPTION 'hotels_114497_order_status_predecessor_mismatch'; END IF;
END $decline_predecessor$;
ALTER TABLE hotels_public_booking_114494_private.orders
 DROP CONSTRAINT orders_status_check,
 ADD CONSTRAINT orders_status_check CHECK (
 status IN ('request_pending','payment_pending','confirmed','payment_failed','expired','compensation_required','compensated')
 OR (mode='A' AND status='declined'));

-- Identify only new requests issued through this release, never historical orders.
CREATE TABLE hotels_public_booking_114497_private.request_orders (
 order_id uuid PRIMARY KEY REFERENCES hotels_public_booking_114494_private.orders(id)
);
ALTER TABLE hotels_public_booking_114497_private.request_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_public_booking_114497_private.request_orders FORCE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_public_booking_114497_private.request_orders FROM PUBLIC,anon,authenticated,service_role;

-- Preserve the exact historical catalog: do not add a trigger, policy or
-- constraint to public.partner_service_fulfillments. Ordinary Partners have
-- only SELECT under its existing RLS; their service-role Edge action calls
-- this private-order interlock before any existing mutation or payment path.
-- Install with pilot OFF, deploy and verify the scoped Edge guard, then enable.
CREATE FUNCTION public.hotel_v2_service_legacy_request_access_114497(
 p_fulfillment_id uuid,p_action text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $legacy$
DECLARE f public.partner_service_fulfillments%rowtype;
 v_status text;
BEGIN
 IF p_action IS NULL OR p_action NOT IN ('accept','reject','mark_paid','send_deposit_email') THEN
   RAISE EXCEPTION USING errcode='22023',message='hotels_114497_invalid_legacy_action'; END IF;
 SELECT * INTO f FROM public.partner_service_fulfillments WHERE id=p_fulfillment_id
 AND resource_type='hotels' AND resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_legacy_scope_denied'; END IF;
 SELECT o.status INTO v_status FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114497_private.request_orders s ON s.order_id=o.id
 WHERE o.booking_id=f.booking_id AND o.mode='A';
 RETURN jsonb_build_object('contract_version','hotels_v2_legacy_request_access_114497_v1',
 'fulfillment_id',f.id,'action',p_action,'managed',v_status IS NOT NULL,
 'allowed',CASE WHEN v_status IS NULL THEN true
 WHEN v_status='confirmed' AND p_action IN ('accept','mark_paid','send_deposit_email') THEN true ELSE false END);
END $legacy$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_legacy_request_access_114497(uuid,text)
FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_legacy_request_access_114497(uuid,text) TO service_role;

CREATE FUNCTION hotels_public_booking_114497_private.require_request_only()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
BEGIN
  PERFORM hotels_public_booking_114494_private.require_safety();
  IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN
    RAISE EXCEPTION USING errcode='42501',message='hotels_114497_global_booking_must_remain_off';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM hotels_public_booking_114497_private.request_mode_gate
    WHERE singleton AND request_mode_enabled AND hotel_id=
      '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
  ) THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_requests_not_enabled';
  END IF;
END $f$;
REVOKE ALL ON FUNCTION hotels_public_booking_114497_private.require_request_only()
  FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.hotel_v2_public_request_capability_114497()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE
  v_enabled boolean;
BEGIN
  PERFORM hotels_public_booking_114494_private.require_safety();
  SELECT request_mode_enabled INTO v_enabled
  FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton;
  RETURN jsonb_build_object(
    'contract_version','hotels_v2_public_request_only_capability_114497_v1',
    'hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
    'can_submit',coalesce(v_enabled,false)
      AND hotels_public_booking_114494_private.public_booking_state() IS FALSE
  );
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_request_capability_114497()
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_request_capability_114497()
  TO anon,authenticated;

CREATE FUNCTION public.hotel_v2_public_request_context_114497()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE
  v_hotel public.hotels%rowtype;
  v_rooms jsonb;
  v_rules jsonb;
  v_enabled boolean;
BEGIN
  PERFORM hotels_public_booking_114494_private.require_safety();
  SELECT * INTO STRICT v_hotel FROM public.hotels
  WHERE id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid;
  IF v_hotel.architecture_version IS DISTINCT FROM 'rooms_v2'
    OR v_hotel.is_published IS DISTINCT FROM true THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_property_unavailable';
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id',r.id,'code',r.code,'name_i18n',r.name_i18n,
    'max_occupancy',r.max_occupancy,
    'children_policy_override',r.children_policy_override,
    'minimum_child_age_override',r.minimum_child_age_override
  ) ORDER BY r.code),'[]'::jsonb) INTO v_rooms
  FROM public.hotel_room_types r WHERE r.hotel_id=v_hotel.id
    AND r.status='active';
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'min_guest_count',rule.min_guest_count,
    'max_guest_count',rule.max_guest_count,
    'allocation_mode',rule.allocation_mode
  ) ORDER BY rule.min_guest_count),'[]'::jsonb) INTO v_rules
  FROM public.hotel_room_allocation_rules rule
  WHERE rule.hotel_id=v_hotel.id AND rule.is_active
    AND rule.review_status='reviewed';
  SELECT request_mode_enabled INTO v_enabled
  FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton;
  RETURN jsonb_build_object(
    'contract_version','hotels_v2_public_request_context_114497_v1',
    'hotel_id',v_hotel.id,
    'can_submit',coalesce(v_enabled,false)
      AND hotels_public_booking_114494_private.public_booking_state() IS FALSE,
    'minimum_stay_nights',v_hotel.minimum_stay_nights,
    'maximum_stay_nights',365,
    'currency',v_hotel.currency,
    'children_policy',v_hotel.children_policy,
    'minimum_child_age',v_hotel.minimum_child_age,
    'rooms',v_rooms,
    'allocation_rules',v_rules,
    'extras',coalesce(v_hotel.pricing_extras->'items','[]'::jsonb)
  );
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_request_context_114497()
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_request_context_114497()
  TO anon,authenticated;

CREATE FUNCTION public.hotel_v2_public_get_request_options_114497(p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE
  v_quote jsonb;
  v_enabled boolean;
BEGIN
  PERFORM hotels_public_booking_114494_private.require_safety();
  v_quote:=hotels_public_booking_114494_private.public_quote(
    hotels_public_booking_114494_private.quote_core(p_request)
  );
  SELECT request_mode_enabled INTO v_enabled
  FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton;
  RETURN v_quote || jsonb_build_object(
    'can_submit',coalesce(v_enabled,false)
      AND hotels_public_booking_114494_private.public_booking_state() IS FALSE
      AND v_quote->>'mode'='A'
      AND v_quote->'due_now'='0'::jsonb
      AND v_quote->'available'='true'::jsonb,
    'request_only',true
  );
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_get_request_options_114497(jsonb)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_get_request_options_114497(jsonb)
  TO anon,authenticated;

CREATE FUNCTION public.hotel_v2_public_create_request_quote_114497(p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE
  v_quote jsonb;
  v_candidate jsonb;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  v_candidate:=hotels_public_booking_114494_private.quote_core(p_request);
  IF v_candidate->>'mode' IS DISTINCT FROM 'A'
    OR v_candidate->'due_now' IS DISTINCT FROM '0'::jsonb
    OR v_candidate->'available' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_required';
  END IF;
  v_quote:=hotels_public_booking_114494_private.issue_quote(p_request);
  IF v_quote#>>'{quote,mode}' IS DISTINCT FROM 'A'
    OR v_quote#>'{quote,due_now}' IS DISTINCT FROM '0'::jsonb
    OR v_quote#>'{quote,available}' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_changed';
  END IF;
  RETURN v_quote;
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_create_request_quote_114497(jsonb)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_create_request_quote_114497(jsonb)
  TO anon,authenticated;

CREATE FUNCTION public.hotel_v2_public_begin_request_114497(
  p_quote_id uuid,p_lookup_token text,p_customer jsonb
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE
  v_quote hotels_public_booking_114494_private.quotes%rowtype;
  v_result jsonb;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  v_quote:=hotels_public_booking_114494_private.require_quote(
    p_quote_id,p_lookup_token
  );
  IF v_quote.authority->>'mode' IS DISTINCT FROM 'A'
    OR v_quote.authority->'due_now' IS DISTINCT FROM '0'::jsonb
    OR v_quote.authority->'available' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_required';
  END IF;
  -- Same order advisory key as authentic begin_core; no adoption of historical orders.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_quote_id::text,114494));
  IF EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders WHERE id=p_quote_id)
    AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders WHERE order_id=p_quote_id)
  THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_non_request_order'; END IF;
  v_result:=hotels_public_booking_114494_private.begin_core(
    p_quote_id,p_lookup_token,p_customer
  );
  -- A concurrent calendar activation must never silently promote this
  -- request-only endpoint into a payment or automatic booking.
  IF v_result->>'mode' IS DISTINCT FROM 'A'
    OR v_result->>'order_id' IS DISTINCT FROM p_quote_id::text
    OR v_result->>'status' IS NULL
    OR v_result->>'status' NOT IN ('request_pending','confirmed','declined')
    OR v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_changed';
  END IF;
  INSERT INTO hotels_public_booking_114497_private.request_orders(order_id)
    VALUES(p_quote_id) ON CONFLICT(order_id) DO NOTHING;
  RETURN v_result;
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)
  TO anon,authenticated;

CREATE FUNCTION public.hotel_v2_partner_pending_requests_114497(p_partner_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE
  v_rows jsonb;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  IF auth.uid() IS NULL OR p_partner_id IS NULL THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_partner_access_denied';
  END IF;
  PERFORM public.hotel_v2_h3_2a_require_partner_membership(p_partner_id);
  IF NOT EXISTS (
    SELECT 1 FROM public.partner_resources r
    JOIN public.hotel_partner_hotel_permissions p ON p.assignment_id=r.id
    WHERE r.id='a082c085-a6ea-46fd-8548-c8d9c6ee2c34'::uuid
      AND r.partner_id=p_partner_id AND p.partner_id=p_partner_id
      AND r.resource_type='hotels'
      AND r.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
      AND p.hotel_id=r.resource_id
      AND p.has_mutation_capability AND p.process_bookings
  ) THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_partner_access_denied';
  END IF;
  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'order_id',t.order_id,
      'booking_id',t.booking_id,
      'arrival_date',t.arrival_date,
      'departure_date',t.departure_date,
      'customer_name',t.customer_name,
      'customer_email',t.customer_email,
      'total_price',t.total_price,
      'currency','EUR',
      'status','request_pending',
      'room_allocation',t.room_allocation
    ) ORDER BY t.arrival_date,t.order_id
  ),'[]'::jsonb)
  INTO v_rows FROM (
    SELECT o.id AS order_id,b.id AS booking_id,
      b.arrival_date,b.departure_date,b.customer_name,
      b.customer_email,b.total_price,
      q.authority->'allocation' AS room_allocation
    FROM hotels_public_booking_114494_private.orders o
    JOIN hotels_public_booking_114497_private.request_orders s ON s.order_id=o.id
    JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
    JOIN public.hotel_bookings b ON b.id=o.booking_id
    WHERE o.mode='A' AND o.status='request_pending'
      AND b.status='pending'
      AND b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
      AND q.authority->>'partner_id'=p_partner_id::text
    ORDER BY b.arrival_date,o.id
    LIMIT 100
  ) t;
  RETURN jsonb_build_object(
    'contract_version','hotels_v2_partner_pending_requests_114497_v1',
    'hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
    'partner_id',p_partner_id,
    'requests',v_rows
  );
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_partner_pending_requests_114497(uuid)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_partner_pending_requests_114497(uuid)
  TO authenticated;

CREATE FUNCTION public.hotel_v2_partner_accept_request_114497(
  p_order_id uuid,p_partner_id uuid
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE
  v_result jsonb;
  v_order hotels_public_booking_114494_private.orders%rowtype;
  v_f public.partner_service_fulfillments%rowtype;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  IF auth.uid() IS NULL OR p_order_id IS NULL OR p_partner_id IS NULL THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_acceptance_denied';
  END IF;
  PERFORM public.hotel_v2_h3_2a_require_partner_membership(p_partner_id);
  IF NOT EXISTS(
    SELECT 1 FROM public.partner_resources r
    JOIN public.hotel_partner_hotel_permissions p ON p.assignment_id=r.id
    WHERE r.id='a082c085-a6ea-46fd-8548-c8d9c6ee2c34'::uuid
      AND r.partner_id=p_partner_id AND p.partner_id=p_partner_id
      AND r.resource_type='hotels'
      AND r.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
      AND p.hotel_id=r.resource_id
      AND p.has_mutation_capability AND p.process_bookings
  ) THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_acceptance_denied';
  END IF;
  SELECT o.* INTO v_order FROM hotels_public_booking_114494_private.orders o
  JOIN hotels_public_booking_114497_private.request_orders s ON s.order_id=o.id
  JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
  WHERE o.id=p_order_id AND o.mode='A' AND q.authority->>'partner_id'=p_partner_id::text
    AND q.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
  FOR UPDATE OF o;
  IF NOT FOUND OR v_order.status NOT IN ('request_pending','confirmed') THEN
    RAISE EXCEPTION USING errcode='42501',message='hotels_114497_acceptance_denied';
  END IF;
  IF v_order.status='request_pending' THEN
    PERFORM 1 FROM public.partner_service_fulfillments WHERE resource_type='hotels'
      AND booking_id=v_order.booking_id ORDER BY id FOR UPDATE;
    IF (SELECT count(*) FROM public.partner_service_fulfillments WHERE resource_type='hotels' AND booking_id=v_order.booking_id)<>1 THEN
      RAISE EXCEPTION USING errcode='PT409',message='hotels_114497_acceptance_fulfillment_scope'; END IF;
    SELECT * INTO v_f FROM public.partner_service_fulfillments WHERE resource_type='hotels'
      AND booking_id=v_order.booking_id AND resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
      AND partner_id=p_partner_id;
    IF NOT FOUND OR v_f.status IS DISTINCT FROM 'pending_acceptance' OR v_f.accepted_at IS NOT NULL
      OR v_f.accepted_by IS NOT NULL OR v_f.rejected_at IS NOT NULL OR v_f.rejected_by IS NOT NULL
      OR v_f.contact_revealed_at IS NOT NULL THEN
      RAISE EXCEPTION USING errcode='PT409',message='hotels_114497_acceptance_fulfillment_conflict'; END IF;
  END IF;
  PERFORM hotels_public_booking_114494_private.confirm_core(p_order_id);
  v_result:=hotels_public_booking_114494_private.status_core(p_order_id);
  IF v_result->>'status' IS DISTINCT FROM 'confirmed'
    OR v_result->>'order_id' IS DISTINCT FROM p_order_id::text
    OR v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb
    OR v_result->>'mode' IS DISTINCT FROM 'A' THEN
    RAISE EXCEPTION USING errcode='55000',
      message='hotels_114497_acceptance_postcondition_failed';
  END IF;
  RETURN v_result;
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_partner_accept_request_114497(uuid,uuid)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_partner_accept_request_114497(uuid,uuid)
  TO authenticated;


-- Decline only a still-unpaid, unallocated, pending request issued by this release.
-- A confirmation race is serialized using the same orders row lock as confirm_core.
-- No refund, cancellation of confirmed stays, commission or payment-policy changes.
CREATE FUNCTION public.hotel_v2_partner_decline_request_114497(
 p_order_id uuid,p_partner_id uuid,p_reason text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $decline$
DECLARE
 v_order hotels_public_booking_114494_private.orders%rowtype;
 v_booking public.hotel_bookings%rowtype;
 v_f public.partner_service_fulfillments%rowtype;
 v_reason text:=btrim(coalesce(p_reason,''));
 v_result jsonb;
 v_count integer;
BEGIN
 PERFORM hotels_public_booking_114497_private.require_request_only();
 IF auth.uid() IS NULL OR p_order_id IS NULL OR p_partner_id IS NULL
 OR length(v_reason) NOT BETWEEN 3 AND 500
 THEN RAISE EXCEPTION USING errcode='22023',message='hotels_114497_invalid_decline'; END IF;
 PERFORM public.hotel_v2_h3_2a_require_partner_membership(p_partner_id);
 IF NOT EXISTS (
   SELECT 1 FROM public.partner_resources r
   JOIN public.hotel_partner_hotel_permissions p ON p.assignment_id=r.id
   WHERE r.id='a082c085-a6ea-46fd-8548-c8d9c6ee2c34'::uuid
     AND r.partner_id=p_partner_id AND p.partner_id=p_partner_id
     AND r.resource_type='hotels'
     AND r.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
     AND p.hotel_id=r.resource_id AND p.has_mutation_capability AND p.process_bookings
 ) THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_decline_denied'; END IF;
 SELECT o.* INTO v_order FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114497_private.request_orders s ON s.order_id=o.id
 JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 WHERE o.id=p_order_id AND o.mode='A'
 AND q.authority->>'partner_id'=p_partner_id::text
 AND q.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 FOR UPDATE OF o;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_decline_denied'; END IF;
 SELECT * INTO STRICT v_booking FROM public.hotel_bookings
 WHERE id=v_order.booking_id AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' FOR UPDATE;

 -- Pilot currently has exactly one assigned Partner. Multiple or mismatched legacy
 -- fulfillments must be reconciled, never silently rejected for another Partner.
 PERFORM 1 FROM public.partner_service_fulfillments
 WHERE resource_type='hotels' AND booking_id=v_booking.id ORDER BY id FOR UPDATE;
 SELECT count(*) INTO v_count FROM public.partner_service_fulfillments
 WHERE resource_type='hotels' AND booking_id=v_booking.id;
 IF v_count<>1 THEN RAISE EXCEPTION 'hotels_114497_decline_fulfillment_scope'; END IF;
 SELECT * INTO STRICT v_f FROM public.partner_service_fulfillments
 WHERE resource_type='hotels' AND booking_id=v_booking.id
 AND resource_id=v_booking.hotel_id AND partner_id=p_partner_id;
 IF v_order.status='declined' THEN
   IF v_booking.status IS DISTINCT FROM 'cancelled' OR v_f.status IS DISTINCT FROM 'rejected'
   OR v_f.rejected_reason IS DISTINCT FROM v_reason
   THEN RAISE EXCEPTION 'hotels_114497_decline_replay_conflict'; END IF;
   RETURN hotels_public_booking_114494_private.status_core(p_order_id);
 END IF;
 IF v_order.status IS DISTINCT FROM 'request_pending'
 OR v_booking.status IS DISTINCT FROM 'pending'
 OR v_order.hold_id IS NOT NULL OR v_order.paid_at IS NOT NULL
 OR v_order.payment_id IS NOT NULL OR v_order.session_id IS NOT NULL
 OR v_order.transfer_id IS NOT NULL OR v_order.checkout_url IS NOT NULL
 OR v_order.confirmed_at IS NOT NULL
 OR v_f.status NOT IN ('pending_acceptance','closed')
 OR v_f.accepted_at IS NOT NULL OR v_f.accepted_by IS NOT NULL
 OR v_f.contact_revealed_at IS NOT NULL
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=p_order_id)
 OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations WHERE booking_id=v_booking.id)
 THEN RAISE EXCEPTION USING errcode='PT409',message='hotels_114497_decline_not_pending_unpaid'; END IF;

 UPDATE hotels_public_booking_114494_private.orders SET status='declined' WHERE id=p_order_id;
 UPDATE public.hotel_bookings SET status='cancelled' WHERE id=v_booking.id;
 UPDATE public.partner_service_fulfillments
 SET status='rejected',rejected_at=clock_timestamp(),rejected_by=auth.uid(),rejected_reason=v_reason
 WHERE id=v_f.id;
 INSERT INTO public.partner_audit_log(partner_id,actor_user_id,action,entity_type,entity_id,metadata)
 VALUES(p_partner_id,auth.uid(),'fulfillment_rejected','service_fulfillment',v_f.id,
 jsonb_build_object('resource_type','hotels','booking_id',v_booking.id,'reason',v_reason,'order_id',p_order_id));

 v_result:=hotels_public_booking_114494_private.status_core(p_order_id);
 IF v_result->>'status' IS DISTINCT FROM 'declined'
 OR v_result->>'order_id' IS DISTINCT FROM p_order_id::text
 OR v_result->>'mode' IS DISTINCT FROM 'A'
 OR v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb
 OR (SELECT status FROM public.hotel_bookings WHERE id=v_booking.id) IS DISTINCT FROM 'cancelled'
 OR (SELECT status FROM public.partner_service_fulfillments WHERE id=v_f.id) IS DISTINCT FROM 'rejected'
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=p_order_id)
 OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations WHERE booking_id=v_booking.id)
 THEN RAISE EXCEPTION 'hotels_114497_decline_postcondition'; END IF;
 RETURN v_result;
END $decline$;
REVOKE ALL ON FUNCTION public.hotel_v2_partner_decline_request_114497(uuid,uuid,text)
FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_partner_decline_request_114497(uuid,uuid,text) TO authenticated;


-- Decision delivery is separate from the historical receipt and financial lifecycle.
-- Only this release's marked orders can emit this event.
CREATE TABLE hotels_public_booking_114497_private.decision_delivery(
 order_id uuid PRIMARY KEY REFERENCES hotels_public_booking_114497_private.request_orders(order_id),
 decision text NOT NULL CHECK(decision IN ('confirmed','declined')),
 state text NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','sending','sent','uncertain')),
 attempt_id uuid,
 attempted_at timestamptz,
 sent_at timestamptz,
 CHECK((state='queued' AND attempt_id IS NULL AND attempted_at IS NULL AND sent_at IS NULL)
 OR (state IN ('sending','uncertain') AND attempt_id IS NOT NULL AND attempted_at IS NOT NULL AND sent_at IS NULL)
 OR (state='sent' AND attempt_id IS NOT NULL AND attempted_at IS NOT NULL AND sent_at IS NOT NULL))
);
ALTER TABLE hotels_public_booking_114497_private.decision_delivery ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_public_booking_114497_private.decision_delivery FORCE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_public_booking_114497_private.decision_delivery FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION hotels_public_booking_114497_private.enqueue_decision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $decision$
DECLARE v_key text;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders WHERE order_id=NEW.id) THEN RETURN NEW; END IF;
 INSERT INTO hotels_public_booking_114497_private.decision_delivery(order_id,decision)
 VALUES(NEW.id,NEW.status);
 v_key:='hotels_114497_decision:'||NEW.id::text;
 -- Existing worker claims this ordinary queue row. No guest data or token in the payload.
 INSERT INTO public.admin_notification_jobs(category,event,record_id,table_name,payload,dedupe_key)
 VALUES('hotels','hotel_request_decision',NEW.id::text,'hotel_request_decision_114497',
 jsonb_build_object('category','hotels','event','hotel_request_decision','record_id',NEW.id::text,'table','hotel_request_decision_114497'),v_key);
 RETURN NEW;
END $decision$;
REVOKE ALL ON FUNCTION hotels_public_booking_114497_private.enqueue_decision() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER hotels_114497_enqueue_decision
AFTER UPDATE OF status ON hotels_public_booking_114494_private.orders
FOR EACH ROW WHEN(OLD.status='request_pending' AND NEW.mode='A' AND NEW.status IN ('confirmed','declined'))
EXECUTE FUNCTION hotels_public_booking_114497_private.enqueue_decision();

-- Dispatcher can only claim a real queued event; no browser/payload-selected address,
-- reason, price or status. Atomic one-use lease prevents SMTP retry after ambiguity.
CREATE FUNCTION public.hotel_v2_service_claim_request_decision_114497(p_order_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog','public','auth' AS $claim$
DECLARE d hotels_public_booking_114497_private.decision_delivery%rowtype;
 v_booking public.hotel_bookings%rowtype;
 v_attempt uuid;
 v_email text;
 v_lang text;
BEGIN
 SELECT * INTO d FROM hotels_public_booking_114497_private.decision_delivery WHERE order_id=p_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_decision_job_denied'; END IF;
 IF d.state='sent' THEN RETURN jsonb_build_object('state','sent'); END IF;
 IF d.state IN ('sending','uncertain') THEN RETURN jsonb_build_object('state','review_required'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.admin_notification_jobs j
 WHERE j.category='hotels' AND j.event='hotel_request_decision' AND j.record_id=p_order_id::text
 AND j.table_name='hotel_request_decision_114497' AND j.dedupe_key='hotels_114497_decision:'||p_order_id::text
 AND j.status='processing')
 THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_decision_job_denied'; END IF;
 SELECT b.* INTO STRICT v_booking FROM public.hotel_bookings b
 JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
 JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 WHERE o.id=p_order_id AND o.mode='A' AND o.status=d.decision
 AND q.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 AND b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 AND b.status=CASE d.decision WHEN 'confirmed' THEN 'confirmed' ELSE 'cancelled' END;
 v_email:=btrim(v_booking.customer_email);
 IF v_email IS NULL OR length(v_email)>254 OR v_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
 THEN RAISE EXCEPTION USING errcode='22023',message='hotels_114497_invalid_single_mailbox'; END IF;
 v_lang:=CASE to_jsonb(v_booking)->>'lang' WHEN 'pl' THEN 'pl' WHEN 'he' THEN 'he' ELSE 'en' END;
 v_attempt:=gen_random_uuid();
 UPDATE hotels_public_booking_114497_private.decision_delivery
 SET state='sending',attempt_id=v_attempt,attempted_at=clock_timestamp() WHERE order_id=p_order_id;
 RETURN jsonb_build_object('state','claimed','attempt_id',v_attempt,'order_id',p_order_id,
 'decision',d.decision,'email',v_email,'lang',v_lang,'arrival_date',v_booking.arrival_date,'departure_date',v_booking.departure_date);
END $claim$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_claim_request_decision_114497(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_claim_request_decision_114497(uuid) TO service_role;

CREATE FUNCTION public.hotel_v2_service_finish_request_decision_114497(p_order_id uuid,p_attempt_id uuid,p_sent boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog','public','auth' AS $finish$
BEGIN
 IF p_attempt_id IS NULL OR p_sent IS NULL THEN RETURN false; END IF;
 UPDATE hotels_public_booking_114497_private.decision_delivery
 SET state=CASE WHEN p_sent THEN 'sent' ELSE 'uncertain' END,
 sent_at=CASE WHEN p_sent THEN clock_timestamp() ELSE NULL END
 WHERE order_id=p_order_id AND attempt_id=p_attempt_id AND state='sending';
 RETURN FOUND;
END $finish$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_finish_request_decision_114497(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_finish_request_decision_114497(uuid,uuid,boolean) TO service_role;

DO $post_114497$
DECLARE
  v_rpc record;
  v_oid oid;
BEGIN
  IF (SELECT count(*) FROM hotels_public_booking_114497_private.request_mode_gate
       WHERE singleton AND request_mode_enabled IS FALSE)<>1
    OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
    OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
    OR EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='hotels_public_booking_114497_private'
        AND c.relname='request_mode_gate'
        AND (c.relrowsecurity IS DISTINCT FROM true
          OR c.relforcerowsecurity IS DISTINCT FROM true)
    )
    OR has_schema_privilege('anon','hotels_public_booking_114497_private','USAGE')
    OR has_schema_privilege('authenticated','hotels_public_booking_114497_private','USAGE')
    OR has_schema_privilege('service_role','hotels_public_booking_114497_private','USAGE')
  THEN
    RAISE EXCEPTION USING errcode='55000',
      message='hotels_114497_post_install_gate_failed';
  END IF;

  IF NOT has_function_privilege('service_role','public.hotel_v2_service_legacy_request_access_114497(uuid,text)','EXECUTE')
    OR has_function_privilege('anon','public.hotel_v2_service_legacy_request_access_114497(uuid,text)','EXECUTE')
    OR has_function_privilege('authenticated','public.hotel_v2_service_legacy_request_access_114497(uuid,text)','EXECUTE')
  THEN RAISE EXCEPTION 'hotels_114497_legacy_service_acl_failed'; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='hotels_public_booking_114497_private.decision_delivery'::regclass
    AND relrowsecurity AND relforcerowsecurity)
  OR NOT has_function_privilege('service_role','public.hotel_v2_service_claim_request_decision_114497(uuid)','EXECUTE')
  OR has_function_privilege('anon','public.hotel_v2_service_claim_request_decision_114497(uuid)','EXECUTE')
  OR has_function_privilege('authenticated','public.hotel_v2_service_claim_request_decision_114497(uuid)','EXECUTE')
  OR NOT has_function_privilege('service_role','public.hotel_v2_service_finish_request_decision_114497(uuid,uuid,boolean)','EXECUTE')
  OR has_function_privilege('anon','public.hotel_v2_service_finish_request_decision_114497(uuid,uuid,boolean)','EXECUTE')
  OR has_function_privilege('authenticated','public.hotel_v2_service_finish_request_decision_114497(uuid,uuid,boolean)','EXECUTE')
  THEN RAISE EXCEPTION 'hotels_114497_decision_service_acl_failed'; END IF;

  FOR v_rpc IN
    SELECT * FROM (VALUES
      ('public.hotel_v2_public_request_capability_114497()',true),
      ('public.hotel_v2_public_request_context_114497()',true),
      ('public.hotel_v2_public_get_request_options_114497(jsonb)',true),
      ('public.hotel_v2_public_create_request_quote_114497(jsonb)',true),
      ('public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)',true),
      ('public.hotel_v2_partner_pending_requests_114497(uuid)',false),
      ('public.hotel_v2_partner_accept_request_114497(uuid,uuid)',false),
      ('public.hotel_v2_partner_decline_request_114497(uuid,uuid,text)',false)
    ) AS expected(signature,anon_allowed)
  LOOP
    v_oid:=to_regprocedure(v_rpc.signature);
    IF v_oid IS NULL OR NOT EXISTS (
      SELECT 1 FROM pg_proc p WHERE p.oid=v_oid
        AND p.prosecdef AND p.proowner='postgres'::regrole
        AND EXISTS (
          SELECT 1
          FROM unnest(coalesce(p.proconfig,ARRAY[]::text[])) c(value)
          WHERE regexp_replace(c.value,'[[:space:]]','','g')
             = 'search_path=pg_catalog,public,auth'
        )
    ) OR has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM v_rpc.anon_allowed
      OR has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM true
      OR has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false
    THEN
      RAISE EXCEPTION USING errcode='55000',
        message='hotels_114497_rpc_security_gate_failed',
        detail=v_rpc.signature;
    END IF;
  END LOOP;
END
$post_114497$;

COMMIT;
