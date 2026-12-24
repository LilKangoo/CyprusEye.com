-- Explicit percentage edits are atomic, existing absolute fees remain untouched until reviewed.
alter table public.transport_routes add column if not exists desk_percent jsonb;
-- A batch is one transaction. Reject stale or ambiguous selections, never fall back to another rule.
create or replace function public.transport_desk_save_v2(payload jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  op text:=payload->>'op';
  pct jsonb; patch jsonb; item jsonb; leg public.transport_routes%rowtype;
  rule public.transport_pricing_rules%rowtype;
  a uuid; b uuid; d numeric; n int; nr int; ids uuid[]:='{}';
begin
  if public.is_transport_admin_user() is not true then raise insufficient_privilege; end if;
  if op='create' then
    a:=(payload->>'a')::uuid; b:=(payload->>'b')::uuid; d:=(payload->>'price')::numeric;
    if (select count(*) from public.transport_locations where id in(a,b) and is_active)<>2
       or d is null or d<=0 or d<>round(d,2) or d::text in ('NaN','Infinity') then
      raise exception 'Wybierz dwie aktywne lokalizacje i poprawną cenę.';
    end if;
    for n in 1..2 loop
      insert into public.transport_routes(origin_location_id,destination_location_id,day_price,night_price,currency,
        included_passengers,included_bags,included_large_bags,max_passengers,max_bags,allows_round_trip,round_trip_multiplier,is_active)
      values(case when n=1 then a else b end,case when n=1 then b else a end,d,round(d*1.25,2),'EUR',
        4,4,2,(payload->>'p')::int,(payload->>'m')::int,(payload->>'rt')::boolean,2,(payload->>'active')::boolean)
      returning * into leg;
      insert into public.transport_pricing_rules(route_id,extra_passenger_fee,extra_bag_fee,oversize_bag_fee,
        night_start,night_end,deposit_enabled,deposit_mode,deposit_value,deposit_base_floor,
        waiting_included_minutes,waiting_fee_per_hour,waiting_fee_per_minute,child_seat_fee,booster_seat_fee,is_active)
      values(leg.id,round(d*.25,2),round(d*.15,2),round(d*.2,2),'22:00','06:00',true,'percent_total',20,0,0,0,0,0,0,true);
      ids:=array_append(ids,leg.id);
    end loop;
  elsif op in ('update','delete','percent') then
    if coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 1000 then raise exception 'Brak wyboru'; end if;
    for item in select value from jsonb_array_elements(payload->'rows') order by value->>'id' loop
      select * into leg from public.transport_routes where id=(item->>'id')::uuid for update;
      if not found or leg.id=any(ids) or leg.updated_at is distinct from (item->>'version')::timestamptz then
        raise exception 'Trasa zmieniła się. Odśwież dane.';
      end if;
      ids:=array_append(ids,leg.id);
      pct:=coalesce(leg.desk_percent,'{}'::jsonb);
      patch:=payload->'rates';
      if op='percent' then
        if leg.currency<>'EUR' or leg.day_price<=0 or patch is null or jsonb_typeof(patch)<>'object'
          or patch='{}' or exists(select from jsonb_each(patch) where key not in ('night','person','small','large','seat','boost','wait')
          or jsonb_typeof(value)<>'number' or (value::text)::numeric not between 0 and 1000
          or (value::text)::numeric<>round((value::text)::numeric,2)) then
          raise exception 'Sprawdź zakres i wartości procentowe.';
        end if;
      end if;
      if item?'price' or op in ('delete','percent') then
        nr:=0;
        for rule in select * from public.transport_pricing_rules where route_id=leg.id order by id for update loop
          nr:=nr+1;
          if not exists(select from jsonb_array_elements(item->'rules') x where (x->>'id')::uuid=rule.id
            and (x->>'version')::timestamptz=rule.updated_at) then raise exception 'Reguły zmieniły się. Odśwież dane.'; end if;
          if op='update' and (not rule.is_active or rule.valid_from is not null or rule.valid_to is not null
            or rule.night_start<>time '22:00' or rule.night_end<>time '06:00'
            or rule.extra_passenger_fee<>round(leg.day_price*coalesce((pct->>'person')::numeric,25)/100,2) or rule.extra_bag_fee<>round(leg.day_price*coalesce((pct->>'small')::numeric,15)/100,2)
            or (pct?'seat' and rule.child_seat_fee<>round(leg.day_price*(pct->>'seat')::numeric/100,2)) or
            (pct?'boost' and rule.booster_seat_fee<>round(leg.day_price*(pct->>'boost')::numeric/100,2)) or
            (pct?'wait' and rule.waiting_fee_per_hour<>round(leg.day_price*(pct->>'wait')::numeric/100,2)) or
            rule.oversize_bag_fee<>round(leg.day_price*coalesce((pct->>'large')::numeric,20)/100,2)) then
            raise exception 'Niestandardowa reguła. Użyj edytora reguł cenowych.';
          end if;
        end loop;
        if nr is distinct from jsonb_array_length(item->'rules') then raise exception 'Odśwież reguły tras.'; end if;
      end if;
      if op='percent' then
        if nr=0 then raise exception 'Brak reguły dla wybranego kierunku.'; end if;
        update public.transport_routes set desk_percent=pct||patch,
          night_price=coalesce(round(leg.day_price*(1+(patch->>'night')::numeric/100),2),night_price)
          where id=leg.id;
        if not found then raise insufficient_privilege; end if;
        if (patch-'night')<>'{}'::jsonb then
          update public.transport_pricing_rules set
            extra_passenger_fee=coalesce(round(leg.day_price*(patch->>'person')::numeric/100,2),extra_passenger_fee),
            extra_bag_fee=coalesce(round(leg.day_price*(patch->>'small')::numeric/100,2),extra_bag_fee),
            oversize_bag_fee=coalesce(round(leg.day_price*(patch->>'large')::numeric/100,2),oversize_bag_fee),
            child_seat_fee=coalesce(round(leg.day_price*(patch->>'seat')::numeric/100,2),child_seat_fee),
            booster_seat_fee=coalesce(round(leg.day_price*(patch->>'boost')::numeric/100,2),booster_seat_fee),
            waiting_fee_per_hour=coalesce(round(leg.day_price*(patch->>'wait')::numeric/100,2),waiting_fee_per_hour),
            waiting_fee_per_minute=coalesce(round(round(leg.day_price*(patch->>'wait')::numeric/100,2)/60,2),waiting_fee_per_minute)
            where route_id=leg.id;
          get diagnostics n = row_count;
          if n<>nr then raise exception 'Nie zapisano wszystkich reguł.'; end if;
        end if;
        continue;
      end if;
      if op='delete' then
        delete from public.transport_routes where id=leg.id;
        if not found then raise insufficient_privilege; end if;
        continue;
      end if;
      d:=(item->>'price')::numeric;
      if item?'price' then
        if d is null or d<=0 or d<>round(d,2) or d::text in ('NaN','Infinity') or nr<1 or leg.currency<>'EUR'
          or leg.night_price<>round(leg.day_price*(1+coalesce((pct->>'night')::numeric,25)/100),2) or leg.included_passengers<>4 or leg.included_bags<>4 or leg.included_large_bags<>2 then
          raise exception 'Sprawdź cenę lub użyj edytora reguł dla niestandardowej taryfy.';
        end if;
        update public.transport_pricing_rules set extra_passenger_fee=coalesce(round(d*coalesce((pct->>'person')::numeric,25)/100,2),extra_passenger_fee),
            extra_bag_fee=coalesce(round(d*coalesce((pct->>'small')::numeric,15)/100,2),extra_bag_fee),
            oversize_bag_fee=coalesce(round(d*coalesce((pct->>'large')::numeric,20)/100,2),oversize_bag_fee),
            child_seat_fee=coalesce(round(d*(pct->>'seat')::numeric/100,2),child_seat_fee),
            booster_seat_fee=coalesce(round(d*(pct->>'boost')::numeric/100,2),booster_seat_fee),
            waiting_fee_per_hour=coalesce(round(d*(pct->>'wait')::numeric/100,2),waiting_fee_per_hour),
            waiting_fee_per_minute=coalesce(round(round(d*(pct->>'wait')::numeric/100,2)/60,2),waiting_fee_per_minute) where route_id=leg.id;
        get diagnostics n = row_count;
        if n<>nr then raise exception 'Nie zapisano wszystkich reguł.'; end if;
      end if;
      update public.transport_routes set day_price=coalesce(d,day_price),night_price=coalesce(round(d*(1+coalesce((pct->>'night')::numeric,25)/100),2),night_price),
        allows_round_trip=coalesce((item->>'rt')::boolean,allows_round_trip),
        is_active=coalesce((item->>'active')::boolean,is_active),
        max_passengers=coalesce((item->>'p')::int,max_passengers),max_bags=coalesce((item->>'m')::int,max_bags)
        where id=leg.id;
      if not found then raise insufficient_privilege; end if;
    end loop;
  else raise exception 'Nieznana operacja'; end if;
  return jsonb_build_object('ids',ids,'version',now());
end $$;
revoke all on function public.transport_desk_save_v2(jsonb) from public,anon;
grant execute on function public.transport_desk_save_v2(jsonb) to authenticated;
