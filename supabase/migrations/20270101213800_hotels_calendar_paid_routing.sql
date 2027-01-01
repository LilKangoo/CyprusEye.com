-- 7 Kamares only. Keep the existing safety ledger, manual coverage decisions,
-- source/version checks, inventory, paid checkout, webhook and receipts.
DO $guard$
DECLARE item record;
BEGIN
 FOR item IN SELECT * FROM (VALUES
 ('hotels_public_booking_114494_private.calendar_ready(uuid,date,date)','320c3777dbe493b1f31e870c9faf405e'),
 ('hotels_public_booking_114494_private.quote_core(jsonb,uuid)','69591c422b7e04c3197b9d6d96bc6e79'),
 ('public.hotel_v2_public_paid_options_v1(jsonb)','35b0cdb701d777be072f38fdc070404e'),
 ('public.hotel_v2_public_create_paid_quote_v1(jsonb)','be54175ec980885925bd9e1988315dbf'),
 ('public.hotel_v2_public_begin_paid_booking_v1(uuid,text,jsonb)','7aa58b1c623ba3edad67e7f56cd6f052'),
 ('public.hotel_v2_public_begin_auto_booking_stage42(uuid,text,jsonb)','53f48c8b0067cd0c2755b11f788e4931'),
 ('public.hotel_v2_public_auto_options_stage42(jsonb)','86be0cb70f3427876f98821b54e01f80'),
 ('public.hotel_v2_public_create_auto_quote_stage42(jsonb)','a7b1fe61cd27e967c1bc4e58db025688')
 ) v(signature,source_md5) LOOP
 IF md5(pg_get_functiondef(item.signature::regprocedure)) IS DISTINCT FROM item.source_md5 THEN
 RAISE EXCEPTION 'Unexpected production definition %',item.signature; END IF;
 END LOOP;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $guard$;

CREATE TABLE hotels_public_booking_114494_private.automatic_booking_preferences(
 hotel_id uuid NOT NULL CHECK(hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'),
 revision bigint NOT NULL CHECK(revision>0), enabled boolean NOT NULL,
 changed_at timestamptz NOT NULL DEFAULT clock_timestamp(), changed_by uuid NOT NULL,
 PRIMARY KEY(hotel_id,revision));
ALTER TABLE hotels_public_booking_114494_private.automatic_booking_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_public_booking_114494_private.automatic_booking_preferences FROM PUBLIC,anon,authenticated;

CREATE FUNCTION hotels_public_booking_114494_private.auto_preference(h uuid)
 RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $fn$
 SELECT h='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND coalesce((
 SELECT enabled FROM hotels_public_booking_114494_private.automatic_booking_preferences
 WHERE hotel_id=h ORDER BY revision DESC LIMIT 1),true)
$fn$;
REVOKE ALL ON FUNCTION hotels_public_booking_114494_private.auto_preference(uuid) FROM PUBLIC,anon,authenticated;

-- For a new, reviewed Booking.com feed only. Do not extrapolate beyond the last
-- night represented by this exact completed sync. Missing days or orphan blocks
-- invalidate the entire source. Existing manual approvals/revocations take priority.
CREATE FUNCTION hotels_public_booking_114494_private.import_until(src uuid, run_id uuid, n integer)
 RETURNS date LANGUAGE sql STABLE SET search_path=pg_catalog AS $fn$
 WITH events AS (
   SELECT id,starts_on,ends_on,room_type_id,hotel_id FROM hotels_v2_private.hotel_external_calendar_events
   WHERE source_id=src AND last_seen_run_id=run_id AND event_status='active'
 ), blocks AS (
   SELECT event_id,stay_date,room_type_id,hotel_id,last_seen_run_id,units_blocked FROM hotels_v2_private.hotel_external_calendar_day_blocks
   WHERE source_id=src AND is_active
 )
 SELECT CASE WHEN count(*)=n AND n>0 AND bool_and(ends_on>starts_on)
   AND NOT EXISTS(SELECT 1 FROM blocks d LEFT JOIN events e ON d.event_id=e.id
     WHERE e.id IS NULL OR d.last_seen_run_id IS DISTINCT FROM run_id OR d.room_type_id IS DISTINCT FROM e.room_type_id
       OR d.hotel_id IS DISTINCT FROM e.hotel_id OR d.units_blocked<>1 OR d.stay_date<e.starts_on OR d.stay_date>=e.ends_on)
   AND NOT EXISTS(SELECT 1 FROM events e WHERE e.ends_on-e.starts_on <>
     (SELECT count(DISTINCT b.stay_date) FROM blocks b WHERE b.event_id=e.id))
 THEN max(ends_on) END FROM events
