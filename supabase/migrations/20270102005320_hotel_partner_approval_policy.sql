set local statement_timeout='55s';

-- Opt-in publishing only for the existing verified Hotels V2 assignment.
-- Nothing here changes a partner permission or touches pending proposals.
create schema ce_stay_review;
revoke all on schema ce_stay_review from public, anon, authenticated, service_role;
create table ce_stay_review.policy (
 assignment_id uuid primary key,
 hotel_id uuid not null, partner_id uuid not null, permission_version bigint not null,
 approval_required boolean not null default true,
 revision uuid not null default gen_random_uuid(), changed_by uuid not null,
 changed_at timestamptz not null default clock_timestamp()
);
alter table ce_stay_review.policy enable row level security;
revoke all on ce_stay_review.policy from public, anon, authenticated, service_role;

-- Read and write the switch in one place. A new assignment or permission
-- version defaults to review. A revoked administrator cannot authorize writes.
create function ce_stay_review.control(p_hotel uuid,p_partner uuid,p_required boolean,p_revision uuid,p_version bigint)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 a public.hotel_partner_hotel_permissions%rowtype;
 pol ce_stay_review.policy%rowtype;
 prev boolean;
 new_rev uuid;
begin
 if auth.uid() is null or p_hotel is distinct from '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid then
   raise exception using errcode='42501',message='approval_denied';
 end if;
 if p_required is not null then
   perform public.hotel_v2_h2a_require_admin();
   if p_partner is null or p_version is null or not exists(
      select 1 from public.profiles where id=auth.uid() and is_admin) then
     raise exception using errcode='42501',message='approval_denied';
   end if;
   perform 1 from public.hotel_partner_hotel_permissions
     where hotel_id=p_hotel and partner_id=p_partner for update;
 elsif p_partner is null then
   perform public.hotel_v2_h2a_require_admin();
 else
   perform hotels_partner_workspace_114492_private.require_access(p_partner,p_hotel,null,false);
 end if;
 select pm.* into strict a from public.hotel_partner_hotel_permissions pm
   join public.partner_resources res on res.id=pm.assignment_id and res.partner_id=pm.partner_id
     and res.resource_type='hotels' and res.resource_id=pm.hotel_id
   join public.partners par on par.id=pm.partner_id and par.status='active' and par.can_manage_hotels
   where pm.hotel_id=p_hotel and pm.partner_id='0a321bfe-da6b-43f6-8e0b-7c68546a8b18'
     and (p_partner is null or pm.partner_id=p_partner);
 select * into pol from ce_stay_review.policy where assignment_id=a.assignment_id;
 prev:=not coalesce(pol.approval_required is false and pol.hotel_id=a.hotel_id
     and pol.partner_id=a.partner_id and pol.permission_version=a.version
     and exists(select 1 from public.profiles where id=pol.changed_by and is_admin),false);
 if p_required is not null then
   if pol.revision is distinct from p_revision or a.version is distinct from p_version then
     raise exception using errcode='PT409',message='approval_outdated';
   end if;
   if prev is distinct from p_required then
     new_rev:=gen_random_uuid();
     insert into ce_stay_review.policy(assignment_id,hotel_id,partner_id,permission_version,approval_required,revision,changed_by)
       values(a.assignment_id,a.hotel_id,a.partner_id,a.version,p_required,new_rev,auth.uid())
     on conflict(assignment_id) do update set permission_version=excluded.permission_version,
       approval_required=excluded.approval_required, revision=excluded.revision,changed_by=excluded.changed_by,changed_at=clock_timestamp()
     returning * into pol;
     insert into public.hotel_activity_log(hotel_id,entity_type,entity_id,action,before_state,after_state,actor_type,actor_id,source,correlation_id)
       values(a.hotel_id,'property',a.hotel_id,'update',jsonb_build_object('approval_required',prev),
       jsonb_build_object('approval_required',p_required,'assignment_id',a.assignment_id,'permission_version',a.version),
       'admin',auth.uid(),'ce_hotel_admin_approval',new_rev);
     prev:=p_required;
   end if;
 end if;
 return jsonb_build_object('approval_required',prev,'hotel_id',a.hotel_id,'partner_id',a.partner_id,
   'name',(select name from public.partners where id=a.partner_id),'assignment_id',a.assignment_id,
   'permission_version',a.version,'revision',pol.revision);
end $fn$;

