-- Staged candidate only; apply after account dashboard is available and validated.
-- Guests may submit in all three modes. This is a bounded transaction recovery
-- capability, not a persistent public booking tracker.
BEGIN;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='30s';
CREATE FUNCTION hotels_public_booking_114494_private.require_guest_transaction_window(p_id uuid,p_token text,p_replay boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO pg_catalog
AS $function$
DECLARE
 v_mode text; v_status text; v_created timestamptz;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_quote(p_id,p_token);
 -- Replays serialize on the same key as the authentic begin functions.
 IF p_replay THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(p_id::text,114494));
 END IF;
 SELECT o.mode,o.status,o.created_at INTO v_mode,v_status,v_created
 FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_id;
 IF NOT FOUND THEN RETURN; END IF;
 -- Mode A partner acceptance and its payment are account-only immediately.
 -- Modes B/C retain short, opaque-token transaction recovery and initial checkout.
 IF v_created IS NULL OR v_created+interval '15 minutes'<=clock_timestamp()
    OR (v_mode='A' AND v_status<>'request_pending') THEN
   RAISE EXCEPTION USING errcode='42501',message='hotel_v2_customer_account_required';
 END IF;
END;
$function$;
REVOKE ALL ON FUNCTION hotels_public_booking_114494_private.require_guest_transaction_window(uuid,text,boolean)
FROM PUBLIC, anon, authenticated, service_role;

-- Source hotel_v2_public_auto_status_stage42: ba11659a1b682e0c4b192797a3ea5d38
CREATE OR REPLACE FUNCTION public.hotel_v2_public_auto_status_stage42(p_order_id uuid, p_lookup_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_order_id,p_lookup_token,false);
 RETURN hotels_stage42_auto_private.status(p_order_id);
END $function$;

-- Source hotel_v2_public_begin_auto_booking_stage42: 1de9911ddc3d88aa23ed2f17c63e8dcb
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_auto_booking_stage42(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE result jsonb;
BEGIN
 PERFORM hotels_stage42_auto_private.require_enabled();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 result:=hotels_stage42_auto_private.begin_b(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM 'B'
 OR result->>'status' NOT IN('confirmed','cancelled') OR result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
 RAISE EXCEPTION 'hotels_stage42_auto_receipt_scope'; END IF;
 RETURN result;
END $function$;

-- Source hotel_v2_public_begin_booking_114494: 0313d0234fc1bc99e1ed8b7aa10d1f0b
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_booking_114494(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_result jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_enabled();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 v_result:=hotels_public_booking_114494_private.begin_core(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 RETURN v_result;
END $function$;

-- Source hotel_v2_public_begin_paid_booking_v1: 1d25f576edf6a47c2f51cba2d9d1e38c
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_paid_booking_v1(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype; result jsonb;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 q:=hotels_public_booking_114494_private.require_quote(p_quote_id,p_lookup_token);
 IF NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes WHERE quote_id=p_quote_id)
 OR hotels_paid_release_v1_private.eligible(q.authority) IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_quote_scope'; END IF;
 IF q.authority->>'mode' IS DISTINCT FROM 'C' AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_quote_id AND o.mode='B') THEN
 RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_legacy_b_checkout_disabled'; END IF;
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 result:=hotels_public_booking_114494_private.begin_core(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM q.authority->>'mode'
 OR result->'payment_required' IS DISTINCT FROM 'true'::jsonb THEN
  RAISE EXCEPTION 'hotels_paid_v1_receipt_scope'; END IF;
 RETURN result;
END $function$;

-- Source hotel_v2_public_begin_request_114497: df43b359174978461f3e6b29f98e5262
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_request_114497(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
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
  PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
  v_result:=hotels_public_booking_114494_private.begin_core(
    p_quote_id,p_lookup_token,p_customer
  );
  -- A concurrent calendar activation must never silently promote this
  -- request-only endpoint into a payment or automatic booking.
  IF v_result->>'mode' IS DISTINCT FROM 'A'
    OR v_result->>'order_id' IS DISTINCT FROM p_quote_id::text
    OR v_result->>'status' IS NULL
    OR v_result->>'status' NOT IN ('request_pending','payment_pending','confirmed','declined','payment_failed','expired','compensation_required','compensated','cancelled')
    OR v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_changed';
  END IF;
  INSERT INTO hotels_public_booking_114497_private.request_orders(order_id)
    VALUES(p_quote_id) ON CONFLICT(order_id) DO NOTHING;
  PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
  RETURN hotels_stage42_request_fee_private.status(p_quote_id);
END $function$;

-- Source hotel_v2_public_booking_status_114494: 4a4dc74d65b690957c42a54b580d8814
CREATE OR REPLACE FUNCTION public.hotel_v2_public_booking_status_114494(p_order_id uuid, p_lookup_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_order_id,p_lookup_token,false);
 IF EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes WHERE quote_id=p_order_id) THEN
 RETURN hotels_stage42_auto_private.status(p_order_id); END IF;
 RETURN hotels_stage42_request_fee_private.status(p_order_id);
END $function$;

COMMIT;
