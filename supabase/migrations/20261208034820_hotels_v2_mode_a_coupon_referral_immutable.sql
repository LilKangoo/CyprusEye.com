-- Hotels V2 Mode A only: immutable coupons, existing referral attribution.
BEGIN;
SET LOCAL lock_timeout='5s';
DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_not_exact'; END IF;
 IF (SELECT encode(sha256(convert_to(pg_get_functiondef('hotels_public_booking_114494_private.public_quote(jsonb)'::regprocedure),'UTF8')),'hex')) IS DISTINCT FROM '766e052272e7c65ebe82401b6a793a3e5ff6e15bbe536467d110b928d7984b7e' THEN RAISE EXCEPTION 'predecessor_public_quote_changed'; END IF;
 IF (SELECT encode(sha256(convert_to(pg_get_functiondef('hotels_public_booking_114494_private.quote_core(jsonb, uuid)'::regprocedure),'UTF8')),'hex')) IS DISTINCT FROM '730e95d3ae963b9960a6a5dbd586be30f44bc709ca3ca0462642790490453b29' THEN RAISE EXCEPTION 'predecessor_quote_core_changed'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.quote_core(p jsonb, p_own_order uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE h public.hotels%rowtype; rule public.hotel_room_allocation_rules%rowtype;
 item record; rate public.hotel_room_rates%rowtype; r public.hotel_room_types%rowtype;
 arrival date; departure date; adults integer; children jsonb; guests integer; chosen uuid;
 allocation jsonb:='[]'; price jsonb; total numeric:=0; commission numeric; policy jsonb;
 mode text; ready boolean:=true; stripe jsonb; account text; priced integer; allocated integer;
 extras jsonb:='[]'; extra jsonb; extras_total numeric:=0; selected jsonb;
 gross_total numeric; coupon jsonb; c record; code text; email text; prior jsonb; prior_request jsonb;
BEGIN
 IF p IS NULL OR jsonb_typeof(p)<>'object' OR NOT (p?&ARRAY['hotel_id','arrival_date','departure_date','adults','child_ages','room_type_id','selected_extra_ids'])
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(p) k WHERE k NOT IN('hotel_id','arrival_date','departure_date','adults','child_ages','room_type_id','selected_extra_ids','coupon_code','coupon_email'))
 OR p->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'
 OR p->>'adults' !~ '^[1-8]$' OR jsonb_typeof(p->'adults')<>'number'
 OR jsonb_typeof(p->'child_ages')<>'array' OR jsonb_array_length(p->'child_ages')>7
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(p->'child_ages') a WHERE jsonb_typeof(a)<>'number' OR a::text !~ '^([0-9]|1[0-7])$')
 OR jsonb_typeof(p->'arrival_date')<>'string' OR jsonb_typeof(p->'departure_date')<>'string'
 OR p->>'arrival_date' !~ '^\d{4}-\d{2}-\d{2}$' OR p->>'departure_date' !~ '^\d{4}-\d{2}-\d{2}$'
 OR jsonb_typeof(p->'selected_extra_ids')<>'array' THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_114494_invalid_request'; END IF;
 arrival:=(p->>'arrival_date')::date; departure:=(p->>'departure_date')::date;
 IF arrival::text<>p->>'arrival_date' OR departure::text<>p->>'departure_date'
 OR arrival<(clock_timestamp() AT TIME ZONE 'UTC')::date OR departure-arrival NOT BETWEEN 2 AND 365 THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_114494_invalid_stay'; END IF;
 adults:=(p->>'adults')::integer; children:=p->'child_ages';guests:=adults+jsonb_array_length(children);
 IF guests>8 THEN RAISE EXCEPTION 'hotels_114494_capacity'; END IF;
 SELECT * INTO STRICT h FROM public.hotels WHERE id=(p->>'hotel_id')::uuid;
 IF h.architecture_version<>'rooms_v2' OR h.is_published IS NOT TRUE THEN RAISE EXCEPTION 'hotels_114494_property_unavailable'; END IF;
 IF jsonb_array_length(children)>0 AND (h.children_policy='not_allowed' OR
  (h.children_policy='minimum_age' AND EXISTS(SELECT 1 FROM jsonb_array_elements_text(children) a WHERE a::integer<h.minimum_child_age))) THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_114494_child_policy'; END IF;
 SELECT * INTO STRICT rule FROM public.hotel_room_allocation_rules
 WHERE hotel_id=h.id AND is_active AND review_status='reviewed' AND guests BETWEEN min_guest_count AND max_guest_count;
 IF rule.allocation_mode='customer_choice' THEN
  IF jsonb_typeof(p->'room_type_id')<>'string' THEN RAISE EXCEPTION 'hotels_114494_room_required'; END IF;
  chosen:=(p->>'room_type_id')::uuid;
 ELSIF p->'room_type_id'<>'null'::jsonb THEN RAISE EXCEPTION 'hotels_114494_bundle_selection'; END IF;
 FOR item IN SELECT * FROM public.hotel_room_allocation_rule_items
  WHERE allocation_rule_id=rule.id AND (chosen IS NULL OR room_type_id=chosen) ORDER BY sort_order,id LOOP
  SELECT * INTO STRICT r FROM public.hotel_room_types WHERE id=item.room_type_id AND hotel_id=h.id AND status='active';
  IF item.units_required<>1 OR r.inventory_mode<>'pooled' THEN RAISE EXCEPTION 'hotels_114494_unsupported_target_topology'; END IF;
  IF jsonb_array_length(children)>0 AND (r.children_policy_override='not_allowed' OR
   (coalesce(r.children_policy_override,h.children_policy)='minimum_age' AND EXISTS(SELECT 1 FROM jsonb_array_elements_text(children) a
    WHERE a::integer<coalesce(r.minimum_child_age_override,h.minimum_child_age)))) THEN RAISE EXCEPTION 'hotels_114494_room_child_policy'; END IF;
  allocated:=CASE WHEN chosen IS NOT NULL THEN guests ELSE item.allocated_guest_count END;
  priced:=CASE WHEN chosen IS NOT NULL THEN greatest(2,guests)
    ELSE public.hotel_v2_h3_1p_expected_pricing_guest_count(rule.code,r.id) END;
  IF allocated IS NULL OR priced IS NULL OR allocated>r.max_occupancy THEN RAISE EXCEPTION 'hotels_114494_allocation_invalid'; END IF;
  SELECT * INTO STRICT rate FROM public.hotel_room_rates WHERE hotel_id=h.id AND room_type_id=r.id
   AND rate_plan_id='22e47a63-a630-4fb6-8f43-816f2d3fdc17' AND is_active AND review_status='reviewed';
  price:=public.hotel_v2_admin_c_resolve_price_product(rate.id,arrival,departure,priced);
  IF price->'ok' IS DISTINCT FROM 'true'::jsonb OR price->>'currency' IS DISTINCT FROM 'EUR'
  OR price->'blocking_reasons' IS DISTINCT FROM '[]'::jsonb THEN RAISE EXCEPTION 'hotels_114494_price_unavailable'; END IF;
  allocation:=allocation||jsonb_build_array(jsonb_build_object('room_type_id',r.id,'room_rate_id',rate.id,'rate_plan_id',rate.rate_plan_id,
   'units',1,'allocated_guests',allocated,'pricing_guests',priced,'room_version',r.version,'rate_version',rate.version,
   'stay_total',(price->>'total')::numeric,'nightly_breakdown',price->'nightly_breakdown'));
  total:=total+(price->>'total')::numeric;
  ready:=ready AND hotels_public_booking_114494_private.calendar_ready(r.id,arrival,departure);
 END LOOP;
 IF jsonb_array_length(allocation)<>(CASE WHEN chosen IS NULL THEN 2 ELSE 1 END) THEN RAISE EXCEPTION 'hotels_114494_allocation_invalid'; END IF;
 selected:=p->'selected_extra_ids';
 IF jsonb_array_length(selected)>100 OR EXISTS(SELECT 1 FROM jsonb_array_elements(selected) x WHERE jsonb_typeof(x)<>'string')
 OR (SELECT count(*)<>count(DISTINCT x) FROM jsonb_array_elements_text(selected) x) THEN RAISE EXCEPTION 'hotels_114494_invalid_extras'; END IF;
 IF h.pricing_extras->>'currency' IS DISTINCT FROM 'EUR' OR jsonb_typeof(h.pricing_extras->'items') IS DISTINCT FROM 'array'
 OR EXISTS(SELECT 1 FROM jsonb_array_elements_text(selected) s WHERE NOT EXISTS
   (SELECT 1 FROM jsonb_array_elements(h.pricing_extras->'items') e WHERE e->>'id'=s))
 THEN RAISE EXCEPTION 'hotels_114494_unknown_extra'; END IF;
 FOR extra IN SELECT value FROM jsonb_array_elements(h.pricing_extras->'items') ORDER BY value->>'id' LOOP
  IF extra->>'charge_type' NOT IN('per_stay','per_night','per_person_per_stay','per_person_per_night')
   OR extra->>'amount' !~ '^[0-9]+([.][0-9]{1,2})?$' OR jsonb_typeof(extra->'is_mandatory')<>'boolean' THEN
   RAISE EXCEPTION 'hotels_114494_extra_contract'; END IF;
  IF selected ? (extra->>'id') OR (extra->>'is_mandatory')::boolean THEN
   extra:=extra||jsonb_build_object('total',round((extra->>'amount')::numeric * CASE extra->>'charge_type'
    WHEN 'per_stay' THEN 1 WHEN 'per_night' THEN departure-arrival WHEN 'per_person_per_stay' THEN guests ELSE guests*(departure-arrival) END,2));
   extras_total:=extras_total+(extra->>'total')::numeric;
   extras:=extras||jsonb_build_array(extra);
  END IF;
 END LOOP;
 policy:=public.hotel_v2_h3_2b_commission_policy(h.id);
 IF policy->>'commission_mode'<>'per_allocated_room_per_night' OR policy->>'currency'<>'EUR' OR (policy->>'amount')::numeric<>10 THEN
  RAISE EXCEPTION 'hotels_114494_commission_contract'; END IF;
 commission:=round((policy->>'amount')::numeric*jsonb_array_length(allocation)*(departure-arrival),2);
 stripe:=hotel_stripe_connect_private.authorization_state(h.owner_partner_id);
 SELECT a.account_id INTO account FROM hotel_stripe_connect_private.accounts a
 JOIN hotels_public_booking_114494_private.account_readiness v ON v.partner_id=a.partner_id
  AND v.account_id=a.account_id AND v.account_revision=a.revision
 WHERE a.partner_id=h.owner_partner_id AND a.status='CONNECTED' AND NOT a.revoked
 AND v.charges_enabled AND v.transfers_enabled AND v.verified_at<=clock_timestamp() AND v.expires_at>clock_timestamp()
 AND a.live_mode IS TRUE AND stripe->'enabled'='true'::jsonb AND (SELECT count(*)=1 AND bool_and(s.id=1 AND s.hotel_stripe_connect_enabled) FROM public.site_settings s);
 mode:=CASE WHEN NOT ready THEN 'A' WHEN account IS NULL THEN 'B' ELSE 'C' END;
 gross_total:=total+extras_total;
 IF p?'coupon_code' OR p?'coupon_email' THEN
  code:=p->>'coupon_code'; email:=p->>'coupon_email';
  IF jsonb_typeof(p->'coupon_code') IS DISTINCT FROM 'string' OR jsonb_typeof(p->'coupon_email') IS DISTINCT FROM 'string'
   OR code IS NULL OR length(code) NOT BETWEEN 1 AND 64 OR code<>upper(btrim(code)) OR code~'[[:cntrl:]]'
   OR email IS NULL OR length(email)>254 OR email<>lower(btrim(email)) OR email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  THEN RAISE EXCEPTION USING errcode='22023',message='hotels_v2_invalid_coupon_input'; END IF;
  IF p_own_order IS NOT NULL THEN
   SELECT oldq.authority,oldq.request INTO STRICT prior,prior_request
   FROM hotels_public_booking_114494_private.quotes oldq JOIN hotels_public_booking_114494_private.orders o ON o.id=oldq.id
   WHERE o.id=p_own_order AND o.mode='A';
   coupon:=prior->'coupon';
   IF prior_request IS DISTINCT FROM p OR jsonb_typeof(coupon) IS DISTINCT FROM 'object'
    OR coupon->>'code' IS DISTINCT FROM code OR (coupon->>'base_total')::numeric IS DISTINCT FROM gross_total
   THEN RAISE EXCEPTION 'hotels_v2_coupon_snapshot_changed'; END IF;
  ELSE
   IF mode<>'A' THEN RAISE EXCEPTION 'hotels_v2_coupon_mode_unsupported'; END IF;
   SELECT * INTO c FROM public.service_coupon_quote('hotels',code,gross_total,
    arrival::timestamp AT TIME ZONE 'UTC',h.id,ARRAY[lower(h.slug),lower(h.city)],auth.uid(),email);
   IF c.is_valid IS DISTINCT FROM true OR c.currency IS DISTINCT FROM 'EUR' OR c.partner_commission_bps_override IS NOT NULL
    OR c.base_total IS DISTINCT FROM gross_total OR c.final_total IS NULL OR c.discount_amount IS NULL
    OR c.final_total<>gross_total-c.discount_amount OR c.discount_amount<0 OR c.final_total<commission
   THEN RAISE EXCEPTION USING errcode='22023',message='hotels_v2_coupon_not_applicable'; END IF;
   coupon:=jsonb_build_object('id',c.coupon_id,'code',upper(c.coupon_code),'base_total',c.base_total,
    'discount_amount',c.discount_amount,'final_total',c.final_total,'partner_id',c.partner_id,
    'user_id',auth.uid());
  END IF;
  gross_total:=(coupon->>'final_total')::numeric;
 END IF;
 IF commission>gross_total THEN RAISE EXCEPTION 'hotels_114494_negative_partner_amount'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_public_booking_114494_v1','hotel_id',h.id,'partner_id',h.owner_partner_id,
  'arrival_date',arrival,'departure_date',departure,'adults',adults,'child_ages',children,'allocation',allocation,
  'mode',mode,'calendar_ready',ready,'available',hotels_public_booking_114494_private.available(allocation,arrival,departure,p_own_order),
  'currency','EUR','base_total',total,'extras_total',extras_total,'extras',extras,'gross',gross_total,
  'commission',commission,'partner_net',gross_total-commission,'commission_fingerprint',policy->>'fingerprint',
  'due_now',CASE mode WHEN 'A' THEN 0 WHEN 'B' THEN commission ELSE gross_total END,
  'due_to_partner',CASE mode WHEN 'C' THEN 0 ELSE gross_total-commission END,'account_id',account)
  || CASE WHEN coupon IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('coupon',coupon) END;
