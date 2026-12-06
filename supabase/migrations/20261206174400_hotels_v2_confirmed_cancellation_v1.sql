-- Stage38 certified source SHA256: 230de573b3219461c7399b8ef47ee224b3a9a92750e223755b2fb67402c1de7a
DO $stage38_owner$ BEGIN IF session_user <> 'postgres' OR current_user <> 'postgres' OR current_database() <> 'postgres' OR current_setting('transaction_isolation') <> 'read committed' OR current_setting('transaction_read_only') <> 'off' THEN RAISE EXCEPTION 'stage38_owner_or_transaction_mismatch'; END IF; END $stage38_owner$;
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE NOWAIT;
DO $stage38_history$ BEGIN IF (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449600' AND name='hotels_v2_partner_ical_direct_self_service') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449700' AND name='hotels_v2_public_request_only_partner_accept') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174358' AND name='hotels_v2_paid_release_v1') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174359' AND name='hotels_v2_paid_queue_live_v2') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174400') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174402') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174403') <> 0 OR
 hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false OR
 hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage38_history_or_original_gate_mismatch'; END IF; END $stage38_history$;
-- DRAFT ONLY. Install only in the isolated synthetic rehearsal.
-- Cancel a future, confirmed native 7 Kamares stay. Financial settlement is a
-- separate, mandatory human review; no refund/transfer/payment job is created.
SET LOCAL statement_timeout='60s';
SET LOCAL lock_timeout='5s';
DO $pre$
BEGIN
 IF to_regnamespace('hotels_public_booking_114497_private') IS NULL
 OR to_regnamespace('hotels_paid_release_v1_private') IS NULL
 OR to_regprocedure('public.hotel_v2_service_claim_paid_job_v2()') IS NULL
 OR hotels_paid_release_v1_private.enabled() IS DISTINCT FROM false
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 THEN RAISE EXCEPTION 'hotel_cancel_v1_preflight'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $pre$;
CREATE SCHEMA hotels_cancel_v1_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_cancel_v1_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE hotels_cancel_v1_private.gate(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),enabled boolean NOT NULL DEFAULT false);
INSERT INTO hotels_cancel_v1_private.gate(singleton) VALUES(true);
CREATE TABLE hotels_cancel_v1_private.receipts(
 order_id uuid PRIMARY KEY REFERENCES hotels_public_booking_114494_private.orders(id),
 booking_id uuid NOT NULL UNIQUE,
 actor_id uuid NOT NULL,
 reason text NOT NULL CHECK(reason IN('customer_request','property_request','operational_issue')),
 reviewed_fingerprint text NOT NULL CHECK(reviewed_fingerprint ~ '^[0-9a-f]{64}$'),
 released_allocations integer NOT NULL CHECK(released_allocations>0),
 released_nights integer NOT NULL CHECK(released_nights>0),
 finance_status text NOT NULL DEFAULT 'review_required' CHECK(finance_status='review_required'),
 contact_status text NOT NULL DEFAULT 'review_required' CHECK(contact_status='review_required'),
 cancelled_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE hotels_cancel_v1_private.gate ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_cancel_v1_private.gate FORCE ROW LEVEL SECURITY;
ALTER TABLE hotels_cancel_v1_private.receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_cancel_v1_private.receipts FORCE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA hotels_cancel_v1_private FROM PUBLIC,anon,authenticated,service_role;
-- Do not remove any predecessor states. No historical booking is updated here.
DO $constraint$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='hotels_public_booking_114494_private.orders'::regclass AND conname='orders_status_check' AND contype='c' AND pg_get_constraintdef(oid) LIKE '%declined%' AND pg_get_constraintdef(oid) NOT LIKE '%cancelled%') THEN
 RAISE EXCEPTION 'hotel_cancel_v1_status_predecessor'; END IF;
END $constraint$;
ALTER TABLE hotels_public_booking_114494_private.orders DROP CONSTRAINT orders_status_check,
 ADD CONSTRAINT orders_status_check CHECK(status IN('request_pending','payment_pending','confirmed','payment_failed','expired','compensation_required','compensated','cancelled') OR (mode='A' AND status='declined'));
CREATE FUNCTION hotels_cancel_v1_private.require_admin() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotel_cancel_v1_admin_required'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $f$;
-- Resolve the exact native order from either its public order reference or its
-- booking UUID. No contact data, Stripe IDs or lookup token is returned.
CREATE FUNCTION hotels_cancel_v1_private.resolve_order(p_reference uuid) RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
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
 OR (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes x WHERE x.quote_id=o.id)));
 RETURN v_id;
