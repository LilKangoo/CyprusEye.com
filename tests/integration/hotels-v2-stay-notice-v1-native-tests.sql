\set ON_ERROR_STOP on
-- Runs in disposable isolated fixture only, after the new candidate is installed.
CREATE TABLE IF NOT EXISTS public.partners(id uuid PRIMARY KEY,status text NOT NULL,email text,notification_email text);
INSERT INTO public.partners(id,status,email,notification_email) VALUES('40000000-0000-4000-8000-000000000001','active','partner-fallback@example.invalid','partner@example.invalid');
DO $f$ BEGIN
 IF EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery) OR NOT has_function_privilege('service_role','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE')
 OR has_function_privilege('authenticated','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE')
 OR has_function_privilege('anon','public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE')
 OR has_function_privilege('authenticated','public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE')
 OR has_table_privilege('service_role','hotels_stay_notice_v1_private.delivery','SELECT') THEN RAISE EXCEPTION 'notice_acl'; END IF;
END $f$;
\echo NOTICE_PRIVATE_SERVICE_ACL=PASS
CREATE FUNCTION public.fixture_notice_paid(p_mode text,p_bundle boolean) RETURNS void LANGUAGE plpgsql AS $f$
DECLARE oid uuid; e jsonb; d uuid; c jsonb; a uuid; partner_notice uuid; cancelled_guest uuid; cancelled_partner uuid; snap jsonb; f_id uuid; r jsonb;
BEGIN
 UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
 UPDATE hotels_public_booking_114494_private.fixture_control SET mode=p_mode;
 UPDATE hotels_cancel_v1_private.gate SET enabled=true;
 oid:=public.fixture_start_paid(p_bundle);
 IF EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid) THEN RAISE EXCEPTION 'unpaid_notice'; END IF;
 SELECT f.id INTO STRICT f_id FROM public.partner_service_fulfillments f JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=f.booking_id WHERE o.id=oid;
 PERFORM set_config('request.jwt.claim.role','service_role',true);
 IF public.hotel_v2_service_skip_paid_pending_notice_v1(f_id) IS DISTINCT FROM true THEN RAISE EXCEPTION 'legacy_paid_notice'; END IF;
 e:=public.fixture_event(oid);
 IF hotels_public_booking_114494_private.payment_core(e)->>'status' IS DISTINCT FROM 'confirmed' THEN RAISE EXCEPTION 'paid_confirmation'; END IF;
 PERFORM hotels_public_booking_114494_private.payment_core(e);
 IF (SELECT count(*) FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='confirmed')<>2 THEN RAISE EXCEPTION 'confirmation_notice_count'; END IF;
 SELECT id INTO STRICT d FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='confirmed' AND audience='guest';
 SELECT id INTO STRICT partner_notice FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='confirmed' AND audience='partner';
 BEGIN PERFORM public.hotel_v2_service_claim_stay_notice_v1(d); RAISE EXCEPTION 'unclaimed_queue_allowed'; EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotel_notice_v1_queue_required' THEN RAISE; END IF; END;
 UPDATE public.admin_notification_jobs SET status='processing' WHERE event='hotel_stay_status_v1' AND record_id=d::text;
 c:=public.hotel_v2_service_claim_stay_notice_v1(d);a:=(c->>'attempt_id')::uuid;
 IF c->>'email' IS DISTINCT FROM 'guest@example.invalid' OR c->>'audience' IS DISTINCT FROM 'guest' OR c->>'decision' IS DISTINCT FROM 'confirmed' OR c->>'mode' IS DISTINCT FROM p_mode THEN RAISE EXCEPTION 'guest_notice_claim'; END IF;
 IF public.hotel_v2_service_claim_stay_notice_v1(d)->>'state' IS DISTINCT FROM 'review_required' OR public.hotel_v2_service_finish_stay_notice_v1(d,gen_random_uuid(),true) IS DISTINCT FROM false THEN RAISE EXCEPTION 'claim_replay_or_attempt'; END IF;
 IF public.hotel_v2_service_finish_stay_notice_v1(d,a,true) IS DISTINCT FROM true OR public.hotel_v2_service_claim_stay_notice_v1(d)->>'state' IS DISTINCT FROM 'sent' THEN RAISE EXCEPTION 'guest_notice_finish'; END IF;
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000099',true);
 snap:=public.hotel_v2_admin_preview_cancellation_v1(oid);
 IF snap->'can_cancel' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'cancel_preview'; END IF;
 r:=public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint','customer_request',true);
 IF r->>'status' IS DISTINCT FROM 'cancelled' THEN RAISE EXCEPTION 'cancel_status'; END IF;
 PERFORM public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint','customer_request',true);
 PERFORM hotels_public_booking_114494_private.payment_core(e);
 IF (SELECT count(*) FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid)<>4 OR (SELECT state FROM hotels_stay_notice_v1_private.delivery WHERE id=partner_notice) IS DISTINCT FROM 'superseded' THEN RAISE EXCEPTION 'cancel_notice_replay_or_stale'; END IF;
 SELECT id INTO STRICT cancelled_guest FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='cancelled' AND audience='guest';
 SELECT id INTO STRICT cancelled_partner FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='cancelled' AND audience='partner';
 UPDATE public.admin_notification_jobs SET status='processing' WHERE event='hotel_stay_status_v1' AND record_id IN(partner_notice::text,cancelled_guest::text,cancelled_partner::text);
 IF public.hotel_v2_service_claim_stay_notice_v1(partner_notice)->>'state' IS DISTINCT FROM 'superseded' THEN RAISE EXCEPTION 'stale_confirm_delivered'; END IF;
 c:=public.hotel_v2_service_claim_stay_notice_v1(cancelled_guest);
 IF c->>'decision' IS DISTINCT FROM 'cancelled' OR c->>'email' IS DISTINCT FROM 'guest@example.invalid' THEN RAISE EXCEPTION 'cancelled_guest_notice'; END IF;
 IF public.hotel_v2_service_finish_stay_notice_v1(cancelled_guest,(c->>'attempt_id')::uuid,false) IS DISTINCT FROM true OR public.hotel_v2_service_claim_stay_notice_v1(cancelled_guest)->>'state' IS DISTINCT FROM 'review_required' THEN RAISE EXCEPTION 'uncertain_mail_retried'; END IF;
 c:=public.hotel_v2_service_claim_stay_notice_v1(cancelled_partner);
 IF c->>'email' IS DISTINCT FROM 'partner@example.invalid' OR c->>'audience' IS DISTINCT FROM 'partner' THEN RAISE EXCEPTION 'cancelled_partner_notice'; END IF;
 IF public.hotel_v2_service_finish_stay_notice_v1(cancelled_partner,(c->>'attempt_id')::uuid,true) IS DISTINCT FROM true THEN RAISE EXCEPTION 'partner_notice_finish'; END IF;
 IF EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=oid AND kind IN('refund','reversal')) OR EXISTS(SELECT 1 FROM public.admin_notification_jobs WHERE event='hotel_stay_status_v1' AND payload IS DISTINCT FROM jsonb_build_object('category','hotels','event','hotel_stay_status_v1','record_id',record_id,'table','hotel_stay_notice_v1')) THEN RAISE EXCEPTION 'finance_or_pii'; END IF;
