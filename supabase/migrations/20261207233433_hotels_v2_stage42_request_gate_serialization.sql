-- Hotels Stage42 release candidate; no activation, no gate value changes.
-- Apply within a transaction only after isolated concurrency regression passes.
SET LOCAL lock_timeout='3s';
DO $preflight$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_proc p
   WHERE p.oid=to_regprocedure('hotels_public_booking_114497_private.require_request_only()')
     AND p.prosecdef AND p.provolatile='v'
     AND p.proconfig=ARRAY['search_path=pg_catalog, public, auth']
     AND p.proowner='postgres'::regrole
     AND p.proacl::text='{postgres=X/postgres}'
     AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='7fe49afff60cade7b16f201ad0fc7e200679598c668e5dbb4b807b13f89652d2'
 ) THEN RAISE EXCEPTION 'stage42_request_gate_predecessor_mismatch'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $preflight$;

CREATE OR REPLACE FUNCTION hotels_public_booking_114497_private.require_request_only()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth' AS $f$
DECLARE v_enabled boolean;
BEGIN
  PERFORM hotels_public_booking_114494_private.require_safety();
  IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN
    RAISE EXCEPTION USING errcode='42501',message='hotels_114497_global_booking_must_remain_off';
  END IF;
  -- All write-capable transactions hold a shared row lock until their
  -- commit/rollback. Disabling the request gate waits for those transactions.
  -- Explicit read-only transactions cannot mutate bookings and need no row lock.
  IF current_setting('transaction_read_only')='on' THEN
    SELECT request_mode_enabled INTO v_enabled
    FROM hotels_public_booking_114497_private.request_mode_gate
    WHERE singleton AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid;
  ELSE
    SELECT request_mode_enabled INTO v_enabled
    FROM hotels_public_booking_114497_private.request_mode_gate
    WHERE singleton AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
    FOR SHARE;
  END IF;
  IF v_enabled IS DISTINCT FROM true THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_requests_not_enabled';
  END IF;
  IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN
    RAISE EXCEPTION USING errcode='42501',message='hotels_114497_global_booking_must_remain_off';
  END IF;
END $f$;
DO $verify$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF NOT EXISTS(SELECT 1 FROM pg_proc p
 WHERE p.oid='hotels_public_booking_114497_private.require_request_only()'::regprocedure
 AND p.prosecdef AND p.provolatile='v' AND p.proowner='postgres'::regrole
 AND p.proconfig=ARRAY['search_path=pg_catalog, public, auth']
 AND p.proacl::text='{postgres=X/postgres}') THEN
   RAISE EXCEPTION 'stage42_request_gate_acl_drift';
 END IF;
END $verify$;
