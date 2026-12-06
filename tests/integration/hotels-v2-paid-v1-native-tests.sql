\set ON_ERROR_STOP on
-- SYNTHETIC SCHEMA ONLY. Authentic 114494 payment/hold/checkout functions; fake quote provider and payment events.
-- Each scenario rolls back, so it cannot leave holds, bookings or payment jobs even inside the disposable fixture.
BEGIN;
SET LOCAL statement_timeout='30s';
CREATE FUNCTION public.fixture_paid_request(p_bundle boolean DEFAULT false) RETURNS jsonb LANGUAGE sql STABLE AS $f$
 SELECT jsonb_build_object('hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca','arrival_date',(current_date+500)::text,'departure_date',(current_date+502)::text,
 'adults',CASE WHEN p_bundle THEN 5 ELSE 2 END,'child_ages','[]'::jsonb,
 'room_type_id',CASE WHEN p_bundle THEN NULL ELSE '11111111-1111-4111-8111-111111111111' END,'selected_extra_ids','[]'::jsonb)
$f$;
CREATE FUNCTION public.fixture_paid_customer() RETURNS jsonb LANGUAGE sql IMMUTABLE AS $f$ SELECT '{"name":"Synthetic Guest","email":"guest@example.invalid","lang":"en"}'::jsonb $f$;
-- Setup only. Must NEVER be installed outside the no-network synthetic DB.
CREATE FUNCTION public.fixture_start_paid(p_bundle boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql AS $f$
DECLARE issued jsonb; receipt jsonb; replay jsonb; v_id uuid; j jsonb; o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 issued:=public.hotel_v2_public_create_paid_quote_v1(public.fixture_paid_request(p_bundle));v_id:=(issued->>'quote_id')::uuid;
 receipt:=public.hotel_v2_public_begin_paid_booking_v1(v_id,issued->>'lookup_token',public.fixture_paid_customer());
 replay:=public.hotel_v2_public_begin_paid_booking_v1(v_id,issued->>'lookup_token',public.fixture_paid_customer());
 IF receipt IS DISTINCT FROM replay OR receipt->>'status' IS DISTINCT FROM 'payment_pending' OR receipt->'payment_required' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'fixture_initial_status'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE orders.id=v_id;
 IF (SELECT count(*) FROM public.hotel_inventory_holds h WHERE h.id=o.hold_id AND h.status='active')<>1
 OR (SELECT count(*) FROM public.hotel_inventory_commitments x WHERE x.hold_id=o.hold_id AND x.status='active')<>(CASE WHEN p_bundle THEN 4 ELSE 2 END)
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_jobs job WHERE job.order_id=o.id AND job.kind='checkout')<>1
 OR (SELECT count(*) FROM public.hotel_booking_room_allocations a WHERE a.booking_id=o.booking_id)<>0 THEN RAISE EXCEPTION 'fixture_initial_hold'; END IF;
 j:=hotels_public_booking_114494_private.claim_job_core();
 IF j->>'order_id' IS DISTINCT FROM v_id::text OR j->>'kind' IS DISTINCT FROM 'checkout' OR j->>'mode' IS DISTINCT FROM o.mode
 OR j->>'destination_account' IS DISTINCT FROM o.account_id
 OR (j->>'amount_minor')::numeric IS DISTINCT FROM (issued#>>'{quote,due_now}')::numeric*100
 OR (j->>'partner_amount_minor')::numeric IS DISTINCT FROM (CASE WHEN o.mode='C' THEN (issued#>>'{quote,gross}')::numeric-20*(CASE WHEN p_bundle THEN 2 ELSE 1 END) ELSE 0 END)*100 THEN RAISE EXCEPTION 'fixture_checkout_amounts'; END IF;
 BEGIN
  PERFORM hotels_public_booking_114494_private.finish_job_core((j->>'job_id')::uuid,(j->>'lease_id')::uuid,true,'cs_Synthetic','https://evil.invalid/c/pay/cs_Synthetic');
  RAISE EXCEPTION 'fixture_bad_checkout_accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_114494_checkout_origin' THEN RAISE; END IF; END;
 PERFORM hotels_public_booking_114494_private.finish_job_core((j->>'job_id')::uuid,(j->>'lease_id')::uuid,true,'cs_Synthetic','https://checkout.stripe.com/c/pay/cs_Synthetic');
 IF hotels_public_booking_114494_private.status_core(v_id)->>'checkout_url' IS DISTINCT FROM 'https://checkout.stripe.com/c/pay/cs_Synthetic' THEN RAISE EXCEPTION 'fixture_checkout_url'; END IF;
 RETURN v_id;
END $f$;
CREATE FUNCTION public.fixture_event(p_id uuid,p_status text DEFAULT 'succeeded') RETURNS jsonb LANGUAGE sql VOLATILE AS $f$
 SELECT jsonb_build_object('event_id','evt_Synthetic','order_id',o.id,'session_id',o.session_id,'payment_id','pi_Synthetic','status',p_status,
 'amount',round((q.authority->>'due_now')::numeric*100),'currency','eur','account_id',o.account_id,
 'partner_amount',round(CASE WHEN o.mode='C' THEN (q.authority->>'partner_net')::numeric*100 ELSE 0 END),
 'transfer_id',CASE WHEN o.mode='C' AND p_status='succeeded' THEN 'tr_Synthetic' ELSE NULL END,
 'paid_at',CASE WHEN p_status='succeeded' THEN to_jsonb(clock_timestamp()) ELSE 'null'::jsonb END)
 FROM hotels_public_booking_114494_private.orders o JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id WHERE o.id=p_id
$f$;
COMMIT;

-- Explicit release gate default OFF and no unauthorized mutation/legacy guard.
BEGIN;
DO $f$
DECLARE a jsonb; cap jsonb;
BEGIN
 IF public.hotel_v2_public_paid_capability_v1()->'enabled' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'gate_not_off'; END IF;
 IF has_function_privilege('anon','public.hotel_v2_service_paid_legacy_guard_v1(uuid,text)','EXECUTE')
 OR has_function_privilege('authenticated','public.hotel_v2_service_paid_legacy_guard_v1(uuid,text)','EXECUTE')
 OR has_function_privilege('service_role','public.hotel_v2_public_create_paid_quote_v1(jsonb)','EXECUTE')
 OR has_table_privilege('authenticated','hotels_paid_release_v1_private.gate','UPDATE')
 OR has_table_privilege('anon','hotels_paid_release_v1_private.quotes','SELECT') THEN RAISE EXCEPTION 'paid_acl_mismatch'; END IF;
END $f$;
SET LOCAL ROLE anon;
DO $f$
BEGIN
 BEGIN
  PERFORM public.hotel_v2_public_create_paid_quote_v1(public.fixture_paid_request(false));RAISE EXCEPTION 'fixture_gate_accepted';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_paid_v1_disabled' THEN RAISE; END IF; END;
END $f$;
RESET ROLE;
-- A remains independently enabled, even while B/C is enabled. No global flag mutation.
UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='A';
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
SET LOCAL ROLE anon;
DO $f$
DECLARE a jsonb; quote jsonb; qid uuid;
BEGIN
 a:=public.hotel_v2_public_paid_options_v1(public.fixture_paid_request(false));
 IF a->>'route' IS DISTINCT FROM 'request' OR a->'can_submit' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'A_route_lost'; END IF;
 BEGIN
  PERFORM public.hotel_v2_public_create_paid_quote_v1(public.fixture_paid_request(false));RAISE EXCEPTION 'A_entered_paid';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_paid_v1_paid_mode_required' THEN RAISE; END IF; END;
 quote:=public.hotel_v2_public_create_request_quote_114497(public.fixture_paid_request(false));qid:=(quote->>'quote_id')::uuid;
 BEGIN
  PERFORM public.hotel_v2_public_begin_paid_booking_v1(qid,quote->>'lookup_token',public.fixture_paid_customer());RAISE EXCEPTION 'foreign_quote_accepted';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_paid_v1_quote_scope' THEN RAISE; END IF; END;
END $f$;
RESET ROLE;
ROLLBACK;
\echo PAID_GATE_DEFAULT_OFF_ACL_AND_A_COEXISTENCE=PASS

-- B: charge only the synthetic fee; real begin->hold->checkout->payment->allocation.
BEGIN;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='B';
DO $f$
DECLARE oid uuid; e jsonb; v_receipt jsonb; o hotels_public_booking_114494_private.orders%rowtype; fulfillment uuid;
BEGIN
 oid:=public.fixture_start_paid(false);e:=public.fixture_event(oid);
 BEGIN
  PERFORM public.hotel_v2_public_create_paid_quote_v1(public.fixture_paid_request(false));
  RAISE EXCEPTION 'overlapping_paid_quote_accepted';
 EXCEPTION WHEN insufficient_privilege THEN
  IF SQLERRM<>'hotels_paid_v1_paid_mode_required' THEN RAISE; END IF;
 END;
 -- Existing authenticated service finalization remains possible after stopping new bookings.
 UPDATE hotels_paid_release_v1_private.gate SET enabled=false;
 IF e->'amount' IS DISTINCT FROM '2000'::jsonb OR e->'partner_amount' IS DISTINCT FROM '0'::jsonb OR e->'transfer_id' IS DISTINCT FROM 'null'::jsonb THEN RAISE EXCEPTION 'B_event_amount'; END IF;
 BEGIN
  PERFORM hotels_public_booking_114494_private.payment_core(e||'{"amount":2001}'::jsonb);RAISE EXCEPTION 'wrong_payment_accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_114494_payment_mismatch' THEN RAISE; END IF; END;
 v_receipt:=hotels_public_booking_114494_private.payment_core(e);
 IF v_receipt->>'status' IS DISTINCT FROM 'confirmed' OR hotels_public_booking_114494_private.payment_core(e) IS DISTINCT FROM v_receipt THEN RAISE EXCEPTION 'B_confirm_or_replay'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=oid;
 IF (SELECT count(*) FROM hotels_public_booking_114494_private.payment_events WHERE order_id=oid)<>1
 OR (SELECT count(*) FROM public.hotel_inventory_holds WHERE id=o.hold_id AND status='consumed')<>1
 OR (SELECT count(*) FROM public.hotel_inventory_commitments WHERE hold_id=o.hold_id AND status='active')<>0
 OR (SELECT count(*) FROM public.hotel_booking_room_allocations WHERE booking_id=o.booking_id AND status='active')<>1
 OR (SELECT count(*) FROM public.hotel_inventory_commitments x JOIN public.hotel_booking_room_allocations a ON a.id=x.booking_allocation_id WHERE a.booking_id=o.booking_id AND x.status='active')<>2
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=oid AND kind IN('refund','reversal')) THEN RAISE EXCEPTION 'B_durable_state'; END IF;
 SELECT id INTO STRICT fulfillment FROM public.partner_service_fulfillments WHERE booking_id=o.booking_id;
 IF public.hotel_v2_service_paid_legacy_guard_v1(fulfillment,'mark_paid')->'allowed' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'B_legacy_guard'; END IF;
END $f$;
ROLLBACK;
\echo AUTHENTIC_B_HOLD_PAYMENT_REPLAY_AND_ALLOCATION=PASS

-- C: group allocation, full charge and exact verified transfer. No partial room confirmation.
BEGIN;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='C';
DO $f$
DECLARE oid uuid;e jsonb;v_receipt jsonb;o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 oid:=public.fixture_start_paid(true);e:=public.fixture_event(oid);
 IF e->'amount' IS DISTINCT FROM '40000'::jsonb OR e->'partner_amount' IS DISTINCT FROM '36000'::jsonb THEN RAISE EXCEPTION 'C_event_amount'; END IF;
 BEGIN
  PERFORM hotels_public_booking_114494_private.payment_core(e||'{"transfer_id":null}'::jsonb);RAISE EXCEPTION 'C_missing_transfer_accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_114494_payment_mismatch' THEN RAISE; END IF; END;
 v_receipt:=hotels_public_booking_114494_private.payment_core(e);
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=oid;
 IF v_receipt->>'status' IS DISTINCT FROM 'confirmed' OR o.transfer_id IS DISTINCT FROM 'tr_Synthetic'
 OR (SELECT count(*) FROM public.hotel_booking_room_allocations WHERE booking_id=o.booking_id AND status='active')<>2
 OR (SELECT count(*) FROM public.hotel_inventory_commitments x JOIN public.hotel_booking_room_allocations a ON a.id=x.booking_allocation_id WHERE a.booking_id=o.booking_id AND x.status='active')<>4
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_events WHERE order_id=oid)<>1 THEN RAISE EXCEPTION 'C_durable_state'; END IF;
END $f$;
ROLLBACK;
\echo AUTHENTIC_C_TRANSFER_AND_GROUP_ALLOCATION=PASS

-- Failure: release inventory without confirming, queue only checkout expiry.
BEGIN;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='B';
DO $f$
DECLARE oid uuid;o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 oid:=public.fixture_start_paid(false);
 IF hotels_public_booking_114494_private.payment_core(public.fixture_event(oid,'failed'))->>'status' IS DISTINCT FROM 'payment_failed' THEN RAISE EXCEPTION 'failed_payment_status'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=oid;
 IF o.paid_at IS NOT NULL OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments WHERE hold_id=o.hold_id AND status='active')
 OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations WHERE booking_id=o.booking_id)
 OR NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=oid AND kind='expire_session') THEN RAISE EXCEPTION 'failed_payment_inventory'; END IF;
