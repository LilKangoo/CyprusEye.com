-- PostgREST sets the transaction timeout from the public RPC signature.
-- Match the existing property-photo and room-review budgets. Do not change
-- the limit for any role, inventory operations, or the two-second lock guard.
ALTER FUNCTION public.ce_admin_save_room_album(uuid,uuid,bigint,jsonb,jsonb)
  SET statement_timeout = '25s';
NOTIFY pgrst, 'reload schema';

