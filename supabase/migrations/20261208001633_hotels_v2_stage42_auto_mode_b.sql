-- Hotels Stage42 automatic Mode B candidate. Not a production migration.
-- Retain all original cores and the existing B/C paid API for historical receipts.
-- This new route requires a separate explicit release gate (OFF by default).
SET LOCAL lock_timeout='3s';
DO $pre$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)'::regprocedure) IS DISTINCT FROM 'e1d3f65d15188cc2c2cfa70285413263ca9d20ee05cf189cd21650d8d235925b'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='hotels_public_booking_114494_private.confirm_core(uuid)'::regprocedure) IS DISTINCT FROM '0821a063e122cf068546e6e0b092531d94721897cf3e9abbb30602b82bb1ecba'
 THEN RAISE EXCEPTION 'hotels_stage42_auto_predecessor'; END IF;
END $pre$;
CREATE SCHEMA hotels_stage42_auto_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_stage42_auto_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE hotels_stage42_auto_private.gate(singleton boolean PRIMARY KEY CHECK(singleton),enabled boolean NOT NULL DEFAULT false);
INSERT INTO hotels_stage42_auto_private.gate VALUES(true,false);
CREATE TABLE hotels_stage42_auto_private.quotes(quote_id uuid PRIMARY KEY REFERENCES hotels_public_booking_114494_private.quotes(id));
ALTER TABLE hotels_stage42_auto_private.gate ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_stage42_auto_private.gate FORCE ROW LEVEL SECURITY;
ALTER TABLE hotels_stage42_auto_private.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_stage42_auto_private.quotes FORCE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA hotels_stage42_auto_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION hotels_stage42_auto_private.enabled() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 RETURN hotels_public_booking_114494_private.public_booking_state() IS FALSE
 AND EXISTS(SELECT 1 FROM hotels_stage42_auto_private.gate WHERE singleton AND enabled);
END $f$;
CREATE FUNCTION hotels_stage42_auto_private.require_enabled() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_enabled boolean;
BEGIN
 SELECT enabled INTO v_enabled FROM hotels_stage42_auto_private.gate WHERE singleton FOR SHARE;
 IF v_enabled IS DISTINCT FROM true OR hotels_stage42_auto_private.enabled() IS DISTINCT FROM true THEN
 RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_auto_disabled'; END IF;
END $f$;
CREATE FUNCTION hotels_stage42_auto_private.eligible(a jsonb) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'pg_catalog' AS $f$
 SELECT coalesce(a->>'contract_version'='hotels_public_booking_114494_v1'
 AND a->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 AND a->>'mode'='B' AND a->'calendar_ready'='true'::jsonb AND a->'available'='true'::jsonb
 AND a->>'currency'='EUR' AND a->'account_id'='null'::jsonb
 AND jsonb_typeof(a->'gross')='number' AND jsonb_typeof(a->'commission')='number'
 AND (a->>'gross')::numeric>0 AND (a->>'commission')::numeric>=0
 AND (a->>'commission')::numeric<=(a->>'gross')::numeric,false)
