#!/usr/bin/env bash
set -euo pipefail
[ "${HOTELS_V2_CUSTOMER_ACCOUNT_SYNTHETIC_ONLY:-}" = YES ] || exit 2
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CANDIDATE="$ROOT/supabase/manual/hotels-v2-customer-account/stage2-candidate.sql"
CTR="hotels-v2-customer-account-${GITHUB_RUN_ID:-local}-$$"
started=false
cleanup(){ if [ "$started" = true ]; then docker rm -f "$CTR" >/dev/null 2>&1 || true; fi; }
trap cleanup EXIT
docker pull postgres:17.6-alpine >/dev/null
docker run -d --name "$CTR" --network none --read-only \
 --security-opt no-new-privileges \
 --tmpfs /var/lib/postgresql/data:rw,nosuid,nodev,size=268435456 \
 --tmpfs /var/run/postgresql:rw,nosuid,nodev,size=16777216 \
 --tmpfs /tmp:rw,nosuid,nodev,size=67108864 \
 -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17.6-alpine >/dev/null
started=true
ready=false
for attempt in $(seq 1 45); do
  if docker exec "$CTR" pg_isready -q -U postgres -d postgres; then ready=true; break; fi
  sleep 1
done
[ "$ready" = true ] || exit 2
sql(){ docker exec -i -u postgres "$CTR" psql -X -v ON_ERROR_STOP=1 -P pager=off -U postgres -d postgres; }

# Deliberately minimal, synthetic schema based on the audited column contract.
# It does not certify full production migrations or Supabase Auth configuration.
sql <<'SQL'
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$
 SELECT coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb
$$;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT (auth.jwt()->>'sub')::uuid
$$;
CREATE TABLE auth.users (
 id uuid PRIMARY KEY,email varchar,email_confirmed_at timestamptz,deleted_at timestamptz,
 is_anonymous boolean,banned_until timestamptz
);
CREATE TABLE auth.sessions (id uuid PRIMARY KEY,user_id uuid NOT NULL,not_after timestamptz);
CREATE TABLE public.hotels (id uuid PRIMARY KEY,slug text,title jsonb,title_i18n jsonb,cover_image_url text);
CREATE TABLE public.hotel_room_types (id uuid PRIMARY KEY,hotel_id uuid,name_i18n jsonb);
CREATE TABLE public.hotel_bookings (
 id uuid PRIMARY KEY,hotel_id uuid,hotel_slug text,hotel_name jsonb,customer_name text,customer_email text,
 arrival_date date,departure_date date,nights integer,num_adults integer,num_children integer,
 room_type_name jsonb,user_id uuid,created_by uuid,pricing_authority_token text,coupon_partner_id uuid,created_at timestamptz DEFAULT now()
);
CREATE SCHEMA hotels_public_booking_114494_private;
CREATE TABLE hotels_public_booking_114494_private.orders (
 id uuid PRIMARY KEY,booking_id uuid UNIQUE NOT NULL,mode text,status text,actor_id uuid,
 created_at timestamptz,confirmed_at timestamptz,paid_at timestamptz,checkout_url text,account_id text,payment_id text
);
CREATE TABLE hotels_public_booking_114494_private.quotes (id uuid PRIMARY KEY,authority jsonb,token_hash text);
INSERT INTO auth.users VALUES
 ('10000000-0000-4000-8000-000000000001','guest@example.invalid',now(),NULL,false,NULL),
 ('10000000-0000-4000-8000-000000000002','actor@example.invalid',now(),NULL,false,NULL),
 ('10000000-0000-4000-8000-000000000003','unverified@example.invalid',NULL,NULL,false,NULL),
 ('10000000-0000-4000-8000-000000000004','anonymous@example.invalid',now(),NULL,true,NULL),
 ('10000000-0000-4000-8000-000000000005','expired@example.invalid',now(),NULL,false,NULL),
 ('10000000-0000-4000-8000-000000000006','banned@example.invalid',now(),NULL,false,now()+interval '1 day');
INSERT INTO auth.sessions
SELECT ('20000000-0000-4000-8000-'||right(id::text,12))::uuid,id,
 CASE WHEN right(id::text,1)='5' THEN now()-interval '1 day' ELSE now()+interval '1 day' END
