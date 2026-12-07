SET LOCAL search_path=pg_catalog;
SET LOCAL TimeZone='UTC';
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='90s';
DO $gate$
BEGIN
 IF to_regprocedure('hotels_stage41_media_private.restore_room_review(jsonb)') IS NOT NULL OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_partner_apply_room_photos_stage41(jsonb,uuid,uuid)'::regprocedure) IS DISTINCT FROM '7f72c80bebb53db562e40b63cf53d499'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_stage41_media_private.prepare_room_apply(text,jsonb,uuid,uuid,text)'::regprocedure) IS DISTINCT FROM '0020f801f1f0a6e7ee65640b09c1bf51'
 THEN RAISE EXCEPTION 'stage41_browser_fix_predecessor_mismatch'; END IF;
 PERFORM hotels_stage40_property_private.assert_ready();
END $gate$;
-- Restore exact server-reviewed bytes after checking semantic equality, including every field and numeric value.
CREATE FUNCTION hotels_stage41_media_private.restore_room_review(p_plan jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE r public.hotel_partner_workspace_plan_reviews%rowtype;
BEGIN
 IF auth.uid() IS NULL OR jsonb_typeof(p_plan) IS DISTINCT FROM 'object'
 OR p_plan->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 OR p_plan#>>'{operations,0,entity}' IS DISTINCT FROM 'room_photos'
 OR coalesce(p_plan->>'review_id','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 THEN RAISE EXCEPTION USING errcode='42501',message='stage41_room_review_scope_required'; END IF;
 SELECT * INTO r FROM public.hotel_partner_workspace_plan_reviews
 WHERE id=(p_plan->>'review_id')::uuid AND actor_id=auth.uid()
 AND hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND domain='content';
 IF NOT FOUND OR r.reviewed_plan IS DISTINCT FROM p_plan
 OR r.plan_fingerprint IS DISTINCT FROM p_plan->>'plan_fingerprint'
 OR public.hotel_v2_h3_2b_hash(r.reviewed_plan-'plan_fingerprint') IS DISTINCT FROM r.plan_fingerprint
 THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_room_review_not_exact'; END IF;
 RETURN r.reviewed_plan;
END $fn$;
REVOKE ALL ON FUNCTION hotels_stage41_media_private.restore_room_review(jsonb) FROM PUBLIC,anon,authenticated,service_role;
DO $patch$
DECLARE s text; anchor constant text:='c:=hotels_stage41_media_private.prepare_room_apply(';
BEGIN
 SELECT pg_get_functiondef('public.hotel_v2_partner_apply_room_photos_stage41(jsonb,uuid,uuid)'::regprocedure) INTO s;
 IF (length(s)-length(replace(s,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'stage41_patch_anchor'; END IF;
 s:=replace(s,anchor,'p_reviewed_plan:=hotels_stage41_media_private.restore_room_review(p_reviewed_plan);'||chr(10)||' op:=p_reviewed_plan->''operations''->0;'||chr(10)||' '||anchor);
 EXECUTE s;
END $patch$;
SELECT hotels_stage40_property_private.assert_ready();
NOTIFY pgrst,'reload schema';