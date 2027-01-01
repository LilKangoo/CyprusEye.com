-- Preserve existing receipts and hand off only committed online bookings.
SET LOCAL lock_timeout='2s';
DO $patch$
DECLARE item record; src text;
BEGIN
 FOR item IN SELECT * FROM (VALUES
 ('hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)','5e846cf24385736cfe5bb01ab0f75303'),
 ('hotels_stage42_auto_private.begin_b(uuid,text,jsonb)','e231392c8e766c55915783ba3f8096d7')
 ) f(signature,expected) LOOP
   src:=pg_get_functiondef(item.signature::regprocedure);
   IF md5(src)<>item.expected THEN RAISE EXCEPTION 'Review changed booking function %',item.signature; END IF;
   src:=replace(src,$a$k NOT IN('name','email','lang'$a$,$a$k NOT IN('name','email','phone','lang'$a$);
   src:=replace(src,' customer_hash:=',$a$ IF p_customer?'phone' AND (jsonb_typeof(p_customer->'phone') IS DISTINCT FROM 'string'
   OR p_customer->>'phone' !~ '^[+]?[0-9]{7,15}$' OR p_customer->>'phone' !~ '[1-9]') THEN
   RAISE EXCEPTION 'hotels_invalid_phone';
 END IF;
 customer_hash:=$a$);
   src:=replace(src,'customer_name,customer_email,arrival_date','customer_name,customer_email,customer_phone,arrival_date');
   src:=replace(src,$a$p_customer->>'email',(a->>'arrival_date')$a$,$a$p_customer->>'email',p_customer->>'phone',(a->>'arrival_date')$a$);
   IF position('customer_phone' in src)=0 OR position('hotels_invalid_phone' in src)=0 THEN RAISE EXCEPTION 'Incomplete booking patch'; END IF;
   EXECUTE src;
 END LOOP;
END $patch$;
-- Scope the timeout to revalidation and hold creation, not the database role.
ALTER FUNCTION public.hotel_v2_public_create_paid_quote_v1(jsonb) SET statement_timeout='15s';
ALTER FUNCTION public.hotel_v2_public_begin_paid_booking_v1(uuid,text,jsonb) SET statement_timeout='15s';

CREATE TABLE hotels_public_booking_114494_private.checkout_wakes(
 job_id uuid PRIMARY KEY REFERENCES hotels_public_booking_114494_private.payment_jobs(id) ON DELETE CASCADE,
 keyhash bytea NOT NULL, expires_at timestamptz NOT NULL
);
ALTER TABLE hotels_public_booking_114494_private.checkout_wakes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hotels_public_booking_114494_private.checkout_wakes FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.ce_consume_checkout_wake(p_job uuid,p_proof text) RETURNS boolean
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 WITH valid AS (
 DELETE FROM hotels_public_booking_114494_private.checkout_wakes w
 USING hotels_public_booking_114494_private.payment_jobs j, hotels_public_booking_114494_private.orders o
 WHERE w.job_id=p_job AND w.expires_at>clock_timestamp() AND p_proof~'^[a-f0-9]{64}$'
 AND w.keyhash=extensions.digest(p_proof,'sha256')
 AND j.id=w.job_id AND j.status='pending' AND j.attempts=0 AND j.kind='checkout'
 AND o.id=j.order_id AND o.mode IN ('B','C') AND o.status='payment_pending' AND o.session_id IS NULL
 RETURNING 1)
 SELECT EXISTS (SELECT FROM valid)
$fn$;
REVOKE ALL ON FUNCTION public.ce_consume_checkout_wake(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ce_consume_checkout_wake(uuid,text) TO service_role;

CREATE FUNCTION hotels_public_booking_114494_private.wake_checkout() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE proof text;
BEGIN
 IF NOT EXISTS(SELECT FROM hotels_public_booking_114494_private.orders o
   JOIN hotels_paid_release_v1_private.quotes q ON q.quote_id=o.id
   WHERE o.id=NEW.order_id AND o.mode IN ('B','C') AND o.status='payment_pending' AND o.session_id IS NULL)
 THEN RETURN NEW; END IF;
 DELETE FROM hotels_public_booking_114494_private.checkout_wakes WHERE expires_at<=clock_timestamp();
 proof:=encode(extensions.gen_random_bytes(32),'hex');
 INSERT INTO hotels_public_booking_114494_private.checkout_wakes VALUES
   (NEW.id,extensions.digest(proof,'sha256'),clock_timestamp()+interval '90 seconds');
 -- pg_net only starts after COMMIT. Never include contact, dates, session or payment data.
 PERFORM net.http_post(url:='https://daoohnbnnowmmcizgvrq.supabase.co/functions/v1/hotels-checkout-wake',
   body:=jsonb_build_object('job_id',NEW.id,'proof',proof),headers:='{"Content-Type":"application/json"}'::jsonb,
   timeout_milliseconds:=27000);
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN
 RAISE WARNING 'checkout_wake_deferred';
 RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION hotels_public_booking_114494_private.wake_checkout() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER ce_wake_checkout AFTER INSERT ON hotels_public_booking_114494_private.payment_jobs
 FOR EACH ROW WHEN(NEW.kind='checkout' AND NEW.status='pending' AND NEW.attempts=0)
 EXECUTE FUNCTION hotels_public_booking_114494_private.wake_checkout();
NOTIFY pgrst,'reload schema';
