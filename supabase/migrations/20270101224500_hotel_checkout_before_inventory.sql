-- Only web Checkout for the published 7 Kamares pilot. A payment deadline
-- is not a reservation. The existing paid webhook owns allocation and iCal.
set local lock_timeout='2s';
set local statement_timeout='25s';
create table hotels_public_booking_114494_private.web_checkout (
 order_id uuid primary key references hotels_public_booking_114494_private.quotes(id),
 started_at timestamptz not null default clock_timestamp(),
 confirming_at timestamptz,
 closed_at timestamptz,
 closed_by uuid,
 close_source text check(close_source in ('guest','admin'))
);
alter table hotels_public_booking_114494_private.web_checkout enable row level security;
revoke all on hotels_public_booking_114494_private.web_checkout from public,anon,authenticated;

-- Virtual deadline while the order has no inventory rows. The order's opaque
-- hold_id becomes a real, consumed receipt only inside verified settlement.
create function hotels_public_booking_114494_private.payment_clocks() returns table(id uuid,hotel_id uuid,status text,expires_at timestamptz)
language sql stable security definer set search_path='pg_catalog' as $$
 select id,hotel_id,status,expires_at from public.hotel_inventory_holds
 union all
 select o.hold_id,(q.authority->>'hotel_id')::uuid,'active',o.created_at+interval '15 minutes'
 from hotels_public_booking_114494_private.orders o join hotels_public_booking_114494_private.web_checkout w on w.order_id=o.id
 join hotels_public_booking_114494_private.quotes q on q.id=o.id where o.mode in ('B','C')
 and not exists(select from public.hotel_inventory_holds h where h.id=o.hold_id);
$$;
revoke all on function hotels_public_booking_114494_private.payment_clocks() from public,anon,authenticated;
create or replace function public.ce_begin_hotel_web_checkout(p_quote_id uuid,p_lookup_token text,p_customer jsonb)
returns jsonb language plpgsql security definer set search_path='pg_catalog' set statement_timeout='15s' as $$
declare q hotels_public_booking_114494_private.quotes%rowtype;
begin
 q:=hotels_public_booking_114494_private.require_quote(p_quote_id,p_lookup_token);
 if q.authority->>'hotel_id' is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca' or q.authority->>'mode' not in ('B','C')
  or q.authority->'calendar_ready' is distinct from 'true'::jsonb or not(p_customer?'phone') then
  raise exception 'web_checkout_scope';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_quote_id::text,114494));
 if not exists(select from hotels_public_booking_114494_private.orders where id=p_quote_id) then
  insert into hotels_public_booking_114494_private.web_checkout(order_id) values(p_quote_id);
 elsif not exists(select from hotels_public_booking_114494_private.web_checkout where order_id=p_quote_id) then
  raise exception 'checkout_channel_changed';
 end if;
 return public.hotel_v2_public_begin_paid_booking_v1(p_quote_id,p_lookup_token,p_customer);
end $$;

-- Existing lock_inventory takes the same sorted advisory locks as confirm_core.
-- This fence serializes actual payment attempts without taking nights out of stock.
create function hotels_public_booking_114494_private.other_payment(a jsonb, own_id uuid)
returns boolean language sql volatile security definer set search_path='pg_catalog' as $$
 select exists(
 select from hotels_public_booking_114494_private.web_checkout w join hotels_public_booking_114494_private.orders o on o.id=w.order_id
 join hotels_public_booking_114494_private.quotes q on q.id=o.id
 where w.confirming_at is not null and w.closed_at is null and o.id<>own_id
 and (o.status='payment_pending' or (o.status='expired' and not exists(
   select from hotels_public_booking_114494_private.payment_jobs j where j.order_id=o.id and j.kind='expire_session' and j.status='succeeded')))
 and (q.authority->>'arrival_date')::date < (a->>'departure_date')::date
 and (q.authority->>'departure_date')::date > (a->>'arrival_date')::date
 and exists(select from jsonb_array_elements(q.authority->'allocation') x
 join jsonb_array_elements(a->'allocation') y on x->>'room_type_id'=y->>'room_type_id'))
$$;
revoke all on function hotels_public_booking_114494_private.other_payment(jsonb,uuid) from public,anon,authenticated;

