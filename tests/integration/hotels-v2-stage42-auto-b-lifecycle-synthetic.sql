\set ON_ERROR_STOP on
-- Runs only against the disposable network-isolated synthetic database.
DO $pre$
BEGIN
 IF current_database()<>'hotels_stage42_auto_rehearsal' OR inet_server_addr() IS NOT NULL THEN RAISE EXCEPTION 'not_isolated_auto_fixture'; END IF;
END $pre$;
BEGIN;
UPDATE hotels_stage42_auto_private.gate SET enabled=true;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_cancel_v1_private.gate SET enabled=true;
DO $test$
DECLARE req jsonb:=jsonb_build_object('hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca','arrival_date',(current_date+500)::text,'departure_date',(current_date+502)::text,'adults',5,'child_ages','[]'::jsonb,'room_type_id',NULL,'selected_extra_ids','[]'::jsonb);
 customer jsonb:='{"name":"Synthetic Auto Guest","email":"auto@example.invalid","lang":"en"}';
 preview jsonb; issued jsonb; result jsonb; oid uuid; token text; f_id uuid; d uuid; c jsonb; snap jsonb; legacy_quote jsonb;
BEGIN
 PERFORM set_config('request.jwt.claim.sub','',true);
 preview:=public.hotel_v2_public_paid_options_v1(req);
 IF preview->>'route' IS DISTINCT FROM 'auto' OR preview->'can_submit' IS DISTINCT FROM 'true'::jsonb
 OR preview#>'{quote,due_now}' IS DISTINCT FROM '0'::jsonb THEN RAISE EXCEPTION 'auto_route'; END IF;
 BEGIN
  PERFORM public.hotel_v2_public_create_paid_quote_v1(req);RAISE EXCEPTION 'legacy_paid_b_admitted';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_paid_v1_paid_mode_required' THEN RAISE; END IF; END;
 -- Explicitly model a paid quote left over from an older client. It cannot
 -- create a new paid B booking after the release.
 legacy_quote:=hotels_public_booking_114494_private.issue_quote(req);
 INSERT INTO hotels_paid_release_v1_private.quotes VALUES((legacy_quote->>'quote_id')::uuid);
 BEGIN
  PERFORM public.hotel_v2_public_begin_paid_booking_v1((legacy_quote->>'quote_id')::uuid,legacy_quote->>'lookup_token',customer);
  RAISE EXCEPTION 'legacy_b_begin_admitted';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_stage42_legacy_b_checkout_disabled' THEN RAISE; END IF; END;
 issued:=public.hotel_v2_public_create_auto_quote_stage42(req);oid:=(issued->>'quote_id')::uuid;token:=issued->>'lookup_token';
 result:=public.hotel_v2_public_begin_auto_booking_stage42(oid,token,customer);
 IF result->>'status' IS DISTINCT FROM 'confirmed' OR result->'payment_required' IS DISTINCT FROM 'false'::jsonb
 OR result IS DISTINCT FROM public.hotel_v2_public_booking_status_114494(oid,token) THEN RAISE EXCEPTION 'auto_status'; END IF;
 IF (SELECT count(*) FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='confirmed')<>2 THEN RAISE EXCEPTION 'auto_confirm_notice_count'; END IF;
 SELECT f.id INTO STRICT f_id FROM public.partner_service_fulfillments f JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=f.booking_id WHERE o.id=oid;
 PERFORM set_config('request.jwt.claim.role','service_role',true);
 IF public.hotel_v2_service_skip_paid_pending_notice_v1(f_id) IS DISTINCT FROM true OR public.hotel_v2_service_paid_legacy_guard_v1(f_id,'accept')->'allowed' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'auto_legacy_guard'; END IF;
 SELECT id INTO STRICT d FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='confirmed' AND audience='guest';
 UPDATE public.admin_notification_jobs SET status='processing' WHERE event='hotel_stay_status_v1' AND record_id=d::text;
 c:=public.hotel_v2_service_claim_stay_notice_v1(d);
 IF c->>'email' IS DISTINCT FROM 'auto@example.invalid' OR c->>'state' IS DISTINCT FROM 'claimed' THEN RAISE EXCEPTION 'auto_guest_notice_claim'; END IF;
 IF public.hotel_v2_service_finish_stay_notice_v1(d,(c->>'attempt_id')::uuid,true) IS DISTINCT FROM true THEN RAISE EXCEPTION 'auto_notice_finish'; END IF;
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000099',true);
 snap:=public.hotel_v2_admin_preview_cancellation_v1(oid);
 IF snap->'can_cancel' IS DISTINCT FROM 'true'::jsonb OR snap->'original_online_due' IS DISTINCT FROM '0'::jsonb THEN RAISE EXCEPTION 'auto_cancel_preview'; END IF;
 result:=public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint','customer_request',true);
 IF result->>'status' IS DISTINCT FROM 'cancelled' OR public.hotel_v2_public_booking_status_114494(oid,token)->>'status' IS DISTINCT FROM 'cancelled'
 OR (SELECT count(*) FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='cancelled')<>2
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs)
 OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments WHERE status='active')
 THEN RAISE EXCEPTION 'auto_cancel_incomplete'; END IF;
 RAISE NOTICE 'AUTO_B_EXISTING_FORM_LEGACY_GUARD_STATUS_NOTICE_CANCEL=PASS';
END $test$;
ROLLBACK;
-- C retains the original paid route, A retains request routing.
BEGIN;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true;
DO $test$
DECLARE req jsonb:='{"hotel_id":"9b6d99a0-923a-4fbc-be54-c066e856e6ca","arrival_date":"2027-10-10","departure_date":"2027-10-12","adults":2,"child_ages":[],"room_type_id":"11111111-1111-4111-8111-111111111111","selected_extra_ids":[]}';
BEGIN
 UPDATE hotels_public_booking_114494_private.fixture_control SET mode='C';
 IF public.hotel_v2_public_paid_options_v1(req)->>'route' IS DISTINCT FROM 'paid' THEN RAISE EXCEPTION 'C_route_changed'; END IF;
 UPDATE hotels_public_booking_114494_private.fixture_control SET mode='A';
 IF public.hotel_v2_public_paid_options_v1(req)->>'route' IS DISTINCT FROM 'request' THEN RAISE EXCEPTION 'A_route_changed'; END IF;
END $test$;
ROLLBACK;
\echo AUTO_B_A_C_ROUTE_ISOLATION=PASS
