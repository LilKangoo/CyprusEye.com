-- Isolated fixture only. No network transport, no stdout of booking payloads.
CREATE TABLE public.pr191_mail_sink(booking_id uuid NOT NULL, event_key text NOT NULL, correct_recipient boolean NOT NULL);
CREATE FUNCTION public.enqueue_admin_notification(text,text,text,text,jsonb,text) RETURNS void
LANGUAGE sql AS $$
 INSERT INTO public.pr191_mail_sink
 SELECT $3::uuid,$6,coalesce($5#>>'{record,customer_email}'='nonexistent@example.invalid',false)
 WHERE $1='hotels' AND $2='customer_received' AND $4='hotel_bookings'
 AND $5->>'record_id'=$3 AND $6='hotels_customer_received:'||$3;
$$;
