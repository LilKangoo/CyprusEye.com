set local statement_timeout='55s';
-- PostgreSQL can assign a subtransaction ID to a newly inserted proposal.
-- Require a private receipt for the exact non-replayed submission instead.
create table ce_stay_review.price_submission (
 proposal_id uuid primary key, xid bigint not null, revision uuid not null, actor uuid not null
);
alter table ce_stay_review.price_submission enable row level security;
revoke all on ce_stay_review.price_submission from public,anon,authenticated,service_role;
do $fix$
declare f regprocedure; src text;
begin
 foreach f in array array['ce_stay_review.review_price(jsonb)'::regprocedure,'ce_stay_review.publish_price(jsonb,uuid,uuid)'::regprocedure] loop
   src:=pg_get_functiondef(f);
   if position('q.xmin=pg_current_xact_id()::xid' in src)=0 then raise exception 'price predicate missing'; end if;
   execute replace(src,'q.xmin=pg_current_xact_id()::xid',
     'exists (select 1 from ce_stay_review.price_submission s where s.proposal_id=q.id and s.xid=txid_current() and s.revision=pol.revision and s.actor=auth.uid())');
 end loop;
 src:=pg_get_functiondef('ce_stay_review.save'::regproc);
 if position('preview:=ce_stay_review.review_price(' in src)=0 then raise exception 'dispatcher mismatch'; end if;
 execute replace(src,'preview:=ce_stay_review.review_price(',
 $body$if proposal->>'replayed' is distinct from 'false' or proposal->>'status' is distinct from 'pending_admin_review' then raise exception 'price_proposal_expected'; end if;
     insert into ce_stay_review.price_submission values(op,txid_current(),pol.revision,auth.uid());
     preview:=ce_stay_review.review_price($body$);
end $fix$;
-- Keep original actor identity throughout. Bind each publication to the admin
-- grant, the original partner, and the unchanged immutable property receipt.
do $fix$
declare src text;
begin
 select pg_get_functiondef(oid) into strict src from pg_proc where oid='hotels_stage40_property_private.assert_history'::regproc
   and md5(prosrc)='b2f380778c319df6848c32b23da46b9d';
 execute replace(src,$old$AND a.actor_type='admin'
      AND a.source='hotels_v2_admin_b_property_control'$old$,
 $new$AND ((a.actor_type='admin' AND a.source='hotels_v2_admin_b_property_control')
        OR (a.actor_type='partner' AND a.source='ce_partner_property_publication'
          AND EXISTS (
           SELECT 1 FROM ce_stay_review.publications pub
           JOIN public.hotel_activity_log grant_log ON grant_log.correlation_id=pub.revision
            AND grant_log.hotel_id=a.hotel_id AND grant_log.actor_type='admin'
            AND grant_log.source='ce_hotel_admin_approval'
            AND grant_log.after_state->>'approval_required'='false'
           WHERE pub.correlation_id=a.correlation_id AND pub.actor=a.actor_id
             AND pub.revision::text=a.after_state->>'approval_revision'
             AND pub.entity IN ('property_content','property_photos')
          )))$new$);
end $fix$;
create or replace function ce_stay_review.publish_property(h public.hotels,entity text,payload jsonb,pol ce_stay_review.policy,corr uuid)
returns void language plpgsql security definer set search_path='' as $fn$
declare
 target public.hotels%rowtype; actual public.hotels%rowtype; audit uuid:=gen_random_uuid();
 evidence jsonb:=jsonb_build_object('automatic',true,'approval_revision',pol.revision,'partner_actor',auth.uid(),'partner_correlation',corr);
begin
 if pol.hotel_id is distinct from h.id or pol.approval_required is not false
   or exists(select 1 from public.hotel_partner_property_drafts where hotel_id=h.id and status='pending_admin_review') then
   raise exception using errcode='PT409',message='pending_property_review';
 end if;
 insert into hotels_published_architecture_private.context(transaction_id,backend_pid,request_id,actor_id,before_hotel,operation,payload)
 values(txid_current(),pg_backend_pid(),audit,auth.uid(),to_jsonb(h),'property',payload);
 insert into ce_stay_review.publications values(audit,pol.revision,auth.uid(),entity,clock_timestamp());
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
   jsonb_build_object('property',to_jsonb(actual))||evidence,'partner',auth.uid(),'ce_partner_property_publication',audit);
 insert into hotels_published_architecture_private.property_history(id,hotel_id,actor_id,created_at,before_hotel,after_hotel)
   values(audit,h.id,auth.uid(),clock_timestamp(),to_jsonb(h),to_jsonb(actual));
 delete from hotels_published_architecture_private.context where transaction_id=txid_current()
   and backend_pid=pg_backend_pid() and request_id=audit;
 if not found then raise exception 'property_context_cleanup'; end if;
end $fn$;

do $safety$ begin
 perform hotels_stage40_property_private.assert_ready();
 perform hotels_public_booking_114494_private.require_safety();
end $safety$;
notify pgrst,'reload schema';
