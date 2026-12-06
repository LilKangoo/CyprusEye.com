-- Stage38 certified source SHA256: cd3e3d8fe3d808c76a507d0745112467a93555468fdc64f925a031a5bc84dd42
DO $stage38_owner$ BEGIN IF session_user <> 'postgres' OR current_user <> 'postgres' OR current_database() <> 'postgres' OR current_setting('transaction_isolation') <> 'read committed' OR current_setting('transaction_read_only') <> 'off' THEN RAISE EXCEPTION 'stage38_owner_or_transaction_mismatch'; END IF; END $stage38_owner$;
LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE NOWAIT;
DO $stage38_history$ BEGIN IF (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449600' AND name='hotels_v2_partner_ical_direct_self_service') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449700' AND name='hotels_v2_public_request_only_partner_accept') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174358' AND name='hotels_v2_paid_release_v1') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174359') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174400') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174402') <> 0 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174403') <> 0 OR
 hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false OR
 hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage38_history_or_original_gate_mismatch'; END IF; END $stage38_history$;
-- DRAFT ONLY. LIVE alternative to the sandbox queue candidate. Do not apply both.
SET LOCAL statement_timeout='60s';
SET LOCAL lock_timeout='5s';
DO $pre$
BEGIN
 IF to_regnamespace('hotels_paid_release_v1_private') IS NULL OR to_regprocedure('hotels_paid_release_v1_private.enabled()') IS NULL
 OR hotels_paid_release_v1_private.enabled() IS DISTINCT FROM false
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 THEN RAISE EXCEPTION 'hotels_paid_queue_v2_preflight'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o JOIN hotels_paid_release_v1_private.quotes q ON q.quote_id=o.id) THEN RAISE EXCEPTION 'hotels_live_queue_requires_no_existing_paid_orders'; END IF;
END $pre$;
-- New queue is restricted to exact Stage6 paid orders. Do not schedule the old
-- 114494 global claim concurrently. Existing original finish and payment RPCs stay intact.
CREATE FUNCTION public.hotel_v2_service_claim_paid_job_v2()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_order hotels_public_booking_114494_private.orders%rowtype;
 v_job hotels_public_booking_114494_private.payment_jobs%rowtype;
 v_quote hotels_public_booking_114494_private.quotes%rowtype;
 v_expired uuid; v_now timestamptz:=clock_timestamp();
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 -- Expiry must continue when the public sales gate is OFF; it is cleanup, not new sales.
 FOR v_expired IN SELECT o.id FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_paid_release_v1_private.quotes scope ON scope.quote_id=o.id
 JOIN public.hotel_inventory_holds h ON h.id=o.hold_id
 WHERE o.mode IN('B','C') AND o.status='payment_pending' AND o.paid_at IS NULL AND h.expires_at<=v_now
 ORDER BY h.expires_at,o.id LIMIT 30 FOR UPDATE OF o SKIP LOCKED LOOP
  PERFORM hotels_public_booking_114494_private.expire_core(v_expired);
 END LOOP;
 -- Claim the ORDER before the job, matching original finish/payment locking.
 -- An unresolved expiry with no registered session must not block checkout recovery.
 SELECT o.* INTO v_order FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_paid_release_v1_private.quotes scope ON scope.quote_id=o.id
 JOIN hotels_public_booking_114494_private.payment_jobs j ON j.order_id=o.id
 WHERE o.mode IN('B','C') AND j.status IN('pending','failed','uncertain','processing') AND j.attempts<8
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
 'amount_minor',(v_quote.authority->>'due_now')::numeric*100,
 'partner_amount_minor',CASE WHEN v_order.mode='C' THEN (v_quote.authority->>'partner_net')::numeric*100 ELSE 0 END,
 'hold_expires_at',(SELECT h.expires_at FROM public.hotel_inventory_holds h WHERE h.id=v_order.hold_id),
 'order_created_at',v_order.created_at,'attempts',v_job.attempts);
