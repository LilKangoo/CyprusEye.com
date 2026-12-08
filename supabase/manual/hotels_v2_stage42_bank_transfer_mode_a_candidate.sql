-- Stage42 Mode A bank-transfer candidate; install only inside a transaction.
-- No activation, no new foreign keys to sealed public relations.
SET LOCAL lock_timeout='3s';
DO $pre$ BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR public.hotel_v2_public_request_capability_114497()->'can_submit' IS DISTINCT FROM 'false'::jsonb
 OR public.hotel_v2_public_auto_capability_stage42()->'enabled' IS DISTINCT FROM 'false'::jsonb
 OR public.hotel_v2_public_paid_capability_v1()->'enabled' IS DISTINCT FROM 'false'::jsonb
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.orders WHERE mode='A')<>0
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_partner_accept_request_114497(uuid,uuid)'::regprocedure) IS DISTINCT FROM 'c24528c6089f1c10a677b43c703e0d3727ffe7516c8bfb2e1f59209f3d6e7a1b'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_booking_status_114494(uuid,text)'::regprocedure) IS DISTINCT FROM '2fb14a9acb4935685f4cf0dc064308582583f968d508b8475ad91e8828fa99f7'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_request_capability_114497()'::regprocedure) IS DISTINCT FROM 'f518f12bf77e11f31ea5701edecc8040e7f7e89912fdb11c4203f72e8e90b755'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_create_request_quote_114497(jsonb)'::regprocedure) IS DISTINCT FROM '8e6b409b4e35f60e36677d6100cdca3c17276ca5bddbfcc9a86202e39efeb88b'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)'::regprocedure) IS DISTINCT FROM '5a514c35531675a5e44663450d1b51cf428086c74a8d6f34031880f79fc0c898'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_service_legacy_request_access_114497(uuid,text)'::regprocedure) IS DISTINCT FROM '5320e6d9a2a434c5255dd53c7937f5dc3dde90a6018d649edb0d5cb6505bfb9f'
 OR (SELECT encode(sha256(convert_to(prosrc,'UTF8')),'hex') FROM pg_proc WHERE oid='public.hotel_v2_partner_pending_requests_114497(uuid)'::regprocedure) IS DISTINCT FROM '46f45ddb01a5f46c1d6612e769581914a79cb089140ec086d64ac54632a8ce3a'
 THEN RAISE EXCEPTION 'stage42_bank_predecessor'; END IF;
