\set ON_ERROR_STOP on
-- Run ONLY after the isolated synthetic test. No native schema certification.
BEGIN;
UPDATE hotels_public_booking_114494_private.global_flag SET enabled=false;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN hold_id uuid;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN paid_at timestamptz;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN payment_id text;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN session_id text;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN transfer_id text;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN checkout_url text;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN confirmed_at timestamptz;
CREATE TABLE hotels_public_booking_114494_private.payment_jobs(order_id uuid);
CREATE TABLE public.hotel_booking_room_allocations(booking_id uuid);
SET LOCAL ROLE anon;
DO $guest$
DECLARE issued jsonb;
BEGIN
 issued:=public.hotel_v2_public_create_request_quote_114497('{}'::jsonb);
 PERFORM public.hotel_v2_public_begin_request_114497((issued->>'quote_id')::uuid,issued->>'lookup_token',
 '{"name":"Synthetic Guest","email":"synthetic@example.invalid","lang":"pl"}'::jsonb);
 PERFORM set_config('synthetic.decline_order',issued->>'quote_id',true);
 PERFORM set_config('synthetic.decline_token',issued->>'lookup_token',true);
END $guest$;
RESET ROLE;
UPDATE public.partner_service_fulfillments f SET id='70000000-0000-4000-8000-000000000001'
FROM hotels_public_booking_114494_private.orders o WHERE f.booking_id=o.booking_id AND f.resource_type='hotels'
AND o.id=current_setting('synthetic.decline_order')::uuid;
-- Use a confirmed order from the earlier committed fixture, not a previous session GUC.
UPDATE public.partner_service_fulfillments f SET id='70000000-0000-4000-8000-000000000003'
FROM hotels_public_booking_114494_private.orders o WHERE f.booking_id=o.booking_id AND f.resource_type='hotels'
AND o.status='confirmed';
DO $confirmed$
DECLARE x uuid;
BEGIN
 SELECT id INTO STRICT x FROM hotels_public_booking_114494_private.orders WHERE status='confirmed';
 PERFORM set_config('synthetic.confirmed_order',x::text,true);
END $confirmed$;
-- Deliberate same booking id for another product: guard must not touch it.
INSERT INTO public.partner_service_fulfillments(id,partner_id,resource_type,resource_id,booking_id,status)
SELECT '70000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000001',
 'cars','9b6d99a0-923a-4fbc-be54-c066e856e6ca',booking_id,'pending_acceptance'
FROM hotels_public_booking_114494_private.orders WHERE id=current_setting('synthetic.decline_order')::uuid;
UPDATE public.partner_service_fulfillments SET status='awaiting_payment'
WHERE id='70000000-0000-4000-8000-000000000002';
-- The production shared relation is certified and must not receive new triggers.
-- Test the service-only interlock used by the legacy Edge action.
INSERT INTO public.partner_service_fulfillments(id,partner_id,resource_type,resource_id,booking_id,status)
VALUES('70000000-0000-4000-8000-000000000004','40000000-0000-4000-8000-000000000001','hotels',
 '9b6d99a0-923a-4fbc-be54-c066e856e6ca','70000000-0000-4000-8000-000000000005','pending_acceptance');
SET LOCAL ROLE service_role;
DO $legacy$
DECLARE act text; result jsonb;
BEGIN
 FOREACH act IN ARRAY ARRAY['accept','reject','mark_paid','send_deposit_email'] LOOP
   result:=public.hotel_v2_service_legacy_request_access_114497('70000000-0000-4000-8000-000000000001',act);
   IF result->'allowed' IS DISTINCT FROM 'false'::jsonb OR result->'managed' IS DISTINCT FROM 'true'::jsonb
   THEN RAISE EXCEPTION 'pending_legacy_decision_allowed'; END IF;
   result:=public.hotel_v2_service_legacy_request_access_114497('70000000-0000-4000-8000-000000000003',act);
   IF result->'allowed' IS DISTINCT FROM to_jsonb(act<>'reject') OR result->'managed' IS DISTINCT FROM 'true'::jsonb
   THEN RAISE EXCEPTION 'confirmed_legacy_action_inconsistent'; END IF;
   result:=public.hotel_v2_service_legacy_request_access_114497('70000000-0000-4000-8000-000000000004',act);
   IF result->'allowed' IS DISTINCT FROM 'true'::jsonb OR result->'managed' IS DISTINCT FROM 'false'::jsonb
   THEN RAISE EXCEPTION 'historical_legacy_action_changed'; END IF;
 END LOOP;
