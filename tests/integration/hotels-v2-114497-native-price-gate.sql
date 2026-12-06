-- Owner-supplied, previously verified, isolated and egress-denied rehearsal ONLY.
-- No fixture creation, flag toggle, capability claim, approval, log of quotes or payment.
\set ON_ERROR_STOP on
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL statement_timeout='90s';
SET LOCAL lock_timeout='2s';
DO $test$
DECLARE
 h constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
 p record; r uuid; rooms uuid[]; n int; g int; age int; a date; req jsonb; q jsonb; item jsonb; price jsonb;
 subtotal numeric; allocated int; cnt int:=0;
BEGIN
 IF current_database()<>'hotels114497_rehearsal' OR inet_server_addr() IS NOT NULL
   OR current_setting('server_version_num')<>'170006' THEN RAISE EXCEPTION 'not_isolated_fixture_target'; END IF;
 FOR p IN SELECT * FROM (VALUES
   ('require_safety()','e3e1c2fa437da67ae058d9683b0476f1450a4d3c7ecaeb40c8132e427db4710c'),
   ('quote_core(jsonb,uuid)','d793b1c527f579a21a5cf4f161a87fe5f7893583254ab81aeec34e44ebdd9d4a'),
   ('confirm_core(uuid)','0821a063e122cf068546e6e0b092531d94721897cf3e9abbb30602b82bb1ecba'),
   ('begin_core(uuid,text,jsonb)','e1d3f65d15188cc2c2cfa70285413263ca9d20ee05cf189cd21650d8d235925b')
 ) x(signature,pin) LOOP
   IF (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc
       WHERE oid=to_regprocedure('hotels_public_booking_114494_private.'||p.signature)) IS DISTINCT FROM p.pin
       THEN RAISE EXCEPTION 'native_source_not_verified: %',p.signature; END IF;
 END LOOP;
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
    OR (SELECT children_policy='minimum_age' AND minimum_child_age=15 FROM public.hotels WHERE id=h) IS DISTINCT FROM true
    THEN RAISE EXCEPTION 'native_hotel_contract'; END IF;
 SELECT array_agg(id ORDER BY id) INTO rooms FROM public.hotel_room_types WHERE hotel_id=h AND status='active';
 IF cardinality(rooms) IS DISTINCT FROM 2 OR EXISTS(SELECT FROM public.hotel_room_types
     WHERE id=ANY(rooms) AND max_occupancy IS DISTINCT FROM 4) THEN RAISE EXCEPTION 'native_rooms'; END IF;
 FOREACH a IN ARRAY ARRAY[date '2027-04-10',date '2027-06-10'] LOOP
 FOREACH n IN ARRAY ARRAY[2,6,7,13,14] LOOP
 FOR g IN 1..8 LOOP
 FOREACH r IN ARRAY (CASE WHEN g<=4 THEN rooms ELSE ARRAY[NULL::uuid] END) LOOP
 FOREACH age IN ARRAY (CASE WHEN g=1 THEN ARRAY[0] ELSE ARRAY[0,15,17] END) LOOP
   req:=jsonb_build_object('hotel_id',h,'arrival_date',a,'departure_date',a+n,
    'adults',g-(age>0)::int,'child_ages',CASE WHEN age=0 THEN '[]'::jsonb ELSE jsonb_build_array(age) END,
    'room_type_id',r,'selected_extra_ids','[]'::jsonb);
   q:=public.hotel_v2_public_get_request_options_114497(req);
   IF q->'request_only' IS DISTINCT FROM 'true'::jsonb OR q->>'contract_version' IS DISTINCT FROM 'hotels_public_booking_114494_v1'
     OR q->>'mode' IS DISTINCT FROM 'A' OR q->>'currency' IS DISTINCT FROM 'EUR'
     OR q->'available' IS DISTINCT FROM 'true'::jsonb OR q->'due_now' IS DISTINCT FROM '0'::jsonb
     OR jsonb_array_length(q->'allocation') IS DISTINCT FROM (CASE WHEN r IS NULL THEN 2 ELSE 1 END)
     THEN RAISE EXCEPTION 'native_quote_scope_failed'; END IF;
   subtotal:=0; allocated:=0;
   IF (SELECT count(DISTINCT x->>'room_type_id') FROM jsonb_array_elements(q->'allocation') x)
      <>jsonb_array_length(q->'allocation') THEN RAISE EXCEPTION 'native_duplicate_room'; END IF;
   FOR item IN SELECT value FROM jsonb_array_elements(q->'allocation') LOOP
     IF NOT EXISTS(SELECT FROM public.hotel_room_rates rr WHERE rr.id=(item->>'room_rate_id')::uuid
       AND rr.hotel_id=h AND rr.room_type_id=(item->>'room_type_id')::uuid AND rr.room_type_id=ANY(rooms)
       AND (r IS NULL OR rr.room_type_id=r)) OR item->'units' IS DISTINCT FROM '1'::jsonb
       THEN RAISE EXCEPTION 'native_rate_binding'; END IF;
     price:=public.hotel_v2_admin_c_resolve_price_product((item->>'room_rate_id')::uuid,a,a+n,(item->>'pricing_guests')::int);
     IF price->'ok' IS DISTINCT FROM 'true'::jsonb OR jsonb_typeof(price->'total') IS DISTINCT FROM 'number'
        OR price->'total' IS DISTINCT FROM item->'stay_total'
        OR price->'nightly_breakdown' IS DISTINCT FROM item->'nightly_breakdown' THEN RAISE EXCEPTION 'native_tier_parity'; END IF;
     subtotal:=subtotal+(item->>'stay_total')::numeric; allocated:=allocated+(item->>'allocated_guests')::int;
   END LOOP;
   IF allocated IS DISTINCT FROM g OR (q->>'base_total')::numeric IS DISTINCT FROM subtotal
     OR jsonb_typeof(q->'extras_total') IS DISTINCT FROM 'number'
     OR (q->>'gross')::numeric IS DISTINCT FROM subtotal+(q->>'extras_total')::numeric THEN RAISE EXCEPTION 'native_total'; END IF;
   cnt:=cnt+1;
 END LOOP; END LOOP; END LOOP; END LOOP; END LOOP;
 IF cnt<>320 THEN RAISE EXCEPTION 'native_case_count'; END IF;
 a:=date '2027-04-10';
 req:=req||jsonb_build_object('arrival_date',a,'departure_date',a+1);
 BEGIN PERFORM public.hotel_v2_public_get_request_options_114497(req); RAISE EXCEPTION 'one_night_not_denied';
 EXCEPTION WHEN invalid_parameter_value THEN IF SQLERRM<>'hotels_114494_invalid_stay' THEN RAISE; END IF; END;
 req:=req||jsonb_build_object('departure_date',a+2,'adults',1,'child_ages','[14]'::jsonb,'room_type_id',rooms[1]);
 BEGIN PERFORM public.hotel_v2_public_get_request_options_114497(req); RAISE EXCEPTION 'child_not_denied';
 EXCEPTION WHEN invalid_parameter_value THEN IF SQLERRM<>'hotels_114494_child_policy' THEN RAISE; END IF; END;
END $test$;
ROLLBACK;
\echo NATIVE_PRICE_GATE_COMPLETE_320_POSITIVE_2_NEGATIVE
