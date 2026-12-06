-- Stage38 certified source SHA256: 691d6be360f921363dc3348fb4b19fe4ab0222f4ae6f375ebe61fd8f8c954e5d
DO $stage38_owner$ BEGIN IF session_user <> 'postgres' OR current_user <> 'postgres' OR current_database() <> 'postgres' OR current_setting('transaction_isolation') <> 'read committed' OR current_setting('transaction_read_only') <> 'off' THEN RAISE EXCEPTION 'stage38_owner_or_transaction_mismatch'; END IF; END $stage38_owner$;
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE NOWAIT;
DO $stage38_history$ BEGIN IF (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449600' AND name='hotels_v2_partner_ical_direct_self_service') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449700' AND name='hotels_v2_public_request_only_partner_accept') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174358' AND name='hotels_v2_paid_release_v1') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174359' AND name='hotels_v2_paid_queue_live_v2') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174400' AND name='hotels_v2_confirmed_cancellation_v1') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174402') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174403') <> 0 OR
 hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false OR
 hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage38_history_or_original_gate_mismatch'; END IF; END $stage38_history$;
-- Candidate only: status messages for pilot native paid stays and cancellations.
-- No refund/transfer control, no mail sent by this SQL and no historical backfill.
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $f$ BEGIN
 IF to_regnamespace('hotels_cancel_v1_private') IS NULL OR to_regnamespace('hotels_paid_release_v1_private') IS NULL
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR hotels_paid_release_v1_private.enabled() IS DISTINCT FROM false
 OR EXISTS(SELECT 1 FROM hotels_cancel_v1_private.gate WHERE enabled)
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_mode_gate WHERE request_mode_enabled)
 THEN RAISE EXCEPTION 'hotel_notice_v1_preflight'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $f$;
CREATE SCHEMA hotels_stay_notice_v1_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_stay_notice_v1_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE hotels_stay_notice_v1_private.delivery(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 order_id uuid NOT NULL REFERENCES hotels_public_booking_114494_private.orders(id),
 decision text NOT NULL CHECK(decision IN('confirmed','cancelled')),
 audience text NOT NULL CHECK(audience IN('guest','partner')),
 state text NOT NULL DEFAULT 'queued' CHECK(state IN('queued','sending','sent','uncertain','superseded')),
 attempt_id uuid, attempted_at timestamptz, sent_at timestamptz,
 UNIQUE(order_id,decision,audience),
 CHECK((state IN('queued','superseded') AND attempt_id IS NULL AND attempted_at IS NULL AND sent_at IS NULL)
 OR (state IN('sending','uncertain') AND attempt_id IS NOT NULL AND attempted_at IS NOT NULL AND sent_at IS NULL)
 OR (state='sent' AND attempt_id IS NOT NULL AND attempted_at IS NOT NULL AND sent_at IS NOT NULL))
);
ALTER TABLE hotels_stay_notice_v1_private.delivery ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_stay_notice_v1_private.delivery FORCE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_stay_notice_v1_private.delivery FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION hotels_stay_notice_v1_private.enqueue_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_audience text; v_id uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.quotes q
 JOIN public.hotel_bookings b ON b.id=NEW.booking_id
 WHERE q.id=NEW.id AND q.authority->>'hotel_id'='9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 AND b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND b.status=NEW.status
 AND q.authority->>'mode'=NEW.mode
 AND ((NEW.mode='A' AND EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders x WHERE x.order_id=NEW.id))
 OR (NEW.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes x WHERE x.quote_id=NEW.id)))) THEN RETURN NEW; END IF;
 IF NEW.status='confirmed' AND (OLD.status<>'payment_pending' OR NEW.mode NOT IN('B','C') OR NEW.paid_at IS NULL) THEN RETURN NEW; END IF;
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
END $f$;
REVOKE ALL ON FUNCTION hotels_stay_notice_v1_private.enqueue_status() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER hotels_stay_notice_v1_enqueue AFTER UPDATE OF status ON hotels_public_booking_114494_private.orders
FOR EACH ROW WHEN(OLD.status IS DISTINCT FROM NEW.status AND NEW.status IN('confirmed','cancelled'))
EXECUTE FUNCTION hotels_stay_notice_v1_private.enqueue_status();
CREATE FUNCTION public.hotel_v2_service_claim_stay_notice_v1(p_delivery_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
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
 OR (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes x WHERE x.quote_id=o.id)))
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
END $f$;
CREATE FUNCTION public.hotel_v2_service_finish_stay_notice_v1(p_delivery_id uuid,p_attempt_id uuid,p_sent boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 IF p_attempt_id IS NULL OR p_sent IS NULL THEN RETURN false; END IF;
 UPDATE hotels_stay_notice_v1_private.delivery SET state=CASE WHEN p_sent THEN 'sent' ELSE 'uncertain' END,
 sent_at=CASE WHEN p_sent THEN clock_timestamp() ELSE NULL END WHERE id=p_delivery_id AND attempt_id=p_attempt_id AND state='sending';
 RETURN FOUND;
END $f$;
-- Suppress stale 'please accept' email for paid bookings, whose confirmation is automatic.
CREATE FUNCTION public.hotel_v2_service_skip_paid_pending_notice_v1(p_fulfillment_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 RETURN EXISTS(SELECT 1 FROM public.partner_service_fulfillments f JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=f.booking_id
 JOIN hotels_paid_release_v1_private.quotes m ON m.quote_id=o.id JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 WHERE f.id=p_fulfillment_id AND f.resource_type='hotels' AND f.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 AND q.authority->>'hotel_id'=f.resource_id::text AND o.mode IN('B','C'));
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_claim_stay_notice_v1(uuid),public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean),public.hotel_v2_service_skip_paid_pending_notice_v1(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_claim_stay_notice_v1(uuid),public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean),public.hotel_v2_service_skip_paid_pending_notice_v1(uuid) TO service_role;