END $legacy$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $legacy_acl$
BEGIN
 BEGIN
  PERFORM public.hotel_v2_service_legacy_request_access_114497('70000000-0000-4000-8000-000000000001','accept');
  RAISE EXCEPTION 'authenticated_service_guard_allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $legacy_acl$;
RESET ROLE;
-- Confirmed requests retain existing partner commission/payment lifecycle.
UPDATE public.partner_service_fulfillments SET status='awaiting_payment'
WHERE id='70000000-0000-4000-8000-000000000003';
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
DO $decision$
DECLARE p constant uuid:='40000000-0000-4000-8000-000000000001';
 id uuid:=current_setting('synthetic.decline_order')::uuid;
 first_receipt jsonb;
BEGIN
 BEGIN
   PERFORM public.hotel_v2_partner_decline_request_114497(current_setting('synthetic.confirmed_order')::uuid,p,'No availability');
   RAISE EXCEPTION 'confirmed_stay_declined';
 EXCEPTION WHEN SQLSTATE 'PT409' THEN
   IF SQLERRM<>'hotels_114497_decline_not_pending_unpaid' THEN RAISE; END IF;
 END;
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',true);
 BEGIN
   PERFORM public.hotel_v2_partner_decline_request_114497(id,p,'No availability');
   RAISE EXCEPTION 'foreign_actor_declined';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'synthetic_membership_denied' THEN RAISE; END IF; END;
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',true);
 first_receipt:=public.hotel_v2_partner_decline_request_114497(id,p,'No availability');
 IF first_receipt->>'status'<>'declined' OR first_receipt->'payment_required' IS DISTINCT FROM 'false'::jsonb
 OR public.hotel_v2_partner_decline_request_114497(id,p,'No availability') IS DISTINCT FROM first_receipt
 THEN RAISE EXCEPTION 'decline_replay_failed'; END IF;
 BEGIN
   PERFORM public.hotel_v2_partner_accept_request_114497(id,p);
   RAISE EXCEPTION 'declined_order_confirmed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_114497_acceptance_denied' THEN RAISE; END IF; END;
 IF jsonb_array_length(public.hotel_v2_partner_pending_requests_114497(p)->'requests')<>0
 THEN RAISE EXCEPTION 'declined_still_pending'; END IF;
END $decision$;
RESET ROLE;
DO $verify$
BEGIN
 IF (SELECT status FROM public.partner_service_fulfillments WHERE id='70000000-0000-4000-8000-000000000001')<>'rejected'
 OR (SELECT status FROM public.partner_service_fulfillments WHERE id='70000000-0000-4000-8000-000000000002')<>'awaiting_payment'
 OR (SELECT count(*) FROM public.partner_audit_log)<>1
 OR (SELECT b.status FROM public.hotel_bookings b JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
     WHERE o.id=current_setting('synthetic.decline_order')::uuid)<>'cancelled'
 OR EXISTS(SELECT FROM hotels_public_booking_114494_private.payment_jobs)
 OR EXISTS(SELECT FROM public.hotel_booking_room_allocations)
 THEN RAISE EXCEPTION 'decline_side_effect_contract'; END IF;
END $verify$;
SET LOCAL ROLE service_role;
DO $declined_legacy$
DECLARE act text;
BEGIN
 FOREACH act IN ARRAY ARRAY['accept','reject','mark_paid','send_deposit_email'] LOOP
  IF public.hotel_v2_service_legacy_request_access_114497('70000000-0000-4000-8000-000000000001',act)->'allowed'
  IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'declined_legacy_action_allowed'; END IF;
 END LOOP;
