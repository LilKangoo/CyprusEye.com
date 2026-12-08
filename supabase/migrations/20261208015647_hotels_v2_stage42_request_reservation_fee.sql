-- Hotels Stage42: approved CyprusEye reservation fee after Mode A partner acceptance.
-- Existing native order, hold, payment jobs, and signed Stripe finalization only.
-- No bank transfer table, partner payout details or second checkout system.
-- Candidate: install transactionally for rehearsal; do not activate any gate.
SET LOCAL lock_timeout='3s';
DO $pre$ BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR public.hotel_v2_public_request_capability_114497()->'can_submit' IS DISTINCT FROM 'false'::jsonb
 OR public.hotel_v2_public_auto_capability_stage42()->'enabled' IS DISTINCT FROM 'false'::jsonb
 OR public.hotel_v2_public_paid_capability_v1()->'enabled' IS DISTINCT FROM 'false'::jsonb
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders WHERE mode='A')
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_partner_accept_request_114497(uuid,uuid)'::regprocedure) IS DISTINCT FROM 'c24528c6089f1c10a677b43c703e0d3727ffe7516c8bfb2e1f59209f3d6e7a1b'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_booking_status_114494(uuid,text)'::regprocedure) IS DISTINCT FROM '2fb14a9acb4935685f4cf0dc064308582583f968d508b8475ad91e8828fa99f7'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)'::regprocedure) IS DISTINCT FROM '5a514c35531675a5e44663450d1b51cf428086c74a8d6f34031880f79fc0c898'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_legacy_request_access_114497(uuid,text)'::regprocedure) IS DISTINCT FROM '5320e6d9a2a434c5255dd53c7937f5dc3dde90a6018d649edb0d5cb6505bfb9f'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_claim_paid_job_v2()'::regprocedure) IS DISTINCT FROM '743adce4377f29238acadcfe12753ee1d99421e447812215d93e5e7d11268cb3'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)'::regprocedure) IS DISTINCT FROM 'b4fc744cb3d9c8939371724b1739206f5dbfcf0c3187245f7cac406aafba2fd5'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)'::regprocedure) IS DISTINCT FROM 'cf42bfa5396d8b1d932f6bb702365c06acf3b0f08c9b7c5791aab5bc4a8e1829'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)'::regprocedure) IS DISTINCT FROM 'f5e288264c405e45241b90a58b4710570056f6bc562d270dabe365743bc80089'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_paid_context_v2(uuid)'::regprocedure) IS DISTINCT FROM 'a6bdff0a693ab9970d833f40ed8932bb9148d1eb9484e457f67e5e7eea382987'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_finalize_live_payment_v1(jsonb)'::regprocedure) IS DISTINCT FROM '204b93d4c66e39b2452eff9a0477d1d49aedef5551d550f7e22113cc8dd5a2bf'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_public_booking_114494_private.payment_core(jsonb)'::regprocedure) IS DISTINCT FROM 'af20da1d770f35792f2481aa9c92275bee243a10ea2c62e042a60c57cb9eda26'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_public_booking_114494_private.confirm_core(uuid)'::regprocedure) IS DISTINCT FROM '0821a063e122cf068546e6e0b092531d94721897cf3e9abbb30602b82bb1ecba'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_stage34_reconcile_private.sync_paid_status()'::regprocedure) IS DISTINCT FROM '458f66dca926fcad76cb4c11549faf6ffa3dbe3037c56e6f4e677775a2d5d700'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_stay_notice_v1_private.enqueue_status()'::regprocedure) IS DISTINCT FROM '55a8b6760420348e3aa4f32169635b60e19a144b2300c701a1cdb6b5dcbf4400'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_claim_stay_notice_v1(uuid)'::regprocedure) IS DISTINCT FROM '0c842295a9d2726e3f1dba3b2c2cf83a698c1de86fa4ee09981058cdf98d0f39'
 OR (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid='hotels_stay_notice_v1_private.delivery'::regclass AND conname='delivery_decision_check' AND convalidated) IS DISTINCT FROM $check$CHECK ((decision = ANY (ARRAY['confirmed'::text, 'cancelled'::text])))$check$
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_cancel_v1_private.snapshot(uuid)'::regprocedure) IS DISTINCT FROM '1bc3cda6f690b8002ffc168707b7cc7649767862a5512d10e21906db25fc682a'
 THEN RAISE EXCEPTION 'stage42_fee_predecessor'; END IF;
END $pre$;
ALTER TABLE hotels_stay_notice_v1_private.delivery DROP CONSTRAINT delivery_decision_check,
 ADD CONSTRAINT delivery_decision_check CHECK(decision IN('confirmed','cancelled','payment_required') AND (decision<>'payment_required' OR audience='guest'));
CREATE SCHEMA hotels_stage42_request_fee_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_stage42_request_fee_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION hotels_stage42_request_fee_private.managed(p_id uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path TO 'pg_catalog' AS $f$
 SELECT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o JOIN hotels_public_booking_114497_private.request_orders x ON x.order_id=o.id
 JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 WHERE o.id=p_id AND o.mode='A' AND o.hold_id IS NOT NULL AND o.account_id IS NULL
 AND q.authority->>'mode'='A' AND q.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 AND q.authority->>'currency'='EUR' AND (q.authority->>'commission')::numeric>0)
