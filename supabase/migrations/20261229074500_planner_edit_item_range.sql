create or replace function public.planner_edit_item_v1(p_item uuid,p_day uuid,p_last uuid,p_data jsonb,p_price numeric,p_ref uuid,p_previous jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare
  pid uuid;
  v public.user_plan_items%rowtype;
  first_idx int; last_idx int; target uuid; ids uuid[]; i int:=0;
begin
  select p.id into strict pid from public.user_plans p
  join public.user_plan_days d on d.plan_id=p.id
  where d.id=p_day and p.user_id=auth.uid() for update of p;
  select a.day_index,b.day_index into strict first_idx,last_idx
  from public.user_plan_days a join public.user_plan_days b on b.plan_id=a.plan_id
  where a.plan_id=pid and a.id=p_day and b.id=p_last;
  select t.* into strict v from public.user_plan_items t join public.user_plan_days d on d.id=t.plan_day_id
    where t.id=p_item and d.plan_id=pid for update of t;
  if v.data is distinct from p_previous or jsonb_typeof(p_data) is distinct from 'object' or p_price<0 then raise exception 'Invalid or stale item'; end if;
  if v.item_type in ('car','hotel') then
    if first_idx>=last_idx then raise exception 'Invalid range'; end if;
    select array_agg(t.id order by d.day_index,t.id) into ids from public.user_plan_items t
    join public.user_plan_days d on d.id=t.plan_day_id where d.plan_id=pid and t.item_type=v.item_type and t.ref_id is not distinct from v.ref_id
      and (t.id=v.id or t.data->>'range_id'=nullif(v.data->>'range_id',''));
    p_data:=p_data||jsonb_build_object('range_id',coalesce(nullif(v.data->>'range_id',''),gen_random_uuid()::text),
      'range_start_day_id',p_day,'range_end_day_id',p_last,'range_start_day_index',first_idx,'range_end_day_index',last_idx);
  else
    if p_day<>p_last then raise exception 'Single day required'; end if;
    ids:=array[v.id];
    p_data:=p_data-'range_id';
  end if;
  for target in select id from public.user_plan_days where plan_id=pid and day_index between first_idx and last_idx order by day_index loop
    i:=i+1;
    if ids[i] is not null then
      update public.user_plan_items set plan_day_id=target,data=p_data,estimated_price=p_price,
        ref_id=case when v.item_type='custom' then p_ref else v.ref_id end,updated_at=now(),
        sort_order=case when plan_day_id=target then sort_order else (select coalesce(max(t.sort_order),0)+1 from public.user_plan_items t where t.plan_day_id=target) end
        where id=ids[i];
      if not found then raise exception 'Stale item'; end if;
    else
      insert into public.user_plan_items(plan_day_id,item_type,ref_id,data,estimated_price,currency,sort_order)
      select target,v.item_type,v.ref_id,p_data,p_price,v.currency,coalesce(max(sort_order),0)+1 from public.user_plan_items where plan_day_id=target;
    end if;
  end loop;
  if i<>last_idx-first_idx+1 then raise exception 'Missing days'; end if;
  delete from public.user_plan_items where id=any(ids[i+1:]);
end $$;
revoke all on function public.planner_edit_item_v1(uuid,uuid,uuid,jsonb,numeric,uuid,jsonb) from public,anon;
grant execute on function public.planner_edit_item_v1(uuid,uuid,uuid,jsonb,numeric,uuid,jsonb) to authenticated;
