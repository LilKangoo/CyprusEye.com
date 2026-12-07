-- Hotels Stage41: durable removal from a pilot room's photo editor, not deletion from shared storage.
SET LOCAL lock_timeout='5s';
DO $gate$
BEGIN
 IF to_regclass('hotels_stage41_media_private.room_photo_removals') IS NOT NULL
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_partner_get_room_photo_review_stage41(uuid,uuid,uuid)'::regprocedure) IS DISTINCT FROM 'aa2b0b6e92f3cb4b9f4ad60c2e5ef2cb'
 THEN RAISE EXCEPTION 'stage41_photo_remove_predecessor_mismatch'; END IF;
 PERFORM hotels_stage40_property_private.assert_ready();
END $gate$;
CREATE TABLE hotels_stage41_media_private.room_photo_removals (
 assignment_id uuid NOT NULL, room_id uuid NOT NULL, url text NOT NULL CHECK(octet_length(url) BETWEEN 1 AND 4096),
 url_hash text GENERATED ALWAYS AS (md5(url)) STORED,
 actor_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(assignment_id,room_id,url_hash)
);
ALTER TABLE hotels_stage41_media_private.room_photo_removals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_stage41_media_private.room_photo_removals FROM PUBLIC,anon,authenticated,service_role;
DO $patch$
DECLARE s text; anchor constant text:='RETURN jsonb_build_object(''room_id'',p_room_id,''pending'',pending,''latest_status'',latest,''uploads'',uploads);';
BEGIN
 SELECT pg_get_functiondef('public.hotel_v2_partner_get_room_photo_review_stage41(uuid,uuid,uuid)'::regprocedure) INTO s;
 IF (length(s)-length(replace(s,anchor,'')))/length(anchor)<>1 THEN RAISE EXCEPTION 'stage41_photo_remove_anchor'; END IF;
 s:=replace(s,anchor,$body$RETURN jsonb_build_object('room_id',p_room_id,'pending',pending,'latest_status',latest,'uploads',uploads,
 'removed', (SELECT coalesce(jsonb_agg(m.url ORDER BY m.created_at,m.url),'[]'::jsonb) FROM hotels_stage41_media_private.room_photo_removals m WHERE m.assignment_id=aid AND m.room_id=p_room_id));$body$);
 EXECUTE s;
END $patch$;
CREATE FUNCTION public.hotel_v2_partner_remove_room_photo_stage41(p_partner_id uuid,p_hotel_id uuid,p_room_id uuid,p_url text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET statement_timeout='10s' SET lock_timeout='2s' AS $fn$
DECLARE a jsonb; aid uuid; v jsonb; r jsonb; property_photos jsonb;
BEGIN
 IF auth.uid() IS NULL OR p_hotel_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR p_room_id IS NULL
 OR p_url IS NULL OR octet_length(p_url) NOT BETWEEN 1 AND 4096 THEN RAISE EXCEPTION USING errcode='42501',message='stage41_photo_remove_scope'; END IF;
 IF NOT pg_try_advisory_xact_lock(hashtextextended('hotels-114489:9b6d99a0-923a-4fbc-be54-c066e856e6ca',0)) THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_photo_remove_busy'; END IF;
 a:=hotels_post_114493_private.access_snapshot_114493(p_partner_id,p_hotel_id,'edit_room_photos'); aid:=(a->>'assignment_id')::uuid;
 PERFORM 1 FROM public.hotel_room_types WHERE id=p_room_id AND hotel_id=p_hotel_id AND status<>'disabled' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='stage41_photo_remove_scope'; END IF;
 v:=public.hotel_v2_partner_get_room_photo_review_stage41(p_partner_id,p_hotel_id,p_room_id);
 IF v->'pending' IS DISTINCT FROM 'null'::jsonb THEN RAISE EXCEPTION USING errcode='PT409',message='stage41_photo_remove_pending'; END IF;
 IF v->'removed' ? p_url THEN RETURN jsonb_build_object('room_id',p_room_id,'url',p_url,'removed',true); END IF;
 r:=public.hotel_v2_h3_2b_room_projection(p_room_id);
 SELECT photos INTO property_photos FROM public.hotels WHERE id=p_hotel_id;
 IF NOT (coalesce(r->'gallery','[]'::jsonb) ? p_url OR coalesce(property_photos,'[]'::jsonb) ? p_url OR coalesce(v->'uploads','[]'::jsonb) ? p_url) THEN
   RAISE EXCEPTION USING errcode='42501',message='stage41_photo_remove_not_in_editor'; END IF;
 IF (SELECT count(*) FROM hotels_stage41_media_private.room_photo_removals WHERE assignment_id=aid AND room_id=p_room_id)>=1000 THEN RAISE EXCEPTION USING errcode='22023',message='stage41_photo_remove_limit'; END IF;
 INSERT INTO hotels_stage41_media_private.room_photo_removals(assignment_id,room_id,url,actor_id)
 VALUES(aid,p_room_id,p_url,auth.uid());
 RETURN jsonb_build_object('room_id',p_room_id,'url',p_url,'removed',true);
END $fn$;
REVOKE ALL ON FUNCTION public.hotel_v2_partner_remove_room_photo_stage41(uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_partner_remove_room_photo_stage41(uuid,uuid,uuid,text) TO authenticated;
SELECT hotels_stage40_property_private.assert_ready();
NOTIFY pgrst,'reload schema';