create function public.ce_start_hotel_payment(p_order uuid,p_token text)
returns text language plpgsql security definer set search_path='pg_catalog' set statement_timeout='12s' as $$
declare o hotels_public_booking_114494_private.orders%rowtype; q hotels_public_booking_114494_private.quotes%rowtype; a jsonb;
begin
 perform hotels_paid_release_v1_private.require_enabled();
 perform hotels_public_booking_114494_private.require_guest_transaction_window(p_order,p_token,true);
 q:=hotels_public_booking_114494_private.require_quote(p_order,p_token); a:=q.authority;
 perform pg_advisory_xact_lock_shared(hashtextextended(a->>'hotel_id',702013));
 select * into strict o from hotels_public_booking_114494_private.orders where id=p_order for update;
 if o.status<>'payment_pending' or o.paid_at is not null or o.mode not in('B','C') or o.session_id is null or
  not exists(select from hotels_public_booking_114494_private.web_checkout where order_id=p_order and closed_at is null) then return 'closed';end if;
 perform hotels_public_booking_114494_private.lock_inventory(a->'allocation',(a->>'arrival_date')::date,(a->>'departure_date')::date);
 if hotels_public_booking_114494_private.quote_core(q.request,p_order) is distinct from a then return 'changed';end if;
 if hotels_public_booking_114494_private.other_payment(a,p_order) then return 'busy';end if;
 if not exists(select from hotels_public_booking_114494_private.payment_clocks() where id=o.hold_id and status='active'
  and expires_at>clock_timestamp()+interval '60 seconds') then return 'timeout';end if;
 update hotels_public_booking_114494_private.web_checkout set confirming_at=coalesce(confirming_at,clock_timestamp()) where order_id=p_order;
 return 'ready';
end $$;

-- Guest lookup proof or a signed-in admin. Never expose a client secret in Postgres.
create function public.ce_hotel_checkout_target(p_order uuid,p_token text default null)
returns jsonb language plpgsql security definer set search_path='pg_catalog' as $$
declare result jsonb;
begin
 if p_token is null then
  if auth.uid() is null or public.is_current_user_admin() is distinct from true then raise insufficient_privilege;end if;
 else
  perform hotels_public_booking_114494_private.require_guest_transaction_window(p_order,p_token,false);
 end if;
 select jsonb_build_object('session',o.session_id,'order_id',o.id,'actor',case when p_token is null then auth.uid() end,
  'embedded',w.order_id is not null,'amount',(q.authority->>'due_now')::numeric*100)
 into strict result from hotels_public_booking_114494_private.orders o join hotels_public_booking_114494_private.quotes q on q.id=o.id
 join hotels_paid_release_v1_private.quotes live on live.quote_id=o.id
 join hotels_public_booking_114494_private.payment_clocks() h on h.id=o.hold_id
 join public.hotel_bookings b on b.id=o.booking_id
 left join hotels_public_booking_114494_private.web_checkout w on w.order_id=o.id
 where o.id=p_order and o.status='payment_pending' and o.paid_at is null and o.mode in('B','C')
 and o.payment_id is null and o.session_id is not null and h.status='active'
 and h.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' and b.hotel_id=h.hotel_id and b.status='pending'
 and (p_token is null or (w.order_id is not null and h.expires_at>clock_timestamp()));
 return result;
end $$;

