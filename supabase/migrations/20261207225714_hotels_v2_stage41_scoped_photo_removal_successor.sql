-- Stage41 successor: exact scoped unused room upload deletion through Storage API.
-- Previously published/shared media is deliberately retained; public gallery still requires Admin review.
SET LOCAL lock_timeout='5s';
SELECT hotels_stage40_property_private.assert_ready();
CREATE FUNCTION hotels_stage41_media_private.can_delete_unused_room_upload(p_bucket text,p_name text,p_owner uuid,p_owner_id text,p_lock boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE m text[]; h uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca'; aid uuid; rid uuid; pid uuid; u text; a jsonb;
BEGIN
 IF auth.uid() IS NULL OR p_bucket IS DISTINCT FROM 'poi-photos' OR p_name IS NULL
 OR NOT coalesce(p_owner=auth.uid() OR p_owner_id=auth.uid()::text,false) THEN RETURN false; END IF;
 m:=regexp_match(p_name,'^hotels/([^/]+)/rooms/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/partner-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})[.]webp$');
 IF m IS NULL THEN RETURN false; END IF;
 rid:=m[2]::uuid; aid:=m[3]::uuid;
 IF NOT EXISTS(SELECT 1 FROM public.hotels x JOIN public.hotel_room_types r ON r.hotel_id=x.id
 WHERE x.id=h AND x.slug=m[1] AND r.id=rid AND r.status<>'disabled') THEN RETURN false; END IF;
 SELECT p.partner_id INTO pid FROM public.hotel_partner_hotel_permissions p WHERE p.assignment_id=aid AND p.hotel_id=h AND p.edit_room_photos;
 IF pid IS NULL THEN RETURN false; END IF;
 a:=hotels_post_114493_private.access_snapshot_114493(pid,h,'edit_room_photos');
 IF (a->>'assignment_id')::uuid IS DISTINCT FROM aid THEN RETURN false; END IF;
 IF p_lock AND NOT pg_try_advisory_xact_lock(hashtextextended('hotels-114489:9b6d99a0-923a-4fbc-be54-c066e856e6ca',0)) THEN RETURN false; END IF;
 u:='https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/'||p_name;
 -- Only a never-published, unreferenced room upload may be deleted by Partner.
 IF EXISTS(SELECT 1 FROM public.hotels x WHERE coalesce(x.photos,'[]'::jsonb) ? u OR x.cover_image_url=u OR x.meta_image_url=u)
 OR EXISTS(SELECT 1 FROM public.hotel_room_types r WHERE coalesce(r.gallery,'[]'::jsonb) ? u)
 OR EXISTS(SELECT 1 FROM public.hotel_partner_property_drafts d WHERE d.status IN ('pending_admin_review','accepted') AND (coalesce(d.photos->'photos','[]'::jsonb) ? u OR d.photos->>'cover_image_url'=u))
 OR EXISTS(SELECT 1 FROM hotels_stage41_media_private.room_photo_proposals p WHERE p.status IN ('pending_admin_review','accepted') AND (p.before_gallery ? u OR p.after_gallery ? u))
 THEN RETURN false; END IF;
 RETURN true;
EXCEPTION WHEN others THEN RETURN false;
END $fn$;
REVOKE ALL ON FUNCTION hotels_stage41_media_private.can_delete_unused_room_upload(text,text,uuid,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION hotels_stage41_media_private.can_delete_unused_room_upload(text,text,uuid,text,boolean) TO authenticated;
-- Existing policy must still be restrictive; this is a precise exception, not a bucket-wide grant.
DO $guard$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='stage40_hotel_media_delete' AND permissive='RESTRICTIVE' AND cmd='DELETE') THEN RAISE EXCEPTION 'stage41_delete_policy_drift'; END IF;
END $guard$;
ALTER POLICY stage40_hotel_media_delete ON storage.objects USING (
 bucket_id IS DISTINCT FROM 'poi-photos' OR left(coalesce(name,''),7)<>'hotels/' OR public.is_current_user_admin()
 OR hotels_stage41_media_private.can_delete_unused_room_upload(bucket_id,name,owner,owner_id,true)
);
CREATE POLICY stage41_unused_room_upload_select ON storage.objects FOR SELECT TO authenticated USING (
 hotels_stage41_media_private.can_delete_unused_room_upload(bucket_id,name,owner,owner_id,false)
);
CREATE POLICY stage41_unused_room_upload_delete ON storage.objects FOR DELETE TO authenticated USING (
 hotels_stage41_media_private.can_delete_unused_room_upload(bucket_id,name,owner,owner_id,true)
);

-- Additive successor: keep the deployed legacy Remove RPC unchanged until all clients update.
CREATE FUNCTION public.hotel_v2_partner_remove_room_photo_storage_stage41(p_partner_id uuid,p_hotel_id uuid,p_room_id uuid,p_url text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET statement_timeout='10s' SET lock_timeout='2s' AS $fn$
DECLARE a jsonb; aid uuid; v jsonb; r jsonb; property_photos jsonb; prefix text; storage_name text;
BEGIN
 IF auth.uid() IS NULL OR p_hotel_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR p_room_id IS NULL
 OR p_url IS NULL OR octet_length(p_url) NOT BETWEEN 1 AND 4096 THEN RAISE EXCEPTION USING errcode='42501',message='stage41_photo_remove_scope'; END IF;
 IF NOT pg_try_advisory_xact_lock(hashtextextended('hotels-114489:9b6d99a0-923a-4fbc-be54-c066e856e6ca',0)) THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_photo_remove_busy'; END IF;
 a:=hotels_post_114493_private.access_snapshot_114493(p_partner_id,p_hotel_id,'edit_room_photos'); aid:=(a->>'assignment_id')::uuid;
 PERFORM 1 FROM public.hotel_room_types WHERE id=p_room_id AND hotel_id=p_hotel_id AND status<>'disabled' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='stage41_photo_remove_scope'; END IF;
 v:=public.hotel_v2_partner_get_room_photo_review_stage41(p_partner_id,p_hotel_id,p_room_id);
 IF v->'pending' IS DISTINCT FROM 'null'::jsonb THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_photo_remove_pending'; END IF;
 SELECT 'hotels/'||slug||'/rooms/'||p_room_id::text||'/partner-'||aid::text||'-' INTO prefix FROM public.hotels WHERE id=p_hotel_id;
 SELECT o.name INTO storage_name FROM storage.objects o
 WHERE o.bucket_id='poi-photos' AND left(o.name,length(prefix))=prefix
 AND (o.owner=auth.uid() OR o.owner_id=auth.uid()::text)
 AND substring(o.name from length(prefix)+1)~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[.]webp$'
 AND 'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/'||o.name=p_url
 AND hotels_v2_private.h3_2b_photo_object_exists(o.name);
 IF storage_name IS NOT NULL AND hotels_stage41_media_private.can_delete_unused_room_upload('poi-photos',storage_name,auth.uid(),auth.uid()::text,true) THEN
  -- No tombstone before the physical deletion: a failed Storage request must remain retryable.
  RETURN jsonb_build_object('room_id',p_room_id,'url',p_url,'removed',false,'disposition','delete_storage','storage_path',storage_name);
 END IF;
 IF v->'removed' ? p_url THEN RETURN jsonb_build_object('room_id',p_room_id,'url',p_url,'removed',true,'disposition','exclude_only'); END IF;
 r:=public.hotel_v2_h3_2b_room_projection(p_room_id);
 SELECT photos INTO property_photos FROM public.hotels WHERE id=p_hotel_id;
 IF NOT (coalesce(r->'gallery','[]'::jsonb) ? p_url OR coalesce(property_photos,'[]'::jsonb) ? p_url OR storage_name IS NOT NULL) THEN
   RAISE EXCEPTION USING errcode='42501',message='stage41_photo_remove_not_in_editor'; END IF;
 IF (SELECT count(*) FROM hotels_stage41_media_private.room_photo_removals WHERE assignment_id=aid AND room_id=p_room_id)>=1000 THEN RAISE EXCEPTION USING errcode='22023',message='stage41_photo_remove_limit'; END IF;
 INSERT INTO hotels_stage41_media_private.room_photo_removals(assignment_id,room_id,url,actor_id)
 VALUES(aid,p_room_id,p_url,auth.uid());
 RETURN jsonb_build_object('room_id',p_room_id,'url',p_url,'removed',true,'disposition','exclude_only');
END $fn$;
REVOKE ALL ON FUNCTION public.hotel_v2_partner_remove_room_photo_storage_stage41(uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_partner_remove_room_photo_storage_stage41(uuid,uuid,uuid,text) TO authenticated;
SELECT hotels_stage40_property_private.assert_ready();
NOTIFY pgrst,'reload schema';
