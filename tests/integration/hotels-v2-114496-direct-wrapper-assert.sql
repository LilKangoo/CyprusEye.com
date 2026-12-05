\set ON_ERROR_STOP on
-- Only after exact new wrapper objects have been extracted from the draft
-- into this disposable test DB. This is NOT a native full-migration test.
DO $acl$
BEGIN
 IF (SELECT count(*) FROM hotels_calendar_direct_114496_private.pilot_gate WHERE NOT enabled)<>1
 OR NOT EXISTS(SELECT FROM pg_class WHERE oid='hotels_calendar_direct_114496_private.pilot_gate'::regclass
   AND relrowsecurity AND relforcerowsecurity)
 OR has_schema_privilege('authenticated','hotels_calendar_direct_114496_private','USAGE')
 OR has_function_privilege('anon','public.hotel_v2_partner_apply_external_calendar_direct_114496(jsonb,uuid,uuid,text)','EXECUTE')
 OR has_function_privilege('service_role','public.hotel_v2_partner_apply_external_calendar_direct_114496(jsonb,uuid,uuid,text)','EXECUTE')
 OR has_function_privilege('anon','public.hotel_v2_partner_external_calendar_direct_capability_114496(uuid,uuid)','EXECUTE')
 OR has_function_privilege('service_role','public.hotel_v2_partner_external_calendar_direct_capability_114496(uuid,uuid)','EXECUTE')
 OR NOT has_function_privilege('authenticated','public.hotel_v2_partner_apply_external_calendar_direct_114496(jsonb,uuid,uuid,text)','EXECUTE')
 OR NOT has_function_privilege('authenticated','public.hotel_v2_partner_external_calendar_direct_capability_114496(uuid,uuid)','EXECUTE')
 THEN RAISE EXCEPTION 'wrapper_acl_invalid'; END IF;
END $acl$;

BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
DO $off$
DECLARE h constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
 p constant uuid:='40000000-0000-4000-8000-000000000001';
 c constant uuid:='50000000-0000-4000-8000-000000000001';
 plan jsonb;
BEGIN
 plan:=jsonb_build_object('hotel_id',h,'partner_id',p,'operations',
 jsonb_build_array(jsonb_build_object('entity','calendar_source','action','create')));
 IF public.hotel_v2_partner_external_calendar_direct_capability_114496(p,h)->'can_apply' IS DISTINCT FROM 'false'::jsonb
 THEN RAISE EXCEPTION 'gate_not_disabled'; END IF;
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan,c,c,NULL);
   RAISE EXCEPTION 'gate_off_write_allowed';
 EXCEPTION WHEN insufficient_privilege THEN
   IF SQLERRM<>'hotels_114496_direct_disabled' THEN RAISE; END IF;
 END;
END $off$;
RESET ROLE;
COMMIT;
\echo DIRECT_OFF_BY_DEFAULT=PASS

-- ONLY this ephemeral fixture changes its private pilot switch.
UPDATE hotels_calendar_direct_114496_private.pilot_gate SET enabled=true;
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
DO $on$
DECLARE h constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
 p constant uuid:='40000000-0000-4000-8000-000000000001';
 c constant uuid:='50000000-0000-4000-8000-000000000001';
 wrong constant uuid:='60000000-0000-4000-8000-000000000001';
 plan jsonb; op record; url text;
