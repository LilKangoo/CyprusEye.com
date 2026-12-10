-- Additive admin order actions. Preserve all original order, quote, payment and notice receipts.
BEGIN;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='30s';
CREATE SCHEMA hotels_v2_admin_order_private;
REVOKE ALL ON SCHEMA hotels_v2_admin_order_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE hotels_v2_admin_order_private.archives(
 booking_id uuid PRIMARY KEY, order_id uuid NOT NULL UNIQUE, actor_id uuid NOT NULL,
 archived_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE hotels_v2_admin_order_private.reminders(
 id uuid PRIMARY KEY, order_id uuid NOT NULL, actor_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 state text NOT NULL DEFAULT 'queued' CHECK(state IN('queued','sending','sent','uncertain','superseded')),
 attempt_id uuid, attempted_at timestamptz, sent_at timestamptz,
 CHECK((state IN('queued','superseded') AND attempt_id IS NULL AND attempted_at IS NULL AND sent_at IS NULL)
 OR (state IN('sending','uncertain') AND attempt_id IS NOT NULL AND attempted_at IS NOT NULL AND sent_at IS NULL)
 OR (state='sent' AND attempt_id IS NOT NULL AND attempted_at IS NOT NULL AND sent_at IS NOT NULL))
);
CREATE INDEX ON hotels_v2_admin_order_private.reminders(order_id,created_at DESC);
ALTER TABLE hotels_v2_admin_order_private.archives ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_v2_admin_order_private.reminders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA hotels_v2_admin_order_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION hotels_v2_admin_order_private.require_admin() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotel_admin_order_denied';
 END IF;
 PERFORM hotels_v2_customer_account_private.verified_email();
END $fn$;

-- Current canonical unpaid Mode A fee snapshot. Only trusted worker receives checkout URL.
CREATE FUNCTION hotels_v2_admin_order_private.payment_snapshot(p_order_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
 b public.hotel_bookings%rowtype; a jsonb; expiry timestamptz; fee numeric; lang text;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_order_id;
 IF o.status<>'payment_pending' OR o.mode<>'A' OR o.paid_at IS NOT NULL OR o.payment_id IS NOT NULL OR o.account_id IS NOT NULL OR o.transfer_id IS NOT NULL
 OR o.session_id IS NULL OR o.session_id !~ '^cs_live_[A-Za-z0-9_]{1,200}$' OR o.checkout_url IS NULL OR NOT hotels_stage42_request_fee_private.managed(o.id) THEN RETURN NULL; END IF;
 SELECT h.expires_at INTO expiry FROM public.hotel_inventory_holds h WHERE h.id=o.hold_id AND h.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND h.status='active';
 IF expiry IS NULL OR expiry<=clock_timestamp() OR NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id AND j.kind='checkout' AND j.status='succeeded' AND j.provider_id=o.session_id) THEN RETURN NULL; END IF;
 SELECT authority INTO STRICT a FROM hotels_public_booking_114494_private.quotes WHERE id=o.id;
 SELECT * INTO STRICT b FROM public.hotel_bookings WHERE id=o.booking_id;
 fee:=(a->>'commission')::numeric*100;
 IF b.hotel_id<>'9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR b.status<>'pending' OR a->>'hotel_id' IS DISTINCT FROM b.hotel_id::text OR a->>'mode' IS DISTINCT FROM 'A' OR a->>'currency' IS DISTINCT FROM 'EUR'
 OR fee IS NULL OR fee<=0 OR fee>99999999 OR fee<>trunc(fee) OR b.customer_email IS NULL OR length(btrim(b.customer_email))>254 OR btrim(b.customer_email) !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}$'
 OR NOT EXISTS(SELECT 1 FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.booking_id=b.id AND f.resource_id=b.hotel_id AND f.partner_id::text=a->>'partner_id' AND f.status='awaiting_payment' AND f.contact_revealed_at IS NULL)
 THEN RETURN NULL; END IF;
 lang:=CASE to_jsonb(b)->>'lang' WHEN 'pl' THEN 'pl' WHEN 'he' THEN 'he' ELSE 'en' END;
 RETURN jsonb_build_object('order_id',o.id,'mode','A','decision','payment_required','audience','guest','email',btrim(b.customer_email),'lang',lang,
 'arrival_date',b.arrival_date,'departure_date',b.departure_date,'checkout_url',o.checkout_url,'payment_amount_minor',fee,'payment_expires_at',expiry);
END $fn$;

CREATE FUNCTION hotels_v2_admin_order_private.can_archive(p_order_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_order_id
 AND o.status IN('declined','expired','cancelled','compensated')
 AND (o.paid_at IS NULL OR o.status='compensated')
 AND NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds h WHERE h.id=o.hold_id AND h.status='active')
 AND NOT EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations a WHERE a.booking_id=o.booking_id AND a.released_at IS NULL)
 AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=o.id AND j.status IS DISTINCT FROM 'succeeded')
 AND NOT EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery d WHERE d.order_id=o.id AND d.state NOT IN('sent','superseded'))
 AND NOT EXISTS(SELECT 1 FROM hotels_v2_admin_order_private.reminders r WHERE r.order_id=o.id AND r.state NOT IN('sent','superseded')))
