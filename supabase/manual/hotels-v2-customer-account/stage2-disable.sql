-- Fail closed: disable only the new account RPC. Keep permanent bindings.
-- Run only if the corresponding candidate was installed and rollback is approved.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.customer_get_hotel_v2_orders(integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION hotels_v2_customer_account_private.list_orders(integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE USAGE ON SCHEMA hotels_v2_customer_account_private FROM PUBLIC, anon, authenticated, service_role;
COMMIT;