$fn$;
REVOKE ALL ON FUNCTION hotels_public_booking_114494_private.import_until(uuid,uuid,integer) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.calendar_ready(p_room uuid, p_from date, p_until date)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 -- Preserve the current one-enabled-source-per-Room contract. Disabled
 -- historical sources do not participate; conflicting enabled sources fail shut.
 SELECT coalesce(count(*)=1 AND bool_and(coalesce(
  s.is_enabled AND s.review_status='reviewed'
  AND s.source_type IN('ical','airbnb','booking_com')
  AND b.version IS NOT NULL AND st.last_success_at IS NOT NULL
  AND st.last_success_at<=clock_timestamp()
  AND st.last_success_at>=clock_timestamp()-make_interval(mins=>least(30,2*
    CASE WHEN s.configuration->>'sync_interval_minutes' ~ '^[0-9]{1,4}$'
     THEN (s.configuration->>'sync_interval_minutes')::integer ELSE 0 END))
  AND CASE WHEN s.configuration->>'sync_interval_minutes' ~ '^[0-9]{1,4}$'
    THEN (s.configuration->>'sync_interval_minutes')::integer BETWEEN 15 AND 1440 ELSE false END
  AND st.consecutive_failures=0 AND st.last_error_code IS NULL
  AND (st.last_failure_at IS NULL OR st.last_failure_at<=st.last_success_at)
  AND run.status='succeeded' AND run.finished_at IS NOT NULL
  AND run.source_version=s.version AND run.binding_version=b.version
  AND ((approval.version IS NULL AND s.source_type='booking_com'
   AND run.active_event_count=st.last_active_event_count
   AND p_from<p_until AND p_until<=hotels_public_booking_114494_private.import_until(s.id,run.id,run.active_event_count::integer))
   OR (approval.version IS NOT NULL AND NOT approval.revoked
  AND approval.coverage_from<=p_from AND approval.coverage_until>=p_until
  AND approval.source_version=s.version AND approval.binding_version=b.version
  AND approval.source_hash=hotels_public_booking_114494_private.source_hash(s.id)))
 ,false)),false)
 FROM public.hotel_calendar_source_configs s
 LEFT JOIN hotels_v2_private.hotel_external_calendar_source_secrets b ON b.source_id=s.id
  AND b.hotel_id=s.hotel_id AND b.room_type_id=s.room_type_id
 LEFT JOIN hotels_v2_private.hotel_external_calendar_source_state st ON st.source_id=s.id
 LEFT JOIN hotels_v2_private.hotel_external_calendar_sync_runs run ON run.id=st.last_run_id AND run.source_id=s.id
 LEFT JOIN LATERAL (SELECT * FROM hotels_public_booking_114494_private.coverage c
  WHERE c.source_id=s.id ORDER BY version DESC LIMIT 1) approval ON true
 WHERE s.room_type_id=p_room AND s.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND s.is_enabled
$function$;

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
 -- Only fresh sales take the switch into account. A paid hold must still
 -- pass the physical calendar, price and account rechecks at settlement.
 IF p_own_order IS NULL THEN
   ready:=ready AND hotels_public_booking_114494_private.auto_preference(h.id)
     AND EXISTS(SELECT FROM hotels_stage42_auto_private.gate WHERE singleton AND enabled)
     AND EXISTS(SELECT FROM hotels_paid_release_v1_private.gate WHERE singleton AND enabled);
 ELSIF EXISTS(SELECT FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_own_order AND o.mode='A') THEN
   ready:=false;
 END IF;
 IF NOT ready THEN account:=NULL; END IF;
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