$f$;
CREATE FUNCTION hotels_stage42_request_fee_private.status(p_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'pg_catalog' AS $f$
DECLARE r jsonb; j jsonb;
BEGIN
 r:=hotels_public_booking_114494_private.status_core(p_id);
 IF NOT hotels_stage42_request_fee_private.managed(p_id) THEN RETURN r; END IF;
 SELECT authority INTO STRICT j FROM hotels_public_booking_114494_private.quotes WHERE id=p_id;
 RETURN r||jsonb_build_object('payment_required',true,'quote',(r->'quote')||jsonb_build_object('due_now',j->'commission','due_to_partner',j->'partner_net'));
END $f$;
CREATE FUNCTION hotels_stage42_request_fee_private.accept(p_order uuid,p_partner uuid) RETURNS jsonb
LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; q hotels_public_booking_114494_private.quotes%rowtype; f public.partner_service_fulfillments%rowtype;
 j jsonb; fresh jsonb; hid uuid:=gen_random_uuid(); created timestamptz:=clock_timestamp(); deadline timestamptz; item jsonb; d date;
BEGIN
 PERFORM hotels_public_booking_114497_private.require_request_only();
 IF auth.uid() IS NULL OR p_partner IS NULL THEN RAISE EXCEPTION USING errcode='42501',message='stage42_fee_partner_denied'; END IF;
 PERFORM public.hotel_v2_h3_2a_require_partner_membership(p_partner);
 IF NOT EXISTS(SELECT 1 FROM public.partner_resources r JOIN public.hotel_partner_hotel_permissions m ON m.assignment_id=r.id
 WHERE r.id='a082c085-a6ea-46fd-8548-c8d9c6ee2c34'::uuid AND r.partner_id=p_partner AND m.partner_id=p_partner AND r.resource_type='hotels'
 AND r.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND m.hotel_id=r.resource_id AND m.has_mutation_capability AND m.process_bookings)
 THEN RAISE EXCEPTION USING errcode='42501',message='stage42_fee_partner_denied'; END IF;
 SELECT oo.* INTO STRICT o FROM hotels_public_booking_114494_private.orders oo JOIN hotels_public_booking_114497_private.request_orders x ON x.order_id=oo.id
 JOIN hotels_public_booking_114494_private.quotes qq ON qq.id=oo.id WHERE oo.id=p_order AND oo.mode='A'
 AND qq.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND qq.authority->>'partner_id'=p_partner::text FOR UPDATE OF oo;
 IF hotels_stage42_request_fee_private.managed(p_order) THEN RETURN hotels_stage42_request_fee_private.status(p_order); END IF;
 IF o.status<>'request_pending' OR o.hold_id IS NOT NULL OR o.paid_at IS NOT NULL OR o.payment_id IS NOT NULL OR o.session_id IS NOT NULL OR o.transfer_id IS NOT NULL
 OR o.checkout_url IS NOT NULL OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=p_order)
 THEN RAISE EXCEPTION 'stage42_fee_accept_scope'; END IF;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=p_order;
 j:=q.authority;
 PERFORM hotels_public_booking_114494_private.lock_inventory(j->'allocation',(j->>'arrival_date')::date,(j->>'departure_date')::date);
 fresh:=hotels_public_booking_114494_private.quote_core(q.request,p_order);
 IF (fresh-ARRAY['available','mode','calendar_ready','due_now','due_to_partner','account_id']) IS DISTINCT FROM
 (j-ARRAY['available','mode','calendar_ready','due_now','due_to_partner','account_id'])
 OR fresh->'available' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'stage42_fee_unavailable_or_changed'; END IF;
 IF (j->>'commission')::numeric IS DISTINCT FROM 10*jsonb_array_length(j->'allocation')*((j->>'departure_date')::date-(j->>'arrival_date')::date)
 OR (j->>'commission')::numeric<=0 OR (j->>'commission')::numeric>(j->>'gross')::numeric OR j->>'currency'<>'EUR'
 THEN RAISE EXCEPTION 'stage42_fee_amount'; END IF;
 SELECT * INTO STRICT f FROM public.partner_service_fulfillments WHERE resource_type='hotels' AND booking_id=o.booking_id FOR UPDATE;
 IF f.partner_id IS DISTINCT FROM p_partner OR f.resource_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 OR f.status IS DISTINCT FROM 'pending_acceptance' OR f.contact_revealed_at IS NOT NULL OR f.accepted_at IS NOT NULL OR f.accepted_by IS NOT NULL
 THEN RAISE EXCEPTION 'stage42_fee_fulfillment_scope'; END IF;
 -- Reuse the current Hotels native payment hold and Stripe expiry contract.
 created:=clock_timestamp();deadline:=created+interval '15 minutes';
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
 INSERT INTO public.hotel_inventory_holds(id,hotel_id,expires_at,configuration_fingerprint,created_at,updated_at)
 VALUES(hid,'9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid,deadline,hotels_public_booking_114494_private.digest(j),created,created);
 FOR item IN SELECT value FROM jsonb_array_elements(j->'allocation') LOOP
  FOR d IN SELECT day::date FROM generate_series((j->>'arrival_date')::date,(j->>'departure_date')::date-1,interval '1 day') day LOOP
   INSERT INTO public.hotel_inventory_commitments(hotel_id,room_type_id,stay_date,hold_id,units,expires_at)
   VALUES('9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid,(item->>'room_type_id')::uuid,d,hid,(item->>'units')::integer,deadline);
  END LOOP;
 END LOOP;
 -- Mode A always charges the platform fee only, even when a Partner account
 -- happens to be connected but the calendar is not usable.
 UPDATE hotels_public_booking_114494_private.orders SET hold_id=hid,status='payment_pending',account_id=NULL WHERE id=p_order;
 UPDATE public.partner_service_fulfillments SET status='awaiting_payment',accepted_at=created,accepted_by=auth.uid()
 WHERE id=f.id AND status='pending_acceptance' AND contact_revealed_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'stage42_fee_fulfillment_transition'; END IF;
 PERFORM hotels_public_booking_114494_private.enqueue(p_order,'checkout');
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
 RETURN hotels_stage42_request_fee_private.status(p_order);
END $f$;
CREATE FUNCTION hotels_stage42_request_fee_private.confirm_fee(p_id uuid) RETURNS void LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_id FOR UPDATE;
 IF NOT hotels_stage42_request_fee_private.managed(p_id) OR o.status<>'payment_pending' OR o.paid_at IS NULL OR o.payment_id IS NULL OR o.session_id IS NULL
 OR NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds WHERE id=o.hold_id AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND status='active' AND expires_at>o.paid_at)
 THEN RAISE EXCEPTION 'stage42_fee_hold_or_payment'; END IF;
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology,public.hotel_inventory_commitments_admin_d_hold_topology,
 public.hotel_booking_room_allocations_admin_d_topology,public.hotel_inventory_commitments_admin_d_allocation_topology DEFERRED;
 PERFORM hotels_public_booking_114494_private.confirm_core(p_id);
END $f$;
CREATE FUNCTION hotels_stage42_request_fee_private.payment(p jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; q hotels_public_booking_114494_private.quotes%rowtype;
 event_hash text; existing text; failed boolean:=false;
BEGIN
 IF p IS NULL OR jsonb_typeof(p)<>'object' OR NOT (p?&ARRAY['event_id','order_id','session_id','payment_id','status','amount','currency','account_id','partner_amount','transfer_id','paid_at'])
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(p) k WHERE k NOT IN('event_id','order_id','session_id','payment_id','status','amount','currency','account_id','partner_amount','transfer_id','paid_at'))
 OR coalesce(p->>'event_id','') !~ '^evt_[A-Za-z0-9_]{1,200}$'
 OR coalesce(p->>'payment_id','') !~ '^pi_[A-Za-z0-9_]{1,200}$'
 OR coalesce(p->>'session_id','') !~ '^cs_[A-Za-z0-9_]{1,200}$'
 OR coalesce(p->>'status','') NOT IN('succeeded','failed')
 OR jsonb_typeof(p->'amount') IS DISTINCT FROM 'number' OR coalesce(p->>'amount','') !~ '^[0-9]+$'
 OR jsonb_typeof(p->'partner_amount') IS DISTINCT FROM 'number' OR coalesce(p->>'partner_amount','') !~ '^[0-9]+$'
 THEN RAISE EXCEPTION 'hotels_114494_payment_shape'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=(p->>'order_id')::uuid FOR UPDATE;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=o.id;
 IF o.mode IS DISTINCT FROM 'A' OR NOT hotels_stage42_request_fee_private.managed(o.id) OR o.session_id IS NULL OR o.session_id IS DISTINCT FROM p->>'session_id'
 OR (o.payment_id IS NOT NULL AND o.payment_id IS DISTINCT FROM p->>'payment_id')
 OR p->>'currency' IS DISTINCT FROM 'eur' OR (p->>'amount')::numeric<>(q.authority->>'commission')::numeric*100
 OR p->>'account_id' IS DISTINCT FROM o.account_id
 OR (p->>'partner_amount')::numeric<>(CASE WHEN o.mode='C' THEN (q.authority->>'partner_net')::numeric*100 ELSE 0 END)
 OR (p->'transfer_id' IS DISTINCT FROM 'null'::jsonb)
 OR (o.mode='C' AND p->>'status'='succeeded' AND coalesce(p->>'transfer_id','') !~ '^tr_[A-Za-z0-9_]{1,200}$')
 THEN RAISE EXCEPTION 'hotels_114494_payment_mismatch'; END IF;
 event_hash:=hotels_public_booking_114494_private.digest(p);
 SELECT e.event_hash INTO existing FROM hotels_public_booking_114494_private.payment_events e WHERE event_id=p->>'event_id';
 IF FOUND THEN
  IF existing<>event_hash THEN RAISE EXCEPTION 'hotels_114494_event_replay_mismatch'; END IF;
  RETURN hotels_stage42_request_fee_private.status(o.id);
 END IF;
 INSERT INTO hotels_public_booking_114494_private.payment_events(event_id,payment_id,order_id,event_hash)
 VALUES(p->>'event_id',p->>'payment_id',o.id,event_hash);
 IF p->>'status'='failed' THEN
  IF o.status='payment_pending' AND o.paid_at IS NULL THEN
   SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
   UPDATE hotels_public_booking_114494_private.orders SET status='payment_failed',payment_id=p->>'payment_id' WHERE id=o.id;
   PERFORM hotels_public_booking_114494_private.release_hold(o.hold_id,'released');
   PERFORM hotels_public_booking_114494_private.enqueue(o.id,'expire_session');
   SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
  END IF;
  RETURN hotels_stage42_request_fee_private.status(o.id);
 END IF;
 IF jsonb_typeof(p->'paid_at') IS DISTINCT FROM 'string' OR (p->>'paid_at')::timestamptz>clock_timestamp()
 OR (p->>'paid_at')::timestamptz<date_trunc('second',(SELECT created_at FROM public.hotel_inventory_holds WHERE id=o.hold_id)) THEN RAISE EXCEPTION 'hotels_114494_payment_time'; END IF;
 IF o.paid_at IS NOT NULL THEN
  IF o.payment_id IS DISTINCT FROM p->>'payment_id' OR o.transfer_id IS DISTINCT FROM p->>'transfer_id'
  THEN RAISE EXCEPTION 'hotels_114494_paid_identity_conflict'; END IF;
  RETURN hotels_stage42_request_fee_private.status(o.id);
 END IF;
 UPDATE hotels_public_booking_114494_private.orders SET paid_at=(p->>'paid_at')::timestamptz,
  payment_id=p->>'payment_id',transfer_id=p->>'transfer_id' WHERE id=o.id;
 BEGIN
  PERFORM hotels_stage42_request_fee_private.confirm_fee(o.id);
 EXCEPTION WHEN OTHERS THEN
  -- Only promotion is rolled back; verified payment and compensation intent
  -- survive in this transaction. Customer receives every charged cent back.
  failed:=true;
 END;
 IF failed THEN
  SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
  PERFORM hotels_public_booking_114494_private.compensate_core(o.id);
  SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
 END IF;
 RETURN hotels_stage42_request_fee_private.status(o.id);
END $f$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotels_stage42_request_fee_private FROM PUBLIC,anon,authenticated,service_role;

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
 RETURN hotels_stage42_request_fee_private.status(p_order_id);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_legacy_request_access_114497(p_fulfillment_id uuid, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE f public.partner_service_fulfillments%rowtype;
 v_status text;
BEGIN
 IF p_action IS NULL OR p_action NOT IN ('accept','reject','mark_paid','send_deposit_email') THEN
   RAISE EXCEPTION USING errcode='22023',message='hotels_114497_invalid_legacy_action'; END IF;
 SELECT * INTO f FROM public.partner_service_fulfillments WHERE id=p_fulfillment_id
 AND resource_type='hotels' AND resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_legacy_scope_denied'; END IF;
 SELECT o.status INTO v_status FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114497_private.request_orders s ON s.order_id=o.id
 WHERE o.booking_id=f.booking_id AND o.mode='A';
 RETURN jsonb_build_object('contract_version','hotels_v2_legacy_request_access_114497_v1',
 'fulfillment_id',f.id,'action',p_action,'managed',v_status IS NOT NULL,
 'allowed',CASE WHEN v_status IS NULL THEN true
 ELSE false END);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_request_114497(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE
  v_quote hotels_public_booking_114494_private.quotes%rowtype;
  v_result jsonb;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  v_quote:=hotels_public_booking_114494_private.require_quote(
    p_quote_id,p_lookup_token
  );
  IF v_quote.authority->>'mode' IS DISTINCT FROM 'A'
    OR v_quote.authority->'due_now' IS DISTINCT FROM '0'::jsonb
    OR v_quote.authority->'available' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_required';
  END IF;
  -- Same order advisory key as authentic begin_core; no adoption of historical orders.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_quote_id::text,114494));
  IF EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders WHERE id=p_quote_id)
    AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders WHERE order_id=p_quote_id)
  THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_non_request_order'; END IF;
  v_result:=hotels_public_booking_114494_private.begin_core(
    p_quote_id,p_lookup_token,p_customer
  );
  -- A concurrent calendar activation must never silently promote this
  -- request-only endpoint into a payment or automatic booking.
  IF v_result->>'mode' IS DISTINCT FROM 'A'
    OR v_result->>'order_id' IS DISTINCT FROM p_quote_id::text
    OR v_result->>'status' IS NULL
    OR v_result->>'status' NOT IN ('request_pending','payment_pending','confirmed','declined','payment_failed','expired','compensation_required','compensated','cancelled')
    OR v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_changed';
  END IF;
  INSERT INTO hotels_public_booking_114497_private.request_orders(order_id)
    VALUES(p_quote_id) ON CONFLICT(order_id) DO NOTHING;
  RETURN hotels_stage42_request_fee_private.status(p_quote_id);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_partner_accept_request_114497(p_order_id uuid, p_partner_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
BEGIN
 RETURN hotels_stage42_request_fee_private.accept(p_order_id,p_partner_id)-'checkout_url';
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_claim_paid_job_v2()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_order hotels_public_booking_114494_private.orders%rowtype;
 v_job hotels_public_booking_114494_private.payment_jobs%rowtype;
 v_quote hotels_public_booking_114494_private.quotes%rowtype;
 v_expired uuid; v_now timestamptz:=clock_timestamp();
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 -- Expiry must continue when the public sales gate is OFF; it is cleanup, not new sales.
 FOR v_expired IN SELECT o.id FROM hotels_public_booking_114494_private.orders o
 JOIN public.hotel_inventory_holds h ON h.id=o.hold_id
 WHERE (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=o.id) OR (o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id))) AND o.status='payment_pending' AND o.paid_at IS NULL AND h.expires_at<=v_now
 ORDER BY h.expires_at,o.id LIMIT 30 FOR UPDATE OF o SKIP LOCKED LOOP
  IF hotels_stage42_request_fee_private.managed(v_expired) THEN
   SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
   PERFORM hotels_public_booking_114494_private.expire_core(v_expired);
   SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
  ELSE
   PERFORM hotels_public_booking_114494_private.expire_core(v_expired);
  END IF;
 END LOOP;
 -- Claim the ORDER before the job, matching original finish/payment locking.
 -- An unresolved expiry with no registered session must not block checkout recovery.
 SELECT o.* INTO v_order FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114494_private.payment_jobs j ON j.order_id=o.id
 WHERE (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=o.id) OR (o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id))) AND j.status IN('pending','failed','uncertain','processing') AND j.attempts<8
 AND (j.leased_until IS NULL OR j.leased_until<=v_now)
 AND (j.kind<>'expire_session' OR o.session_id IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs busy
 WHERE busy.order_id=o.id AND busy.status='processing' AND busy.leased_until>v_now)
 ORDER BY CASE j.kind WHEN 'refund' THEN 0 WHEN 'reversal' THEN 1 WHEN 'expire_session' THEN 2 ELSE 3 END,
  j.attempts,j.created_at,j.id LIMIT 1 FOR UPDATE OF o SKIP LOCKED;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT j.* INTO STRICT v_job FROM hotels_public_booking_114494_private.payment_jobs j
 WHERE j.order_id=v_order.id AND j.status IN('pending','failed','uncertain','processing') AND j.attempts<8
 AND (j.leased_until IS NULL OR j.leased_until<=v_now)
 AND (j.kind<>'expire_session' OR v_order.session_id IS NOT NULL)
 ORDER BY CASE j.kind WHEN 'refund' THEN 0 WHEN 'reversal' THEN 1 WHEN 'expire_session' THEN 2 ELSE 3 END,
 j.attempts,j.created_at,j.id LIMIT 1 FOR UPDATE;
 SELECT q.* INTO STRICT v_quote FROM hotels_public_booking_114494_private.quotes q WHERE q.id=v_order.id;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET status='processing',attempts=j.attempts+1,
 lease_id=gen_random_uuid(),leased_until=clock_timestamp()+interval '3 minutes',urgent_admin=j.urgent_admin OR j.attempts+1>=8
 WHERE j.id=v_job.id RETURNING * INTO v_job;
 RETURN jsonb_build_object('job_id',v_job.id,'lease_id',v_job.lease_id,'kind',v_job.kind,'order_id',v_order.id,'order_status',v_order.status,
 'idempotency_key',v_job.idempotency_key,'mode',v_order.mode,'session_id',v_order.session_id,'payment_id',v_order.payment_id,
 'transfer_id',v_order.transfer_id,'destination_account',v_order.account_id,'currency','eur',
 'amount_minor',(v_quote.authority->>CASE WHEN v_order.mode='A' THEN 'commission' ELSE 'due_now' END)::numeric*100,
 'partner_amount_minor',CASE WHEN v_order.mode='C' THEN (v_quote.authority->>'partner_net')::numeric*100 ELSE 0 END,
 'hold_expires_at',(SELECT h.expires_at FROM public.hotel_inventory_holds h WHERE h.id=v_order.hold_id),
 'order_created_at',CASE WHEN v_order.mode='A' THEN (SELECT created_at FROM public.hotel_inventory_holds WHERE id=v_order.hold_id) ELSE v_order.created_at END,'attempts',v_job.attempts);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_defer_paid_job_v2(p_job uuid, p_lease uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_order uuid; v_job hotels_public_booking_114494_private.payment_jobs%rowtype;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 SELECT o.id INTO STRICT v_order FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114494_private.payment_jobs j ON j.order_id=o.id
 WHERE j.id=p_job AND (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=o.id) OR (o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id))) FOR UPDATE OF o;
 SELECT * INTO STRICT v_job FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.id=p_job FOR UPDATE;
 -- No destructive retry after a lost response: already-finished or stale lease is a no-op.
 IF v_job.status<>'processing' OR v_job.lease_id IS DISTINCT FROM p_lease THEN RETURN false; END IF;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET status='uncertain',
 leased_until=clock_timestamp()+make_interval(secs=>least(900,15*power(2,least(v_job.attempts,6)))::integer),
 urgent_admin=j.urgent_admin OR v_job.attempts>=3 WHERE j.id=p_job;
 RETURN true;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_register_recovered_checkout_v2(p_job uuid, p_lease uuid, p_order uuid, p_session text, p_amount_minor bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_order hotels_public_booking_114494_private.orders%rowtype;
 v_job hotels_public_booking_114494_private.payment_jobs%rowtype; v_quote hotels_public_booking_114494_private.quotes%rowtype;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF p_session IS NULL OR p_session !~ '^cs_live_[A-Za-z0-9_]{1,200}$' OR p_amount_minor IS NULL OR p_amount_minor<=0 THEN RAISE EXCEPTION 'hotels_paid_recovery_shape'; END IF;
 SELECT o.* INTO STRICT v_order FROM hotels_public_booking_114494_private.orders o
 WHERE o.id=p_order AND (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=o.id) OR (o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id))) FOR UPDATE OF o;
 SELECT * INTO STRICT v_job FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.id=p_job AND j.order_id=p_order AND j.kind='checkout' FOR UPDATE;
 SELECT * INTO STRICT v_quote FROM hotels_public_booking_114494_private.quotes q WHERE q.id=p_order;
 IF v_job.lease_id IS DISTINCT FROM p_lease OR (v_order.session_id IS NOT NULL AND v_order.session_id<>p_session)
 OR p_amount_minor::numeric IS DISTINCT FROM (v_quote.authority->>CASE WHEN v_order.mode='A' THEN 'commission' ELSE 'due_now' END)::numeric*100 THEN RAISE EXCEPTION 'hotels_paid_recovery_scope'; END IF;
 IF v_job.status='succeeded' AND v_job.provider_id=p_session AND v_order.session_id=p_session THEN RETURN true; END IF;
 IF v_job.status<>'processing' THEN RAISE EXCEPTION 'hotels_paid_recovery_lease'; END IF;
 UPDATE hotels_public_booking_114494_private.orders o SET session_id=p_session,checkout_url=NULL WHERE o.id=p_order;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET status='succeeded',provider_id=p_session,leased_until=NULL,urgent_admin=false WHERE j.id=p_job;
 IF v_order.status<>'payment_pending' THEN
  PERFORM hotels_public_booking_114494_private.enqueue(p_order,'expire_session');
  UPDATE hotels_public_booking_114494_private.payment_jobs j SET status='pending',leased_until=NULL
  WHERE j.order_id=p_order AND j.kind='expire_session' AND j.status='succeeded';
 END IF;
 RETURN true;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_paid_context_v2(p_order uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_result jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 SELECT jsonb_build_object('order_id',o.id,'session_id',o.session_id,'mode',o.mode) INTO STRICT v_result
 FROM hotels_public_booking_114494_private.orders o
 WHERE o.id=p_order AND (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=o.id) OR (o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id)));
 RETURN v_result;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_finish_paid_job_v3(p_job uuid, p_lease uuid, p_ok boolean, p_provider_id text, p_checkout_url text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
 j hotels_public_booking_114494_private.payment_jobs%rowtype; v_notice uuid;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 SELECT ord.* INTO STRICT o FROM hotels_public_booking_114494_private.orders ord
 JOIN hotels_public_booking_114494_private.payment_jobs job ON job.order_id=ord.id
 WHERE job.id=p_job AND (ord.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=ord.id) OR (ord.mode='A' AND hotels_stage42_request_fee_private.managed(ord.id))) FOR UPDATE OF ord;
 SELECT * INTO STRICT j FROM hotels_public_booking_114494_private.payment_jobs WHERE id=p_job FOR UPDATE;
 IF p_lease IS NULL OR j.lease_id IS DISTINCT FROM p_lease OR p_ok IS NULL THEN RAISE EXCEPTION 'hotels_paid_finish_v3_lease'; END IF;
 IF j.kind<>'checkout' OR NOT p_ok THEN
  IF j.kind='expire_session' AND p_ok AND (p_provider_id IS NULL OR p_provider_id !~ '^cs_live_[A-Za-z0-9_]{1,200}$' OR p_provider_id IS DISTINCT FROM o.session_id) THEN RAISE EXCEPTION 'hotels_live_expiry_session_scope'; END IF;
  IF p_checkout_url IS NOT NULL THEN RAISE EXCEPTION 'hotels_paid_finish_v3_unexpected_url'; END IF;
  PERFORM hotels_public_booking_114494_private.finish_job_core(p_job,p_lease,p_ok,p_provider_id,p_checkout_url);
  RETURN;
 END IF;
 IF p_provider_id IS NULL OR p_provider_id !~ '^cs_live_[A-Za-z0-9_]{1,200}$'
 OR p_checkout_url IS NULL OR length(p_checkout_url)>4096
 OR p_checkout_url !~ '^https://checkout[.]stripe[.]com/[A-Za-z0-9][A-Za-z0-9._~!$&''()*+,;=:@%/?#-]*$'
 OR p_checkout_url COLLATE "C" ~ '[^!-~]' OR p_checkout_url ~ '%(?![0-9A-Fa-f]{2})'
 -- Reject paths which could normalize to root or a network-path reference.
 OR split_part(split_part(p_checkout_url,'#',1),'?',1) ~* '(/|%2f)([.]|%2e){1,2}(/|%2f|$)'
 THEN RAISE EXCEPTION 'hotels_paid_finish_v3_checkout_origin'; END IF;
 IF o.session_id IS NOT NULL AND o.session_id<>p_provider_id THEN RAISE EXCEPTION 'hotels_paid_finish_v3_session_conflict'; END IF;
 IF j.status='succeeded' THEN
  IF j.provider_id IS DISTINCT FROM p_provider_id OR o.session_id IS DISTINCT FROM p_provider_id OR (o.checkout_url IS DISTINCT FROM p_checkout_url AND NOT (o.checkout_url IS NULL AND o.status<>'payment_pending'))
  THEN RAISE EXCEPTION 'hotels_paid_finish_v3_replay'; END IF;
  RETURN;
 END IF;
 IF j.status<>'processing' THEN RAISE EXCEPTION 'hotels_paid_finish_v3_job_state'; END IF;
 UPDATE hotels_public_booking_114494_private.orders SET session_id=p_provider_id,checkout_url=p_checkout_url WHERE id=o.id;
 IF o.status<>'payment_pending' THEN
  PERFORM hotels_public_booking_114494_private.enqueue(o.id,'expire_session');
  UPDATE hotels_public_booking_114494_private.payment_jobs SET status='pending',leased_until=NULL
   WHERE order_id=o.id AND kind='expire_session' AND status='succeeded';
 END IF;
 UPDATE hotels_public_booking_114494_private.payment_jobs SET status='succeeded',provider_id=p_provider_id,leased_until=NULL,urgent_admin=false WHERE id=j.id;
 IF o.mode='A' AND o.status='payment_pending' AND o.paid_at IS NULL
 AND EXISTS(SELECT 1 FROM public.hotel_inventory_holds h WHERE h.id=o.hold_id AND h.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND h.status='active' AND h.expires_at>clock_timestamp()) THEN
  INSERT INTO hotels_stay_notice_v1_private.delivery(order_id,decision,audience) VALUES(o.id,'payment_required','guest')
  ON CONFLICT(order_id,decision,audience) DO NOTHING RETURNING id INTO v_notice;
  IF FOUND THEN
   INSERT INTO public.admin_notification_jobs(category,event,record_id,table_name,payload,dedupe_key)
   VALUES('hotels','hotel_stay_status_v1',v_notice::text,'hotel_stay_notice_v1',
   jsonb_build_object('category','hotels','event','hotel_stay_status_v1','record_id',v_notice::text,'table','hotel_stay_notice_v1'),
   'hotel_stay_status_v1:'||v_notice::text);
  END IF;
 END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_service_finalize_live_payment_v1(p_verified_event jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF p_verified_event IS NULL OR jsonb_typeof(p_verified_event)<>'object'
 OR coalesce(p_verified_event->>'session_id','') !~ '^cs_live_[A-Za-z0-9_]{1,200}$' THEN RAISE EXCEPTION 'hotels_live_payment_event_shape'; END IF;
 SELECT ord.* INTO STRICT o FROM hotels_public_booking_114494_private.orders ord
 WHERE ord.id=(p_verified_event->>'order_id')::uuid AND (ord.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=ord.id) OR (ord.mode='A' AND hotels_stage42_request_fee_private.managed(ord.id))) FOR UPDATE OF ord;
 IF o.session_id IS DISTINCT FROM p_verified_event->>'session_id' THEN RAISE EXCEPTION 'hotels_live_payment_session_mismatch'; END IF;
 IF o.mode='A' THEN RETURN hotels_stage42_request_fee_private.payment(p_verified_event); END IF;
 RETURN hotels_public_booking_114494_private.payment_core(p_verified_event);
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
 (OLD.status='payment_pending' AND (NEW.mode IN('B','C') OR (NEW.mode='A' AND hotels_stage42_request_fee_private.managed(NEW.id))) AND NEW.paid_at IS NOT NULL)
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