create function public.ce_hotel_approval(p_hotel uuid,p_partner uuid default null,p_required boolean default null,p_revision uuid default null,p_version bigint default null)
returns jsonb language sql security invoker set search_path='' set lock_timeout='2s'
return ce_stay_review.control(p_hotel,p_partner,p_required,p_revision,p_version);

-- Lock the exact grant for the entire write and recheck live membership, staff
-- scope and the specific capability. No request parameter can opt a partner in.
create function ce_stay_review.authority(pid uuid,hid uuid,cap text,rev uuid)
returns ce_stay_review.policy language plpgsql security definer set search_path='' as $fn$
declare a uuid; pol ce_stay_review.policy%rowtype;
begin
 if cap is null or rev is null or auth.uid() is null then
   raise exception using errcode='42501',message='direct_approval_required';
 end if;
 a:=hotels_partner_workspace_114492_private.require_access(pid,hid,cap,false);
 perform 1 from public.hotel_partner_hotel_permissions where assignment_id=a for share;
 select p.* into pol from ce_stay_review.policy p
   join public.hotel_partner_hotel_permissions pm on pm.assignment_id=p.assignment_id and pm.version=p.permission_version
   join public.profiles u on u.id=p.changed_by and u.is_admin
   where p.assignment_id=a and p.hotel_id=hid and p.partner_id=pid and p.revision=rev
    and not p.approval_required for share of p,u;
 if not found or a is distinct from hotels_partner_workspace_114492_private.require_access(pid,hid,cap,false) then
   raise exception using errcode='PT409',message='direct_approval_required';
 end if;
 return pol;
end $fn$;

-- Both systems keep the same audit chain. The property history records the
-- administrator's standing authorization and a separate partner entry records
-- the actual editor. No role or session identity is switched.
create function ce_stay_review.publish_property(h public.hotels,entity text,payload jsonb,pol ce_stay_review.policy,corr uuid)
returns void language plpgsql security definer set search_path='' as $fn$
declare
 target public.hotels%rowtype; actual public.hotels%rowtype; audit uuid:=gen_random_uuid();
 evidence jsonb:=jsonb_build_object('automatic',true,'approval_revision',pol.revision,'partner_actor',auth.uid(),'partner_correlation',corr);
begin
 if pol.hotel_id is distinct from h.id or pol.approval_required is not false
   or exists(select 1 from public.hotel_partner_property_drafts where hotel_id=h.id and status='pending_admin_review') then
   raise exception using errcode='PT409',message='pending_property_review';
 end if;
 if entity='property_photos' and public.hotel_v2_h2a_keys_allowed(payload,array['photos','cover_image_url']) then
   update public.hotels set photos=coalesce(payload->'photos',h.photos),
      cover_image_url=case when payload?'cover_image_url' then payload->>'cover_image_url' else h.cover_image_url end
     where id=h.id and updated_at=h.updated_at returning * into strict actual;
 elsif entity='property_content' and public.hotel_v2_h2a_keys_allowed(payload,array[
   'title_i18n','description_i18n','city','address_line','district','postal_code','country','latitude',
   'longitude','google_maps_url','amenities','check_in_from','check_out_until']) then
   target:=jsonb_populate_record(h,payload);
   update public.hotels set title_i18n=target.title_i18n,description_i18n=target.description_i18n,
     title=case when payload?'title_i18n' then target.title_i18n else h.title end,
     description=case when payload?'description_i18n' then target.description_i18n else h.description end,
     city=target.city,address_line=target.address_line,district=target.district,postal_code=target.postal_code,
     country=target.country,latitude=target.latitude,longitude=target.longitude,google_maps_url=target.google_maps_url,
     amenities=target.amenities,check_in_from=target.check_in_from,check_out_until=target.check_out_until
     where id=h.id and updated_at=h.updated_at returning * into strict actual;
 else raise exception using errcode='42501',message='wrong_property_scope'; end if;
 insert into public.hotel_activity_log(hotel_id,entity_type,entity_id,action,before_state,after_state,actor_type,actor_id,source,correlation_id)
 values(h.id,'property',h.id,'update',jsonb_build_object('property',to_jsonb(h)),
   jsonb_build_object('property',to_jsonb(actual))||evidence,'admin',pol.changed_by,'hotels_v2_admin_b_property_control',audit);
 insert into hotels_published_architecture_private.property_history(id,hotel_id,actor_id,created_at,before_hotel,after_hotel)
   values(audit,h.id,pol.changed_by,clock_timestamp(),to_jsonb(h),to_jsonb(actual));
end $fn$;


