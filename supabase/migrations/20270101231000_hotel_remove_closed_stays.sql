-- Remove a closed unpaid attempt from the admin UI. Keep immutable Stripe,
-- reconciliation, idempotency, ledger and iCal records intact.
do $check$
begin
 if md5(pg_get_functiondef('public.hotel_v2_admin_get_bookings_payments_v1(uuid,integer)'::regprocedure)) <> 'c192c2e3485463e22835b68b58e6d8b6'
 or md5(pg_get_functiondef('public.ce_hotel_payment_list(uuid)'::regprocedure)) <> 'c595fead78fe7290de020501ecb7c1e6'
 then raise exception 'admin_listing_source_changed'; end if;
end $check$;

create table hotels_v2_admin_order_private.removed_stays(
 booking_id uuid primary key, order_id uuid unique not null, removed_by uuid not null,
 removed_at timestamptz not null default clock_timestamp()
);
alter table hotels_v2_admin_order_private.removed_stays enable row level security;
revoke all on hotels_v2_admin_order_private.removed_stays from public, anon, authenticated;

create function hotels_v2_admin_order_private.can_remove_stay(p_order_id uuid)
returns boolean language sql stable security definer set search_path=pg_catalog as $guard$
 select exists(
 select from hotels_public_booking_114494_private.orders o join public.hotel_bookings b on b.id=o.booking_id
 where o.id=p_order_id and b.hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' and o.status in ('expired','cancelled','declined')
 and b.status in ('cancelled','rejected') and o.paid_at is null and o.payment_id is null
 and o.transfer_id is null and o.confirmed_at is null and b.deposit_paid_at is null and b.confirmed_at is null
 and not exists(select from hotels_public_booking_114494_private.payment_events where order_id=o.id)
 and not exists(select from public.service_deposit_requests where resource_type='hotels' and booking_id=b.id and (paid_at is not null or status not in ('expired','cancelled','failed')))
 and hotels_v2_admin_order_private.can_archive(o.id))
$guard$;
revoke all on function hotels_v2_admin_order_private.can_remove_stay(uuid) from public,anon,authenticated;

create function public.ce_admin_can_remove_stay(p_order_id uuid)
returns boolean language plpgsql stable security definer set search_path=pg_catalog as $can$
begin
 perform hotels_v2_admin_order_private.require_admin();
 return hotels_v2_admin_order_private.can_remove_stay(p_order_id)
 and not exists(select from hotels_v2_admin_order_private.removed_stays where order_id=p_order_id);
end $can$;
revoke all on function public.ce_admin_can_remove_stay(uuid) from public,anon,authenticated;
grant execute on function public.ce_admin_can_remove_stay(uuid) to authenticated;

