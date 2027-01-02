-- Keep approved shared images in a room after the property album is edited.
CREATE OR REPLACE FUNCTION ce_stay_media_private.room_media(p_hotel uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_object_agg(r.id, jsonb_build_object(
    'description', jsonb_build_object('pl',r.description_i18n->>'pl',
      'en',r.description_i18n->>'en','he',r.description_i18n->>'he'),
    'photos', coalesce((
      select jsonb_agg(url order by pos)
      from jsonb_array_elements_text(case when jsonb_typeof(r.gallery)='array'
        then r.gallery else '[]'::jsonb end) with ordinality g(url,pos)
      where starts_with(url,'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/hotels/')
        and (h.photos ? url or public.hotel_v2_admin_b_storage_url_is_exact(url,
          'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/hotels/'||h.slug||'/gallery/')
          or public.hotel_v2_admin_b_storage_url_is_exact(url,
          'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/hotels/'
          ||h.slug||'/rooms/'||r.id::text||'/'))
    ),'[]'::jsonb)
  )), '{}'::jsonb)
  from public.hotels h join public.hotel_room_types r on r.hotel_id=h.id
  where h.id=p_hotel and h.id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
    and h.is_published and h.architecture_version='rooms_v2' and r.status='active';
$function$;

-- Use the same assignment snapshot as the partner room review API for the
-- converted property only. Preserve the existing upload size and MIME guards.
CREATE OR REPLACE FUNCTION hotels_stage40_media_private.can_insert_photo(p_bucket text, p_name text, p_metadata jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE v_match text[]; v_assignment uuid; v_hotel uuid; v_partner uuid;
BEGIN
 IF auth.uid() IS NULL OR p_bucket IS DISTINCT FROM 'poi-photos' OR p_name IS NULL
 OR jsonb_typeof(p_metadata) IS DISTINCT FROM 'object'
 OR lower(p_metadata->>'mimetype') IS DISTINCT FROM 'image/webp'
 OR coalesce(p_metadata->>'size','') !~ '^[0-9]{1,8}$' THEN RETURN false; END IF;
 IF (p_metadata->>'size')::bigint NOT BETWEEN 1 AND 5242880 THEN RETURN false; END IF;
 -- Converted pilot Property: use the already certified exact assignment successor.
 v_match:=regexp_match(p_name,'^hotels/([^/]+)/gallery/partner-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})[.]webp$');
 IF v_match IS NOT NULL THEN
  v_assignment:=v_match[2]::uuid;
  SELECT hotel.id INTO v_hotel FROM public.hotels hotel WHERE hotel.slug=v_match[1];
  IF v_hotel='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid THEN
   SELECT permission.partner_id INTO v_partner FROM public.hotel_partner_hotel_permissions permission
    WHERE permission.assignment_id=v_assignment AND permission.hotel_id=v_hotel AND permission.edit_property_photos;
   IF v_partner IS NULL THEN RETURN false; END IF;
   RETURN (hotels_post_114493_private.access_snapshot_114493(v_partner,v_hotel,'edit_property_photos')->>'assignment_id')::uuid IS NOT DISTINCT FROM v_assignment;
  END IF;
 END IF;
 v_match:=regexp_match(p_name,'^hotels/([^/]+)/rooms/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/partner-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})[.]webp$');
 IF v_match IS NOT NULL THEN
  SELECT hotel.id INTO v_hotel FROM public.hotels hotel WHERE hotel.slug=v_match[1];
  IF v_hotel='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid THEN
   v_assignment:=v_match[3]::uuid;
   SELECT pm.partner_id INTO v_partner
   FROM public.hotel_partner_hotel_permissions pm
   JOIN public.hotel_room_types r ON r.hotel_id=pm.hotel_id AND r.id=v_match[2]::uuid
   WHERE pm.assignment_id=v_assignment AND pm.hotel_id=v_hotel AND pm.edit_room_photos
     AND r.status IN ('draft','active');
   IF v_partner IS NULL THEN RETURN false; END IF;
   RETURN (hotels_post_114493_private.access_snapshot_114493(v_partner,v_hotel,'edit_room_photos')->>'assignment_id')::uuid IS NOT DISTINCT FROM v_assignment;
  END IF;
 END IF;
 RETURN coalesce(hotels_v2_private.h3_2b_can_insert_photo(p_bucket,p_name,p_metadata),false);
EXCEPTION WHEN others THEN RETURN false;
END $function$;

-- The pre-conversion generic room writer cannot be used on published rooms.
-- Limit this editor to a versioned gallery-only update, like the Stage 41
-- approval, without granting access to rate, capacity or inventory fields.
create function ce_stay_media_private.save_room_album(p_hotel uuid,p_room uuid,p_version bigint,p_before jsonb,p_after jsonb)
returns jsonb language plpgsql security definer set search_path='' set lock_timeout='2s' as $$
declare
  r public.hotel_room_types%rowtype;
  saved public.hotel_room_types%rowtype;
  property_slug text;
begin
  perform public.hotel_v2_h2a_require_admin();
  if auth.uid() is null or p_hotel is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid then
    raise exception using errcode='42501',message='album_denied';
  end if;
  perform hotels_stage40_property_private.lock_ready(p_hotel::text);
  select slug into strict property_slug from public.hotels where id=p_hotel and is_published and architecture_version='rooms_v2';
  select * into strict r from public.hotel_room_types where id=p_room and hotel_id=p_hotel and status in ('active','draft') for update;
  if r.version is distinct from p_version or r.gallery is distinct from p_before or exists(
    select 1 from hotels_stage41_media_private.room_photo_proposals
    where room_id=p_room and hotel_id=p_hotel and status='pending_admin_review') then
    raise exception using errcode='PT409',message='album_stale_or_pending';
  end if;
  if public.hotel_v2_admin_b_room_gallery_is_valid(p_hotel,p_room,p_after,r.gallery) is not true
    or exists(select 1 from jsonb_array_elements_text(p_after) photo(url)
     where not (r.gallery ? photo.url)
       and not exists(select 1 from public.hotels h where h.id=p_hotel and h.photos ? photo.url)
       and not (public.hotel_v2_admin_b_storage_url_is_exact(photo.url,'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/hotels/'||property_slug||'/rooms/'||p_room::text||'/')
         and exists(select 1 from storage.objects o where o.bucket_id='poi-photos'
             and 'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/'||o.name=photo.url and o.metadata->>'mimetype'='image/webp'))) then
    raise exception using errcode='22023',message='album_invalid';
  end if;
  if r.gallery is distinct from p_after then
    update public.hotel_room_types set gallery=p_after where id=p_room and hotel_id=p_hotel and version=p_version returning * into strict saved;
    if to_jsonb(saved)-array['gallery','version','updated_at'] is distinct from to_jsonb(r)-array['gallery','version','updated_at'] then
      raise exception 'unexpected_album_change';
    end if;
    insert into public.hotel_activity_log(hotel_id,entity_type,entity_id,action,before_state,after_state,actor_type,actor_id,source,correlation_id)
    values(p_hotel,'room_type',p_room,'update',jsonb_build_object('gallery',r.gallery),jsonb_build_object('gallery',saved.gallery),'admin',auth.uid(),'ce_hotel_room_album',gen_random_uuid());
    perform hotels_stage40_property_private.assert_ready();
  else saved:=r; end if;
  return jsonb_build_object('id',saved.id,'version',saved.version,'gallery',saved.gallery);
end $$;
revoke all on function ce_stay_media_private.save_room_album(uuid,uuid,bigint,jsonb,jsonb) from public, anon, authenticated;
grant execute on function ce_stay_media_private.save_room_album(uuid,uuid,bigint,jsonb,jsonb) to authenticated;
create function public.ce_admin_save_room_album(p_hotel uuid,p_room uuid,p_version bigint,p_before jsonb,p_after jsonb)
returns jsonb language sql security invoker set search_path=''
return ce_stay_media_private.save_room_album(p_hotel,p_room,p_version,p_before,p_after);
revoke all on function public.ce_admin_save_room_album(uuid,uuid,bigint,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.ce_admin_save_room_album(uuid,uuid,bigint,jsonb,jsonb) to authenticated;
do $check$
begin
  perform hotels_stage40_property_private.assert_ready();
  perform hotels_public_booking_114494_private.require_safety();
end $check$;
notify pgrst,'reload schema';