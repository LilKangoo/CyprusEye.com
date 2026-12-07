-- Stage41 successor: validate the exact scoped storage upload, not the truncated recovery list.
-- Existing migration remains immutable. No booking, payment, notification or publication gate changes.
SET LOCAL lock_timeout='5s';
DO $patch$
DECLARE s text;
 old_decl constant text:='DECLARE a jsonb; aid uuid; v jsonb; r jsonb; property_photos jsonb;';
 old_check constant text:=$old$IF NOT (coalesce(r->'gallery','[]'::jsonb) ? p_url OR coalesce(property_photos,'[]'::jsonb) ? p_url OR coalesce(v->'uploads','[]'::jsonb) ? p_url) THEN$old$;
 new_check constant text:=$new$SELECT 'hotels/'||slug||'/rooms/'||p_room_id::text||'/partner-'||aid::text||'-' INTO prefix FROM public.hotels WHERE id=p_hotel_id;
 IF NOT (coalesce(r->'gallery','[]'::jsonb) ? p_url OR coalesce(property_photos,'[]'::jsonb) ? p_url OR EXISTS (
   SELECT 1 FROM storage.objects o
   WHERE o.bucket_id='poi-photos'
     AND left(o.name,length(prefix))=prefix
     AND (o.owner=auth.uid() OR o.owner_id=auth.uid()::text)
     AND substring(o.name from length(prefix)+1)~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[.]webp$'
     AND 'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/'||o.name=p_url
     AND hotels_v2_private.h3_2b_photo_object_exists(o.name)
 )) THEN$new$;
BEGIN
 PERFORM hotels_stage40_property_private.assert_ready();
 SELECT pg_get_functiondef('public.hotel_v2_partner_remove_room_photo_stage41(uuid,uuid,uuid,text)'::regprocedure) INTO STRICT s;
 IF (length(s)-length(replace(s,old_decl,'')))/length(old_decl)<>1 OR (length(s)-length(replace(s,old_check,'')))/length(old_check)<>1 THEN
   RAISE EXCEPTION 'stage41_photo_remove_successor_predecessor_mismatch';
 END IF;
 s:=replace(replace(s,old_decl,old_decl||' prefix text;'),old_check,new_check);
 EXECUTE s;
END $patch$;
SELECT hotels_stage40_property_private.assert_ready();
NOTIFY pgrst,'reload schema';
