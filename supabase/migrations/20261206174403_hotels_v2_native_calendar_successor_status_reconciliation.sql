-- Stage38 OFF-only execution derivative of Stage36R1 SHA256 edcf98a051e8217fbf2bd74d1e97543c187418905917ab5a8cfa17bedea29366.
SET LOCAL search_path=pg_catalog;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL statement_timeout='600s';
SET LOCAL lock_timeout='3s';
DO $stage38_owner$ BEGIN IF session_user <> 'postgres' OR current_user <> 'postgres' OR current_database() <> 'postgres' OR current_setting('transaction_isolation') <> 'read committed' OR current_setting('transaction_read_only') <> 'off' THEN RAISE EXCEPTION 'stage38_owner_or_transaction_mismatch'; END IF; END $stage38_owner$;
DO $stage36_role$ BEGIN IF session_user<>'postgres' OR current_user<>'postgres' THEN RAISE EXCEPTION 'stage36_postgres_owner_required'; END IF; END $stage36_role$;
LOCK TABLE hotel_stripe_connect_private.accounts,hotels_calendar_direct_114496_private.pilot_gate,hotels_cancel_v1_private.gate,hotels_cancel_v1_private.receipts,hotels_paid_release_v1_private.gate,hotels_paid_release_v1_private.quotes,hotels_public_booking_114494_private.orders,hotels_public_booking_114494_private.payment_events,hotels_public_booking_114494_private.payment_jobs,hotels_public_booking_114494_private.quotes,hotels_public_booking_114497_private.decision_delivery,hotels_public_booking_114497_private.request_mode_gate,hotels_public_booking_114497_private.request_orders,hotels_stay_notice_v1_private.delivery,public.hotel_booking_room_allocations,public.hotel_bookings,public.hotel_calendar_source_configs,public.hotel_inventory_holds,public.hotel_room_types,public.partner_service_fulfillments,public.site_settings,supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE NOWAIT;
DO $stage38_history$ BEGIN IF (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449600' AND name='hotels_v2_partner_ical_direct_self_service') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449700' AND name='hotels_v2_public_request_only_partner_accept') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174358' AND name='hotels_v2_paid_release_v1') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174359' AND name='hotels_v2_paid_queue_live_v2') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174400' AND name='hotels_v2_confirmed_cancellation_v1') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174402' AND name='hotels_v2_stay_notice_v1') <> 1 OR
 (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20261206174403') <> 0 OR
 hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false OR
 hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage38_history_or_original_gate_mismatch'; END IF; END $stage38_history$;
DO $stage36_before$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF ((hotels_post_114493_private.catalog_epoch_is_exact_114493() IS TRUE)
 AND (hotels_public_booking_114494_private.public_booking_state() IS FALSE)
 AND (hotels_published_architecture_private.digest(hotels_post_114493_private.catalog_snapshot_114493())='9a07cc47c5c253f21f9970486cd3577f04c55b65e89892b4a17e950cf45ac0d4')
 AND ((SELECT count(*)=22 AND bool_and(p.oid IS NOT NULL AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=x.pin) FROM (VALUES ('hotel_stripe_connect_private.authorization_state(uuid)','23d55b3b97ee8893d2b464d9ea688af47827dbd9dd6570cea585346291e96fcb'),('hotels_public_booking_114494_private.available(jsonb,date,date,uuid)','fed2be31577d5e23b8a69bd45ec9ac48a3f3437d10d9a288b4757241de1dda44'),('hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)','e1d3f65d15188cc2c2cfa70285413263ca9d20ee05cf189cd21650d8d235925b'),('hotels_public_booking_114494_private.calendar_ready(uuid,date,date)','3fc14bc0e1f15f10bf9e80c1b5319ac2b07bdc11bcf6eab024d058caa0abf697'),('hotels_public_booking_114494_private.compensate_core(uuid)','3f910856d7cae629babc076879dcbf18c6b12615fe91b8a2da10980ba0d0dbf3'),('hotels_public_booking_114494_private.confirm_core(uuid)','0821a063e122cf068546e6e0b092531d94721897cf3e9abbb30602b82bb1ecba'),('hotels_public_booking_114494_private.expire_core(uuid)','40ecdf9355ff5b5a94e7a09962c92f3ea0f72b6bfee4bc67dbe5efe85032afc5'),('hotels_public_booking_114494_private.finish_job_core(uuid,uuid,boolean,text,text)','ba8fc9e92d5e2d14c0fcbce7f43756ce436abfc900c33429fd6bd7b06bb86941'),('hotels_public_booking_114494_private.issue_quote(jsonb)','5fd856b61e4fc3f41da9198354c0dd6fe3eeea303994a1ca418ee04619634fd1'),('hotels_public_booking_114494_private.payment_core(jsonb)','af20da1d770f35792f2481aa9c92275bee243a10ea2c62e042a60c57cb9eda26'),('hotels_public_booking_114494_private.quote_core(jsonb,uuid)','d793b1c527f579a21a5cf4f161a87fe5f7893583254ab81aeec34e44ebdd9d4a'),('hotels_public_booking_114494_private.release_hold(uuid,text)','571ef4ca7939a8fd4d4944303d6c081525c30f3ac4f9d195b1c6088fa6f72710'),('hotels_public_booking_114494_private.require_safety()','e3e1c2fa437da67ae058d9683b0476f1450a4d3c7ecaeb40c8132e427db4710c'),('hotels_public_booking_114494_private.require_service()','5fbcebf2f8c2747183937409f5e3fcbc0e57f03ab623fed7fb328a11e4d03774'),('hotels_public_booking_114494_private.source_hash(uuid)','865ff1bebc38acfd14a5157c233d78fc28fbf23090dbea3cb893114ea9848e13'),('hotels_public_booking_114494_private.status_core(uuid)','8d5774f5c7d581c237371a0d00451c53224d7f5c7d3f3bd3e05e57a239bbb8d7'),('public.hotel_v2_admin_approve_calendar_coverage_114494(uuid,bigint,date,date,text,boolean)','ed81943a493f90c29ab7c3dd4e6a529bce9648095450c7d238086f374e4b444f'),('public.hotel_v2_admin_set_partner_stripe_onboarding_authorization(uuid,boolean,bigint,uuid,text)','10e1a64961f129ef145736b21119774d6c665b77b467510c551042bfc07523d7'),('public.hotel_v2_external_calendar_guard_source()','420566d02e827709d6b0cf3e5f671216ef10789beb9b693b4df70314a48c5fba'),('public.hotel_v2_service_verify_stripe_account_114494(uuid,text,bigint,boolean,boolean)','31e51481d9f2d55f033a3430b9b85646c1e8d975cf0e123568dabb199b87e02c'),('hotels_post_114493_private.catalog_epoch_is_exact_114493()','e69e5e0d5facc820d2007ae53cf3a4b6ec2682015976433197f74be7dabdc411'),('hotels_post_114489_private.predecessor_flag_exact_114490(text,boolean)','01ed5f17f625016ff3e1b684a71c938eed07272d12888105737751263c922b1f')) x(signature,pin) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(x.signature)))
 AND ((SELECT count(*)=2 FROM supabase_migrations.schema_migrations WHERE version IN('20260811449300','20260811449400')))
 AND ((SELECT count(*)=2 FROM public.hotel_room_types WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND status='active'))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.quotes))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_events))
 AND (NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'))
 AND (NOT EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'))
 AND (NOT EXISTS(SELECT 1 FROM public.hotel_calendar_source_configs WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND source_type<>'manual'))
 AND (NOT EXISTS(SELECT 1 FROM hotel_stripe_connect_private.accounts))
 AND ((SELECT count(*)=1 AND bool_and(id=1 AND hotel_rooms_v2_enabled AND hotel_external_sync_enabled AND NOT hotel_instant_booking_enabled AND hotel_stripe_connect_enabled) FROM public.site_settings))
 AND ((SELECT count(*)=2 FROM supabase_migrations.schema_migrations WHERE version IN('20260811449600','20260811449700')))
 AND ((SELECT count(*)=1 FROM hotels_calendar_direct_114496_private.pilot_gate WHERE singleton AND NOT enabled))
 AND ((SELECT count(*)=1 FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton AND NOT request_mode_enabled))
 AND (hotels_paid_release_v1_private.enabled() IS FALSE)
 AND ((SELECT count(*)=1 FROM hotels_cancel_v1_private.gate WHERE singleton AND NOT enabled))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.decision_delivery))
 AND (NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes))
 AND (NOT EXISTS(SELECT 1 FROM hotels_cancel_v1_private.receipts))
 AND (NOT EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery))
 AND (NOT has_schema_privilege('anon','hotels_calendar_direct_114496_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_calendar_direct_114496_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_calendar_direct_114496_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_public_booking_114497_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_public_booking_114497_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_public_booking_114497_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_paid_release_v1_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_paid_release_v1_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_paid_release_v1_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_cancel_v1_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_cancel_v1_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_cancel_v1_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_stay_notice_v1_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_stay_notice_v1_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_stay_notice_v1_private','USAGE'))
 AND (to_regprocedure('public.hotel_v2_service_claim_paid_job_v2()') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_paid_context_v2(uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_finalize_live_payment_v1(jsonb)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_claim_stay_notice_v1(uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (to_regnamespace('hotels_stage30r2_private') IS NULL)
 AND (to_regnamespace('hotels_stage34_reconcile_private') IS NULL)) IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage36_release_scope_not_exact'; END IF;
END $stage36_before$;
DO $stage35_quote_check$
BEGIN
 IF (SELECT count(*) FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_public_booking_114494_private.quote_core(jsonb,uuid)') AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='d793b1c527f579a21a5cf4f161a87fe5f7893583254ab81aeec34e44ebdd9d4a' AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='9938bfd16cf02ac0a25bb7a4d67d3f6fce37596318c2277c592595e64a0c6d00')<>1 THEN RAISE EXCEPTION 'stage35_quote_exact_definition'; END IF;
END $stage35_quote_check$;
DO $stage36_legacy_snapshot$ BEGIN PERFORM set_config('stage36.legacy_digest',(SELECT hotels_public_booking_114494_private.digest(jsonb_build_object('bookings',(SELECT coalesce(jsonb_agg(to_jsonb(b) ORDER BY b.id),'[]'::jsonb) FROM public.hotel_bookings b WHERE b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid),'fulfillments',(SELECT coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.id),'[]'::jsonb) FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid)))),true); END $stage36_legacy_snapshot$;
SET LOCAL ROLE postgres;
SET LOCAL search_path=pg_catalog;
CREATE SCHEMA hotels_stage30r2_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_stage30r2_private FROM PUBLIC,anon,authenticated,service_role,dashboard_user;
CREATE OR REPLACE FUNCTION hotels_stage30r2_private.calendar_guard_source()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare v_action text:=nullif(current_setting('hotels_v2.external_calendar_apply_action',true),'');
begin
  if tg_op='DELETE' then
    if old.source_type<>'manual' then
      raise exception using errcode='55000',message='hotels_v2_external_calendar_source_history_immutable';
    end if;
    return old;
  end if;
  if tg_op='UPDATE' and old.source_type<>'manual' and (not public.hotel_v2_external_calendar_ics_source_type_is_supported(new.source_type)
     or new.id is distinct from old.id or new.hotel_id is distinct from old.hotel_id
     or new.external_reference is distinct from old.external_reference
     or new.review_status is distinct from old.review_status
     or new.created_at is distinct from old.created_at
     or new.version<>old.version+1 or new.updated_at<=old.updated_at) then
    raise exception using errcode='55000',message='hotels_v2_external_calendar_source_field_scope_violation';
  end if;
  if new.source_type='manual' then return new; end if;
  if nullif(current_setting('hotels_v2.external_calendar_apply_context',true),'') is null then
    raise exception using errcode='55000',message='hotels_v2_external_calendar_reviewed_context_required';
  end if;
  if tg_op='INSERT' and (v_action is distinct from 'create' or not public.hotel_v2_external_calendar_ics_source_type_is_supported(new.source_type)
       or new.is_enabled or new.review_status<>'reviewed' or new.version<>1) then
    raise exception using errcode='55000',message='hotels_v2_external_calendar_source_action_scope_violation';
  end if;
  if tg_op='UPDATE' and (
       (v_action='update' and new.is_enabled is distinct from old.is_enabled)
       or (v_action='enable' and (old.is_enabled or not new.is_enabled
         or new.room_type_id is distinct from old.room_type_id or new.code is distinct from old.code
         or new.configuration is distinct from old.configuration or new.priority is distinct from old.priority))
       or (v_action='disable' and (not old.is_enabled or new.is_enabled
         or new.room_type_id is distinct from old.room_type_id or new.code is distinct from old.code
         or new.configuration is distinct from old.configuration or new.priority is distinct from old.priority))
       or coalesce(v_action,'') not in('update','enable','disable')) then
    raise exception using errcode='55000',message='hotels_v2_external_calendar_source_action_scope_violation';
  end if;
  if tg_op='UPDATE' and exists(select 1 from hotels_v2_private.hotel_external_calendar_sync_jobs job
      where job.source_id=old.id and job.status in('queued','leased','running'))
     and to_jsonb(new) is distinct from to_jsonb(old) then
    raise exception using errcode='PT409',message='hotels_v2_external_calendar_source_sync_in_progress';
  end if;
  if tg_op='UPDATE' and (new.room_type_id is distinct from old.room_type_id or new.source_type is distinct from old.source_type) and (old.is_enabled
     or exists(select 1 from hotels_v2_private.hotel_external_calendar_source_secrets where source_id=old.id)
     or exists(select 1 from hotels_v2_private.hotel_external_calendar_sync_runs where source_id=old.id)
     or exists(select 1 from hotels_v2_private.hotel_external_calendar_events where source_id=old.id)) then
    raise exception using errcode='23514',message='hotels_v2_external_calendar_source_mapping_not_changeable';
  end if;
  if not public.hotel_v2_external_calendar_ics_source_type_is_supported(new.source_type) or new.room_type_id is null
     or jsonb_typeof(new.configuration)<>'object'
     or not public.hotel_v2_h2a_keys_allowed(new.configuration,array['sync_interval_minutes','units_per_event'])
     or not (new.configuration?&array['sync_interval_minutes','units_per_event'])
     or jsonb_typeof(new.configuration->'sync_interval_minutes')<>'number'
     or new.configuration->>'sync_interval_minutes'!~'^[1-9][0-9]*$'
     or (new.configuration->>'sync_interval_minutes')::integer not between 15 and 1440
     or jsonb_typeof(new.configuration->'units_per_event')<>'number'
     or new.configuration->>'units_per_event'!~'^[1-9][0-9]*$'
     or (new.configuration->>'units_per_event')::integer not between 1 and 100
     or not exists(select 1 from public.hotel_room_types room where room.id=new.room_type_id
       and room.hotel_id=new.hotel_id and room.status='active'
       and (new.configuration->>'units_per_event')::integer<=case
         when room.inventory_mode='unitized' then (select count(*)::integer from public.hotel_units unit
           where unit.room_type_id=room.id and unit.status='active')
         else room.base_inventory_count end) then
    raise exception using errcode='23514',message='hotels_v2_external_calendar_source_invalid';
  end if;
  if new.is_enabled and (new.review_status<>'reviewed'
     or not exists(select 1 from hotels_v2_private.hotel_external_calendar_source_secrets binding
       where binding.source_id=new.id and binding.hotel_id=new.hotel_id
         and binding.room_type_id=new.room_type_id)
     or not (select count(*)=1 and bool_and(id=1 and hotels_post_114489_private.predecessor_flag_exact_114490('hotel_rooms_v2_enabled',hotel_rooms_v2_enabled)
       and hotel_external_sync_enabled and not hotel_instant_booking_enabled
       and hotels_post_114489_private.predecessor_flag_exact_114490('hotel_stripe_connect_enabled',hotel_stripe_connect_enabled)) from public.site_settings)) then
    raise exception using errcode='55000',message='hotels_v2_external_calendar_source_enable_guard';
  end if;
  return new;
end
$function$;
REVOKE ALL ON FUNCTION hotels_stage30r2_private.calendar_guard_source() FROM PUBLIC,anon,authenticated,service_role,dashboard_user;
CREATE FUNCTION hotels_stage30r2_private.normalized_predecessor_catalog() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog', 'pg_temp' AS $review$
DECLARE v jsonb; predecessor jsonb;
BEGIN
 IF ((SELECT count(*)=1 AND bool_and(p.proowner='postgres'::regrole AND p.prosecdef AND p.provolatile='v' AND p.proparallel='u' AND NOT p.proisstrict AND NOT p.proleakproof AND NOT p.proretset AND p.prokind='f' AND p.prorettype='trigger'::regtype AND p.prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql') AND p.proconfig=ARRAY['search_path=pg_catalog, public'] AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='598940fb395829964ed1c62fc9010ddeb6d840cb9f5b9b8de40edd5159623322' AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='b35bfeec077c10ca1ea3a8a160ac9ca8599cc9bc8cacd515f1053f81ea844eb5' AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x WHERE x.grantee<>p.proowner)) FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_stage30r2_private.calendar_guard_source()')) AND (SELECT count(*)=1 AND bool_and(t.tgenabled='O' AND NOT t.tgisinternal AND t.tgfoid=to_regprocedure('hotels_stage30r2_private.calendar_guard_source()')) FROM pg_trigger t WHERE t.tgrelid=to_regclass('public.hotel_calendar_source_configs') AND t.tgname='hotel_calendar_source_configs_external_guard') AND (SELECT count(*)=1 AND bool_and(n.nspowner='postgres'::regrole AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x WHERE x.grantee<>n.nspowner)) FROM pg_namespace n WHERE n.nspname='hotels_stage30r2_private') AND (SELECT count(*)=2 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='hotels_stage30r2_private') AND (SELECT count(*)=0 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='hotels_stage30r2_private')) IS DISTINCT FROM true THEN RETURN NULL; END IF;
 v:=hotels_post_114493_private.catalog_snapshot_114493();
 IF hotels_published_architecture_private.digest(v) IS DISTINCT FROM '60c1324825d091034a89974bfd382b63d8dcbf238d90c0b371c398f4a8a8e30f' THEN RETURN NULL; END IF;
 IF jsonb_array_length(v#>'{historical_catalog,functions}') IS DISTINCT FROM 572
 OR jsonb_array_length(v->'successor_functions') IS DISTINCT FROM 29
 OR v#>ARRAY['historical_catalog','relations','55','triggers','14'] IS DISTINCT FROM '["hotel_calendar_source_configs_external_guard","O","CREATE TRIGGER hotel_calendar_source_configs_external_guard BEFORE INSERT OR DELETE OR UPDATE ON public.hotel_calendar_source_configs FOR EACH ROW EXECUTE FUNCTION hotels_stage30r2_private.calendar_guard_source()"]'::jsonb
 OR v#>ARRAY['successor_functions','3'] IS DISTINCT FROM '{"acl":"{postgres=X/postgres}","arguments":"","config":["search_path=pg_catalog, pg_temp"],"definition":"CREATE OR REPLACE FUNCTION hotels_post_114493_private.catalog_epoch_is_exact_114493()\n RETURNS boolean\n LANGUAGE plpgsql\n STABLE SECURITY DEFINER\n SET search_path TO ''pg_catalog'', ''pg_temp''\nAS $function$\nDECLARE\n\n  v_foundation\n    hotels_published_architecture_private.foundation_certificate%rowtype;\n\n  v_contract text;\n\n  v_expected_hash text;\n\n  v_actual_hash text;\n\nBEGIN\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_published_architecture_private.foundation_certificate\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT *\n  INTO STRICT v_foundation\n\n  FROM\n    hotels_published_architecture_private.foundation_certificate\n\n  WHERE id=1;\n\n\n  /*\n   * Preserve every historical 114489 catalog invariant except\n   * the final \"helpers == actual_catalog()\" comparison.\n   *\n   * That exact comparison necessarily becomes stale after the\n   * legitimate 114493 trigger/catalog evolution.\n   */\n  IF\n    v_foundation.entrypoints->>''epoch''\n      IS DISTINCT FROM ''2''\n\n    OR v_foundation.entrypoints->>''before_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.predecessors\n        )\n\n    OR v_foundation.entrypoints->>''after_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.helpers\n        )\n\n    OR v_foundation.entrypoints->>''transformation_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.relation_catalog\n        )\n\n    OR r5k_catalog_proof.payment_catalog_is_exact()\n      IS DISTINCT FROM true\n\n    OR v_foundation.relation_catalog->''payment_catalog''\n      IS DISTINCT FROM\n        r5k_catalog_proof.payment_catalog()\n\n  THEN\n    RETURN false;\n  END IF;\n\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_post_114493_private.catalog_epoch_seal_114493\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT\n    contract_version,\n    catalog_snapshot_hash\n\n  INTO STRICT\n    v_contract,\n    v_expected_hash\n\n  FROM\n    hotels_post_114493_private.catalog_epoch_seal_114493\n\n  WHERE id=1;\n\n\n  IF v_contract\n       IS DISTINCT FROM\n       ''hotels_114493_post_conversion_catalog_v2''\n  THEN\n    RETURN false;\n  END IF;\n\n\n  v_actual_hash:=\n    hotels_published_architecture_private.digest(\n      hotels_stage30r2_private.normalized_predecessor_catalog()\n    );\n\n\n  RETURN\n    v_expected_hash\n      IS NOT DISTINCT FROM\n    v_actual_hash;\n\nEND\n$function$\n","identity":"hotels_post_114493_private.catalog_epoch_is_exact_114493()","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","qualified":"hotels_post_114493_private.catalog_epoch_is_exact_114493","result":"boolean","returns_set":false,"security_definer":true,"strict":false,"volatility":"s"}'::jsonb
 THEN RETURN NULL; END IF;
 predecessor:=jsonb_set(jsonb_set(v,ARRAY['historical_catalog','relations','55','triggers','14'],'["hotel_calendar_source_configs_external_guard","O","CREATE TRIGGER hotel_calendar_source_configs_external_guard BEFORE INSERT OR DELETE OR UPDATE ON public.hotel_calendar_source_configs FOR EACH ROW EXECUTE FUNCTION public.hotel_v2_external_calendar_guard_source()"]'::jsonb,false),ARRAY['successor_functions','3'],'{"acl":"{postgres=X/postgres}","arguments":"","config":["search_path=pg_catalog, pg_temp"],"definition":"CREATE OR REPLACE FUNCTION hotels_post_114493_private.catalog_epoch_is_exact_114493()\n RETURNS boolean\n LANGUAGE plpgsql\n STABLE SECURITY DEFINER\n SET search_path TO ''pg_catalog'', ''pg_temp''\nAS $function$\nDECLARE\n\n  v_foundation\n    hotels_published_architecture_private.foundation_certificate%rowtype;\n\n  v_contract text;\n\n  v_expected_hash text;\n\n  v_actual_hash text;\n\nBEGIN\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_published_architecture_private.foundation_certificate\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT *\n  INTO STRICT v_foundation\n\n  FROM\n    hotels_published_architecture_private.foundation_certificate\n\n  WHERE id=1;\n\n\n  /*\n   * Preserve every historical 114489 catalog invariant except\n   * the final \"helpers == actual_catalog()\" comparison.\n   *\n   * That exact comparison necessarily becomes stale after the\n   * legitimate 114493 trigger/catalog evolution.\n   */\n  IF\n    v_foundation.entrypoints->>''epoch''\n      IS DISTINCT FROM ''2''\n\n    OR v_foundation.entrypoints->>''before_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.predecessors\n        )\n\n    OR v_foundation.entrypoints->>''after_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.helpers\n        )\n\n    OR v_foundation.entrypoints->>''transformation_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.relation_catalog\n        )\n\n    OR r5k_catalog_proof.payment_catalog_is_exact()\n      IS DISTINCT FROM true\n\n    OR v_foundation.relation_catalog->''payment_catalog''\n      IS DISTINCT FROM\n        r5k_catalog_proof.payment_catalog()\n\n  THEN\n    RETURN false;\n  END IF;\n\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_post_114493_private.catalog_epoch_seal_114493\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT\n    contract_version,\n    catalog_snapshot_hash\n\n  INTO STRICT\n    v_contract,\n    v_expected_hash\n\n  FROM\n    hotels_post_114493_private.catalog_epoch_seal_114493\n\n  WHERE id=1;\n\n\n  IF v_contract\n       IS DISTINCT FROM\n       ''hotels_114493_post_conversion_catalog_v2''\n  THEN\n    RETURN false;\n  END IF;\n\n\n  v_actual_hash:=\n    hotels_published_architecture_private.digest(\n      hotels_post_114493_private.catalog_snapshot_114493()\n    );\n\n\n  RETURN\n    v_expected_hash\n      IS NOT DISTINCT FROM\n    v_actual_hash;\n\nEND\n$function$\n","identity":"hotels_post_114493_private.catalog_epoch_is_exact_114493()","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","qualified":"hotels_post_114493_private.catalog_epoch_is_exact_114493","result":"boolean","returns_set":false,"security_definer":true,"strict":false,"volatility":"s"}'::jsonb,false);
 IF hotels_published_architecture_private.digest(predecessor) IS DISTINCT FROM '9a07cc47c5c253f21f9970486cd3577f04c55b65e89892b4a17e950cf45ac0d4' THEN RETURN NULL; END IF;
 RETURN predecessor;
END
$review$;
REVOKE ALL ON FUNCTION hotels_stage30r2_private.normalized_predecessor_catalog() FROM PUBLIC,anon,authenticated,service_role,dashboard_user;
CREATE OR REPLACE TRIGGER hotel_calendar_source_configs_external_guard BEFORE INSERT OR DELETE OR UPDATE ON public.hotel_calendar_source_configs FOR EACH ROW EXECUTE FUNCTION hotels_stage30r2_private.calendar_guard_source();
CREATE OR REPLACE FUNCTION hotels_post_114493_private.catalog_epoch_is_exact_114493()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE

  v_foundation
    hotels_published_architecture_private.foundation_certificate%rowtype;

  v_contract text;

  v_expected_hash text;

  v_actual_hash text;

BEGIN

  IF (
    SELECT count(*)
    FROM
      hotels_published_architecture_private.foundation_certificate
  )<>1
  THEN
    RETURN false;
  END IF;


  SELECT *
  INTO STRICT v_foundation

  FROM
    hotels_published_architecture_private.foundation_certificate

  WHERE id=1;


  /*
   * Preserve every historical 114489 catalog invariant except
   * the final "helpers == actual_catalog()" comparison.
   *
   * That exact comparison necessarily becomes stale after the
   * legitimate 114493 trigger/catalog evolution.
   */
  IF
    v_foundation.entrypoints->>'epoch'
      IS DISTINCT FROM '2'

    OR v_foundation.entrypoints->>'before_hash'
      IS DISTINCT FROM
        hotels_published_architecture_private.digest(
          v_foundation.predecessors
        )

    OR v_foundation.entrypoints->>'after_hash'
      IS DISTINCT FROM
        hotels_published_architecture_private.digest(
          v_foundation.helpers
        )

    OR v_foundation.entrypoints->>'transformation_hash'
      IS DISTINCT FROM
        hotels_published_architecture_private.digest(
          v_foundation.relation_catalog
        )

    OR r5k_catalog_proof.payment_catalog_is_exact()
      IS DISTINCT FROM true

    OR v_foundation.relation_catalog->'payment_catalog'
      IS DISTINCT FROM
        r5k_catalog_proof.payment_catalog()

  THEN
    RETURN false;
  END IF;


  IF (
    SELECT count(*)
    FROM
      hotels_post_114493_private.catalog_epoch_seal_114493
  )<>1
  THEN
    RETURN false;
  END IF;


  SELECT
    contract_version,
    catalog_snapshot_hash

  INTO STRICT
    v_contract,
    v_expected_hash

  FROM
    hotels_post_114493_private.catalog_epoch_seal_114493

  WHERE id=1;


  IF v_contract
       IS DISTINCT FROM
       'hotels_114493_post_conversion_catalog_v2'
  THEN
    RETURN false;
  END IF;


  v_actual_hash:=
    hotels_published_architecture_private.digest(
      hotels_stage30r2_private.normalized_predecessor_catalog()
    );


  RETURN
    v_expected_hash
      IS NOT DISTINCT FROM
    v_actual_hash;

END
$function$;
RESET ROLE;
SET LOCAL search_path=public,extensions;
SET LOCAL ROLE postgres;
SET LOCAL search_path=pg_catalog;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.quote_core(p jsonb, p_own_order uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE h public.hotels%rowtype; rule public.hotel_room_allocation_rules%rowtype;
 item record; rate public.hotel_room_rates%rowtype; r public.hotel_room_types%rowtype;
 arrival date; departure date; adults integer; children jsonb; guests integer; chosen uuid;
 allocation jsonb:='[]'; price jsonb; total numeric:=0; commission numeric; policy jsonb;
 mode text; ready boolean:=true; stripe jsonb; account text; priced integer; allocated integer;
 extras jsonb:='[]'; extra jsonb; extras_total numeric:=0; selected jsonb;
BEGIN
 IF p IS NULL OR jsonb_typeof(p)<>'object' OR NOT (p?&ARRAY['hotel_id','arrival_date','departure_date','adults','child_ages','room_type_id','selected_extra_ids'])
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(p) k WHERE k NOT IN('hotel_id','arrival_date','departure_date','adults','child_ages','room_type_id','selected_extra_ids'))
 OR p->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 OR p->>'adults' !~ '^[1-8]$' OR jsonb_typeof(p->'adults')<>'number'
 OR jsonb_typeof(p->'child_ages')<>'array' OR jsonb_array_length(p->'child_ages')>7
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(p->'child_ages') a WHERE jsonb_typeof(a)<>'number' OR a::text !~ '^([0-9]|1[0-7])$')
 OR jsonb_typeof(p->'arrival_date')<>'string' OR jsonb_typeof(p->'departure_date')<>'string'
 OR p->>'arrival_date' !~ '^\d{4}-\d{2}-\d{2}$' OR p->>'departure_date' !~ '^\d{4}-\d{2}-\d{2}$'
 OR jsonb_typeof(p->'selected_extra_ids')<>'array' THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_114494_invalid_request'; END IF;
 arrival:=(p->>'arrival_date')::date; departure:=(p->>'departure_date')::date;
 IF arrival::text<>p->>'arrival_date' OR departure::text<>p->>'departure_date'
 OR arrival<(clock_timestamp() AT TIME ZONE 'UTC')::date OR departure-arrival NOT BETWEEN 2 AND 365 THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_114494_invalid_stay'; END IF;
 adults:=(p->>'adults')::integer; children:=p->'child_ages';guests:=adults+jsonb_array_length(children);
 IF guests>8 THEN RAISE EXCEPTION 'hotels_114494_capacity'; END IF;
 SELECT * INTO STRICT h FROM public.hotels WHERE id=(p->>'hotel_id')::uuid;
 IF h.architecture_version<>'rooms_v2' OR h.is_published IS NOT TRUE THEN RAISE EXCEPTION 'hotels_114494_property_unavailable'; END IF;
 IF jsonb_array_length(children)>0 AND (h.children_policy='not_allowed' OR
  (h.children_policy='minimum_age' AND EXISTS(SELECT 1 FROM jsonb_array_elements_text(children) a WHERE a::integer<h.minimum_child_age))) THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_114494_child_policy'; END IF;
 SELECT * INTO STRICT rule FROM public.hotel_room_allocation_rules
 WHERE hotel_id=h.id AND is_active AND review_status='reviewed' AND guests BETWEEN min_guest_count AND max_guest_count;
 IF rule.allocation_mode='customer_choice' THEN
  IF jsonb_typeof(p->'room_type_id')<>'string' THEN RAISE EXCEPTION 'hotels_114494_room_required'; END IF;
  chosen:=(p->>'room_type_id')::uuid;
 ELSIF p->'room_type_id'<>'null'::jsonb THEN RAISE EXCEPTION 'hotels_114494_bundle_selection'; END IF;
 FOR item IN SELECT * FROM public.hotel_room_allocation_rule_items
  WHERE allocation_rule_id=rule.id AND (chosen IS NULL OR room_type_id=chosen) ORDER BY sort_order,id LOOP
  SELECT * INTO STRICT r FROM public.hotel_room_types WHERE id=item.room_type_id AND hotel_id=h.id AND status='active';
  IF item.units_required<>1 OR r.inventory_mode<>'pooled' THEN RAISE EXCEPTION 'hotels_114494_unsupported_target_topology'; END IF;
  IF jsonb_array_length(children)>0 AND (r.children_policy_override='not_allowed' OR
   (coalesce(r.children_policy_override,h.children_policy)='minimum_age' AND EXISTS(SELECT 1 FROM jsonb_array_elements_text(children) a
    WHERE a::integer<coalesce(r.minimum_child_age_override,h.minimum_child_age)))) THEN RAISE EXCEPTION 'hotels_114494_room_child_policy'; END IF;
  allocated:=CASE WHEN chosen IS NOT NULL THEN guests ELSE item.allocated_guest_count END;
  priced:=CASE WHEN chosen IS NOT NULL THEN greatest(2,guests)
    ELSE public.hotel_v2_h3_1p_expected_pricing_guest_count(rule.code,r.id) END;
  IF allocated IS NULL OR priced IS NULL OR allocated>r.max_occupancy THEN RAISE EXCEPTION 'hotels_114494_allocation_invalid'; END IF;
  SELECT * INTO STRICT rate FROM public.hotel_room_rates WHERE hotel_id=h.id AND room_type_id=r.id
   AND rate_plan_id='22e47a63-a630-4fb6-8f43-816f2d3fdc17' AND is_active AND review_status='reviewed';
  price:=public.hotel_v2_admin_c_resolve_price_product(rate.id,arrival,departure,priced);
  IF price->'ok' IS DISTINCT FROM 'true'::jsonb OR price->>'currency' IS DISTINCT FROM 'EUR'
  OR price->'blocking_reasons' IS DISTINCT FROM '[]'::jsonb THEN RAISE EXCEPTION 'hotels_114494_price_unavailable'; END IF;
  allocation:=allocation||jsonb_build_array(jsonb_build_object('room_type_id',r.id,'room_rate_id',rate.id,'rate_plan_id',rate.rate_plan_id,
   'units',1,'allocated_guests',allocated,'pricing_guests',priced,'room_version',r.version,'rate_version',rate.version,
   'stay_total',(price->>'total')::numeric,'nightly_breakdown',price->'nightly_breakdown'));
  total:=total+(price->>'total')::numeric;
  ready:=ready AND hotels_public_booking_114494_private.calendar_ready(r.id,arrival,departure);
 END LOOP;
 IF jsonb_array_length(allocation)<>(CASE WHEN chosen IS NULL THEN 2 ELSE 1 END) THEN RAISE EXCEPTION 'hotels_114494_allocation_invalid'; END IF;
 selected:=p->'selected_extra_ids';
 IF jsonb_array_length(selected)>100 OR EXISTS(SELECT 1 FROM jsonb_array_elements(selected) x WHERE jsonb_typeof(x)<>'string')
 OR (SELECT count(*)<>count(DISTINCT x) FROM jsonb_array_elements_text(selected) x) THEN RAISE EXCEPTION 'hotels_114494_invalid_extras'; END IF;
 IF h.pricing_extras->>'currency' IS DISTINCT FROM 'EUR' OR jsonb_typeof(h.pricing_extras->'items') IS DISTINCT FROM 'array'
 OR EXISTS(SELECT 1 FROM jsonb_array_elements_text(selected) s WHERE NOT EXISTS
   (SELECT 1 FROM jsonb_array_elements(h.pricing_extras->'items') e WHERE e->>'id'=s))
 THEN RAISE EXCEPTION 'hotels_114494_unknown_extra'; END IF;
 FOR extra IN SELECT value FROM jsonb_array_elements(h.pricing_extras->'items') ORDER BY value->>'id' LOOP
  IF extra->>'charge_type' NOT IN('per_stay','per_night','per_person_per_stay','per_person_per_night')
   OR extra->>'amount' !~ '^[0-9]+([.][0-9]{1,2})?$' OR jsonb_typeof(extra->'is_mandatory')<>'boolean' THEN
   RAISE EXCEPTION 'hotels_114494_extra_contract'; END IF;
  IF selected ? (extra->>'id') OR (extra->>'is_mandatory')::boolean THEN
   extra:=extra||jsonb_build_object('total',round((extra->>'amount')::numeric * CASE extra->>'charge_type'
    WHEN 'per_stay' THEN 1 WHEN 'per_night' THEN departure-arrival WHEN 'per_person_per_stay' THEN guests ELSE guests*(departure-arrival) END,2));
   extras_total:=extras_total+(extra->>'total')::numeric;
   extras:=extras||jsonb_build_array(extra);
  END IF;
 END LOOP;
 policy:=public.hotel_v2_h3_2b_commission_policy(h.id);
 IF policy->>'commission_mode'<>'per_allocated_room_per_night' OR policy->>'currency'<>'EUR' OR (policy->>'amount')::numeric<>10 THEN
  RAISE EXCEPTION 'hotels_114494_commission_contract'; END IF;
 commission:=round((policy->>'amount')::numeric*jsonb_array_length(allocation)*(departure-arrival),2);
 stripe:=hotel_stripe_connect_private.authorization_state(h.owner_partner_id);
 SELECT a.account_id INTO account FROM hotel_stripe_connect_private.accounts a
 JOIN hotels_public_booking_114494_private.account_readiness v ON v.partner_id=a.partner_id
  AND v.account_id=a.account_id AND v.account_revision=a.revision
 WHERE a.partner_id=h.owner_partner_id AND a.status='CONNECTED' AND NOT a.revoked
 AND v.charges_enabled AND v.transfers_enabled AND v.verified_at<=clock_timestamp() AND v.expires_at>clock_timestamp()
 AND a.live_mode IS TRUE AND stripe->'enabled'='true'::jsonb AND (SELECT count(*)=1 AND bool_and(s.id=1 AND s.hotel_stripe_connect_enabled) FROM public.site_settings s);
 mode:=CASE WHEN NOT ready THEN 'A' WHEN account IS NULL THEN 'B' ELSE 'C' END;
 IF commission>total+extras_total THEN RAISE EXCEPTION 'hotels_114494_negative_partner_amount'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_public_booking_114494_v1','hotel_id',h.id,'partner_id',h.owner_partner_id,
  'arrival_date',arrival,'departure_date',departure,'adults',adults,'child_ages',children,'allocation',allocation,
  'mode',mode,'calendar_ready',ready,'available',hotels_public_booking_114494_private.available(allocation,arrival,departure,p_own_order),
  'currency','EUR','base_total',total,'extras_total',extras_total,'extras',extras,'gross',total+extras_total,
  'commission',commission,'partner_net',total+extras_total-commission,'commission_fingerprint',policy->>'fingerprint',
  'due_now',CASE mode WHEN 'A' THEN 0 WHEN 'B' THEN commission ELSE total+extras_total END,
  'due_to_partner',CASE mode WHEN 'C' THEN 0 ELSE total+extras_total-commission END,'account_id',account);
