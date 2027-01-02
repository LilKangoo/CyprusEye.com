-- Property photo review runs the same readiness checks as a room photo review.
-- Give that preview the room preview's budget. Do not extend lock waits.
set local statement_timeout='55s';
alter function public.hotel_v2_partner_preview_content_plan_stage40(jsonb)
 set statement_timeout='15s';
alter function public.hotel_v2_partner_preview_content_plan_stage40(jsonb)
 set lock_timeout='2s';
do $safety$ begin
 perform hotels_stage40_property_private.assert_ready();
 perform hotels_public_booking_114494_private.require_safety();
end $safety$;
notify pgrst,'reload schema';