$f$;
CREATE FUNCTION hotels_stage42_auto_private.public_quote(a jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'pg_catalog' AS $f$
 SELECT hotels_public_booking_114494_private.public_quote(a)||jsonb_build_object('due_now',0,'due_to_partner',a->'gross')
$f$;
CREATE FUNCTION hotels_stage42_auto_private.status(p_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
 SELECT jsonb_build_object('order_id',o.id,'mode','B','status',o.status,'hold_expires_at',NULL,'payment_required',false,'checkout_url',NULL,'quote',hotels_stage42_auto_private.public_quote(q.authority))
 FROM hotels_public_booking_114494_private.orders o JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 JOIN hotels_stage42_auto_private.quotes s ON s.quote_id=o.id
 WHERE o.id=p_id AND o.mode='B' AND o.status IN('confirmed','cancelled') AND o.hold_id IS NULL
 AND o.paid_at IS NULL AND o.account_id IS NULL AND o.payment_id IS NULL AND o.session_id IS NULL AND o.transfer_id IS NULL AND o.checkout_url IS NULL
 AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id)
$f$;
CREATE FUNCTION hotels_stage42_auto_private.confirm_b(p_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; q hotels_public_booking_114494_private.quotes%rowtype;
 fresh jsonb; a jsonb; item jsonb; d date; allocation_id uuid; updated timestamptz; v_f public.partner_service_fulfillments%rowtype;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_id FOR UPDATE;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=p_id;
 IF o.mode IS DISTINCT FROM 'B' OR o.status IS DISTINCT FROM 'request_pending'
 OR o.hold_id IS NOT NULL OR o.paid_at IS NOT NULL OR o.account_id IS NOT NULL
 OR o.payment_id IS NOT NULL OR o.session_id IS NOT NULL OR o.transfer_id IS NOT NULL
 OR o.checkout_url IS NOT NULL
 OR NOT EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes WHERE quote_id=p_id)
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=p_id)
 THEN RAISE EXCEPTION 'hotels_stage42_auto_confirmation_scope'; END IF;
 a:=q.authority;
 PERFORM hotels_public_booking_114494_private.lock_inventory(a->'allocation',(a->>'arrival_date')::date,(a->>'departure_date')::date);
 fresh:=hotels_public_booking_114494_private.quote_core(q.request,p_id);
 IF fresh IS DISTINCT FROM a OR hotels_stage42_auto_private.eligible(fresh) IS DISTINCT FROM true THEN RAISE EXCEPTION 'hotels_114494_final_revalidation'; END IF;
 UPDATE public.hotel_bookings SET status='confirmed',confirmed_at=clock_timestamp() WHERE id=o.booking_id RETURNING updated_at INTO STRICT updated;
 FOR item IN SELECT value FROM jsonb_array_elements(a->'allocation') LOOP
  allocation_id:=gen_random_uuid();
  INSERT INTO public.hotel_booking_room_allocations(id,booking_id,hotel_id,room_type_id,rate_plan_id,room_rate_id,
   units_required,allocated_guest_counts,pricing_guest_counts,booking_updated_at,actor_id,correlation_id)
  VALUES(allocation_id,o.booking_id,(a->>'hotel_id')::uuid,(item->>'room_type_id')::uuid,(item->>'rate_plan_id')::uuid,
   (item->>'room_rate_id')::uuid,(item->>'units')::integer,ARRAY[(item->>'allocated_guests')::smallint],
   ARRAY[(item->>'pricing_guests')::smallint],updated,o.actor_id,p_id);
  FOR d IN SELECT day::date FROM generate_series((a->>'arrival_date')::date,(a->>'departure_date')::date-1,interval '1 day') day LOOP
   INSERT INTO public.hotel_inventory_commitments(hotel_id,room_type_id,stay_date,booking_allocation_id,units)
   VALUES((a->>'hotel_id')::uuid,(item->>'room_type_id')::uuid,d,allocation_id,(item->>'units')::integer);
  END LOOP;
 END LOOP;
 UPDATE hotels_public_booking_114494_private.orders SET status='confirmed',confirmed_at=clock_timestamp() WHERE id=p_id;
 -- Flush real deferred topology checks while payment_core can still catch
 -- promotion failure and persist compensation. Do not defer them to COMMIT.
 SET CONSTRAINTS public.hotel_booking_room_allocations_admin_d_topology,
  public.hotel_inventory_holds_admin_d_topology,
  public.hotel_inventory_commitments_admin_d_allocation_topology,
  public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
 -- Require one exact assigned fulfillment, never synthesize an accepting human.
 SELECT * INTO STRICT v_f FROM public.partner_service_fulfillments
 WHERE resource_type='hotels' AND booking_id=o.booking_id FOR UPDATE;
 IF v_f.resource_id::text IS DISTINCT FROM a->>'hotel_id'
 OR v_f.partner_id::text IS DISTINCT FROM a->>'partner_id'
 OR v_f.status IS DISTINCT FROM 'pending_acceptance'
 OR v_f.contact_revealed_at IS NOT NULL THEN RAISE EXCEPTION 'hotels_stage42_auto_fulfillment_scope'; END IF;
 UPDATE public.partner_service_fulfillments SET status='accepted',
 accepted_at=clock_timestamp(),contact_revealed_at=clock_timestamp()
 WHERE id=v_f.id;