-- Service-only receipt after Stripe reports expired + unpaid, never a browser assertion.
create function public.ce_close_unpaid_stay(p_order uuid,p_session text,p_admin uuid)
returns boolean language plpgsql security definer set search_path='pg_catalog' as $$
declare o hotels_public_booking_114494_private.orders%rowtype;
begin
 perform hotels_public_booking_114494_private.require_service();
 perform hotels_public_booking_114494_private.require_safety();
 select ord.* into strict o from hotels_public_booking_114494_private.orders ord join hotels_paid_release_v1_private.quotes live on live.quote_id=ord.id
 join hotels_public_booking_114494_private.payment_clocks() h on h.id=ord.hold_id
 where ord.id=p_order and ord.mode in ('B','C') and h.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' for update of ord;
 if o.session_id is null or o.session_id is distinct from p_session or o.paid_at is not null or o.payment_id is not null then
   raise exception 'hotel_close_conflict';end if;
 if o.status='expired' then return true;end if;
 if o.status<>'payment_pending' or not exists(select from public.hotel_bookings where id=o.booking_id and status='pending')
  or exists(select from public.hotel_booking_room_allocations where booking_id=o.booking_id and status='active') then
  raise exception 'hotel_stay_changed';end if;
 insert into hotels_public_booking_114494_private.web_checkout(order_id,closed_at,closed_by,close_source)
 values(p_order,clock_timestamp(),p_admin,case when p_admin is null then 'guest' else 'admin' end)
 on conflict(order_id) do update set closed_at=excluded.closed_at,closed_by=excluded.closed_by,close_source=excluded.close_source;
 perform hotels_public_booking_114494_private.release_hold(o.hold_id,'released');
 update hotels_public_booking_114494_private.orders set status='expired',checkout_url=null where id=p_order;
 if not exists(select from public.hotel_bookings where id=o.booking_id and status='cancelled') then raise exception 'hotel_close_incomplete';end if;
 return true;
