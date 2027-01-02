-- Reviewed 7 Kamares product. Keep the approved occupancy/LOS matrix intact.
-- All intervals are local calendar nights [first night, checkout).
create schema ce_rates;
revoke all on schema ce_rates from public,anon,authenticated;
create table ce_rates.rules (
 id uuid primary key, hotel uuid not null, room uuid not null, rate uuid not null,
 kind text not null check (kind in ('season','dates')), label text not null,
 period daterange not null, amount numeric(10,2) check(amount between 10 and 99999.99),
 minimum int check(minimum between 2 and 365), change_id uuid not null,
 check (not isempty(period) and (amount is not null or minimum is not null))
);
create index on ce_rates.rules(rate,kind);
create table ce_rates.requests(
 id uuid primary key, hotel uuid not null, partner uuid not null, assignment uuid not null,
 author uuid not null, permission_version bigint not null, detail jsonb not null, stamp text not null,
 requested_at timestamptz not null default now(), decision boolean, decision_by uuid, decision_at timestamptz);
create index on ce_rates.requests(hotel) where decision is null;
alter table ce_rates.rules enable row level security;
alter table ce_rates.requests enable row level security;
revoke all on all tables in schema ce_rates from public,anon,authenticated;

create function ce_rates.limits(rid uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('start',lower(period),'end',upper(period),'minimum',minimum)
   order by (kind='dates') desc,lower(period)),'[]')
 from ce_rates.rules where room=rid and minimum is not null and upper(period)>=(now() at time zone 'UTC')::date
$$;

create function ce_rates.apply_rates(price jsonb,rate_id uuid,arrival date,departure date)
returns jsonb language plpgsql stable set search_path='' as $$
declare m ce_rates.rules; adjusted jsonb; total numeric;
begin
 if price->>'ok' is distinct from 'true' or not exists(select from ce_rates.rules where rate=rate_id
    and period && daterange(arrival,departure)) then return price; end if;
 select * into m from ce_rates.rules where rate=rate_id and period @> arrival and minimum is not null
   order by (kind='dates') desc limit 1;
 if departure-arrival<m.minimum then raise exception 'ce_minimum_stay_%',m.minimum; end if;
 select jsonb_agg(n.data order by n.pos),sum((n.data->>'nightly_rate')::numeric) into adjusted,total
 from (
   select x.pos,x.item ||
     case when r.id is null then '{}'::jsonb else jsonb_build_object('nightly_rate',r.amount,
       'final_pricing_source','partner_'||r.kind,'partner_rule_id',r.id) end ||
     case when m.id is null or x.pos<>1 then '{}'::jsonb else jsonb_build_object(
       'effective_minimum_stay',m.minimum,'minimum_stay_source','partner_'||m.kind,'minimum_stay_source_id',m.id) end as data
   from jsonb_array_elements(price->'nightly_breakdown') with ordinality as x(item,pos)
   left join lateral (select * from ce_rates.rules where rate=rate_id and period @> (x.item->>'stay_date')::date
     and amount is not null order by (kind='dates') desc limit 1) r on true
 ) n;
 if total is null or jsonb_array_length(adjusted)<>departure-arrival then raise exception 'rate_breakdown_invalid'; end if;
 return price||jsonb_build_object('total',total,'nightly_breakdown',adjusted,
   'effective_minimum_stay',coalesce(m.minimum,(price->>'effective_minimum_stay')::int));
end $$;

