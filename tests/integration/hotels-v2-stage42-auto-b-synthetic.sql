\set ON_ERROR_STOP on
-- Only the isolated synthetic DB created by the existing Docker harness.
-- No authentic calendar/price data, notifications or provider calls.
DO $pre$
BEGIN
 IF current_database()<>'hotels_stage42_auto_rehearsal' OR inet_server_addr() IS NOT NULL THEN RAISE EXCEPTION 'not_isolated_auto_fixture'; END IF;
END $pre$;
-- The bootstrap's public_quote is an intentional stub. Use the actual narrow projection.
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.public_quote(p jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'pg_catalog' AS $f$
 SELECT p-ARRAY['partner_id','account_id','commission_fingerprint','partner_net','commission']
$f$;

BEGIN;
SET LOCAL ROLE anon;
DO $gate$
BEGIN
 IF public.hotel_v2_public_auto_capability_stage42()->'enabled' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'auto_not_off'; END IF;
 BEGIN
 PERFORM public.hotel_v2_public_create_auto_quote_stage42('{}'::jsonb);
 RAISE EXCEPTION 'auto_disabled_admitted';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_stage42_auto_disabled' THEN RAISE; END IF; END;
END $gate$;
RESET ROLE;
UPDATE hotels_stage42_auto_private.gate SET enabled=true WHERE singleton;
SET LOCAL ROLE anon;
DO $guest$
DECLARE req jsonb:='{"hotel_id":"9b6d99a0-923a-4fbc-be54-c066e856e6ca","arrival_date":"2027-04-10","departure_date":"2027-04-12","adults":2,"child_ages":[],"room_type_id":"11111111-1111-4111-8111-111111111111","selected_extra_ids":[]}';
 customer jsonb:='{"name":"Synthetic Auto Guest","email":"auto@example.invalid","lang":"en"}';
 preview jsonb; issued jsonb; result jsonb; replay jsonb; quote_id uuid; token text; overlap jsonb;
BEGIN
 preview:=public.hotel_v2_public_auto_options_stage42(req);
 IF preview->'can_submit' IS DISTINCT FROM 'true'::jsonb
 OR preview#>'{quote,due_now}' IS DISTINCT FROM '0'::jsonb
 OR preview#>'{quote,due_to_partner}' IS DISTINCT FROM preview#>'{quote,gross}'
 OR (preview->'quote')?|ARRAY['commission','account_id','partner_id','partner_net','commission_fingerprint']
 THEN RAISE EXCEPTION 'auto_quote_not_zero_due_or_private'; END IF;
 issued:=public.hotel_v2_public_create_auto_quote_stage42(req);
 overlap:=public.hotel_v2_public_create_auto_quote_stage42(req);
 IF issued->'quote' IS DISTINCT FROM preview->'quote' THEN RAISE EXCEPTION 'auto_quote_drift'; END IF;
 quote_id:=(issued->>'quote_id')::uuid;token:=issued->>'lookup_token';
 result:=public.hotel_v2_public_begin_auto_booking_stage42(quote_id,token,customer);
 IF result->>'status' IS DISTINCT FROM 'confirmed'
 OR result->>'mode' IS DISTINCT FROM 'B'
 OR result->'payment_required' IS DISTINCT FROM 'false'::jsonb
 OR result->'quote' IS DISTINCT FROM preview->'quote'
 OR result->'checkout_url' IS DISTINCT FROM 'null'::jsonb
 THEN RAISE EXCEPTION 'auto_receipt'; END IF;
 replay:=public.hotel_v2_public_begin_auto_booking_stage42(quote_id,token,customer);
 IF replay IS DISTINCT FROM result OR public.hotel_v2_public_auto_status_stage42(quote_id,token) IS DISTINCT FROM result THEN RAISE EXCEPTION 'auto_replay_or_status'; END IF;
 BEGIN
  PERFORM public.hotel_v2_public_begin_auto_booking_stage42((overlap->>'quote_id')::uuid,overlap->>'lookup_token',customer);
  RAISE EXCEPTION 'overlap_admitted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_114494_stale_quote' THEN RAISE; END IF; END;
 IF public.hotel_v2_public_auto_options_stage42(req)->'can_submit' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'overlap_preview'; END IF;
 PERFORM set_config('stage42.auto_order',quote_id::text,true);
 -- Group booking, separate dates, should commit both apartments together.
 req:=req||'{"adults":5,"arrival_date":"2027-06-10","departure_date":"2027-06-12","room_type_id":null}';
 issued:=public.hotel_v2_public_create_auto_quote_stage42(req);
 result:=public.hotel_v2_public_begin_auto_booking_stage42((issued->>'quote_id')::uuid,issued->>'lookup_token',customer);
 IF result->>'status'<>'confirmed' OR jsonb_array_length(result#>'{quote,allocation}')<>2 THEN RAISE EXCEPTION 'group_confirmation'; END IF;
END $guest$;
RESET ROLE;
DO $inventory$
BEGIN
 IF (SELECT count(*) FROM hotels_public_booking_114494_private.orders WHERE mode='B' AND status='confirmed' AND paid_at IS NULL AND hold_id IS NULL)=2
 AND (SELECT count(*) FROM public.hotel_booking_room_allocations)=3
 AND (SELECT count(*) FROM public.hotel_inventory_commitments)=6
 AND (SELECT count(*) FROM public.partner_service_fulfillments WHERE status='accepted' AND contact_revealed_at IS NOT NULL AND accepted_by IS NULL)=2
 AND NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds)
 AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs)
 THEN RAISE NOTICE 'AUTO_B_CONFIRMED_GROUP_CONTACT_NO_PAYMENT=PASS';
 ELSE RAISE EXCEPTION 'auto_inventory_or_fulfillment'; END IF;
END $inventory$;
UPDATE hotels_public_booking_114494_private.fixture_control SET blocked=true;
SET LOCAL ROLE anon;
DO $unavailable$
DECLARE req jsonb:='{"hotel_id":"9b6d99a0-923a-4fbc-be54-c066e856e6ca","arrival_date":"2027-08-10","departure_date":"2027-08-12","adults":2,"child_ages":[],"room_type_id":"11111111-1111-4111-8111-111111111111","selected_extra_ids":[]}';
BEGIN
 IF public.hotel_v2_public_auto_options_stage42(req)->'can_submit' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'blocked_calendar'; END IF;
 BEGIN
 PERFORM public.hotel_v2_public_create_auto_quote_stage42(req); RAISE EXCEPTION 'blocked_quote';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_stage42_auto_mode_required' THEN RAISE; END IF; END;
END $unavailable$;
RESET ROLE;
UPDATE hotels_public_booking_114494_private.fixture_control SET blocked=false,mode='C';
SET LOCAL ROLE anon;
DO $wrong_mode$
BEGIN
 BEGIN
 PERFORM public.hotel_v2_public_create_auto_quote_stage42('{"hotel_id":"9b6d99a0-923a-4fbc-be54-c066e856e6ca","arrival_date":"2027-08-10","departure_date":"2027-08-12","adults":2,"child_ages":[],"room_type_id":"11111111-1111-4111-8111-111111111111","selected_extra_ids":[]}'::jsonb);
 RAISE EXCEPTION 'mode_c_admitted';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_stage42_auto_mode_required' THEN RAISE; END IF; END;
END $wrong_mode$;
RESET ROLE;
ROLLBACK;
\echo AUTO_B_MODE_SCOPE_UNAVAILABLE_OVERLAP_REPLAY=PASS