EXCEPTION WHEN no_data_found OR too_many_rows THEN
 RAISE EXCEPTION USING errcode='42501',message='hotel_cancel_v1_scope_denied';
END $f$;
CREATE FUNCTION hotels_cancel_v1_private.snapshot(p_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
 q hotels_public_booking_114494_private.quotes%rowtype; b public.hotel_bookings%rowtype;
 r hotels_cancel_v1_private.receipts%rowtype; a jsonb; alloc jsonb; nights jsonb; fulf jsonb; jobs jsonb;
 enabled boolean; blockers text[]:=ARRAY[]::text[]; expected_nights integer; fingerprint text; mail_state text;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_id;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=p_id;
 SELECT * INTO STRICT b FROM public.hotel_bookings WHERE id=o.booking_id;
 a:=q.authority;
 SELECT g.enabled INTO STRICT enabled FROM hotels_cancel_v1_private.gate g WHERE singleton;
 SELECT * INTO r FROM hotels_cancel_v1_private.receipts WHERE order_id=o.id;
 IF FOUND THEN
  IF o.status<>'cancelled' OR b.status IS DISTINCT FROM 'cancelled' THEN RAISE EXCEPTION 'hotel_cancel_v1_receipt_drift'; END IF;
  RETURN jsonb_build_object('contract_version','hotel_cancel_v1','hotel_id',b.hotel_id,'order_id',o.id,'booking_id',b.id,'mode',o.mode,'status','cancelled',
   'arrival_date',b.arrival_date,'departure_date',b.departure_date,'gross',(a->>'gross')::numeric,'original_online_due',(a->>'due_now')::numeric,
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
 'arrival_date',b.arrival_date,'departure_date',b.departure_date,'gross',(a->>'gross')::numeric,'original_online_due',(a->>'due_now')::numeric,'currency','EUR',
 'can_cancel',cardinality(blockers)=0,'fingerprint',fingerprint,'blockers',to_jsonb(blockers),'allocations',jsonb_array_length(alloc),'room_nights',jsonb_array_length(nights),
 'finance_status','review_required','contact_status','review_required');
END $f$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotels_cancel_v1_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.hotel_v2_admin_preview_cancellation_v1(p_reference uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 PERFORM hotels_cancel_v1_private.require_admin();
 RETURN hotels_cancel_v1_private.snapshot(hotels_cancel_v1_private.resolve_order(p_reference));
END $f$;
CREATE FUNCTION public.hotel_v2_admin_cancel_confirmed_v1(p_order_id uuid,p_fingerprint text,p_reason text,p_reviewed boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_id uuid; o hotels_public_booking_114494_private.orders%rowtype; q hotels_public_booking_114494_private.quotes%rowtype;
 snap jsonb; r hotels_cancel_v1_private.receipts%rowtype; v_nights integer; v_alloc integer; v_now timestamptz; enabled boolean;
BEGIN
 PERFORM hotels_cancel_v1_private.require_admin();
 IF p_reviewed IS DISTINCT FROM true OR p_fingerprint IS NULL OR p_fingerprint !~ '^[0-9a-f]{64}$'
 OR p_reason IS NULL OR p_reason NOT IN('customer_request','property_request','operational_issue') THEN RAISE EXCEPTION USING errcode='22023',message='hotel_cancel_v1_review_required'; END IF;
 v_id:=hotels_cancel_v1_private.resolve_order(p_order_id);
 IF v_id IS DISTINCT FROM p_order_id THEN RAISE EXCEPTION USING errcode='42501',message='hotel_cancel_v1_exact_order_required'; END IF;
 SELECT g.enabled INTO STRICT enabled FROM hotels_cancel_v1_private.gate g WHERE singleton FOR SHARE;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=v_id FOR UPDATE;
 SELECT * INTO r FROM hotels_cancel_v1_private.receipts WHERE order_id=v_id;
 IF FOUND THEN
  IF r.reviewed_fingerprint IS DISTINCT FROM p_fingerprint OR r.reason IS DISTINCT FROM p_reason THEN RAISE EXCEPTION USING errcode='PT409',message='hotel_cancel_v1_replay_conflict'; END IF;
  RETURN hotels_cancel_v1_private.snapshot(v_id);
 END IF;
 IF NOT enabled THEN RAISE EXCEPTION USING errcode='42501',message='hotel_cancel_v1_disabled'; END IF;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=v_id;
 PERFORM hotels_public_booking_114494_private.lock_inventory(q.authority->'allocation',(q.authority->>'arrival_date')::date,(q.authority->>'departure_date')::date);
 PERFORM 1 FROM public.hotel_bookings b WHERE b.id=o.booking_id FOR UPDATE;
 PERFORM 1 FROM public.hotel_booking_room_allocations a WHERE a.booking_id=o.booking_id ORDER BY a.id FOR UPDATE;
 PERFORM 1 FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations a ON a.id=c.booking_allocation_id WHERE a.booking_id=o.booking_id ORDER BY c.id FOR UPDATE OF c;
 PERFORM 1 FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.booking_id=o.booking_id ORDER BY f.id FOR UPDATE;
 PERFORM 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=v_id ORDER BY j.id FOR UPDATE;
 PERFORM 1 FROM hotels_public_booking_114497_private.decision_delivery d WHERE d.order_id=v_id FOR UPDATE;
 snap:=hotels_cancel_v1_private.snapshot(v_id);
 IF snap->'can_cancel' IS DISTINCT FROM 'true'::jsonb OR snap->>'fingerprint' IS DISTINCT FROM p_fingerprint THEN RAISE EXCEPTION USING errcode='PT409',message='hotel_cancel_v1_review_changed'; END IF;
 v_now:=clock_timestamp();
 SET CONSTRAINTS public.hotel_booking_room_allocations_admin_d_topology, public.hotel_inventory_commitments_admin_d_allocation_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
 UPDATE public.hotel_inventory_commitments c SET status='released',version=c.version+1,updated_at=greatest(v_now,c.updated_at+interval '1 microsecond')
 FROM public.hotel_booking_room_allocations a WHERE c.booking_allocation_id=a.id AND a.booking_id=o.booking_id AND a.status='active' AND c.status='active';
 GET DIAGNOSTICS v_nights=ROW_COUNT;
 UPDATE public.hotel_booking_room_allocations a SET status='released',released_at=v_now,release_reason='Admin cancellation: '||p_reason,version=a.version+1,updated_at=greatest(v_now,a.updated_at+interval '1 microsecond') WHERE a.booking_id=o.booking_id AND a.status='active';
 GET DIAGNOSTICS v_alloc=ROW_COUNT;
 IF v_nights<>(snap->>'room_nights')::integer OR v_alloc<>(snap->>'allocations')::integer THEN RAISE EXCEPTION 'hotel_cancel_v1_release_count'; END IF;
 UPDATE public.hotel_bookings b SET status='cancelled',cancelled_at=v_now WHERE b.id=o.booking_id AND b.status='confirmed';
 IF NOT FOUND THEN RAISE EXCEPTION 'hotel_cancel_v1_booking_transition'; END IF;
 UPDATE public.partner_service_fulfillments f SET status='closed' WHERE f.resource_type='hotels' AND f.booking_id=o.booking_id AND f.status IN('pending_acceptance','awaiting_payment','accepted');
 IF NOT FOUND THEN RAISE EXCEPTION 'hotel_cancel_v1_fulfillment_transition'; END IF;
 UPDATE hotels_public_booking_114494_private.orders SET status='cancelled',checkout_url=NULL WHERE id=v_id AND status='confirmed';
 IF NOT FOUND THEN RAISE EXCEPTION 'hotel_cancel_v1_order_transition'; END IF;
 INSERT INTO hotels_cancel_v1_private.receipts(order_id,booking_id,actor_id,reason,reviewed_fingerprint,released_allocations,released_nights,cancelled_at)
 VALUES(v_id,o.booking_id,auth.uid(),p_reason,p_fingerprint,v_alloc,v_nights,v_now);
 SET CONSTRAINTS public.hotel_booking_room_allocations_admin_d_topology,public.hotel_inventory_commitments_admin_d_allocation_topology,public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
 IF EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations a WHERE a.booking_id=o.booking_id AND a.status='active') OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations a ON a.id=c.booking_allocation_id WHERE a.booking_id=o.booking_id AND c.status='active') THEN RAISE EXCEPTION 'hotel_cancel_v1_active_inventory_remaining'; END IF;
 RETURN hotels_cancel_v1_private.snapshot(v_id);
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_admin_preview_cancellation_v1(uuid),public.hotel_v2_admin_cancel_confirmed_v1(uuid,text,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_admin_preview_cancellation_v1(uuid),public.hotel_v2_admin_cancel_confirmed_v1(uuid,text,text,boolean) TO authenticated;
DO $post$
BEGIN
 IF EXISTS(SELECT 1 FROM hotels_cancel_v1_private.gate WHERE enabled) OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false OR hotels_paid_release_v1_private.enabled() IS DISTINCT FROM false OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'hotel_cancel_v1_postcondition'; END IF;
END $post$;
