\set ON_ERROR_STOP on
-- SYNTHETIC-only. Same order races use exact 114494 confirm_core and new decline.
BEGIN;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN payment_id text;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN session_id text;
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN transfer_id text;
DO $seed$
DECLARE
 oid constant uuid:='99999999-9999-4999-8999-999999999991';
 bid constant uuid:='99999999-9999-4999-8999-999999999992';
 req jsonb;
BEGIN
 req:=jsonb_build_object('hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
   'arrival_date','2027-07-10','departure_date','2027-07-12','adults',2,
   'child_ages','[]'::jsonb,'room_type_id','11111111-1111-4111-8111-111111111111',
   'selected_extra_ids','[]'::jsonb);
 INSERT INTO hotels_public_booking_114494_private.quotes(id,request,authority,token)
 VALUES(oid,req,hotels_public_booking_114494_private.quote_core(req),repeat('a',64));
 INSERT INTO hotels_public_booking_114494_private.orders(id,booking_id,mode,status,actor_id)
 VALUES(oid,bid,'A','request_pending','30000000-0000-4000-8000-000000000001');
 INSERT INTO public.hotel_bookings(id,hotel_id,arrival_date,departure_date,customer_name,customer_email,total_price,status)
 VALUES(bid,'9b6d99a0-923a-4fbc-be54-c066e856e6ca','2027-07-10','2027-07-12',
 'Synthetic Guest','guest@example.invalid',200,'pending');
 INSERT INTO hotels_public_booking_114497_private.request_orders(order_id) VALUES(oid);
 INSERT INTO public.partner_service_fulfillments(id,partner_id,resource_type,resource_id,booking_id,status)
 VALUES('99999999-9999-4999-8999-999999999993','40000000-0000-4000-8000-000000000001',
 'hotels','9b6d99a0-923a-4fbc-be54-c066e856e6ca',bid,'pending_acceptance');
END $seed$;
COMMIT;