END $f$;
BEGIN;
SELECT public.fixture_notice_paid('B',false);
ROLLBACK;
\echo NOTICE_B_CONFIRM_CANCEL_DEDUP_AND_RECIPIENTS=PASS
BEGIN;
SELECT public.fixture_notice_paid('C',true);
ROLLBACK;
\echo NOTICE_C_CONFIRM_CANCEL_DEDUP_AND_RECIPIENTS=PASS
BEGIN;
UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='A';
UPDATE hotels_cancel_v1_private.gate SET enabled=true;
DO $f$
DECLARE a jsonb; oid uuid; f_id uuid; snap jsonb;
BEGIN
 a:=public.hotel_v2_public_create_request_quote_114497(public.fixture_paid_request(false));oid:=(a->>'quote_id')::uuid;
 PERFORM public.hotel_v2_public_begin_request_114497(oid,a->>'lookup_token',public.fixture_paid_customer());
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',true);
 PERFORM public.hotel_v2_partner_accept_request_114497(oid,'40000000-0000-4000-8000-000000000001');
 IF EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid) OR (SELECT count(*) FROM hotels_public_booking_114497_private.decision_delivery WHERE order_id=oid)<>1 THEN RAISE EXCEPTION 'A_confirm_duplicate'; END IF;
 SELECT f.id INTO STRICT f_id FROM public.partner_service_fulfillments f JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=f.booking_id WHERE o.id=oid;
 PERFORM set_config('request.jwt.claim.role','service_role',true);
 IF public.hotel_v2_service_skip_paid_pending_notice_v1(f_id) IS DISTINCT FROM false THEN RAISE EXCEPTION 'A_pending_blocked'; END IF;
 UPDATE hotels_public_booking_114497_private.decision_delivery SET state='sent',attempt_id=gen_random_uuid(),attempted_at=clock_timestamp(),sent_at=clock_timestamp() WHERE order_id=oid;
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000099',true);
 snap:=public.hotel_v2_admin_preview_cancellation_v1(oid);
 IF public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint','customer_request',true)->>'status' IS DISTINCT FROM 'cancelled' THEN RAISE EXCEPTION 'A_cancel'; END IF;
 IF (SELECT count(*) FROM hotels_stay_notice_v1_private.delivery WHERE order_id=oid AND decision='cancelled')<>2 THEN RAISE EXCEPTION 'A_cancel_notice_count'; END IF;
END $f$;
ROLLBACK;
\echo NOTICE_A_LEGACY_CONFIRM_AND_NEW_CANCELLATION=PASS
DO $f$ BEGIN
 IF EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery) OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders) THEN RAISE EXCEPTION 'notice_test_residue'; END IF;
END $f$;
\echo NOTICE_NATIVE_SCENARIOS=PASS
