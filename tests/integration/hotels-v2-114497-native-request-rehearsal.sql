-- Execute ONLY via the isolated harness, after the native price gate succeeds.
-- Real DB roles and membership tables, explicit simulation of PostgREST's subject
-- injection. Does NOT certify a signed JWT/browser login. No grants or gate toggles.
\set ON_ERROR_STOP on
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL statement_timeout='30s';
SET LOCAL lock_timeout='3s';
DO $setup$
DECLARE h constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
 p uuid; r uuid; actor uuid; other_actor uuid;
BEGIN
 IF current_database()<>'hotels114497_rehearsal' OR inet_server_addr() IS NOT NULL
   OR current_setting('server_version_num')<>'170006' THEN RAISE EXCEPTION 'not_local_fixture'; END IF;
 PERFORM hotels_public_booking_114497_private.require_request_only();
 SELECT owner_partner_id INTO STRICT p FROM public.hotels WHERE id=h;
 SELECT id INTO STRICT actor FROM auth.users WHERE email='pr191-assigned@example.invalid';
 SELECT id INTO STRICT other_actor FROM auth.users WHERE email='pr191-unassigned@example.invalid';
 SELECT id INTO STRICT r FROM public.hotel_room_types WHERE hotel_id=h AND status='active' ORDER BY id LIMIT 1;
 PERFORM set_config('pr191.partner',p::text,true),set_config('pr191.room',r::text,true),
   set_config('pr191.actor',actor::text,true),set_config('pr191.other',other_actor::text,true);
END $setup$;
SET LOCAL ROLE anon;
DO $guest$
DECLARE req jsonb:=jsonb_build_object('hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
 'arrival_date','2027-04-10','departure_date','2027-04-12','adults',2,'child_ages','[]'::jsonb,
 'room_type_id',current_setting('pr191.room'),'selected_extra_ids','[]'::jsonb);
 customer jsonb:='{"name":"PR191 Local Guest","email":"pr191-guest@example.invalid","lang":"pl"}';
 preview jsonb; issued jsonb; receipt jsonb; i integer;
BEGIN
 preview:=public.hotel_v2_public_get_request_options_114497(req);
 IF preview->'can_submit' IS DISTINCT FROM 'true'::jsonb OR preview->'request_only' IS DISTINCT FROM 'true'::jsonb
 OR preview->'due_now' IS DISTINCT FROM '0'::jsonb THEN RAISE EXCEPTION 'request_gate_or_price'; END IF;
 FOR i IN 1..2 LOOP
   issued:=public.hotel_v2_public_create_request_quote_114497(req);
   IF issued->'quote' IS DISTINCT FROM (preview-'can_submit'-'request_only') THEN RAISE EXCEPTION 'quote_changed'; END IF;
   receipt:=public.hotel_v2_public_begin_request_114497((issued->>'quote_id')::uuid,issued->>'lookup_token',customer);
   IF receipt->>'status' IS DISTINCT FROM 'request_pending' OR receipt->>'order_id' IS DISTINCT FROM issued->>'quote_id'
    OR receipt->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'pending_receipt'; END IF;
   IF public.hotel_v2_public_begin_request_114497((issued->>'quote_id')::uuid,issued->>'lookup_token',customer)
      IS DISTINCT FROM receipt THEN RAISE EXCEPTION 'non_idempotent'; END IF;
   PERFORM set_config('pr191.order'||i,issued->>'quote_id',true);
   PERFORM set_config('pr191.token'||i,issued->>'lookup_token',true);
 END LOOP;
