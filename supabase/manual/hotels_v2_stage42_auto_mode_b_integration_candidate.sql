-- Integrate automatic Mode B with existing Hotels routes only.
-- Run after hotels_v2_stage42_auto_mode_b_candidate.sql in the same transaction.
-- Retain every predecessor's signature, owner and ACL.
SET LOCAL lock_timeout='3s';
DO $pre$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_stage42_auto_private.enabled() IS DISTINCT FROM false
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR public.hotel_v2_public_request_capability_114497()->'can_submit' IS DISTINCT FROM 'false'::jsonb
 OR public.hotel_v2_public_paid_capability_v1()->'enabled' IS DISTINCT FROM 'false'::jsonb
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_paid_options_v1(jsonb)'::regprocedure) IS DISTINCT FROM 'b0a4d944cf3f11b5d098f0b8530b9c8c0a6f60454af6eced0a3e9ade237e9200'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_create_paid_quote_v1(jsonb)'::regprocedure) IS DISTINCT FROM 'f3d4f8605fa8e050f3a3310b066321d05d38a3da10b8dc86dfd0ab7b6673458e'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_begin_paid_booking_v1(uuid,text,jsonb)'::regprocedure) IS DISTINCT FROM 'd3c2d4b113f89230fb23f7bd27f2d1bed41f35106bc39097b38b4235738ed69e'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_booking_status_114494(uuid,text)'::regprocedure) IS DISTINCT FROM 'c90294148502259422e5f7a9cf28169bff7eefc54e7aff404b05ffa3b00fae5d'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_paid_legacy_guard_v1(uuid,text)'::regprocedure) IS DISTINCT FROM '7a36d2702a9411fc63a6941ed925f79443312ff1f8192ace489e56a0f0f79880'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)'::regprocedure) IS DISTINCT FROM 'c4ff2164bf94ebcb85edac3e6515270093fc784724727af00348c7b03d15c46b'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_stay_notice_v1_private.enqueue_status()'::regprocedure) IS DISTINCT FROM '32ecaab9e192191065d2af837a6b63088e9ade802ca421e97c336d45e4453dda'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_claim_stay_notice_v1(uuid)'::regprocedure) IS DISTINCT FROM 'afe818ab49a69c1e1078f2c5704b207fdafe3a4a0837e85f151fabf977e376c8'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_cancel_v1_private.resolve_order(uuid)'::regprocedure) IS DISTINCT FROM '227f5a6189dbc6d54d67525fa445f545b86eb00480106ca4b8c91c8068ca0281'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_cancel_v1_private.snapshot(uuid)'::regprocedure) IS DISTINCT FROM '049852a8cd168d93ee2ef8ace59079746392b7e2e1366c0d9c4ade9ac7414351'
 THEN RAISE EXCEPTION 'hotels_stage42_auto_integration_predecessor'; END IF;
