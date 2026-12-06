\set ON_ERROR_STOP on
-- Each isolated case rolls back. Auth roles/actor and quote provider are synthetic.
DO $f$
BEGIN
 IF (SELECT enabled FROM hotels_cancel_v1_private.gate WHERE singleton) IS DISTINCT FROM false
 OR has_function_privilege('anon','public.hotel_v2_admin_preview_cancellation_v1(uuid)','EXECUTE')
 OR has_function_privilege('anon','public.hotel_v2_admin_cancel_confirmed_v1(uuid,text,text,boolean)','EXECUTE')
 OR has_function_privilege('service_role','public.hotel_v2_admin_cancel_confirmed_v1(uuid,text,text,boolean)','EXECUTE')
 OR NOT has_function_privilege('authenticated','public.hotel_v2_admin_cancel_confirmed_v1(uuid,text,text,boolean)','EXECUTE')
 OR has_table_privilege('authenticated','hotels_cancel_v1_private.receipts','SELECT') THEN RAISE EXCEPTION 'fixture_cancel_acl'; END IF;
END $f$;
\echo CANCELLATION_DEFAULT_OFF_ACL=PASS
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
DO $f$
BEGIN
 BEGIN
  PERFORM public.hotel_v2_admin_preview_cancellation_v1('10000000-0000-4000-8000-000000000001'); RAISE EXCEPTION 'nonadmin_preview_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotel_cancel_v1_admin_required' THEN RAISE; END IF; END;
 BEGIN
  PERFORM public.hotel_v2_admin_cancel_confirmed_v1('10000000-0000-4000-8000-000000000001',repeat('a',64),'customer_request',true); RAISE EXCEPTION 'nonadmin_cancel_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotel_cancel_v1_admin_required' THEN RAISE; END IF; END;
END $f$;
ROLLBACK;
\echo NONADMIN_DENIED=PASS
-- Create a native A request, confirm through the actual partner RPC, and model
-- a terminal sent confirmation receipt. No real mail or provider contact.
BEGIN;
UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='A';
DO $f$
DECLARE issued jsonb; oid uuid; o hotels_public_booking_114494_private.orders%rowtype; snap jsonb; result jsonb; v_reason text:='customer_request';
BEGIN
 issued:=public.hotel_v2_public_create_request_quote_114497(public.fixture_paid_request(false)); oid:=(issued->>'quote_id')::uuid;
 PERFORM public.hotel_v2_public_begin_request_114497(oid,issued->>'lookup_token',public.fixture_paid_customer());
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',true);
 PERFORM public.hotel_v2_partner_accept_request_114497(oid,'40000000-0000-4000-8000-000000000001');
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=oid;
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000099',true);
 snap:=public.hotel_v2_admin_preview_cancellation_v1(o.booking_id);
 IF snap->'can_cancel' IS DISTINCT FROM 'false'::jsonb OR NOT (snap->'blockers' ? 'gate_off') THEN RAISE EXCEPTION 'cancel_default_gate'; END IF;
 BEGIN
  PERFORM public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint',v_reason,true); RAISE EXCEPTION 'disabled_cancel_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotel_cancel_v1_disabled' THEN RAISE; END IF; END;
 UPDATE hotels_cancel_v1_private.gate SET enabled=true;
 snap:=public.hotel_v2_admin_preview_cancellation_v1(oid);
 IF snap->'can_cancel' IS DISTINCT FROM 'false'::jsonb OR NOT (snap->'blockers' ? 'confirmation_mail_unresolved') THEN RAISE EXCEPTION 'cancel_inflight_mail_allowed'; END IF;
 UPDATE hotels_public_booking_114497_private.decision_delivery SET state='sent',attempt_id=gen_random_uuid(),attempted_at=clock_timestamp(),sent_at=clock_timestamp() WHERE order_id=oid;
 snap:=public.hotel_v2_admin_preview_cancellation_v1(oid);
 IF snap->'can_cancel' IS DISTINCT FROM 'true'::jsonb OR snap->>'mode'<>'A' OR snap->>'booking_id'<>o.booking_id::text OR snap->'room_nights' IS DISTINCT FROM '2'::jsonb THEN RAISE EXCEPTION 'A_cancel_preview %',snap->'blockers'; END IF;
 BEGIN
  PERFORM public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint',v_reason,false); RAISE EXCEPTION 'cancel_without_review_allowed';
 EXCEPTION WHEN invalid_parameter_value THEN IF SQLERRM<>'hotel_cancel_v1_review_required' THEN RAISE; END IF; END;
 -- A stale reviewed financial snapshot must be rejected even if the state remains confirmed.
 UPDATE public.hotel_bookings SET deposit_amount=25,deposit_currency='EUR' WHERE id=o.booking_id;
 BEGIN
  PERFORM public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint',v_reason,true); RAISE EXCEPTION 'stale_cancel_allowed';
 EXCEPTION WHEN SQLSTATE 'PT409' THEN IF SQLERRM<>'hotel_cancel_v1_review_changed' THEN RAISE; END IF; END;
 snap:=public.hotel_v2_admin_preview_cancellation_v1(oid);
 IF snap->'can_cancel' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'fresh_cancel_preview %',snap->'blockers'; END IF;
 result:=public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint',v_reason,true);
 IF result->>'status' IS DISTINCT FROM 'cancelled' OR result->>'finance_status' IS DISTINCT FROM 'review_required' OR result->>'contact_status' IS DISTINCT FROM 'review_required'
 OR result->'room_nights' IS DISTINCT FROM '2'::jsonb OR result IS DISTINCT FROM public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint',v_reason,true)
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=oid)
 OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations a WHERE a.booking_id=o.booking_id AND a.status<>'released')
 OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations a ON a.id=c.booking_allocation_id WHERE a.booking_id=o.booking_id AND c.status<>'released')
 OR NOT EXISTS(SELECT 1 FROM public.hotel_bookings b WHERE b.id=o.booking_id AND b.status='cancelled' AND b.cancelled_at IS NOT NULL AND b.deposit_amount=25)
 OR NOT EXISTS(SELECT 1 FROM public.partner_service_fulfillments f WHERE f.booking_id=o.booking_id AND f.status='closed')
 OR hotels_public_booking_114494_private.status_core(oid)->>'status' IS DISTINCT FROM 'cancelled'
 OR hotels_public_booking_114494_private.quote_core(public.fixture_paid_request(false))->'available' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'A_cancel_postcondition'; END IF;
 BEGIN
  PERFORM public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint','property_request',true); RAISE EXCEPTION 'different_replay_allowed';
 EXCEPTION WHEN SQLSTATE 'PT409' THEN IF SQLERRM<>'hotel_cancel_v1_replay_conflict' THEN RAISE; END IF; END;
 BEGIN
  PERFORM hotels_public_booking_114494_private.confirm_core(oid); RAISE EXCEPTION 'cancelled_reconfirmed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_114494_terminal_order' THEN RAISE; END IF; END;
