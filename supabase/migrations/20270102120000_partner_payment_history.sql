-- Partner-scoped reporting. No changes to bookings, funds, payment jobs or global switches.
create function public.ce_partner_connect_scope(p_partner uuid,p_hotel uuid)
returns boolean language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 perform hotels_partner_workspace_114492_private.require_access(p_partner,p_hotel,'initiate_stripe_onboarding',true);
 if not exists (select from public.hotels where id=p_hotel and owner_partner_id=p_partner)
   or hotel_stripe_connect_private.scope(auth.uid(),p_partner,p_hotel) is not true then
   raise insufficient_privilege;
 end if;
 -- A stale configuration may be checked again by the server, never override an explicit stop.
 return coalesce((select ready and contract_version='hotels_standard_connect_server_v1'
   from hotels_lifecycle_private.stripe_readiness order by checked_at desc, request_id desc limit 1),false);
end $$;
revoke all on function public.ce_partner_connect_scope(uuid,uuid) from public,anon;
grant execute on function public.ce_partner_connect_scope(uuid,uuid) to authenticated;

create function public.ce_partner_payment_history(p_partner uuid,p_hotel uuid,
 p_room uuid default null,p_state text default 'all',p_month date default null,p_page integer default 0)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; policy jsonb; assignment uuid; ready_until timestamptz;
