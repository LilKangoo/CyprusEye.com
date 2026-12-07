-- Append to candidate in place of its final NOTIFY and COMMIT. NEVER commit this rehearsal.

DO $test$
DECLARE hid constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca'; pid constant uuid:='0a321bfe-da6b-43f6-8e0b-7c68546a8b18';
 actor uuid; uploader uuid; admin_actor uuid; rid uuid; url text; original_gallery jsonb; w jsonb; draft jsonb; preview jsonb; plan jsonb; result jsonb; v_proposal_id uuid; version_before bigint; corr uuid; idem uuid; i int; control jsonb; bad boolean;
BEGIN
 SELECT coalesce(o.owner,nullif(o.owner_id,'')::uuid),split_part(o.name,'/',4)::uuid,
 'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/'||o.name
 INTO STRICT uploader,rid,url FROM storage.objects o
 WHERE o.bucket_id='poi-photos' AND o.name LIKE 'hotels/7-ukow/rooms/%/partner-%' AND o.created_at BETWEEN '2026-12-07 16:35:00+00' AND '2026-12-07 16:37:00+00'
 ORDER BY o.created_at DESC LIMIT 1;
 SELECT id INTO STRICT admin_actor FROM public.profiles WHERE is_admin=true ORDER BY id LIMIT 1;
 SELECT pu.user_id INTO STRICT actor FROM public.partner_users pu WHERE pu.partner_id=pid AND pu.role='owner' AND pu.user_id<>admin_actor ORDER BY pu.id LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',uploader::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',uploader,'role','authenticated')::text,true);
 control:=public.hotel_v2_partner_get_room_photo_review_stage41(pid,hid,rid);
 IF NOT (control->'uploads' ? url) THEN RAISE EXCEPTION 'test_original_upload_not_recovered'; END IF;
 SELECT gallery,version INTO STRICT original_gallery,version_before FROM public.hotel_room_types WHERE id=rid AND hotel_id=hid;
 IF original_gallery ? url THEN RAISE EXCEPTION 'test_photo_already_published'; END IF;
 FOR i IN 1..2 LOOP
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated')::text,true);
  IF auth.uid() IS DISTINCT FROM actor THEN RAISE EXCEPTION 'test_partner_claim_missing'; END IF;
  w:=public.hotel_v2_partner_get_workspace_114493(pid,hid,current_date,current_date+30);
  control:=public.hotel_v2_partner_get_room_photo_review_stage41(pid,hid,rid);
  IF control->'uploads' ? url THEN RAISE EXCEPTION 'test_other_uploader_recovery_leak'; END IF;
  draft:=jsonb_build_object('contract_version','hotels_v2_h3_2b_content_draft_v1','partner_id',pid,'hotel_id',hid,'access_snapshot_token',w#>>'{assignment,access_snapshot_token}','content_snapshot_token',w->>'content_snapshot_token',
   'intent',jsonb_build_object('entity','room_photos','action','update','id',rid,'payload',jsonb_build_object('gallery',original_gallery||jsonb_build_array(url)),'reason','Rollback-only gallery workflow rehearsal'));
  preview:=public.hotel_v2_partner_preview_room_photos_stage41(draft);
  IF preview->>'changed' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'test_preview_no_change'; END IF;
  plan:=preview->'reviewed_plan'; corr:=gen_random_uuid(); idem:=gen_random_uuid();
  result:=public.hotel_v2_partner_apply_room_photos_stage41(plan,corr,idem);
  IF result->>'changed' IS DISTINCT FROM 'true' OR result->>'replayed' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'test_apply_failed'; END IF;
  v_proposal_id:=(plan->>'review_id')::uuid;
  IF (SELECT gallery FROM public.hotel_room_types WHERE id=rid) IS DISTINCT FROM original_gallery THEN RAISE EXCEPTION 'test_partner_published_directly'; END IF;
  IF (SELECT count(*) FROM hotels_stage41_media_private.review_notices WHERE kind='room_photos' AND proposal_id=v_proposal_id)<>2 THEN RAISE EXCEPTION 'test_notice_cardinality'; END IF;
  IF public.hotel_v2_partner_apply_room_photos_stage41(plan,corr,idem)->>'replayed' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'test_submit_replay'; END IF;
  bad:=false;
  BEGIN PERFORM public.hotel_v2_admin_get_room_photo_proposals_stage41(hid); EXCEPTION WHEN insufficient_privilege THEN bad:=true; END;
  IF NOT bad THEN RAISE EXCEPTION 'test_partner_admin_access'; END IF;
  PERFORM set_config('request.jwt.claim.sub',admin_actor::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_actor,'role','authenticated')::text,true);
  control:=public.hotel_v2_admin_get_room_photo_proposals_stage41(hid);
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(control) q WHERE q->>'id'=v_proposal_id::text AND q->>'stale'='false') THEN RAISE EXCEPTION 'test_admin_inbox_missing'; END IF;
  corr:=gen_random_uuid();
  result:=public.hotel_v2_admin_decide_room_photo_proposal_stage41(v_proposal_id,version_before,CASE WHEN i=1 THEN 'reject' ELSE 'accept' END,'Rollback-only reviewed decision',corr);
  IF i=1 AND ((SELECT gallery FROM public.hotel_room_types WHERE id=rid) IS DISTINCT FROM original_gallery OR result->>'status' IS DISTINCT FROM 'rejected') THEN RAISE EXCEPTION 'test_reject_mutated_gallery'; END IF;
  IF i=2 AND ((SELECT gallery FROM public.hotel_room_types WHERE id=rid) IS DISTINCT FROM original_gallery||jsonb_build_array(url) OR result->>'status' IS DISTINCT FROM 'accepted') THEN RAISE EXCEPTION 'test_accept_failed'; END IF;
 END LOOP;
 PERFORM hotels_stage40_property_private.assert_ready();
END
$test$;
SET CONSTRAINTS ALL IMMEDIATE;
SELECT true AS room_gallery_workflow_rehearsal, (SELECT count(*)=4 FROM hotels_stage41_media_private.review_notices) AS two_notices_per_submission, hotels_post_114493_private.catalog_epoch_is_exact_114493() AS historical_catalog_exact, NOT hotels_public_booking_114494_private.public_booking_state() AS public_booking_off;
ROLLBACK;