create table ce_stay_review.publications(correlation_id uuid primary key, revision uuid not null,actor uuid not null,entity text not null,created_at timestamptz not null);
alter table ce_stay_review.publications enable row level security;
revoke all on ce_stay_review.publications from public,anon,authenticated,service_role;

-- These helpers are private, have no API grants and share the existing plan,
-- inventory, pricing, receipt, stale-version and idempotency checks. Derive
-- once at migration time from audited, pinned definitions, never at runtime.
-- Abort the migration if the installed contracts differ.
do $install$
declare r record; src text; b text; e text;
begin
 for r in select * from (values
 ('hotel_v2_h3_2b_prepare_apply','9d4192c568fb952ac253e46b886d367d','prepare'),
 ('hotel_v2_partner_preview_content_plan_stage40','43e6b7d448aa8f001b8f5e3b49edef88','preview_room'),
 ('hotel_v2_partner_apply_content_plan_stage40','ffa9b4e3d0f8a8e67aea63699995db8b','save_content'),
 ('hotel_v2_partner_preview_availability_plan','4f1b5ecebfa494f729f9f9972c306fd6','preview_inventory'),
 ('hotel_v2_partner_apply_availability_plan','586999fe4de8b3e7291650190ad3e965','save_inventory'),
 ('hotel_v2_admin_preview_seven_arches_reviewed_pricing_114493','534d5a6beb214002459f4c70d4844b0f','review_price'),
 ('hotel_v2_admin_apply_seven_arches_reviewed_pricing_114493','d0e5d6078b643ed80c5be656d81d3783','publish_price')
 ) m(old_name,digest,new_name) loop
   select pg_get_functiondef(p.oid) into strict src from pg_proc p
    where p.pronamespace='public'::regnamespace and p.proname=r.old_name
     and p.prolang=(select oid from pg_language where lanname='plpgsql')
     and md5(p.prosrc)=r.digest;
   src:='CREATE FUNCTION ce_stay_review.'||r.new_name||substr(src,length('CREATE OR REPLACE FUNCTION public.'||r.old_name)+1);
   src:=replace(src,'SECURITY DEFINER','SECURITY INVOKER');
   src:=replace(src,'public.hotel_v2_h3_2b_access_snapshot(','hotels_post_114493_private.access_snapshot_114493(');
   src:=replace(src,'public.hotel_v2_admin_d_snapshot(','public.hotel_v2_admin_d_snapshot_114490(');
   src:=replace(src,'public.hotel_v2_h3_2b_prepare_apply(','ce_stay_review.prepare(');
   if r.new_name='preview_room' then
     src:=replace(src,'PERFORM hotels_stage40_property_private.partner_lock_ready(v_partner,v_hotel,v_entity);',
       $body$if v_entity not in ('room_content','room_structure','room') then raise exception 'wrong_room_scope'; end if;$body$);
   elsif r.new_name='save_content' then
     src:=replace(src,'p_idempotency_key uuid)', 'p_idempotency_key uuid, pol ce_stay_review.policy)');
     -- The dispatcher below locks access, the hotel and the exact standing approval.
     src:=replace(src,$body$PERFORM hotels_stage40_property_private.partner_lock_ready((p_reviewed_plan->>'partner_id')::uuid,(p_reviewed_plan->>'hotel_id')::uuid,v_entity);$body$,
       $body$if pol.approval_required is not false or pol.assignment_id is distinct from (p_reviewed_plan->>'assignment_id')::uuid then raise exception 'approval_changed'; end if;$body$);
     src:=replace(src,'hotels_stage40_property_private.prepare_content_apply(','ce_stay_review.prepare(');
     -- Reuse the full property validators, replace only draft creation.
     b:=split_part(src,E'    if v_expected=0 then\n      insert into public.hotel_partner_property_drafts',1);
     e:=split_part(src,'    if v_expected=0 then v_before:=null;',2);
     if b=src or e='' then raise exception 'unexpected_content_writer'; end if;
     src:=b||$body$
       if v_expected<>0 or (v_before->>'exists')::boolean then
         raise exception using errcode='PT409',message='pending_property_review'; end if;
       perform ce_stay_review.publish_property(v_hotel_row,v_entity,v_payload,pol,p_correlation_id);
       v_activity:=public.hotel_v2_h3_2b_record_activity(v_hotel,'property',v_hotel,'update',
         (select jsonb_object_agg(k,to_jsonb(v_hotel_row)->k) from jsonb_object_keys(v_payload) k),
         v_payload||jsonb_build_object('automatic',true,'approval_revision',pol.revision),p_correlation_id,auth.uid());
     else
       if v_entity='room_photos' and exists(
         select 1 from hotels_stage41_media_private.room_photo_proposals
          where room_id=v_id and hotel_id=v_hotel and status='pending_admin_review') then
         raise exception using errcode='PT409',message='pending_room_review'; end if;
       if v_expected=0 then v_before:=null;$body$||e;
     src:=replace(src,$body$update public.hotel_room_types set gallery=v_target->'gallery' where id=v_id;$body$,
       $body$update public.hotel_room_types set gallery=v_target->'gallery' where id=v_id and hotel_id=v_hotel and version=v_expected;
       if not found then raise exception using errcode='PT409',message='room_changed'; end if;$body$);
   elsif r.new_name in ('review_price','publish_price') then
     -- No admin request or decision is accepted from a client. Only the exact
     -- new proposal submitted in this transaction is eligible, never a backlog item.
     src:=replace(src,'perform public.hotel_v2_h2a_require_admin();',
       replace($body$
       if doc->>'action' is distinct from 'accept' or (doc?'items') or not exists(
         select 1 from public.hotel_seven_arches_reviewed_pricing_proposals q
         join ce_stay_review.policy pol on pol.assignment_id=q.assignment_id and pol.hotel_id=q.hotel_id
           and pol.partner_id=q.partner_id and pol.permission_version=q.assignment_version
         where q.id=(doc->>'proposal_id')::uuid and q.initiator_type='partner' and q.actor_id=auth.uid()
           and not pol.approval_required and q.status='pending_admin_review'
           and q.xmin=pg_current_xact_id()::xid and q.created_at>=pol.changed_at)
       then raise exception using errcode='42501',message='direct_price_scope'; end if;
       $body$,'doc',case when r.new_name='review_price' then 'p_request' else 'p_reviewed_plan' end));
     src:=replace(src,$body$'admin',v_actor,'hotels_v2_seven_arches_reviewed_pricing_admin'$body$,
       $body$'partner',v_actor,'ce_hotel_direct_price'$body$);
   end if;
   execute src;
 end loop;