begin
 if auth.uid() is null then raise insufficient_privilege;end if;
 assignment:=hotels_partner_workspace_114492_private.require_access(p_partner,p_hotel,'view_payment_status',false);
 if assignment is null or not exists(select from public.hotels where id=p_hotel and owner_partner_id=p_partner and currency='EUR')
 then raise insufficient_privilege;end if;
 if p_page is null or p_page not between 0 and 1000000 or p_state is null
   or p_state not in ('all','paid','pending','closed','review')
   or (p_month is not null and extract(day from p_month)<>1)
 then raise invalid_parameter_value;end if;
 policy:=public.hotel_v2_h3_2b_commission_policy(p_hotel);
 select v.expires_at into ready_until from hotel_stripe_connect_private.accounts a
 join hotels_public_booking_114494_private.account_readiness v on v.partner_id=a.partner_id
  and v.account_id=a.account_id and v.account_revision=a.revision
 where a.partner_id=p_partner and not a.revoked and a.live_mode and a.status='CONNECTED'
  and v.charges_enabled and v.transfers_enabled and v.verified_at<=statement_timestamp() and v.expires_at>statement_timestamp()
  and (hotel_stripe_connect_private.authorization_state(p_partner)->>'enabled')::boolean;
 -- One financial entry per stay, independent of the loaded calendar window.
 -- Never attribute another partner's payment to an old, closed assignment.
 with sources as (
  select b.id,b.arrival_date,b.departure_date,b.status booking_status,
   coalesce(o.mode,'legacy') kind,o.status order_status,
   o.payment_id is not null as payment_ref,o.transfer_id is not null as transfer_ref,
   case when o.id is not null then o.paid_at else d.paid_at end paid_at,
   coalesce(o.paid_at,d.paid_at,o.created_at,d.created_at) activity,
   case when o.id is null then d.status end deposit_status,
   coalesce(b.final_price,b.total_price) gross,
   case when o.id is null then d.amount else (q.authority->>'commission')::numeric end fee,
   case when o.id is null then coalesce(b.final_price,b.total_price)-d.amount
        else (q.authority->>'partner_net')::numeric end net,
   case when o.id is null then d.currency='EUR' and d.matched and d.paid_count<=1
          and (d.paid_at is null or (b.deposit_paid_at is not null and b.deposit_currency='EUR' and b.deposit_amount=d.amount))
        else q.authority->>'currency'='EUR' and q.authority->>'mode'=o.mode
          and (q.authority->>'gross')::numeric=coalesce(b.final_price,b.total_price)
          and (q.authority->>'due_now')::numeric=case o.mode when 'A' then 0 when 'B' then (q.authority->>'commission')::numeric else (q.authority->>'gross')::numeric end
   end consistent,
   case when o.id is null then d.amount
        when o.mode='A' then (q.authority->>'commission')::numeric
        else (q.authority->>'due_now')::numeric end online_amount,
   case when o.id is not null then array(select distinct a->>'room_type_id' from jsonb_array_elements(q.authority->'allocation') a where a->>'room_type_id' is not null)
        else array_remove(array[coalesce(b.pricing_room_type_id::text,b.room_type_id::text,b.booking_details->>'room_type_id')],null) end rooms
  from public.hotel_bookings b
  left join hotels_public_booking_114494_private.orders o on o.booking_id=b.id
  left join hotels_public_booking_114494_private.quotes q on q.id=o.id
  left join lateral (
    select x.amount,x.currency,x.status,x.paid_at,x.created_at,
      f.status='accepted' and f.contact_revealed_at is not null as matched,
      count(*) filter(where x.status='paid') over() paid_count
    from public.service_deposit_requests x join public.partner_service_fulfillments f
     on f.id=x.fulfillment_id and f.resource_type=x.resource_type and f.booking_id=x.booking_id
      and f.resource_id=x.resource_id and f.partner_id=x.partner_id
    where x.resource_type='hotels' and x.resource_id=p_hotel and x.partner_id=p_partner and x.booking_id=b.id
    order by (x.status='paid') desc,x.paid_at desc nulls last,x.created_at desc,x.id desc limit 1
  ) d on o.id is null
  where b.hotel_id=p_hotel and not exists(select from hotels_v2_admin_order_private.removed_stays gone where gone.booking_id=b.id)
   and ((o.id is not null and q.authority->>'partner_id'=p_partner::text and q.authority->>'hotel_id'=p_hotel::text
      and (o.status not in ('request_pending','declined','cancelled') or o.paid_at is not null or o.session_id is not null)
      and (o.mode<>'A' or o.session_id is not null or o.paid_at is not null or o.status='payment_pending'))
    or (o.id is null and d.created_at is not null and (d.matched or d.paid_at is not null or d.status='paid')))
 ), classified as (
  select *,case
   when order_status in ('compensation_required','compensated') or deposit_status in ('refunded','disputed') then 'review'
   when paid_at is not null and (booking_status not in ('confirmed','completed') or
       (case when kind='legacy' then deposit_status='paid' else order_status='confirmed' and payment_ref and (kind='C')=transfer_ref end) is not true) then 'review'
   when paid_at is null and (order_status in ('expired','cancelled','payment_failed','declined') or deposit_status in ('expired','cancelled','failed') or booking_status='cancelled') then 'closed'
   when (consistent and gross>0 and fee>=0 and net>=0 and gross=fee+net and online_amount>0 and
      gross=round(gross,2) and fee=round(fee,2)) is not true then 'review'
   when paid_at is not null then 'paid'
   when order_status='payment_pending' or deposit_status in ('pending','sent','awaiting_payment') then 'pending'
   else 'review' end state
  from sources
 ), filtered as (
  select * from classified where (p_room is null or p_room::text=any(rooms))
    and (p_month is null or date_trunc('month',activity at time zone 'Asia/Nicosia')::date=p_month)
    and (p_state='all' or state=p_state)
 ), cleared as (select * from filtered where state='paid')
 select jsonb_build_object('version',1,'partner',p_partner,'hotel',p_hotel,'assignment',assignment,
  'currency','EUR','mode',policy->>'commission_mode','rate',policy->'amount','ready_until',ready_until,
  'page',p_page,'count',(select count(*) from filtered),'paid_count',(select count(*) from cleared),
  'summary',(select jsonb_build_object(
    'gross',coalesce(sum(gross),0),'paid',coalesce(sum(online_amount),0),'fee',coalesce(sum(fee),0),
    'net',coalesce(sum(net),0),'stripe',coalesce(sum(net) filter(where kind='C'),0),
    'property',coalesce(sum(net) filter(where kind<>'C'),0),
    'legacy',count(*) filter(where kind='legacy')) from cleared),
  'items',coalesce((select jsonb_agg(jsonb_build_object(
   'reference','HOTEL-'||left(id::text,8),'rooms',rooms,'kind',kind,'state',state,
   'date',(activity at time zone 'Asia/Nicosia')::date,'arrival',arrival_date,'departure',departure_date,
   'gross',gross,'paid',case when state='paid' then online_amount end,
   'fee',case when state='paid' then fee end,'net',case when state='paid' then net end)
   order by activity desc,id desc) from (select * from filtered order by activity desc,id desc limit 20 offset p_page*20) page_rows),'[]'::jsonb)
 ) into result;
 return result;
end $$;
revoke all on function public.ce_partner_payment_history(uuid,uuid,uuid,text,date,integer) from public,anon;
grant execute on function public.ce_partner_payment_history(uuid,uuid,uuid,text,date,integer) to authenticated;
