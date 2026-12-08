BEGIN;
SET LOCAL lock_timeout='3s';
DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR to_regprocedure('public.hotel_v2_service_due_stripe_readiness_stage42()') IS NOT NULL
 THEN RAISE EXCEPTION 'hotel_stripe_readiness_scope_precheck'; END IF;
END $guard$;

-- Only the existing pilot owner's live connected account can be scheduled.
-- No browser input, no arbitrary account enumeration, no payment writes.
CREATE FUNCTION public.hotel_v2_service_due_stripe_readiness_stage42()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $function$
DECLARE result jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_service();
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false THEN RETURN NULL; END IF;
 SELECT jsonb_build_object('partner_id',a.partner_id,'account_id',a.account_id,'revision',a.revision)
 INTO result
 FROM public.hotels h
 JOIN hotel_stripe_connect_private.accounts a ON a.partner_id=h.owner_partner_id
 WHERE h.id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
 AND h.owner_partner_id='0a321bfe-da6b-43f6-8e0b-7c68546a8b18'::uuid
 AND h.architecture_version='rooms_v2' AND h.is_published IS TRUE
 AND a.live_mode IS TRUE AND a.status='CONNECTED' AND NOT a.revoked
 AND hotel_stripe_connect_private.authorization_state(a.partner_id)->'enabled'='true'::jsonb
 AND EXISTS(SELECT 1 FROM public.site_settings s WHERE s.id=1 AND s.hotel_stripe_connect_enabled)
 AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.account_readiness v
  WHERE v.partner_id=a.partner_id AND v.account_id=a.account_id AND v.account_revision=a.revision
  AND v.verified_at<=clock_timestamp() AND v.expires_at>clock_timestamp()+interval '5 minutes');
 RETURN result;
END $function$;

REVOKE ALL ON FUNCTION public.hotel_v2_service_due_stripe_readiness_stage42() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_service_due_stripe_readiness_stage42() TO service_role;
DO $guard$ BEGIN
 IF has_function_privilege('anon','public.hotel_v2_service_due_stripe_readiness_stage42()','EXECUTE')
 OR has_function_privilege('authenticated','public.hotel_v2_service_due_stripe_readiness_stage42()','EXECUTE')
 OR NOT has_function_privilege('service_role','public.hotel_v2_service_due_stripe_readiness_stage42()','EXECUTE')
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 THEN RAISE EXCEPTION 'hotel_stripe_readiness_scope_postcheck'; END IF;
END $guard$;
COMMIT;