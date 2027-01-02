-- Partner reservations for the reviewed, single-unit 7 Kamares apartments.
-- Manual stays have no payment, coupon, guest notification or referral side effects.
create schema ce_reservations;
revoke all on schema ce_reservations from public,anon,authenticated;
create table ce_reservations.stays(
 id uuid primary key, hotel uuid not null, assignment uuid not null, room uuid not null,
 arrival date not null, departure date not null check(departure>arrival), guests integer not null check(guests>0),
 contact jsonb not null, total numeric(10,2) not null, custom boolean not null,
 active boolean not null, revision uuid not null, changed timestamptz not null default now());
create index on ce_reservations.stays(hotel,arrival,departure);
create table ce_reservations.requests(
 id uuid primary key, hotel uuid not null, partner uuid not null, assignment uuid not null, author uuid not null,
 permission_version bigint not null, target uuid not null, action text not null, detail jsonb not null,
 stamp text not null, summary jsonb not null, requested_at timestamptz not null default now(),
 decision boolean, decision_by uuid, decision_at timestamptz);
create unique index on ce_reservations.requests(hotel,target) where decision is null;
alter table ce_reservations.stays enable row level security;
alter table ce_reservations.requests enable row level security;
revoke all on all tables in schema ce_reservations from public,anon,authenticated;

-- Public export retains the same event shape and grants. No guest or payment information in iCal.
do $patch$
declare src text; anchor text:='and b.cancelled_at is null and b.departure_date>=current_date-1),''[]''::jsonb)';
begin
 src:=pg_get_functiondef('public.ce_ical_resolve(text)'::regprocedure);
 if array_length(string_to_array(src,anchor),1)<>2 then raise exception 'export_contract_changed'; end if;
 execute replace(src,anchor,anchor||$extra$ || coalesce((
 select jsonb_agg(jsonb_build_object('id',s.id,'arrival_date',s.arrival,'departure_date',s.departure,'updated_at',s.changed) order by s.id)
 from ce_reservations.stays s where s.hotel=r.hotel_id and s.room=r.id and s.active and s.departure>=current_date-1),'[]'::jsonb)$extra$);
 -- Keep confirmed manual stays authoritative even if an advanced inventory override changes.
 src:=pg_get_functiondef('hotels_public_booking_114494_private.available(jsonb,date,date,uuid)'::regprocedure);
 anchor:=' FOR a IN SELECT value FROM jsonb_array_elements(p_allocation) LOOP';
 if array_length(string_to_array(src,anchor),1)<>2 then raise exception 'availability_contract_changed'; end if;
 execute replace(src,anchor,anchor||$extra$
  if exists(select from ce_reservations.stays s where s.active and s.room=(a->>'room_type_id')::uuid
   and s.arrival<p_until and s.departure>p_from) then return false;end if;$extra$);
 src:=pg_get_functiondef('public.ce_ical_busy_nights(uuid,date,date,text,uuid)'::regprocedure);
 anchor:='union select c.room_type_id,c.stay_date';
 if array_length(string_to_array(src,anchor),1)<>2 then raise exception 'calendar_contract_changed'; end if;
 execute replace(src,anchor,$extra$union select s.room,day::date from ce_reservations.stays s
    cross join lateral generate_series(greatest(s.arrival,p_from),least(s.departure-1,p_to),interval '1 day') day
    where p_scope='public' and s.hotel=p_hotel and s.active and s.arrival<=p_to and s.departure>p_from
 $extra$||anchor);
end $patch$;