create function public.ce_admin_remove_unpaid_stay(p_booking_id uuid,p_order_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $remove$
begin
 perform hotels_v2_admin_order_private.require_admin();
 perform hotels_public_booking_114494_private.require_safety();
 perform 1 from hotels_public_booking_114494_private.orders where id=p_order_id and booking_id=p_booking_id for update;
 if not found then raise exception 'stay_not_found'; end if;
 perform 1 from public.hotel_bookings where id=p_booking_id for update;
 if not found or hotels_v2_admin_order_private.can_remove_stay(p_order_id) is not true then
  raise exception using errcode='PT409',message='stay_not_closed_or_unsettled';
 end if;
 perform public.hotel_v2_admin_archive_order_v1(p_booking_id,true);
 insert into hotels_v2_admin_order_private.removed_stays(booking_id,order_id,removed_by)
 values(p_booking_id,p_order_id,auth.uid()) on conflict(booking_id) do nothing;
 return true;
end $remove$;
revoke all on function public.ce_admin_remove_unpaid_stay(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ce_admin_remove_unpaid_stay(uuid,uuid) to authenticated;

create function public.ce_admin_removed_stays(p_booking_ids uuid[])
returns uuid[] language plpgsql stable security definer set search_path=pg_catalog as $list$
begin
 perform hotels_v2_admin_order_private.require_admin();
 if p_booking_ids is null or cardinality(p_booking_ids)>200 then raise invalid_parameter_value; end if;
 return array(select booking_id from hotels_v2_admin_order_private.removed_stays where booking_id=any(p_booking_ids));
end $list$;
revoke all on function public.ce_admin_removed_stays(uuid[]) from public,anon,authenticated;
grant execute on function public.ce_admin_removed_stays(uuid[]) to authenticated;

CREATE OR REPLACE FUNCTION public.hotel_v2_admin_get_bookings_payments_v1(p_hotel_id uuid, p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR public.is_current_user_admin() IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_v2_history_admin_required';
 END IF;
 IF p_hotel_id IS NULL OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 200 THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_v2_history_invalid_scope';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.hotels h WHERE h.id=p_hotel_id AND h.architecture_version='rooms_v2' AND h.is_published) THEN
  RAISE EXCEPTION USING errcode='22023',message='hotels_v2_history_not_published';
 END IF;
 WITH all_bookings AS (
  SELECT b.* FROM public.hotel_bookings b WHERE b.hotel_id=p_hotel_id AND not exists(select 1 from hotels_v2_admin_order_private.removed_stays gone where gone.booking_id=b.id)
 ), latest AS (
  SELECT * FROM all_bookings ORDER BY created_at DESC,id DESC LIMIT p_limit
 ), read_rows AS (
  SELECT b.id,b.created_at,b.arrival_date,b.departure_date,b.status,
   CASE WHEN coalesce(b.num_adults,0)+coalesce(b.num_children,0) BETWEEN 1 AND 100
        THEN coalesce(b.num_adults,0)+coalesce(b.num_children,0) END AS guests,
   coalesce(b.final_price,b.total_price) AS amount,
   CASE WHEN o.id IS NOT NULL AND q.authority->>'currency' ~ '^[A-Z]{3}$' THEN q.authority->>'currency'
        WHEN o.id IS NULL AND f.currency ~ '^[A-Z]{3}$' THEN f.currency END AS currency,
   o.id AS order_id,o.mode,o.status AS order_status,o.paid_at AS order_paid_at,
   (o.payment_id IS NOT NULL) AS has_provider_payment,
   q.authority,
   b.deposit_paid_at,b.deposit_amount,b.deposit_currency,
   d.amount AS recorded_fee,d.currency AS fee_currency,
   coalesce(a.rooms,'[]'::jsonb) AS allocation
  FROM latest b
  LEFT JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
  LEFT JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
  LEFT JOIN LATERAL (
   SELECT CASE WHEN count(DISTINCT x.currency)=1 THEN min(x.currency) END AS currency
   FROM public.partner_service_fulfillments x
   WHERE x.booking_id=b.id AND x.resource_type='hotels' AND x.resource_id=p_hotel_id
  ) f ON true
  LEFT JOIN LATERAL (
   SELECT CASE WHEN count(*)=1 THEN min(x.amount) END AS amount,
          CASE WHEN count(*)=1 THEN min(x.currency) END AS currency
   FROM public.service_deposit_requests x
   WHERE x.booking_id=b.id AND x.resource_type='hotels' AND x.resource_id=p_hotel_id
     AND x.status='paid' AND x.paid_at IS NOT NULL
  ) d ON true
  LEFT JOIN LATERAL (
   SELECT jsonb_agg(jsonb_build_object('room_type_id',r.id,'room_name_i18n',r.name_i18n,'units',ar.units) ORDER BY r.id) AS rooms
   FROM (
    SELECT aa.room_type_id,sum(aa.units_required)::integer AS units
    FROM public.hotel_booking_room_allocations aa
    WHERE aa.booking_id=b.id AND aa.hotel_id=p_hotel_id AND aa.released_at IS NULL
    GROUP BY aa.room_type_id
   ) ar JOIN public.hotel_room_types r ON r.id=ar.room_type_id AND r.hotel_id=p_hotel_id
   WHERE ar.units BETWEEN 1 AND 100
  ) a ON true
 ), amounts AS (
  SELECT rr.*,
   CASE
    WHEN order_id IS NOT NULL AND mode='A' AND fee_currency=currency AND recorded_fee>=0 THEN recorded_fee
    WHEN order_id IS NOT NULL AND mode IN ('B','C') AND order_paid_at IS NOT NULL AND has_provider_payment
         AND jsonb_typeof(authority->'due_now')='number' AND (authority->>'due_now')::numeric>0 THEN (authority->>'due_now')::numeric
    WHEN order_id IS NULL AND deposit_paid_at IS NOT NULL AND deposit_currency=currency AND deposit_amount>=0 THEN deposit_amount
   END AS recorded_paid
  FROM read_rows rr
 )
 SELECT jsonb_build_object(
  'contract_version','hotels_v2_workspace_bookings_payments_presentation_v1',
  'scope','admin','hotel_id',p_hotel_id,'generated_at',statement_timestamp(),
  'capabilities',jsonb_build_object('bookings_visible',true,'payments_visible',true,'full_booking_management',true,'full_payment_management',true),
  'summary',(SELECT jsonb_build_object(
   'total_bookings',count(*),
   'upcoming_bookings',count(*) FILTER(WHERE arrival_date>=current_date AND status NOT IN ('cancelled','rejected')),
   'current_recent_bookings',count(*) FILTER(WHERE arrival_date<=current_date AND departure_date>=current_date-30)
  ) FROM all_bookings),
  'bookings',coalesce((SELECT jsonb_agg(jsonb_build_object(
    'booking_id',id,'reference',coalesce(order_id,id)::text,'status',status,
    'arrival_date',arrival_date,'departure_date',departure_date,'guest_count',guests,
    'allocation',allocation,'currency',currency,
    'customer_total',CASE WHEN currency IS NOT NULL AND amount>=0 THEN amount END,
    'payment',jsonb_build_object(
      'state',CASE WHEN order_status IN ('compensation_required','compensated') THEN 'payment_review_required'
                   WHEN recorded_paid IS NOT NULL THEN 'recorded_online_payment'
                   WHEN order_status='payment_pending' THEN 'pending'
                   ELSE 'no_verified_online_amount' END,
      'paid',CASE WHEN currency IS NOT NULL AND recorded_paid>=0 THEN recorded_paid END,
      'remaining',NULL::numeric,
      'cypruseye_commission',CASE WHEN currency IS NOT NULL AND jsonb_typeof(authority->'gross')='number'
          AND (authority->>'gross')::numeric=amount AND jsonb_typeof(authority->'commission')='number'
          THEN (authority->>'commission')::numeric END,
      'partner_net',CASE WHEN currency IS NOT NULL AND jsonb_typeof(authority->'gross')='number'
          AND (authority->>'gross')::numeric=amount AND jsonb_typeof(authority->'partner_net')='number'
          THEN (authority->>'partner_net')::numeric END,
      'currency',currency)
  ) ORDER BY created_at DESC,id DESC) FROM amounts),'[]'::jsonb)
 ) INTO result;
 RETURN result;
END
$function$;
CREATE OR REPLACE FUNCTION public.ce_hotel_payment_list(p_hotel uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
begin
 if auth.uid() is null or public.is_current_user_admin() is distinct from true or p_hotel is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid then raise insufficient_privilege;end if;
 return (select coalesce(jsonb_agg(x),'[]'::jsonb) from (
 select o.id,o.booking_id,b.arrival_date,b.departure_date,h.expires_at,
  array(select a->>'room_type_id' from jsonb_array_elements(q.authority->'allocation') a) rooms,
  q.authority->'due_now' due_now,o.session_id is not null as ready,
  hotels_v2_admin_order_private.can_remove_stay(o.id) as removable,
  case when w.close_source is not null then 'closed' when o.status<>'payment_pending' then o.status
   when w.confirming_at is not null then 'processing' when w.order_id is null then 'held' else 'open' end as state
 from hotels_public_booking_114494_private.orders o join hotels_paid_release_v1_private.quotes live on live.quote_id=o.id
 join hotels_public_booking_114494_private.quotes q on q.id=o.id join public.hotel_bookings b on b.id=o.booking_id
 join hotels_public_booking_114494_private.payment_clocks() h on h.id=o.hold_id left join hotels_public_booking_114494_private.web_checkout w on w.order_id=o.id
 where o.mode in ('B','C') and b.hotel_id=p_hotel and not exists(select 1 from hotels_v2_admin_order_private.removed_stays gone where gone.booking_id=b.id) and h.hotel_id=p_hotel and o.paid_at is null and o.status in ('payment_pending','expired','payment_failed')
 and (o.status='payment_pending' or o.created_at>now()-interval '7 days')
 order by (o.status='payment_pending') desc,o.created_at desc limit 100) x);
end $function$;
do $verify$ begin perform hotels_public_booking_114494_private.require_safety(); if hotels_post_114493_private.catalog_epoch_is_exact_114493() is distinct from true then raise exception 'hotel_schema_changed';end if;end $verify$;
notify pgrst,'reload schema';