END $function$;
RESET ROLE;
SET LOCAL search_path=pg_catalog;
SET LOCAL ROLE postgres;
SET LOCAL search_path=pg_catalog;
CREATE SCHEMA hotels_stage34_reconcile_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA hotels_stage34_reconcile_private FROM PUBLIC,anon,authenticated,service_role,dashboard_user;
CREATE FUNCTION hotels_stage34_reconcile_private.sync_paid_status() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $stage34_reconcile$
DECLARE v_authority jsonb; v_booking public.hotel_bookings%rowtype;
 v_f public.partner_service_fulfillments%rowtype; v_partner uuid; v_n integer;
BEGIN
 IF TG_OP<>'UPDATE' OR TG_RELID<>'hotels_public_booking_114494_private.orders'::regclass OR TG_WHEN<>'AFTER' OR TG_LEVEL<>'ROW' THEN
  RAISE EXCEPTION 'stage34_trigger_scope'; END IF;
 IF NEW.status IS NOT DISTINCT FROM OLD.status OR NEW.mode NOT IN('B','C')
 OR NEW.status NOT IN('confirmed','payment_failed','expired','compensation_required','compensated') THEN RETURN NEW; END IF;
 IF NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes s WHERE s.quote_id=NEW.id) THEN RETURN NEW; END IF;
 IF (NEW.id,NEW.booking_id,NEW.mode,NEW.hold_id,NEW.account_id) IS DISTINCT FROM (OLD.id,OLD.booking_id,OLD.mode,OLD.hold_id,OLD.account_id)
 THEN RAISE EXCEPTION 'stage34_order_identity'; END IF;
 SELECT q.authority INTO STRICT v_authority FROM hotels_public_booking_114494_private.quotes q WHERE q.id=NEW.id;
 IF v_authority->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' OR v_authority->>'mode' IS DISTINCT FROM NEW.mode OR v_authority->>'account_id' IS DISTINCT FROM NEW.account_id THEN RAISE EXCEPTION 'stage34_paid_quote_scope'; END IF;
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
$stage34_reconcile$;
REVOKE ALL ON FUNCTION hotels_stage34_reconcile_private.sync_paid_status() FROM PUBLIC,anon,authenticated,service_role,dashboard_user;
CREATE TRIGGER hotels_stage34_paid_status_reconcile AFTER UPDATE OF status ON hotels_public_booking_114494_private.orders FOR EACH ROW EXECUTE FUNCTION hotels_stage34_reconcile_private.sync_paid_status();
RESET ROLE;
SET LOCAL search_path=public,extensions;
SET LOCAL search_path=pg_catalog;
DO $stage36_after$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF ((hotels_post_114493_private.catalog_epoch_is_exact_114493() IS TRUE)
 AND (hotels_public_booking_114494_private.public_booking_state() IS FALSE)
 AND (hotels_published_architecture_private.digest(hotels_post_114493_private.catalog_snapshot_114493())='60c1324825d091034a89974bfd382b63d8dcbf238d90c0b371c398f4a8a8e30f')
 AND ((SELECT count(*)=22 AND bool_and(p.oid IS NOT NULL AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=x.pin) FROM (VALUES ('hotel_stripe_connect_private.authorization_state(uuid)','23d55b3b97ee8893d2b464d9ea688af47827dbd9dd6570cea585346291e96fcb'),('hotels_public_booking_114494_private.available(jsonb,date,date,uuid)','fed2be31577d5e23b8a69bd45ec9ac48a3f3437d10d9a288b4757241de1dda44'),('hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)','e1d3f65d15188cc2c2cfa70285413263ca9d20ee05cf189cd21650d8d235925b'),('hotels_public_booking_114494_private.calendar_ready(uuid,date,date)','3fc14bc0e1f15f10bf9e80c1b5319ac2b07bdc11bcf6eab024d058caa0abf697'),('hotels_public_booking_114494_private.compensate_core(uuid)','3f910856d7cae629babc076879dcbf18c6b12615fe91b8a2da10980ba0d0dbf3'),('hotels_public_booking_114494_private.confirm_core(uuid)','0821a063e122cf068546e6e0b092531d94721897cf3e9abbb30602b82bb1ecba'),('hotels_public_booking_114494_private.expire_core(uuid)','40ecdf9355ff5b5a94e7a09962c92f3ea0f72b6bfee4bc67dbe5efe85032afc5'),('hotels_public_booking_114494_private.finish_job_core(uuid,uuid,boolean,text,text)','ba8fc9e92d5e2d14c0fcbce7f43756ce436abfc900c33429fd6bd7b06bb86941'),('hotels_public_booking_114494_private.issue_quote(jsonb)','5fd856b61e4fc3f41da9198354c0dd6fe3eeea303994a1ca418ee04619634fd1'),('hotels_public_booking_114494_private.payment_core(jsonb)','af20da1d770f35792f2481aa9c92275bee243a10ea2c62e042a60c57cb9eda26'),('hotels_public_booking_114494_private.quote_core(jsonb,uuid)','413576f94be7e9c0761fcea6e54c1bd81c2d44ce6614d5dbd4e706d4b323e74c'),('hotels_public_booking_114494_private.release_hold(uuid,text)','571ef4ca7939a8fd4d4944303d6c081525c30f3ac4f9d195b1c6088fa6f72710'),('hotels_public_booking_114494_private.require_safety()','e3e1c2fa437da67ae058d9683b0476f1450a4d3c7ecaeb40c8132e427db4710c'),('hotels_public_booking_114494_private.require_service()','5fbcebf2f8c2747183937409f5e3fcbc0e57f03ab623fed7fb328a11e4d03774'),('hotels_public_booking_114494_private.source_hash(uuid)','865ff1bebc38acfd14a5157c233d78fc28fbf23090dbea3cb893114ea9848e13'),('hotels_public_booking_114494_private.status_core(uuid)','8d5774f5c7d581c237371a0d00451c53224d7f5c7d3f3bd3e05e57a239bbb8d7'),('public.hotel_v2_admin_approve_calendar_coverage_114494(uuid,bigint,date,date,text,boolean)','ed81943a493f90c29ab7c3dd4e6a529bce9648095450c7d238086f374e4b444f'),('public.hotel_v2_admin_set_partner_stripe_onboarding_authorization(uuid,boolean,bigint,uuid,text)','10e1a64961f129ef145736b21119774d6c665b77b467510c551042bfc07523d7'),('public.hotel_v2_external_calendar_guard_source()','420566d02e827709d6b0cf3e5f671216ef10789beb9b693b4df70314a48c5fba'),('public.hotel_v2_service_verify_stripe_account_114494(uuid,text,bigint,boolean,boolean)','31e51481d9f2d55f033a3430b9b85646c1e8d975cf0e123568dabb199b87e02c'),('hotels_post_114493_private.catalog_epoch_is_exact_114493()','63467166bf403a5c5da47f290aa71ea8535f226bdff7a750d330e3f086cc24e4'),('hotels_post_114489_private.predecessor_flag_exact_114490(text,boolean)','01ed5f17f625016ff3e1b684a71c938eed07272d12888105737751263c922b1f')) x(signature,pin) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(x.signature)))
 AND ((SELECT count(*)=2 FROM supabase_migrations.schema_migrations WHERE version IN('20260811449300','20260811449400')))
 AND ((SELECT count(*)=2 FROM public.hotel_room_types WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND status='active'))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.quotes))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_events))
 AND (NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'))
 AND (NOT EXISTS(SELECT 1 FROM public.hotel_booking_room_allocations WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'))
 AND (NOT EXISTS(SELECT 1 FROM public.hotel_calendar_source_configs WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND source_type<>'manual'))
 AND (NOT EXISTS(SELECT 1 FROM hotel_stripe_connect_private.accounts))
 AND ((SELECT count(*)=1 AND bool_and(id=1 AND hotel_rooms_v2_enabled AND hotel_external_sync_enabled AND NOT hotel_instant_booking_enabled AND hotel_stripe_connect_enabled) FROM public.site_settings))
 AND ((SELECT count(*)=2 FROM supabase_migrations.schema_migrations WHERE version IN('20260811449600','20260811449700')))
 AND ((SELECT count(*)=1 FROM hotels_calendar_direct_114496_private.pilot_gate WHERE singleton AND NOT enabled))
 AND ((SELECT count(*)=1 FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton AND NOT request_mode_enabled))
 AND (hotels_paid_release_v1_private.enabled() IS FALSE)
 AND ((SELECT count(*)=1 FROM hotels_cancel_v1_private.gate WHERE singleton AND NOT enabled))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders))
 AND (NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.decision_delivery))
 AND (NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes))
 AND (NOT EXISTS(SELECT 1 FROM hotels_cancel_v1_private.receipts))
 AND (NOT EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery))
 AND (NOT has_schema_privilege('anon','hotels_calendar_direct_114496_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_calendar_direct_114496_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_calendar_direct_114496_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_public_booking_114497_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_public_booking_114497_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_public_booking_114497_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_paid_release_v1_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_paid_release_v1_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_paid_release_v1_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_cancel_v1_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_cancel_v1_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_cancel_v1_private','USAGE'))
 AND (NOT has_schema_privilege('anon','hotels_stay_notice_v1_private','USAGE'))
 AND (NOT has_schema_privilege('authenticated','hotels_stay_notice_v1_private','USAGE'))
 AND (NOT has_schema_privilege('service_role','hotels_stay_notice_v1_private','USAGE'))
 AND (to_regprocedure('public.hotel_v2_service_claim_paid_job_v2()') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_claim_paid_job_v2()','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_defer_paid_job_v2(uuid,uuid)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_register_recovered_checkout_v2(uuid,uuid,uuid,text,bigint)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_paid_context_v2(uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_paid_context_v2(uuid)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_finish_paid_job_v3(uuid,uuid,boolean,text,text)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_finalize_live_payment_v1(jsonb)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_finalize_live_payment_v1(jsonb)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_claim_stay_notice_v1(uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_claim_stay_notice_v1(uuid)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_finish_stay_notice_v1(uuid,uuid,boolean)','EXECUTE'))
 AND (to_regprocedure('public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)') IS NOT NULL)
 AND (NOT has_function_privilege('anon','public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege('authenticated','public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (has_function_privilege('service_role','public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (NOT has_function_privilege(0::oid,'public.hotel_v2_service_skip_paid_pending_notice_v1(uuid)','EXECUTE'))
 AND (to_regnamespace('hotels_stage30r2_private') IS NOT NULL)
 AND (to_regnamespace('hotels_stage34_reconcile_private') IS NOT NULL)) IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage36_release_scope_not_exact'; END IF;
END $stage36_after$;
DO $stage35_quote_check$
BEGIN
 IF (SELECT count(*) FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_public_booking_114494_private.quote_core(jsonb,uuid)') AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='413576f94be7e9c0761fcea6e54c1bd81c2d44ce6614d5dbd4e706d4b323e74c' AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='730e95d3ae963b9960a6a5dbd586be30f44bc709ca3ca0462642790490453b29')<>1 THEN RAISE EXCEPTION 'stage35_quote_exact_definition'; END IF;
END $stage35_quote_check$;
DO $stage30_candidate_integrity$ BEGIN IF NOT coalesce(((SELECT count(*)=1 AND bool_and(n.nspowner='postgres'::regrole AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x WHERE x.grantee<>n.nspowner)) FROM pg_namespace n WHERE n.nspname='hotels_stage30r2_private') AND (SELECT count(*)=2 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='hotels_stage30r2_private') AND (SELECT count(*)=0 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='hotels_stage30r2_private') AND (SELECT count(*)=1 AND bool_and(p.proowner='postgres'::regrole AND p.prosecdef AND p.provolatile='v' AND p.proparallel='u' AND NOT p.proisstrict AND NOT p.proleakproof AND NOT p.proretset AND p.prokind='f' AND p.prorettype='trigger'::regtype AND p.prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql') AND p.proconfig=ARRAY['search_path=pg_catalog, public'] AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='598940fb395829964ed1c62fc9010ddeb6d840cb9f5b9b8de40edd5159623322' AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='b35bfeec077c10ca1ea3a8a160ac9ca8599cc9bc8cacd515f1053f81ea844eb5' AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x WHERE x.grantee<>p.proowner)) FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_stage30r2_private.calendar_guard_source()')) AND (SELECT count(*)=1 AND bool_and(t.tgenabled='O' AND NOT t.tgisinternal AND t.tgfoid=to_regprocedure('hotels_stage30r2_private.calendar_guard_source()')) FROM pg_trigger t WHERE t.tgrelid=to_regclass('public.hotel_calendar_source_configs') AND t.tgname='hotel_calendar_source_configs_external_guard') AND (SELECT count(*)=1 AND bool_and(p.proowner='postgres'::regrole AND p.prosecdef AND p.provolatile='s' AND p.proconfig=ARRAY['search_path=pg_catalog, pg_temp'] AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='a3b257dc52e20272dc5fbe550edadc8096641f15584080a39b0e30af70230965' AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x WHERE x.grantee<>p.proowner)) FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_stage30r2_private.normalized_predecessor_catalog()'))),false) OR hotels_published_architecture_private.digest(hotels_stage30r2_private.normalized_predecessor_catalog()) IS DISTINCT FROM '9a07cc47c5c253f21f9970486cd3577f04c55b65e89892b4a17e950cf45ac0d4' OR hotels_published_architecture_private.digest(hotels_post_114493_private.catalog_snapshot_114493()) IS DISTINCT FROM '60c1324825d091034a89974bfd382b63d8dcbf238d90c0b371c398f4a8a8e30f' OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'stage30_candidate_catalog_integrity'; END IF; PERFORM hotels_public_booking_114494_private.require_safety(); IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RAISE EXCEPTION 'stage30_candidate_public_gate'; END IF; END $stage30_candidate_integrity$;
DO $stage34_commit_integrity$
BEGIN
 IF (SELECT count(*) FROM pg_namespace n WHERE n.nspname='hotels_stage34_reconcile_private' AND n.nspowner='postgres'::regrole AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x WHERE x.grantee<>n.nspowner))<>1
 OR (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='hotels_stage34_reconcile_private')<>1
 OR (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='hotels_stage34_reconcile_private')<>0
 OR (SELECT count(*) FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_stage34_reconcile_private.sync_paid_status()') AND p.proowner='postgres'::regrole AND p.prosecdef AND p.prorettype='trigger'::regtype AND p.provolatile='v' AND p.proparallel='u' AND NOT p.proisstrict AND NOT p.proleakproof AND NOT p.proretset AND p.proconfig=ARRAY['search_path=pg_catalog'] AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='458f66dca926fcad76cb4c11549faf6ffa3dbe3037c56e6f4e677775a2d5d700' AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x WHERE x.grantee<>p.proowner))<>1
 OR (SELECT count(*) FROM pg_trigger t WHERE t.tgrelid='hotels_public_booking_114494_private.orders'::regclass AND t.tgname='hotels_stage34_paid_status_reconcile' AND t.tgfoid=to_regprocedure('hotels_stage34_reconcile_private.sync_paid_status()') AND t.tgenabled='O' AND NOT t.tgisinternal AND t.tgtype=17 AND t.tgnargs=0 AND t.tgqual IS NULL AND t.tgattr::text=(SELECT a.attnum::text FROM pg_attribute a WHERE a.attrelid=t.tgrelid AND a.attname='status' AND NOT a.attisdropped))<>1
 THEN RAISE EXCEPTION 'stage34_reconcile_contract'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RAISE EXCEPTION 'stage34_original_safety'; END IF;
END $stage34_commit_integrity$;
DO $stage36_legacy_verify$ BEGIN IF (SELECT hotels_public_booking_114494_private.digest(jsonb_build_object('bookings',(SELECT coalesce(jsonb_agg(to_jsonb(b) ORDER BY b.id),'[]'::jsonb) FROM public.hotel_bookings b WHERE b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid),'fulfillments',(SELECT coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.id),'[]'::jsonb) FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.resource_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid)))) IS DISTINCT FROM current_setting('stage36.legacy_digest',true) THEN RAISE EXCEPTION 'stage36_legacy_data_changed'; END IF; END $stage36_legacy_verify$;