create function ce_reservations.rows(h uuid,p uuid,a uuid,first_day date,last_day date,brief boolean default false)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('hotel',h,
 'stays',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'room',s.room,'start',s.arrival,'end',s.departure,'active',s.active) ||
 case when brief then '{}'::jsonb else jsonb_build_object('version',s.revision,'guests',s.guests,'total',s.total,'custom',s.custom)||s.contact end
 order by s.arrival,s.id) from ce_reservations.stays s where s.hotel=h and s.assignment=a
 and s.arrival<=last_day and s.departure>first_day and (not brief or s.active)),'[]'),
 'online',case when brief then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object(
   'id',b.id,'online',true,'active',true,'start',b.arrival_date,'end',b.departure_date,
   'guests',b.num_adults+coalesce(b.num_children,0),'version',b.updated_at,
   'rooms',(select jsonb_agg(al.room_type_id) from public.hotel_booking_room_allocations al
    where al.hotel_id=h and al.booking_id=b.id and al.status='active')) order by b.arrival_date)
 from public.hotel_bookings b where b.hotel_id=h and b.status='confirmed' and b.arrival_date<=last_day and b.departure_date>first_day
 and exists(select from public.partner_service_fulfillments f where f.resource_type='hotels' and f.resource_id=h and f.partner_id=p
    and f.booking_id=b.id and f.status='accepted')
 and exists(select from public.hotel_booking_room_allocations al where al.hotel_id=h and al.booking_id=b.id and al.status='active')),'[]') end,
 'pending',case when brief then '[]'::jsonb else coalesce((select jsonb_agg(q.summary||jsonb_build_object('target',q.target,'action',q.action)
 order by q.requested_at) from ce_reservations.requests q where q.hotel=h and q.assignment=a and q.decision is null),'[]') end)
$$;

-- Re-quote at review and commit. Moving a stay releases only its own nights inside the
-- transaction. If a target is taken, the original assignment is preserved by rollback.
create function ce_reservations.change(h uuid,p uuid,a uuid,target uuid,op text,x jsonb,expected text,ticket uuid,by_admin boolean)
returns jsonb language plpgsql set search_path='' set timezone='UTC' as $$
declare
 prev ce_reservations.stays%rowtype; online jsonb; summary jsonb; stamp text; rid uuid; d date; until_day date; same_stay boolean:=false;
 occupants int; q jsonb; price numeric; agreed numeric; paying boolean; old_data jsonb; changed int;
 today date:=(clock_timestamp() at time zone 'Europe/Nicosia')::date; applying boolean:=ticket is not null;