FROM auth.users;
INSERT INTO public.hotels VALUES
 ('30000000-0000-4000-8000-000000000001','fixture','{"en":"Fixture"}','{"en":"Fixture hotel"}',NULL);
INSERT INTO public.hotel_room_types VALUES
 ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','{"en":"Fixture room"}');
INSERT INTO public.hotel_bookings(id,hotel_id,hotel_slug,hotel_name,customer_name,customer_email,arrival_date,departure_date,nights,num_adults,num_children,room_type_name,user_id,created_by,pricing_authority_token,coupon_partner_id)
SELECT ('50000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
 '30000000-0000-4000-8000-000000000001'::uuid,NULL,NULL,'Synthetic guest',
 CASE n WHEN 4 THEN 'actor@example.invalid' WHEN 5 THEN 'unverified@example.invalid' ELSE ' GUEST@example.invalid ' END,
 date '2027-01-01',date '2027-01-10',9,2,0,NULL,
 CASE n WHEN 2 THEN '10000000-0000-4000-8000-000000000002'::uuid
        WHEN 4 THEN '10000000-0000-4000-8000-000000000002'::uuid
        WHEN 6 THEN '10000000-0000-4000-8000-000000000001'::uuid ELSE NULL END,
 CASE n WHEN 3 THEN '10000000-0000-4000-8000-000000000002'::uuid ELSE NULL END,
 'synthetic-private-authority',NULL
FROM generate_series(1,6) n;
INSERT INTO hotels_public_booking_114494_private.orders
SELECT ('60000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
 ('50000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'A',
 CASE WHEN n=6 THEN 'confirmed' ELSE 'request_pending' END,
 '10000000-0000-4000-8000-000000000002'::uuid,
 timestamptz '2026-01-01 00:00:00+00'+n*interval '1 hour',
 CASE WHEN n=6 THEN now() END,CASE WHEN n=6 THEN now() END,
 'https://example.invalid/never-expose','synthetic-account','synthetic-payment'
FROM generate_series(1,6) n;
INSERT INTO hotels_public_booking_114494_private.quotes
SELECT id,'{"gross":648,"base_total":648,"extras_total":0,"currency":"EUR",
 "allocation":[{"room_type_id":"40000000-0000-4000-8000-000000000001","units":1,"private_field":"hidden"}],
 "account_id":"synthetic-account","commission":90,"partner_net":558,
 "coupon":{"code":"TEST","discount_amount":10,"private_field":"hidden"}}'::jsonb,
 'synthetic-token-hash'
FROM hotels_public_booking_114494_private.orders;
-- Legacy customer policy, a non-V2 booking, and status helpers mocked only
-- for this isolated contract. No production calls or Stripe sessions.
ALTER TABLE public.hotel_bookings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.hotel_bookings TO authenticated;
GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE POLICY hotel_bookings_customer_select ON public.hotel_bookings
FOR SELECT TO authenticated USING(user_id=auth.uid() OR created_by=auth.uid());
INSERT INTO public.hotel_bookings(id,customer_email,user_id)
VALUES ('50000000-0000-4000-8000-000000000099','guest@example.invalid','10000000-0000-4000-8000-000000000001');
CREATE SCHEMA hotels_stage42_auto_private;
CREATE TABLE hotels_stage42_auto_private.quotes(quote_id uuid PRIMARY KEY);
CREATE SCHEMA hotels_stage42_request_fee_private;
CREATE FUNCTION hotels_public_booking_114494_private.require_safety() RETURNS void LANGUAGE plpgsql AS $fixture$ BEGIN RETURN; END; $fixture$;
CREATE FUNCTION hotels_stage42_request_fee_private.status(p_id uuid) RETURNS jsonb
LANGUAGE sql STABLE AS $fixture$
 SELECT jsonb_build_object('order_id',o.id,'mode',o.mode,'status',o.status,
  'payment_required',true,'hold_expires_at',now()+interval '10 minutes',
  'checkout_url',o.checkout_url,'quote',q.authority||'{"due_now":90,"due_to_partner":558}'::jsonb)
 FROM hotels_public_booking_114494_private.orders o
 JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id WHERE o.id=p_id
$fixture$;
CREATE FUNCTION hotels_stage42_auto_private.status(p_id uuid) RETURNS jsonb
LANGUAGE sql STABLE AS $fixture$ SELECT hotels_stage42_request_fee_private.status(p_id) $fixture$;
-- One payment_pending order with a valid synthetic checkout.
UPDATE hotels_public_booking_114494_private.orders SET status='payment_pending'
 WHERE id='60000000-0000-4000-8000-000000000001';
SQL
sql < "$CANDIDATE"

sql <<'SQL'
-- Verify actual ACLs, then exercise the exact compiled candidate using role switches.
DO $$
BEGIN
 IF has_function_privilege('anon','public.customer_list_hotel_v2_orders(integer)','EXECUTE')
    OR has_function_privilege('service_role','public.customer_list_hotel_v2_orders(integer)','EXECUTE')
    OR NOT has_function_privilege('authenticated','public.customer_list_hotel_v2_orders(integer)','EXECUTE')
    OR has_function_privilege('anon','public.customer_get_hotel_v2_orders(uuid[])','EXECUTE')
    OR has_function_privilege('service_role','public.customer_get_hotel_v2_orders(uuid[])','EXECUTE')
    OR NOT has_function_privilege('authenticated','public.customer_get_hotel_v2_orders(uuid[])','EXECUTE')
    OR has_function_privilege('anon','hotels_v2_customer_account_private.list_orders(integer)','EXECUTE')
    OR has_table_privilege('authenticated','hotels_v2_customer_account_private.order_owners','SELECT')
    OR has_table_privilege('authenticated','hotels_v2_customer_account_private.order_owners','INSERT')
    OR has_table_privilege('authenticated','hotels_v2_customer_account_private.order_owners','UPDATE')
    OR has_table_privilege('authenticated','hotels_v2_customer_account_private.order_owners','DELETE')
 THEN RAISE EXCEPTION 'ACL regression'; END IF;
END $$;
SET ROLE anon;
DO $$
BEGIN
 BEGIN
  PERFORM public.customer_list_hotel_v2_orders(100);
  RAISE EXCEPTION 'anon unexpectedly succeeded';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
DO $$
DECLARE r jsonb; item jsonb; n integer;
BEGIN
 PERFORM set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","email":"guest@example.invalid","session_id":"20000000-0000-4000-8000-000000000001"}',true);
 IF EXISTS(SELECT 1 FROM public.customer_get_hotel_v2_orders(ARRAY['50000000-0000-4000-8000-000000000001'::uuid]))
 THEN RAISE EXCEPTION 'payment before ownership claim'; END IF;
 r:=public.customer_list_hotel_v2_orders(1);
 IF jsonb_array_length(r)<>1 OR r->0->>'order_id'<>'60000000-0000-4000-8000-000000000006'
 THEN RAISE EXCEPTION 'limit/order regression: %',r; END IF;
 r:=public.customer_list_hotel_v2_orders(100);
 IF jsonb_array_length(r)<>2 OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(r) e WHERE e->>'order_id'='60000000-0000-4000-8000-000000000001')
 THEN RAISE EXCEPTION 'guest/email ownership regression: %',r; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(r) LOOP
  IF item->>'total_price'<>'648' OR item->>'currency'<>'EUR'
     OR item#>>'{rooms,0,name,en}'<>'Fixture room'
     OR item ?| ARRAY['checkout_url','payment_id','account_id','actor_id','token_hash','pricing_authority_token','commission','partner_net','quote','user_id']
     OR item::text LIKE '%synthetic-private-authority%'
     OR item::text LIKE '%never-expose%'
     OR item::text LIKE '%private_field%'
  THEN RAISE EXCEPTION 'projection regression: %',item; END IF;
 END LOOP;
 IF (SELECT count(*) FROM public.customer_get_hotel_bookings(100))<>1
 OR (SELECT count(*) FROM public.hotel_bookings)<>1
 THEN RAISE EXCEPTION 'legacy read exposes V2 or hides legacy'; END IF;
 IF (SELECT count(*) FROM public.customer_get_hotel_v2_orders(ARRAY[
 '50000000-0000-4000-8000-000000000001'::uuid,'50000000-0000-4000-8000-000000000002'::uuid,
 '50000000-0000-4000-8000-000000000006'::uuid]))<>2
 THEN RAISE EXCEPTION 'UUID-array ownership scope'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.customer_get_hotel_v2_orders(ARRAY['50000000-0000-4000-8000-000000000001'::uuid]) x
 WHERE x.checkout_url='https://example.invalid/never-expose' AND x.due_now=90 AND x.due_to_partner=558)
 THEN RAISE EXCEPTION 'payment receipt missing'; END IF;
 IF EXISTS(SELECT 1 FROM public.customer_get_hotel_v2_orders(ARRAY['50000000-0000-4000-8000-000000000006'::uuid]) x WHERE x.checkout_url IS NOT NULL)
 THEN RAISE EXCEPTION 'checkout returned after confirmation'; END IF;
 IF r->0->>'payment_recorded_at' IS NULL OR r->1->>'payment_recorded_at' IS NOT NULL
 THEN RAISE EXCEPTION 'payment timestamp regression'; END IF;
 BEGIN
  PERFORM public.customer_list_hotel_v2_orders(0);
  RAISE EXCEPTION 'invalid limit accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 -- A different authenticated actor does not see a booking made for the guest.
 PERFORM set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","email":"actor@example.invalid","session_id":"20000000-0000-4000-8000-000000000002"}',true);
 r:=public.customer_list_hotel_v2_orders(100);
 IF jsonb_array_length(r)<>1 OR r->0->>'order_id'<>'60000000-0000-4000-8000-000000000004'
 THEN RAISE EXCEPTION 'foreign order regression: %',r; END IF;
 BEGIN
  SELECT count(*) INTO n FROM hotels_v2_customer_account_private.order_owners;
  RAISE EXCEPTION 'direct table read accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