END $f$;
CREATE FUNCTION public.hotel_v2_service_defer_paid_job_v2(p_job uuid,p_lease uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_order uuid; v_job hotels_public_booking_114494_private.payment_jobs%rowtype;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 SELECT o.id INTO STRICT v_order FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_paid_release_v1_private.quotes scope ON scope.quote_id=o.id
 JOIN hotels_public_booking_114494_private.payment_jobs j ON j.order_id=o.id
 WHERE j.id=p_job AND o.mode IN('B','C') FOR UPDATE OF o;
 SELECT * INTO STRICT v_job FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.id=p_job FOR UPDATE;
 -- No destructive retry after a lost response: already-finished or stale lease is a no-op.
 IF v_job.status<>'processing' OR v_job.lease_id IS DISTINCT FROM p_lease THEN RETURN false; END IF;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET status='uncertain',
 leased_until=clock_timestamp()+make_interval(secs=>least(900,15*power(2,least(v_job.attempts,6)))::integer),
 urgent_admin=j.urgent_admin OR v_job.attempts>=3 WHERE j.id=p_job;
 RETURN true;
END $f$;
-- A closed Checkout cannot supply an open checkout URL. Bind the real recovered
-- live session to its order/lease, never fabricate a URL or reopen inventory.
-- Trusted service verifies provider object, live mode, metadata, currency and amount FIRST.
CREATE FUNCTION public.hotel_v2_service_register_recovered_checkout_v2(p_job uuid,p_lease uuid,p_order uuid,p_session text,p_amount_minor bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_order hotels_public_booking_114494_private.orders%rowtype;
 v_job hotels_public_booking_114494_private.payment_jobs%rowtype; v_quote hotels_public_booking_114494_private.quotes%rowtype;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF p_session IS NULL OR p_session !~ '^cs_live_[A-Za-z0-9_]{1,200}$' OR p_amount_minor IS NULL OR p_amount_minor<=0 THEN RAISE EXCEPTION 'hotels_paid_recovery_shape'; END IF;
 SELECT o.* INTO STRICT v_order FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_paid_release_v1_private.quotes scope ON scope.quote_id=o.id
 WHERE o.id=p_order AND o.mode IN('B','C') FOR UPDATE OF o;
 SELECT * INTO STRICT v_job FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.id=p_job AND j.order_id=p_order AND j.kind='checkout' FOR UPDATE;
 SELECT * INTO STRICT v_quote FROM hotels_public_booking_114494_private.quotes q WHERE q.id=p_order;
 IF v_job.lease_id IS DISTINCT FROM p_lease OR (v_order.session_id IS NOT NULL AND v_order.session_id<>p_session)
 OR p_amount_minor::numeric IS DISTINCT FROM (v_quote.authority->>'due_now')::numeric*100 THEN RAISE EXCEPTION 'hotels_paid_recovery_scope'; END IF;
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
END $f$;
-- Webhook lookups must also be scoped to Stage6 orders, not historical orders.
CREATE FUNCTION public.hotel_v2_service_paid_context_v2(p_order uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE v_result jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 SELECT jsonb_build_object('order_id',o.id,'session_id',o.session_id) INTO STRICT v_result
 FROM hotels_public_booking_114494_private.orders o JOIN hotels_paid_release_v1_private.quotes scope ON scope.quote_id=o.id
 WHERE o.id=p_order AND o.mode IN('B','C');
 RETURN v_result;
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_claim_paid_job_v2(),public.hotel_v2_service_defer_paid_job_v2(uuid,uuid),public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint),public.hotel_v2_service_paid_context_v2(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_claim_paid_job_v2(),public.hotel_v2_service_defer_paid_job_v2(uuid,uuid),public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint),public.hotel_v2_service_paid_context_v2(uuid) TO service_role;
DO $post$
BEGIN
 IF hotels_paid_release_v1_private.enabled() IS DISTINCT FROM false
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RAISE EXCEPTION 'hotels_paid_queue_v2_postcondition'; END IF;
END $post$;
-- Stage 14 URL compatibility: provider-supplied hosted URL, not a constructed session path.
-- LIVE only; the original 114494 functions and history remain unchanged.
CREATE FUNCTION public.hotel_v2_service_finish_paid_job_v3(p_job uuid,p_lease uuid,p_ok boolean,p_provider_id text,p_checkout_url text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
 j hotels_public_booking_114494_private.payment_jobs%rowtype;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 SELECT ord.* INTO STRICT o FROM hotels_public_booking_114494_private.orders ord
 JOIN hotels_paid_release_v1_private.quotes scope ON scope.quote_id=ord.id
 JOIN hotels_public_booking_114494_private.payment_jobs job ON job.order_id=ord.id
 WHERE job.id=p_job AND ord.mode IN('B','C') FOR UPDATE OF ord;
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
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text) TO service_role;
-- Only marked B/C orders with an exact registered live session reach the historical payment core.
CREATE FUNCTION public.hotel_v2_service_finalize_live_payment_v1(p_verified_event jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $live$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF p_verified_event IS NULL OR jsonb_typeof(p_verified_event)<>'object'
 OR coalesce(p_verified_event->>'session_id','') !~ '^cs_live_[A-Za-z0-9_]{1,200}$' THEN RAISE EXCEPTION 'hotels_live_payment_event_shape'; END IF;
 SELECT ord.* INTO STRICT o FROM hotels_public_booking_114494_private.orders ord
 JOIN hotels_paid_release_v1_private.quotes scope ON scope.quote_id=ord.id
 WHERE ord.id=(p_verified_event->>'order_id')::uuid AND ord.mode IN ('B','C') FOR UPDATE OF ord;
 IF o.session_id IS DISTINCT FROM p_verified_event->>'session_id' THEN RAISE EXCEPTION 'hotels_live_payment_session_mismatch'; END IF;
 RETURN hotels_public_booking_114494_private.payment_core(p_verified_event);
END $live$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_finalize_live_payment_v1(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_finalize_live_payment_v1(jsonb) TO service_role;
DO $livepost$ BEGIN
 IF has_function_privilege('anon','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE')
 OR has_function_privilege('authenticated','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE')
 OR NOT has_function_privilege('service_role','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE') THEN RAISE EXCEPTION 'hotels_live_finalize_acl'; END IF;
END $livepost$;
