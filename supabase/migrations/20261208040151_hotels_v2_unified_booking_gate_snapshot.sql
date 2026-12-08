-- Hotels V2: return all three read-only gates from one fully guarded context call.
BEGIN;
SET LOCAL lock_timeout='3s';
DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_not_exact'; END IF;
 IF encode(sha256(convert_to(pg_get_functiondef('public.hotel_v2_public_request_context_114497()'::regprocedure),'UTF8')),'hex') IS DISTINCT FROM '1c9d60249ee41340acdbfa30d6ebe5c15b55e56bd95a6be01a20eb3f65bbfbfe' THEN RAISE EXCEPTION 'booking_gate_predecessor_changed'; END IF;
 IF encode(sha256(convert_to(pg_get_functiondef('hotels_paid_release_v1_private.enabled()'::regprocedure),'UTF8')),'hex') IS DISTINCT FROM '20be2c182e551fc70415a94814d699eca43a8b0007268ea7b74666eb140a9a95' THEN RAISE EXCEPTION 'booking_gate_predecessor_changed'; END IF;
 IF encode(sha256(convert_to(pg_get_functiondef('hotels_stage42_auto_private.enabled()'::regprocedure),'UTF8')),'hex') IS DISTINCT FROM 'b18d26e6a8f04dbb1eed1153d56f7971bba1bd4cfaaf4eb7b645011876382744' THEN RAISE EXCEPTION 'booking_gate_predecessor_changed'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION public.hotel_v2_public_request_context_114497()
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
    'booking_codes_version','hotels_v2_mode_a_codes_v1',
    -- All three gates share the same require_safety() check above.
    'booking_gate_snapshot_version','hotels_v2_gate_snapshot_v1',
    'paid_enabled',hotels_public_booking_114494_private.public_booking_state() IS FALSE
      AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.gate WHERE singleton AND enabled),
    'auto_enabled',hotels_public_booking_114494_private.public_booking_state() IS FALSE
      AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.gate WHERE singleton AND enabled),
    'currency',v_hotel.currency,
    'children_policy',v_hotel.children_policy,
    'minimum_child_age',v_hotel.minimum_child_age,
    'rooms',v_rooms,
    'allocation_rules',v_rules,
    'extras',coalesce(v_hotel.pricing_extras->'items','[]'::jsonb)
  );
END $function$;
DO $guard$ BEGIN IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_after_change_not_exact'; END IF; END $guard$;
COMMIT;