CREATE OR REPLACE FUNCTION hotels_stage34_reconcile_private.sync_paid_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_authority jsonb; v_booking public.hotel_bookings%rowtype;
 v_f public.partner_service_fulfillments%rowtype; v_partner uuid; v_n integer;
BEGIN
 IF TG_OP<>'UPDATE' OR TG_RELID<>'hotels_public_booking_114494_private.orders'::regclass OR TG_WHEN<>'AFTER' OR TG_LEVEL<>'ROW' THEN
  RAISE EXCEPTION 'stage34_trigger_scope'; END IF;
 IF NEW.status IS NOT DISTINCT FROM OLD.status OR NEW.mode NOT IN('A','B','C')
 OR NEW.status NOT IN('confirmed','payment_failed','expired','compensation_required','compensated') THEN RETURN NEW; END IF;
 IF NEW.mode='A' THEN
  IF NOT hotels_stage42_request_fee_private.managed(NEW.id) THEN RETURN NEW; END IF;
 ELSIF NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes s WHERE s.quote_id=NEW.id) THEN RETURN NEW; END IF;
 IF (NEW.id,NEW.booking_id,NEW.mode,NEW.hold_id,NEW.account_id) IS DISTINCT FROM (OLD.id,OLD.booking_id,OLD.mode,OLD.hold_id,OLD.account_id)
 THEN RAISE EXCEPTION 'stage34_order_identity'; END IF;
 SELECT q.authority INTO STRICT v_authority FROM hotels_public_booking_114494_private.quotes q WHERE q.id=NEW.id;
 IF v_authority->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' OR v_authority->>'mode' IS DISTINCT FROM NEW.mode OR (NEW.mode<>'A' AND v_authority->>'account_id' IS DISTINCT FROM NEW.account_id) OR (NEW.mode='A' AND NEW.account_id IS NOT NULL) THEN RAISE EXCEPTION 'stage34_paid_quote_scope'; END IF;
 v_partner:=(v_authority->>'partner_id')::uuid;
 IF v_partner IS NULL THEN RAISE EXCEPTION 'stage34_partner_missing'; END IF;
 SELECT * INTO STRICT v_booking FROM public.hotel_bookings b WHERE b.id=NEW.booking_id FOR UPDATE;
 IF v_booking.hotel_id::text IS DISTINCT FROM v_authority->>'hotel_id' OR v_booking.pricing_quote_fingerprint IS DISTINCT FROM hotels_public_booking_114494_private.digest(v_authority)
 OR v_booking.arrival_date IS DISTINCT FROM (v_authority->>'arrival_date')::date OR v_booking.departure_date IS DISTINCT FROM (v_authority->>'departure_date')::date
 OR v_booking.total_price IS DISTINCT FROM (v_authority->>'gross')::numeric OR v_booking.booking_details->>'mode' IS DISTINCT FROM NEW.mode
 THEN RAISE EXCEPTION 'stage34_booking_scope'; END IF;
 SELECT * INTO STRICT v_f FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.booking_id=NEW.booking_id FOR UPDATE;
 IF v_f.resource_id IS DISTINCT FROM v_booking.hotel_id OR v_f.partner_id IS DISTINCT FROM v_partner THEN RAISE EXCEPTION 'stage34_fulfillment_scope'; END IF;
 IF NEW.status='confirmed' THEN
  IF OLD.status IS DISTINCT FROM 'payment_pending' OR NEW.paid_at IS NULL OR NEW.confirmed_at IS NULL OR v_booking.status IS DISTINCT FROM 'confirmed'
  OR (SELECT count(*) FROM public.hotel_booking_room_allocations a WHERE a.booking_id=NEW.booking_id AND a.status='active') IS DISTINCT FROM jsonb_array_length(v_authority->'allocation')::bigint
  OR NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds h WHERE h.id=NEW.hold_id AND h.status='consumed')
  OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c WHERE c.hold_id=NEW.hold_id AND c.status='active')
  OR v_f.status NOT IN('pending_acceptance','awaiting_payment','accepted') THEN RAISE EXCEPTION 'stage34_confirmation_scope'; END IF;
  -- No human actor is synthesized. Reveal only to the exact assigned partner
  -- through the existing RLS contact policy after the real paid confirmation.
  UPDATE public.partner_service_fulfillments SET status='accepted',
   accepted_at=coalesce(accepted_at,NEW.confirmed_at),
   contact_revealed_at=coalesce(contact_revealed_at,NEW.confirmed_at)
   WHERE id=v_f.id AND status IN('pending_acceptance','awaiting_payment','accepted');
  GET DIAGNOSTICS v_n=ROW_COUNT;
  IF v_n<>1 THEN RAISE EXCEPTION 'stage34_confirm_fulfillment_count'; END IF;
  RETURN NEW;
 END IF;
 IF (NEW.status IN('payment_failed','expired') AND (OLD.status IS DISTINCT FROM 'payment_pending' OR NEW.paid_at IS NOT NULL))
 OR (NEW.status='compensation_required' AND (OLD.status NOT IN('payment_pending','payment_failed','expired') OR NEW.paid_at IS NULL))
 OR (NEW.status='compensated' AND (OLD.status IS DISTINCT FROM 'compensation_required' OR NEW.paid_at IS NULL
  OR NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=NEW.id AND j.kind='refund' AND j.status='succeeded')
  OR (NEW.mode='C' AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=NEW.id AND j.kind='reversal' AND j.status='succeeded'))))
 THEN RAISE EXCEPTION 'stage34_terminal_transition_scope'; END IF;
 IF v_booking.status NOT IN('pending','cancelled') OR EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations a WHERE a.booking_id=NEW.booking_id AND a.status='active') THEN RAISE EXCEPTION 'stage34_terminal_booking_scope'; END IF;
 IF v_f.status NOT IN('pending_acceptance','awaiting_payment','closed','expired','rejected') THEN RAISE EXCEPTION 'stage34_terminal_fulfillment_scope'; END IF;
 IF v_booking.status='pending' THEN
  UPDATE public.hotel_bookings SET status='cancelled',cancelled_at=coalesce(cancelled_at,clock_timestamp()) WHERE id=v_booking.id AND status='pending';
  GET DIAGNOSTICS v_n=ROW_COUNT; IF v_n<>1 THEN RAISE EXCEPTION 'stage34_cancel_booking_count'; END IF;
 END IF;
 IF v_f.status<>'closed' OR v_f.contact_revealed_at IS NOT NULL THEN
  UPDATE public.partner_service_fulfillments SET status='closed',contact_revealed_at=NULL WHERE id=v_f.id;
  GET DIAGNOSTICS v_n=ROW_COUNT; IF v_n<>1 THEN RAISE EXCEPTION 'stage34_close_fulfillment_count'; END IF;
 END IF;
 IF (SELECT status FROM public.hotel_bookings WHERE id=v_booking.id) IS DISTINCT FROM 'cancelled'
 OR (SELECT status FROM public.partner_service_fulfillments WHERE id=v_f.id) IS DISTINCT FROM 'closed' THEN RAISE EXCEPTION 'stage34_terminal_readback'; END IF;
 RETURN NEW;
