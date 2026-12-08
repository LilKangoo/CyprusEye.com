BEGIN;
SET LOCAL lock_timeout='3s';
DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_not_exact'; END IF;
 IF to_regprocedure('public.partner_get_hotel_payment_status_stage42(uuid,uuid[])') IS NOT NULL THEN RAISE EXCEPTION 'payment_status_contract_exists'; END IF;
END $guard$;

-- Return only the settlement evidence needed by the paid reservation calendar.
-- Reuse the existing operational-context authorization and exact assignment.
CREATE FUNCTION public.partner_get_hotel_payment_status_stage42(p_partner_id uuid,p_booking_ids uuid[])
RETURNS TABLE(booking_id uuid,paid boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
AS $function$
BEGIN
 IF auth.uid() IS NULL OR p_partner_id IS NULL OR NOT (public.is_current_user_admin() OR public.is_partner_user(p_partner_id)) THEN
  RAISE EXCEPTION USING errcode='42501',message='hotel_payment_status_forbidden';
 END IF;
 IF coalesce(cardinality(p_booking_ids),0) NOT BETWEEN 1 AND 500 THEN
  RAISE EXCEPTION USING errcode='22023',message='hotel_payment_status_invalid_scope';
 END IF;
 RETURN QUERY
 SELECT b.id,
  coalesce(b.status IN('confirmed','completed') AND f.status='accepted' AND f.contact_revealed_at IS NOT NULL
   AND CASE WHEN o.id IS NOT NULL
        THEN o.status='confirmed' AND o.paid_at IS NOT NULL AND o.payment_id IS NOT NULL
        ELSE b.deposit_paid_at IS NOT NULL END,false)
 FROM public.partner_get_hotel_booking_operational_context(p_partner_id,p_booking_ids,NULL,NULL,NULL,500) AS c
 JOIN public.hotel_bookings b ON b.id=c.booking_id
 JOIN public.partner_service_fulfillments f ON f.id=c.fulfillment_id AND f.booking_id=b.id
     AND f.resource_type='hotels' AND f.partner_id=p_partner_id AND f.resource_id=b.hotel_id
 LEFT JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id;
END $function$;

REVOKE ALL ON FUNCTION public.partner_get_hotel_payment_status_stage42(uuid,uuid[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.partner_get_hotel_payment_status_stage42(uuid,uuid[]) TO authenticated;

DO $guard$ BEGIN
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true THEN RAISE EXCEPTION 'catalog_after_change_not_exact'; END IF;
 IF has_function_privilege('anon','public.partner_get_hotel_payment_status_stage42(uuid,uuid[])','EXECUTE')
 OR NOT has_function_privilege('authenticated','public.partner_get_hotel_payment_status_stage42(uuid,uuid[])','EXECUTE') THEN RAISE EXCEPTION 'payment_status_acl'; END IF;
END $guard$;
COMMIT;