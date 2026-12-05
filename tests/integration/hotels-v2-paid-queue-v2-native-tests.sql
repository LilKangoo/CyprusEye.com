\set ON_ERROR_STOP on
-- DISPOSABLE SYNTHETIC SCHEMA ONLY. All IDs, prices, dates and provider objects are fixtures.
BEGIN;
SET LOCAL statement_timeout='30s';
DO $f$
BEGIN
 IF public.hotel_v2_public_paid_capability_v1()->'enabled' IS DISTINCT FROM 'false'::jsonb
 OR has_function_privilege('anon','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE')
 OR has_function_privilege('authenticated','public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE')
 OR has_function_privilege('anon','public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE')
 OR has_function_privilege('authenticated','public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE')
 OR NOT has_function_privilege('service_role','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE')
 THEN RAISE EXCEPTION 'fixture_queue_acl'; END IF;
 BEGIN PERFORM public.hotel_v2_service_claim_paid_job_v2();RAISE EXCEPTION 'fixture_service_auth_bypass';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_114494_trusted_service_required' THEN RAISE; END IF; END;
END $f$;
\echo QUEUE_DEFAULT_OFF_SERVICE_ACL=PASS
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='B',price=200,blocked=false;
CREATE FUNCTION public.fixture_queue_seed(p_offset integer,p_managed boolean DEFAULT true) RETURNS uuid LANGUAGE plpgsql AS $f$
DECLARE v_req jsonb;v_issued jsonb;v_id uuid;v_guest jsonb:='{"name":"Synthetic Guest","email":"guest@example.invalid","lang":"en"}';
BEGIN
 v_req:=jsonb_build_object('hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca','arrival_date',(current_date+p_offset)::text,'departure_date',(current_date+p_offset+2)::text,
 'adults',2,'child_ages','[]'::jsonb,'room_type_id','11111111-1111-4111-8111-111111111111','selected_extra_ids','[]'::jsonb);
 IF p_managed THEN
  v_issued:=public.hotel_v2_public_create_paid_quote_v1(v_req);v_id:=(v_issued->>'quote_id')::uuid;
  PERFORM public.hotel_v2_public_begin_paid_booking_v1(v_id,v_issued->>'lookup_token',v_guest);
 ELSE
  v_issued:=hotels_public_booking_114494_private.issue_quote(v_req);v_id:=(v_issued->>'quote_id')::uuid;
  PERFORM hotels_public_booking_114494_private.begin_core(v_id,v_issued->>'lookup_token',v_guest);
 END IF;
 RETURN v_id;
