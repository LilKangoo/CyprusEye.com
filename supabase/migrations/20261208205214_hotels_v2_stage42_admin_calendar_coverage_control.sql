BEGIN;
SET LOCAL lock_timeout='3s';
DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR to_regprocedure('public.hotel_v2_admin_calendar_coverage_stage42(uuid)') IS NOT NULL
 OR to_regprocedure('public.hotel_v2_admin_save_calendar_coverage_stage42(uuid,bigint,bigint,bigint,date,date,text,boolean)') IS NOT NULL
 THEN RAISE EXCEPTION 'coverage_control_precheck'; END IF;
END $guard$;

-- No URL, provider payload or customer data. Preserve explicit coverage authority.
CREATE FUNCTION public.hotel_v2_admin_calendar_coverage_stage42(p_source uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE s public.hotel_calendar_source_configs%rowtype;
 binding bigint; previous hotels_public_booking_114494_private.coverage%rowtype; healthy boolean;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotel_coverage_admin_required'; END IF;
 SELECT * INTO STRICT s FROM public.hotel_calendar_source_configs
 WHERE id=p_source AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 AND room_type_id IS NOT NULL AND source_type IN ('ical','airbnb','booking_com');
 SELECT version INTO binding FROM hotels_v2_private.hotel_external_calendar_source_secrets
 WHERE source_id=s.id AND hotel_id=s.hotel_id AND room_type_id=s.room_type_id;
 SELECT * INTO previous FROM hotels_public_booking_114494_private.coverage WHERE source_id=s.id ORDER BY version DESC LIMIT 1;
 SELECT EXISTS(SELECT 1 FROM hotels_v2_private.hotel_external_calendar_source_state st
 JOIN hotels_v2_private.hotel_external_calendar_sync_runs run ON run.id=st.last_run_id AND run.source_id=st.source_id
 WHERE st.source_id=s.id AND st.consecutive_failures=0 AND st.last_error_code IS NULL
 AND st.last_success_at BETWEEN clock_timestamp()-interval '30 minutes' AND clock_timestamp()
 AND (st.last_failure_at IS NULL OR st.last_failure_at<=st.last_success_at)
 AND run.status='succeeded' AND run.finished_at IS NOT NULL
 AND run.source_version=s.version AND run.binding_version=binding)
 INTO healthy;
 RETURN jsonb_build_object('contract_version','hotel_calendar_coverage_stage42_v1',
  'hotel_id',s.hotel_id,'source_id',s.id,'source_version',s.version,'binding_version',binding,
  'version',coalesce(previous.version,0),'coverage_from',previous.coverage_from,'coverage_until',previous.coverage_until,
  'revoked',coalesce(previous.revoked,false),
  'current',coalesce(previous.version IS NOT NULL AND NOT previous.revoked AND previous.source_version=s.version
    AND previous.binding_version=binding AND previous.source_hash=hotels_public_booking_114494_private.source_hash(s.id),false),
  'can_approve',coalesce(s.is_enabled AND s.review_status='reviewed' AND binding IS NOT NULL AND healthy,false),
  'can_revoke',coalesce(previous.version IS NOT NULL AND NOT previous.revoked AND binding IS NOT NULL,false));
END $fn$;

CREATE FUNCTION public.hotel_v2_admin_save_calendar_coverage_stage42(p_source uuid,p_version bigint,p_source_version bigint,p_binding_version bigint,p_from date,p_until date,p_basis text,p_revoke boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE snapshot jsonb; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotel_coverage_admin_required'; END IF;
 PERFORM 1 FROM public.hotel_calendar_source_configs
 WHERE id=p_source AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='hotel_coverage_scope'; END IF;
 PERFORM 1 FROM hotels_v2_private.hotel_external_calendar_source_secrets WHERE source_id=p_source FOR SHARE;
 snapshot:=public.hotel_v2_admin_calendar_coverage_stage42(p_source);
 IF p_version IS DISTINCT FROM (snapshot->>'version')::bigint
 OR p_source_version IS DISTINCT FROM (snapshot->>'source_version')::bigint
 OR p_binding_version IS NULL OR p_binding_version IS DISTINCT FROM (snapshot->>'binding_version')::bigint
 THEN RAISE EXCEPTION USING errcode='40001',message='hotel_coverage_snapshot_changed'; END IF;
 IF p_revoke IS NULL OR (p_revoke AND snapshot->'can_revoke' IS DISTINCT FROM 'true'::jsonb)
 OR (NOT p_revoke AND snapshot->'can_approve' IS DISTINCT FROM 'true'::jsonb)
 THEN RAISE EXCEPTION 'hotel_coverage_not_ready'; END IF;
 result:=public.hotel_v2_admin_approve_calendar_coverage_114494(p_source,p_version,p_from,p_until,p_basis,p_revoke);
 IF result->>'source_id' IS DISTINCT FROM p_source::text OR (result->>'version')::bigint IS DISTINCT FROM p_version+1
 OR result->'revoked' IS DISTINCT FROM to_jsonb(p_revoke) THEN RAISE EXCEPTION 'hotel_coverage_receipt'; END IF;
 RETURN result;
END $fn$;

REVOKE ALL ON FUNCTION public.hotel_v2_admin_calendar_coverage_stage42(uuid), public.hotel_v2_admin_save_calendar_coverage_stage42(uuid,bigint,bigint,bigint,date,date,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_admin_calendar_coverage_stage42(uuid), public.hotel_v2_admin_save_calendar_coverage_stage42(uuid,bigint,bigint,bigint,date,date,text,boolean) TO authenticated;
DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR has_function_privilege('anon','public.hotel_v2_admin_calendar_coverage_stage42(uuid)','EXECUTE')
 OR has_function_privilege('anon','public.hotel_v2_admin_save_calendar_coverage_stage42(uuid,bigint,bigint,bigint,date,date,text,boolean)','EXECUTE')
 THEN RAISE EXCEPTION 'coverage_control_postcheck'; END IF;
END $guard$;
COMMIT;