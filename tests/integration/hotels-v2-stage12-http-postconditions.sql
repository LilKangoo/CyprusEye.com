-- Postcondition verification after genuine HTTP tests; synthetic DB only.
DO $f$
BEGIN
 IF (SELECT count(*) FROM hotels_public_booking_114494_private.orders WHERE mode='A' AND status='confirmed')<>1
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.orders WHERE mode='B' AND status='cancelled')<>1
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.orders WHERE mode='C' AND status='confirmed')<>1
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_jobs WHERE kind='checkout' AND status='succeeded')<>2
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE kind IN('refund','reversal'))
 OR (SELECT count(*) FROM hotels_public_booking_114494_private.payment_events)<>3
 OR to_regnamespace('hotels_cancel_followup_v1_private') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'hotel_v2_admin_%cancel_followup_v1')
 OR (SELECT count(*) FROM hotels_public_booking_114497_private.decision_delivery WHERE state='sent')<>1
 OR EXISTS(SELECT 1 FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations a ON a.id=c.booking_allocation_id JOIN public.hotel_bookings b ON b.id=a.booking_id WHERE b.status='cancelled' AND c.status='active')
 THEN RAISE EXCEPTION 'STAGE12_POSTCONDITIONS'; END IF;
END $f$;
\echo STAGE12_DATABASE_POSTCONDITIONS=PASS