BEGIN
 IF public.hotel_v2_partner_external_calendar_direct_capability_114496(p,h)->'can_apply' IS DISTINCT FROM 'true'::jsonb
 THEN RAISE EXCEPTION 'gate_not_enabled_in_fixture'; END IF;
 FOR op IN SELECT * FROM (VALUES
 ('calendar_source','create',false),('calendar_source','update',false),
 ('calendar_source','enable',false),('calendar_source','disable',false),
 ('ical_secret','set',true),('ical_secret','rotate',true),('ical_secret','clear',false),
 ('calendar_sync','trigger',false)) t(entity,action,needs_url)
 LOOP
   plan:=jsonb_build_object('hotel_id',h,'partner_id',p,'operations',
     jsonb_build_array(jsonb_build_object('entity',op.entity,'action',op.action)));
   url:=CASE WHEN op.needs_url THEN 'https://calendar.example.invalid/fixture.ics' END;
   IF public.hotel_v2_partner_apply_external_calendar_direct_114496(plan,c,c,url)->'fixture_delegated' IS DISTINCT FROM 'true'::jsonb
   THEN RAISE EXCEPTION 'operation_not_delegated'; END IF;
 END LOOP;
 plan:=jsonb_build_object('hotel_id',h,'partner_id',p,'operations',
 jsonb_build_array(jsonb_build_object('entity','calendar_source','action','create')));
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan||jsonb_build_object('hotel_id',wrong),c,c,NULL);
   RAISE EXCEPTION 'cross_hotel_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_114496_pilot_access_denied' THEN RAISE; END IF; END;
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan||jsonb_build_object('partner_id',wrong),c,c,NULL);
   RAISE EXCEPTION 'foreign_partner_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'fixture_membership_denied' THEN RAISE; END IF; END;
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan,c,c,'https://calendar.example.invalid/fixture.ics');
   RAISE EXCEPTION 'url_on_non_secret_allowed';
 EXCEPTION WHEN invalid_parameter_value THEN IF SQLERRM<>'hotels_v2_calendar_direct_url_scope_invalid_114496' THEN RAISE; END IF; END;
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan||'{"operations":[{"entity":"ical_secret","action":"set"}]}'::jsonb,c,c,NULL);
   RAISE EXCEPTION 'missing_secret_url_allowed';
 EXCEPTION WHEN invalid_parameter_value THEN IF SQLERRM<>'hotels_v2_calendar_direct_url_scope_invalid_114496' THEN RAISE; END IF; END;
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan||'{"operations":[{"entity":"calendar_source","action":"delete"}]}'::jsonb,c,c,NULL);
   RAISE EXCEPTION 'unlisted_operation_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_v2_calendar_direct_action_denied_114496' THEN RAISE; END IF; END;
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan||'{"operations":[]}'::jsonb,c,c,NULL);
   RAISE EXCEPTION 'empty_plan_allowed';
 EXCEPTION WHEN invalid_parameter_value THEN IF SQLERRM<>'hotels_v2_calendar_direct_invalid_plan_114496' THEN RAISE; END IF; END;
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan||'{"stale":true}'::jsonb,c,c,NULL);
   RAISE EXCEPTION 'stale_plan_accepted';
 EXCEPTION WHEN SQLSTATE 'PT409' THEN IF SQLERRM<>'fixture_stale' THEN RAISE; END IF; END;
 PERFORM set_config('request.jwt.claim.sub',wrong::text,true);
 BEGIN
   PERFORM public.hotel_v2_partner_external_calendar_direct_capability_114496(p,h);
   RAISE EXCEPTION 'unassigned_actor_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'fixture_membership_denied' THEN RAISE; END IF; END;
 PERFORM set_config('request.jwt.claim.sub','',true);
 BEGIN
   PERFORM public.hotel_v2_partner_apply_external_calendar_direct_114496(plan,c,c,NULL);
   RAISE EXCEPTION 'anonymous_subject_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_v2_calendar_direct_auth_required_114496' THEN RAISE; END IF; END;
END $on$;
RESET ROLE;
COMMIT;
\echo EIGHT_ACTIONS_AND_DENIED_WRITES=PASS

UPDATE hotels_post_114493_private.test_state SET can_manage=false;
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
DO $revoked$
BEGIN
 BEGIN
   PERFORM public.hotel_v2_partner_external_calendar_direct_capability_114496(
    '40000000-0000-4000-8000-000000000001','9b6d99a0-923a-4fbc-be54-c066e856e6ca');
   RAISE EXCEPTION 'revoked_capability_allowed';
 EXCEPTION WHEN insufficient_privilege THEN IF SQLERRM<>'hotels_114496_pilot_access_denied' THEN RAISE; END IF; END;
END $revoked$;
RESET ROLE;
COMMIT;

DO $calls$
BEGIN
 IF (SELECT count(*) FROM hotels_post_114493_private.fixture_calls)<>8
 OR (SELECT count(*) FROM hotels_post_114493_private.fixture_calls WHERE has_url)<>2
 THEN RAISE EXCEPTION 'unexpected_delegation_side_effect'; END IF;
END $calls$;
\echo SYNTHETIC_WRAPPER_ACCESS_AND_URL_SCOPE=PASS
\echo NATIVE_MIGRATION_AND_REAL_114493_HELPER=NOT_TESTED