END $pre$;
CREATE OR REPLACE FUNCTION public.hotel_v2_public_paid_options_v1(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE a jsonb; route text; cap jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF a->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_scope'; END IF;
 IF a->>'mode'='A' AND a->'available'='true'::jsonb AND a->'due_now'='0'::jsonb THEN
  cap:=public.hotel_v2_public_request_capability_114497();
  IF cap->>'contract_version'='hotels_v2_public_request_only_capability_114497_v1' AND cap->>'hotel_id'=a->>'hotel_id' AND cap->'can_submit'='true'::jsonb THEN route:='request'; END IF;
 ELSIF a->>'mode'='B' THEN
  IF hotels_stage42_auto_private.enabled() AND hotels_stage42_auto_private.eligible(a) THEN route:='auto'; END IF;
  RETURN jsonb_build_object('contract_version','hotels_v2_paid_options_v1','quote',hotels_stage42_auto_private.public_quote(a),'route',route,'can_submit',route IS NOT NULL);
 ELSIF hotels_paid_release_v1_private.enabled() AND a->>'mode'='C' AND hotels_paid_release_v1_private.eligible(a) THEN route:='paid'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_v2_paid_options_v1','quote',hotels_public_booking_114494_private.public_quote(a),
 'route',route,'can_submit',route IS NOT NULL);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_create_paid_quote_v1(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE a jsonb; result jsonb; qid uuid;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF a->>'mode' IS DISTINCT FROM 'C' OR hotels_paid_release_v1_private.eligible(a) IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_paid_mode_required'; END IF;
 result:=hotels_public_booking_114494_private.issue_quote(p_request);
 IF result#>>'{quote,mode}' IS DISTINCT FROM 'C' OR hotels_paid_release_v1_private.eligible(result->'quote') IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_paid_mode_required'; END IF;
 qid:=(result->>'quote_id')::uuid;
 INSERT INTO hotels_paid_release_v1_private.quotes(quote_id) VALUES(qid);
 RETURN result;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_paid_booking_v1(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype; result jsonb;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 q:=hotels_public_booking_114494_private.require_quote(p_quote_id,p_lookup_token);
 IF NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes WHERE quote_id=p_quote_id)
 OR hotels_paid_release_v1_private.eligible(q.authority) IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_quote_scope'; END IF;
 IF q.authority->>'mode' IS DISTINCT FROM 'C' AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_quote_id AND o.mode='B') THEN
 RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_legacy_b_checkout_disabled'; END IF;
 result:=hotels_public_booking_114494_private.begin_core(p_quote_id,p_lookup_token,p_customer);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM q.authority->>'mode'
 OR result->'payment_required' IS DISTINCT FROM 'true'::jsonb THEN
  RAISE EXCEPTION 'hotels_paid_v1_receipt_scope'; END IF;
 RETURN result;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_booking_status_114494(p_order_id uuid, p_lookup_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_quote(p_order_id,p_lookup_token);
 IF EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes WHERE quote_id=p_order_id) THEN
 RETURN hotels_stage42_auto_private.status(p_order_id); END IF;
 RETURN hotels_public_booking_114494_private.status_core(p_order_id);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_paid_legacy_guard_v1(p_fulfillment_id uuid, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE f public.partner_service_fulfillments%rowtype; managed boolean;
BEGIN
 IF p_action IS NULL OR p_action NOT IN('accept','reject','mark_paid','send_deposit_email') THEN RAISE EXCEPTION USING errcode='22023',message='hotels_paid_v1_invalid_action'; END IF;
 SELECT * INTO f FROM public.partner_service_fulfillments WHERE id=p_fulfillment_id AND resource_type='hotels' AND resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_fulfillment_scope'; END IF;
 SELECT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.booking_id=f.booking_id
 AND ((o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes q WHERE q.quote_id=o.id))
 OR (o.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes q WHERE q.quote_id=o.id)))) INTO managed;
 RETURN jsonb_build_object('contract_version','hotels_v2_paid_legacy_guard_v1','fulfillment_id',f.id,'action',p_action,'managed',managed,'allowed',NOT managed);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_skip_paid_pending_notice_v1(p_fulfillment_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 RETURN EXISTS(SELECT 1 FROM public.partner_service_fulfillments f JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=f.booking_id
 JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 WHERE f.id=p_fulfillment_id AND f.resource_type='hotels' AND f.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 AND q.authority->>'hotel_id'=f.resource_id::text AND
 ((o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes m WHERE m.quote_id=o.id))
 OR (o.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes m WHERE m.quote_id=o.id))));
END $function$;

