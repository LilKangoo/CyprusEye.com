-- Supplemental guest information is separate from billing contracts and legacy hotel JSON.
-- One approved change covers either a single room's [arrival, departure) or the guest notes.
create schema ce_stay_desk;
revoke all on schema ce_stay_desk from public, anon, authenticated;
create table ce_stay_desk.notes (
  hotel uuid primary key,
  body jsonb not null, revision uuid not null
);
create table ce_stay_desk.requests (
  id uuid primary key, hotel uuid not null, partner uuid not null, assignment uuid not null,
  author uuid not null, permission_version bigint not null, requested_at timestamptz not null default now(),
  kind text not null check(kind in ('block','release','notes')),
  detail jsonb not null, stamp text not null, decision text check(decision in ('approved','declined')),
  decision_by uuid, decision_at timestamptz
);
create index stay_desk_inbox on ce_stay_desk.requests(hotel,requested_at) where decision is null;
alter table ce_stay_desk.notes enable row level security;
alter table ce_stay_desk.requests enable row level security;
revoke all on all tables in schema ce_stay_desk from public, anon, authenticated;

create function ce_stay_desk.rules(h uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('minimum',a.minimum_stay_nights,'children',a.children_policy,'age',a.minimum_child_age,
   'arrival',to_char(a.check_in_from,'HH24:MI'),'departure',to_char(a.check_out_until,'HH24:MI'),
   'rates',coalesce((select jsonb_agg(jsonb_build_object('name',r.name_i18n,'type',r.cancellation_policy->>'type') order by r.sort_order,r.id)
    from public.hotel_rate_plans r where r.hotel_id=a.id and r.is_active and r.review_status='reviewed'),'[]'),
   'body',coalesce(n.body,'{}'::jsonb),'revision',n.revision)
 from public.hotels a left join ce_stay_desk.notes n on a.id=n.hotel where a.id=h
$$;

create function ce_stay_desk.guest(h uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select ce_stay_desk.rules(a.id)-'revision' from public.hotels a join ce_stay_desk.notes n on a.id=n.hotel
 where a.id=h and a.is_published and a.architecture_version='rooms_v2' and n.body<>'{}'::jsonb
$$;

-- Check the exact room again while holding the same day locks as the inventory writer.
-- A protected night aborts the entire interval, including during delayed admin review.
create function ce_stay_desk.change(h uuid, a uuid, kind text, detail jsonb, expected text, ticket uuid, as_admin boolean)
returns text language plpgsql set search_path='' set timezone='UTC' as $$
declare
 rid uuid; first_night date; checkout date; d date; is_block boolean; old_row public.hotel_daily_inventory%rowtype;
 snap jsonb; before_data jsonb; after_data jsonb; stamp text; v jsonb; lang jsonb; actor uuid:=auth.uid();
 today date:=(now() at time zone 'Europe/Nicosia')::date;
begin
 if actor is null or h is null or a is null or jsonb_typeof(detail) is distinct from 'object' or pg_column_size(detail)>65536 then raise invalid_parameter_value; end if;
 if kind='notes' then
   if detail-array['arrival','cancellation','house','included','children','departure'] <> '{}'::jsonb then raise invalid_parameter_value; end if;
   for v in select value from jsonb_each(detail) loop
     if jsonb_typeof(v)<>'object' or v-array['pl','en','he']<>'{}'::jsonb or v='{}'::jsonb then raise invalid_parameter_value; end if;
     for lang in select value from jsonb_each(v) loop
       if jsonb_typeof(lang)<>'string' or length(btrim(lang#>>'{}')) not between 1 and 1000 or (lang#>>'{}') ~ '[<>]' then raise invalid_parameter_value; end if;
     end loop;
   end loop;
   before_data:=ce_stay_desk.rules(h);
   if before_data is null or before_data->'body'=detail then raise exception 'unchanged'; end if;
 else
   if kind not in ('block','release') or detail-array['room','start','end','reason'] <> '{}'::jsonb
     or jsonb_typeof(detail->'reason') is distinct from 'string' or length(btrim(detail->>'reason')) not between 1 and 200
     or (detail->>'start') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or (detail->>'end') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     then raise invalid_parameter_value; end if;
   rid:=(detail->>'room')::uuid; first_night:=(detail->>'start')::date; checkout:=(detail->>'end')::date; is_block:=kind='block';
   if rid is null or first_night is null or checkout is null or first_night<today or checkout-first_night not between 1 and 62 then raise invalid_parameter_value; end if;
   perform 1 from public.hotel_room_types where id=rid and hotel_id=h and status='active' for share;
   if not found then raise insufficient_privilege; end if;
   if ticket is not null then
     for d in select first_night+i from generate_series(0,checkout-first_night-1) i loop
       perform pg_advisory_xact_lock(hashtextextended(rid::text||':'||d::text,0));
       insert into public.hotel_inventory_day_locks(hotel_id,room_type_id,stay_date)
         values(h,rid,d) on conflict(room_type_id,stay_date) do nothing;
       perform 1 from public.hotel_inventory_day_locks where room_type_id=rid and stay_date=d for update;
     end loop;
     perform 1 from public.hotel_daily_inventory where room_type_id=rid and stay_date>=first_night and stay_date<checkout order by stay_date for update;
   end if;
   snap:=case when h='9b6d99a0-923a-4fbc-be54-c066e856e6ca' then public.hotel_v2_admin_d_snapshot_114490(h,first_night,checkout-1,false)
      else public.hotel_v2_admin_d_snapshot(h,first_night,checkout-1,false) end;
   if exists(select from hotels_v2_private.hotel_external_calendar_day_blocks b join public.hotel_calendar_source_configs c
         on c.id=b.source_id and c.room_type_id=b.room_type_id and c.hotel_id=b.hotel_id
         where b.hotel_id=h and b.room_type_id=rid and b.stay_date>=first_night and b.stay_date<checkout
         and b.is_active and b.units_blocked>0 and c.is_enabled and c.review_status='reviewed') then raise exception 'protected_nights'; end if;
   before_data:='{}';
   for d in select first_night+i from generate_series(0,checkout-first_night-1) i loop
     select value into strict v from jsonb_array_elements(snap->'cells') where value->>'room_type_id'=rid::text and value->>'stay_date'=d::text;
     select * into old_row from public.hotel_daily_inventory where room_type_id=rid and stay_date=d;
     if (v->>'safety_closed')::boolean is distinct from false or (v->>'committed_units')::int is distinct from 0
       or (v->>'blocked_unit_count')::int is distinct from 0
       or (old_row.room_type_id is not null and (old_row.source<>'manual' or old_row.expires_at is not null
         or old_row.sellable_units_mode<>'clear'))
       or (is_block and (coalesce((v->>'available_units')::int,0)<1 or (v->>'operational_closed')::boolean is distinct from false
         or (old_row.closed_mode='set' and old_row.closed)))
       or (not is_block and (old_row.closed is distinct from true or old_row.closed_mode is distinct from 'set'
         or old_row.provenance->>'ce_desk_assignment' is distinct from a::text))
       then raise exception 'protected_nights'; end if;
     before_data:=before_data||jsonb_build_object(d::text,coalesce(old_row.version,0));
   end loop;
 end if;
 stamp:=public.hotel_v2_h3_2b_hash(jsonb_build_object('hotel',h,'assignment',a,'action',kind,'detail',detail,'original',before_data));
 if expected is not null and stamp<>expected then raise exception using errcode='PT409',message='stay_outdated'; end if;
 if ticket is null then return stamp; end if;
 if expected is null then raise insufficient_privilege; end if;
 if kind='notes' then
   insert into ce_stay_desk.notes(hotel,body,revision) values(h,detail,ticket)
     on conflict(hotel) do update set body=excluded.body,revision=excluded.revision;
   after_data:=jsonb_build_object('body',detail,'revision',ticket);
 else
   insert into public.hotel_daily_inventory(room_type_id,stay_date,sellable_units,closed,source,reason,
     actor_id,sellable_units_mode,closed_mode,provenance)
   select rid,first_night+i,0,is_block,'manual',detail->>'reason',actor,'clear',case when is_block then 'set' else 'clear' end,
      jsonb_build_object('ce_desk_assignment',a,'correlation_id',ticket)
   from generate_series(0,checkout-first_night-1) i
   on conflict(room_type_id,stay_date) do update set closed=excluded.closed,closed_mode=excluded.closed_mode,
     actor_id=actor,reason=excluded.reason,provenance=excluded.provenance,version=public.hotel_daily_inventory.version+1,updated_at=clock_timestamp()
     where public.hotel_daily_inventory.version=(before_data->>excluded.stay_date::text)::bigint;
   get diagnostics stamp = row_count;
   if stamp::int<>checkout-first_night then raise exception 'stay_outdated'; end if;
   after_data:=detail||jsonb_build_object('closed',is_block);
 end if;
 insert into public.hotel_activity_log(hotel_id,entity_type,entity_id,action,before_state,after_state,actor_type,actor_id,source,correlation_id)
 values(h,case when kind='notes' then 'property' else 'daily_inventory' end,coalesce(rid,h),'update',before_data,after_data,
   case when as_admin then 'admin' else 'partner' end,actor,'ce_partner_stay_desk',ticket);
 return expected;
end $$;

create function ce_stay_desk.partner(p_partner uuid,p_hotel uuid,p_access text,p_revision uuid,p_op text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' set lock_timeout='2s' set timezone='UTC' as $$
declare
 h alias for p_hotel; p alias for p_partner; a uuid; rights jsonb; cap text;
 kind text:=p_data->>'kind'; detail jsonb:=p_data->'detail'; stamp text; ticket uuid;
 immediate boolean:=p_revision is not null; payload jsonb; anchor date; first_night date; checkout date;
begin
 if auth.uid() is null or p is null or h is null or p_access is null then raise insufficient_privilege; end if;
 if p_op='month' then
   anchor:=(p_data->>'start')::date;
   payload:=public.ce_partner_calendar_month(p,h,anchor,p_access);
   select assignment_id into strict a from public.hotel_partner_hotel_permissions where partner_id=p and hotel_id=h;
   return jsonb_build_object('month',payload,
     'external',public.ce_ical_busy_nights(h,anchor,(payload->>'to')::date,'external',p),
     'manual',coalesce((select jsonb_agg(jsonb_build_array(i.room_type_id,i.stay_date)) from public.hotel_daily_inventory i
       join public.hotel_room_types r on i.room_type_id=r.id where r.hotel_id=h and i.stay_date between anchor and (payload->>'to')::date
         and i.closed and i.closed_mode='set' and i.source='manual' and i.sellable_units_mode='clear' and i.expires_at is null
         and i.provenance->>'ce_desk_assignment'=a::text),'[]'));
 end if;
 if p_op='rules' then kind:='notes'; end if;
 if kind is null or kind not in ('block','release','notes') then raise invalid_parameter_value; end if;
 cap:=case when kind='notes' then 'edit_property_content' else 'manage_availability' end;
 if p_op='save' then
   perform 1 from public.hotel_partner_hotel_permissions where partner_id=p and hotel_id=h for share;
 end if;
 rights:=case when h='9b6d99a0-923a-4fbc-be54-c066e856e6ca' then hotels_post_114493_private.access_snapshot_114493(p,h,cap)
   else public.hotel_v2_h3_2b_access_snapshot(p,h,cap) end;
 a:=(rights->>'assignment_id')::uuid;
 if a is null or (rights->'capabilities'->>cap)::boolean is distinct from true or public.hotel_v2_h3_2b_hash(rights) is distinct from p_access then raise insufficient_privilege; end if;
 if p_op='rules' then
   return ce_stay_desk.rules(h)||jsonb_build_object('pending',(select q.detail from ce_stay_desk.requests q where q.assignment=a and q.hotel=h and q.kind='notes' and q.decision is null order by q.requested_at desc limit 1));
 end if;
 if p_op is null or p_op not in ('review','save') then raise invalid_parameter_value; end if;
 if immediate then perform ce_stay_review.authority(p,h,cap,p_revision); end if;
 if p_op='save' then
   perform pg_advisory_xact_lock(hashtextextended('hotels-114489:'||h::text,0));
   perform 1 from public.hotels where id=h for update;
   if p_data->>'stamp' is null then raise invalid_parameter_value; end if;
 end if;
 if kind='notes' then
   if ce_stay_desk.rules(h)->>'revision' is distinct from p_data->>'base' then raise exception 'stay_outdated'; end if;
   if exists(select from ce_stay_desk.requests q where q.hotel=h and q.decision is null and q.kind='notes') then raise exception 'stay_pending'; end if;
 else
   first_night:=(detail->>'start')::date; checkout:=(detail->>'end')::date;
   if exists(select from ce_stay_desk.requests q where q.hotel=h and q.decision is null and q.kind in ('block','release')
     and q.detail->>'room'=p_data#>>'{detail,room}' and (q.detail->>'start')::date<checkout and (q.detail->>'end')::date>first_night) then raise exception 'stay_pending'; end if;
 end if;
 ticket:=gen_random_uuid();
 stamp:=ce_stay_desk.change(h,a,kind,detail,case when p_op='save' then p_data->>'stamp' end,
   case when p_op='save' and immediate then ticket end,false);
 if p_op='review' then return jsonb_build_object('stamp',stamp,'immediate',immediate,'hotel',h,'kind',kind); end if;
 insert into ce_stay_desk.requests(id,hotel,partner,assignment,author,permission_version,kind,detail,stamp,decision,decision_by,decision_at)
 values(ticket,h,p,a,auth.uid(),(rights->>'permission_version')::bigint,kind,detail,stamp,
   case when immediate then 'approved' end,case when immediate then auth.uid() end,case when immediate then now() end);
 return jsonb_build_object('id',ticket,'hotel',h,'kind',kind,'immediate',immediate);
end $$;

create function ce_stay_desk.admin(p_hotel uuid,p_ticket uuid,p_accept boolean) returns jsonb
language plpgsql security definer set search_path='' set lock_timeout='2s' as $$
declare q ce_stay_desk.requests%rowtype;
begin
 perform public.hotel_v2_h2a_require_admin();
 if auth.uid() is null or p_hotel is null then raise insufficient_privilege; end if;
 if p_ticket is not null then
   if p_accept is null then raise invalid_parameter_value; end if;
   select * into strict q from ce_stay_desk.requests where id=p_ticket and hotel=p_hotel and decision is null for update;
   if p_accept then
     perform 1 from public.hotel_partner_hotel_permissions m join public.partner_resources r on r.id=m.assignment_id
       join public.partners p on p.id=m.partner_id
       join public.partner_users u on u.partner_id=p.id and u.user_id=q.author
       where m.assignment_id=q.assignment and m.hotel_id=p_hotel and m.partner_id=q.partner and m.version=q.permission_version
       and r.partner_id=q.partner and r.resource_id=p_hotel and r.resource_type='hotels' and p.status='active' and p.can_manage_hotels
       and (u.role='owner' or exists(select from public.partner_user_resources s where s.partner_user_id=u.id and s.resource_type='hotels' and s.resource_id=p_hotel))
       and case when q.kind='notes' then m.edit_property_content else m.manage_availability end for share of m,r,u,p;
     if not found then raise insufficient_privilege; end if;
     perform pg_advisory_xact_lock(hashtextextended('hotels-114489:'||p_hotel::text,0));
     perform 1 from public.hotels where id=p_hotel for update;
     perform ce_stay_desk.change(p_hotel,q.assignment,q.kind,q.detail,q.stamp,q.id,true);
   end if;
   update ce_stay_desk.requests set decision=case when p_accept then 'approved' else 'declined' end,decision_by=auth.uid(),decision_at=now() where id=q.id;
 end if;
 return jsonb_build_object('hotel',p_hotel,'rules',ce_stay_desk.rules(p_hotel),'pending',coalesce((
   select jsonb_agg(jsonb_build_object('id',req.id,'kind',req.kind,'detail',req.detail,'partner',p.name,'room',r.name_i18n) order by req.requested_at)
   from ce_stay_desk.requests req left join public.partners p on p.id=req.partner
   left join public.hotel_room_types r on r.id=(req.detail->>'room')::uuid and r.hotel_id=p_hotel
   where req.hotel=p_hotel and req.decision is null),'[]'));
end $$;

create function public.ce_partner_stay_desk(p_partner uuid,p_hotel uuid,p_access text,p_revision uuid,p_op text,p_data jsonb)
returns jsonb language sql security invoker set search_path='' return ce_stay_desk.partner(p_partner,p_hotel,p_access,p_revision,p_op,p_data);
create function public.ce_review_stay_desk(p_hotel uuid,p_ticket uuid,p_accept boolean)
returns jsonb language sql security invoker set search_path='' return ce_stay_desk.admin(p_hotel,p_ticket,p_accept);
create function public.ce_guest_stay_info(p_hotel uuid)
returns jsonb language sql stable security invoker set search_path='' return ce_stay_desk.guest(p_hotel);
revoke execute on all functions in schema ce_stay_desk from public,anon,authenticated;
revoke all on function public.ce_partner_stay_desk,public.ce_review_stay_desk,public.ce_guest_stay_info from public,anon,authenticated;
grant usage on schema ce_stay_desk to anon,authenticated;
grant execute on function ce_stay_desk.guest,public.ce_guest_stay_info to anon,authenticated;
grant execute on function ce_stay_desk.partner,ce_stay_desk.admin,public.ce_partner_stay_desk,public.ce_review_stay_desk to authenticated;
notify pgrst,'reload schema';
