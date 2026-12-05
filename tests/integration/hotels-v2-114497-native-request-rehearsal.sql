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
 END LOOP;
END $guest$;
RESET ROLE;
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
 OR (SELECT status FROM hotels_public_booking_114494_private.orders WHERE id=loser) IS DISTINCT FROM 'request_pending'
 THEN RAISE EXCEPTION 'inventory_or_payment_postcondition'; END IF;
END $inventory$;
SET CONSTRAINTS ALL IMMEDIATE;
ROLLBACK;
\echo NATIVE_DB_REQUEST_ACCEPT_AND_ROLLBACK_COMPLETE
