SET LOCAL lock_timeout='2s';
CREATE OR REPLACE FUNCTION public.customer_get_hotel_v2_orders(p_booking_ids uuid[])
 RETURNS TABLE(booking_id uuid, order_id uuid, status text, mode text, payment_required boolean, paid_at timestamp with time zone, hold_expires_at timestamp with time zone, checkout_url text, due_now numeric, due_to_partner numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_uid uuid := auth.uid(); v_email text;
BEGIN
  IF v_uid IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')='true' THEN
    RAISE EXCEPTION USING errcode='42501',message='hotel_customer_order_auth_required';
  END IF;
  IF p_booking_ids IS NULL OR cardinality(p_booking_ids)>100 THEN
    RAISE EXCEPTION USING errcode='22023',message='hotel_customer_order_invalid_ids';
  END IF;
  SELECT nullif(lower(btrim(u.email)),'') INTO v_email
  FROM auth.users u WHERE u.id=v_uid AND u.email_confirmed_at IS NOT NULL
    AND lower(btrim(u.email))=lower(btrim(coalesce(auth.jwt()->>'email','')));
  IF v_email IS NULL THEN RETURN; END IF;
  -- Authorize before reading private payment state. A reference is never proof of ownership.
  IF NOT EXISTS(
    SELECT 1 FROM public.hotel_bookings b
    JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
    WHERE b.id=ANY(p_booking_ids)
    AND lower(btrim(b.customer_email))=v_email
    AND (b.user_id=v_uid OR b.created_by=v_uid OR
      (b.user_id IS NULL AND b.created_by IS NULL AND lower(btrim(b.customer_email))=v_email))
  ) THEN RETURN; END IF;
  PERFORM hotels_public_booking_114494_private.require_safety();
  RETURN QUERY
  WITH owned AS MATERIALIZED (
    SELECT b.id AS bid,o.id AS oid,o.mode AS omode,o.paid_at AS opaid
    FROM public.hotel_bookings b
    JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
    WHERE b.id=ANY(p_booking_ids)
    AND lower(btrim(b.customer_email))=v_email
    AND (b.user_id=v_uid OR b.created_by=v_uid OR
      (b.user_id IS NULL AND b.created_by IS NULL AND lower(btrim(b.customer_email))=v_email))
  ), receipts AS MATERIALIZED (
    SELECT x.*,CASE WHEN EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes a WHERE a.quote_id=x.oid)
      THEN hotels_stage42_auto_private.status(x.oid)
      ELSE hotels_stage42_request_fee_private.status(x.oid) END AS receipt
    FROM owned x
  )
  SELECT r.bid,r.oid,r.receipt->>'status',r.omode,
    (r.receipt->>'payment_required')::boolean,r.opaid,
    (r.receipt->>'hold_expires_at')::timestamptz,
    CASE WHEN r.receipt->>'status'='payment_pending' AND (r.receipt->>'payment_required')::boolean IS TRUE
      AND (r.receipt->>'hold_expires_at')::timestamptz>clock_timestamp()
      THEN r.receipt->>'checkout_url' END,
    (r.receipt->'quote'->>'due_now')::numeric,
    (r.receipt->'quote'->>'due_to_partner')::numeric
  FROM receipts r WHERE r.receipt->>'order_id'=r.oid::text AND r.receipt->>'mode'=r.omode;
END
$function$
;
DO $check$ BEGIN IF has_function_privilege('anon','public.customer_get_hotel_v2_orders(uuid[])','EXECUTE') OR NOT has_function_privilege('authenticated','public.customer_get_hotel_v2_orders(uuid[])','EXECUTE') THEN RAISE EXCEPTION 'invalid ACL'; END IF; PERFORM hotels_public_booking_114494_private.require_safety(); END $check$;