-- Unverified, anonymous, expired, banned and missing sessions must all fail.
DO $$
DECLARE c record;
BEGIN
 FOR c IN SELECT * FROM (VALUES
 ('10000000-0000-4000-8000-000000000003','unverified@example.invalid','20000000-0000-4000-8000-000000000003'),
 ('10000000-0000-4000-8000-000000000004','anonymous@example.invalid','20000000-0000-4000-8000-000000000004'),
 ('10000000-0000-4000-8000-000000000005','expired@example.invalid','20000000-0000-4000-8000-000000000005'),
 ('10000000-0000-4000-8000-000000000006','banned@example.invalid','20000000-0000-4000-8000-000000000006'),
 ('10000000-0000-4000-8000-000000000001','guest@example.invalid','20000000-0000-4000-8000-000000000099'),
 ('10000000-0000-4000-8000-000000000001','actor@example.invalid','20000000-0000-4000-8000-000000000001'),
 ('10000000-0000-4000-8000-000000000001','guest@example.invalid','20000000-0000-4000-8000-000000000002')
 ) AS x(uid,email,sid) LOOP
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c.uid,'email',c.email,'session_id',c.sid)::text,true);
  BEGIN
   PERFORM public.customer_list_hotel_v2_orders(100);
   RAISE EXCEPTION 'unauthorized identity accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 END LOOP;