END $pre$;
CREATE SCHEMA hotels_stage42_bank_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_stage42_bank_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE hotels_stage42_bank_private.configuration(
 singleton boolean PRIMARY KEY CHECK(singleton),partner_id uuid NOT NULL,
 bank_hash text NOT NULL CHECK(bank_hash ~ '^[0-9a-f]{64}$'),
 payment_window_hours integer NOT NULL CHECK(payment_window_hours BETWEEN 1 AND 168),
 reviewed_by uuid NOT NULL,reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE hotels_stage42_bank_private.transfers(
 order_id uuid PRIMARY KEY REFERENCES hotels_public_booking_114494_private.orders(id),
 partner_id uuid NOT NULL,hold_id uuid UNIQUE NOT NULL,
 gross numeric NOT NULL CHECK(gross>0),amount numeric NOT NULL CHECK(amount>0 AND amount<gross),
 bank_snapshot jsonb NOT NULL,accepted_by uuid NOT NULL,accepted_at timestamptz NOT NULL,
 deadline timestamptz NOT NULL CHECK(deadline>accepted_at),
 state text NOT NULL DEFAULT 'awaiting_payment' CHECK(state IN('awaiting_payment','confirmed','expired')),
 receipt_hash text UNIQUE,verified_by uuid,verified_at timestamptz,
 CHECK((state='confirmed')=(receipt_hash IS NOT NULL AND verified_by IS NOT NULL AND verified_at IS NOT NULL))
);
ALTER TABLE hotels_stage42_bank_private.configuration ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_stage42_bank_private.configuration FORCE ROW LEVEL SECURITY;
ALTER TABLE hotels_stage42_bank_private.transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_stage42_bank_private.transfers FORCE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA hotels_stage42_bank_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION hotels_stage42_bank_private.valid_iban(p_iban text) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path TO 'pg_catalog' AS $f$
DECLARE s text:=regexp_replace(upper(coalesce(p_iban,'')),'[[:space:]]','','g'); v text; ch text; n integer:=0;
BEGIN
 IF s !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$' THEN RETURN false; END IF;
 v:=substring(s from 5)||substring(s from 1 for 4);
 FOR i IN 1..length(v) LOOP
 ch:=substring(v from i for 1);
 IF ch ~ '^[0-9]$' THEN n:=(n*10+ch::integer)%97; ELSE n:=(n*100+ascii(ch)-55)%97; END IF;
 END LOOP;
 RETURN n=1;
END $f$;
CREATE FUNCTION hotels_stage42_bank_private.bank(p_partner uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'pg_catalog' AS $f$
 SELECT jsonb_build_object('account_holder',btrim(d.account_holder_name),'bank_name',btrim(d.bank_name),
 'iban',regexp_replace(upper(d.iban),'[[:space:]]','','g'),'bic',nullif(upper(btrim(d.bic)),''))
 FROM public.partner_payout_details d JOIN public.hotels h ON h.owner_partner_id=d.partner_id
 WHERE h.id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND d.partner_id=p_partner AND d.updated_by IS NOT NULL
 AND length(btrim(coalesce(d.account_holder_name,''))) BETWEEN 1 AND 200
 AND length(btrim(coalesce(d.bank_name,''))) BETWEEN 1 AND 200
 AND hotels_stage42_bank_private.valid_iban(d.iban)
 AND (nullif(btrim(d.bic),'') IS NULL OR upper(btrim(d.bic)) ~ '^[A-Z0-9]{8}([A-Z0-9]{3})?$')
$f$;
CREATE FUNCTION hotels_stage42_bank_private.policy_ok() RETURNS boolean LANGUAGE sql STABLE SET search_path TO 'pg_catalog' AS $f$
 SELECT (SELECT count(*)=1 FROM public.hotel_payment_policies x
 WHERE x.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND x.is_active AND x.review_status='reviewed' AND x.currency='EUR'
 AND x.code='seven-kamares-request-confirmation'
 AND (SELECT count(*) FROM public.hotel_payment_policy_terms t WHERE t.payment_policy_id=x.id)=2
 AND EXISTS(SELECT 1 FROM public.hotel_payment_policy_terms t WHERE t.payment_policy_id=x.id AND t.hotel_id=x.hotel_id
 AND t.due_event='after_partner_acceptance' AND t.amount_mode='percent_total' AND t.amount_value=50 AND t.recipient='partner' AND 'bank_transfer'=ANY(t.payment_methods))
 AND EXISTS(SELECT 1 FROM public.hotel_payment_policy_terms t WHERE t.payment_policy_id=x.id AND t.hotel_id=x.hotel_id
 AND t.due_event='on_arrival' AND t.amount_mode='remaining_balance' AND t.recipient='partner'))
$f$;
CREATE FUNCTION hotels_stage42_bank_private.ready() RETURNS boolean LANGUAGE sql STABLE SET search_path TO 'pg_catalog' AS $f$
 SELECT hotels_stage42_bank_private.policy_ok() AND EXISTS(SELECT 1 FROM hotels_stage42_bank_private.configuration z
 WHERE z.singleton AND z.bank_hash=hotels_public_booking_114494_private.digest(hotels_stage42_bank_private.bank(z.partner_id)))
$f$;
CREATE FUNCTION hotels_stage42_bank_private.require_partner(p_partner uuid) RETURNS void LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $f$
BEGIN
 IF auth.uid() IS NULL OR p_partner IS NULL THEN RAISE EXCEPTION USING errcode='42501',message='stage42_bank_partner_denied'; END IF;
 PERFORM public.hotel_v2_h3_2a_require_partner_membership(p_partner);
 IF NOT EXISTS(SELECT 1 FROM public.partner_resources r JOIN public.hotel_partner_hotel_permissions m ON m.assignment_id=r.id
 WHERE r.id='a082c085-a6ea-46fd-8548-c8d9c6ee2c34'::uuid AND r.partner_id=p_partner AND m.partner_id=p_partner AND r.resource_type='hotels'
 AND r.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND m.hotel_id=r.resource_id AND m.has_mutation_capability AND m.process_bookings)
 THEN RAISE EXCEPTION USING errcode='42501',message='stage42_bank_partner_denied'; END IF;
END $f$;
CREATE FUNCTION public.hotel_v2_admin_review_bank_payment_stage42(p_hours integer,p_reviewed boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE partner uuid; bank jsonb;
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='stage42_bank_admin_denied'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF p_reviewed IS DISTINCT FROM true OR p_hours IS NULL OR p_hours NOT BETWEEN 1 AND 168 OR hotels_stage42_bank_private.policy_ok() IS DISTINCT FROM true
 THEN RAISE EXCEPTION USING errcode='22023',message='stage42_bank_review_required'; END IF;
 SELECT owner_partner_id INTO STRICT partner FROM public.hotels WHERE id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid FOR SHARE;
 SELECT hotels_stage42_bank_private.bank(partner) INTO bank;
 IF bank IS NULL THEN RAISE EXCEPTION USING errcode='22023',message='stage42_bank_details_missing'; END IF;
 INSERT INTO hotels_stage42_bank_private.configuration(singleton,partner_id,bank_hash,payment_window_hours,reviewed_by,reviewed_at)
 VALUES(true,partner,hotels_public_booking_114494_private.digest(bank),p_hours,auth.uid(),clock_timestamp())
 ON CONFLICT(singleton) DO UPDATE SET partner_id=excluded.partner_id,bank_hash=excluded.bank_hash,payment_window_hours=excluded.payment_window_hours,reviewed_by=excluded.reviewed_by,reviewed_at=excluded.reviewed_at;
 RETURN jsonb_build_object('ready',hotels_stage42_bank_private.ready(),'payment_window_hours',p_hours);
END $f$;
CREATE FUNCTION hotels_stage42_bank_private.safe_status(p_id uuid,p_guest boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path TO 'pg_catalog' AS $f$
DECLARE t hotels_stage42_bank_private.transfers%rowtype; r jsonb; s text;
BEGIN
 r:=hotels_public_booking_114494_private.status_core(p_id);
 SELECT * INTO t FROM hotels_stage42_bank_private.transfers WHERE order_id=p_id;
 IF NOT FOUND THEN RETURN r; END IF;
 s:=CASE WHEN t.state='awaiting_payment' AND t.deadline<=clock_timestamp() THEN 'expired' ELSE t.state END;
 IF r->>'status'='cancelled' THEN s:='cancelled'; END IF;
 r:=r||jsonb_build_object('status',s,'payment_required',false,'checkout_url',NULL,'hold_expires_at',CASE WHEN s='awaiting_payment' THEN t.deadline ELSE NULL END,
 'bank_payment',jsonb_build_object('amount',t.amount,'remaining',t.gross-t.amount,'currency','EUR','recipient','partner','deadline',t.deadline));
 IF p_guest AND s='awaiting_payment' THEN r:=jsonb_set(r,'{bank_payment}',r->'bank_payment'||t.bank_snapshot); END IF;
 RETURN r;
END $f$;
CREATE FUNCTION hotels_stage42_bank_private.accept(p_order uuid,p_partner uuid) RETURNS jsonb
LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; q hotels_public_booking_114494_private.quotes%rowtype; cfg hotels_stage42_bank_private.configuration%rowtype; t hotels_stage42_bank_private.transfers%rowtype;
 f public.partner_service_fulfillments%rowtype; j jsonb; fresh jsonb; bank jsonb; hid uuid:=gen_random_uuid(); deadline timestamptz; at_time timestamptz:=clock_timestamp(); item jsonb; d date; amount numeric;
BEGIN
 PERFORM hotels_public_booking_114497_private.require_request_only();
 PERFORM hotels_stage42_bank_private.require_partner(p_partner);
 SELECT oo.* INTO STRICT o FROM hotels_public_booking_114494_private.orders oo JOIN hotels_public_booking_114497_private.request_orders x ON x.order_id=oo.id
 JOIN hotels_public_booking_114494_private.quotes qq ON qq.id=oo.id WHERE oo.id=p_order AND oo.mode='A'
 AND qq.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND qq.authority->>'partner_id'=p_partner::text FOR UPDATE OF oo;
 SELECT * INTO t FROM hotels_stage42_bank_private.transfers WHERE order_id=p_order;
 IF FOUND THEN RETURN hotels_stage42_bank_private.safe_status(p_order,false); END IF;
 IF o.status<>'request_pending' OR o.hold_id IS NOT NULL OR o.paid_at IS NOT NULL OR o.payment_id IS NOT NULL OR o.session_id IS NOT NULL OR o.account_id IS NOT NULL OR o.transfer_id IS NOT NULL
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=p_order) THEN RAISE EXCEPTION 'stage42_bank_accept_scope'; END IF;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=p_order;
 j:=q.authority;
 PERFORM hotels_public_booking_114494_private.lock_inventory(j->'allocation',(j->>'arrival_date')::date,(j->>'departure_date')::date);
 LOCK TABLE public.hotel_payment_policies,public.hotel_payment_policy_terms,public.partner_payout_details IN SHARE MODE;
 SELECT * INTO STRICT cfg FROM hotels_stage42_bank_private.configuration WHERE singleton FOR SHARE;
 bank:=hotels_stage42_bank_private.bank(p_partner);
 IF hotels_stage42_bank_private.ready() IS DISTINCT FROM true OR cfg.partner_id IS DISTINCT FROM p_partner OR bank IS NULL OR cfg.bank_hash IS DISTINCT FROM hotels_public_booking_114494_private.digest(bank)
 THEN RAISE EXCEPTION USING errcode='42501',message='stage42_bank_not_ready'; END IF;
 fresh:=hotels_public_booking_114494_private.quote_core(q.request,p_order);
 IF (fresh-ARRAY['available','mode','calendar_ready','due_now','due_to_partner','account_id']) IS DISTINCT FROM
 (j-ARRAY['available','mode','calendar_ready','due_now','due_to_partner','account_id'])
 OR fresh->'available' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'stage42_bank_unavailable_or_changed'; END IF;
 SELECT * INTO STRICT f FROM public.partner_service_fulfillments WHERE resource_type='hotels' AND booking_id=o.booking_id FOR UPDATE;
 IF f.partner_id IS DISTINCT FROM p_partner OR f.resource_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 OR f.status IS DISTINCT FROM 'pending_acceptance' OR f.contact_revealed_at IS NOT NULL OR f.accepted_at IS NOT NULL THEN RAISE EXCEPTION 'stage42_bank_fulfillment_scope'; END IF;
 deadline:=least(at_time+make_interval(hours=>cfg.payment_window_hours),((j->>'arrival_date')::date::timestamp AT TIME ZONE 'Asia/Nicosia'));
 amount:=round((j->>'gross')::numeric/2,2);
 IF deadline<=clock_timestamp() OR amount<=0 OR amount>=(j->>'gross')::numeric THEN RAISE EXCEPTION 'stage42_bank_invalid_terms'; END IF;
 INSERT INTO public.hotel_inventory_holds(id,hotel_id,expires_at,configuration_fingerprint,created_at,updated_at)
 VALUES(hid,'9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid,deadline,hotels_public_booking_114494_private.digest(j),at_time,at_time);
 FOR item IN SELECT value FROM jsonb_array_elements(j->'allocation') LOOP
  FOR d IN SELECT day::date FROM generate_series((j->>'arrival_date')::date,(j->>'departure_date')::date-1,interval '1 day') day LOOP
   INSERT INTO public.hotel_inventory_commitments(hotel_id,room_type_id,stay_date,hold_id,units,expires_at)
   VALUES('9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid,(item->>'room_type_id')::uuid,d,hid,(item->>'units')::integer,deadline);
  END LOOP;
 END LOOP;
 UPDATE hotels_public_booking_114494_private.orders SET hold_id=hid WHERE id=p_order;
 INSERT INTO hotels_stage42_bank_private.transfers(order_id,partner_id,hold_id,gross,amount,bank_snapshot,accepted_by,accepted_at,deadline)
 VALUES(p_order,p_partner,hid,(j->>'gross')::numeric,amount,bank,auth.uid(),at_time,deadline);
 UPDATE public.partner_service_fulfillments SET status='awaiting_payment',accepted_at=at_time,accepted_by=auth.uid()
 WHERE id=f.id AND status='pending_acceptance';
 IF NOT FOUND THEN RAISE EXCEPTION 'stage42_bank_fulfillment_transition'; END IF;
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
 RETURN hotels_stage42_bank_private.safe_status(p_order,false);
END $f$;
CREATE FUNCTION public.hotel_v2_partner_verify_bank_payment_stage42(p_order_id uuid,p_partner_id uuid,p_amount numeric,p_bank_reference text,p_reviewed boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; t hotels_stage42_bank_private.transfers%rowtype; f public.partner_service_fulfillments%rowtype; ref_hash text; observed timestamptz:=clock_timestamp();
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RAISE EXCEPTION 'stage42_bank_global_gate'; END IF;
 PERFORM hotels_stage42_bank_private.require_partner(p_partner_id);
 IF p_reviewed IS DISTINCT FROM true OR p_amount IS NULL OR p_amount<>round(p_amount,2)
 OR length(btrim(coalesce(p_bank_reference,''))) NOT BETWEEN 3 AND 160 OR p_bank_reference ~ '[[:cntrl:]]'
 THEN RAISE EXCEPTION USING errcode='22023',message='stage42_bank_actual_receipt_required'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_order_id AND mode='A' FOR UPDATE;
 SELECT * INTO STRICT t FROM hotels_stage42_bank_private.transfers WHERE order_id=p_order_id AND partner_id=p_partner_id FOR UPDATE;
 ref_hash:=hotels_public_booking_114494_private.digest(jsonb_build_object('partner',p_partner_id,'reference',lower(btrim(p_bank_reference))));
 IF t.state='confirmed' THEN
  IF t.receipt_hash IS DISTINCT FROM ref_hash OR t.amount IS DISTINCT FROM p_amount THEN RAISE EXCEPTION 'stage42_bank_replay_conflict'; END IF;
  RETURN hotels_stage42_bank_private.safe_status(p_order_id,false);
 END IF;
 IF t.state<>'awaiting_payment' OR t.amount IS DISTINCT FROM p_amount OR t.deadline<=clock_timestamp()
 OR o.status<>'request_pending' OR o.hold_id IS DISTINCT FROM t.hold_id OR o.paid_at IS NOT NULL
 OR NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds WHERE id=t.hold_id AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND status='active' AND expires_at>clock_timestamp())
 THEN RAISE EXCEPTION USING errcode='PT409',message='stage42_bank_expired_or_amount_mismatch'; END IF;
 SELECT * INTO STRICT f FROM public.partner_service_fulfillments WHERE resource_type='hotels' AND booking_id=o.booking_id FOR UPDATE;
 IF f.partner_id IS DISTINCT FROM p_partner_id OR f.resource_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR f.status IS DISTINCT FROM 'awaiting_payment'
 OR f.contact_revealed_at IS NOT NULL THEN RAISE EXCEPTION 'stage42_bank_fulfillment_scope'; END IF;
 -- Human attestation of actual funds in the Partner bank account; no synthetic Stripe paid_at.
 UPDATE hotels_stage42_bank_private.transfers SET state='confirmed',receipt_hash=ref_hash,verified_by=auth.uid(),verified_at=observed WHERE order_id=p_order_id;
 UPDATE public.hotel_bookings SET deposit_paid_at=observed,deposit_amount=t.amount,deposit_currency='EUR'
 WHERE id=o.booking_id AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND status='pending';
 IF NOT FOUND THEN RAISE EXCEPTION 'stage42_bank_booking_scope'; END IF;
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology,
 public.hotel_booking_room_allocations_admin_d_topology, public.hotel_inventory_commitments_admin_d_allocation_topology DEFERRED;
 PERFORM hotels_public_booking_114494_private.confirm_core(p_order_id);
 UPDATE public.partner_service_fulfillments SET status='accepted',contact_revealed_at=observed WHERE id=f.id AND status='awaiting_payment';
 IF NOT FOUND THEN RAISE EXCEPTION 'stage42_bank_contact_transition'; END IF;
 RETURN hotels_stage42_bank_private.safe_status(p_order_id,false);
END $f$;
CREATE FUNCTION hotels_stage42_bank_private.expire(p_order_id uuid) RETURNS boolean LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; t hotels_stage42_bank_private.transfers%rowtype;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_order_id AND mode='A' FOR UPDATE;
 SELECT * INTO STRICT t FROM hotels_stage42_bank_private.transfers WHERE order_id=p_order_id FOR UPDATE;
 IF t.state='expired' THEN RETURN true; END IF;
 IF t.state<>'awaiting_payment' OR t.deadline>clock_timestamp() OR o.status<>'request_pending' OR o.hold_id IS DISTINCT FROM t.hold_id
 OR o.paid_at IS NOT NULL THEN RETURN false; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds WHERE id=t.hold_id AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND status='active') THEN RAISE EXCEPTION 'stage42_bank_hold_scope'; END IF;
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
 PERFORM hotels_public_booking_114494_private.release_hold(t.hold_id,'expired');
 UPDATE hotels_stage42_bank_private.transfers SET state='expired' WHERE order_id=p_order_id;
 UPDATE hotels_public_booking_114494_private.orders SET status='expired' WHERE id=p_order_id;
 UPDATE public.hotel_bookings SET status='cancelled',cancelled_at=clock_timestamp() WHERE id=o.booking_id AND status='pending' AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid;
 IF NOT FOUND THEN RAISE EXCEPTION 'stage42_bank_expiry_booking'; END IF;
 UPDATE public.partner_service_fulfillments SET status='expired' WHERE resource_type='hotels' AND booking_id=o.booking_id
 AND resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND partner_id=t.partner_id AND status='awaiting_payment' AND contact_revealed_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'stage42_bank_expiry_fulfillment'; END IF;
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
 RETURN true;
END $f$;
CREATE FUNCTION public.hotel_v2_service_expire_bank_payments_stage42(p_limit integer DEFAULT 20) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_id uuid; n integer:=0;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'stage42_bank_expiry_limit'; END IF;
 FOR v_id IN SELECT order_id FROM hotels_stage42_bank_private.transfers WHERE state='awaiting_payment' AND deadline<=clock_timestamp() ORDER BY deadline LIMIT p_limit LOOP
 IF hotels_stage42_bank_private.expire(v_id) THEN n:=n+1; END IF;
 END LOOP;
 RETURN n;
END $f$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotels_stage42_bank_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.hotel_v2_admin_review_bank_payment_stage42(integer,boolean),public.hotel_v2_partner_verify_bank_payment_stage42(uuid,uuid,numeric,text,boolean),public.hotel_v2_service_expire_bank_payments_stage42(integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_admin_review_bank_payment_stage42(integer,boolean),public.hotel_v2_partner_verify_bank_payment_stage42(uuid,uuid,numeric,text,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_expire_bank_payments_stage42(integer) TO service_role;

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
 RETURN hotels_stage42_bank_private.safe_status(p_order_id,true);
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

CREATE OR REPLACE FUNCTION public.hotel_v2_public_request_capability_114497()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE
  v_enabled boolean;
BEGIN
  PERFORM hotels_public_booking_114494_private.require_safety();
  SELECT request_mode_enabled INTO v_enabled
  FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton;
  RETURN jsonb_build_object(
    'contract_version','hotels_v2_public_request_only_capability_114497_v1',
    'hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
    'can_submit',coalesce(v_enabled,false) AND hotels_stage42_bank_private.ready()
      AND hotels_public_booking_114494_private.public_booking_state() IS FALSE
  );
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_create_request_quote_114497(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE
  v_quote jsonb;
  v_candidate jsonb;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  IF hotels_stage42_bank_private.ready() IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='stage42_bank_not_ready'; END IF;
  v_candidate:=hotels_public_booking_114494_private.quote_core(p_request);
  IF v_candidate->>'mode' IS DISTINCT FROM 'A'
    OR v_candidate->'due_now' IS DISTINCT FROM '0'::jsonb
    OR v_candidate->'available' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_required';
  END IF;
  v_quote:=hotels_public_booking_114494_private.issue_quote(p_request);
  IF v_quote#>>'{quote,mode}' IS DISTINCT FROM 'A'
    OR v_quote#>'{quote,due_now}' IS DISTINCT FROM '0'::jsonb
    OR v_quote#>'{quote,available}' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_changed';
  END IF;
  RETURN v_quote;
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
  IF hotels_stage42_bank_private.ready() IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='stage42_bank_not_ready'; END IF;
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
    OR v_result->>'status' NOT IN ('request_pending','confirmed','declined')
    OR v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_changed';
  END IF;
  INSERT INTO hotels_public_booking_114497_private.request_orders(order_id)
    VALUES(p_quote_id) ON CONFLICT(order_id) DO NOTHING;
  RETURN hotels_stage42_bank_private.safe_status(p_quote_id,true);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_partner_pending_requests_114497(p_partner_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE
  v_rows jsonb;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  IF auth.uid() IS NULL OR p_partner_id IS NULL THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_partner_access_denied';
  END IF;
  PERFORM public.hotel_v2_h3_2a_require_partner_membership(p_partner_id);
  IF NOT EXISTS (
    SELECT 1 FROM public.partner_resources r
    JOIN public.hotel_partner_hotel_permissions p ON p.assignment_id=r.id
    WHERE r.id='a082c085-a6ea-46fd-8548-c8d9c6ee2c34'::uuid
      AND r.partner_id=p_partner_id AND p.partner_id=p_partner_id
      AND r.resource_type='hotels'
      AND r.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
      AND p.hotel_id=r.resource_id
      AND p.has_mutation_capability AND p.process_bookings
  ) THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_partner_access_denied';
  END IF;
  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'order_id',t.order_id,
      'booking_id',t.booking_id,
      'arrival_date',t.arrival_date,
      'departure_date',t.departure_date,
      'customer_name',NULL::text,
      'customer_email',NULL::text,
      'total_price',t.total_price,
      'currency','EUR',
      'status',t.stage_status,
      'bank_payment',t.bank_payment,
      'room_allocation',t.room_allocation
    ) ORDER BY t.arrival_date,t.order_id
  ),'[]'::jsonb)
  INTO v_rows FROM (
    SELECT o.id AS order_id,b.id AS booking_id,
      b.arrival_date,b.departure_date,b.total_price,
      q.authority->'allocation' AS room_allocation,
 CASE WHEN t.order_id IS NULL THEN 'request_pending' WHEN t.deadline<=clock_timestamp() THEN 'expired' ELSE t.state END AS stage_status,
 CASE WHEN t.order_id IS NOT NULL THEN jsonb_build_object('amount',t.amount,'remaining',t.gross-t.amount,'currency','EUR','deadline',t.deadline) END AS bank_payment
    FROM hotels_public_booking_114494_private.orders o
    JOIN hotels_public_booking_114497_private.request_orders s ON s.order_id=o.id
    JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
    JOIN public.hotel_bookings b ON b.id=o.booking_id
 LEFT JOIN hotels_stage42_bank_private.transfers t ON t.order_id=o.id
    WHERE o.mode='A' AND o.status='request_pending'
      AND b.status='pending'
      AND b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
      AND q.authority->>'partner_id'=p_partner_id::text
    ORDER BY b.arrival_date,o.id
    LIMIT 100
  ) t;
  RETURN jsonb_build_object(
    'contract_version','hotels_v2_partner_pending_requests_114497_v1',
    'hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
    'partner_id',p_partner_id,
    'requests',v_rows
  );
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_partner_accept_request_114497(p_order_id uuid, p_partner_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
BEGIN
 RETURN hotels_stage42_bank_private.accept(p_order_id,p_partner_id);
END $function$;
DO $post$ BEGIN
 IF hotels_stage42_bank_private.ready() IS DISTINCT FROM false OR public.hotel_v2_public_request_capability_114497()->'can_submit' IS DISTINCT FROM 'false'::jsonb OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage42_bank_postcondition'; END IF;
END $post$;