end $install$;

create function ce_stay_review.capability(entity text)
returns text language sql immutable set search_path='' as $$
 select case entity when 'room' then 'create_rooms' when 'room_content' then 'edit_room_content'
  when 'room_photos' then 'edit_room_photos' when 'room_structure' then 'edit_room_structure'
  when 'property_content' then 'edit_property_content' when 'property_photos' then 'edit_property_photos'
  when 'daily_inventory' then 'manage_availability' when 'prices' then 'manage_prices' end;
$$;

create function ce_stay_review.preview(p_draft jsonb,p_revision uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare entity text:=p_draft#>>'{intent,entity}';
begin
 perform ce_stay_review.authority((p_draft->>'partner_id')::uuid,(p_draft->>'hotel_id')::uuid,
   ce_stay_review.capability(entity),p_revision);
 if entity='daily_inventory' then return ce_stay_review.preview_inventory(p_draft); end if;
 return ce_stay_review.preview_room(p_draft);
end $$;

create function ce_stay_review.save(p_reviewed_plan jsonb,p_correlation_id uuid,p_idempotency_key uuid,p_revision uuid)
returns jsonb language plpgsql security definer set search_path='' set "TimeZone"='UTC' set lock_timeout='2s' as $$
declare
 h uuid:=(p_reviewed_plan->>'hotel_id')::uuid; p uuid:=(p_reviewed_plan->>'partner_id')::uuid;
 entity text:=case when p_reviewed_plan->>'contract_version'='hotels_v2_seven_arches_reviewed_pricing_partner_plan_v1'
   then 'prices' else p_reviewed_plan#>>'{operations,0,entity}' end;
 cap text:=ce_stay_review.capability(entity); pol ce_stay_review.policy%rowtype;
 result jsonb; proposal jsonb; preview jsonb; decision jsonb; op uuid;
begin
 if cap is null or p_correlation_id is null or p_idempotency_key is null then raise exception 'invalid_direct_operation'; end if;
 pol:=ce_stay_review.authority(p,h,cap,p_revision);
 if pol.assignment_id is distinct from (p_reviewed_plan->>'assignment_id')::uuid then
   raise exception using errcode='42501',message='direct_assignment_changed';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('hotels-114489:'||h::text,0));
 perform 1 from public.site_settings where id=1 for share;
 perform 1 from public.hotels where id=h and is_published and architecture_version='rooms_v2' for update;
 if not found then raise exception 'direct_property_unavailable'; end if;
 perform hotels_post_114493_private.access_snapshot_114493(p,h,cap);
 if entity='room' then perform hotels_post_114493_private.access_snapshot_114493(p,h,'edit_room_structure'); end if;
 perform hotels_stage40_property_private.assert_ready();
 if entity='prices' then
   proposal:=public.hotel_v2_partner_submit_seven_arches_pricing_proposal_114493(p_reviewed_plan,p_correlation_id,p_idempotency_key);
   op:=(proposal->>'proposal_id')::uuid;
   if (proposal->>'replayed')::boolean then
     if not exists(select 1 from public.hotel_seven_arches_reviewed_pricing_proposals q
         where q.id=op and q.actor_id=auth.uid() and q.assignment_id=pol.assignment_id and q.status='accepted'
           and exists(select 1 from public.hotel_activity_log l where l.source='ce_hotel_direct_price' and l.entity_id=q.id)) then
       raise exception using errcode='PT409',message='existing_price_proposal'; end if;
   else
     preview:=ce_stay_review.review_price(jsonb_build_object(
       'contract_version','hotels_v2_seven_arches_reviewed_pricing_admin_request_v1','hotel_id',h,
       'proposal_id',op,'proposal_version',1,'action','accept','reason','Automatic publication under partner policy '||pol.revision::text));
     decision:=ce_stay_review.publish_price(preview->'reviewed_plan',gen_random_uuid(),gen_random_uuid());
     if decision->>'status' is distinct from 'accepted' or (decision->>'proposal_id')::uuid is distinct from op
       or decision->>'changed' is distinct from 'true' then raise exception 'direct_price_not_applied'; end if;
   end if;
   perform hotels_stage40_property_private.assert_ready();
   return jsonb_build_object('submission',proposal,'published',true,'proposal_id',op,'revision',pol.revision);
 end if;
 if (p_reviewed_plan->>'reviewed_at')::timestamptz < pol.changed_at then
   raise exception using errcode='PT409',message='review_predates_policy'; end if;
 if entity='daily_inventory' then
   result:=ce_stay_review.save_inventory(p_reviewed_plan,p_correlation_id,p_idempotency_key);
   perform hotels_stage40_property_private.assert_ready();
 else
   result:=ce_stay_review.save_content(p_reviewed_plan,p_correlation_id,p_idempotency_key,pol);
 end if;
 if result->>'replayed'='true' and entity in ('property_content','property_photos','room_photos') and not exists(
     select 1 from ce_stay_review.publications where correlation_id=p_correlation_id and revision=pol.revision and actor=auth.uid()) then
   raise exception using errcode='PT409',message='existing_manual_submission'; end if;
 if result->>'replayed'='false' then
    insert into ce_stay_review.publications values(p_correlation_id,pol.revision,auth.uid(),entity,clock_timestamp());
 end if;
 return result;