$fn$;

CREATE FUNCTION public.hotel_v2_admin_order_controls_v1(p_booking_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; q jsonb; snap jsonb; original text; recent record;
BEGIN
 PERFORM hotels_v2_admin_order_private.require_admin();
 PERFORM hotels_public_booking_114494_private.require_safety();
 SELECT * INTO o FROM hotels_public_booking_114494_private.orders WHERE booking_id=p_booking_id;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT authority INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=o.id;
 SELECT d.state INTO original FROM hotels_stay_notice_v1_private.delivery d WHERE d.order_id=o.id AND decision='payment_required' AND audience='guest';
 SELECT state,created_at,sent_at INTO recent FROM hotels_v2_admin_order_private.reminders WHERE order_id=o.id ORDER BY created_at DESC LIMIT 1;
 snap:=hotels_v2_admin_order_private.payment_snapshot(o.id);
 RETURN jsonb_build_object('booking_id',o.booking_id,'order_id',o.id,'status',o.status,'mode',o.mode,'gross',q->'gross','currency',q->>'currency',
 'fee_due',CASE WHEN snap IS NOT NULL THEN (snap->>'payment_amount_minor')::numeric/100 END,
 'due_to_partner',CASE WHEN snap IS NOT NULL THEN q->'partner_net' END,'payment_deadline',snap->'payment_expires_at',
 'original_notice_state',original,'reminder_state',recent.state,'reminder_sent_at',recent.sent_at,
 'can_remind',snap IS NOT NULL AND original='sent' AND NOT EXISTS(SELECT 1 FROM hotels_v2_admin_order_private.reminders r WHERE r.order_id=o.id AND (r.state IN('queued','sending','uncertain') OR r.created_at>clock_timestamp()-interval '1 minute')),
 'archived',EXISTS(SELECT 1 FROM hotels_v2_admin_order_private.archives WHERE booking_id=o.booking_id),'can_archive',hotels_v2_admin_order_private.can_archive(o.id));
END $fn$;

CREATE FUNCTION public.hotel_v2_admin_queue_payment_reminder_v1(p_booking_id uuid,p_request_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; old hotels_v2_admin_order_private.reminders%rowtype;
BEGIN
 PERFORM hotels_v2_admin_order_private.require_admin();
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'hotel_reminder_id_required'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE booking_id=p_booking_id FOR UPDATE;
 SELECT * INTO old FROM hotels_v2_admin_order_private.reminders WHERE id=p_request_id;
 IF FOUND THEN
  IF old.order_id<>o.id OR old.actor_id<>auth.uid() THEN RAISE EXCEPTION USING errcode='42501',message='hotel_reminder_scope'; END IF;
  RETURN jsonb_build_object('booking_id',p_booking_id,'reminder_id',old.id,'state',old.state);
 END IF;
 IF hotels_v2_admin_order_private.payment_snapshot(o.id) IS NULL
 OR NOT EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery d WHERE d.order_id=o.id AND d.decision='payment_required' AND d.audience='guest' AND d.state='sent')
 OR EXISTS(SELECT 1 FROM hotels_v2_admin_order_private.reminders r WHERE r.order_id=o.id AND (r.state IN('queued','sending','uncertain') OR r.created_at>clock_timestamp()-interval '1 minute'))
 OR EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery WHERE id=p_request_id)
 THEN RAISE EXCEPTION USING errcode='PT409',message='hotel_reminder_unavailable'; END IF;
 INSERT INTO hotels_v2_admin_order_private.reminders(id,order_id,actor_id) VALUES(p_request_id,o.id,auth.uid());
 INSERT INTO public.admin_notification_jobs(category,event,record_id,table_name,payload,dedupe_key)
 VALUES('hotels','hotel_stay_status_v1',p_request_id::text,'hotel_stay_notice_v1',
 jsonb_build_object('category','hotels','event','hotel_stay_status_v1','record_id',p_request_id::text,'table','hotel_stay_notice_v1'),'hotel_stay_status_v1:'||p_request_id::text);
 RETURN jsonb_build_object('booking_id',p_booking_id,'reminder_id',p_request_id,'state','queued');
END $fn$;