-- Extend the authoritative quote (including rechecks), not historical receipts or base tiers.
do $patch$
declare s text; anchor text;
begin
 s:=pg_get_functiondef('hotels_public_booking_114494_private.quote_core(jsonb,uuid)'::regprocedure);
 anchor:='price:=public.hotel_v2_admin_c_resolve_price_product(rate.id,arrival,departure,priced);';
 if array_length(string_to_array(s,anchor),1)<>2 or position('ce_rates.' in s)>0 then raise exception 'quote_contract_changed'; end if;
 execute replace(s,anchor,anchor||E'\n  price:=ce_rates.apply_rates(price,rate.id,arrival,departure);');
 s:=pg_get_functiondef('public.hotel_v2_public_request_context_114497()'::regprocedure);
 anchor:='''max_occupancy'',r.max_occupancy,';
 if array_length(string_to_array(s,anchor),1)<>2 or position('ce_rates.' in s)>0 then raise exception 'context_contract_changed'; end if;
 execute replace(s,anchor,anchor||E'\n    ''stay_limits'',ce_rates.limits(r.id),');
end $patch$;

create function ce_rates.list(h uuid,a uuid) returns jsonb language sql stable set search_path='' as $$
 with current_rules as (
   select coalesce(jsonb_agg(jsonb_build_object('id',id,'room',room,'kind',kind,'label',label,'start',lower(period),
    'end',upper(period),'amount',amount,'minimum',minimum,'version',change_id) order by lower(period),id),'[]') as items
   from ce_rates.rules where hotel=h and upper(period)>(now() at time zone 'Europe/Nicosia')::date
 )
 select jsonb_build_object('hotel',h,'rules',items,'bases',(
    select jsonb_object_agg(t.id,public.hotel_v2_h3_2b_hash(coalesce((select jsonb_agg(x order by x->>'id')
    from jsonb_array_elements(items) x where x->>'room'=t.id::text),'[]'))) from public.hotel_room_types t where t.hotel_id=h),
   'pending',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'detail',q.detail,'room',r.name_i18n,'partner',p.name)
    order by q.requested_at)
    from ce_rates.requests q join public.hotel_room_types r on r.id=(q.detail->>'room')::uuid
    join public.partners p on p.id=q.partner where q.hotel=h and q.decision is null and (a is null or q.assignment=a)),'[]'))
 from current_rules
$$;

create function ce_rates.change(h uuid,a uuid,d jsonb,expected text,ticket uuid) returns text
language plpgsql set search_path='' as $$
declare
 rid uuid:=(d->>'room')::uuid; target uuid:=(d->>'id')::uuid; rate_id uuid; orig ce_rates.rules;
 k text:=d->>'kind'; title text:=btrim(d->>'label'); amount_value numeric:=(d->>'amount')::numeric;
 minimum_value int:=(d->>'minimum')::int; deleting boolean:=(d->>'remove')::boolean;
 first_day date:=(d->>'start')::date; last_day date:=(d->>'end')::date;
 today date:=(now() at time zone 'Europe/Nicosia')::date; stamp text; day date;
begin
 if h is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid or a is null then raise insufficient_privilege; end if;
 if jsonb_typeof(d) is distinct from 'object' or octet_length(d::text)>1800 or
  not (d ?& array['room','id','kind','label','amount','minimum','start','end','remove','base'])
  or d-array['room','id','kind','label','amount','minimum','start','end','remove','base']<>'{}'::jsonb
  or jsonb_typeof(d->'remove')<>'boolean' or jsonb_typeof(d->'label')<>'string' or length(title)>64
  or k is null or k not in ('season','dates') or (k='season' and title='')
  or amount_value is null and minimum_value is null
  or jsonb_typeof(d->'amount') not in ('number','null') or jsonb_typeof(d->'minimum') not in ('number','null')
  or amount_value not between 10 and 99999.99 or amount_value<>round(amount_value,2)
  or minimum_value not between 2 and 365 or first_day is null or last_day is null
  or first_day::text<>d->>'start' or last_day::text<>d->>'end' or last_day<=today or last_day-first_day not between 1 and 730
  or deleting and target is null then raise exception 'invalid_rate_rule'; end if;
 select id into strict rate_id from public.hotel_room_rates where hotel_id=h and room_type_id=rid
  and rate_plan_id='22e47a63-a630-4fb6-8f43-816f2d3fdc17' and is_active and review_status='reviewed';
 if d->>'base' is distinct from ce_rates.list(h,a)->'bases'->>(rid::text) then raise exception 'rate_outdated'; end if;
 if target is not null then
   select * into strict orig from ce_rates.rules where hotel=h and id=target and room=rid and rate=rate_id and kind=k and upper(period)>today;
   if deleting and (orig.period<>daterange(first_day,last_day) or orig.amount is distinct from amount_value
     or orig.minimum is distinct from minimum_value or orig.label<>title) then raise exception 'rate_outdated'; end if;
 end if;
 if first_day<today and first_day is distinct from lower(orig.period) then raise exception 'rate_past'; end if;
 if not deleting and exists(select from ce_rates.rules where rate=rate_id and kind=k and id is distinct from target
  and period && daterange(first_day,last_day)) then raise exception 'rate_overlap'; end if;
 -- Use the same ordered room-night locks as checkout. Do not invalidate an in-flight order.
 if ticket is not null then
  for day in select first_day+i from generate_series(0,last_day-first_day-1) i
    union select lower(orig.period)+j from generate_series(0,upper(orig.period)-lower(orig.period)-1) j order by 1 loop
   perform pg_advisory_xact_lock(hashtextextended(rid::text||':'||day::text,0));
  end loop;
 end if;
 if exists(select from hotels_public_booking_114494_private.orders o join hotels_public_booking_114494_private.quotes q on q.id=o.id
    where o.status in ('request_pending','payment_pending') and q.authority->'allocation' @> jsonb_build_array(jsonb_build_object('room_type_id',rid))
    and (daterange((q.request->>'arrival_date')::date,(q.request->>'departure_date')::date) && daterange(first_day,last_day)
      or daterange((q.request->>'arrival_date')::date,(q.request->>'departure_date')::date) && orig.period)) then raise exception 'rate_busy'; end if;
 stamp:=public.hotel_v2_h3_2b_hash(jsonb_build_array(h,a,d,rate_id));
 if expected is not null and expected<>stamp then raise exception 'rate_outdated'; end if;
 if ticket is not null then
  if expected is null then raise exception 'rate_review_required'; end if;
  if target is not null then delete from ce_rates.rules where id=target and hotel=h; end if;
  if not deleting then
   insert into ce_rates.rules values(coalesce(target,gen_random_uuid()),h,rid,rate_id,k,title,daterange(first_day,last_day),amount_value,minimum_value,ticket);
  end if;
 end if;
 return stamp;
end $$;

create function ce_rates.partner(p_partner uuid,p_hotel uuid,p_access text,p_revision uuid,p_op text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' set lock_timeout='2s' as $$
declare
 h alias for p_hotel; p alias for p_partner; a uuid; rights jsonb; d jsonb:=p_data->'detail';
 stamp text; ticket uuid:=gen_random_uuid(); immediate boolean:=p_revision is not null;
begin
 if auth.uid() is null or p is null or h is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
   or p_access is null then raise insufficient_privilege; end if;
 if p_op='save' then
   perform 1 from public.hotel_partner_hotel_permissions where partner_id=p and hotel_id=h for share;
 end if;
 rights:=hotels_post_114493_private.access_snapshot_114493(p,h,'manage_prices');
 a:=(rights->>'assignment_id')::uuid;
 if a is null or (rights->'capabilities'->>'manage_prices')::boolean is distinct from true
  or public.hotel_v2_h3_2b_hash(rights) is distinct from p_access then raise insufficient_privilege; end if;
 if p_op='list' then return ce_rates.list(h,a); end if;
 if p_op is null or p_op not in ('review','save') then raise invalid_parameter_value; end if;
 if immediate then perform ce_stay_review.authority(p,h,'manage_prices',p_revision); end if;
 if p_op='save' then
   perform pg_advisory_xact_lock(hashtextextended('hotels-114489:'||h::text,0));
   if p_data->>'stamp' is null then raise invalid_parameter_value; end if;
 end if;
 if exists(select from ce_rates.requests q where q.hotel=h and q.decision is null and q.detail->>'room'=d->>'room') then
  raise exception 'rate_pending'; end if;
 stamp:=ce_rates.change(h,a,d,case when p_op='save' then p_data->>'stamp' end,case when p_op='save' and immediate then ticket end);
 if p_op='review' then return jsonb_build_object('stamp',stamp,'immediate',immediate,'hotel',h); end if;
 insert into ce_rates.requests(id,hotel,partner,assignment,author,permission_version,detail,stamp,decision,decision_by,decision_at)
 values(ticket,h,p,a,auth.uid(),(rights->>'permission_version')::bigint,d,stamp,
   case when immediate then true end,case when immediate then auth.uid() end,case when immediate then now() end);
 return jsonb_build_object('id',ticket,'hotel',h,'immediate',immediate);
end $$;

create function ce_rates.admin(p_hotel uuid,p_ticket uuid,p_accept boolean) returns jsonb
language plpgsql security definer set search_path='' set lock_timeout='2s' as $$
declare q ce_rates.requests%rowtype;
begin
 perform public.hotel_v2_h2a_require_admin();
 if auth.uid() is null or p_hotel is null then raise insufficient_privilege; end if;
 if p_ticket is not null then
   if p_accept is null then raise invalid_parameter_value; end if;
   select * into strict q from ce_rates.requests where id=p_ticket and hotel=p_hotel and decision is null for update;
   if p_accept then
     perform 1 from public.hotel_partner_hotel_permissions m join public.partner_resources r on r.id=m.assignment_id
       join public.partners p on p.id=m.partner_id
       join public.partner_users u on u.partner_id=p.id and u.user_id=q.author
       where m.assignment_id=q.assignment and m.hotel_id=p_hotel and m.partner_id=q.partner and m.version=q.permission_version
       and r.partner_id=q.partner and r.resource_id=p_hotel and r.resource_type='hotels' and p.status='active' and p.can_manage_hotels
       and (u.role='owner' or exists(select from public.partner_user_resources s where s.partner_user_id=u.id and s.resource_type='hotels' and s.resource_id=p_hotel))
       and m.manage_prices for share of m,r,u,p;
     if not found then raise insufficient_privilege; end if;
     perform pg_advisory_xact_lock(hashtextextended('hotels-114489:'||p_hotel::text,0));
     perform ce_rates.change(p_hotel,q.assignment,q.detail,q.stamp,q.id);
   end if;
   update ce_rates.requests set decision=p_accept,decision_by=auth.uid(),decision_at=now() where id=q.id;
 end if;
 return ce_rates.list(p_hotel,null);
end $$;

create function public.ce_partner_rate_calendar(p_partner uuid,p_hotel uuid,p_access text,p_revision uuid,p_op text,p_data jsonb)
returns jsonb language sql security invoker set search_path='' return ce_rates.partner(p_partner,p_hotel,p_access,p_revision,p_op,p_data);
create function public.ce_review_rate_calendar(p_hotel uuid,p_ticket uuid,p_accept boolean)
returns jsonb language sql security invoker set search_path='' return ce_rates.admin(p_hotel,p_ticket,p_accept);
revoke execute on all functions in schema ce_rates from public,anon,authenticated;
revoke all on function public.ce_partner_rate_calendar,public.ce_review_rate_calendar from public,anon,authenticated;
grant usage on schema ce_rates to authenticated;
grant execute on function ce_rates.partner,ce_rates.admin,public.ce_partner_rate_calendar,public.ce_review_rate_calendar to authenticated;
notify pgrst,'reload schema';