END $$;
RESET ROLE;
DO $$
BEGIN
 IF (SELECT count(*) FROM hotels_v2_customer_account_private.order_owners)<>3
 THEN RAISE EXCEPTION 'unexpected claim count'; END IF;
END $$;
-- Rotate the email on the original verified account. Old JWTs fail and a
-- different account with the old email cannot acquire already claimed orders.
UPDATE auth.users SET email='changed@example.invalid'
 WHERE id='10000000-0000-4000-8000-000000000001';
INSERT INTO auth.users VALUES
 ('10000000-0000-4000-8000-000000000007','guest@example.invalid',now(),NULL,false,NULL);
INSERT INTO auth.sessions VALUES
 ('20000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000007',now()+interval '1 day');
SET ROLE authenticated;
DO $$
DECLARE r jsonb;
BEGIN
 PERFORM set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","email":"guest@example.invalid","session_id":"20000000-0000-4000-8000-000000000001"}',true);
 BEGIN
  PERFORM public.customer_list_hotel_v2_orders(100);
  RAISE EXCEPTION 'stale JWT accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","email":"changed@example.invalid","session_id":"20000000-0000-4000-8000-000000000001"}',true);
 r:=public.customer_list_hotel_v2_orders(100);
 IF r<>'[]'::jsonb THEN RAISE EXCEPTION 'changed email still sees old email orders'; END IF;
 PERFORM set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000007","email":"guest@example.invalid","session_id":"20000000-0000-4000-8000-000000000007"}',true);
 r:=public.customer_list_hotel_v2_orders(100);
 IF r<>'[]'::jsonb THEN RAISE EXCEPTION 'permanent claim overwritten'; END IF;
 IF EXISTS(SELECT 1 FROM public.customer_get_hotel_v2_orders(ARRAY['50000000-0000-4000-8000-000000000001'::uuid]))
 THEN RAISE EXCEPTION 'legacy UUID-array claim bypass'; END IF;