end $$;
revoke all on function public.ce_close_unpaid_stay(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.ce_close_unpaid_stay(uuid,text,uuid) to service_role;

create function public.ce_hotel_payment_list(p_hotel uuid)
returns jsonb language plpgsql stable security definer set search_path='pg_catalog' as $$
begin
 if auth.uid() is null or public.is_current_user_admin() is distinct from true or p_hotel is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid then raise insufficient_privilege;end if;
 return (select coalesce(jsonb_agg(x),'[]'::jsonb) from (
 select o.id,o.booking_id,b.arrival_date,b.departure_date,h.expires_at,
  array(select a->>'room_type_id' from jsonb_array_elements(q.authority->'allocation') a) rooms,
  q.authority->'due_now' due_now,o.session_id is not null as ready,
  case when w.close_source is not null then 'closed' when o.status<>'payment_pending' then o.status
   when w.confirming_at is not null then 'processing' when w.order_id is null then 'held' else 'open' end as state
 from hotels_public_booking_114494_private.orders o join hotels_paid_release_v1_private.quotes live on live.quote_id=o.id
 join hotels_public_booking_114494_private.quotes q on q.id=o.id join public.hotel_bookings b on b.id=o.booking_id
 join hotels_public_booking_114494_private.payment_clocks() h on h.id=o.hold_id left join hotels_public_booking_114494_private.web_checkout w on w.order_id=o.id
 where o.mode in ('B','C') and b.hotel_id=p_hotel and h.hotel_id=p_hotel and o.paid_at is null and o.status in ('payment_pending','expired','payment_failed')
 and (o.status='payment_pending' or o.created_at>now()-interval '7 days')
 order by (o.status='payment_pending') desc,o.created_at desc limit 100) x);
end $$;
revoke all on function public.ce_hotel_payment_list(uuid) from public,anon;
grant execute on function public.ce_hotel_payment_list(uuid) to authenticated;
revoke all on function public.ce_begin_hotel_web_checkout(uuid,text,jsonb),public.ce_start_hotel_payment(uuid,text),public.ce_hotel_checkout_target(uuid,text) from public;
grant execute on function public.ce_begin_hotel_web_checkout(uuid,text,jsonb),public.ce_start_hotel_payment(uuid,text),public.ce_hotel_checkout_target(uuid,text) to anon,authenticated;

do $guard$ begin if md5(pg_get_functiondef('hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)'::regprocedure))<>'aacc98045dc2801782cedabb3a5b3dd8' then raise exception 'source_changed_begin_core';end if;end $guard$;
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
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_customer) k WHERE k NOT IN('name','email','phone','lang','referral_code','referral_source'))
 OR jsonb_typeof(p_customer->'name')<>'string' OR length(btrim(p_customer->>'name')) NOT BETWEEN 1 AND 160
 OR jsonb_typeof(p_customer->'email')<>'string' OR length(p_customer->>'email')>254
 OR p_customer->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 OR p_customer->>'lang' NOT IN('pl','en','he') THEN RAISE EXCEPTION 'hotels_114494_invalid_customer'; END IF;
 IF p_customer?'phone' AND (jsonb_typeof(p_customer->'phone') IS DISTINCT FROM 'string'
   OR p_customer->>'phone' !~ '^[+]?[0-9]{7,15}$' OR p_customer->>'phone' !~ '[1-9]') THEN
   RAISE EXCEPTION 'hotels_invalid_phone';
 END IF;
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
  IF NOT EXISTS(select from hotels_public_booking_114494_private.web_checkout where order_id=p_id) THEN
  IF hotels_public_booking_114494_private.other_payment(a,p_id) THEN RAISE EXCEPTION 'hotel_payment_in_progress'; END IF;
  INSERT INTO public.hotel_inventory_holds(id,hotel_id,expires_at,configuration_fingerprint,created_at,updated_at)
  VALUES(hid,(a->>'hotel_id')::uuid,expires,hotels_public_booking_114494_private.digest(a),created,created);
  FOR item IN SELECT value FROM jsonb_array_elements(a->'allocation') LOOP
   FOR d IN SELECT day::date FROM generate_series((a->>'arrival_date')::date,(a->>'departure_date')::date-1,interval '1 day') day LOOP
    INSERT INTO public.hotel_inventory_commitments(hotel_id,room_type_id,stay_date,hold_id,units,expires_at)
    VALUES((a->>'hotel_id')::uuid,(item->>'room_type_id')::uuid,d,hid,(item->>'units')::integer,expires);
   END LOOP;
  END LOOP;
  END IF;
 END IF;
 INSERT INTO hotels_public_booking_114494_private.orders(id,booking_id,mode,hold_id,status,actor_id,customer_hash,account_id)
 VALUES(p_id,bid,a->>'mode',hid,CASE WHEN a->>'mode'='A' THEN 'request_pending' ELSE 'payment_pending' END,
  coalesce(auth.uid(),p_id),customer_hash,a->>'account_id');
 INSERT INTO public.hotel_seven_arches_public_booking_transaction_context
  (backend_pid,transaction_id,booking_id,hotel_id,quote_fingerprint,authority_token,actor_id)
 VALUES(pg_backend_pid(),txid_current(),bid,(a->>'hotel_id')::uuid,hotels_public_booking_114494_private.digest(a),
  hotels_public_booking_114494_private.digest(a),auth.uid());
 INSERT INTO public.hotel_bookings(id,hotel_id,customer_name,customer_email,customer_phone,arrival_date,departure_date,num_adults,num_children,
  nights,base_price,extras_price,final_price,total_price,status,lang,selected_extras,pricing_breakdown,booking_details,
  pricing_quote_fingerprint,pricing_authority_token,pricing_quote_expires_at,pricing_allocation,
  coupon_code,referral_code,referral_source,user_id)
 VALUES(bid,(a->>'hotel_id')::uuid,p_customer->>'name',p_customer->>'email',p_customer->>'phone',(a->>'arrival_date')::date,(a->>'departure_date')::date,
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
 IF ref_code IS NOT NULL THEN
  IF saved.referral_referrer_user_id IS DISTINCT FROM ref_match.referrer_user_id THEN
   RAISE EXCEPTION 'hotels_v2_referral_write_mismatch';
  END IF;
 END IF;
 IF a->>'mode'<>'A' THEN PERFORM hotels_public_booking_114494_private.enqueue(p_id,'checkout'); END IF;
 RETURN hotels_public_booking_114494_private.status_core(p_id);
END $function$
;

do $guard$ begin if md5(pg_get_functiondef('hotels_public_booking_114494_private.expire_core(uuid)'::regprocedure))<>'d9e6c547025e05534bf9759a961d0a8e' then raise exception 'source_changed_expire_core';end if;end $guard$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.expire_core(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE o hotels_public_booking_114494_private.orders%rowtype;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_id FOR UPDATE;
 -- The same row lock is held by payment finalization. A confirmed payment
 -- cannot be expired concurrently while promotion to allocations is in flight.
 IF o.status='payment_pending' AND o.paid_at IS NULL AND EXISTS
  (SELECT 1 FROM hotels_public_booking_114494_private.payment_clocks() WHERE id=o.hold_id AND expires_at<=clock_timestamp()) THEN
  PERFORM hotels_public_booking_114494_private.release_hold(o.hold_id,'expired');
  UPDATE hotels_public_booking_114494_private.orders SET status='expired' WHERE id=p_id;
  PERFORM hotels_public_booking_114494_private.enqueue(p_id,'expire_session');
 END IF;
END $function$
;

do $guard$ begin if md5(pg_get_functiondef('hotels_public_booking_114494_private.confirm_core(uuid)'::regprocedure))<>'a0bf6d2f276f9616465f6c11d09db97a' then raise exception 'source_changed_confirm_core';end if;end $guard$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.confirm_core(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE o hotels_public_booking_114494_private.orders%rowtype; q hotels_public_booking_114494_private.quotes%rowtype;
 fresh jsonb; a jsonb; item jsonb; d date; allocation_id uuid; updated timestamptz;
BEGIN
 SELECT * INTO STRICT o FROM hotels_public_booking_114494_private.orders WHERE id=p_id FOR UPDATE;
 SELECT * INTO STRICT q FROM hotels_public_booking_114494_private.quotes WHERE id=p_id;
 IF o.status='confirmed' THEN RETURN; END IF;
 IF o.status NOT IN('payment_pending','request_pending') THEN RAISE EXCEPTION 'hotels_114494_terminal_order'; END IF;
 a:=q.authority;
 PERFORM hotels_public_booking_114494_private.lock_inventory(a->'allocation',(a->>'arrival_date')::date,(a->>'departure_date')::date);
 fresh:=hotels_public_booking_114494_private.quote_core(q.request,p_id);
 IF (fresh-ARRAY['available','mode','calendar_ready','due_now','due_to_partner','account_id']) IS DISTINCT FROM
    (a-ARRAY['available','mode','calendar_ready','due_now','due_to_partner','account_id'])
 OR fresh->'available' IS DISTINCT FROM 'true'::jsonb THEN RAISE EXCEPTION 'hotels_114494_final_revalidation'; END IF;
 -- Only a verified, in-window payment can materialize the hold receipt.
 IF o.mode IN ('B','C') AND o.paid_at is not null AND o.paid_at<o.created_at+interval '15 minutes' AND
  EXISTS(select from hotels_public_booking_114494_private.web_checkout w where w.order_id=o.id and w.closed_at is null and w.confirming_at is not null) THEN
  SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_allocation_topology, public.hotel_booking_room_allocations_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
  insert into public.hotel_inventory_holds(id,hotel_id,expires_at,configuration_fingerprint,created_at,updated_at)
  values(o.hold_id,(a->>'hotel_id')::uuid,o.created_at+interval '15 minutes',hotels_public_booking_114494_private.digest(a),o.created_at,clock_timestamp());
 END IF;
 IF o.mode<>'A' AND (o.paid_at IS NULL OR NOT EXISTS(SELECT 1 FROM public.hotel_inventory_holds WHERE id=o.hold_id
    AND status='active' AND expires_at>o.paid_at) OR fresh->>'mode' IS DISTINCT FROM o.mode
    OR fresh->>'account_id' IS DISTINCT FROM o.account_id) THEN RAISE EXCEPTION 'hotels_114494_hold_or_mode_changed'; END IF;
 -- Paid inventory is promoted atomically into nonexpiring real allocations.
 IF o.hold_id IS NOT NULL THEN PERFORM hotels_public_booking_114494_private.release_hold(o.hold_id,'consumed'); END IF;
 UPDATE public.hotel_bookings SET status='confirmed',confirmed_at=clock_timestamp() WHERE id=o.booking_id RETURNING updated_at INTO STRICT updated;
 FOR item IN SELECT value FROM jsonb_array_elements(a->'allocation') LOOP
  allocation_id:=gen_random_uuid();
  INSERT INTO public.hotel_booking_room_allocations(id,booking_id,hotel_id,room_type_id,rate_plan_id,room_rate_id,
   units_required,allocated_guest_counts,pricing_guest_counts,booking_updated_at,actor_id,correlation_id)
  VALUES(allocation_id,o.booking_id,(a->>'hotel_id')::uuid,(item->>'room_type_id')::uuid,(item->>'rate_plan_id')::uuid,
   (item->>'room_rate_id')::uuid,(item->>'units')::integer,ARRAY[(item->>'allocated_guests')::smallint],
   ARRAY[(item->>'pricing_guests')::smallint],updated,o.actor_id,p_id);
  FOR d IN SELECT day::date FROM generate_series((a->>'arrival_date')::date,(a->>'departure_date')::date-1,interval '1 day') day LOOP
   INSERT INTO public.hotel_inventory_commitments(hotel_id,room_type_id,stay_date,booking_allocation_id,units)
   VALUES((a->>'hotel_id')::uuid,(item->>'room_type_id')::uuid,d,allocation_id,(item->>'units')::integer);
  END LOOP;
 END LOOP;
 UPDATE hotels_public_booking_114494_private.orders SET status='confirmed',confirmed_at=clock_timestamp() WHERE id=p_id;
 -- Flush real deferred topology checks while payment_core can still catch
 -- promotion failure and persist compensation. Do not defer them to COMMIT.
 SET CONSTRAINTS public.hotel_booking_room_allocations_admin_d_topology,
  public.hotel_inventory_holds_admin_d_topology,
  public.hotel_inventory_commitments_admin_d_allocation_topology,
  public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
END $function$
;

do $guard$ begin if md5(pg_get_functiondef('public.hotel_v2_service_claim_paid_job_v2()'::regprocedure))<>'77d1989d95c90528f996921a78c46a84' then raise exception 'source_changed_hotel_v2_service_claim_paid_job_v2';end if;end $guard$;
CREATE OR REPLACE FUNCTION public.hotel_v2_service_claim_paid_job_v2()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_order hotels_public_booking_114494_private.orders%rowtype;
 v_job hotels_public_booking_114494_private.payment_jobs%rowtype;
 v_quote hotels_public_booking_114494_private.quotes%rowtype;
 v_expired uuid; v_now timestamptz:=clock_timestamp();
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 -- Expiry must continue when the public sales gate is OFF; it is cleanup, not new sales.
 FOR v_expired IN SELECT o.id FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114494_private.payment_clocks() h ON h.id=o.hold_id
 WHERE (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=o.id) OR (o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id))) AND o.status='payment_pending' AND o.paid_at IS NULL AND h.expires_at<=v_now
 ORDER BY h.expires_at,o.id LIMIT 30 FOR UPDATE OF o SKIP LOCKED LOOP
  IF hotels_stage42_request_fee_private.managed(v_expired) THEN
   SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology DEFERRED;
   PERFORM hotels_public_booking_114494_private.expire_core(v_expired);
   SET CONSTRAINTS public.hotel_inventory_holds_admin_d_topology, public.hotel_inventory_commitments_admin_d_hold_topology IMMEDIATE;
  ELSE
   PERFORM hotels_public_booking_114494_private.expire_core(v_expired);
  END IF;
 END LOOP;
 -- Claim the ORDER before the job, matching original finish/payment locking.
 -- An unresolved expiry with no registered session must not block checkout recovery.
 SELECT o.* INTO v_order FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114494_private.payment_jobs j ON j.order_id=o.id
 WHERE (o.mode IN('B','C') AND EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes scope WHERE scope.quote_id=o.id) OR (o.mode='A' AND hotels_stage42_request_fee_private.managed(o.id))) AND j.status IN('pending','failed','uncertain','processing') AND j.attempts<8
 AND (j.leased_until IS NULL OR j.leased_until<=v_now)
 AND (j.kind<>'expire_session' OR o.session_id IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs busy
 WHERE busy.order_id=o.id AND busy.status='processing' AND busy.leased_until>v_now)
 ORDER BY CASE j.kind WHEN 'refund' THEN 0 WHEN 'reversal' THEN 1 WHEN 'expire_session' THEN 2 ELSE 3 END,
  j.attempts,j.created_at,j.id LIMIT 1 FOR UPDATE OF o SKIP LOCKED;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT j.* INTO STRICT v_job FROM hotels_public_booking_114494_private.payment_jobs j
 WHERE j.order_id=v_order.id AND j.status IN('pending','failed','uncertain','processing') AND j.attempts<8
 AND (j.leased_until IS NULL OR j.leased_until<=v_now)
 AND (j.kind<>'expire_session' OR v_order.session_id IS NOT NULL)
 ORDER BY CASE j.kind WHEN 'refund' THEN 0 WHEN 'reversal' THEN 1 WHEN 'expire_session' THEN 2 ELSE 3 END,
 j.attempts,j.created_at,j.id LIMIT 1 FOR UPDATE;
 SELECT q.* INTO STRICT v_quote FROM hotels_public_booking_114494_private.quotes q WHERE q.id=v_order.id;
 UPDATE hotels_public_booking_114494_private.payment_jobs j SET status='processing',attempts=j.attempts+1,
 lease_id=gen_random_uuid(),leased_until=clock_timestamp()+interval '3 minutes',urgent_admin=j.urgent_admin OR j.attempts+1>=8
 WHERE j.id=v_job.id RETURNING * INTO v_job;
 RETURN jsonb_build_object('job_id',v_job.id,'lease_id',v_job.lease_id,'kind',v_job.kind,'order_id',v_order.id,'order_status',v_order.status,
 'idempotency_key',v_job.idempotency_key,'mode',v_order.mode,'session_id',v_order.session_id,'payment_id',v_order.payment_id,
 'transfer_id',v_order.transfer_id,'destination_account',v_order.account_id,'currency','eur',
 'amount_minor',(v_quote.authority->>CASE WHEN v_order.mode='A' THEN 'commission' ELSE 'due_now' END)::numeric*100,
 'partner_amount_minor',CASE WHEN v_order.mode='C' THEN (v_quote.authority->>'partner_net')::numeric*100 ELSE 0 END,
 'hold_expires_at',(SELECT h.expires_at FROM hotels_public_booking_114494_private.payment_clocks() h WHERE h.id=v_order.hold_id),
 'order_created_at',CASE WHEN v_order.mode='A' THEN (SELECT created_at FROM public.hotel_inventory_holds WHERE id=v_order.hold_id) ELSE v_order.created_at END,'attempts',v_job.attempts,
 'web_email',case when v_job.kind='checkout' AND EXISTS(select from hotels_public_booking_114494_private.web_checkout where order_id=v_order.id and closed_at is null) then (select customer_email from public.hotel_bookings where id=v_order.booking_id) end,
 'elements',v_job.kind='checkout' AND EXISTS(SELECT FROM hotels_public_booking_114494_private.web_checkout w WHERE w.order_id=v_order.id AND w.closed_at IS NULL));
