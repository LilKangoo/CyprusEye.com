-- Guard optional referral attribution without dereferencing an unassigned record.
-- Preserve the existing resolver, pricing, idempotency, grants and security settings.
DO $patch$
DECLARE src text; old text:=$old$IF ref_code IS NOT NULL AND saved.referral_referrer_user_id IS DISTINCT FROM ref_match.referrer_user_id
 THEN RAISE EXCEPTION 'hotels_v2_referral_write_mismatch'; END IF;$old$;
 new text:=$new$IF ref_code IS NOT NULL THEN
  IF saved.referral_referrer_user_id IS DISTINCT FROM ref_match.referrer_user_id THEN
   RAISE EXCEPTION 'hotels_v2_referral_write_mismatch';
  END IF;
 END IF;$new$;
BEGIN
 src:=pg_get_functiondef('hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)'::regprocedure);
 IF strpos(src,new)>0 AND strpos(src,old)=0 THEN RETURN; END IF;
 IF strpos(src,old)=0 OR length(src)-length(replace(src,old,''))<>length(old) THEN
  RAISE EXCEPTION 'Hotels begin_core unexpected referral guard revision';
 END IF;
 EXECUTE replace(src,old,new);
END $patch$;