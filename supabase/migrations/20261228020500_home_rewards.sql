-- Additive stage. Older clients continue to work until the release is served.
ALTER TABLE public.recommendations ADD COLUMN has_promo_code boolean
  GENERATED ALWAYS AS (nullif(btrim(promo_code),'') IS NOT NULL) STORED;
-- Use the destination pin from the existing Google Maps URL, not the camera centre.
UPDATE public.recommendations SET latitude=35.1688, longitude=33.4252
WHERE google_url='https://maps.app.goo.gl/1NAxzVhM97b7hP46A' AND title_pl='LilKangooMedia'
  AND latitude IS NULL AND longitude IS NULL;

CREATE FUNCTION public.reveal_recommendation_coupon(p_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
 SELECT nullif(btrim(r.promo_code),'') FROM public.recommendations r
 WHERE auth.uid() IS NOT NULL AND r.id=p_id AND r.active
$$;
REVOKE ALL ON FUNCTION public.reveal_recommendation_coupon(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reveal_recommendation_coupon(uuid) TO authenticated;

CREATE FUNCTION public.claim_poi_visit(p_poi_id text,p_lat double precision,p_lng double precision)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE
 u uuid := auth.uid();
 p record;
 account record;
 d double precision;
 delta integer := 0;
 inserted boolean := false;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'login_required' USING ERRCODE='42501'; END IF;
 IF p_lat IS NULL OR p_lng IS NULL OR p_lat NOT BETWEEN -90 AND 90 OR p_lng NOT BETWEEN -180 AND 180 THEN
   RAISE EXCEPTION 'invalid_location';
 END IF;
 SELECT lat,lng,xp,coalesce(radius,500) AS radius INTO p
 FROM public.pois WHERE id=p_poi_id AND status='published' AND lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180;
 IF NOT FOUND THEN RAISE EXCEPTION 'place_unavailable'; END IF;
 d := 12742000 * asin(sqrt(least(1.0,
    sin(radians(p.lat-p_lat)/2)^2 + cos(radians(p.lat))*cos(radians(p_lat))*sin(radians(p.lng-p_lng)/2)^2)));
 IF d > p.radius THEN RAISE EXCEPTION 'outside_radius'; END IF;
 SELECT xp,level,visited_places INTO STRICT account FROM public.profiles WHERE id=u FOR UPDATE;
 -- A historical profile can contain an earlier visit even without a visit row.
 IF NOT coalesce(account.visited_places @> ARRAY[p_poi_id],false) THEN
   INSERT INTO public.user_poi_visits(user_id,poi_id) VALUES(u,p_poi_id)
   ON CONFLICT (user_id,poi_id) DO NOTHING;
   inserted := FOUND;
   IF inserted THEN delta := greatest(0,p.xp); END IF;
   UPDATE public.profiles
   SET xp=coalesce(xp,0)+delta,
       level=greatest(1,level,1+(coalesce(xp,0)+delta)/1000),
       visited_places=array_append(visited_places,p_poi_id),updated_at=now()
   WHERE id=u RETURNING xp,level,visited_places INTO account;
 END IF;
 RETURN jsonb_build_object('user_id',u,'awarded',inserted,'delta',delta,'xp',account.xp,
   'level',account.level,'visited_places',account.visited_places);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_poi_visit(text,double precision,double precision) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_poi_visit(text,double precision,double precision) TO authenticated;
NOTIFY pgrst,'reload schema';
