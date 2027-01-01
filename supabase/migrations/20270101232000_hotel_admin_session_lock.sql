-- require_admin() verifies the live session and takes a FOR SHARE lock.
-- PostgREST executes STABLE RPCs in read-only transactions, which reject this lock.
alter function public.ce_admin_can_remove_stay(uuid) volatile;
alter function public.ce_admin_removed_stays(uuid[]) volatile;
do $verify$ begin
 perform hotels_public_booking_114494_private.require_safety();
 if hotels_post_114493_private.catalog_epoch_is_exact_114493() is distinct from true then raise exception 'hotel_schema_changed';end if;
end $verify$;
notify pgrst,'reload schema';