END $$;
RESET ROLE;
-- Duplicate normalized email must fail closed even with a valid session.
UPDATE auth.users SET email=' ACTOR@example.invalid ' WHERE id='10000000-0000-4000-8000-000000000007';
SET ROLE authenticated;
DO $$
BEGIN
 PERFORM set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","email":"actor@example.invalid","session_id":"20000000-0000-4000-8000-000000000002"}',true);
 BEGIN
  PERFORM public.customer_list_hotel_v2_orders(100);
  RAISE EXCEPTION 'ambiguous email accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SELECT 'HOTELS_V2_CUSTOMER_ACCOUNT_SYNTHETIC_CONTRACT=PASS' AS result;
SQL
# Verify guest transaction recovery against the exact replacement wrappers,
# using synthetic core stubs. Authentic booking/payment cores are covered by
# the existing independent CI jobs; no production writes or provider calls.
sql <<'SQL'
CREATE FUNCTION hotels_public_booking_114494_private.require_quote(p_id uuid,p_token text)
RETURNS hotels_public_booking_114494_private.quotes LANGUAGE plpgsql STABLE SECURITY DEFINER AS $fixture$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype;
BEGIN
 SELECT * INTO q FROM hotels_public_booking_114494_private.quotes WHERE id=p_id AND p_token=repeat('a',64);
 IF NOT FOUND THEN RAISE EXCEPTION USING errcode='42501',message='fixture_token_denied'; END IF;
 RETURN q;
END $fixture$;
CREATE FUNCTION hotels_public_booking_114494_private.require_enabled() RETURNS void LANGUAGE plpgsql AS $fixture$ BEGIN RETURN; END; $fixture$;
CREATE FUNCTION hotels_stage42_auto_private.require_enabled() RETURNS void LANGUAGE plpgsql AS $fixture$ BEGIN RETURN; END; $fixture$;
CREATE SCHEMA hotels_paid_release_v1_private;
CREATE TABLE hotels_paid_release_v1_private.quotes(quote_id uuid PRIMARY KEY);
CREATE FUNCTION hotels_paid_release_v1_private.require_enabled() RETURNS void LANGUAGE plpgsql AS $fixture$ BEGIN RETURN; END; $fixture$;
CREATE FUNCTION hotels_paid_release_v1_private.eligible(a jsonb) RETURNS boolean LANGUAGE sql AS $fixture$ SELECT true $fixture$;
CREATE SCHEMA hotels_public_booking_114497_private;
CREATE TABLE hotels_public_booking_114497_private.request_orders(order_id uuid PRIMARY KEY);
CREATE FUNCTION hotels_public_booking_114497_private.require_request_only() RETURNS void LANGUAGE plpgsql AS $fixture$ BEGIN RETURN; END; $fixture$;
CREATE OR REPLACE FUNCTION hotels_stage42_request_fee_private.status(p_id uuid) RETURNS jsonb
LANGUAGE sql STABLE AS $fixture$
 SELECT jsonb_build_object('order_id',o.id,'mode',o.mode,'status',o.status,
 'payment_required',o.mode='C' OR (o.mode='A' AND o.status='payment_pending'),
 'checkout_url',CASE WHEN o.status='payment_pending' THEN o.checkout_url END,'quote',q.authority)
 FROM hotels_public_booking_114494_private.orders o JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
 WHERE o.id=p_id