END $guest$;
RESET ROLE;
DO $receipt_queue$
DECLARE o record;
BEGIN
 FOR o IN SELECT x.id,x.booking_id,f.id AS fulfillment_id
 FROM hotels_public_booking_114494_private.orders x
 JOIN public.partner_service_fulfillments f ON f.booking_id=x.booking_id
 AND f.resource_type='hotels' AND f.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 AND f.partner_id=current_setting('pr191.partner')::uuid
 WHERE x.id IN(current_setting('pr191.order1')::uuid,current_setting('pr191.order2')::uuid)
 LOOP
   IF (SELECT count(*) FROM public.admin_notification_jobs j
       WHERE j.category='hotels' AND j.event='customer_received'
       AND j.record_id=o.booking_id::text AND j.dedupe_key='hotels_customer_received:'||o.booking_id::text
       AND j.payload#>>'{record,customer_email}'='pr191-guest@example.invalid')<>1
   OR (SELECT count(*) FROM public.admin_notification_jobs j
       WHERE j.category='hotels' AND j.event='partner_pending_acceptance'
       AND j.record_id=o.fulfillment_id::text AND j.dedupe_key='partner_pending_acceptance:service:'||o.fulfillment_id::text
       AND j.payload#>>'{record,partner_id}'=current_setting('pr191.partner'))<>1
   THEN RAISE EXCEPTION 'native_initial_notification_contract'; END IF;
 END LOOP;
 IF (SELECT count(*) FROM public.partner_service_fulfillments f
     JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=f.booking_id
     WHERE f.resource_type='hotels' AND o.id IN(current_setting('pr191.order1')::uuid,current_setting('pr191.order2')::uuid))<>2
 THEN RAISE EXCEPTION 'native_fulfillment_count'; END IF;
END $receipt_queue$;
SET LOCAL ROLE authenticated;
DO $partner$
DECLARE p uuid:=current_setting('pr191.partner')::uuid;
 first_id uuid:=current_setting('pr191.order1')::uuid; second_id uuid:=current_setting('pr191.order2')::uuid;
 inbox jsonb; accepted jsonb;
BEGIN
 PERFORM set_config('request.jwt.claim.sub',current_setting('pr191.other'),true);
 BEGIN PERFORM public.hotel_v2_partner_pending_requests_114497(p); RAISE EXCEPTION 'unassigned_read_permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.hotel_v2_partner_accept_request_114497(first_id,p); RAISE EXCEPTION 'unassigned_accept_permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.hotel_v2_partner_decline_request_114497(first_id,p,'Synthetic unavailable'); RAISE EXCEPTION 'unassigned_decline_permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',current_setting('pr191.actor'),true);
 inbox:=public.hotel_v2_partner_pending_requests_114497(p);
 IF (SELECT count(DISTINCT j->>'order_id') FROM jsonb_array_elements(inbox->'requests') j
   WHERE j->>'order_id' IN(first_id::text,second_id::text) AND j->>'status'='request_pending')<>2
 THEN RAISE EXCEPTION 'assigned_inbox_missing'; END IF;
 accepted:=public.hotel_v2_partner_accept_request_114497(first_id,p);
 IF accepted->>'order_id' IS DISTINCT FROM first_id::text OR accepted->>'status' IS DISTINCT FROM 'confirmed'
   OR accepted->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'accept_receipt'; END IF;
 BEGIN PERFORM public.hotel_v2_partner_accept_request_114497(second_id,p); RAISE EXCEPTION 'second_accept_succeeded';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_114494_final_revalidation' THEN RAISE; END IF; END;
 -- The losing request still exists: decline it rather than allocate it.
 IF public.hotel_v2_partner_decline_request_114497(second_id,p,'Synthetic unavailable')->>'status'
 IS DISTINCT FROM 'declined' THEN RAISE EXCEPTION 'native_decline_receipt'; END IF;
 IF public.hotel_v2_partner_decline_request_114497(second_id,p,'Synthetic unavailable')->>'status'
 IS DISTINCT FROM 'declined' THEN RAISE EXCEPTION 'native_decline_replay'; END IF;
 BEGIN PERFORM public.hotel_v2_partner_decline_request_114497(first_id,p,'Synthetic unavailable');
 RAISE EXCEPTION 'confirmed_stay_declined';
 EXCEPTION WHEN SQLSTATE 'PT409' THEN IF SQLERRM<>'hotels_114497_decline_not_pending_unpaid' THEN RAISE; END IF; END;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(public.hotel_v2_partner_pending_requests_114497(p)->'requests') x
 WHERE x->>'order_id' IN(first_id::text,second_id::text)) THEN RAISE EXCEPTION 'terminal_order_in_inbox'; END IF;
END $partner$;
RESET ROLE;
DO $inventory$
DECLARE winner uuid:=current_setting('pr191.order1')::uuid; loser uuid:=current_setting('pr191.order2')::uuid;
BEGIN
 IF (SELECT count(DISTINCT c.stay_date) FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations a
 ON a.id=c.booking_allocation_id JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=a.booking_id
 WHERE o.id=winner AND a.room_type_id=current_setting('pr191.room')::uuid AND c.units=1
 AND c.stay_date IN ('2027-04-10','2027-04-11'))<>2
 OR EXISTS(SELECT FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id IN(winner,loser))
 OR EXISTS(SELECT FROM hotels_public_booking_114494_private.orders WHERE id IN(winner,loser)
 AND (mode<>'A' OR paid_at IS NOT NULL OR hold_id IS NOT NULL))
 OR (SELECT status FROM hotels_public_booking_114494_private.orders WHERE id=loser) IS DISTINCT FROM 'declined'
 OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations a
     JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=a.booking_id WHERE o.id=loser)
 OR (SELECT b.status FROM public.hotel_bookings b JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id WHERE o.id=loser) IS DISTINCT FROM 'cancelled'
 OR (SELECT f.status FROM public.partner_service_fulfillments f JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=f.booking_id WHERE f.resource_type='hotels' AND o.id=loser) IS DISTINCT FROM 'rejected'
 THEN RAISE EXCEPTION 'inventory_or_payment_postcondition'; END IF;