end $$;

create function public.ce_partner_hotel_direct_preview(p_draft jsonb,p_revision uuid)
returns jsonb language sql security invoker set search_path='' set statement_timeout='25s' set lock_timeout='2s'
return ce_stay_review.preview(p_draft,p_revision);
create function public.ce_partner_hotel_direct_save(p_reviewed_plan jsonb,p_correlation_id uuid,p_idempotency_key uuid,p_revision uuid)
returns jsonb language sql security invoker set search_path='' set statement_timeout='45s' set lock_timeout='2s'
return ce_stay_review.save(p_reviewed_plan,p_correlation_id,p_idempotency_key,p_revision);

revoke all on all functions in schema ce_stay_review from public,anon,authenticated,service_role;
grant execute on function ce_stay_review.control(uuid,uuid,boolean,uuid,bigint),ce_stay_review.preview(jsonb,uuid),ce_stay_review.save(jsonb,uuid,uuid,uuid) to authenticated;
revoke all on function public.ce_partner_hotel_direct_preview(jsonb,uuid),public.ce_partner_hotel_direct_save(jsonb,uuid,uuid,uuid),public.ce_hotel_approval(uuid,uuid,boolean,uuid,bigint) from public,anon,authenticated,service_role;
grant execute on function public.ce_partner_hotel_direct_preview(jsonb,uuid),public.ce_partner_hotel_direct_save(jsonb,uuid,uuid,uuid),public.ce_hotel_approval(uuid,uuid,boolean,uuid,bigint) to authenticated;

do $safety$ begin
 perform hotels_stage40_property_private.assert_ready();
 perform hotels_public_booking_114494_private.require_safety();
end $safety$;
notify pgrst,'reload schema';

