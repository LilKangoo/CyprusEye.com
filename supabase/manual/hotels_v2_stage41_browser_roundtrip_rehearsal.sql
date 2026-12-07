-- Append after candidate inside one transaction; rollback only. Uses actual failed pilot review, no delivery.
DO $test$
DECLARE h constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca'; r public.hotel_partner_workspace_plan_reviews%rowtype; w jsonb; d jsonb; preview jsonb; plan jsonb; browser jsonb; tampered jsonb; receipt jsonb; corr uuid:=gen_random_uuid(); idem uuid:=gen_random_uuid(); rid uuid; original_gallery jsonb; admin_actor uuid; rejected boolean:=false;
BEGIN
 SELECT * INTO STRICT r FROM public.hotel_partner_workspace_plan_reviews WHERE hotel_id=h AND domain='content' AND reviewed_plan#>>'{operations,0,entity}'='room_photos' AND created_at>'2026-12-07 20:00:00+00' ORDER BY created_at DESC LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',r.actor_id::text,true),set_config('request.jwt.claims',jsonb_build_object('sub',r.actor_id,'role','authenticated')::text,true);
 rid:=(r.reviewed_plan#>>'{operations,0,id}')::uuid;
 SELECT rt.gallery INTO STRICT original_gallery FROM public.hotel_room_types rt WHERE rt.id=rid AND rt.hotel_id=h;
 w:=public.hotel_v2_partner_get_workspace_114493(r.partner_id,h,current_date,current_date+30);
 d:=jsonb_build_object('contract_version','hotels_v2_h3_2b_content_draft_v1','partner_id',r.partner_id,'hotel_id',h,'access_snapshot_token',w#>>'{assignment,access_snapshot_token}','content_snapshot_token',w->>'content_snapshot_token','intent',(r.reviewed_plan#>'{operations,0}')-ARRAY['expected_original','expected_version']);
 preview:=public.hotel_v2_partner_preview_room_photos_stage41(d);
 plan:=preview->'reviewed_plan';
 browser:=jsonb_set(plan,'{operations,0,expected_original,bathrooms}',to_jsonb(trim_scale((plan#>>'{operations,0,expected_original,bathrooms}')::numeric)));
 IF browser IS DISTINCT FROM plan OR public.hotel_v2_h3_2b_hash(browser-'plan_fingerprint')=plan->>'plan_fingerprint' THEN RAISE EXCEPTION 'browser_roundtrip_not_reproduced'; END IF;
 tampered:=jsonb_set(browser,'{operations,0,reason}',to_jsonb('tampered reason'::text));
 BEGIN PERFORM public.hotel_v2_partner_apply_room_photos_stage41(tampered,corr,idem); EXCEPTION WHEN SQLSTATE 'PT409' THEN rejected:=SQLERRM='stage41_room_review_not_exact'; END;
 IF NOT rejected THEN RAISE EXCEPTION 'tamper_accepted'; END IF;
 receipt:=public.hotel_v2_partner_apply_room_photos_stage41(browser,corr,idem);
 IF receipt->>'changed' IS DISTINCT FROM 'true' OR receipt->>'replayed' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'browser_apply_failed'; END IF;
 IF public.hotel_v2_partner_apply_room_photos_stage41(browser,corr,idem)->>'replayed' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'browser_replay_failed'; END IF;
 IF (SELECT rt.gallery FROM public.hotel_room_types rt WHERE rt.id=rid) IS DISTINCT FROM original_gallery THEN RAISE EXCEPTION 'canonical_changed'; END IF;
 IF (SELECT count(*) FROM hotels_stage41_media_private.review_notices WHERE proposal_id=(plan->>'review_id')::uuid)<>2 THEN RAISE EXCEPTION 'notice_count'; END IF;
 SELECT id INTO STRICT admin_actor FROM public.profiles WHERE is_admin=true ORDER BY id LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',admin_actor::text,true),set_config('request.jwt.claims',jsonb_build_object('sub',admin_actor,'role','authenticated')::text,true);
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(public.hotel_v2_admin_get_room_photo_proposals_stage41(h)) x WHERE x->>'id'=plan->>'review_id') THEN RAISE EXCEPTION 'admin_missing'; END IF;
END $test$;
SET CONSTRAINTS ALL IMMEDIATE;
SELECT true as browser_roundtrip_apply_pass,true as tampering_denied,true as replay_pass,true as two_notices,true as admin_inbox_pass,true as canonical_unchanged,hotels_post_114493_private.catalog_epoch_is_exact_114493() as history_exact,not hotels_public_booking_114494_private.public_booking_state() as public_off;
ROLLBACK;