CREATE OR REPLACE FUNCTION hotels_stay_notice_v1_private.enqueue_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_audience text; v_id uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.quotes q
 JOIN public.hotel_bookings b ON b.id=NEW.booking_id
 WHERE q.id=NEW.id AND q.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 AND b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND b.status=NEW.status
 AND q.authority->>'mode'=NEW.mode
 AND ((NEW.mode='A' AND EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders x WHERE x.order_id=NEW.id))
 OR (NEW.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes x WHERE x.quote_id=NEW.id))
 OR (NEW.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes x WHERE x.quote_id=NEW.id)))) THEN RETURN NEW; END IF;
 IF NEW.status='confirmed' AND NOT (
 (OLD.status='payment_pending' AND NEW.mode IN('B','C') AND NEW.paid_at IS NOT NULL)
 OR (OLD.status='request_pending' AND NEW.mode='B' AND NEW.paid_at IS NULL AND NEW.hold_id IS NULL
 AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes x WHERE x.quote_id=NEW.id))
 ) THEN RETURN NEW; END IF;
 IF NEW.status='cancelled' AND OLD.status<>'confirmed' THEN RETURN NEW; END IF;
 IF NEW.status NOT IN('confirmed','cancelled') THEN RETURN NEW; END IF;
 IF NEW.status='cancelled' THEN
  UPDATE hotels_stay_notice_v1_private.delivery SET state='superseded' WHERE order_id=NEW.id AND decision='confirmed' AND state='queued';
 END IF;
 FOREACH v_audience IN ARRAY ARRAY['guest','partner'] LOOP
  INSERT INTO hotels_stay_notice_v1_private.delivery(order_id,decision,audience) VALUES(NEW.id,NEW.status,v_audience)
  ON CONFLICT(order_id,decision,audience) DO NOTHING RETURNING id INTO v_id;
  IF FOUND THEN
   INSERT INTO public.admin_notification_jobs(category,event,record_id,table_name,payload,dedupe_key)
   VALUES('hotels','hotel_stay_status_v1',v_id::text,'hotel_stay_notice_v1',
   jsonb_build_object('category','hotels','event','hotel_stay_status_v1','record_id',v_id::text,'table','hotel_stay_notice_v1'),
   'hotel_stay_status_v1:'||v_id::text);
  END IF;
 END LOOP;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_claim_stay_notice_v1(p_delivery_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE d hotels_stay_notice_v1_private.delivery%rowtype; o hotels_public_booking_114494_private.orders%rowtype;
 b public.hotel_bookings%rowtype; a jsonb; v_order uuid; v_email text; v_lang text; v_attempt uuid;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 SELECT order_id INTO STRICT v_order FROM hotels_stay_notice_v1_private.delivery WHERE id=p_delivery_id;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=v_order FOR UPDATE;
 SELECT * INTO STRICT d FROM hotels_stay_notice_v1_private.delivery WHERE id=p_delivery_id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.admin_notification_jobs j WHERE j.category='hotels' AND j.event='hotel_stay_status_v1'
 AND j.record_id=d.id::text AND j.table_name='hotel_stay_notice_v1' AND j.dedupe_key='hotel_stay_status_v1:'||d.id::text AND j.status='processing')
 THEN RAISE EXCEPTION USING errcode='42501',message='hotel_notice_v1_queue_required'; END IF;
 IF d.state IN('sent','superseded') THEN RETURN jsonb_build_object('state',d.state); END IF;
 IF d.state IN('sending','uncertain') THEN RETURN jsonb_build_object('state','review_required'); END IF;
 IF o.status IS DISTINCT FROM d.decision THEN
  IF o.status='cancelled' AND d.decision='confirmed' THEN
   UPDATE hotels_stay_notice_v1_private.delivery SET state='superseded' WHERE id=d.id;
   RETURN jsonb_build_object('state','superseded');
  END IF;
  RAISE EXCEPTION USING errcode='55000',message='hotel_notice_v1_state_mismatch';
 END IF;
 SELECT q.authority INTO STRICT a FROM hotels_public_booking_114494_private.quotes q WHERE q.id=o.id;
 SELECT * INTO STRICT b FROM public.hotel_bookings WHERE id=o.booking_id;
 IF b.hotel_id<>'9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR a->>'hotel_id' IS DISTINCT FROM b.hotel_id::text
 OR a->>'mode' IS DISTINCT FROM o.mode OR b.status IS DISTINCT FROM d.decision
 OR (d.decision='cancelled' AND NOT EXISTS(SELECT 1 FROM hotels_cancel_v1_private.receipts r WHERE r.order_id=o.id AND r.booking_id=b.id))
 OR NOT ((o.mode='A' AND EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders x WHERE x.order_id=o.id))
 OR (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes x WHERE x.quote_id=o.id))
 OR (o.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes x WHERE x.quote_id=o.id)))
 THEN RAISE EXCEPTION USING errcode='42501',message='hotel_notice_v1_scope_denied'; END IF;
 IF d.audience='guest' THEN
  v_email:=btrim(b.customer_email);
  v_lang:=CASE to_jsonb(b)->>'lang' WHEN 'pl' THEN 'pl' WHEN 'he' THEN 'he' ELSE 'en' END;
 ELSE
  -- A single, explicitly configured partner mailbox. No broad membership fallback.
  SELECT coalesce(nullif(btrim(p.notification_email),''),nullif(btrim(p.email),'')) INTO STRICT v_email
  FROM public.partner_service_fulfillments f JOIN public.partners p ON p.id=f.partner_id
  WHERE f.resource_type='hotels' AND f.booking_id=b.id AND f.resource_id=b.hotel_id
  AND f.partner_id::text=a->>'partner_id' AND p.status='active';
  v_lang:='en';
 END IF;
 IF v_email IS NULL OR length(v_email)>254 OR v_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
  RETURN jsonb_build_object('state','recipient_unavailable');
 END IF;
 v_attempt:=gen_random_uuid();
 UPDATE hotels_stay_notice_v1_private.delivery SET state='sending',attempt_id=v_attempt,attempted_at=clock_timestamp() WHERE id=d.id;
 RETURN jsonb_build_object('state','claimed','delivery_id',d.id,'attempt_id',v_attempt,'order_id',o.id,'mode',o.mode,'decision',d.decision,
 'audience',d.audience,'email',v_email,'lang',v_lang,'arrival_date',b.arrival_date,'departure_date',b.departure_date);