END $f$;
ROLLBACK;
\echo AUTHENTIC_FAILED_PAYMENT_RELEASE=PASS

-- Expiry before a late successful charge, plus explicit two-job compensation for C.
BEGIN;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='C';
DO $f$
DECLARE oid uuid;e jsonb;v_receipt jsonb;v_job jsonb;o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 oid:=public.fixture_start_paid(false);
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=oid;
 UPDATE public.hotel_inventory_holds SET expires_at=clock_timestamp()-interval '1 second' WHERE id=o.hold_id;
 PERFORM hotels_public_booking_114494_private.expire_core(oid);
 IF hotels_public_booking_114494_private.status_core(oid)->>'status' IS DISTINCT FROM 'expired' THEN RAISE EXCEPTION 'expiry_status'; END IF;
 e:=public.fixture_event(oid);v_receipt:=hotels_public_booking_114494_private.payment_core(e);
 IF v_receipt->>'status' IS DISTINCT FROM 'compensation_required'
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=oid AND kind IN('refund','reversal'))<>2
 OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations WHERE booking_id=o.booking_id)
 OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments WHERE hold_id=o.hold_id AND status='active') THEN RAISE EXCEPTION 'late_C_compensation'; END IF;
 v_job:=hotels_public_booking_114494_private.claim_job_core();
 IF v_job->>'kind' IS DISTINCT FROM 'refund' OR v_job->>'order_id' IS DISTINCT FROM oid::text THEN RAISE EXCEPTION 'C_refund_job_order'; END IF;
 PERFORM hotels_public_booking_114494_private.finish_job_core((v_job->>'job_id')::uuid,(v_job->>'lease_id')::uuid,true,'re_Synthetic',NULL);
 IF hotels_public_booking_114494_private.status_core(oid)->>'status' IS DISTINCT FROM 'compensation_required' THEN RAISE EXCEPTION 'C_compensated_before_reversal'; END IF;
 v_job:=hotels_public_booking_114494_private.claim_job_core();
 IF v_job->>'kind' IS DISTINCT FROM 'reversal' OR v_job->>'order_id' IS DISTINCT FROM oid::text THEN RAISE EXCEPTION 'C_reversal_job_order'; END IF;
 PERFORM hotels_public_booking_114494_private.finish_job_core((v_job->>'job_id')::uuid,(v_job->>'lease_id')::uuid,true,'trr_Synthetic',NULL);
 IF hotels_public_booking_114494_private.status_core(oid)->>'status' IS DISTINCT FROM 'compensated'
 OR hotels_public_booking_114494_private.payment_core(e)->>'status' IS DISTINCT FROM 'compensated'
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=oid AND j.kind IN('refund','reversal') AND j.status='succeeded')<>2 THEN RAISE EXCEPTION 'C_compensation_finish_or_replay'; END IF;
END $f$;
ROLLBACK;
\echo AUTHENTIC_LATE_C_PAYMENT_COMPENSATION=PASS
\echo AUTHENTIC_REFUND_AND_REVERSAL_FINISH=PASS

