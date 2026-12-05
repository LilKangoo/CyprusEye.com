-- Disposable synthetic fixture only; not a migration or production RLS certificate.
BEGIN;
CREATE ROLE stage12_authenticator LOGIN NOINHERIT;
GRANT anon,authenticated,service_role TO stage12_authenticator;
GRANT USAGE ON SCHEMA public,auth TO anon,authenticated,service_role;
-- The old fixture read legacy single-claim GUCs. Match actual PostgREST v12+ JSON claims.
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $f$
 SELECT nullif(coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub',nullif(current_setting('request.jwt.claim.sub',true),'')),'')::uuid
$f$;
CREATE OR REPLACE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $f$
 SELECT coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role',nullif(current_setting('request.jwt.claim.role',true),''))
$f$;
GRANT EXECUTE ON FUNCTION auth.uid(),auth.role() TO anon,authenticated,service_role;
-- Fixture-only helper; no user or public role can switch fake commercial mode.
CREATE FUNCTION public.fixture_stage12_set_mode(p_mode text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR p_mode NOT IN('A','B','C') THEN RAISE EXCEPTION USING errcode='42501',message='fixture_mode_denied'; END IF;
 UPDATE hotels_public_booking_114494_private.fixture_control SET mode=p_mode;
END $f$;
CREATE FUNCTION public.fixture_stage12_mark_mail(p_order_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION USING errcode='42501',message='fixture_mail_denied'; END IF;
 UPDATE public.admin_notification_jobs SET status='processing' WHERE category='hotels' AND event='hotel_request_decision' AND record_id=p_order_id::text AND status='pending';
 IF NOT FOUND THEN RAISE EXCEPTION 'fixture_mail_missing'; END IF;
END $f$;
-- All fixture helpers and tables are private. Actual product grants were installed by candidate SQL.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.fixture_stage12_set_mode(text),public.fixture_stage12_mark_mail(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.fixture_stage12_set_mode(text),public.fixture_stage12_mark_mail(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.hotel_v2_public_booking_status_114494(uuid,text),public.hotel_v2_service_finish_payment_job_114494(uuid,uuid,boolean,text,text),public.hotel_v2_service_finalize_payment_114494(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_booking_status_114494(uuid,text) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_finish_payment_job_114494(uuid,uuid,boolean,text,text),public.hotel_v2_service_finalize_payment_114494(jsonb) TO service_role;
-- Only disposable fixture can have these gates enabled. Never execute in a real project.
DO $f$ BEGIN
 IF EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders) OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RAISE EXCEPTION 'STAGE12_NOT_EMPTY'; END IF;
END $f$;
UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true;
UPDATE hotels_paid_release_v1_private.gate SET enabled=true;
UPDATE hotels_cancel_v1_private.gate SET enabled=true;
UPDATE hotels_public_booking_114494_private.fixture_control SET mode='B';
COMMIT;
\echo STAGE12_SYNTHETIC_ROLE_GATE_SETUP=PASS
