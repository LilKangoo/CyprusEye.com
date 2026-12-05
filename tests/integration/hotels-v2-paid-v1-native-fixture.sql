\set ON_ERROR_STOP on
-- SYNTHETIC SCHEMA ONLY: used only after the existing synthetic 114497 bootstrap.
-- The real 114494 begin/confirm/payment/hold/job function bodies are loaded separately.
-- Pricing, calendar coverage and topology checks remain synthetic in this fixture.
BEGIN;
SET LOCAL statement_timeout='30s';
ALTER TABLE hotels_public_booking_114494_private.quotes ADD COLUMN expires_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '5 minutes';
ALTER TABLE hotels_public_booking_114494_private.orders ADD COLUMN hold_id uuid, ADD COLUMN paid_at timestamptz,
 ADD COLUMN actor_id uuid, ADD COLUMN account_id text, ADD COLUMN confirmed_at timestamptz,
 ADD COLUMN checkout_url text, ADD COLUMN customer_hash text, ADD COLUMN created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 ADD COLUMN session_id text, ADD COLUMN payment_id text, ADD COLUMN transfer_id text;
ALTER TABLE public.hotel_bookings ADD COLUMN confirmed_at timestamptz, ADD COLUMN updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 ADD COLUMN num_adults integer, ADD COLUMN num_children integer, ADD COLUMN nights integer,
 ADD COLUMN base_price numeric, ADD COLUMN extras_price numeric, ADD COLUMN final_price numeric, ADD COLUMN lang text,
 ADD COLUMN selected_extras jsonb, ADD COLUMN pricing_breakdown jsonb, ADD COLUMN booking_details jsonb,
 ADD COLUMN pricing_quote_fingerprint text, ADD COLUMN pricing_authority_token text,
 ADD COLUMN pricing_quote_expires_at timestamptz, ADD COLUMN pricing_allocation jsonb;
