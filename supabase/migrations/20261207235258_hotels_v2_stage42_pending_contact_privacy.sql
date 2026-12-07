-- Hotels Stage42: minimize pending request inbox. Preserve old field names as JSON null.
-- Candidate only; does not activate booking or change payment/commission terms.
SET LOCAL lock_timeout='3s';
DO $preflight$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_proc p
 WHERE p.oid=to_regprocedure('public.hotel_v2_partner_pending_requests_114497(uuid)')
 AND p.prosecdef AND p.provolatile='v' AND p.proowner='postgres'::regrole
 AND p.proconfig=ARRAY['search_path=pg_catalog, public, auth']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}'
 AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='13682cc3f73957c3ad586e5de8d4ba703ddaa2a3395214c5a7964cac096c1e1f')
 THEN RAISE EXCEPTION 'stage42_pending_inbox_predecessor_mismatch'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $preflight$;
CREATE OR REPLACE FUNCTION public.hotel_v2_partner_pending_requests_114497(p_partner_id uuid)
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
      'customer_name',NULL::text,
      'customer_email',NULL::text,
      'total_price',t.total_price,
      'currency','EUR',
      'status','request_pending',
      'room_allocation',t.room_allocation
    ) ORDER BY t.arrival_date,t.order_id
  ),'[]'::jsonb)
  INTO v_rows FROM (
    SELECT o.id AS order_id,b.id AS booking_id,
      b.arrival_date,b.departure_date,b.total_price,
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

DO $verify$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF NOT EXISTS(SELECT 1 FROM pg_proc p
 WHERE p.oid='public.hotel_v2_partner_pending_requests_114497(uuid)'::regprocedure
 AND p.prosecdef AND p.provolatile='v' AND p.proowner='postgres'::regrole
 AND p.proconfig=ARRAY['search_path=pg_catalog, public, auth']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}')
 THEN RAISE EXCEPTION 'stage42_pending_inbox_acl_drift'; END IF;
END $verify$;