END $f$;
ROLLBACK;
\echo A_CANCEL_RELEASE_STALE_REVIEW_AND_REPLAY=PASS
-- Paid confirmations use authentic begin/confirm/payment/finish logic and simulated provider values.
CREATE FUNCTION public.fixture_cancel_paid(p_mode text,p_bundle boolean) RETURNS void LANGUAGE plpgsql AS $f$
DECLARE oid uuid; e jsonb; snap jsonb; result jsonb; o hotels_public_booking_114494_private.orders%rowtype; count_before integer;
BEGIN
 UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
 UPDATE hotels_public_booking_114494_private.fixture_control SET mode=p_mode;
 UPDATE hotels_cancel_v1_private.gate SET enabled=true;
 oid:=public.fixture_start_paid(p_bundle); e:=public.fixture_event(oid);
 IF hotels_public_booking_114494_private.payment_core(e)->>'status' IS DISTINCT FROM 'confirmed' THEN RAISE EXCEPTION 'paid_fixture_not_confirmed'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=oid;
 PERFORM set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000099',true);
 SELECT count(*) INTO count_before FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=oid;
 snap:=public.hotel_v2_admin_preview_cancellation_v1(oid);
 IF snap->'can_cancel' IS DISTINCT FROM 'true'::jsonb OR snap->>'mode' IS DISTINCT FROM p_mode THEN RAISE EXCEPTION 'paid_cancel_preview %',snap->'blockers'; END IF;
 result:=public.hotel_v2_admin_cancel_confirmed_v1(oid,snap->>'fingerprint','property_request',true);
 IF result->>'status' IS DISTINCT FROM 'cancelled' OR result->>'finance_status' IS DISTINCT FROM 'review_required'
 OR (result->>'room_nights')::integer<>(CASE WHEN p_bundle THEN 4 ELSE 2 END)
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=oid)<>count_before
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=oid AND j.kind IN('refund','reversal'))
 OR NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders x WHERE x.id=oid AND x.paid_at=o.paid_at AND x.payment_id=o.payment_id AND x.transfer_id IS NOT DISTINCT FROM o.transfer_id)
 OR hotels_public_booking_114494_private.payment_core(e)->>'status' IS DISTINCT FROM 'cancelled'
 OR hotels_public_booking_114494_private.payment_core(e||jsonb_build_object('event_id','evt_SyntheticReplay'))->>'status' IS DISTINCT FROM 'cancelled'
 OR hotels_public_booking_114494_private.quote_core(public.fixture_paid_request(p_bundle))->'available' IS DISTINCT FROM 'true'::jsonb
 THEN RAISE EXCEPTION 'paid_cancel_postcondition'; END IF;
END $f$;
BEGIN;
SELECT public.fixture_cancel_paid('B',false);
ROLLBACK;
\echo B_CANCEL_PAYMENT_PRESERVED_REPLAY_SAFE=PASS
BEGIN;
SELECT public.fixture_cancel_paid('C',true);
ROLLBACK;
\echo C_CANCEL_GROUP_RELEASE_NO_REFUND_CLAIM=PASS
DO $f$
BEGIN
 IF EXISTS(SELECT 1 FROM hotels_cancel_v1_private.receipts) OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders) OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs) OR EXISTS(SELECT 1 FROM hotels_cancel_v1_private.gate WHERE enabled) OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RAISE EXCEPTION 'cancellation_fixture_residue'; END IF;
END $f$;
\echo SYNTHETIC_CANCEL_NATIVE_SCENARIOS=PASS
