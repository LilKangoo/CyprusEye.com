-- Hotels V2: transactionally queue admin notices for native Mode A acceptance and verified settlement.
BEGIN;
SET LOCAL lock_timeout='3s';
DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_not_exact'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_stage42_request_fee_private.accept(uuid,uuid)'::regprocedure) IS DISTINCT FROM '4befa8e354320819161aadc045d10ba5' THEN RAISE EXCEPTION 'stage42_accept_predecessor_changed'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_stage34_reconcile_private.sync_paid_status()'::regprocedure) IS DISTINCT FROM '7d21932caab9a926fa80ff8c195f8e2d' THEN RAISE EXCEPTION 'stage42_reconcile_predecessor_changed'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION hotels_stage42_request_fee_private.accept(p_order uuid, p_partner uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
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
 -- Admin-only alert; no partner recipient or contact data in this payload.
 INSERT INTO public.admin_notification_jobs(category,event,record_id,table_name,payload,dedupe_key)
 VALUES('hotels','partner_accepted',o.booking_id::text,'hotel_bookings',
 jsonb_build_object('category','hotels','event','partner_accepted','record_id',o.booking_id::text,'table','hotel_bookings','fulfillment_id',f.id::text,'note','Hotel V2 request accepted; awaiting reservation fee.'),
 'hotels_partner_accepted:'||o.booking_id::text||':'||f.id::text)
 ON CONFLICT(dedupe_key) DO NOTHING;
 SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
 RETURN hotels_stage42_request_fee_private.status(p_order);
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
  IF NEW.mode='A' THEN
   INSERT INTO public.admin_notification_jobs(category,event,record_id,table_name,payload,dedupe_key)
   VALUES('hotels','deposit_paid',NEW.booking_id::text,'hotel_bookings',
   jsonb_build_object('category','hotels','event','deposit_paid','record_id',NEW.booking_id::text,'table','hotel_bookings','fulfillment_id',v_f.id::text,'note','Hotel V2 reservation fee paid; stay confirmed.'),
   'hotels_v2_stage42_fee_paid:'||NEW.id::text)
   ON CONFLICT(dedupe_key) DO NOTHING;
  END IF;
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
DO $guard$ BEGIN IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_after_change_not_exact'; END IF; END $guard$;
COMMIT;