CREATE TABLE public.hotel_inventory_holds(
 id uuid PRIMARY KEY,hotel_id uuid,status text NOT NULL DEFAULT 'active',expires_at timestamptz,
 configuration_fingerprint text,created_at timestamptz,updated_at timestamptz,version integer NOT NULL DEFAULT 1,
 released_at timestamptz,release_reason text
);
ALTER TABLE public.hotel_inventory_holds ADD CONSTRAINT hotel_inventory_holds_admin_d_topology UNIQUE(id,hotel_id) DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE public.hotel_booking_room_allocations(
 id uuid PRIMARY KEY,booking_id uuid NOT NULL,hotel_id uuid NOT NULL,room_type_id uuid NOT NULL,rate_plan_id uuid NOT NULL,room_rate_id uuid NOT NULL,
 units_required integer NOT NULL,allocated_guest_counts smallint[] NOT NULL,pricing_guest_counts smallint[] NOT NULL,booking_updated_at timestamptz NOT NULL,
 actor_id uuid NOT NULL,correlation_id uuid NOT NULL,status text NOT NULL DEFAULT 'active'
);
ALTER TABLE public.hotel_booking_room_allocations ADD CONSTRAINT hotel_booking_room_allocations_admin_d_topology UNIQUE(booking_id,room_type_id) DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE public.hotel_inventory_commitments(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,hotel_id uuid NOT NULL,room_type_id uuid NOT NULL,stay_date date NOT NULL,
 booking_allocation_id uuid,hold_id uuid,units integer NOT NULL,expires_at timestamptz,status text NOT NULL DEFAULT 'active',version integer NOT NULL DEFAULT 1,updated_at timestamptz DEFAULT clock_timestamp(),
 CHECK((hold_id IS NULL)<>(booking_allocation_id IS NULL))
);
-- Synthetic named constraints only, not authentic ADMIN-D topology constraints.
-- The real confirm_core explicitly flushes the original four names.
ALTER TABLE public.hotel_inventory_commitments ADD CONSTRAINT hotel_inventory_commitments_admin_d_allocation_topology UNIQUE(booking_allocation_id,room_type_id,stay_date) DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public.hotel_inventory_commitments ADD CONSTRAINT hotel_inventory_commitments_admin_d_hold_topology UNIQUE(hold_id,room_type_id,stay_date) DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE public.hotel_seven_arches_public_booking_transaction_context(
 backend_pid integer,transaction_id bigint,booking_id uuid,hotel_id uuid,quote_fingerprint text,authority_token text,actor_id uuid
);
CREATE SCHEMA hotels_v2_private;
CREATE SCHEMA hotel_stripe_connect_private;
CREATE TABLE public.hotel_calendar_source_configs(id uuid);
CREATE TABLE hotels_v2_private.hotel_external_calendar_source_secrets(id uuid);
CREATE TABLE hotels_v2_private.hotel_external_calendar_source_state(id uuid);
CREATE TABLE hotels_v2_private.hotel_external_calendar_sync_runs(id uuid);
CREATE TABLE hotels_v2_private.hotel_external_calendar_day_blocks(id uuid);
CREATE TABLE public.hotel_rate_plans(id uuid);
CREATE TABLE public.hotel_room_rates(id uuid);
CREATE TABLE public.hotel_room_allocation_rule_items(id uuid);
CREATE TABLE public.hotel_pricing_schedules(id uuid);
CREATE TABLE public.hotel_pricing_schedule_occupancy_tiers(id uuid);
CREATE TABLE public.hotel_room_rate_occupancy_tiers(id uuid);
CREATE TABLE public.hotel_commission_policies(id uuid);
CREATE TABLE public.hotel_daily_inventory(id uuid);
CREATE TABLE public.hotel_calendar_overrides(id uuid);
CREATE TABLE public.hotel_rate_rules(id uuid);
CREATE TABLE public.hotel_daily_rates(id uuid);
CREATE TABLE public.hotel_property_operational_profiles(id uuid);
CREATE TABLE public.hotel_property_pricing_defaults(id uuid);
CREATE TABLE hotel_stripe_connect_private.accounts(id uuid);
CREATE TABLE hotels_public_booking_114494_private.coverage(id uuid);
CREATE TABLE hotels_public_booking_114494_private.account_readiness(id uuid);
CREATE TABLE hotels_public_booking_114494_private.payment_jobs(
 id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,order_id uuid NOT NULL,kind text NOT NULL,idempotency_key text NOT NULL,
 status text NOT NULL DEFAULT 'pending',created_at timestamptz NOT NULL DEFAULT clock_timestamp(),attempts integer NOT NULL DEFAULT 0,
 lease_id uuid,leased_until timestamptz,provider_id text,urgent_admin boolean NOT NULL DEFAULT false,
 PRIMARY KEY(order_id,kind)
);
CREATE TABLE hotels_public_booking_114494_private.payment_events(event_id text PRIMARY KEY,payment_id text NOT NULL,order_id uuid NOT NULL,event_hash text NOT NULL);
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $f$ SELECT nullif(current_setting('request.jwt.claim.role',true),'') $f$;
CREATE FUNCTION hotels_public_booking_114494_private.digest(p jsonb) RETURNS text LANGUAGE sql IMMUTABLE AS $f$ SELECT encode(sha256(convert_to(p::text,'UTF8')),'hex') $f$;
CREATE TABLE hotels_public_booking_114494_private.fixture_control(mode text NOT NULL,price numeric NOT NULL,blocked boolean NOT NULL DEFAULT false);
INSERT INTO hotels_public_booking_114494_private.fixture_control VALUES('B',200,false);
-- Explicitly fake commercial authority. Actual 114494 quote_core and calendar_ready not exercised here.
CREATE FUNCTION hotels_public_booking_114494_private.fixture_quote(p jsonb,p_own_order uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
DECLARE c hotels_public_booking_114494_private.fixture_control%rowtype; a jsonb; gross numeric; fee numeric; available boolean;
BEGIN
 IF p->>'hotel_id' IS DISTINCT FROM '9b6d99a0-923a-4fbc-be54-c066e856e6ca' THEN RAISE EXCEPTION 'fixture_foreign_hotel'; END IF;
 SELECT * INTO STRICT c FROM hotels_public_booking_114494_private.fixture_control;
 a:=jsonb_build_array(jsonb_build_object('room_type_id','11111111-1111-4111-8111-111111111111','room_rate_id','66666666-6666-4666-8666-666666666666','rate_plan_id','55555555-5555-4555-8555-555555555555','units',1,'allocated_guests',CASE WHEN p->>'adults'='5' THEN 3 ELSE 2 END,'pricing_guests',2,'room_version',1,'rate_version',1,'stay_total',c.price,'nightly_breakdown','[]'::jsonb));
 IF p->>'adults'='5' THEN a:=a||jsonb_build_array(jsonb_build_object('room_type_id','22222222-2222-4222-8222-222222222222','room_rate_id','88888888-8888-4888-8888-888888888888','rate_plan_id','77777777-7777-4777-8777-777777777777','units',1,'allocated_guests',2,'pricing_guests',2,'room_version',1,'rate_version',1,'stay_total',c.price,'nightly_breakdown','[]'::jsonb)); END IF;
 gross:=c.price*jsonb_array_length(a);fee:=20*jsonb_array_length(a);
 available:=NOT c.blocked AND NOT EXISTS(SELECT 1 FROM public.hotel_inventory_commitments x CROSS JOIN jsonb_array_elements(a) AS rooms(room)
   WHERE x.room_type_id=(rooms.room->>'room_type_id')::uuid AND x.stay_date>=(p->>'arrival_date')::date AND x.stay_date<(p->>'departure_date')::date
    AND x.status='active' AND (x.hold_id IS NULL OR x.hold_id IS DISTINCT FROM (SELECT o.hold_id FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_own_order)));
 RETURN jsonb_build_object('contract_version','hotels_public_booking_114494_v1','hotel_id',p->>'hotel_id','partner_id','40000000-0000-4000-8000-000000000001',
 'arrival_date',p->>'arrival_date','departure_date',p->>'departure_date','adults',(p->>'adults')::integer,'child_ages',p->'child_ages','allocation',a,
 'mode',c.mode,'calendar_ready',c.mode<>'A','available',available,'currency','EUR','base_total',gross,'extras_total',0,'extras','[]'::jsonb,'gross',gross,
 'commission',fee,'partner_net',gross-fee,'commission_fingerprint','fixture-only','due_now',CASE c.mode WHEN 'A' THEN 0 WHEN 'B' THEN fee ELSE gross END,
 'due_to_partner',CASE c.mode WHEN 'C' THEN 0 ELSE gross-fee END,'account_id',CASE WHEN c.mode='C' THEN 'acct_Synthetic' ELSE NULL END);
END $f$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.quote_core(p jsonb) RETURNS jsonb LANGUAGE sql STABLE AS $f$ SELECT hotels_public_booking_114494_private.fixture_quote(p,NULL) $f$;
CREATE FUNCTION hotels_public_booking_114494_private.quote_core(p jsonb,p_own_order uuid) RETURNS jsonb LANGUAGE sql STABLE AS $f$ SELECT hotels_public_booking_114494_private.fixture_quote(p,p_own_order) $f$;
CREATE OR REPLACE FUNCTION hotels_public_booking_114494_private.issue_quote(p jsonb) RETURNS jsonb LANGUAGE plpgsql AS $f$
DECLARE qid uuid:=gen_random_uuid();a jsonb;deadline timestamptz:=clock_timestamp()+interval '5 minutes';
BEGIN
 a:=hotels_public_booking_114494_private.quote_core(p);
 INSERT INTO hotels_public_booking_114494_private.quotes(id,request,authority,token,expires_at) VALUES(qid,p,a,repeat('a',64),deadline);
 RETURN jsonb_build_object('quote_id',qid,'lookup_token',repeat('a',64),'expires_at',deadline,'quote',hotels_public_booking_114494_private.public_quote(a));
END $f$;
COMMIT;
