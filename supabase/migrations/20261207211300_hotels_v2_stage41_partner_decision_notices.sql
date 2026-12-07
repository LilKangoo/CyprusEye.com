-- Stage41: partner decision notifications, independent email/push receipts.
-- Deploy compatible worker/sender before enabling this migration.
SET LOCAL lock_timeout='5s';
SELECT hotels_stage40_property_private.assert_ready();
CREATE TABLE hotels_stage41_media_private.decision_notices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK(kind IN ('property','room_photos')),
 proposal_id uuid NOT NULL,
 proposal_version bigint NOT NULL CHECK(proposal_version>0),
 hotel_id uuid NOT NULL,
 partner_id uuid NOT NULL,
 assignment_id uuid NOT NULL,
 decision text NOT NULL CHECK(decision IN ('accepted','rejected')),
 channel text NOT NULL CHECK(channel IN ('email','push')),
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','unconfigured','review_required','obsolete')),
 attempt_id uuid,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 completed_at timestamptz,
 UNIQUE(kind,proposal_id,proposal_version,channel)
);
ALTER TABLE hotels_stage41_media_private.decision_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_stage41_media_private.decision_notices FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION hotels_stage41_media_private.enqueue_decision_notice(p_kind text,p_proposal uuid,p_version bigint,p_hotel uuid,p_partner uuid,p_assignment uuid,p_decision text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE ch text; nid uuid;
BEGIN
 IF p_hotel IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR p_kind NOT IN ('property','room_photos') OR p_decision NOT IN ('accepted','rejected') THEN RAISE EXCEPTION 'stage41_decision_notice_scope'; END IF;
 FOREACH ch IN ARRAY ARRAY['email','push'] LOOP
  INSERT INTO hotels_stage41_media_private.decision_notices(kind,proposal_id,proposal_version,hotel_id,partner_id,assignment_id,decision,channel)
   VALUES(p_kind,p_proposal,p_version,p_hotel,p_partner,p_assignment,p_decision,ch)
   ON CONFLICT(kind,proposal_id,proposal_version,channel) DO NOTHING RETURNING id INTO nid;
  IF nid IS NOT NULL THEN
   PERFORM public.enqueue_admin_notification('hotels','hotel_change_decision_stage41',nid::text,'hotel_change_decision_stage41',
    jsonb_build_object('category','hotels','event','hotel_change_decision_stage41','table','hotel_change_decision_stage41','record_id',nid::text),
    'hotel-change-decision-stage41:'||nid::text);
  END IF;
  nid:=NULL;
 END LOOP;
END $fn$;
REVOKE ALL ON FUNCTION hotels_stage41_media_private.enqueue_decision_notice(text,uuid,bigint,uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;

-- The private room proposal table is outside the frozen historical relation contract.
CREATE FUNCTION hotels_stage41_media_private.enqueue_room_decision_notice()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF OLD.status='pending_admin_review' AND NEW.status IN ('accepted','rejected') THEN
  PERFORM hotels_stage41_media_private.enqueue_decision_notice('room_photos',NEW.id,1,NEW.hotel_id,NEW.partner_id,NEW.assignment_id,NEW.status);
 END IF;
 RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION hotels_stage41_media_private.enqueue_room_decision_notice() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER stage41_room_decision_notice AFTER UPDATE OF status ON hotels_stage41_media_private.room_photo_proposals FOR EACH ROW EXECUTE FUNCTION hotels_stage41_media_private.enqueue_room_decision_notice();

-- Do not add a trigger to the sealed public property drafts relation. Delegate the
-- exact reviewed mutation to its certified predecessor and enqueue in the same transaction.
CREATE FUNCTION public.hotel_v2_admin_apply_partner_property_proposal_plan_stage41(p_reviewed_plan jsonb,p_correlation_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET statement_timeout='25s' SET lock_timeout='2s' AS $fn$
DECLARE v jsonb; d public.hotel_partner_property_drafts%rowtype;
BEGIN
 PERFORM public.hotel_v2_h2a_require_admin();
 IF p_reviewed_plan->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' THEN RAISE EXCEPTION USING errcode='42501',message='stage41_property_decision_scope'; END IF;
 v:=public.hotel_v2_admin_apply_partner_property_proposal_plan_114489(p_reviewed_plan,p_correlation_id);
 IF v->>'replayed'='true' THEN RETURN v; END IF;
 SELECT * INTO STRICT d FROM public.hotel_partner_property_drafts WHERE id=(v->>'proposal_id')::uuid;
 IF d.hotel_id IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid OR d.status NOT IN ('accepted','rejected') OR d.status IS DISTINCT FROM v->>'status' THEN RAISE EXCEPTION 'stage41_property_decision_receipt_invalid'; END IF;
 PERFORM hotels_stage41_media_private.enqueue_decision_notice('property',d.id,d.version,d.hotel_id,d.partner_id,d.assignment_id,d.status);
 PERFORM hotels_stage40_property_private.assert_ready();
 RETURN v;
END $fn$;
REVOKE ALL ON FUNCTION public.hotel_v2_admin_apply_partner_property_proposal_plan_stage41(jsonb,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_admin_apply_partner_property_proposal_plan_stage41(jsonb,uuid) TO authenticated;

CREATE FUNCTION public.hotel_v2_service_claim_decision_notice_stage41(p_notice_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE n hotels_stage41_media_private.decision_notices%rowtype;
BEGIN
 SELECT * INTO n FROM hotels_stage41_media_private.decision_notices WHERE id=p_notice_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('state','missing'); END IF;
 IF n.status<>'queued' THEN RETURN jsonb_build_object('state',CASE WHEN n.status='sending' THEN 'review_required' ELSE n.status END); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.partner_resources a JOIN public.partners p ON p.id=a.partner_id
 WHERE a.id=n.assignment_id AND a.partner_id=n.partner_id AND a.resource_type='hotels' AND a.resource_id=n.hotel_id
 AND p.status='active' AND p.can_manage_hotels) THEN
  UPDATE hotels_stage41_media_private.decision_notices SET status='obsolete',completed_at=clock_timestamp() WHERE id=n.id;
  RETURN jsonb_build_object('state','obsolete');
 END IF;
 UPDATE hotels_stage41_media_private.decision_notices SET status='sending',attempt_id=gen_random_uuid() WHERE id=n.id RETURNING * INTO n;
 RETURN jsonb_build_object('state','claimed','id',n.id,'attempt_id',n.attempt_id,'channel',n.channel,'kind',n.kind,'hotel_id',n.hotel_id,'proposal_id',n.proposal_id,'partner_id',n.partner_id,'decision',n.decision);
END $fn$;
CREATE FUNCTION public.hotel_v2_service_finish_decision_notice_stage41(p_notice_id uuid,p_attempt_id uuid,p_status text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF p_status IS NULL OR p_status NOT IN ('sent','unconfigured','review_required') THEN RAISE EXCEPTION USING errcode='22023',message='stage41_decision_notice_invalid_status'; END IF;
 UPDATE hotels_stage41_media_private.decision_notices SET status=p_status,completed_at=clock_timestamp()
 WHERE id=p_notice_id AND attempt_id=p_attempt_id AND status='sending';
 RETURN FOUND;
END $fn$;
REVOKE ALL ON FUNCTION public.hotel_v2_service_claim_decision_notice_stage41(uuid),public.hotel_v2_service_finish_decision_notice_stage41(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_claim_decision_notice_stage41(uuid),public.hotel_v2_service_finish_decision_notice_stage41(uuid,uuid,text) TO service_role;
SELECT hotels_stage40_property_private.assert_ready();
NOTIFY pgrst,'reload schema';
