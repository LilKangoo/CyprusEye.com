-- Scope: Stage41 reviewed media RPCs only. Preserve every body, grant, historical proof and booking gate.
-- PostgREST applies function-level statement_timeout, independently of the default authenticated 8s.
SET LOCAL lock_timeout='5s';
DO $gate$
BEGIN
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_partner_apply_room_photos_stage41(jsonb,uuid,uuid)'::regprocedure) IS DISTINCT FROM 'd66bb06ca71f045411e0630882d5b136' THEN RAISE EXCEPTION 'stage41_budget_predecessor_mismatch'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_admin_decide_room_photo_proposal_stage41(uuid,bigint,text,text,uuid)'::regprocedure) IS DISTINCT FROM '1cce183006511fa10138c7d368e59b1b' THEN RAISE EXCEPTION 'stage41_budget_predecessor_mismatch'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_partner_preview_room_photos_stage41(jsonb)'::regprocedure) IS DISTINCT FROM '9181eec765daa23938844a667a236ff1' THEN RAISE EXCEPTION 'stage41_budget_predecessor_mismatch'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hotel_v2_partner_apply_property_notice_stage41(jsonb,uuid,uuid)'::regprocedure) IS DISTINCT FROM 'e5694c606690d049b928f7a9bcc6f1e0' THEN RAISE EXCEPTION 'stage41_budget_predecessor_mismatch'; END IF;
END $gate$;
ALTER FUNCTION public.hotel_v2_partner_apply_room_photos_stage41(jsonb,uuid,uuid) SET statement_timeout TO '25s';
ALTER FUNCTION public.hotel_v2_partner_apply_room_photos_stage41(jsonb,uuid,uuid) SET lock_timeout TO '2s';
ALTER FUNCTION public.hotel_v2_admin_decide_room_photo_proposal_stage41(uuid,bigint,text,text,uuid) SET statement_timeout TO '25s';
ALTER FUNCTION public.hotel_v2_admin_decide_room_photo_proposal_stage41(uuid,bigint,text,text,uuid) SET lock_timeout TO '2s';
ALTER FUNCTION public.hotel_v2_partner_preview_room_photos_stage41(jsonb) SET statement_timeout TO '15s';
ALTER FUNCTION public.hotel_v2_partner_preview_room_photos_stage41(jsonb) SET lock_timeout TO '2s';
ALTER FUNCTION public.hotel_v2_partner_apply_property_notice_stage41(jsonb,uuid,uuid) SET statement_timeout TO '25s';
ALTER FUNCTION public.hotel_v2_partner_apply_property_notice_stage41(jsonb,uuid,uuid) SET lock_timeout TO '2s';
NOTIFY pgrst,'reload schema';
NOTIFY pgrst,'reload config';