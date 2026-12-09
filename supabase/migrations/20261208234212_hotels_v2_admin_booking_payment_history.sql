-- Independent read-only Admin history for published Rooms V2.
-- No booking, pricing, payment, calendar or authorization mutation.
DO $pre$
BEGIN
 IF NOT hotels_post_114493_private.catalog_epoch_is_exact_114493() THEN
  RAISE EXCEPTION 'Existing pricing certificate is invalid; refusing history installation';
 END IF;
END $pre$;

CREATE FUNCTION public.hotel_v2_admin_get_bookings_payments_v1(p_hotel_id uuid, p_limit integer DEFAULT 100)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog', 'pg_temp'
AS $fn$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_v2_history_admin_required';
 END IF;
 IF p_hotel_id IS NULL OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 200 THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_v2_history_invalid_scope';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.hotels h WHERE h.id=p_hotel_id AND h.architecture_version='rooms_v2' AND h.is_published) THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_v2_history_not_published';
 END IF;
 WITH all_bookings AS (
  SELECT b.* FROM public.hotel_bookings b WHERE b.hotel_id=p_hotel_id
 ), latest AS (
  SELECT * FROM all_bookings ORDER BY created_at DESC,id DESC LIMIT p_limit
 ), read_rows AS (
  SELECT b.id,b.created_at,b.arrival_date,b.departure_date,b.status,
   CASE WHEN coalesce(b.num_adults,0)+coalesce(b.num_children,0) BETWEEN 1 AND 100
        THEN coalesce(b.num_adults,0)+coalesce(b.num_children,0) END AS guests,
   coalesce(b.final_price,b.total_price) AS amount,
   CASE WHEN o.id IS NOT NULL AND q.authority->>'currency' ~ '^[A-Z]{3}$' THEN q.authority->>'currency'
        WHEN o.id IS NULL AND f.currency ~ '^[A-Z]{3}$' THEN f.currency END AS currency,
   o.id AS order_id,o.mode,o.status AS order_status,o.paid_at AS order_paid_at,
   q.authority,
   b.deposit_paid_at,b.deposit_amount,b.deposit_currency,
   d.amount AS recorded_fee,d.currency AS fee_currency,
   coalesce(a.rooms,'[]'::jsonb) AS allocation
  FROM latest b
  LEFT JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
  LEFT JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
  LEFT JOIN LATERAL (
   SELECT CASE WHEN count(DISTINCT x.currency)=1 THEN min(x.currency) END AS currency
   FROM public.partner_service_fulfillments x
   WHERE x.booking_id=b.id AND x.resource_type='hotels' AND x.resource_id=p_hotel_id
  ) f ON true
  LEFT JOIN LATERAL (
   SELECT CASE WHEN count(*)=1 THEN min(x.amount) END AS amount,
          CASE WHEN count(*)=1 THEN min(x.currency) END AS currency
   FROM public.service_deposit_requests x
   WHERE x.booking_id=b.id AND x.resource_type='hotels' AND x.resource_id=p_hotel_id
     AND x.status='paid' AND x.paid_at IS NOT NULL
  ) d ON true
  LEFT JOIN LATERAL (
   SELECT jsonb_agg(jsonb_build_object('room_type_id',r.id,'room_name_i18n',r.name_i18n,'units',ar.units) ORDER BY r.id) AS rooms
   FROM (
    SELECT aa.room_type_id,sum(aa.units_required)::integer AS units
    FROM public.hotel_booking_room_allocations aa
    WHERE aa.booking_id=b.id AND aa.hotel_id=p_hotel_id AND aa.released_at IS NULL
    GROUP BY aa.room_type_id
   ) ar JOIN public.hotel_room_types r ON r.id=ar.room_type_id AND r.hotel_id=p_hotel_id
   WHERE ar.units BETWEEN 1 AND 100
  ) a ON true
 ), amounts AS (
  SELECT rr.*,
   CASE
    WHEN order_status IN ('compensation_required','compensated') THEN NULL
    WHEN order_id IS NOT NULL AND mode='A' AND fee_currency=currency AND recorded_fee>=0 THEN recorded_fee
    WHEN order_id IS NOT NULL AND mode='C' AND order_paid_at IS NOT NULL AND order_status='confirmed'
         AND jsonb_typeof(authority->'due_now')='number' THEN (authority->>'due_now')::numeric
    WHEN order_id IS NULL AND deposit_paid_at IS NOT NULL AND deposit_currency=currency AND deposit_amount>=0 THEN deposit_amount
   END AS recorded_paid
  FROM read_rows rr
 )
 SELECT jsonb_build_object(
  'contract_version','hotels_v2_workspace_bookings_payments_presentation_v1',
  'scope','admin','hotel_id',p_hotel_id,'generated_at',statement_timestamp(),
  'capabilities',jsonb_build_object('bookings_visible',true,'payments_visible',true,'full_booking_management',true,'full_payment_management',true),
  'summary',(SELECT jsonb_build_object(
   'total_bookings',count(*),
   'upcoming_bookings',count(*) FILTER(WHERE arrival_date>=current_date AND status NOT IN ('cancelled','rejected')),
   'current_recent_bookings',count(*) FILTER(WHERE arrival_date<=current_date AND departure_date>=current_date-30)
  ) FROM all_bookings),
  'bookings',coalesce((SELECT jsonb_agg(jsonb_build_object(
    'booking_id',id,'reference',coalesce(order_id,id)::text,'status',status,
    'arrival_date',arrival_date,'departure_date',departure_date,'guest_count',guests,
    'allocation',allocation,'currency',currency,
    'customer_total',CASE WHEN currency IS NOT NULL AND amount>=0 THEN amount END,
    'payment',jsonb_build_object(
      'state',CASE WHEN order_status IN ('compensation_required','compensated') THEN 'payment_review_required'
                   WHEN recorded_paid IS NOT NULL THEN 'recorded_online_payment'
                   WHEN order_status='payment_pending' THEN 'pending'
                   ELSE 'no_verified_online_amount' END,
      'paid',CASE WHEN currency IS NOT NULL AND recorded_paid>=0 THEN recorded_paid END,
      'remaining',NULL::numeric,
      'cypruseye_commission',CASE WHEN currency IS NOT NULL AND jsonb_typeof(authority->'gross')='number'
          AND (authority->>'gross')::numeric=amount AND jsonb_typeof(authority->'commission')='number'
          THEN (authority->>'commission')::numeric END,
      'partner_net',CASE WHEN currency IS NOT NULL AND jsonb_typeof(authority->'gross')='number'
          AND (authority->>'gross')::numeric=amount AND jsonb_typeof(authority->'partner_net')='number'
          THEN (authority->>'partner_net')::numeric END,
      'currency',currency)
  ) ORDER BY created_at DESC,id DESC) FROM amounts),'[]'::jsonb)
 ) INTO result;
 RETURN result;