END $f$;
SET LOCAL request.jwt.claim.role='service_role';
DO $f$
DECLARE v_first uuid;v_second uuid;v_unmanaged uuid;v_third uuid;v_job jsonb;v_recovered_job uuid;v_recovered_lease uuid;v_busy_lease uuid;v_sid text:='cs_test_Stage8Recovered';
BEGIN
 v_first:=public.fixture_queue_seed(501);v_second:=public.fixture_queue_seed(511);v_unmanaged:=public.fixture_queue_seed(521,false);
 UPDATE public.hotel_inventory_holds h SET expires_at=clock_timestamp()-interval '2 seconds' WHERE h.id=(SELECT o.hold_id FROM hotels_public_booking_114494_private.orders o WHERE o.id=v_first);
 -- Turn public gate OFF before settlement: worker must still expire and reconcile orders.
 UPDATE hotels_paid_release_v1_private.gate SET enabled=false;
 v_job:=public.hotel_v2_service_claim_paid_job_v2();
 IF v_job->>'order_id' IS DISTINCT FROM v_first::text OR v_job->>'kind' IS DISTINCT FROM 'checkout' OR v_job->>'order_status' IS DISTINCT FROM 'expired' OR v_job->'session_id' IS DISTINCT FROM 'null'::jsonb OR v_job->>'attempts' IS DISTINCT FROM '1' THEN RAISE EXCEPTION 'fixture_expired_checkout_recovery_order'; END IF;
 IF EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c JOIN hotels_public_booking_114494_private.orders o ON o.hold_id=c.hold_id WHERE o.id=v_first AND c.status='active') THEN RAISE EXCEPTION 'fixture_hold_not_released'; END IF;
 IF public.hotel_v2_service_defer_paid_job_v2((v_job->>'job_id')::uuid,(v_job->>'lease_id')::uuid) IS DISTINCT FROM true THEN RAISE EXCEPTION 'fixture_defer'; END IF;
 IF NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=v_first AND j.kind='checkout' AND j.status='uncertain' AND j.leased_until>clock_timestamp()) THEN RAISE EXCEPTION 'fixture_backoff'; END IF;
 RAISE NOTICE 'EXPIRY_WITHOUT_SESSION_DEFER_AND_RELEASE=PASS';
 v_job:=public.hotel_v2_service_claim_paid_job_v2();
 IF v_job->>'order_id' IS DISTINCT FROM v_second::text OR v_job->>'kind' IS DISTINCT FROM 'checkout' THEN RAISE EXCEPTION 'fixture_queue_starved'; END IF;
 v_busy_lease:=(v_job->>'lease_id')::uuid;
 IF public.hotel_v2_service_claim_paid_job_v2() IS NOT NULL THEN RAISE EXCEPTION 'fixture_busy_or_unmanaged_claimed'; END IF;
 PERFORM hotels_public_booking_114494_private.finish_job_core((v_job->>'job_id')::uuid,v_busy_lease,true,'cs_test_Stage8Second','https://checkout.stripe.com/c/pay/cs_test_Stage8Second');
 IF public.hotel_v2_service_defer_paid_job_v2((v_job->>'job_id')::uuid,v_busy_lease) IS DISTINCT FROM false THEN RAISE EXCEPTION 'fixture_finished_job_deferred'; END IF;
 RAISE NOTICE 'BACKOFF_OTHER_ORDER_PROGRESS_AND_FINISHED_LEASE=PASS';
 BEGIN PERFORM public.hotel_v2_service_paid_context_v2(v_unmanaged);RAISE EXCEPTION 'fixture_unmanaged_context';EXCEPTION WHEN no_data_found THEN NULL; END;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET leased_until=clock_timestamp()-interval '1 second' WHERE j.order_id=v_first AND j.kind='checkout';
 v_job:=public.hotel_v2_service_claim_paid_job_v2();
 IF v_job->>'order_id' IS DISTINCT FROM v_first::text OR v_job->>'kind' IS DISTINCT FROM 'checkout' OR v_job->>'attempts' IS DISTINCT FROM '2' THEN RAISE EXCEPTION 'fixture_recovery_claim'; END IF;
 v_recovered_job:=(v_job->>'job_id')::uuid;v_recovered_lease:=(v_job->>'lease_id')::uuid;
 BEGIN PERFORM public.hotel_v2_service_register_recovered_checkout_v2(v_recovered_job,gen_random_uuid(),v_first,v_sid,2000);RAISE EXCEPTION 'fixture_bad_lease_accepted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_paid_recovery_scope' THEN RAISE;END IF;END;
 BEGIN PERFORM public.hotel_v2_service_register_recovered_checkout_v2(v_recovered_job,v_recovered_lease,v_first,v_sid,1);RAISE EXCEPTION 'fixture_bad_amount_accepted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_paid_recovery_scope' THEN RAISE;END IF;END;
 BEGIN PERFORM public.hotel_v2_service_register_recovered_checkout_v2(v_recovered_job,v_recovered_lease,v_first,'cs_live_Fixture',2000);RAISE EXCEPTION 'fixture_live_session_accepted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'hotels_paid_recovery_shape' THEN RAISE;END IF;END;
 IF public.hotel_v2_service_register_recovered_checkout_v2(v_recovered_job,v_recovered_lease,v_first,v_sid,2000) IS DISTINCT FROM true THEN RAISE EXCEPTION 'fixture_recovery_failed'; END IF;
 IF public.hotel_v2_service_register_recovered_checkout_v2(v_recovered_job,v_recovered_lease,v_first,v_sid,2000) IS DISTINCT FROM true THEN RAISE EXCEPTION 'fixture_recovery_replay_failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.id=v_first AND o.session_id=v_sid AND o.status='expired' AND o.checkout_url IS NULL AND o.paid_at IS NULL) OR public.hotel_v2_service_paid_context_v2(v_first)->>'session_id' IS DISTINCT FROM v_sid THEN RAISE EXCEPTION 'fixture_recovered_state'; END IF;
 v_job:=public.hotel_v2_service_claim_paid_job_v2();
 IF v_job->>'order_id' IS DISTINCT FROM v_first::text OR v_job->>'kind' IS DISTINCT FROM 'expire_session' OR v_job->>'session_id' IS DISTINCT FROM v_sid THEN RAISE EXCEPTION 'fixture_expire_after_recovery'; END IF;
 PERFORM hotels_public_booking_114494_private.finish_job_core((v_job->>'job_id')::uuid,(v_job->>'lease_id')::uuid,true,v_sid,NULL);
 IF public.hotel_v2_service_claim_paid_job_v2() IS NOT NULL THEN RAISE EXCEPTION 'fixture_unexpected_job'; END IF;
 RAISE NOTICE 'RECOVERED_SESSION_IDEMPOTENCY_AND_EXPIRY=PASS';
 -- Exhausted jobs are parked with urgent_admin, not endlessly returned.
 UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
 v_third:=public.fixture_queue_seed(531);UPDATE hotels_paid_release_v1_private.gate SET enabled=false;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET attempts=7 WHERE j.order_id=v_third AND j.kind='checkout';
 v_job:=public.hotel_v2_service_claim_paid_job_v2();
 IF v_job->>'order_id' IS DISTINCT FROM v_third::text OR v_job->>'attempts' IS DISTINCT FROM '8' THEN RAISE EXCEPTION 'fixture_final_attempt'; END IF;
 PERFORM public.hotel_v2_service_defer_paid_job_v2((v_job->>'job_id')::uuid,(v_job->>'lease_id')::uuid);
 IF NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs j WHERE j.order_id=v_third AND j.kind='checkout' AND j.urgent_admin AND j.attempts=8 AND j.status='uncertain') THEN RAISE EXCEPTION 'fixture_escalation'; END IF;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET leased_until=clock_timestamp()-interval '1 second' WHERE j.order_id=v_third;
 IF public.hotel_v2_service_claim_paid_job_v2() IS NOT NULL THEN RAISE EXCEPTION 'fixture_exhausted_job_returned'; END IF;
 RAISE NOTICE 'SCOPED_CONTEXT_AND_RETRY_CAP_ADMIN_ESCALATION=PASS';
END $f$;
ROLLBACK;
\echo PAID_QUEUE_SYNTHETIC_SCENARIOS=PASS
