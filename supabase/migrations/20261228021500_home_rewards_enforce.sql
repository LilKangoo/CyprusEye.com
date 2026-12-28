-- After the V5 clients have switched to explicit fields and location-aware RPCs.
REVOKE SELECT ON public.recommendations FROM PUBLIC,anon;
REVOKE SELECT (promo_code) ON public.recommendations FROM PUBLIC,anon;
GRANT SELECT (id,category_id,title_pl,title_en,title_el,title_he,description_pl,description_en,description_el,description_he,location_name,latitude,longitude,geography,image_url,images,google_url,website_url,phone,email,has_promo_code,discount_text_pl,discount_text_en,discount_text_el,discount_text_he,offer_text_pl,offer_text_en,offer_text_el,offer_text_he,display_order,priority,view_count,click_count,active,featured,created_at,updated_at) ON public.recommendations TO anon;
-- Keep the existing nearby result type for old clients without distributing codes.
DO $guard$
DECLARE f text:=pg_get_functiondef('public.get_recommendations_nearby(numeric,numeric,numeric,integer)'::regprocedure);
BEGIN
 IF position('r.promo_code,' in f)=0 THEN RAISE EXCEPTION 'unexpected nearby function'; END IF;
 EXECUTE replace(f,'r.promo_code,','null::text as promo_code,');
END $guard$;
REVOKE EXECUTE ON FUNCTION public.award_poi(text) FROM PUBLIC,anon,authenticated;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON public.user_poi_visits FROM PUBLIC,anon,authenticated;
NOTIFY pgrst,'reload schema';