END $f$;
CREATE FUNCTION hotels_stage42_auto_private.begin_b(p_id uuid,p_token text,p_customer jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype; a jsonb; fresh jsonb;
 bid uuid:=gen_random_uuid();
 existing hotels_public_booking_114494_private.orders%rowtype; customer_hash text;
BEGIN
 q:=hotels_public_booking_114494_private.require_quote(p_id,p_token);
 IF NOT EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes WHERE quote_id=p_id)
 OR hotels_stage42_auto_private.eligible(q.authority) IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_auto_quote_scope'; END IF;
 IF p_customer IS NULL OR jsonb_typeof(p_customer)<>'object'
 OR NOT(p_customer?&ARRAY['name','email','lang'])
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_customer) k WHERE k NOT IN('name','email','lang'))
 OR jsonb_typeof(p_customer->'name')<>'string' OR length(btrim(p_customer->>'name')) NOT BETWEEN 1 AND 160
 OR jsonb_typeof(p_customer->'email')<>'string' OR length(p_customer->>'email')>254
 OR p_customer->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 OR p_customer->>'lang' NOT IN('pl','en','he') THEN RAISE EXCEPTION 'hotels_114494_invalid_customer'; END IF;
 customer_hash:=hotels_public_booking_114494_private.digest(p_customer);
 PERFORM pg_advisory_xact_lock(hashtextextended(p_id::text,114494));
 SELECT * INTO existing FROM hotels_public_booking_114494_private.orders WHERE id=p_id FOR UPDATE;
 IF FOUND THEN
  IF existing.customer_hash<>customer_hash THEN RAISE EXCEPTION 'hotels_114494_idempotency_conflict'; END IF;
  IF existing.mode<>'B' OR existing.status NOT IN('confirmed','cancelled') OR existing.hold_id IS NOT NULL OR existing.paid_at IS NOT NULL OR existing.account_id IS NOT NULL THEN RAISE EXCEPTION 'hotels_stage42_auto_replay_scope'; END IF;
  RETURN hotels_stage42_auto_private.status(p_id);
 END IF;
 IF q.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'hotels_114494_stale_quote'; END IF;
 a:=q.authority;
 PERFORM hotels_public_booking_114494_private.lock_inventory(a->'allocation',(a->>'arrival_date')::date,(a->>'departure_date')::date);
 fresh:=hotels_public_booking_114494_private.quote_core(q.request);
 IF fresh IS DISTINCT FROM a THEN RAISE EXCEPTION 'hotels_114494_stale_quote'; END IF;
 IF a->>'mode'<>'A' AND a->'available' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'hotels_114494_unavailable'; END IF;
 INSERT INTO hotels_public_booking_114494_private.orders(id,booking_id,mode,hold_id,status,actor_id,customer_hash,account_id)
 VALUES(p_id,bid,'B',NULL,'request_pending',coalesce(auth.uid(),p_id),customer_hash,NULL);
 INSERT INTO public.hotel_seven_arches_public_booking_transaction_context
  (backend_pid,transaction_id,booking_id,hotel_id,quote_fingerprint,authority_token,actor_id)
 VALUES(pg_backend_pid(),txid_current(),bid,(a->>'hotel_id')::uuid,hotels_public_booking_114494_private.digest(a),
  hotels_public_booking_114494_private.digest(a),auth.uid());
 INSERT INTO public.hotel_bookings(id,hotel_id,customer_name,customer_email,arrival_date,departure_date,num_adults,num_children,
  nights,base_price,extras_price,final_price,total_price,status,lang,selected_extras,pricing_breakdown,booking_details,
  pricing_quote_fingerprint,pricing_authority_token,pricing_quote_expires_at,pricing_allocation)
 VALUES(bid,(a->>'hotel_id')::uuid,p_customer->>'name',p_customer->>'email',(a->>'arrival_date')::date,(a->>'departure_date')::date,
  (a->>'adults')::integer,jsonb_array_length(a->'child_ages'),(a->>'departure_date')::date-(a->>'arrival_date')::date,
  (a->>'base_total')::numeric,(a->>'extras_total')::numeric,(a->>'gross')::numeric,(a->>'gross')::numeric,'pending',p_customer->>'lang',
  a->'extras',jsonb_build_object('contract','114494','allocation',a->'allocation'),jsonb_build_object('contract','114494','mode',a->>'mode'),
  hotels_public_booking_114494_private.digest(a),hotels_public_booking_114494_private.digest(a),q.expires_at,a->'allocation');
 PERFORM hotels_stage42_auto_private.confirm_b(p_id);
 RETURN hotels_stage42_auto_private.status(p_id);
