-- Rollback-only: authentic API role, exact latest real user draft, JS numeric roundtrip.
-- SET LOCAL statement_timeout emulates the function-level budget PostgREST applies before execution.
SET LOCAL statement_timeout='25s';
SET LOCAL TimeZone='UTC';
DO $setup$
DECLARE r public.hotel_partner_workspace_plan_reviews%rowtype; a uuid;
BEGIN
 SELECT * INTO STRICT r FROM public.hotel_partner_workspace_plan_reviews WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND reviewed_plan#>>'{operations,0,entity}'='room_photos' ORDER BY created_at DESC LIMIT 1;
 SELECT id INTO STRICT a FROM public.profiles WHERE is_admin=true ORDER BY id LIMIT 1;
 PERFORM set_config('cert.actor',r.actor_id::text,true),set_config('cert.admin',a::text,true),set_config('cert.partner',r.partner_id::text,true),set_config('cert.hotel',r.hotel_id::text,true),set_config('cert.intent',((r.reviewed_plan#>'{operations,0}')-ARRAY['expected_original','expected_version'])::text,true),set_config('cert.correlation',gen_random_uuid()::text,true),set_config('cert.idempotency',gen_random_uuid()::text,true);
 PERFORM set_config('request.jwt.claim.sub',r.actor_id::text,true),set_config('request.jwt.claims',jsonb_build_object('sub',r.actor_id,'role','authenticated')::text,true);
END $setup$;
SET LOCAL ROLE authenticated;
SET LOCAL statement_timeout='15s';
DO $preview$
DECLARE w jsonb; d jsonb; a timestamptz:=clock_timestamp(); r jsonb; plan jsonb;
BEGIN
 IF current_user<>'authenticated' THEN RAISE EXCEPTION 'wrong_role'; END IF;
 w:=public.hotel_v2_partner_get_workspace_114493(current_setting('cert.partner')::uuid,current_setting('cert.hotel')::uuid,current_date,current_date+30);
 d:=jsonb_build_object('contract_version','hotels_v2_h3_2b_content_draft_v1','partner_id',current_setting('cert.partner'),'hotel_id',current_setting('cert.hotel'),'access_snapshot_token',w#>>'{assignment,access_snapshot_token}','content_snapshot_token',w->>'content_snapshot_token','intent',current_setting('cert.intent')::jsonb);
 r:=public.hotel_v2_partner_preview_room_photos_stage41(d);plan:=r->'reviewed_plan';
 IF r->>'changed' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'no_changed_preview'; END IF;
 plan:=jsonb_set(plan,'{operations,0,expected_original,bathrooms}',to_jsonb(trim_scale((plan#>>'{operations,0,expected_original,bathrooms}')::numeric)));
 PERFORM set_config('cert.plan',plan::text,true),set_config('cert.preview_ms',round(extract(epoch from clock_timestamp()-a)*1000)::text,true);
END $preview$;
SET LOCAL statement_timeout='25s';
DO $apply$
DECLARE a timestamptz:=clock_timestamp(); r jsonb;
BEGIN
 r:=public.hotel_v2_partner_apply_room_photos_stage41(current_setting('cert.plan')::jsonb,current_setting('cert.correlation')::uuid,current_setting('cert.idempotency')::uuid);
 IF r->>'changed' IS DISTINCT FROM 'true' OR r->>'replayed' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'apply_failed'; END IF;
 PERFORM set_config('cert.apply_ms',round(extract(epoch from clock_timestamp()-a)*1000)::text,true);
END $apply$;
RESET ROLE;
DO $verify$
DECLARE plan jsonb:=current_setting('cert.plan')::jsonb; pid uuid:=(plan->>'review_id')::uuid;
BEGIN
 IF (SELECT count(*) FROM hotels_stage41_media_private.room_photo_proposals WHERE id=pid AND status='pending_admin_review')<>1 THEN RAISE EXCEPTION 'proposal_missing'; END IF;
 IF (SELECT count(*) FROM hotels_stage41_media_private.review_notices WHERE proposal_id=pid AND status='queued')<>2 THEN RAISE EXCEPTION 'notices_missing'; END IF;
 IF (SELECT count(*) FROM public.admin_notification_jobs j JOIN hotels_stage41_media_private.review_notices n ON j.record_id=n.id::text WHERE n.proposal_id=pid AND j.event='hotel_change_review_stage41')<>2 THEN RAISE EXCEPTION 'jobs_missing'; END IF;
 IF (SELECT gallery FROM public.hotel_room_types WHERE id=(plan#>>'{operations,0,id}')::uuid) IS DISTINCT FROM plan#>'{operations,0,expected_original,gallery}' THEN RAISE EXCEPTION 'gallery_changed'; END IF;
 PERFORM set_config('request.jwt.claim.sub',current_setting('cert.admin'),true),set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('cert.admin'),'role','authenticated')::text,true);
END $verify$;
SET LOCAL ROLE authenticated;
DO $decision$
DECLARE a timestamptz:=clock_timestamp(); plan jsonb:=current_setting('cert.plan')::jsonb; r jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(public.hotel_v2_admin_get_room_photo_proposals_stage41(current_setting('cert.hotel')::uuid)) x WHERE x->>'id'=plan->>'review_id') THEN RAISE EXCEPTION 'admin_inbox_missing'; END IF;
 r:=public.hotel_v2_admin_decide_room_photo_proposal_stage41((plan->>'review_id')::uuid,(plan#>>'{operations,0,expected_version}')::bigint,'reject','Rollback-only production certification',gen_random_uuid());
 IF r->>'status' IS DISTINCT FROM 'rejected' THEN RAISE EXCEPTION 'admin_decision_failed'; END IF;
 PERFORM set_config('cert.decision_ms',round(extract(epoch from clock_timestamp()-a)*1000)::text,true);
END $decision$;
RESET ROLE;
SELECT true as real_role_pass,true as proposal_created,true as two_outbox_jobs,true as admin_inbox_and_reject_pass,current_setting('cert.preview_ms')::int as preview_ms,current_setting('cert.apply_ms')::int as apply_ms,current_setting('cert.decision_ms')::int as reject_ms,hotels_post_114493_private.catalog_epoch_is_exact_114493() as history_exact,not hotels_public_booking_114494_private.public_booking_state() as public_off;
ROLLBACK;