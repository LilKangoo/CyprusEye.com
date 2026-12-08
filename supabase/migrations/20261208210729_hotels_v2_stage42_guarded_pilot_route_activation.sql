BEGIN;
SET LOCAL lock_timeout='3s';
-- Release only the existing 7 Kamares routes. No global legacy flag change.
-- No calendar or Stripe account is created, no coverage approved, no order issued.
DO $release$
DECLARE req jsonb; before_options jsonb; after_options jsonb; ctx jsonb;
BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR public.hotel_v2_public_request_capability_114497()->'can_submit' IS DISTINCT FROM 'true'::jsonb
 OR (SELECT enabled FROM hotels_calendar_direct_114496_private.pilot_gate) IS DISTINCT FROM true
 OR NOT EXISTS(SELECT 1 FROM public.hotels h CROSS JOIN public.site_settings s
  WHERE h.id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid
   AND h.architecture_version='rooms_v2' AND h.is_published IS TRUE AND s.id=1
   AND s.hotel_external_sync_enabled AND s.hotel_stripe_connect_enabled
   AND hotel_stripe_connect_private.authorization_state(h.owner_partner_id)->'enabled'='true'::jsonb)
 OR EXISTS(SELECT 1 FROM public.hotel_calendar_source_configs
  WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca' AND source_type<>'manual' AND is_enabled)
 OR EXISTS(SELECT 1 FROM hotel_stripe_connect_private.accounts WHERE status='CONNECTED' AND NOT revoked)
 THEN RAISE EXCEPTION 'stage42_activation_precheck'; END IF;
 SELECT q.request INTO STRICT req FROM hotels_public_booking_114494_private.quotes q
 JOIN hotels_public_booking_114494_private.orders o ON o.id=q.id WHERE o.mode='A' ORDER BY o.id LIMIT 1;
 before_options:=public.hotel_v2_public_paid_options_v1(req);
 UPDATE hotels_stage42_auto_private.gate SET enabled=true WHERE singleton AND NOT enabled;
 IF NOT FOUND THEN RAISE EXCEPTION 'auto_gate_unexpected'; END IF;
 UPDATE hotels_paid_release_v1_private.gate SET enabled=true WHERE singleton AND NOT enabled;
 IF NOT FOUND THEN RAISE EXCEPTION 'paid_gate_unexpected'; END IF;
 after_options:=public.hotel_v2_public_paid_options_v1(req);
 ctx:=public.hotel_v2_public_request_context_114497();
 IF before_options IS DISTINCT FROM after_options
 OR after_options->>'route' IS DISTINCT FROM 'request'
 OR after_options->'can_submit' IS DISTINCT FROM 'true'::jsonb
 OR after_options#>'{quote,calendar_ready}' IS DISTINCT FROM 'false'::jsonb
 OR ctx->'paid_enabled' IS DISTINCT FROM 'true'::jsonb
 OR ctx->'auto_enabled' IS DISTINCT FROM 'true'::jsonb
 OR ctx->'can_submit' IS DISTINCT FROM 'true'::jsonb
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 THEN RAISE EXCEPTION 'stage42_activation_changed_a_or_legacy'; END IF;
END $release$;
COMMIT;