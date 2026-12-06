-- Stage38 certified source SHA256: 80c490f9e6f62c205537ba1d5dd92308ad2284a2a9bc60252e7da1e488795a8f
DO $stage38_owner$ BEGIN IF session_user <> 'postgres' OR current_user <> 'postgres' OR current_database() <> 'postgres' OR current_setting('transaction_isolation') <> 'read committed' OR current_setting('transaction_read_only') <> 'off' THEN RAISE EXCEPTION 'stage38_owner_or_transaction_mismatch'; END IF; END $stage38_owner$;
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE NOWAIT;
DO $stage38_history$ BEGIN IF (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449600' AND name='hotels_v2_partner_ical_direct_self_service') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449700' AND name='hotels_v2_public_request_only_partner_accept') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174358') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174359') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174400') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174402') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174403') <> 0 OR
 hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false OR
 hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage38_history_or_original_gate_mismatch'; END IF; END $stage38_history$;
-- DRAFT ONLY: no automatic production migration. Install/rehearse in isolation.
-- Independent 7 Kamares paid release; never changes original 114494/114497 or global flag.
SET LOCAL statement_timeout='60s';
SET LOCAL lock_timeout='5s';
DO $pre$
BEGIN
 IF to_regnamespace('hotels_public_booking_114497_private') IS NULL
 OR to_regprocedure('public.hotel_v2_public_request_capability_114497()') IS NULL
 OR to_regprocedure('public.hotel_v2_service_legacy_request_access_114497(uuid,text)') IS NULL
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 THEN RAISE EXCEPTION 'hotels_paid_v1_preflight'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $pre$;
CREATE SCHEMA hotels_paid_release_v1_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_paid_release_v1_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE hotels_paid_release_v1_private.gate(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 hotel_id uuid NOT NULL CHECK(hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid),
 enabled boolean NOT NULL DEFAULT false
);
INSERT INTO hotels_paid_release_v1_private.gate(singleton,hotel_id) VALUES(true,'9b6d99a0-923a-4fbc-be54-c066e856e6ca');
CREATE TABLE hotels_paid_release_v1_private.quotes(
 quote_id uuid PRIMARY KEY REFERENCES hotels_public_booking_114494_private.quotes(id)
);
ALTER TABLE hotels_paid_release_v1_private.gate ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_paid_release_v1_private.gate FORCE ROW LEVEL SECURITY;
ALTER TABLE hotels_paid_release_v1_private.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels_paid_release_v1_private.quotes FORCE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA hotels_paid_release_v1_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION hotels_paid_release_v1_private.enabled()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 RETURN hotels_public_booking_114494_private.public_booking_state() IS FALSE
 AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.gate WHERE singleton AND enabled);
END $f$;
CREATE FUNCTION hotels_paid_release_v1_private.require_enabled()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_enabled boolean;
BEGIN
 -- Mutations serialize with explicit gate disable. Global lifecycle remains OFF.
 SELECT enabled INTO v_enabled FROM hotels_paid_release_v1_private.gate WHERE singleton FOR SHARE;
 IF v_enabled IS DISTINCT FROM true OR hotels_paid_release_v1_private.enabled() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_disabled'; END IF;
END $f$;
CREATE FUNCTION hotels_paid_release_v1_private.eligible(q jsonb)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path TO 'pg_catalog' AS $f$
DECLARE gross numeric; now_due numeric; later_due numeric;
BEGIN
 IF q IS NULL OR q->>'contract_version' IS DISTINCT FROM 'hotels_public_booking_114494_v1'
 OR q->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 OR q->>'mode' IS NULL OR q->>'mode' NOT IN('B','C')
 OR q->'available' IS DISTINCT FROM 'true'::jsonb OR q->'calendar_ready' IS DISTINCT FROM 'true'::jsonb
 OR q->>'currency' IS DISTINCT FROM 'EUR'
 OR jsonb_typeof(q->'gross') IS DISTINCT FROM 'number'
 OR jsonb_typeof(q->'due_now') IS DISTINCT FROM 'number'
 OR jsonb_typeof(q->'due_to_partner') IS DISTINCT FROM 'number' THEN RETURN false; END IF;
 gross:=(q->>'gross')::numeric; now_due:=(q->>'due_now')::numeric; later_due:=(q->>'due_to_partner')::numeric;
 RETURN gross>0 AND now_due>0 AND later_due>=0
 AND gross=round(gross,2) AND now_due=round(now_due,2) AND later_due=round(later_due,2)
 AND now_due+later_due=gross
 AND (q->>'mode'='B' OR (now_due=gross AND later_due=0));