END $f$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotels_stage42_auto_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.hotel_v2_public_auto_capability_stage42() RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
 SELECT jsonb_build_object('contract_version','hotels_stage42_auto_capability_v1','hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca','enabled',hotels_stage42_auto_private.enabled())
$f$;
CREATE FUNCTION public.hotel_v2_public_auto_options_stage42(p_request jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE a jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF a->>'mode' IS DISTINCT FROM 'B' THEN RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_auto_mode_required'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_stage42_auto_options_v1','quote',hotels_stage42_auto_private.public_quote(a),
 'can_submit',hotels_stage42_auto_private.enabled() AND hotels_stage42_auto_private.eligible(a));
END $f$;
CREATE FUNCTION public.hotel_v2_public_create_auto_quote_stage42(p_request jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE a jsonb; issued jsonb; v_quote_id uuid;
BEGIN
 PERFORM hotels_stage42_auto_private.require_enabled();
 issued:=hotels_public_booking_114494_private.issue_quote(p_request);
 v_quote_id:=(issued->>'quote_id')::uuid;
 SELECT q.authority INTO STRICT a FROM hotels_public_booking_114494_private.quotes q WHERE q.id=v_quote_id;
 IF hotels_stage42_auto_private.eligible(a) IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_auto_mode_required'; END IF;
 INSERT INTO hotels_stage42_auto_private.quotes VALUES(v_quote_id);
 RETURN issued||jsonb_build_object('quote',hotels_stage42_auto_private.public_quote(a));
END $f$;
CREATE FUNCTION public.hotel_v2_public_begin_auto_booking_stage42(p_quote_id uuid,p_lookup_token text,p_customer jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE result jsonb;
BEGIN
 PERFORM hotels_stage42_auto_private.require_enabled();
 result:=hotels_stage42_auto_private.begin_b(p_quote_id,p_lookup_token,p_customer);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM 'B'
 OR result->>'status' NOT IN('confirmed','cancelled') OR result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
 RAISE EXCEPTION 'hotels_stage42_auto_receipt_scope'; END IF;
 RETURN result;
END $f$;
CREATE FUNCTION public.hotel_v2_public_auto_status_stage42(p_order_id uuid,p_lookup_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_quote(p_order_id,p_lookup_token);
 RETURN hotels_stage42_auto_private.status(p_order_id);
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_auto_capability_stage42(),public.hotel_v2_public_auto_options_stage42(jsonb),public.hotel_v2_public_create_auto_quote_stage42(jsonb),public.hotel_v2_public_begin_auto_booking_stage42(uuid,text,jsonb),public.hotel_v2_public_auto_status_stage42(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_auto_capability_stage42(),public.hotel_v2_public_auto_options_stage42(jsonb),public.hotel_v2_public_create_auto_quote_stage42(jsonb),public.hotel_v2_public_begin_auto_booking_stage42(uuid,text,jsonb),public.hotel_v2_public_auto_status_stage42(uuid,text) TO anon,authenticated;
DO $post$
BEGIN
 IF hotels_stage42_auto_private.enabled() IS DISTINCT FROM false OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'hotels_stage42_auto_postcondition'; END IF;
END $post$;