begin
 if auth.uid() is null or target is null or op is null or op not in ('add','edit','cancel','web_edit','web_cancel') or
   jsonb_typeof(x) is distinct from 'object' or pg_column_size(x)>8192 or (applying and expected is null) then raise invalid_parameter_value; end if;
 if op in ('web_edit','web_cancel') then
   if applying or x-array['version','reason']<>'{}' or jsonb_typeof(x->'reason') is distinct from 'string' or
      length(btrim(x->>'reason')) not between 3 and 500 then raise invalid_parameter_value; end if;
   select row_item into online from jsonb_array_elements(ce_reservations.rows(h,p,a,today,today+1095)->'online') row_item
     where row_item->>'id'=target::text and row_item->>'version'=x->>'version';
   if online is null then raise exception 'reservation_changed';end if;
   summary:=online||jsonb_build_object('reason',x->>'reason');
 elsif op='add' then
   if exists(select from ce_reservations.stays where id=target) then raise exception 'reservation_changed';end if;
 else
   select * into prev from ce_reservations.stays where id=target and hotel=h and assignment=a and active;
   if prev.id is null or prev.departure<=today or prev.revision::text is distinct from x->>'version' then raise exception 'reservation_changed';end if;
   old_data:=jsonb_build_object('room',prev.room,'start',prev.arrival,'end',prev.departure,'total',prev.total,'guests',prev.guests);
   if op='cancel' then
     if x-array['version','reason']<>'{}' or jsonb_typeof(x->'reason') is distinct from 'string' or length(btrim(x->>'reason')) not between 3 and 500 then raise invalid_parameter_value; end if;
     summary:=old_data||jsonb_build_object('name',prev.contact->>'name','reason',x->>'reason');
   end if;
 end if;
 if op in ('add','edit') then
   if x-array['version','room','start','end','guests','name','phone','email','notes','total']<>'{}'
     or not x ?& array['room','start','end','guests','name','phone','email','notes']
     or exists(select from jsonb_each(x) e where e.key not in ('total','guests') and jsonb_typeof(e.value)<>'string')
     or length(btrim(x->>'name')) not between 1 and 100 or length(x->>'notes')>500
     or length(x->>'phone')>36 or (x->>'phone'<>'' and x->>'phone' !~ '^[+()0-9 .-]{5,36}$')
     or length(x->>'email')>254 or (x->>'email'<>'' and x->>'email' !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
     or x->>'start' !~ '^\d{4}-\d\d-\d\d$' or x->>'end' !~ '^\d{4}-\d\d-\d\d$'
     or (x->>'guests') is null or (x->>'guests') !~ '^[1-4]$' then raise invalid_parameter_value;end if;
   d:=(x->>'start')::date; until_day:=(x->>'end')::date; rid:=(x->>'room')::uuid; occupants:=(x->>'guests')::int;
   same_stay:=op='edit' and (prev.room,prev.arrival,prev.departure,prev.guests)=(rid,d,until_day,occupants);
   if (d<today and not same_stay) or d>today+1095 or until_day-d not between 2 and 365 then raise exception 'reservation_dates';end if;
   if not exists(select from public.hotel_room_types where hotel_id=h and id=rid and status='active' and base_inventory_count=1 and max_occupancy>=occupants) then raise insufficient_privilege;end if;
   paying:=x->>'total' is not null;
   if paying then
     if x->>'total' !~ '^[0-9]{1,6}(\.[0-9]{1,2})?$' then raise invalid_parameter_value;end if;
     agreed:=(x->>'total')::numeric;
   end if;
 end if;
 -- Contact or agreed amount corrections never release inventory or reprice a confirmed stay.
 if same_stay then
   if not paying then paying:=prev.custom;agreed:=prev.total;end if;
   summary:=old_data||jsonb_build_object('name',btrim(x->>'name'),'total',agreed,'previous',old_data);
 end if;
 if applying and not same_stay then
   -- All writers use the same lock order and [arrival, departure) boundary as checkout.
   lock table public.hotel_daily_inventory in share row exclusive mode;
   perform hotels_public_booking_114494_private.lock_inventory(
     jsonb_build_array(jsonb_build_object('room_type_id',coalesce(rid,prev.room))),coalesce(d,prev.arrival),coalesce(until_day,prev.departure));
   if prev.id is not null then
     update ce_reservations.stays set active=false,revision=ticket,changed=clock_timestamp()
       where id=target and active and revision=prev.revision;
     if not found then raise exception 'reservation_changed';end if;
     update public.hotel_daily_inventory set closed=false,closed_mode='clear',reason='Reservation released',actor_id=auth.uid(),
       provenance=jsonb_build_object('correlation_id',ticket)
       where room_type_id=prev.room and stay_date>=prev.arrival and stay_date<prev.departure
       and provenance->>'ce_reservation'=target::text and closed and closed_mode='set' and source='manual';

   end if;
 end if;
 if op in ('add','edit') and not same_stay then
   if exists(select from ce_stay_desk.requests r where r.hotel=h and r.kind='block' and r.decision is null
       and r.detail->>'room'=rid::text and (r.detail->>'start')::date<until_day and (r.detail->>'end')::date>d)
    or exists(select from ce_reservations.requests r where r.hotel=h and r.action in ('add','edit') and r.decision is null and r.target<>$4
       and r.detail->>'room'=rid::text and (r.detail->>'start')::date<until_day and (r.detail->>'end')::date>d) then raise exception 'reservation_pending';end if;
   if exists(select from public.hotel_daily_inventory i where i.room_type_id=rid and i.stay_date>=d and i.stay_date<until_day
     and (i.source<>'manual' or i.sellable_units_mode<>'clear' or i.expires_at is not null or
      (i.closed_mode='set' and i.closed and i.provenance->>'ce_reservation' is distinct from prev.id::text and prev.id is not null)
      or (i.closed_mode='set' and i.closed and prev.id is null))) then raise exception 'reservation_conflict';end if;
   q:=hotels_public_booking_114494_private.quote_core(jsonb_build_object('hotel_id',h,'arrival_date',d,'departure_date',until_day,
      'adults',occupants,'child_ages','[]'::jsonb,'room_type_id',rid,'selected_extra_ids','[]'::jsonb));
   if q->>'available' is distinct from 'true' then
     if applying or prev.room is distinct from rid or prev.arrival>=until_day or prev.departure<=d then raise exception 'reservation_conflict';end if;
     if (d<prev.arrival and not hotels_public_booking_114494_private.available(q->'allocation',d,prev.arrival))
        or (until_day>prev.departure and not hotels_public_booking_114494_private.available(q->'allocation',prev.departure,until_day)) then raise exception 'reservation_conflict';end if;
   end if;
   if hotels_public_booking_114494_private.calendar_ready(rid,d,until_day) is distinct from true and exists(select from public.hotel_calendar_source_configs c where c.room_type_id=rid and c.is_enabled)
      then raise exception 'reservation_sync';end if;
   price:=(q->>'base_total')::numeric;
   if price is null then raise exception 'reservation_price';end if;
   summary:=jsonb_build_object('name',x->>'name','room',rid,'start',d,'end',until_day,'guests',occupants,
      'rate',price,'total',coalesce(agreed,price),'previous',old_data);
 end if;
 stamp:=public.hotel_v2_h3_2b_hash(jsonb_build_object('h',h,'p',p,'a',a,'target',target,'op',op,'x',x,'summary',summary));
 if expected is not null and expected is distinct from stamp then raise exception 'reservation_changed';end if;
 if applying then
   if same_stay then
     update ce_reservations.stays set revision=ticket,changed=clock_timestamp(),total=agreed,custom=paying,
       contact=jsonb_build_object('name',btrim(x->>'name'),'phone',x->>'phone','email',x->>'email','notes',x->>'notes')
       where id=target and active and revision=prev.revision;
     if not found then raise exception 'reservation_changed';end if;
   elsif op<>'cancel' then
     insert into ce_reservations.stays(id,hotel,assignment,room,arrival,departure,guests,contact,total,custom,active,revision)
       values(target,h,a,rid,d,until_day,occupants,jsonb_build_object('name',btrim(x->>'name'),'phone',x->>'phone','email',x->>'email','notes',x->>'notes'),coalesce(agreed,price),paying,true,ticket)
       on conflict(id) do update set room=excluded.room,arrival=d,departure=until_day,guests=occupants,contact=excluded.contact,
         total=excluded.total,custom=excluded.custom,active=true,changed=clock_timestamp()
       where not ce_reservations.stays.active and ce_reservations.stays.revision=ticket and op='edit';
     if not found then raise exception 'reservation_changed';end if;
     insert into public.hotel_daily_inventory(room_type_id,stay_date,sellable_units,closed,source,reason,actor_id,sellable_units_mode,closed_mode,provenance)
      select rid,d+i,0,true,'manual','Partner reservation',auth.uid(),'clear','set',
       jsonb_build_object('ce_reservation',target,'correlation_id',ticket) from generate_series(0,until_day-d-1) i
      on conflict(room_type_id,stay_date) do update set closed=true,closed_mode='set',actor_id=auth.uid(),reason=excluded.reason,
       provenance=excluded.provenance where public.hotel_daily_inventory.closed_mode='clear';
     get diagnostics changed=row_count;
     if changed<>until_day-d then raise exception 'reservation_conflict';end if;
   end if;
   insert into public.hotel_activity_log(hotel_id,entity_type,entity_id,action,before_state,after_state,actor_type,actor_id,source,correlation_id)
    values(h,'daily_inventory',coalesce(rid,prev.room),'update',old_data,
      (summary-array['name','reason','previous'])||jsonb_build_object('action',op,'reservation',target),
      case when by_admin then 'admin' else 'partner' end,auth.uid(),'ce_partner_reservations',ticket);
 end if;
 return jsonb_build_object('stamp',stamp,'summary',summary);
end $$;

create function ce_reservations.partner(p_partner uuid,p_hotel uuid,p_access text,p_revision uuid,p_op text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' set lock_timeout='3s' set timezone='UTC' as $$
declare
 h alias for p_hotel; p alias for p_partner; a uuid; rights jsonb; target_id uuid;
 op text:=p_data->>'action'; x jsonb:=p_data->'detail'; reply jsonb; immediate boolean;
 ticket uuid; expected text; d date; last_day date;
begin
 if auth.uid() is null or p is null or h is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid or p_access is null or p_op is null then raise insufficient_privilege;end if;
 if p_op='save' then
   perform 1 from public.hotel_partner_hotel_permissions where partner_id=p and hotel_id=h for share;
 end if;
 rights:=hotels_post_114493_private.access_snapshot_114493(p,h,'process_bookings');
 a:=(rights->>'assignment_id')::uuid;
 if a is null or public.hotel_v2_h3_2b_hash(rights) is distinct from p_access then raise insufficient_privilege;end if;
 if p_op in ('list','week') then
   d:=(p_data->>'start')::date; last_day:=(p_data->>'end')::date;
   if d is null or last_day is null or last_day-d not between 0 and 366 then raise invalid_parameter_value;end if;
   return ce_reservations.rows(h,p,a,d,last_day,p_op='week');
 end if;
 if p_op not in ('review','save') or rights#>>'{capabilities,request_booking_changes}' is distinct from 'true'
   or rights#>>'{capabilities,manage_availability}' is distinct from 'true' then raise insufficient_privilege;end if;
 target_id:=case when p_op='review' and op='add' then gen_random_uuid() else (p_data->>'target')::uuid end;
 immediate:=p_revision is not null and op in ('add','edit','cancel');
 if immediate then perform ce_stay_review.authority(p,h,'request_booking_changes',p_revision);end if;
 if p_op='save' then
   expected:=p_data->>'stamp';
   if expected is null then raise invalid_parameter_value;end if;
   perform pg_advisory_xact_lock(hashtextextended('hotels-114489:'||h::text,0));
   perform 1 from public.hotels where id=h for update;
   ticket:=gen_random_uuid();
 end if;
 if exists(select from ce_reservations.requests r where r.hotel=h and r.target=target_id and r.decision is null) then raise exception 'reservation_pending';end if;
 reply:=ce_reservations.change(h,p,a,target_id,op,x,null,null,false);
 -- Bind preview to the actor, permission version and mode as well as range, price and record.
 if p_op='save' then
   if public.hotel_v2_h3_2b_hash(jsonb_build_array(reply->>'stamp',p_access,auth.uid(),p_revision)) is distinct from expected
     then raise exception 'reservation_changed';end if;
   if immediate then
     perform ce_reservations.change(h,p,a,target_id,op,x,reply->>'stamp',ticket,false);
   end if;
   insert into ce_reservations.requests(id,hotel,partner,assignment,author,permission_version,target,action,detail,stamp,summary,decision,decision_by,decision_at)
   values(ticket,h,p,a,auth.uid(),(rights->>'permission_version')::bigint,target_id,op,case when immediate then '{}'::jsonb else x end,
      reply->>'stamp',case when immediate then (reply->'summary')-array['name','reason'] else reply->'summary' end,
      case when immediate then true end,case when immediate then auth.uid() end,case when immediate then now() end);
 end if;
 return jsonb_build_object('hotel',h,'target',target_id,'action',op,'immediate',immediate,'ticket',ticket,'summary',reply->'summary',
    'stamp',public.hotel_v2_h3_2b_hash(jsonb_build_array(reply->>'stamp',p_access,auth.uid(),p_revision)));
end $$;

create function ce_reservations.admin(p_hotel uuid,p_ticket uuid,p_accept boolean,p_start date,p_end date)
returns jsonb language plpgsql security definer set search_path='' set lock_timeout='3s' set timezone='UTC' as $$
declare q ce_reservations.requests%rowtype;
begin
 perform public.hotel_v2_h2a_require_admin();
 if auth.uid() is null or p_hotel is null or p_start is null or p_end is null or p_end-p_start not between 0 and 366 then raise insufficient_privilege;end if;
 if p_ticket is not null then
   if p_accept is null then raise invalid_parameter_value;end if;
   select * into strict q from ce_reservations.requests where id=p_ticket and hotel=p_hotel and decision is null for update;
   if p_accept and q.action in ('add','edit','cancel') then
     perform 1 from public.hotel_partner_hotel_permissions m join public.partner_resources r on r.id=m.assignment_id
       join public.partners p on p.id=m.partner_id join public.partner_users u on u.partner_id=p.id and u.user_id=q.author
       where m.assignment_id=q.assignment and m.hotel_id=p_hotel and m.partner_id=q.partner and m.version=q.permission_version
        and m.process_bookings and m.manage_availability and m.request_booking_changes
        and r.partner_id=q.partner and r.resource_id=p_hotel and r.resource_type='hotels' and p.status='active' and p.can_manage_hotels
        and (u.role='owner' or exists(select from public.partner_user_resources s where s.partner_user_id=u.id and s.resource_type='hotels' and s.resource_id=p_hotel)) for share of m,r,u,p;
     if not found then raise insufficient_privilege;end if;
     perform pg_advisory_xact_lock(hashtextextended('hotels-114489:'||p_hotel::text,0));
     perform 1 from public.hotels where id=p_hotel for update;
     perform ce_reservations.change(p_hotel,q.partner,q.assignment,q.target,q.action,q.detail,q.stamp,q.id,true);
   elsif p_accept and q.action='web_cancel' and not exists(select from public.hotel_bookings b where b.id=q.target and b.hotel_id=p_hotel and b.status='cancelled') then
     raise exception 'use_existing_cancellation_first';
   end if;
   update ce_reservations.requests set decision=p_accept,decision_by=auth.uid(),decision_at=now(),detail='{}',
    summary=summary-array['name','reason'] where id=q.id;
 end if;
 return jsonb_build_object('hotel',p_hotel,'pending',coalesce((
   select jsonb_agg(r.summary||jsonb_build_object('ticket',r.id,'target',r.target,'action',r.action,'partner',p.name,'contact',r.detail->'phone','email',r.detail->'email','notes',r.detail->'notes')
     order by r.requested_at) from ce_reservations.requests r join public.partners p on p.id=r.partner where r.hotel=p_hotel and r.decision is null),'[]'),
   'stays',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'room',s.room,'start',s.arrival,'end',s.departure,'guests',s.guests,
    'active',s.active,'total',s.total,'name',s.contact->>'name') order by s.arrival) from ce_reservations.stays s where s.hotel=p_hotel
    and s.arrival<=p_end and s.departure>p_start),'[]'));