END
$fn$;
REVOKE ALL ON FUNCTION public.hotel_v2_admin_get_bookings_payments_v1(uuid,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hotel_v2_admin_get_bookings_payments_v1(uuid,integer) TO authenticated;

DO $post$
DECLARE admin_id uuid; sample_id uuid; payload jsonb;
BEGIN
 IF NOT hotels_post_114493_private.catalog_epoch_is_exact_114493() THEN
  RAISE EXCEPTION 'History RPC altered existing pricing certificate';
 END IF;
 IF has_function_privilege('anon','public.hotel_v2_admin_get_bookings_payments_v1(uuid,integer)','EXECUTE')
    OR NOT has_function_privilege('authenticated','public.hotel_v2_admin_get_bookings_payments_v1(uuid,integer)','EXECUTE') THEN
  RAISE EXCEPTION 'History RPC grants invalid';
 END IF;
 SELECT id INTO admin_id FROM public.profiles WHERE is_admin LIMIT 1;
 SELECT id INTO sample_id FROM public.hotels WHERE architecture_version='rooms_v2' AND is_published LIMIT 1;
 IF admin_id IS NULL OR sample_id IS NULL THEN RAISE EXCEPTION 'Admin history smoke fixture missing'; END IF;
 PERFORM set_config('request.jwt.claim.sub','',true);
 PERFORM set_config('request.jwt.claims','{}',true);
 BEGIN
  PERFORM public.hotel_v2_admin_get_bookings_payments_v1(sample_id,100);
  RAISE EXCEPTION 'Anonymous history call unexpectedly allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
 payload:=public.hotel_v2_admin_get_bookings_payments_v1(sample_id,100);
 IF payload->>'hotel_id' IS DISTINCT FROM sample_id::text
    OR (payload->'summary'->>'total_bookings')::bigint IS DISTINCT FROM (SELECT count(*) FROM public.hotel_bookings WHERE hotel_id=sample_id)
    OR jsonb_array_length(payload->'bookings')>100 THEN
  RAISE EXCEPTION 'Admin history read smoke failed';
 END IF;
 PERFORM set_config('request.jwt.claim.sub','',true);
 PERFORM set_config('request.jwt.claims','{}',true);
END
$post$;
