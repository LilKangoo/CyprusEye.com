-- Stage 41: pilot room gallery approval, exact reviewed plans, Admin notices.
-- Manual review candidate: apply atomically only with the matching frontend and notification worker.
BEGIN;
SET LOCAL search_path=pg_catalog;
SET LOCAL TimeZone='UTC';
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='90s';
DO $gate$
BEGIN
 IF to_regnamespace('hotels_stage41_media_private') IS NOT NULL
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_partner_preview_content_plan_stage40(jsonb)'::regprocedure) IS DISTINCT FROM '43e6b7d448aa8f001b8f5e3b49edef88'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='hotels_stage40_property_private.prepare_content_apply(text,jsonb,uuid,uuid,text)'::regprocedure) IS DISTINCT FROM '2cd3003dd9e92b0c3791125b6af0f40c'
 THEN RAISE EXCEPTION 'stage41_predecessor_mismatch'; END IF;
 PERFORM hotels_stage40_property_private.assert_ready();
END
$gate$;
CREATE SCHEMA hotels_stage41_media_private;
REVOKE ALL ON SCHEMA hotels_stage41_media_private FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE hotels_stage41_media_private.room_photo_proposals (
 id uuid PRIMARY KEY,
 hotel_id uuid NOT NULL,
 room_id uuid NOT NULL,
 assignment_id uuid NOT NULL,
 partner_id uuid NOT NULL,
 actor_id uuid NOT NULL,
 permission_version bigint NOT NULL,
 expected_room_version bigint NOT NULL,
 before_gallery jsonb NOT NULL CHECK(jsonb_typeof(before_gallery)='array'),
 after_gallery jsonb NOT NULL CHECK(jsonb_typeof(after_gallery)='array'),
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 500),
 status text NOT NULL DEFAULT 'pending_admin_review' CHECK(status IN ('pending_admin_review','accepted','rejected')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 decision_actor uuid,
 decision_reason text,
 decided_at timestamptz,
 decision_correlation_id uuid UNIQUE,
 CHECK(before_gallery<>after_gallery)
);
CREATE UNIQUE INDEX stage41_room_one_pending ON hotels_stage41_media_private.room_photo_proposals(room_id) WHERE status='pending_admin_review';
ALTER TABLE hotels_stage41_media_private.room_photo_proposals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE hotels_stage41_media_private.room_photo_proposals FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE hotels_stage41_media_private.review_notices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK(kind IN ('property','room_photos')),
 proposal_id uuid NOT NULL,
 proposal_version bigint NOT NULL,
 hotel_id uuid NOT NULL,
 room_id uuid,
 channel text NOT NULL CHECK(channel IN ('email','push')),
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','unconfigured','review_required','obsolete')),
 attempt_id uuid,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 completed_at timestamptz,
 UNIQUE(kind,proposal_id,proposal_version,channel)
);
ALTER TABLE hotels_stage41_media_private.review_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE hotels_stage41_media_private.review_notices FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION hotels_stage41_media_private.enqueue_notice(p_kind text,p_proposal uuid,p_version bigint,p_hotel uuid,p_room uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE ch text; nid uuid;
BEGIN
 IF p_hotel IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid THEN RETURN; END IF;
 FOREACH ch IN ARRAY ARRAY['email','push'] LOOP
  INSERT INTO hotels_stage41_media_private.review_notices(kind,proposal_id,proposal_version,hotel_id,room_id,channel)
  VALUES(p_kind,p_proposal,p_version,p_hotel,p_room,ch)
  ON CONFLICT(kind,proposal_id,proposal_version,channel) DO NOTHING RETURNING id INTO nid;
  IF nid IS NOT NULL THEN
   PERFORM public.enqueue_admin_notification('hotels','hotel_change_review_stage41',nid::text,'hotel_change_review_stage41',
    jsonb_build_object('category','hotels','event','hotel_change_review_stage41','table','hotel_change_review_stage41','record_id',nid::text),
    'hotel-change-review-stage41:'||nid::text);
  END IF;
  nid:=NULL;
 END LOOP;
END
$fn$;
CREATE FUNCTION public.hotel_v2_partner_apply_property_notice_stage41(p_reviewed_plan jsonb,p_correlation_id uuid,p_idempotency_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE result jsonb; d public.hotel_partner_property_drafts%rowtype;
BEGIN
 result:=public.hotel_v2_partner_apply_content_plan_stage40(p_reviewed_plan,p_correlation_id,p_idempotency_key);
 IF (result->>'changed')::boolean IS TRUE AND (result->>'replayed')::boolean IS FALSE THEN
  SELECT * INTO STRICT d FROM public.hotel_partner_property_drafts
  WHERE assignment_id=(p_reviewed_plan->>'assignment_id')::uuid AND partner_id=(p_reviewed_plan->>'partner_id')::uuid
   AND hotel_id=(p_reviewed_plan->>'hotel_id')::uuid AND status='pending_admin_review';
  PERFORM hotels_stage41_media_private.enqueue_notice('property',d.id,d.version,d.hotel_id,NULL);
 END IF;
 RETURN result;
END
$fn$;


CREATE FUNCTION hotels_stage41_media_private.room_lock_ready(p_partner uuid,p_hotel uuid,p_entity text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF auth.uid() IS NULL OR p_entity IS DISTINCT FROM 'room_photos'
 OR p_hotel IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 THEN RAISE EXCEPTION USING errcode='42501',message='stage41_room_photos_scope_required'; END IF;
 PERFORM hotels_post_114493_private.access_snapshot_114493(p_partner,p_hotel,'edit_room_photos');
 PERFORM pg_advisory_xact_lock(hashtextextended('hotels-114489:9b6d99a0-923a-4fbc-be54-c066e856e6ca',0));
 PERFORM 1 FROM public.site_settings WHERE id=1 FOR SHARE;
 PERFORM 1 FROM public.hotels WHERE id=p_hotel FOR UPDATE;
 PERFORM hotels_post_114493_private.access_snapshot_114493(p_partner,p_hotel,'edit_room_photos');
 PERFORM hotels_stage40_property_private.assert_ready();
END
$fn$;

-- Reuse the exact deployed Preview and receipt validators. The new lock permits room_photos only.
DO $clone$
DECLARE s text; original text;
BEGIN
 SELECT pg_get_functiondef('public.hotel_v2_partner_preview_content_plan_stage40(jsonb)'::regprocedure) INTO s;
 original:=s;
 s:=replace(s,'public.hotel_v2_partner_preview_content_plan_stage40(', 'public.hotel_v2_partner_preview_room_photos_stage41(');
 s:=replace(s,'hotels_stage40_property_private.partner_lock_ready(', 'hotels_stage41_media_private.room_lock_ready(');
 IF s=original OR strpos(s,'public.hotel_v2_partner_preview_room_photos_stage41(')=0
 OR strpos(s,'hotels_stage41_media_private.room_lock_ready(')=0
 OR strpos(s,'hotels_stage40_property_private.partner_lock_ready(')>0
 THEN RAISE EXCEPTION 'stage41_preview_clone_mismatch'; END IF;
 EXECUTE s;
 SELECT pg_get_functiondef('hotels_stage40_property_private.prepare_content_apply(text,jsonb,uuid,uuid,text)'::regprocedure) INTO s;
 s:=replace(s,'hotels_stage40_property_private.prepare_content_apply(', 'hotels_stage41_media_private.prepare_room_apply(');
 s:=replace(s,'p_capability NOT IN (''edit_property_content'',''edit_property_photos'')','p_capability IS DISTINCT FROM ''edit_room_photos''');
 IF strpos(s,'hotels_stage41_media_private.prepare_room_apply(')=0
 OR strpos(s,'p_capability IS DISTINCT FROM ''edit_room_photos''')=0
 THEN RAISE EXCEPTION 'stage41_prepare_clone_mismatch'; END IF;
 EXECUTE s;
END
$clone$;

CREATE FUNCTION public.hotel_v2_partner_apply_room_photos_stage41(p_reviewed_plan jsonb,p_correlation_id uuid,p_idempotency_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE c jsonb; op jsonb; w jsonb; room_before jsonb; gallery_after jsonb; a jsonb; rid uuid; pid uuid; hid uuid; aid uuid; proposal uuid;
BEGIN
 IF p_reviewed_plan IS NULL OR jsonb_typeof(p_reviewed_plan->'operations') IS DISTINCT FROM 'array'
 OR jsonb_array_length(p_reviewed_plan->'operations')<>1
 THEN RAISE EXCEPTION USING errcode='22023',message='stage41_invalid_room_photo_plan'; END IF;
 op:=p_reviewed_plan->'operations'->0;
 IF op->>'entity' IS DISTINCT FROM 'room_photos' OR op->>'action' IS DISTINCT FROM 'update'
 THEN RAISE EXCEPTION USING errcode='42501',message='stage41_room_photos_scope_required'; END IF;
 pid:=(p_reviewed_plan->>'partner_id')::uuid; hid:=(p_reviewed_plan->>'hotel_id')::uuid;
 PERFORM hotels_stage41_media_private.room_lock_ready(pid,hid,'room_photos');
 c:=hotels_stage41_media_private.prepare_room_apply('content',p_reviewed_plan,p_correlation_id,p_idempotency_key,'edit_room_photos');
 IF (c->>'replayed')::boolean THEN RETURN c->'result'; END IF;
 aid:=(c->'access'->>'assignment_id')::uuid; rid:=(op->>'id')::uuid; proposal:=(c->>'review_id')::uuid;
 w:=public.hotel_v2_partner_get_workspace_114493(pid,hid,current_date,current_date+30);
 IF w->>'content_snapshot_token' IS DISTINCT FROM c->>'domain_snapshot_token'
 THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_room_photo_snapshot_stale'; END IF;
 PERFORM 1 FROM public.hotel_room_types WHERE id=rid AND hotel_id=hid AND status<>'disabled' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='PT404',message='stage41_room_not_editable'; END IF;
 room_before:=public.hotel_v2_h3_2b_room_projection(rid);
 IF room_before IS DISTINCT FROM op->'expected_original' OR (room_before->>'version')::bigint IS DISTINCT FROM (op->>'expected_version')::bigint
 THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_room_photo_version_stale'; END IF;
 gallery_after:=op->'payload'->'gallery';
 IF NOT public.hotel_v2_h3_2b_room_photos_are_valid(hid,rid,aid,op->'payload',room_before)
 OR gallery_after IS NOT DISTINCT FROM room_before->'gallery'
 THEN RAISE EXCEPTION USING errcode='22023',message='stage41_room_photo_gallery_invalid'; END IF;
 IF EXISTS(SELECT 1 FROM hotels_stage41_media_private.room_photo_proposals WHERE room_id=rid AND status='pending_admin_review')
 THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_room_photo_proposal_already_pending'; END IF;
 INSERT INTO hotels_stage41_media_private.room_photo_proposals(id,hotel_id,room_id,assignment_id,partner_id,actor_id,permission_version,expected_room_version,before_gallery,after_gallery,reason)
 VALUES(proposal,hid,rid,aid,pid,auth.uid(),(c->'access'->>'permission_version')::bigint,(room_before->>'version')::bigint,room_before->'gallery',gallery_after,btrim(op->>'reason'));
 -- Preserve the existing reviewed-operation receipt contract. Audit explicitly records a proposal, not publication.
 a:=public.hotel_v2_h3_2b_record_activity(hid,'room_type',rid,'update',
   jsonb_build_object('gallery',room_before->'gallery','publication_unchanged',true),
   jsonb_build_object('proposal_id',proposal,'proposed_gallery',gallery_after,'status','pending_admin_review','publication_unchanged',true),
   p_correlation_id,auth.uid());
 PERFORM hotels_stage41_media_private.enqueue_notice('room_photos',proposal,1,hid,rid);
 PERFORM hotels_stage40_property_private.assert_ready();
 RETURN public.hotel_v2_h3_2b_finish_apply(c,'content',p_correlation_id,p_idempotency_key,a);
END
$fn$;

CREATE FUNCTION public.hotel_v2_partner_get_room_photo_review_stage41(p_partner_id uuid,p_hotel_id uuid,p_room_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE a jsonb; aid uuid; r jsonb; prefix text; pending jsonb; latest text; uploads jsonb;
BEGIN
 IF p_hotel_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid THEN RAISE EXCEPTION USING errcode='42501',message='stage41_room_photos_scope_required'; END IF;
 a:=hotels_post_114493_private.access_snapshot_114493(p_partner_id,p_hotel_id,'edit_room_photos');
 aid:=(a->>'assignment_id')::uuid;
 r:=public.hotel_v2_h3_2b_room_projection(p_room_id);
 IF r IS NULL OR r->>'hotel_id' IS DISTINCT FROM p_hotel_id::text THEN RAISE EXCEPTION USING errcode='42501',message='stage41_room_photos_scope_required'; END IF;
 SELECT jsonb_build_object('id',id,'gallery',after_gallery,'reason',reason,'created_at',created_at) INTO pending
 FROM hotels_stage41_media_private.room_photo_proposals WHERE room_id=p_room_id AND assignment_id=aid AND status='pending_admin_review';
 SELECT status INTO latest FROM hotels_stage41_media_private.room_photo_proposals WHERE room_id=p_room_id AND assignment_id=aid ORDER BY created_at DESC LIMIT 1;
 SELECT 'hotels/'||slug||'/rooms/'||p_room_id::text||'/partner-'||aid::text||'-' INTO prefix FROM public.hotels WHERE id=p_hotel_id;
 SELECT coalesce(jsonb_agg(url ORDER BY created_at DESC),'[]'::jsonb) INTO uploads FROM (
  SELECT 'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/'||o.name AS url,o.created_at
  FROM storage.objects o
  WHERE o.bucket_id='poi-photos' AND left(o.name,length(prefix))=prefix
   AND (o.owner=auth.uid() OR o.owner_id=auth.uid()::text)
   AND o.created_at>=clock_timestamp()-interval '7 days'
   AND substring(o.name from length(prefix)+1)~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[.]webp$'
   AND hotels_v2_private.h3_2b_photo_object_exists(o.name)
   AND NOT (r->'gallery' ? ('https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/'||o.name))
  ORDER BY o.created_at DESC LIMIT 30
 ) q;
 RETURN jsonb_build_object('room_id',p_room_id,'pending',pending,'latest_status',latest,'uploads',uploads);
END
$fn$;

CREATE FUNCTION public.hotel_v2_admin_get_room_photo_proposals_stage41(p_hotel_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 PERFORM public.hotel_v2_h2a_require_admin();
 IF p_hotel_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid THEN RAISE EXCEPTION USING errcode='42501',message='stage41_room_photos_scope_required'; END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'room_id',p.room_id,'room_code',r.code,'room_name',r.name_i18n,'expected_room_version',p.expected_room_version,
 'before_gallery',p.before_gallery,'after_gallery',p.after_gallery,'reason',p.reason,'created_at',p.created_at,
 'stale',r.version IS DISTINCT FROM p.expected_room_version OR r.gallery IS DISTINCT FROM p.before_gallery OR r.status='disabled') ORDER BY p.created_at)
 FROM hotels_stage41_media_private.room_photo_proposals p JOIN public.hotel_room_types r ON r.id=p.room_id AND r.hotel_id=p.hotel_id
 WHERE p.hotel_id=p_hotel_id AND p.status='pending_admin_review'),'[]'::jsonb);
END
$fn$;

CREATE FUNCTION public.hotel_v2_admin_decide_room_photo_proposal_stage41(p_proposal_id uuid,p_expected_room_version bigint,p_decision text,p_reason text,p_correlation_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE p hotels_stage41_media_private.room_photo_proposals%rowtype; r public.hotel_room_types%rowtype; before_state jsonb; after_state jsonb;
BEGIN
 PERFORM public.hotel_v2_h2a_require_admin();
 IF auth.uid() IS NULL OR p_proposal_id IS NULL OR p_correlation_id IS NULL OR p_decision NOT IN ('accept','reject') OR p_decision IS NULL
 OR p_expected_room_version IS NULL OR coalesce(length(btrim(p_reason)),0) NOT BETWEEN 3 AND 500
 THEN RAISE EXCEPTION USING errcode='22023',message='stage41_invalid_admin_decision'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('hotels-114489:9b6d99a0-923a-4fbc-be54-c066e856e6ca',0));
 PERFORM 1 FROM public.site_settings WHERE id=1 FOR SHARE;
 PERFORM 1 FROM public.hotels WHERE id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid FOR UPDATE;
 PERFORM hotels_stage40_property_private.assert_ready();
 SELECT * INTO p FROM hotels_stage41_media_private.room_photo_proposals WHERE id=p_proposal_id FOR UPDATE;
 IF NOT FOUND OR p.hotel_id<>'9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR p.expected_room_version<>p_expected_room_version
 THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_room_photo_proposal_stale'; END IF;
 IF p.status<>'pending_admin_review' THEN
  IF p.decision_correlation_id=p_correlation_id AND p.decision_actor=auth.uid()
    AND p.decision_reason=btrim(p_reason) AND p.status=(CASE p_decision WHEN 'accept' THEN 'accepted' ELSE 'rejected' END)
  THEN RETURN jsonb_build_object('id',p.id,'status',p.status,'replayed',true); END IF;
  RAISE EXCEPTION USING errcode='PT409',message='stage41_room_photo_proposal_terminal';
 END IF;
 SELECT * INTO STRICT r FROM public.hotel_room_types WHERE id=p.room_id AND hotel_id=p.hotel_id FOR UPDATE;
 before_state:=to_jsonb(r);
 IF p_decision='accept' THEN
  IF r.version<>p.expected_room_version OR r.gallery IS DISTINCT FROM p.before_gallery OR r.status='disabled'
  THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_room_photo_version_stale'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.partner_resources ar
   JOIN public.hotel_partner_hotel_permissions pm ON pm.assignment_id=ar.id AND pm.partner_id=ar.partner_id AND pm.hotel_id=ar.resource_id
   JOIN public.partners par ON par.id=ar.partner_id
   JOIN public.partner_users pu ON pu.partner_id=par.id AND pu.user_id=p.actor_id
   WHERE ar.id=p.assignment_id AND ar.partner_id=p.partner_id AND ar.resource_type='hotels' AND ar.resource_id=p.hotel_id
   AND pm.edit_room_photos AND pm.version=p.permission_version AND par.status='active' AND par.can_manage_hotels
   AND (pu.role='owner' OR (pu.role='staff' AND EXISTS(SELECT 1 FROM public.partner_user_resources sr WHERE sr.partner_user_id=pu.id AND sr.resource_type='hotels' AND sr.resource_id=p.hotel_id))))
  THEN RAISE EXCEPTION USING errcode='42501',message='stage41_room_photo_authorization_changed'; END IF;
  IF NOT public.hotel_v2_h3_2b_room_photos_are_valid(p.hotel_id,p.room_id,p.assignment_id,jsonb_build_object('gallery',p.after_gallery),public.hotel_v2_h3_2b_room_projection(p.room_id))
  THEN RAISE EXCEPTION USING errcode='22023',message='stage41_room_photo_gallery_invalid'; END IF;
  UPDATE public.hotel_room_types SET gallery=p.after_gallery WHERE id=p.room_id AND hotel_id=p.hotel_id AND version=p.expected_room_version RETURNING to_jsonb(hotel_room_types.*) INTO after_state;
  IF after_state IS NULL OR after_state-ARRAY['gallery','version','updated_at'] IS DISTINCT FROM before_state-ARRAY['gallery','version','updated_at']
  THEN RAISE EXCEPTION 'stage41_unexpected_room_mutation'; END IF;
 ELSE after_state:=before_state; END IF;
 UPDATE hotels_stage41_media_private.room_photo_proposals SET status=CASE p_decision WHEN 'accept' THEN 'accepted' ELSE 'rejected' END,
 decision_actor=auth.uid(),decision_reason=btrim(p_reason),decided_at=clock_timestamp(),decision_correlation_id=p_correlation_id
 WHERE id=p.id RETURNING * INTO p;
 INSERT INTO public.hotel_activity_log(hotel_id,entity_type,entity_id,action,before_state,after_state,actor_type,actor_id,source,correlation_id)
 VALUES(p.hotel_id,'room_type',p.room_id,'update',jsonb_build_object('gallery',before_state->'gallery','proposal_id',p.id,'status','pending_admin_review'),
 jsonb_build_object('gallery',after_state->'gallery','proposal_id',p.id,'status',p.status,'reason',p.decision_reason),'admin',auth.uid(),'hotels_v2_stage41_room_photo_review',p_correlation_id);
 PERFORM hotels_stage40_property_private.assert_ready();
 RETURN jsonb_build_object('id',p.id,'status',p.status,'replayed',false);
END
$fn$;

-- Notice delivery claims are service-only. Each channel has an independent receipt.
CREATE FUNCTION public.hotel_v2_service_claim_review_notice_stage41(p_notice_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE n hotels_stage41_media_private.review_notices%rowtype; current_pending boolean;
BEGIN
 SELECT * INTO n FROM hotels_stage41_media_private.review_notices WHERE id=p_notice_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('state','missing'); END IF;
 IF n.status<>'queued' THEN RETURN jsonb_build_object('state',CASE WHEN n.status='sending' THEN 'review_required' ELSE n.status END); END IF;
 IF n.kind='property' THEN
  SELECT EXISTS(SELECT 1 FROM public.hotel_partner_property_drafts p WHERE p.id=n.proposal_id AND p.version=n.proposal_version AND p.status='pending_admin_review' AND p.hotel_id=n.hotel_id) INTO current_pending;
 ELSE
  SELECT EXISTS(SELECT 1 FROM hotels_stage41_media_private.room_photo_proposals p WHERE p.id=n.proposal_id AND p.status='pending_admin_review' AND p.hotel_id=n.hotel_id AND p.room_id=n.room_id) INTO current_pending;
 END IF;
 IF NOT current_pending THEN UPDATE hotels_stage41_media_private.review_notices SET status='obsolete',completed_at=clock_timestamp() WHERE id=n.id; RETURN jsonb_build_object('state','obsolete'); END IF;
 UPDATE hotels_stage41_media_private.review_notices SET status='sending',attempt_id=gen_random_uuid() WHERE id=n.id RETURNING * INTO n;
 RETURN jsonb_build_object('state','claimed','id',n.id,'attempt_id',n.attempt_id,'channel',n.channel,'kind',n.kind,'hotel_id',n.hotel_id,'proposal_id',n.proposal_id);
END
$fn$;
CREATE FUNCTION public.hotel_v2_service_finish_review_notice_stage41(p_notice_id uuid,p_attempt_id uuid,p_status text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF p_status IS NULL OR p_status NOT IN ('sent','unconfigured','review_required') THEN RAISE EXCEPTION USING errcode='22023',message='stage41_notice_invalid_status'; END IF;
 UPDATE hotels_stage41_media_private.review_notices SET status=p_status,completed_at=clock_timestamp()
 WHERE id=p_notice_id AND attempt_id=p_attempt_id AND status='sending';
 RETURN FOUND;
END
$fn$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotels_stage41_media_private FROM PUBLIC,anon,authenticated,service_role;
DO $acl$
DECLARE sig text;
BEGIN
 FOREACH sig IN ARRAY ARRAY[
 'public.hotel_v2_partner_apply_property_notice_stage41(jsonb,uuid,uuid)',
 'public.hotel_v2_partner_preview_room_photos_stage41(jsonb)',
 'public.hotel_v2_partner_apply_room_photos_stage41(jsonb,uuid,uuid)',
 'public.hotel_v2_partner_get_room_photo_review_stage41(uuid,uuid,uuid)',
 'public.hotel_v2_admin_get_room_photo_proposals_stage41(uuid)',
 'public.hotel_v2_admin_decide_room_photo_proposal_stage41(uuid,bigint,text,text,uuid)'
 ] LOOP
  EXECUTE 'REVOKE ALL ON FUNCTION '||sig||' FROM PUBLIC,anon,authenticated,service_role';
  EXECUTE 'GRANT EXECUTE ON FUNCTION '||sig||' TO authenticated';
 END LOOP;
 FOREACH sig IN ARRAY ARRAY['public.hotel_v2_service_claim_review_notice_stage41(uuid)','public.hotel_v2_service_finish_review_notice_stage41(uuid,uuid,text)'] LOOP
  EXECUTE 'REVOKE ALL ON FUNCTION '||sig||' FROM PUBLIC,anon,authenticated,service_role';
  EXECUTE 'GRANT EXECUTE ON FUNCTION '||sig||' TO service_role';
 END LOOP;
END
$acl$;
SELECT hotels_stage40_property_private.assert_ready();
NOTIFY pgrst,'reload schema';
COMMIT;