end $$;

-- Extend the calendar read in-place. No extra round trip and no contact data for calendar-only accounts.
do $patch$
declare src text; anchor text:='return jsonb_build_object(''month'',payload,';
begin
 src:=pg_get_functiondef('ce_stay_desk.partner(uuid,uuid,text,uuid,text,jsonb)'::regprocedure);
 if array_length(string_to_array(src,anchor),1)<>2 or position('ce_reservations' in src)>0 then raise exception 'calendar_contract_changed';end if;
 execute replace(src,anchor,anchor||$extra$
    'reservations',case when h='9b6d99a0-923a-4fbc-be54-c066e856e6ca' and exists(
       select from public.hotel_partner_hotel_permissions where assignment_id=a and partner_id=p and hotel_id=h and process_bookings)
      then ce_reservations.partner(p,h,p_access,null,'list',jsonb_build_object('start',anchor,'end',payload->>'to')) end,$extra$);
end $patch$;
create function public.ce_partner_reservations(p_partner uuid,p_hotel uuid,p_access text,p_revision uuid,p_op text,p_data jsonb)
returns jsonb language sql security invoker set search_path='' return ce_reservations.partner(p_partner,p_hotel,p_access,p_revision,p_op,p_data);
create function public.ce_review_reservations(p_hotel uuid,p_ticket uuid,p_accept boolean,p_start date,p_end date)
returns jsonb language sql security invoker set search_path='' return ce_reservations.admin(p_hotel,p_ticket,p_accept,p_start,p_end);
revoke execute on all functions in schema ce_reservations from public,anon,authenticated;
revoke all on function public.ce_partner_reservations,public.ce_review_reservations from public,anon,authenticated;
grant usage on schema ce_reservations to authenticated;
grant execute on function ce_reservations.partner,ce_reservations.admin,public.ce_partner_reservations,public.ce_review_reservations to authenticated;
notify pgrst,'reload schema';