END
$function$;
CREATE OR REPLACE FUNCTION public.hotel_v2_service_claim_stay_notice_v1(p_delivery_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE d hotels_stay_notice_v1_private.delivery%rowtype; o hotels_public_booking_114494_private.orders%rowtype;
 b public.hotel_bookings%rowtype; a jsonb; v_order uuid; v_email text; v_lang text; v_attempt uuid; v_expiry timestamptz; v_amount numeric;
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
 IF d.decision='payment_required' THEN
  IF o.mode<>'A' OR d.audience<>'guest' OR NOT hotels_stage42_request_fee_private.managed(o.id) THEN RAISE EXCEPTION 'stage42_fee_notice_scope'; END IF;
  SELECT h.expires_at INTO v_expiry FROM public.hotel_inventory_holds h WHERE h.id=o.hold_id AND h.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND h.status='active';
  IF o.status<>'payment_pending' OR o.paid_at IS NOT NULL OR v_expiry IS NULL OR v_expiry<=clock_timestamp() THEN
   UPDATE hotels_stay_notice_v1_private.delivery SET state='superseded' WHERE id=d.id;
   RETURN jsonb_build_object('state','superseded');
  END IF;
  IF o.payment_id IS NOT NULL OR o.account_id IS NOT NULL OR o.transfer_id IS NOT NULL OR o.session_id IS NULL OR o.session_id !~ '^cs_live_[A-Za-z0-9_]{1,200}$' OR o.checkout_url IS NULL
   OR NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id AND j.kind='checkout' AND j.status='succeeded' AND j.provider_id=o.session_id)
  THEN RAISE EXCEPTION 'stage42_fee_notice_receipt'; END IF;
 ELSIF o.status IS DISTINCT FROM d.decision THEN
  IF o.status='cancelled' AND d.decision='confirmed' THEN
   UPDATE hotels_stay_notice_v1_private.delivery SET state='superseded' WHERE id=d.id;
   RETURN jsonb_build_object('state','superseded');
  END IF;
  RAISE EXCEPTION USING errcode='55000',message='hotel_notice_v1_state_mismatch';
 END IF;
 SELECT q.authority INTO STRICT a FROM hotels_public_booking_114494_private.quotes q WHERE q.id=o.id;
 SELECT * INTO STRICT b FROM public.hotel_bookings WHERE id=o.booking_id;
 IF b.hotel_id<>'9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR a->>'hotel_id' IS DISTINCT FROM b.hotel_id::text
 OR a->>'mode' IS DISTINCT FROM o.mode OR b.status IS DISTINCT FROM (CASE WHEN d.decision='payment_required' THEN 'pending' ELSE d.decision END)
 OR (d.decision='cancelled' AND NOT EXISTS(SELECT 1 FROM hotels_cancel_v1_private.receipts r WHERE r.order_id=o.id AND r.booking_id=b.id))
 OR NOT ((o.mode='A' AND EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders x WHERE x.order_id=o.id))
 OR (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes x WHERE x.quote_id=o.id))
 OR (o.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes x WHERE x.quote_id=o.id)))
 THEN RAISE EXCEPTION USING errcode='42501',message='hotel_notice_v1_scope_denied'; END IF;
 IF d.decision='payment_required' THEN
  v_amount:=(a->>'commission')::numeric*100;
  IF a->>'currency' IS DISTINCT FROM 'EUR' OR v_amount IS NULL OR v_amount<=0 OR v_amount>99999999 OR v_amount<>trunc(v_amount)
   OR NOT EXISTS(SELECT 1 FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.booking_id=b.id AND f.resource_id=b.hotel_id AND f.partner_id::text=a->>'partner_id' AND f.status='awaiting_payment' AND f.contact_revealed_at IS NULL)
  THEN RAISE EXCEPTION 'stage42_fee_notice_fulfillment'; END IF;
 ELSIF o.mode='A' AND d.decision='confirmed' THEN
  IF NOT hotels_stage42_request_fee_private.managed(o.id) OR o.paid_at IS NULL OR o.payment_id IS NULL OR o.session_id IS NULL
   OR NOT EXISTS(SELECT 1 FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.booking_id=b.id AND f.resource_id=b.hotel_id AND f.partner_id::text=a->>'partner_id' AND f.status='accepted' AND f.contact_revealed_at IS NOT NULL)
  THEN RAISE EXCEPTION 'stage42_fee_notice_unpaid'; END IF;
 END IF;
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
 'audience',d.audience,'email',v_email,'lang',v_lang,'arrival_date',b.arrival_date,'departure_date',b.departure_date)
 || CASE WHEN d.decision='payment_required' THEN jsonb_build_object('checkout_url',o.checkout_url,'payment_amount_minor',v_amount,'payment_expires_at',v_expiry)
 WHEN o.mode='A' AND d.decision='confirmed' THEN jsonb_build_object('mode_a_fee_confirmed',true)
 ELSE '{}'::jsonb END;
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
 enabled boolean; blockers text[]:=ARRAY[]::text[]; expected_nights integer; fingerprint text; mail_state text; auto_b boolean; fee_a boolean;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_id;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=p_id;
 SELECT * INTO STRICT b FROM public.hotel_bookings WHERE id=o.booking_id;
 a:=q.authority;
 fee_a:=o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id);
 auto_b:=o.mode='B' AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes x WHERE x.quote_id=o.id);
 SELECT g.enabled INTO STRICT enabled FROM hotels_cancel_v1_private.gate g WHERE singleton;
 SELECT * INTO r FROM hotels_cancel_v1_private.receipts WHERE order_id=o.id;
 IF FOUND THEN
  IF o.status<>'cancelled' OR b.status IS DISTINCT FROM 'cancelled' THEN RAISE EXCEPTION 'hotel_cancel_v1_receipt_drift'; END IF;
  RETURN jsonb_build_object('contract_version','hotel_cancel_v1','hotel_id',b.hotel_id,'order_id',o.id,'booking_id',b.id,'mode',o.mode,'status','cancelled',
   'arrival_date',b.arrival_date,'departure_date',b.departure_date,'gross',(a->>'gross')::numeric,'original_online_due',CASE WHEN auto_b THEN 0 WHEN fee_a THEN (a->>'commission')::numeric ELSE (a->>'due_now')::numeric END,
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
 IF o.mode='A' AND NOT fee_a THEN
  SELECT d.state INTO mail_state FROM hotels_public_booking_114497_private.decision_delivery d WHERE d.order_id=o.id AND d.decision='confirmed';
  IF mail_state IS DISTINCT FROM 'sent' THEN blockers:=array_append(blockers,'confirmation_mail_unresolved'); END IF;
  IF o.paid_at IS NOT NULL OR o.session_id IS NOT NULL OR o.payment_id IS NOT NULL OR o.hold_id IS NOT NULL OR jsonb_array_length(jobs)<>0 THEN blockers:=array_append(blockers,'payment_mismatch'); END IF;
 ELSIF auto_b THEN
  IF o.paid_at IS NOT NULL OR o.session_id IS NOT NULL OR o.payment_id IS NOT NULL OR o.hold_id IS NOT NULL
  OR o.account_id IS NOT NULL OR o.transfer_id IS NOT NULL OR o.checkout_url IS NOT NULL OR jsonb_array_length(jobs)<>0
  THEN blockers:=array_append(blockers,'payment_mismatch'); END IF;
 ELSE
  IF o.paid_at IS NULL OR o.session_id IS NULL OR o.payment_id IS NULL OR o.hold_id IS NULL OR (o.mode='C' AND o.transfer_id IS NULL) OR (o.mode='B' AND o.transfer_id IS NOT NULL)
  OR (fee_a AND (o.account_id IS NOT NULL OR o.transfer_id IS NOT NULL OR fulf#>>'{0,status}' IS DISTINCT FROM 'accepted'))
  OR NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds h WHERE h.id=o.hold_id AND h.status='consumed')
  OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c WHERE c.hold_id=o.hold_id AND c.status='active')
  OR NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id AND j.kind='checkout' AND j.status='succeeded' AND j.provider_id=o.session_id)
  OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id AND (j.kind IN('refund','reversal') OR j.status<>'succeeded')) THEN blockers:=array_append(blockers,'payment_mismatch'); END IF;
 END IF;
 fingerprint:=hotels_public_booking_114494_private.digest(jsonb_build_object('order',o.id,'booking',b.id,'status',o.status,'booking_status',b.status,'updated',b.updated_at,
 'quote',hotels_public_booking_114494_private.digest(a),'paid_at',o.paid_at,'deposit_paid_at',b.deposit_paid_at,'deposit_amount',b.deposit_amount,'deposit_currency',b.deposit_currency,
 'alloc',alloc,'nights',nights,'fulfillment',fulf,'jobs',jobs,'mail',mail_state,'enabled',enabled,'blockers',blockers));
 RETURN jsonb_build_object('contract_version','hotel_cancel_v1','hotel_id',b.hotel_id,'order_id',o.id,'booking_id',b.id,'mode',o.mode,'status',o.status,
 'arrival_date',b.arrival_date,'departure_date',b.departure_date,'gross',(a->>'gross')::numeric,'original_online_due',CASE WHEN auto_b THEN 0 WHEN fee_a THEN (a->>'commission')::numeric ELSE (a->>'due_now')::numeric END,'currency','EUR',
 'can_cancel',cardinality(blockers)=0,'fingerprint',fingerprint,'blockers',to_jsonb(blockers),'allocations',jsonb_array_length(alloc),'room_nights',jsonb_array_length(nights),
 'finance_status','review_required','contact_status','review_required');
END $function$;

DO $post$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true OR public.hotel_v2_public_request_capability_114497()->'can_submit' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'stage42_fee_postcondition'; END IF;
END $post$;
