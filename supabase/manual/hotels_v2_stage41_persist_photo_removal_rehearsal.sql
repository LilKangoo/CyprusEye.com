DO $setup$
DECLARE a uuid; p uuid; h constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca'; rid uuid; u text; outsider uuid;
BEGIN
 SELECT owner_partner_id INTO p FROM public.hotels WHERE id=h;
 SELECT user_id INTO STRICT a FROM public.partner_users WHERE partner_id=p AND role='owner' LIMIT 1;
 SELECT id,gallery->>0 INTO STRICT rid,u FROM public.hotel_room_types WHERE hotel_id=h AND status='active' AND jsonb_array_length(gallery)>0 ORDER BY id LIMIT 1;
 SELECT id INTO STRICT outsider FROM public.profiles WHERE is_admin IS DISTINCT FROM true AND NOT EXISTS(SELECT 1 FROM public.partner_users WHERE user_id=profiles.id AND partner_id=p) LIMIT 1;
 PERFORM set_config('cert.actor',a::text,true),set_config('cert.partner',p::text,true),set_config('cert.hotel',h::text,true),set_config('cert.room',rid::text,true),set_config('cert.url',u,true),set_config('cert.outsider',outsider::text,true);
 PERFORM set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
END $setup$;
SET LOCAL ROLE authenticated;
DO $test$
DECLARE p uuid:=current_setting('cert.partner')::uuid; h uuid:=current_setting('cert.hotel')::uuid; r uuid:=current_setting('cert.room')::uuid; u text:=current_setting('cert.url'); result jsonb;
BEGIN
 result:=public.hotel_v2_partner_remove_room_photo_stage41(p,h,r,u);
 IF result->>'removed' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'remove_failed'; END IF;
 IF NOT (public.hotel_v2_partner_get_room_photo_review_stage41(p,h,r)->'removed' ? u) THEN RAISE EXCEPTION 'remove_not_persisted'; END IF;
 IF public.hotel_v2_partner_remove_room_photo_stage41(p,h,r,u) IS DISTINCT FROM result THEN RAISE EXCEPTION 'remove_replay_failed'; END IF;
 BEGIN PERFORM public.hotel_v2_partner_remove_room_photo_stage41(p,h,r,'https://example.invalid/unknown.webp'); RAISE EXCEPTION 'unknown_url_allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.hotel_v2_partner_remove_room_photo_stage41(p,h,gen_random_uuid(),u); RAISE EXCEPTION 'foreign_room_allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',current_setting('cert.outsider'),true),set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('cert.outsider'),'role','authenticated')::text,true);
 BEGIN PERFORM public.hotel_v2_partner_remove_room_photo_stage41(p,h,r,u); RAISE EXCEPTION 'outsider_allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $test$;
RESET ROLE;
SELECT (SELECT count(*)=1 FROM hotels_stage41_media_private.room_photo_removals) AS exact_one_removal,
 (SELECT gallery ? current_setting('cert.url') FROM public.hotel_room_types WHERE id=current_setting('cert.room')::uuid) AS public_gallery_unchanged,
 NOT has_table_privilege('authenticated','hotels_stage41_media_private.room_photo_removals','SELECT') AS private_table,
 NOT has_function_privilege('anon','public.hotel_v2_partner_remove_room_photo_stage41(uuid,uuid,uuid,text)','EXECUTE') AS anon_denied,
 true AS role_scope_and_replay_pass,hotels_post_114493_private.catalog_epoch_is_exact_114493() AS history_exact,NOT hotels_public_booking_114494_private.public_booking_state() AS public_off;
ROLLBACK;