-- Revalidation against changed price after payment: B refund, never a false confirmation.
BEGIN;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='B';
DO $f$
DECLARE oid uuid;e jsonb;v_receipt jsonb;o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 oid:=public.fixture_start_paid(false);e:=public.fixture_event(oid);
 UPDATE hotels_public_booking_114494_private.fixture_control SET price=price+1;
 v_receipt:=hotels_public_booking_114494_private.payment_core(e);
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=oid;
 IF v_receipt->>'status' IS DISTINCT FROM 'compensation_required'
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=oid AND kind='refund')<>1
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=oid AND kind='reversal')
 OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations WHERE booking_id=o.booking_id)
 OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments WHERE hold_id=o.hold_id AND status='active') THEN RAISE EXCEPTION 'repriced_B_compensation'; END IF;
END $f$;
ROLLBACK;
\echo AUTHENTIC_REPRICE_B_COMPENSATION=PASS
DO $f$
BEGIN
 IF public.hotel_v2_public_paid_capability_v1()->'enabled' IS DISTINCT FROM 'false'::jsonb
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders)
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs)
 OR EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes) THEN RAISE EXCEPTION 'fixture_residue'; END IF;
END $f$;
\echo SYNTHETIC_PAID_NATIVE_CORE_SCENARIOS=PASS