END $f$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotels_paid_release_v1_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.hotel_v2_public_paid_capability_v1()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 RETURN jsonb_build_object('contract_version','hotels_v2_paid_capability_v1','hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
 'enabled',hotels_paid_release_v1_private.enabled());
END $f$;
CREATE FUNCTION public.hotel_v2_public_paid_options_v1(p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE a jsonb; route text; cap jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF a->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_scope'; END IF;
 IF a->>'mode'='A' AND a->'available'='true'::jsonb AND a->'due_now'='0'::jsonb THEN
  cap:=public.hotel_v2_public_request_capability_114497();
  IF cap->>'contract_version'='hotels_v2_public_request_only_capability_114497_v1' AND cap->>'hotel_id'=a->>'hotel_id' AND cap->'can_submit'='true'::jsonb THEN route:='request'; END IF;
 ELSIF hotels_paid_release_v1_private.enabled() AND hotels_paid_release_v1_private.eligible(a) THEN route:='paid'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_v2_paid_options_v1','quote',hotels_public_booking_114494_private.public_quote(a),
 'route',route,'can_submit',route IS NOT NULL);
END $f$;
CREATE FUNCTION public.hotel_v2_public_create_paid_quote_v1(p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE a jsonb; result jsonb; qid uuid;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF hotels_paid_release_v1_private.eligible(a) IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_paid_mode_required'; END IF;
 result:=hotels_public_booking_114494_private.issue_quote(p_request);
 IF hotels_paid_release_v1_private.eligible(result->'quote') IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_paid_mode_required'; END IF;
 qid:=(result->>'quote_id')::uuid;
 INSERT INTO hotels_paid_release_v1_private.quotes(quote_id) VALUES(qid);
 RETURN result;
END $f$;
CREATE FUNCTION public.hotel_v2_public_begin_paid_booking_v1(p_quote_id uuid,p_lookup_token text,p_customer jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype; result jsonb;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 q:=hotels_public_booking_114494_private.require_quote(p_quote_id,p_lookup_token);
 IF NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes WHERE quote_id=p_quote_id)
 OR hotels_paid_release_v1_private.eligible(q.authority) IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_quote_scope'; END IF;
 result:=hotels_public_booking_114494_private.begin_core(p_quote_id,p_lookup_token,p_customer);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM q.authority->>'mode'
 OR result->'payment_required' IS DISTINCT FROM 'true'::jsonb THEN
  RAISE EXCEPTION 'hotels_paid_v1_receipt_scope'; END IF;
 RETURN result;
END $f$;
-- Service-only interlock candidate. Integrate into partner-fulfillment-action BEFORE activation.
-- Paid orders never enter the legacy accept/deposit/mark-paid/refuse actions.
CREATE FUNCTION public.hotel_v2_service_paid_legacy_guard_v1(p_fulfillment_id uuid,p_action text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE f public.partner_service_fulfillments%rowtype; managed boolean;
BEGIN
 IF p_action IS NULL OR p_action NOT IN('accept','reject','mark_paid','send_deposit_email') THEN RAISE EXCEPTION USING errcode='22023',message='hotels_paid_v1_invalid_action'; END IF;
 SELECT * INTO f FROM public.partner_service_fulfillments WHERE id=p_fulfillment_id AND resource_type='hotels' AND resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_fulfillment_scope'; END IF;
 SELECT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o JOIN hotels_paid_release_v1_private.quotes q ON q.quote_id=o.id WHERE o.booking_id=f.booking_id AND o.mode IN('B','C')) INTO managed;
 RETURN jsonb_build_object('contract_version','hotels_v2_paid_legacy_guard_v1','fulfillment_id',f.id,'action',p_action,'managed',managed,'allowed',NOT managed);
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_paid_capability_v1(),public.hotel_v2_public_paid_options_v1(jsonb),public.hotel_v2_public_create_paid_quote_v1(jsonb),public.hotel_v2_public_begin_paid_booking_v1(uuid,text,jsonb),public.hotel_v2_service_paid_legacy_guard_v1(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_paid_capability_v1(),public.hotel_v2_public_paid_options_v1(jsonb),public.hotel_v2_public_create_paid_quote_v1(jsonb),public.hotel_v2_public_begin_paid_booking_v1(uuid,text,jsonb) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_paid_legacy_guard_v1(uuid,text) TO service_role;
DO $post$
BEGIN
 IF hotels_paid_release_v1_private.enabled() IS DISTINCT FROM false
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RAISE EXCEPTION 'hotels_paid_v1_postcondition'; END IF;
END $post$;