CREATE FUNCTION public.hotel_v2_service_claim_stay_or_reminder_v2(p_delivery_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
DECLARE r hotels_v2_admin_order_private.reminders%rowtype; oid uuid; snap jsonb; attempt uuid;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 IF EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery WHERE id=p_delivery_id) THEN
  RETURN public.hotel_v2_service_claim_stay_notice_v1(p_delivery_id);
 END IF;
 SELECT order_id INTO STRICT oid FROM hotels_v2_admin_order_private.reminders WHERE id=p_delivery_id;
 PERFORM 1 FROM hotels_public_booking_114494_private.orders WHERE id=oid FOR UPDATE;
 SELECT * INTO STRICT r FROM hotels_v2_admin_order_private.reminders WHERE id=p_delivery_id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.admin_notification_jobs j WHERE j.category='hotels' AND j.event='hotel_stay_status_v1' AND j.record_id=r.id::text AND j.table_name='hotel_stay_notice_v1' AND j.dedupe_key='hotel_stay_status_v1:'||r.id::text AND j.status='processing')
 THEN RAISE EXCEPTION USING errcode='42501',message='hotel_reminder_queue_required'; END IF;
 IF r.state IN('sent','superseded') THEN RETURN jsonb_build_object('state',r.state); END IF;
 IF r.state IN('sending','uncertain') THEN RETURN jsonb_build_object('state','review_required'); END IF;
 snap:=hotels_v2_admin_order_private.payment_snapshot(oid);
 IF snap IS NULL THEN
  UPDATE hotels_v2_admin_order_private.reminders SET state='superseded' WHERE id=r.id;
  RETURN jsonb_build_object('state','superseded');
 END IF;
 attempt:=gen_random_uuid();
 UPDATE hotels_v2_admin_order_private.reminders SET state='sending',attempt_id=attempt,attempted_at=clock_timestamp() WHERE id=r.id;
 RETURN snap||jsonb_build_object('state','claimed','delivery_id',r.id,'attempt_id',attempt);
END $fn$;

CREATE FUNCTION public.hotel_v2_service_finish_stay_or_reminder_v2(p_delivery_id uuid,p_attempt_id uuid,p_sent boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 IF EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery WHERE id=p_delivery_id) THEN
  RETURN public.hotel_v2_service_finish_stay_notice_v1(p_delivery_id,p_attempt_id,p_sent);
 END IF;
 IF p_attempt_id IS NULL OR p_sent IS NULL THEN RETURN false; END IF;
 UPDATE hotels_v2_admin_order_private.reminders SET state=CASE WHEN p_sent THEN 'sent' ELSE 'uncertain' END,
 sent_at=CASE WHEN p_sent THEN clock_timestamp() ELSE NULL END WHERE id=p_delivery_id AND attempt_id=p_attempt_id AND state='sending';
 RETURN FOUND;
END $fn$;

CREATE FUNCTION public.hotel_v2_admin_archive_order_v1(p_booking_id uuid,p_archived boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 PERFORM hotels_v2_admin_order_private.require_admin();
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF p_archived IS NULL THEN RAISE EXCEPTION 'hotel_archive_invalid'; END IF;
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE booking_id=p_booking_id FOR UPDATE;
 IF p_archived THEN
  IF NOT hotels_v2_admin_order_private.can_archive(o.id) THEN RAISE EXCEPTION USING errcode='PT409',message='hotel_archive_active_or_unsettled'; END IF;
  INSERT INTO hotels_v2_admin_order_private.archives(booking_id,order_id,actor_id) VALUES(o.booking_id,o.id,auth.uid()) ON CONFLICT(booking_id) DO NOTHING;
 ELSE DELETE FROM hotels_v2_admin_order_private.archives WHERE booking_id=o.booking_id AND order_id=o.id;
 END IF;
 RETURN jsonb_build_object('booking_id',o.booking_id,'order_id',o.id,'archived',p_archived);
END $fn$;

CREATE FUNCTION public.hotel_v2_admin_archived_booking_ids_v1(p_booking_ids uuid[]) RETURNS uuid[]
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $fn$
BEGIN
 PERFORM hotels_v2_admin_order_private.require_admin();
 IF p_booking_ids IS NULL OR cardinality(p_booking_ids)>200 THEN RAISE EXCEPTION 'hotel_archive_invalid_scope'; END IF;
 RETURN ARRAY(SELECT booking_id FROM hotels_v2_admin_order_private.archives WHERE booking_id=ANY(p_booking_ids) ORDER BY booking_id);
END $fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotels_v2_admin_order_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.hotel_v2_admin_order_controls_v1(uuid),public.hotel_v2_admin_queue_payment_reminder_v1(uuid,uuid),public.hotel_v2_admin_archive_order_v1(uuid,boolean),public.hotel_v2_admin_archived_booking_ids_v1(uuid[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_admin_order_controls_v1(uuid),public.hotel_v2_admin_queue_payment_reminder_v1(uuid,uuid),public.hotel_v2_admin_archive_order_v1(uuid,boolean),public.hotel_v2_admin_archived_booking_ids_v1(uuid[]) TO authenticated;
REVOKE ALL ON FUNCTION public.hotel_v2_service_claim_stay_or_reminder_v2(uuid),public.hotel_v2_service_finish_stay_or_reminder_v2(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_claim_stay_or_reminder_v2(uuid),public.hotel_v2_service_finish_stay_or_reminder_v2(uuid,uuid,boolean) TO service_role;
DO $gate$ BEGIN PERFORM hotels_public_booking_114494_private.require_safety(); END $gate$;
COMMIT;