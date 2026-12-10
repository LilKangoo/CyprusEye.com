-- Fail closed: disable only V2 customer list and payment projection.
-- Keep permanent bindings and V2 exclusion from legacy/direct customer reads.
-- Run only if the corresponding candidate was installed and rollback is approved.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.customer_list_hotel_v2_orders(integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.customer_get_hotel_v2_orders(uuid[]) FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION hotels_v2_customer_account_private.list_orders(integer) FROM PUBLIC, anon, authenticated, service_role;
-- Do not revoke schema usage or legacy policy helper: non-V2 customer SELECT must remain functional.
COMMIT;