END $function$
;

do $guard$ begin if md5(pg_get_functiondef('hotels_public_booking_114494_private.status_core(uuid)'::regprocedure))<>'5fb6c794b540b401ae5f77fe342bcf5d' then raise exception 'source_changed_status_core';end if;end $guard$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.status_core(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 SELECT jsonb_build_object('order_id',o.id,'mode',o.mode,'status',o.status,
  'hold_expires_at',h.expires_at,'payment_required',o.mode<>'A',
  'checkout_url',CASE WHEN o.status='payment_pending' AND h.status='active' AND h.expires_at>clock_timestamp() THEN o.checkout_url END,
  'web_checkout',o.status='payment_pending' AND EXISTS(select from hotels_public_booking_114494_private.web_checkout w where w.order_id=o.id AND w.closed_at is null),
  'session_ready',o.status='payment_pending' AND h.status='active' AND h.expires_at>clock_timestamp() AND o.session_id IS NOT NULL AND EXISTS(select from hotels_public_booking_114494_private.web_checkout w where w.order_id=o.id AND w.closed_at is null),
  'quote',hotels_public_booking_114494_private.public_quote(q.authority))
 FROM hotels_public_booking_114494_private.orders o JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 LEFT JOIN hotels_public_booking_114494_private.payment_clocks() h ON h.id=o.hold_id WHERE o.id=p_id
$function$
;

do $verify$ begin perform hotels_public_booking_114494_private.require_safety(); if hotels_post_114493_private.catalog_epoch_is_exact_114493() is distinct from true then raise exception 'hotel_schema_changed';end if;end $verify$;