END $inventory$;
SET LOCAL ROLE anon;
DO $status_read$
DECLARE i integer; v_id uuid; v_token text; result jsonb;
BEGIN
 FOR i IN 1..2 LOOP
  v_id:=current_setting('pr191.order'||i)::uuid; v_token:=current_setting('pr191.token'||i);
  result:=public.hotel_v2_public_booking_status_114494(v_id,v_token);
  IF result->>'status' IS DISTINCT FROM CASE WHEN i=1 THEN 'confirmed' ELSE 'declined' END
   OR result->>'order_id' IS DISTINCT FROM v_id::text
   OR result->'payment_required' IS DISTINCT FROM 'false'::jsonb
  THEN RAISE EXCEPTION 'native_status_read_failed'; END IF;
 END LOOP;
END $status_read$;
RESET ROLE;
DO $decision_jobs$
DECLARE o record; n int;
BEGIN
 SELECT count(*) INTO n FROM hotels_public_booking_114497_private.decision_delivery
 WHERE order_id IN(current_setting('pr191.order1')::uuid,current_setting('pr191.order2')::uuid);
 IF n<>2 THEN RAISE EXCEPTION 'native_decision_count'; END IF;
 FOR o IN SELECT id,status FROM hotels_public_booking_114494_private.orders
 WHERE id IN(current_setting('pr191.order1')::uuid,current_setting('pr191.order2')::uuid)
 LOOP
 IF (SELECT count(*) FROM public.admin_notification_jobs j WHERE j.category='hotels'
 AND j.event='hotel_request_decision' AND j.record_id=o.id::text
 AND j.dedupe_key='hotels_114497_decision:'||o.id::text
 AND j.payload=jsonb_build_object('category','hotels','event','hotel_request_decision',
 'record_id',o.id::text,'table','hotel_request_decision_114497'))<>1
 OR (SELECT decision FROM hotels_public_booking_114497_private.decision_delivery WHERE order_id=o.id) IS DISTINCT FROM o.status
 THEN RAISE EXCEPTION 'native_decision_queue_failed'; END IF;
 END LOOP;
 -- Mock only the dispatch lease, not the native table, queue, recipients or RPC.
 -- No transport invoked; no network or mail service.
 UPDATE public.admin_notification_jobs SET status='processing'
 WHERE category='hotels' AND event='hotel_request_decision'
 AND record_id IN(current_setting('pr191.order1'),current_setting('pr191.order2'));
END $decision_jobs$;
SET LOCAL ROLE service_role;
DO $delivery$
DECLARE i int; v_order uuid; result jsonb; attempt uuid; expected text;
BEGIN
 FOR i IN 1..2 LOOP
 v_order:=current_setting('pr191.order'||i)::uuid;
 expected:=CASE WHEN i=1 THEN 'confirmed' ELSE 'declined' END;
 result:=public.hotel_v2_service_claim_request_decision_114497(v_order);
 attempt:=(result->>'attempt_id')::uuid;
 IF result->>'state' IS DISTINCT FROM 'claimed' OR result->>'email' IS DISTINCT FROM 'pr191-guest@example.invalid'
 OR result->>'lang' IS DISTINCT FROM 'pl' OR result->>'decision' IS DISTINCT FROM expected
 OR result->>'order_id' IS DISTINCT FROM v_order::text
 OR result->>'arrival_date' IS DISTINCT FROM '2027-04-10' OR result->>'departure_date' IS DISTINCT FROM '2027-04-12'
 OR public.hotel_v2_service_claim_request_decision_114497(v_order)->>'state' IS DISTINCT FROM 'review_required'
 OR NOT public.hotel_v2_service_finish_request_decision_114497(v_order,attempt,i=1)
 OR public.hotel_v2_service_claim_request_decision_114497(v_order)->>'state'
   IS DISTINCT FROM CASE WHEN i=1 THEN 'sent' ELSE 'review_required' END
 THEN RAISE EXCEPTION 'native_decision_delivery_contract'; END IF;
 END LOOP;
END $delivery$;
RESET ROLE;
SET CONSTRAINTS ALL IMMEDIATE;
DO $cert$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 THEN RAISE EXCEPTION 'native_certificate_or_payment_flag_drift'; END IF;
END $cert$;
ROLLBACK;
\echo NATIVE_DB_REQUEST_ACCEPT_DECLINE_QUEUE_AND_ROLLBACK_COMPLETE
