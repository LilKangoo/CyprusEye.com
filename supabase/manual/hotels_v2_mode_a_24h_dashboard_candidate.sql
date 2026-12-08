BEGIN;
DO $guard$
BEGIN
 IF position('created:=clock_timestamp();deadline:=created+interval ''15 minutes'';' in pg_get_functiondef('hotels_stage42_request_fee_private.accept(uuid,uuid)'::regprocedure))=0
 AND position('created:=clock_timestamp();deadline:=created+interval ''24 hours'';' in pg_get_functiondef('hotels_stage42_request_fee_private.accept(uuid,uuid)'::regprocedure))=0 THEN
  RAISE EXCEPTION 'Unexpected Mode A accept definition';
 END IF;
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
 created:=clock_timestamp();deadline:=created+interval '24 hours';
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
CREATE OR REPLACE FUNCTION public.hotel_v2_admin_dashboard_status_stage42(p_booking_ids uuid[])
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_dashboard_admin_required';
 END IF;
 IF p_booking_ids IS NULL OR cardinality(p_booking_ids)>200 THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_dashboard_invalid_scope';
 END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('booking_id',o.booking_id,'mode',o.mode,'status',o.status,'payment_deadline',h.expires_at) ORDER BY o.booking_id),'[]'::jsonb)
 FROM hotels_public_booking_114494_private.orders o LEFT JOIN public.hotel_inventory_holds h ON h.id=o.hold_id
 WHERE o.booking_id=ANY(p_booking_ids));
END $function$;
REVOKE ALL ON FUNCTION public.hotel_v2_admin_dashboard_status_stage42(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hotel_v2_admin_dashboard_status_stage42(uuid[]) TO authenticated;
COMMIT;