END $declined_legacy$;
RESET ROLE;
DO $mail_queue$
DECLARE v_order_id uuid:=current_setting('synthetic.decline_order')::uuid;
BEGIN
 IF (SELECT count(*) FROM public.admin_notification_jobs WHERE record_id=v_order_id::text AND event='hotel_request_decision')<>1
 OR (SELECT count(*) FROM hotels_public_booking_114497_private.decision_delivery WHERE order_id=v_order_id AND decision='declined' AND state='queued')<>1
 OR EXISTS(SELECT 1 FROM public.admin_notification_jobs WHERE record_id=v_order_id::text AND payload::text LIKE '%@%')
 THEN RAISE EXCEPTION 'decision_queue_contract'; END IF;
END $mail_queue$;
SET LOCAL ROLE authenticated;
DO $deny_mail$
BEGIN
 BEGIN
  PERFORM public.hotel_v2_service_claim_request_decision_114497(current_setting('synthetic.decline_order')::uuid);
  RAISE EXCEPTION 'authenticated_claim_allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $deny_mail$;
RESET ROLE;
SET LOCAL ROLE service_role;
DO $not_processing$
BEGIN
 BEGIN
  PERFORM public.hotel_v2_service_claim_request_decision_114497(current_setting('synthetic.decline_order')::uuid);
  RAISE EXCEPTION 'non_processing_claim_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_114497_decision_job_denied' THEN RAISE; END IF; END;
END $not_processing$;
RESET ROLE;
UPDATE public.admin_notification_jobs SET status='processing' WHERE event='hotel_request_decision';
SET LOCAL ROLE service_role;
DO $delivery$
DECLARE id uuid:=current_setting('synthetic.decline_order')::uuid; result jsonb; attempt uuid;
BEGIN
 result:=public.hotel_v2_service_claim_request_decision_114497(id);
 attempt:=(result->>'attempt_id')::uuid;
 IF result->>'state'<>'claimed' OR result->>'email'<>'synthetic@example.invalid' OR result->>'decision'<>'declined'
 OR public.hotel_v2_service_claim_request_decision_114497(id)->>'state'<>'review_required'
 OR public.hotel_v2_service_finish_request_decision_114497(id,gen_random_uuid(),true)
 OR NOT public.hotel_v2_service_finish_request_decision_114497(id,attempt,true)
 OR public.hotel_v2_service_finish_request_decision_114497(id,attempt,true)
 OR public.hotel_v2_service_claim_request_decision_114497(id)->>'state'<>'sent'
 THEN RAISE EXCEPTION 'decision_delivery_once'; END IF;
END $delivery$;
RESET ROLE;
SET LOCAL ROLE service_role;
DO $confirmed_delivery$
DECLARE v_order uuid:=current_setting('synthetic.confirmed_order')::uuid;
 receipt jsonb;
BEGIN
 receipt:=public.hotel_v2_service_claim_request_decision_114497(v_order);
 IF receipt->>'state'<>'claimed' OR receipt->>'decision'<>'confirmed'
 OR NOT public.hotel_v2_service_finish_request_decision_114497(v_order,(receipt->>'attempt_id')::uuid,false)
 OR public.hotel_v2_service_claim_request_decision_114497(v_order)->>'state'<>'review_required'
 THEN RAISE EXCEPTION 'confirmed_delivery_uncertain_not_preserved'; END IF;
END $confirmed_delivery$;
RESET ROLE;
\echo CONFIRMED_AND_DECLINED_DECISION_DELIVERY=PASS
\echo DECISION_QUEUE_AND_SERVICE_SINGLE_CLAIM=PASS
SET LOCAL ROLE anon;
DO $read$
BEGIN
 IF public.hotel_v2_public_begin_request_114497(current_setting('synthetic.decline_order')::uuid,current_setting('synthetic.decline_token'),
 '{"name":"Synthetic Guest","email":"synthetic@example.invalid","lang":"pl"}'::jsonb)->>'status'<>'declined'
 THEN RAISE EXCEPTION 'declined_receipt_lost'; END IF;
END $read$;
RESET ROLE;
ROLLBACK;
\echo DECLINE_ATOMIC_STATUS_AND_LEGACY_GUARD=PASS
\echo OTHER_PRODUCT_STATUS_UNCHANGED=PASS
\echo NATIVE_DECLINE_TRIGGER_INTEGRATION=NOT_TESTED