$fixture$;
CREATE FUNCTION hotels_public_booking_114494_private.begin_core(p_id uuid,p_token text,p_customer jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $fixture$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype;
BEGIN
 q:=hotels_public_booking_114494_private.require_quote(p_id,p_token);
 INSERT INTO hotels_public_booking_114494_private.orders(id,booking_id,mode,status,created_at,checkout_url)
 VALUES(p_id,gen_random_uuid(),q.authority->>'mode',CASE q.authority->>'mode' WHEN 'A' THEN 'request_pending' WHEN 'B' THEN 'confirmed' ELSE 'payment_pending' END,clock_timestamp(),'https://checkout.stripe.com/c/pay/fixture')
 ON CONFLICT(id) DO NOTHING;
 RETURN hotels_stage42_request_fee_private.status(p_id);
END $fixture$;
CREATE FUNCTION hotels_stage42_auto_private.begin_b(p_id uuid,p_token text,p_customer jsonb)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER AS $fixture$
 SELECT hotels_public_booking_114494_private.begin_core(p_id,p_token,p_customer)
$fixture$;
INSERT INTO hotels_public_booking_114494_private.quotes(id,authority,token_hash)
SELECT ('70000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
 jsonb_build_object('mode',CASE n WHEN 2 THEN 'B' WHEN 3 THEN 'C' ELSE 'A' END,'due_now',0,'available',true),'fixture'
FROM generate_series(1,4) n;
INSERT INTO hotels_stage42_auto_private.quotes VALUES('70000000-0000-4000-8000-000000000002');
INSERT INTO hotels_paid_release_v1_private.quotes VALUES('70000000-0000-4000-8000-000000000003');
-- Mock existing public endpoint ACLs, as CREATE OR REPLACE preserves them.
CREATE FUNCTION public.hotel_v2_public_auto_status_stage42(p_order_id uuid,p_lookup_token text) RETURNS jsonb LANGUAGE sql AS $fixture$ SELECT NULL::jsonb $fixture$;
CREATE FUNCTION public.hotel_v2_public_booking_status_114494(p_order_id uuid,p_lookup_token text) RETURNS jsonb LANGUAGE sql AS $fixture$ SELECT NULL::jsonb $fixture$;
CREATE FUNCTION public.hotel_v2_public_begin_request_114497(p_quote_id uuid,p_lookup_token text,p_customer jsonb) RETURNS jsonb LANGUAGE sql AS $fixture$ SELECT NULL::jsonb $fixture$;
CREATE FUNCTION public.hotel_v2_public_begin_paid_booking_v1(p_quote_id uuid,p_lookup_token text,p_customer jsonb) RETURNS jsonb LANGUAGE sql AS $fixture$ SELECT NULL::jsonb $fixture$;
CREATE FUNCTION public.hotel_v2_public_begin_booking_114494(p_quote_id uuid,p_lookup_token text,p_customer jsonb) RETURNS jsonb LANGUAGE sql AS $fixture$ SELECT NULL::jsonb $fixture$;
CREATE FUNCTION public.hotel_v2_public_begin_auto_booking_stage42(p_quote_id uuid,p_lookup_token text,p_customer jsonb) RETURNS jsonb LANGUAGE sql AS $fixture$ SELECT NULL::jsonb $fixture$;
DO $fixture$ DECLARE f record; BEGIN
 FOR f IN SELECT p.oid::regprocedure::text AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'hotel_v2_public_%'
 LOOP
 EXECUTE 'REVOKE ALL ON FUNCTION '||f.sig||' FROM PUBLIC';
 EXECUTE 'GRANT EXECUTE ON FUNCTION '||f.sig||' TO anon, authenticated';
 END LOOP;
END $fixture$;
SQL
sql < "$ROOT/supabase/manual/hotels-v2-customer-account/stage2-guest-recovery-candidate.sql"
sql <<'SQL'
DO $fixture$ BEGIN
 IF has_function_privilege('anon','hotels_public_booking_114494_private.require_guest_transaction_window(uuid,text,boolean)','EXECUTE') OR has_function_privilege('authenticated','hotels_public_booking_114494_private.require_guest_transaction_window(uuid,text,boolean)','EXECUTE') THEN RAISE EXCEPTION 'private helper exposed'; END IF;
END $fixture$;
SET ROLE anon;
DO $fixture$
DECLARE a uuid:='70000000-0000-4000-8000-000000000001'; b uuid:='70000000-0000-4000-8000-000000000002'; c uuid:='70000000-0000-4000-8000-000000000003'; d uuid:='70000000-0000-4000-8000-000000000004'; tok text:=repeat('a',64);
BEGIN
 IF public.hotel_v2_public_begin_request_114497(a,tok,'{}'::jsonb)->>'status'<>'request_pending' THEN RAISE EXCEPTION 'guest A submission blocked'; END IF;
 IF public.hotel_v2_public_begin_auto_booking_stage42(b,tok,'{}'::jsonb)->>'status'<>'confirmed' THEN RAISE EXCEPTION 'guest B submission blocked'; END IF;
 IF public.hotel_v2_public_begin_paid_booking_v1(c,tok,'{}'::jsonb)->>'checkout_url' IS NULL THEN RAISE EXCEPTION 'guest C initial checkout blocked'; END IF;
 IF public.hotel_v2_public_begin_booking_114494(d,tok,'{}'::jsonb)->>'status'<>'request_pending' THEN RAISE EXCEPTION 'generic guest submission blocked'; END IF;
 IF public.hotel_v2_public_booking_status_114494(a,tok)->>'status'<>'request_pending' THEN RAISE EXCEPTION 'immediate A recovery blocked'; END IF;
 IF public.hotel_v2_public_auto_status_stage42(b,tok)->>'status'<>'confirmed' THEN RAISE EXCEPTION 'immediate B recovery blocked'; END IF;
 IF public.hotel_v2_public_booking_status_114494(c,tok)->>'checkout_url' IS NULL THEN RAISE EXCEPTION 'initial C checkout recovery blocked'; END IF;
 IF public.hotel_v2_public_begin_request_114497(a,tok,'{}'::jsonb)->>'status'<>'request_pending' THEN RAISE EXCEPTION 'idempotent A replay blocked'; END IF;
 BEGIN
  PERFORM public.hotel_v2_public_booking_status_114494(c,repeat('b',64));RAISE EXCEPTION 'bad token accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $fixture$;
RESET ROLE;
UPDATE hotels_public_booking_114494_private.orders SET status='payment_pending' WHERE id='70000000-0000-4000-8000-000000000001';
UPDATE hotels_public_booking_114494_private.orders SET created_at=clock_timestamp()-interval '16 minutes' WHERE id IN ('70000000-0000-4000-8000-000000000002','70000000-0000-4000-8000-000000000003','70000000-0000-4000-8000-000000000004');
SET ROLE anon;
DO $fixture$
DECLARE stmt text;
BEGIN
 FOREACH stmt IN ARRAY ARRAY[
 'SELECT public.hotel_v2_public_booking_status_114494(''70000000-0000-4000-8000-000000000001'',repeat(''a'',64))',
 'SELECT public.hotel_v2_public_begin_request_114497(''70000000-0000-4000-8000-000000000001'',repeat(''a'',64),''{}''::jsonb)',
 'SELECT public.hotel_v2_public_begin_booking_114494(''70000000-0000-4000-8000-000000000001'',repeat(''a'',64),''{}''::jsonb)',
 'SELECT public.hotel_v2_public_auto_status_stage42(''70000000-0000-4000-8000-000000000002'',repeat(''a'',64))',
 'SELECT public.hotel_v2_public_begin_auto_booking_stage42(''70000000-0000-4000-8000-000000000002'',repeat(''a'',64),''{}''::jsonb)',
 'SELECT public.hotel_v2_public_booking_status_114494(''70000000-0000-4000-8000-000000000003'',repeat(''a'',64))',
 'SELECT public.hotel_v2_public_begin_paid_booking_v1(''70000000-0000-4000-8000-000000000003'',repeat(''a'',64),''{}''::jsonb)',
 'SELECT public.hotel_v2_public_begin_booking_114494(''70000000-0000-4000-8000-000000000004'',repeat(''a'',64),''{}''::jsonb)'
 ] LOOP
  BEGIN EXECUTE stmt;RAISE EXCEPTION 'persistent guest status/replay accepted';EXCEPTION WHEN insufficient_privilege THEN NULL;END;
 END LOOP;
END $fixture$;
RESET ROLE;
SELECT 'HOTELS_V2_GUEST_SUBMISSION_RECOVERY_CONTRACT=PASS' AS result;
SQL
echo 'PRODUCTION_CONNECTIONS=NONE'
