-- READ ONLY. Compare all eight currently deployed functions before any write.
WITH expected(name,args,definition_md5) AS (VALUES
('customer_get_hotel_bookings','p_limit integer','26e15f5b21ad4949a9801c071296dd79'),
('customer_get_hotel_v2_orders','p_booking_ids uuid[]','f962635bd8ec92598ba7300e85de3bf9'),
('hotel_v2_public_auto_status_stage42','p_order_id uuid, p_lookup_token text','ba11659a1b682e0c4b192797a3ea5d38'),
('hotel_v2_public_begin_auto_booking_stage42','p_quote_id uuid, p_lookup_token text, p_customer jsonb','1de9911ddc3d88aa23ed2f17c63e8dcb'),
('hotel_v2_public_begin_booking_114494','p_quote_id uuid, p_lookup_token text, p_customer jsonb','0313d0234fc1bc99e1ed8b7aa10d1f0b'),
('hotel_v2_public_begin_paid_booking_v1','p_quote_id uuid, p_lookup_token text, p_customer jsonb','1d25f576edf6a47c2f51cba2d9d1e38c'),
('hotel_v2_public_begin_request_114497','p_quote_id uuid, p_lookup_token text, p_customer jsonb','df43b359174978461f3e6b29f98e5262'),
('hotel_v2_public_booking_status_114494','p_order_id uuid, p_lookup_token text','4a4dc74d65b690957c42a54b580d8814')
), actual AS (
 SELECT p.proname AS name,pg_get_function_identity_arguments(p.oid) AS args,
 md5(pg_get_functiondef(p.oid)) AS definition_md5
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public'
)
SELECT e.name,e.args,a.definition_md5 IS NOT DISTINCT FROM e.definition_md5 AS source_matches
FROM expected e LEFT JOIN actual a USING(name,args) ORDER BY e.name;
SELECT to_regnamespace('hotels_v2_customer_account_private') IS NULL AS account_schema_absent,
to_regprocedure('hotels_public_booking_114494_private.require_guest_transaction_window(uuid,text,boolean)') IS NULL AS guest_guard_absent,
count(*) AS v2_orders,
count(*) FILTER(WHERE o.status='payment_pending') AS active_payment_orders,
count(*) FILTER(WHERE b.id IS NULL OR q.id IS NULL) AS broken_links
FROM hotels_public_booking_114494_private.orders o
LEFT JOIN public.hotel_bookings b ON b.id=o.booking_id
LEFT JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id;
-- Abort installation if any hash changed, either candidate already exists,
-- payment is pending, or a booking/quote join is broken. Require verified
-- production Auth email-confirmation settings and an actual browser test.