END $function$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.public_quote(p jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
 SELECT (p-ARRAY['partner_id','account_id','commission_fingerprint','partner_net','commission','coupon'])
 || CASE WHEN p?'coupon' THEN jsonb_build_object('coupon_code',p#>'{coupon,code}',
  'discount_amount',p#>'{coupon,discount_amount}','pre_discount_total',p#>'{coupon,base_total}') ELSE '{}'::jsonb END
$function$;
DO $guard$ BEGIN
 IF (SELECT encode(sha256(convert_to(pg_get_functiondef('public.hotel_v2_public_request_context_114497()'::regprocedure),'UTF8')),'hex')) IS DISTINCT FROM '88f72d2f0aa613905dcff08f0199c3ed6a22442272ba3a2332f5cb5df0516e39' THEN RAISE EXCEPTION 'predecessor_hotel_v2_public_request_context_114497_changed'; END IF;
 IF (SELECT encode(sha256(convert_to(pg_get_functiondef('public.trg_apply_service_coupon_hotel_booking()'::regprocedure),'UTF8')),'hex')) IS DISTINCT FROM '945767a9573d9e462d0d3ff4ec1b2c3a1446bd2e3ee00d4a031cc2d03bdaf1cd' THEN RAISE EXCEPTION 'predecessor_trg_apply_service_coupon_hotel_booking_changed'; END IF;
 IF (SELECT encode(sha256(convert_to(pg_get_functiondef('hotels_public_booking_114494_private.begin_core(uuid, text, jsonb)'::regprocedure),'UTF8')),'hex')) IS DISTINCT FROM '48cea3e006c816a8ea756aaac85a696806e0a4396d8ac3638247f6af3e0f1e8c' THEN RAISE EXCEPTION 'predecessor_begin_core_changed'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.begin_core(p_id uuid, p_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype; a jsonb; fresh jsonb;
 bid uuid:=gen_random_uuid(); hid uuid; created timestamptz; expires timestamptz; item jsonb; d date;
 existing hotels_public_booking_114494_private.orders%rowtype; customer_hash text;
 coupon jsonb; ref_code text; ref_source text; ref_match record; saved public.hotel_bookings%rowtype;
BEGIN
 q:=hotels_public_booking_114494_private.require_quote(p_id,p_token);
 IF p_customer IS NULL OR jsonb_typeof(p_customer)<>'object'
 OR NOT(p_customer?&ARRAY['name','email','lang'])
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_customer) k WHERE k NOT IN('name','email','lang','referral_code','referral_source'))
 OR jsonb_typeof(p_customer->'name')<>'string' OR length(btrim(p_customer->>'name')) NOT BETWEEN 1 AND 160
 OR jsonb_typeof(p_customer->'email')<>'string' OR length(p_customer->>'email')>254
 OR p_customer->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 OR p_customer->>'lang' NOT IN('pl','en','he') THEN RAISE EXCEPTION 'hotels_114494_invalid_customer'; END IF;
 customer_hash:=hotels_public_booking_114494_private.digest(p_customer);
 PERFORM pg_advisory_xact_lock(hashtextextended(p_id::text,114494));
 SELECT * INTO existing FROM hotels_public_booking_114494_private.orders WHERE id=p_id FOR UPDATE;
 IF FOUND THEN
  IF existing.customer_hash<>customer_hash THEN RAISE EXCEPTION 'hotels_114494_idempotency_conflict'; END IF;
  RETURN hotels_public_booking_114494_private.status_core(p_id);
 END IF;
 IF q.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'hotels_114494_stale_quote'; END IF;
 a:=q.authority;
 coupon:=a->'coupon';
 IF coupon IS NOT NULL THEN
  IF a->>'mode'<>'A' OR lower(btrim(p_customer->>'email')) IS DISTINCT FROM q.request->>'coupon_email'
   OR (coupon->>'user_id')::uuid IS DISTINCT FROM auth.uid() THEN
   RAISE EXCEPTION 'hotels_v2_coupon_customer_changed'; END IF;
  PERFORM 1 FROM public.service_coupons WHERE id=(coupon->>'id')::uuid AND service_type='hotels' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'hotels_v2_coupon_not_applicable'; END IF;
 END IF;
 IF p_customer?'referral_code' OR p_customer?'referral_source' THEN
  ref_code:=p_customer->>'referral_code'; ref_source:=p_customer->>'referral_source';
  IF a->>'mode'<>'A' OR jsonb_typeof(p_customer->'referral_code') IS DISTINCT FROM 'string'
   OR ref_code IS NULL OR length(ref_code) NOT BETWEEN 1 AND 64 OR ref_code !~ '^[A-Za-z0-9_]+$'
   OR ref_source IS NULL OR ref_source NOT IN('manual','url','stored') THEN RAISE EXCEPTION 'hotels_v2_invalid_referral'; END IF;
  IF EXISTS(SELECT 1 FROM public.profiles pr WHERE pr.referred_by IS NOT NULL AND
    (pr.id=auth.uid() OR lower(btrim(pr.email))=lower(btrim(p_customer->>'email')))) THEN
   ref_code:=NULL; ref_source:=NULL;
  ELSE
   SELECT * INTO ref_match FROM public.resolve_referral_code(ref_code) LIMIT 1;
   IF ref_match.referrer_user_id IS NULL OR ref_match.referrer_user_id=auth.uid()
    OR EXISTS(SELECT 1 FROM public.profiles pr WHERE pr.id=ref_match.referrer_user_id AND lower(btrim(pr.email))=lower(btrim(p_customer->>'email')))
   THEN RAISE EXCEPTION 'hotels_v2_invalid_referral'; END IF;
   ref_code:=ref_match.referral_code;
  END IF;
 END IF;
 PERFORM hotels_public_booking_114494_private.lock_inventory(a->'allocation',(a->>'arrival_date')::date,(a->>'departure_date')::date);
 fresh:=hotels_public_booking_114494_private.quote_core(q.request);
 IF fresh IS DISTINCT FROM a THEN RAISE EXCEPTION 'hotels_114494_stale_quote'; END IF;
 IF a->>'mode'<>'A' AND a->'available' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'hotels_114494_unavailable'; END IF;
 created:=clock_timestamp();expires:=created+interval '15 minutes';
 IF a->>'mode'<>'A' THEN
  hid:=gen_random_uuid();
  INSERT INTO public.hotel_inventory_holds(id,hotel_id,expires_at,configuration_fingerprint,created_at,updated_at)
  VALUES(hid,(a->>'hotel_id')::uuid,expires,hotels_public_booking_114494_private.digest(a),created,created);
  FOR item IN SELECT value FROM jsonb_array_elements(a->'allocation') LOOP
   FOR d IN SELECT day::date FROM generate_series((a->>'arrival_date')::date,(a->>'departure_date')::date-1,interval '1 day') day LOOP
    INSERT INTO public.hotel_inventory_commitments(hotel_id,room_type_id,stay_date,hold_id,units,expires_at)
    VALUES((a->>'hotel_id')::uuid,(item->>'room_type_id')::uuid,d,hid,(item->>'units')::integer,expires);
   END LOOP;
  END LOOP;
 END IF;
 INSERT INTO hotels_public_booking_114494_private.orders(id,booking_id,mode,hold_id,status,actor_id,customer_hash,account_id)
 VALUES(p_id,bid,a->>'mode',hid,CASE WHEN a->>'mode'='A' THEN 'request_pending' ELSE 'payment_pending' END,
  coalesce(auth.uid(),p_id),customer_hash,a->>'account_id');
 INSERT INTO public.hotel_seven_arches_public_booking_transaction_context
  (backend_pid,transaction_id,booking_id,hotel_id,quote_fingerprint,authority_token,actor_id)
 VALUES(pg_backend_pid(),txid_current(),bid,(a->>'hotel_id')::uuid,hotels_public_booking_114494_private.digest(a),
  hotels_public_booking_114494_private.digest(a),auth.uid());
 INSERT INTO public.hotel_bookings(id,hotel_id,customer_name,customer_email,arrival_date,departure_date,num_adults,num_children,
  nights,base_price,extras_price,final_price,total_price,status,lang,selected_extras,pricing_breakdown,booking_details,
  pricing_quote_fingerprint,pricing_authority_token,pricing_quote_expires_at,pricing_allocation,
  coupon_code,referral_code,referral_source,user_id)
 VALUES(bid,(a->>'hotel_id')::uuid,p_customer->>'name',p_customer->>'email',(a->>'arrival_date')::date,(a->>'departure_date')::date,
  (a->>'adults')::integer,jsonb_array_length(a->'child_ages'),(a->>'departure_date')::date-(a->>'arrival_date')::date,
  coalesce((coupon->>'base_total')::numeric,(a->>'base_total')::numeric),(a->>'extras_total')::numeric,(a->>'gross')::numeric,(a->>'gross')::numeric,'pending',p_customer->>'lang',
  a->'extras',jsonb_build_object('contract','114494','allocation',a->'allocation'),jsonb_build_object('contract','114494','mode',a->>'mode'),
  hotels_public_booking_114494_private.digest(a),hotels_public_booking_114494_private.digest(a),q.expires_at,a->'allocation',coupon->>'code',ref_code,ref_source,
  CASE WHEN coupon IS NOT NULL THEN auth.uid() ELSE NULL END) RETURNING * INTO saved;
 IF coupon IS NOT NULL AND (saved.coupon_id IS DISTINCT FROM (coupon->>'id')::uuid
   OR upper(saved.coupon_code) IS DISTINCT FROM coupon->>'code'
   OR saved.coupon_discount_amount IS DISTINCT FROM (coupon->>'discount_amount')::numeric
   OR saved.total_price IS DISTINCT FROM (a->>'gross')::numeric
   OR saved.coupon_partner_id IS DISTINCT FROM (coupon->>'partner_id')::uuid
   OR saved.coupon_partner_commission_bps IS NOT NULL) THEN RAISE EXCEPTION 'hotels_v2_coupon_write_mismatch'; END IF;
 IF ref_code IS NOT NULL AND saved.referral_referrer_user_id IS DISTINCT FROM ref_match.referrer_user_id
 THEN RAISE EXCEPTION 'hotels_v2_referral_write_mismatch'; END IF;
 IF a->>'mode'<>'A' THEN PERFORM hotels_public_booking_114494_private.enqueue(p_id,'checkout'); END IF;
 RETURN hotels_public_booking_114494_private.status_core(p_id);
END $function$;

CREATE OR REPLACE FUNCTION public.trg_apply_service_coupon_hotel_booking()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_code text := upper(trim(coalesce(NEW.coupon_code, '')));
  v_base numeric;
  v_quote record;
  v_hotel_slug text;
  v_hotel_city text;
  v_service_at timestamptz;
  v_categories text[];
  v_manual_adjustment jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  -- Native A quotes and coupon redemptions are immutable after initial insertion.
  -- Existing snapshot guard independently rejects any change of the financial fields.
  IF TG_OP='UPDATE' AND OLD.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
   AND OLD.coupon_id IS NOT NULL AND EXISTS(
    SELECT 1 FROM hotels_public_booking_114494_private.orders o
    JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
    WHERE o.booking_id=OLD.id AND o.mode='A' AND q.authority?'coupon')
  THEN
   IF NEW.customer_email IS DISTINCT FROM OLD.customer_email OR NEW.user_id IS DISTINCT FROM OLD.user_id
   THEN RAISE EXCEPTION 'hotels_v2_coupon_customer_immutable'; END IF;
   RETURN NEW;
  END IF;
  v_manual_adjustment := to_jsonb(NEW)->'admin_manual_adjustment';
  IF lower(coalesce(v_manual_adjustment->>'enabled', 'false')) IN ('true', 't', '1', 'yes') THEN
    NEW.total_price := round(greatest(coalesce(NEW.total_price, NEW.final_price, 0), 0), 2);
    NEW.final_price := round(greatest(coalesce(NEW.final_price, NEW.total_price, 0), 0), 2);
    NEW.base_price := round(greatest(coalesce(NEW.base_price, NEW.final_price, NEW.total_price, 0), 0), 2);
    RETURN NEW;
  END IF;

  v_base := round(greatest(coalesce(
    NEW.base_price,
    NEW.final_price + coalesce(NEW.coupon_discount_amount, 0),
    NEW.total_price,
    0
  ), 0), 2);

  IF v_code = '' AND NEW.coupon_id IS NOT NULL THEN
    SELECT upper(trim(coalesce(code, '')))
    INTO v_code
    FROM public.service_coupons
    WHERE id = NEW.coupon_id
      AND service_type = 'hotels'
    LIMIT 1;
  END IF;

  IF v_code = '' THEN
    NEW.coupon_id := NULL;
    NEW.coupon_code := NULL;
    NEW.coupon_discount_amount := 0;
    NEW.coupon_partner_id := NULL;
    NEW.coupon_partner_commission_bps := NULL;
    NEW.base_price := coalesce(NEW.base_price, v_base);
    NEW.final_price := coalesce(NEW.final_price, NEW.total_price, NEW.base_price, v_base);
    NEW.total_price := coalesce(NEW.final_price, NEW.total_price, v_base);
    RETURN NEW;
  END IF;

  IF NEW.hotel_id IS NOT NULL THEN
    SELECT slug, city
    INTO v_hotel_slug, v_hotel_city
    FROM public.hotels
    WHERE id = NEW.hotel_id
    LIMIT 1;
  END IF;

  v_categories := array_remove(ARRAY[
    lower(nullif(NEW.hotel_slug, '')),
    lower(nullif(v_hotel_slug, '')),
    lower(nullif(v_hotel_city, ''))
  ], NULL);

  v_service_at := COALESCE(
    NEW.arrival_date::timestamptz,
    NEW.created_at,
    now()
  );

  IF TG_OP='INSERT' THEN
    PERFORM 1 FROM public.service_coupons WHERE service_type='hotels' AND upper(code)=v_code FOR UPDATE;
  END IF;
  SELECT *
  INTO v_quote
  FROM public.service_coupon_quote(
    'hotels',
    v_code,
    v_base,
    v_service_at,
    NEW.hotel_id,
    v_categories,
    public.try_uuid(to_jsonb(NEW)->>'user_id'),
    NEW.customer_email
  );

  IF coalesce(v_quote.is_valid, false) IS NOT TRUE THEN
    RAISE EXCEPTION '%', coalesce(v_quote.message, 'Invalid coupon');
  END IF;

  NEW.coupon_id := v_quote.coupon_id;
  NEW.coupon_code := v_quote.coupon_code;
  NEW.coupon_discount_amount := round(coalesce(v_quote.discount_amount, 0), 2);
  NEW.coupon_partner_id := v_quote.partner_id;
  NEW.coupon_partner_commission_bps := v_quote.partner_commission_bps_override;
  NEW.base_price := round(coalesce(v_quote.base_total, v_base), 2);
  NEW.final_price := round(coalesce(v_quote.final_total, v_base), 2);
  NEW.total_price := NEW.final_price;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_request_context_114497()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE
  v_hotel public.hotels%rowtype;
  v_rooms jsonb;
  v_rules jsonb;
  v_enabled boolean;
BEGIN
  PERFORM hotels_public_booking_114494_private.require_safety();
  SELECT * INTO STRICT v_hotel FROM public.hotels
  WHERE id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid;
  IF v_hotel.architecture_version IS DISTINCT FROM 'rooms_v2'
    OR v_hotel.is_published IS DISTINCT FROM true THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_property_unavailable';
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id',r.id,'code',r.code,'name_i18n',r.name_i18n,
    'max_occupancy',r.max_occupancy,
    'children_policy_override',r.children_policy_override,
    'minimum_child_age_override',r.minimum_child_age_override
  ) ORDER BY r.code),'[]'::jsonb) INTO v_rooms
  FROM public.hotel_room_types r WHERE r.hotel_id=v_hotel.id
    AND r.status='active';
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'min_guest_count',rule.min_guest_count,
    'max_guest_count',rule.max_guest_count,
    'allocation_mode',rule.allocation_mode
  ) ORDER BY rule.min_guest_count),'[]'::jsonb) INTO v_rules
  FROM public.hotel_room_allocation_rules rule
  WHERE rule.hotel_id=v_hotel.id AND rule.is_active
    AND rule.review_status='reviewed';
  SELECT request_mode_enabled INTO v_enabled
  FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton;
  RETURN jsonb_build_object(
    'contract_version','hotels_v2_public_request_context_114497_v1',
    'hotel_id',v_hotel.id,
    'can_submit',coalesce(v_enabled,false)
      AND hotels_public_booking_114494_private.public_booking_state() IS FALSE,
    'minimum_stay_nights',v_hotel.minimum_stay_nights,
    'maximum_stay_nights',365,
    'booking_codes_version','hotels_v2_mode_a_codes_v1',
    'currency',v_hotel.currency,
    'children_policy',v_hotel.children_policy,
    'minimum_child_age',v_hotel.minimum_child_age,
    'rooms',v_rooms,
    'allocation_rules',v_rules,
    'extras',coalesce(v_hotel.pricing_extras->'items','[]'::jsonb)
  );
END $function$;
DO $guard$ BEGIN IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_after_change_not_exact'; END IF; END $guard$;
COMMIT;
