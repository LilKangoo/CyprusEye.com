-- Public read-only context and price preview: validate the authoritative lifecycle once.
-- No prices, policy, table rows, booking write functions, grants or role limits are changed.
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';
DO $migration$
DECLARE old_context jsonb; old_quote jsonb; new_context jsonb; new_quote jsonb;
  ctx_acl aclitem[]; opt_acl aclitem[];
  sample jsonb := jsonb_build_object('hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca','arrival_date',(current_date+120)::text,'departure_date',(current_date+124)::text,'adults',3,'child_ages','[]'::jsonb,'room_type_id','825c01b7-9f82-492a-9c81-9b1d5cd7acd3','selected_extra_ids','[]'::jsonb);
BEGIN
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_public_request_context_114497()'::regprocedure) IS DISTINCT FROM 'be3f083f2c25d55fb70ed7d1d8d84151'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_public_paid_options_v1(jsonb)'::regprocedure) IS DISTINCT FROM 'c3de7f4aa233d05477684efc0842298a'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_public_booking_114494_private.public_booking_state()'::regprocedure) IS DISTINCT FROM '3cc8d19dd6b5380f033ded88c06b3433'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_public_booking_114494_private.require_safety()'::regprocedure) IS DISTINCT FROM 'dde71e5e62241e70ee8e1a0ba04d53c8'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_public_request_capability_114497()'::regprocedure) IS DISTINCT FROM '81bab4b3e470936013f52e46710fe9bd'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_paid_release_v1_private.enabled()'::regprocedure) IS DISTINCT FROM '495548221af6355c1d7f59b67f54e054'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_stage42_auto_private.enabled()'::regprocedure) IS DISTINCT FROM '0f643c305ae771e7f36309d0c11fcec2'
 THEN RAISE EXCEPTION 'hotels public preview predecessor changed'; END IF;
 SELECT proacl INTO ctx_acl FROM pg_proc WHERE oid='public.hotel_v2_public_request_context_114497()'::regprocedure;
 SELECT proacl INTO opt_acl FROM pg_proc WHERE oid='public.hotel_v2_public_paid_options_v1(jsonb)'::regprocedure;
 old_context:=public.hotel_v2_public_request_context_114497();
 old_quote:=public.hotel_v2_public_paid_options_v1(sample);
 EXECUTE $ctxddl$CREATE OR REPLACE FUNCTION public.hotel_v2_public_request_context_114497()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE
  v_hotel public.hotels%rowtype;
  v_rooms jsonb;
  v_rules jsonb;
  v_enabled boolean;
  v_public_enabled boolean;
BEGIN
  -- public_booking_state performs the complete require_safety and lifecycle checks.
  v_public_enabled := hotels_public_booking_114494_private.public_booking_state();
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
      AND v_public_enabled IS FALSE,
    'minimum_stay_nights',v_hotel.minimum_stay_nights,
    'maximum_stay_nights',365,
    'booking_codes_version','hotels_v2_mode_a_codes_v1',
    -- All three gates use the same validated lifecycle result in this call.
    'booking_gate_snapshot_version','hotels_v2_gate_snapshot_v1',
    'paid_enabled',v_public_enabled IS FALSE
      AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.gate WHERE singleton AND enabled),
    'auto_enabled',v_public_enabled IS FALSE
      AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.gate WHERE singleton AND enabled),
    'currency',v_hotel.currency,
    'children_policy',v_hotel.children_policy,
    'minimum_child_age',v_hotel.minimum_child_age,
    'rooms',v_rooms,
    'allocation_rules',v_rules,
    'extras',coalesce(v_hotel.pricing_extras->'items','[]'::jsonb)
  );
END $function$$ctxddl$;
 EXECUTE $optddl$CREATE OR REPLACE FUNCTION public.hotel_v2_public_paid_options_v1(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE a jsonb; route text; v_public_enabled boolean;
BEGIN
 -- Keep the complete safety and lifecycle validation, once per call.
 v_public_enabled:=hotels_public_booking_114494_private.public_booking_state();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF a->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_scope'; END IF;
 IF a->>'mode'='A' AND a->'available'='true'::jsonb AND a->'due_now'='0'::jsonb THEN
  IF v_public_enabled IS FALSE AND coalesce((SELECT request_mode_enabled FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton),false) THEN route:='request'; END IF;
 ELSIF a->>'mode'='B' THEN
  IF v_public_enabled IS FALSE AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.gate WHERE singleton AND enabled) AND hotels_stage42_auto_private.eligible(a) THEN route:='auto'; END IF;
  RETURN jsonb_build_object('contract_version','hotels_v2_paid_options_v1','quote',hotels_stage42_auto_private.public_quote(a),'route',route,'can_submit',route IS NOT NULL);
 ELSIF v_public_enabled IS FALSE AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.gate WHERE singleton AND enabled) AND a->>'mode'='C' AND hotels_paid_release_v1_private.eligible(a) THEN route:='paid'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_v2_paid_options_v1','quote',hotels_public_booking_114494_private.public_quote(a),
 'route',route,'can_submit',route IS NOT NULL);
END $function$$optddl$;
 new_context:=public.hotel_v2_public_request_context_114497();
 new_quote:=public.hotel_v2_public_paid_options_v1(sample);
 IF new_context IS DISTINCT FROM old_context OR new_quote IS DISTINCT FROM old_quote
 OR (SELECT proacl FROM pg_proc WHERE oid='public.hotel_v2_public_request_context_114497()'::regprocedure) IS DISTINCT FROM ctx_acl
 OR (SELECT proacl FROM pg_proc WHERE oid='public.hotel_v2_public_paid_options_v1(jsonb)'::regprocedure) IS DISTINCT FROM opt_acl
 THEN RAISE EXCEPTION 'hotels public preview parity or privilege check failed'; END IF;
END
$migration$;