CREATE OR REPLACE FUNCTION public.hotel_v2_public_paid_options_v1(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE a jsonb; route text; v_public_enabled boolean;
BEGIN
 -- Keep the complete safety and lifecycle validation, once per call.
 v_public_enabled:=hotels_public_booking_114494_private.public_booking_state();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF a->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_scope'; END IF;
 IF a->>'mode'='A' AND a->'available'='true'::jsonb AND a->'due_now'='0'::jsonb THEN
  IF v_public_enabled IS FALSE AND coalesce((SELECT request_mode_enabled FROM hotels_public_booking_114497_private.request_mode_gate WHERE singleton),false) THEN route:='request'; END IF;
 ELSIF v_public_enabled IS FALSE AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.gate WHERE singleton AND enabled) AND a->>'mode' IN('B','C') AND (a->>'mode'='C' OR hotels_stage42_auto_private.eligible(a)) AND hotels_paid_release_v1_private.eligible(a) THEN route:='paid'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_v2_paid_options_v1','quote',hotels_public_booking_114494_private.public_quote(a),
 'route',route,'can_submit',route IS NOT NULL);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_create_paid_quote_v1(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE a jsonb; result jsonb; qid uuid;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF (a->>'mode'='B' AND NOT hotels_stage42_auto_private.eligible(a)) OR hotels_paid_release_v1_private.eligible(a) IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_paid_mode_required'; END IF;
 result:=hotels_public_booking_114494_private.issue_quote(p_request);
 IF result#>>'{quote,mode}' IS DISTINCT FROM a->>'mode' OR hotels_paid_release_v1_private.eligible(result->'quote') IS DISTINCT FROM true THEN RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_paid_mode_required'; END IF;
 qid:=(result->>'quote_id')::uuid;
 INSERT INTO hotels_paid_release_v1_private.quotes(quote_id) VALUES(qid);
 RETURN result;
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_paid_booking_v1(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype; result jsonb;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 q:=hotels_public_booking_114494_private.require_quote(p_quote_id,p_lookup_token);
 IF NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes WHERE quote_id=p_quote_id)
 OR hotels_paid_release_v1_private.eligible(q.authority) IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_quote_scope'; END IF;
 IF q.authority->>'mode'='B' AND NOT hotels_stage42_auto_private.eligible(q.authority) THEN
 RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_quote_scope'; END IF;
 PERFORM pg_advisory_xact_lock_shared(hashtextextended(q.authority->>'hotel_id',702013));
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 result:=hotels_public_booking_114494_private.begin_core(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM q.authority->>'mode'
 OR result->'payment_required' IS DISTINCT FROM 'true'::jsonb THEN
  RAISE EXCEPTION 'hotels_paid_v1_receipt_scope'; END IF;
 RETURN result;
END $function$;

-- Retire only the no-charge intake. Preserve reads and idempotent lookups of
-- historical confirmed orders; no old client may confirm a new B without paying.
CREATE OR REPLACE FUNCTION public.hotel_v2_public_auto_options_stage42(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE a jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 a:=hotels_public_booking_114494_private.quote_core(p_request);
 IF a->>'mode' IS DISTINCT FROM 'B' THEN RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_auto_mode_required'; END IF;
 RETURN jsonb_build_object('contract_version','hotels_stage42_auto_options_v1','quote',hotels_public_booking_114494_private.public_quote(a),
 'can_submit',false);
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_create_auto_quote_stage42(p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 RAISE EXCEPTION USING errcode='42501',message='hotels_paid_checkout_required';
END $function$;

CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_auto_booking_stage42(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE result jsonb;
BEGIN
 PERFORM hotels_stage42_auto_private.require_enabled();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 IF NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o JOIN hotels_stage42_auto_private.quotes q ON q.quote_id=o.id
 WHERE o.id=p_quote_id AND o.mode='B' AND o.status IN('confirmed','cancelled')) THEN
 RAISE EXCEPTION USING errcode='42501',message='hotels_paid_checkout_required'; END IF;
 result:=hotels_stage42_auto_private.begin_b(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM 'B'
 OR result->>'status' NOT IN('confirmed','cancelled') OR result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
 RAISE EXCEPTION 'hotels_stage42_auto_receipt_scope'; END IF;
 RETURN result;
END $function$;

-- One property-scoped admin switch with optimistic concurrency and an append-only log.
CREATE FUNCTION public.ce_hotel_auto_policy(p_hotel uuid,p_enabled boolean DEFAULT NULL,p_revision bigint DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE rev bigint; preference boolean; room_states jsonb; gates boolean;
 valid_recipient boolean; day0 date:=(clock_timestamp() AT TIME ZONE 'UTC')::date;
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true OR
    p_hotel IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR
    NOT EXISTS(SELECT FROM public.hotels h WHERE h.id=p_hotel AND h.is_published AND h.architecture_version='rooms_v2')
 THEN RAISE EXCEPTION USING errcode='42501',message='hotel_admin_scope'; END IF;
 IF p_enabled IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended(p_hotel::text,702013)); END IF;
 SELECT coalesce(max(revision),0) INTO rev FROM hotels_public_booking_114494_private.automatic_booking_preferences WHERE hotel_id=p_hotel;
 preference:=hotels_public_booking_114494_private.auto_preference(p_hotel);
 IF p_enabled IS NOT NULL THEN
   IF p_revision IS DISTINCT FROM rev THEN RAISE EXCEPTION USING errcode='40001',message='hotel_policy_changed'; END IF;
   IF preference IS DISTINCT FROM p_enabled THEN
     preference:=p_enabled;rev:=rev+1;
     INSERT INTO hotels_public_booking_114494_private.automatic_booking_preferences(hotel_id,revision,enabled,changed_by) VALUES(p_hotel,rev,preference,auth.uid());
   END IF;
 END IF;
 gates:=hotels_public_booking_114494_private.public_booking_state() IS FALSE
  AND EXISTS(SELECT FROM hotels_stage42_auto_private.gate WHERE singleton AND enabled)
  AND EXISTS(SELECT FROM hotels_paid_release_v1_private.gate WHERE singleton AND enabled);
 SELECT EXISTS(SELECT FROM public.hotels h JOIN hotel_stripe_connect_private.accounts a ON a.partner_id=h.owner_partner_id
 JOIN hotels_public_booking_114494_private.account_readiness v ON v.partner_id=a.partner_id
  AND v.account_id=a.account_id AND v.account_revision=a.revision
 WHERE h.id=p_hotel AND a.status='CONNECTED' AND NOT a.revoked AND a.live_mode IS TRUE
 AND v.charges_enabled AND v.transfers_enabled AND v.verified_at<=clock_timestamp() AND v.expires_at>clock_timestamp()
 AND hotel_stripe_connect_private.authorization_state(h.owner_partner_id)->'enabled'='true'::jsonb
 AND (SELECT count(*)=1 AND bool_and(s.id=1 AND s.hotel_stripe_connect_enabled) FROM public.site_settings s)) INTO valid_recipient;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',r.id,'ready',hotels_public_booking_114494_private.calendar_ready(r.id,day0,day0+2)) ORDER BY r.code),'[]'::jsonb)
 INTO room_states FROM public.hotel_room_types r WHERE r.status='active' AND r.hotel_id=p_hotel;
 RETURN jsonb_build_object('hotel_id',p_hotel,'revision',rev,'enabled',preference,'gates',gates,'stripe',valid_recipient,'rooms',room_states);
END $fn$;
REVOKE ALL ON FUNCTION public.ce_hotel_auto_policy(uuid,boolean,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ce_hotel_auto_policy(uuid,boolean,bigint) TO authenticated;
DO $verify$
BEGIN
 IF has_function_privilege('anon','public.ce_hotel_auto_policy(uuid,boolean,bigint)','execute')
 OR NOT has_function_privilege('authenticated','public.ce_hotel_auto_policy(uuid,boolean,bigint)','execute')
 OR has_table_privilege('authenticated','hotels_public_booking_114494_private.automatic_booking_preferences','insert')
 OR has_function_privilege('anon','hotels_public_booking_114494_private.auto_preference(uuid)','execute')
 OR has_function_privilege('authenticated','hotels_public_booking_114494_private.import_until(uuid,uuid,integer)','execute')
 THEN RAISE EXCEPTION 'Unexpected policy privileges'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_post_114489_private.safe_state_114490();
END $verify$;
NOTIFY pgrst,'reload schema';
