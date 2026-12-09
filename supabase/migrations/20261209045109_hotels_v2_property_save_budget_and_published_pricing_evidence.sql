begin;
set local lock_timeout='3s';
set local statement_timeout='55s';

-- Only the measured Admin property writer receives a longer request budget.
-- No global/role settings, business rows, function bodies or grants are changed.
do $pre$
begin
  if not exists (
    select 1 from pg_proc
    where oid='public.hotel_v2_admin_apply_property_control_plan_114489(jsonb,uuid)'::regprocedure
      and md5(prosrc)='057a671d99d7ecfb2861340efaaaf94f'
      and proconfig=array['search_path=pg_catalog, pg_temp','TimeZone=UTC']
      and proacl::text='{postgres=X/postgres,authenticated=X/postgres}'
      and prosecdef and proowner='postgres'::regrole
  ) then raise exception 'property_budget_predecessor_mismatch'; end if;
  perform hotels_stage40_property_private.assert_ready();
end
$pre$;
alter function public.hotel_v2_admin_apply_property_control_plan_114489(jsonb,uuid)
  set statement_timeout to '25s';
alter function public.hotel_v2_admin_apply_property_control_plan_114489(jsonb,uuid)
  set lock_timeout to '2s';

-- Read-only exact published-pilot successor. The legacy baseline remains
-- frozen for legacy properties; a live evolved snapshot requires receipt proof.
create function public.hotel_v2_admin_get_published_pricing_control_v1(p_hotel_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path to 'pg_catalog','pg_temp'
set statement_timeout to '25s'
as $function$
declare
  c_hotel constant uuid := '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  v_snapshot jsonb;
  v_legacy jsonb;
  v_count integer;
  v_sequence bigint;
  v_receipt_hash text;
  v_receipt_legacy text;
  v_legacy_sha text;
  v_legacy_md5 text;
begin
  perform public.hotel_v2_h2a_require_admin();
  if auth.uid() is null or p_hotel_id is distinct from c_hotel then
    raise exception using errcode='42501',message='published_pricing_exact_admin_scope_required';
  end if;
  perform hotels_stage40_property_private.assert_ready();
  select h.pricing_tiers into strict v_legacy
  from public.hotels h
  where h.id=c_hotel and h.architecture_version='rooms_v2' and h.is_published;
  v_snapshot:=public.hotel_v2_admin_get_pricing_control_114490(c_hotel);
  v_legacy_md5:=md5(v_legacy::text);
  v_legacy_sha:=public.hotel_v2_h3_2b_hash(v_legacy);
  if v_snapshot#>>'{legacy_safety,legacy_pricing_fingerprint}' is distinct from v_legacy_md5
    or v_snapshot#>>'{legacy_safety,legacy_pricing_rule_count}' is distinct from '63'
    or v_snapshot#>>'{property,architecture_version}' is distinct from 'rooms_v2'
    or v_snapshot->>'hotel_id' is distinct from c_hotel::text
    or jsonb_array_length(v_legacy->'rules') is distinct from 63
  then raise exception 'published_pricing_snapshot_mismatch'; end if;
  select count(*) into v_count from public.hotel_seven_arches_reviewed_pricing_evolution_receipts;
  if v_count=0 then
    if v_legacy_md5 is distinct from '7208ab4ecc0e47abd64d87ca1ac53a03'
    then raise exception 'published_pricing_genesis_mismatch'; end if;
    return v_snapshot;
  end if;
  select sequence_no,receipt_hash,legacy_after_fingerprint
    into strict v_sequence,v_receipt_hash,v_receipt_legacy
  from public.hotel_seven_arches_reviewed_pricing_evolution_receipts
  order by sequence_no desc limit 1;
  if v_sequence is distinct from v_count::bigint
    or v_receipt_legacy is distinct from v_legacy_sha
    or v_receipt_hash is null or v_receipt_hash !~ '^[0-9a-f]{64}$'
  then raise exception 'published_pricing_receipt_mismatch'; end if;
  return v_snapshot||jsonb_build_object('published_pricing_evidence',jsonb_build_object(
    'contract_version','hotels_v2_published_pricing_evidence_v1',
    'hotel_id',c_hotel,
    'snapshot_token',v_snapshot->>'snapshot_token',
    'legacy_pricing_fingerprint',v_legacy_md5,
    'legacy_sha256',v_legacy_sha,
    'receipt_count',v_count,
    'receipt_hash',v_receipt_hash,
    'chain_verified',true
  ));
end
$function$;
revoke all on function public.hotel_v2_admin_get_published_pricing_control_v1(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.hotel_v2_admin_get_published_pricing_control_v1(uuid) to authenticated;
do $post$
begin
  if not exists (
    select 1 from pg_proc
    where oid='public.hotel_v2_admin_apply_property_control_plan_114489(jsonb,uuid)'::regprocedure
      and md5(prosrc)='057a671d99d7ecfb2861340efaaaf94f'
      and proacl::text='{postgres=X/postgres,authenticated=X/postgres}'
      and proconfig @> array['statement_timeout=25s','lock_timeout=2s']
  ) then raise exception 'property_budget_verification_failed'; end if;
  if has_function_privilege('anon','public.hotel_v2_admin_get_published_pricing_control_v1(uuid)','execute')
    or has_function_privilege('service_role','public.hotel_v2_admin_get_published_pricing_control_v1(uuid)','execute')
    or not has_function_privilege('authenticated','public.hotel_v2_admin_get_published_pricing_control_v1(uuid)','execute')
  then raise exception 'published_pricing_evidence_acl_failed'; end if;
  perform hotels_stage40_property_private.assert_ready();
end
$post$;
notify pgrst,'reload schema';
notify pgrst,'reload config';
commit;