END $function$;

CREATE OR REPLACE FUNCTION hotels_cancel_v1_private.resolve_order(p_reference uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_id uuid;
BEGIN
 SELECT o.id INTO STRICT v_id FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 JOIN public.hotel_bookings b ON b.id=o.booking_id
 WHERE (o.id=p_reference OR o.booking_id=p_reference)
 AND b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 AND q.authority->>'hotel_id'=b.hotel_id::text
 AND q.authority->>'mode'=o.mode
 AND ((o.mode='A' AND EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders x WHERE x.order_id=o.id))
 OR (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes x WHERE x.quote_id=o.id))
 OR (o.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes x WHERE x.quote_id=o.id)));
 RETURN v_id;
EXCEPTION WHEN no_data_found OR too_many_rows THEN
 RAISE EXCEPTION USING errcode='42501',message='hotel_cancel_v1_scope_denied';
END $function$;

CREATE OR REPLACE FUNCTION hotels_cancel_v1_private.snapshot(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
 q hotels_public_booking_114494_private.quotes%rowtype; b public.hotel_bookings%rowtype;
 r hotels_cancel_v1_private.receipts%rowtype; a jsonb; alloc jsonb; nights jsonb; fulf jsonb; jobs jsonb;
 enabled boolean; blockers text[]:=ARRAY[]::text[]; expected_nights integer; fingerprint text; mail_state text; auto_b boolean;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_id;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=p_id;
 SELECT * INTO STRICT b FROM public.hotel_bookings WHERE id=o.booking_id;
 a:=q.authority;
 auto_b:=o.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes x WHERE x.quote_id=o.id);
 SELECT g.enabled INTO STRICT enabled FROM hotels_cancel_v1_private.gate g WHERE singleton;
 SELECT * INTO r FROM hotels_cancel_v1_private.receipts WHERE order_id=o.id;
 IF FOUND THEN
  IF o.status<>'cancelled' OR b.status IS DISTINCT FROM 'cancelled' THEN RAISE EXCEPTION 'hotel_cancel_v1_receipt_drift'; END IF;
  RETURN jsonb_build_object('contract_version','hotel_cancel_v1','hotel_id',b.hotel_id,'order_id',o.id,'booking_id',b.id,'mode',o.mode,'status','cancelled',
   'arrival_date',b.arrival_date,'departure_date',b.departure_date,'gross',(a->>'gross')::numeric,'original_online_due',CASE WHEN auto_b THEN 0 ELSE (a->>'due_now')::numeric END,
   'currency','EUR','can_cancel',false,'fingerprint',NULL,'blockers','[]'::jsonb,'allocations',r.released_allocations,'room_nights',r.released_nights,
   'reason',r.reason,'finance_status',r.finance_status,'contact_status',r.contact_status,'cancelled_at',r.cancelled_at);
 END IF;
 IF NOT enabled THEN blockers:=array_append(blockers,'gate_off'); END IF;
 IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN blockers:=array_append(blockers,'global_booking_on'); END IF;
 IF o.status IS DISTINCT FROM 'confirmed' OR b.status IS DISTINCT FROM 'confirmed' THEN blockers:=array_append(blockers,'not_confirmed'); END IF;
 IF b.arrival_date<=(clock_timestamp() AT TIME ZONE 'Asia/Nicosia')::date THEN blockers:=array_append(blockers,'not_future'); END IF;
 IF b.arrival_date IS DISTINCT FROM (a->>'arrival_date')::date OR b.departure_date IS DISTINCT FROM (a->>'departure_date')::date
 OR b.pricing_quote_fingerprint IS DISTINCT FROM hotels_public_booking_114494_private.digest(a)
 OR b.total_price IS DISTINCT FROM (a->>'gross')::numeric OR a->>'currency' IS DISTINCT FROM 'EUR' THEN blockers:=array_append(blockers,'quote_mismatch'); END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'room',x.room_type_id,'rate',x.room_rate_id,'plan',x.rate_plan_id,'units',x.units_required,'version',x.version,'booking_updated_at',x.booking_updated_at) ORDER BY x.id),'[]'::jsonb)
 INTO alloc FROM public.hotel_booking_room_allocations x WHERE x.booking_id=b.id AND x.status='active';
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'allocation',c.booking_allocation_id,'room',c.room_type_id,'day',c.stay_date,'units',c.units,'version',c.version) ORDER BY c.id),'[]'::jsonb)
 INTO nights FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations x ON x.id=c.booking_allocation_id WHERE x.booking_id=b.id AND c.status='active';
 expected_nights:=(b.departure_date-b.arrival_date)*jsonb_array_length(a->'allocation');
 IF jsonb_array_length(alloc)<>jsonb_array_length(a->'allocation') OR jsonb_array_length(alloc) NOT BETWEEN 1 AND 2
 OR jsonb_array_length(nights)<>expected_nights OR EXISTS(
 SELECT 1 FROM jsonb_array_elements(a->'allocation') z WHERE NOT EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations x
 WHERE x.booking_id=b.id AND x.hotel_id=b.hotel_id AND x.status='active' AND x.room_type_id=(z->>'room_type_id')::uuid
 AND x.room_rate_id=(z->>'room_rate_id')::uuid AND x.rate_plan_id=(z->>'rate_plan_id')::uuid AND x.units_required=1
 AND cardinality(x.unit_ids)=0 AND x.units_required=(z->>'units')::integer
 AND x.allocated_guest_counts=ARRAY[(z->>'allocated_guests')::smallint] AND x.pricing_guest_counts=ARRAY[(z->>'pricing_guests')::smallint]
 AND x.booking_updated_at=b.updated_at
 AND NOT EXISTS(SELECT 1 FROM generate_series(b.arrival_date,b.departure_date-1,interval '1 day') day
 WHERE NOT EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c WHERE c.booking_allocation_id=x.id AND c.hotel_id=b.hotel_id AND c.room_type_id=x.room_type_id
 AND c.stay_date=day::date AND c.status='active' AND c.units=1 AND c.unit_id IS NULL AND c.hold_id IS NULL))))
 OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations x ON x.id=c.booking_allocation_id
 WHERE x.booking_id=b.id AND c.status='active' AND x.status<>'active') THEN blockers:=array_append(blockers,'allocation_mismatch'); END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',f.id,'status',f.status,'updated_at',f.updated_at,'partner',f.partner_id,'resource',f.resource_id) ORDER BY f.id),'[]'::jsonb)
 INTO fulf FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.booking_id=b.id;
 IF jsonb_array_length(fulf)<>1 OR fulf#>>'{0,resource}' IS DISTINCT FROM b.hotel_id::text OR fulf#>>'{0,partner}' IS DISTINCT FROM a->>'partner_id'
 OR coalesce(fulf#>>'{0,status}','') NOT IN('pending_acceptance','awaiting_payment','accepted') THEN blockers:=array_append(blockers,'fulfillment_mismatch'); END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',j.id,'kind',j.kind,'status',j.status,'attempts',j.attempts) ORDER BY j.id),'[]'::jsonb)
 INTO jobs FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id;
 IF o.mode='A' THEN
  SELECT d.state INTO mail_state FROM hotels_public_booking_114497_private.decision_delivery d WHERE d.order_id=o.id AND d.decision='confirmed';
  IF mail_state IS DISTINCT FROM 'sent' THEN blockers:=array_append(blockers,'confirmation_mail_unresolved'); END IF;
  IF o.paid_at IS NOT NULL OR o.session_id IS NOT NULL OR o.payment_id IS NOT NULL OR o.hold_id IS NOT NULL OR jsonb_array_length(jobs)<>0 THEN blockers:=array_append(blockers,'payment_mismatch'); END IF;
 ELSIF auto_b THEN
  IF o.paid_at IS NOT NULL OR o.session_id IS NOT NULL OR o.payment_id IS NOT NULL OR o.hold_id IS NOT NULL
  OR o.account_id IS NOT NULL OR o.transfer_id IS NOT NULL OR o.checkout_url IS NOT NULL OR jsonb_array_length(jobs)<>0
  THEN blockers:=array_append(blockers,'payment_mismatch'); END IF;
 ELSE
  IF o.paid_at IS NULL OR o.session_id IS NULL OR o.payment_id IS NULL OR o.hold_id IS NULL OR (o.mode='C' AND o.transfer_id IS NULL) OR (o.mode='B' AND o.transfer_id IS NOT NULL)
  OR NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds h WHERE h.id=o.hold_id AND h.status='consumed')
  OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c WHERE c.hold_id=o.hold_id AND c.status='active')
  OR NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id AND j.kind='checkout' AND j.status='succeeded' AND j.provider_id=o.session_id)
  OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id AND (j.kind IN('refund','reversal') OR j.status<>'succeeded')) THEN blockers:=array_append(blockers,'payment_mismatch'); END IF;
 END IF;
 fingerprint:=hotels_public_booking_114494_private.digest(jsonb_build_object('order',o.id,'booking',b.id,'status',o.status,'booking_status',b.status,'updated',b.updated_at,
 'quote',hotels_public_booking_114494_private.digest(a),'paid_at',o.paid_at,'deposit_paid_at',b.deposit_paid_at,'deposit_amount',b.deposit_amount,'deposit_currency',b.deposit_currency,
 'alloc',alloc,'nights',nights,'fulfillment',fulf,'jobs',jobs,'mail',mail_state,'enabled',enabled,'blockers',blockers));
 RETURN jsonb_build_object('contract_version','hotel_cancel_v1','hotel_id',b.hotel_id,'order_id',o.id,'booking_id',b.id,'mode',o.mode,'status',o.status,
 'arrival_date',b.arrival_date,'departure_date',b.departure_date,'gross',(a->>'gross')::numeric,'original_online_due',CASE WHEN auto_b THEN 0 ELSE (a->>'due_now')::numeric END,'currency','EUR',
 'can_cancel',cardinality(blockers)=0,'fingerprint',fingerprint,'blockers',to_jsonb(blockers),'allocations',jsonb_array_length(alloc),'room_nights',jsonb_array_length(nights),
 'finance_status','review_required','contact_status','review_required');
END $function$;
DO $post$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_stage42_auto_private.enabled() IS DISTINCT FROM false
 THEN RAISE EXCEPTION 'hotels_stage42_auto_integration_postcondition'; END IF;
END $post$;
