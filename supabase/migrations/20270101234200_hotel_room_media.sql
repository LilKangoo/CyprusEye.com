-- Read-only public presentation projection, independent of price, inventory and checkout.
create schema ce_stay_media_private;
revoke all on schema ce_stay_media_private from public, anon, authenticated;

create function ce_stay_media_private.room_media(p_hotel uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(r.id, jsonb_build_object(
    'description', jsonb_build_object('pl',r.description_i18n->>'pl',
      'en',r.description_i18n->>'en','he',r.description_i18n->>'he'),
    'photos', coalesce((
      select jsonb_agg(url order by pos)
      from jsonb_array_elements_text(case when jsonb_typeof(r.gallery)='array'
        then r.gallery else '[]'::jsonb end) with ordinality g(url,pos)
      where starts_with(url,'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/hotels/')
        and (h.photos ? url or public.hotel_v2_admin_b_storage_url_is_exact(url,
          'https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/hotels/'
          ||h.slug||'/rooms/'||r.id::text||'/'))
    ),'[]'::jsonb)
  )), '{}'::jsonb)
  from public.hotels h join public.hotel_room_types r on r.hotel_id=h.id
  where h.id=p_hotel and h.id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
    and h.is_published and h.architecture_version='rooms_v2' and r.status='active';
$$;
revoke all on function ce_stay_media_private.room_media(uuid) from public, anon, authenticated;
grant execute on function ce_stay_media_private.room_media(uuid) to anon, authenticated;

-- Pre-bound invoker keeps the private namespace inaccessible to API callers.
create function public.ce_hotel_room_media(p_hotel uuid) returns jsonb
language sql stable security invoker set search_path = ''
return ce_stay_media_private.room_media(p_hotel);
revoke all on function public.ce_hotel_room_media(uuid) from public, anon, authenticated;
grant execute on function public.ce_hotel_room_media(uuid) to anon, authenticated;
do $verify$
begin
  perform hotels_public_booking_114494_private.require_safety();
  if hotels_post_114493_private.catalog_epoch_is_exact_114493() is distinct from true then
    raise exception 'hotel_schema_changed';
  end if;
end $verify$;
notify pgrst, 'reload schema';
