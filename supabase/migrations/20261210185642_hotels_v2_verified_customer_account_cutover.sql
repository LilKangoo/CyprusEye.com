BEGIN;
SET LOCAL statement_timeout='30s';
SET LOCAL lock_timeout='2s';
LOCK TABLE hotels_public_booking_114494_private.orders IN SHARE ROW EXCLUSIVE MODE;
DO $gate$
DECLARE matches integer;
BEGIN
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
 SELECT p.proname AS name,pg_get_function_identity_arguments(p.oid) AS args,md5(pg_get_functiondef(p.oid)) AS definition_md5 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public'
 ) SELECT count(*) INTO matches FROM expected e JOIN actual a USING(name,args) WHERE a.definition_md5=e.definition_md5;
 IF matches<>8 OR md5(pg_get_functiondef('hotels_stage30r2_private.normalized_predecessor_catalog()'::regprocedure))<>'6fa7a4f5f51cf40d86bcb1620f0f2035' THEN RAISE EXCEPTION 'customer cutover source mismatch'; END IF;
 IF to_regprocedure('public.customer_list_hotel_v2_orders(integer)') IS NULL OR to_regprocedure('hotels_public_booking_114494_private.require_guest_transaction_window(uuid,text,boolean)') IS NOT NULL OR to_regprocedure('hotels_v2_customer_account_private.legacy_customer_can_select(uuid)') IS NOT NULL THEN RAISE EXCEPTION 'customer cutover state mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders WHERE status='payment_pending') OR EXISTS(SELECT 1 FROM hotels_stay_notice_v1_private.delivery WHERE decision='payment_required' AND state NOT IN('sent','superseded')) OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o LEFT JOIN public.hotel_bookings b ON b.id=o.booking_id LEFT JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id WHERE b.id IS NULL OR q.id IS NULL) THEN RAISE EXCEPTION 'customer cutover pending settlement or invalid links'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $gate$;
-- Cutover: preserve deployed UUID-array payment/status contract and existing
-- safety gate; require the permanent claim before reading V2 payment data.
CREATE OR REPLACE FUNCTION public.customer_get_hotel_v2_orders(p_booking_ids uuid[])
 RETURNS TABLE(booking_id uuid, order_id uuid, status text, mode text, payment_required boolean, paid_at timestamp with time zone, hold_expires_at timestamp with time zone, checkout_url text, due_now numeric, due_to_partner numeric, room_names jsonb)
 LANGUAGE plpgsql
 VOLATILE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_uid uuid := auth.uid(); v_email text;
BEGIN
  IF v_uid IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')='true' THEN
    RAISE EXCEPTION USING errcode='42501',message='hotel_customer_order_auth_required';
  END IF;
  IF p_booking_ids IS NULL OR cardinality(p_booking_ids)>100 THEN
    RAISE EXCEPTION USING errcode='22023',message='hotel_customer_order_invalid_ids';
  END IF;
  v_email := hotels_v2_customer_account_private.verified_email();
  -- Authorize before reading private payment state. A reference is never proof of ownership.
  IF NOT EXISTS(
    SELECT 1 FROM public.hotel_bookings b
    JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
    WHERE b.id=ANY(p_booking_ids)
    AND lower(btrim(b.customer_email))=v_email
    AND (b.user_id IS NULL OR b.user_id=v_uid)
    AND (b.created_by IS NULL OR b.created_by=v_uid)
    AND EXISTS (SELECT 1 FROM hotels_v2_customer_account_private.order_owners own WHERE own.order_id=o.id AND own.user_id=v_uid)
  ) THEN RETURN; END IF;
  PERFORM hotels_public_booking_114494_private.require_safety();
  RETURN QUERY
  WITH owned AS MATERIALIZED (
    SELECT b.id AS bid,o.id AS oid,o.mode AS omode,o.paid_at AS opaid,b.hotel_id AS hid
    FROM public.hotel_bookings b
    JOIN hotels_public_booking_114494_private.orders o ON o.booking_id=b.id
    WHERE b.id=ANY(p_booking_ids)
    AND lower(btrim(b.customer_email))=v_email
    AND (b.user_id IS NULL OR b.user_id=v_uid)
    AND (b.created_by IS NULL OR b.created_by=v_uid)
    AND EXISTS (SELECT 1 FROM hotels_v2_customer_account_private.order_owners own WHERE own.order_id=o.id AND own.user_id=v_uid)
  ), receipts AS MATERIALIZED (
    SELECT x.*,CASE WHEN EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes a WHERE a.quote_id=x.oid)
      THEN hotels_stage42_auto_private.status(x.oid)
      ELSE hotels_stage42_request_fee_private.status(x.oid) END AS receipt
    FROM owned x
  )
  SELECT r.bid,r.oid,r.receipt->>'status',r.omode,
    (r.receipt->>'payment_required')::boolean,r.opaid,
    (r.receipt->>'hold_expires_at')::timestamptz,
    CASE WHEN r.receipt->>'status'='payment_pending' AND (r.receipt->>'payment_required')::boolean IS TRUE
      AND (r.receipt->>'hold_expires_at')::timestamptz>clock_timestamp()
      THEN r.receipt->>'checkout_url' END,
    (r.receipt->'quote'->>'due_now')::numeric,
    (r.receipt->'quote'->>'due_to_partner')::numeric,
    coalesce((SELECT jsonb_agg(room.name_i18n ORDER BY a.ordinality)
      FROM jsonb_array_elements(r.receipt->'quote'->'allocation') WITH ORDINALITY AS a(item,ordinality)
      JOIN public.hotel_room_types room ON room.id=(a.item->>'room_type_id')::uuid AND room.hotel_id=r.hid),'[]'::jsonb)
  FROM receipts r WHERE r.receipt->>'order_id'=r.oid::text AND r.receipt->>'mode'=r.omode;
END
$function$;
REVOKE ALL ON FUNCTION public.customer_get_hotel_v2_orders(uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.customer_get_hotel_v2_orders(uuid[]) TO authenticated;

-- Legacy list remains compatible for non-V2 bookings.
CREATE OR REPLACE FUNCTION public.customer_get_hotel_bookings(p_limit integer DEFAULT 100)
 RETURNS SETOF hotel_bookings
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_email text := nullif(lower(btrim(coalesce(auth.jwt()->>'email', ''))), '');
begin
  if v_uid is null then
    raise exception using
      errcode = '42501',
      message = 'hotel_customer_booking_access_auth_required';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 200 then
    raise exception using
      errcode = '22023',
      message = 'hotel_customer_booking_access_invalid_limit';
  end if;

  return query
  select booking.*
  from public.hotel_bookings booking
  where NOT EXISTS (SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.booking_id=booking.id)
    AND (booking.user_id = v_uid
     or booking.created_by = v_uid
     or (
       booking.user_id is null
       and booking.created_by is null
       and v_email is not null
       and lower(btrim(booking.customer_email)) = v_email
     )
    )
  order by booking.created_at desc, booking.id
  limit p_limit;
end;
$function$;

-- Direct customer SELECT is legacy-only. Admin policy is unchanged.
-- Helper validates actual booking ownership, not caller-supplied owner IDs.
CREATE FUNCTION hotels_v2_customer_account_private.legacy_customer_can_select(p_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO pg_catalog
AS $function$
 SELECT EXISTS(
   SELECT 1 FROM public.hotel_bookings b
   WHERE b.id=p_id AND auth.uid() IS NOT NULL
     AND (b.user_id=auth.uid() OR b.created_by=auth.uid())
     AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.booking_id=b.id)
 );
$function$;
REVOKE ALL ON FUNCTION hotels_v2_customer_account_private.legacy_customer_can_select(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION hotels_v2_customer_account_private.legacy_customer_can_select(uuid) TO authenticated;
ALTER POLICY hotel_bookings_customer_select ON public.hotel_bookings
USING (hotels_v2_customer_account_private.legacy_customer_can_select(id));

-- Public quote, submit, transaction recovery, iCal, Stripe, inventory
-- and all admin/partner paths are deliberately unchanged in this candidate.

CREATE FUNCTION hotels_public_booking_114494_private.require_guest_transaction_window(p_id uuid,p_token text,p_replay boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO pg_catalog
AS $function$
DECLARE
 v_mode text; v_status text; v_created timestamptz;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_quote(p_id,p_token);
 -- Replays serialize on the same key as the authentic begin functions.
 IF p_replay THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(p_id::text,114494));
 END IF;
 SELECT o.mode,o.status,o.created_at INTO v_mode,v_status,v_created
 FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_id;
 IF NOT FOUND THEN RETURN; END IF;
 -- Mode A partner acceptance and its payment are account-only immediately.
 -- Modes B/C retain short, opaque-token transaction recovery and initial checkout.
 IF v_created IS NULL OR v_created+interval '15 minutes'<=clock_timestamp()
    OR (v_mode='A' AND v_status<>'request_pending') THEN
   RAISE EXCEPTION USING errcode='42501',message='hotel_v2_customer_account_required';
 END IF;
END;
$function$;
REVOKE ALL ON FUNCTION hotels_public_booking_114494_private.require_guest_transaction_window(uuid,text,boolean)
FROM PUBLIC, anon, authenticated, service_role;

-- Source hotel_v2_public_auto_status_stage42: ba11659a1b682e0c4b192797a3ea5d38
CREATE OR REPLACE FUNCTION public.hotel_v2_public_auto_status_stage42(p_order_id uuid, p_lookup_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_order_id,p_lookup_token,false);
 RETURN hotels_stage42_auto_private.status(p_order_id);
END $function$;

-- Source hotel_v2_public_begin_auto_booking_stage42: 1de9911ddc3d88aa23ed2f17c63e8dcb
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_auto_booking_stage42(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE result jsonb;
BEGIN
 PERFORM hotels_stage42_auto_private.require_enabled();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 result:=hotels_stage42_auto_private.begin_b(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM 'B'
 OR result->>'status' NOT IN('confirmed','cancelled') OR result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
 RAISE EXCEPTION 'hotels_stage42_auto_receipt_scope'; END IF;
 RETURN result;
END $function$;

-- Source hotel_v2_public_begin_booking_114494: 0313d0234fc1bc99e1ed8b7aa10d1f0b
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_booking_114494(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE v_result jsonb;
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_enabled();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 v_result:=hotels_public_booking_114494_private.begin_core(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 RETURN v_result;
END $function$;

-- Source hotel_v2_public_begin_paid_booking_v1: 1d25f576edf6a47c2f51cba2d9d1e38c
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_paid_booking_v1(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE q hotels_public_booking_114494_private.quotes%rowtype; result jsonb;
BEGIN
 PERFORM hotels_paid_release_v1_private.require_enabled();
 q:=hotels_public_booking_114494_private.require_quote(p_quote_id,p_lookup_token);
 IF NOT EXISTS(SELECT 1 FROM hotels_paid_release_v1_private.quotes WHERE quote_id=p_quote_id)
 OR hotels_paid_release_v1_private.eligible(q.authority) IS DISTINCT FROM true THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_paid_v1_quote_scope'; END IF;
 IF q.authority->>'mode' IS DISTINCT FROM 'C' AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders o WHERE o.id=p_quote_id AND o.mode='B') THEN
 RAISE EXCEPTION USING errcode='42501',message='hotels_stage42_legacy_b_checkout_disabled'; END IF;
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 result:=hotels_public_booking_114494_private.begin_core(p_quote_id,p_lookup_token,p_customer);
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
 IF result->>'order_id' IS DISTINCT FROM p_quote_id::text OR result->>'mode' IS DISTINCT FROM q.authority->>'mode'
 OR result->'payment_required' IS DISTINCT FROM 'true'::jsonb THEN
  RAISE EXCEPTION 'hotels_paid_v1_receipt_scope'; END IF;
 RETURN result;
END $function$;

-- Source hotel_v2_public_begin_request_114497: df43b359174978461f3e6b29f98e5262
CREATE OR REPLACE FUNCTION public.hotel_v2_public_begin_request_114497(p_quote_id uuid, p_lookup_token text, p_customer jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
DECLARE
  v_quote hotels_public_booking_114494_private.quotes%rowtype;
  v_result jsonb;
BEGIN
  PERFORM hotels_public_booking_114497_private.require_request_only();
  v_quote:=hotels_public_booking_114494_private.require_quote(
    p_quote_id,p_lookup_token
  );
  IF v_quote.authority->>'mode' IS DISTINCT FROM 'A'
    OR v_quote.authority->'due_now' IS DISTINCT FROM '0'::jsonb
    OR v_quote.authority->'available' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_required';
  END IF;
  -- Same order advisory key as authentic begin_core; no adoption of historical orders.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_quote_id::text,114494));
  IF EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders WHERE id=p_quote_id)
    AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders WHERE order_id=p_quote_id)
  THEN RAISE EXCEPTION USING errcode='42501',message='hotels_114497_non_request_order'; END IF;
  PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
  v_result:=hotels_public_booking_114494_private.begin_core(
    p_quote_id,p_lookup_token,p_customer
  );
  -- A concurrent calendar activation must never silently promote this
  -- request-only endpoint into a payment or automatic booking.
  IF v_result->>'mode' IS DISTINCT FROM 'A'
    OR v_result->>'order_id' IS DISTINCT FROM p_quote_id::text
    OR v_result->>'status' IS NULL
    OR v_result->>'status' NOT IN ('request_pending','payment_pending','confirmed','declined','payment_failed','expired','compensation_required','compensated','cancelled')
    OR v_result->'payment_required' IS DISTINCT FROM 'false'::jsonb THEN
    RAISE EXCEPTION USING errcode='42501',
      message='hotels_114497_request_only_mode_changed';
  END IF;
  INSERT INTO hotels_public_booking_114497_private.request_orders(order_id)
    VALUES(p_quote_id) ON CONFLICT(order_id) DO NOTHING;
  PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_quote_id,p_lookup_token,true);
  RETURN hotels_stage42_request_fee_private.status(p_quote_id);
END $function$;

-- Source hotel_v2_public_booking_status_114494: 4a4dc74d65b690957c42a54b580d8814
CREATE OR REPLACE FUNCTION public.hotel_v2_public_booking_status_114494(p_order_id uuid, p_lookup_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_guest_transaction_window(p_order_id,p_lookup_token,false);
 IF EXISTS(SELECT 1 FROM hotels_stage42_auto_private.quotes WHERE quote_id=p_order_id) THEN
 RETURN hotels_stage42_auto_private.status(p_order_id); END IF;
 RETURN hotels_stage42_request_fee_private.status(p_order_id);
END $function$;

-- Manual successor proof: run atomically with the remaining RLS cutover, not standalone.
-- Exact production rollback rehearsal proved a single policy delta; all historical hashes preserved.
CREATE OR REPLACE FUNCTION hotels_stage30r2_private.normalized_predecessor_catalog()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $functionx$
DECLARE v jsonb; predecessor jsonb;
BEGIN
 IF ((SELECT count(*)=1 AND bool_and(p.proowner='postgres'::regrole AND p.prosecdef AND p.provolatile='v' AND p.proparallel='u' AND NOT p.proisstrict AND NOT p.proleakproof AND NOT p.proretset AND p.prokind='f' AND p.prorettype='trigger'::regtype AND p.prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql') AND p.proconfig=ARRAY['search_path=pg_catalog, public'] AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='598940fb395829964ed1c62fc9010ddeb6d840cb9f5b9b8de40edd5159623322' AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='b35bfeec077c10ca1ea3a8a160ac9ca8599cc9bc8cacd515f1053f81ea844eb5' AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x WHERE x.grantee<>p.proowner)) FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_stage30r2_private.calendar_guard_source()')) AND (SELECT count(*)=1 AND bool_and(t.tgenabled='O' AND NOT t.tgisinternal AND t.tgfoid=to_regprocedure('hotels_stage30r2_private.calendar_guard_source()')) FROM pg_trigger t WHERE t.tgrelid=to_regclass('public.hotel_calendar_source_configs') AND t.tgname='hotel_calendar_source_configs_external_guard') AND (SELECT count(*)=1 AND bool_and(n.nspowner='postgres'::regrole AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x WHERE x.grantee<>n.nspowner)) FROM pg_namespace n WHERE n.nspname='hotels_stage30r2_private') AND (SELECT count(*)=2 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='hotels_stage30r2_private') AND (SELECT count(*)=0 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='hotels_stage30r2_private')) IS DISTINCT FROM true THEN RETURN NULL; END IF;
 v:=hotels_post_114493_private.catalog_snapshot_114493();
 -- Verified customer-read RLS successor. Only this exact policy delta is
 -- normalized for historical comparison; no seal or historical row is rewritten.
 IF hotels_published_architecture_private.digest(v) IS DISTINCT FROM 'ede12b9423e519b2c0863123cb843529ecffb9756df610b73627794a8f984cdf'
 OR v#>ARRAY['historical_catalog','relations','53','policies','5'] IS DISTINCT FROM '["hotel_bookings_customer_select","r",true,["authenticated"],"hotels_v2_customer_account_private.legacy_customer_can_select(id)",null]'::jsonb
 OR (SELECT count(*)=1 AND bool_and(p.proowner='postgres'::regrole AND p.prosecdef AND p.provolatile='s' AND p.proparallel='u' AND NOT p.proisstrict AND NOT p.proleakproof AND NOT p.proretset AND p.prokind='f' AND p.prorettype='boolean'::regtype AND p.prolang=(SELECT oid FROM pg_language WHERE lanname='sql') AND p.proconfig=ARRAY['search_path=pg_catalog'] AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}' AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')='d53be1507638306a81c8514c6f025b55de1e03698bbacf132baf1f44a45c5d66' AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='9045ba7cea6fe42e18f18028c8415a613bd1d6e1dd5f3fd8efcf902a0cf3c657') FROM pg_proc p WHERE p.oid=to_regprocedure('hotels_v2_customer_account_private.legacy_customer_can_select(uuid)')) IS DISTINCT FROM true
 THEN RETURN NULL; END IF;
 v:=jsonb_set(v,ARRAY['historical_catalog','relations','53','policies','5','4'],to_jsonb('((user_id = auth.uid()) OR (created_by = auth.uid()))'::text),false);
 IF hotels_published_architecture_private.digest(v) IS DISTINCT FROM '3472cf47cca1b7af9811a5eddd6cab4c84585dc3d4f96725b5e55953ddc5d09e' THEN RETURN NULL; END IF;

 IF hotels_published_architecture_private.digest(v)='3472cf47cca1b7af9811a5eddd6cab4c84585dc3d4f96725b5e55953ddc5d09e' THEN
  IF v#>>'{successor_functions,16,identity}' IS DISTINCT FROM 'public.hotel_v2_admin_c_validate_pricing_graph_114493(p_hotel_id uuid)'
   OR encode(sha256(convert_to(v#>>'{successor_functions,16,definition}','UTF8')),'hex') IS DISTINCT FROM 'c28ad4d5252a414042742b930b010601a1d9897a43aabcf0596e0c8a7f97b10f' THEN RETURN NULL; END IF;
  v:=jsonb_set(v,ARRAY['successor_functions','16','definition'],to_jsonb(replace(v#>>'{successor_functions,16,definition}','hotels_post_114489_private.predecessor_flag_exact_114490(','hotels_lifecycle_private.predecessor_flag_exact(')),false);
  -- The original exact hash and every original predicate below still apply.
 END IF;
 IF hotels_published_architecture_private.digest(v) IS DISTINCT FROM '60c1324825d091034a89974bfd382b63d8dcbf238d90c0b371c398f4a8a8e30f' THEN RETURN NULL; END IF;
 IF jsonb_array_length(v#>'{historical_catalog,functions}') IS DISTINCT FROM 572
 OR jsonb_array_length(v->'successor_functions') IS DISTINCT FROM 29
 OR v#>ARRAY['historical_catalog','relations','55','triggers','14'] IS DISTINCT FROM '["hotel_calendar_source_configs_external_guard","O","CREATE TRIGGER hotel_calendar_source_configs_external_guard BEFORE INSERT OR DELETE OR UPDATE ON public.hotel_calendar_source_configs FOR EACH ROW EXECUTE FUNCTION hotels_stage30r2_private.calendar_guard_source()"]'::jsonb
 OR v#>ARRAY['successor_functions','3'] IS DISTINCT FROM '{"acl":"{postgres=X/postgres}","arguments":"","config":["search_path=pg_catalog, pg_temp"],"definition":"CREATE OR REPLACE FUNCTION hotels_post_114493_private.catalog_epoch_is_exact_114493()\n RETURNS boolean\n LANGUAGE plpgsql\n STABLE SECURITY DEFINER\n SET search_path TO ''pg_catalog'', ''pg_temp''\nAS $function$\nDECLARE\n\n  v_foundation\n    hotels_published_architecture_private.foundation_certificate%rowtype;\n\n  v_contract text;\n\n  v_expected_hash text;\n\n  v_actual_hash text;\n\nBEGIN\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_published_architecture_private.foundation_certificate\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT *\n  INTO STRICT v_foundation\n\n  FROM\n    hotels_published_architecture_private.foundation_certificate\n\n  WHERE id=1;\n\n\n  /*\n   * Preserve every historical 114489 catalog invariant except\n   * the final \"helpers == actual_catalog()\" comparison.\n   *\n   * That exact comparison necessarily becomes stale after the\n   * legitimate 114493 trigger/catalog evolution.\n   */\n  IF\n    v_foundation.entrypoints->>''epoch''\n      IS DISTINCT FROM ''2''\n\n    OR v_foundation.entrypoints->>''before_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.predecessors\n        )\n\n    OR v_foundation.entrypoints->>''after_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.helpers\n        )\n\n    OR v_foundation.entrypoints->>''transformation_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.relation_catalog\n        )\n\n    OR r5k_catalog_proof.payment_catalog_is_exact()\n      IS DISTINCT FROM true\n\n    OR v_foundation.relation_catalog->''payment_catalog''\n      IS DISTINCT FROM\n        r5k_catalog_proof.payment_catalog()\n\n  THEN\n    RETURN false;\n  END IF;\n\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_post_114493_private.catalog_epoch_seal_114493\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT\n    contract_version,\n    catalog_snapshot_hash\n\n  INTO STRICT\n    v_contract,\n    v_expected_hash\n\n  FROM\n    hotels_post_114493_private.catalog_epoch_seal_114493\n\n  WHERE id=1;\n\n\n  IF v_contract\n       IS DISTINCT FROM\n       ''hotels_114493_post_conversion_catalog_v2''\n  THEN\n    RETURN false;\n  END IF;\n\n\n  v_actual_hash:=\n    hotels_published_architecture_private.digest(\n      hotels_stage30r2_private.normalized_predecessor_catalog()\n    );\n\n\n  RETURN\n    v_expected_hash\n      IS NOT DISTINCT FROM\n    v_actual_hash;\n\nEND\n$function$\n","identity":"hotels_post_114493_private.catalog_epoch_is_exact_114493()","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","qualified":"hotels_post_114493_private.catalog_epoch_is_exact_114493","result":"boolean","returns_set":false,"security_definer":true,"strict":false,"volatility":"s"}'::jsonb
 THEN RETURN NULL; END IF;
 predecessor:=jsonb_set(jsonb_set(v,ARRAY['historical_catalog','relations','55','triggers','14'],'["hotel_calendar_source_configs_external_guard","O","CREATE TRIGGER hotel_calendar_source_configs_external_guard BEFORE INSERT OR DELETE OR UPDATE ON public.hotel_calendar_source_configs FOR EACH ROW EXECUTE FUNCTION public.hotel_v2_external_calendar_guard_source()"]'::jsonb,false),ARRAY['successor_functions','3'],'{"acl":"{postgres=X/postgres}","arguments":"","config":["search_path=pg_catalog, pg_temp"],"definition":"CREATE OR REPLACE FUNCTION hotels_post_114493_private.catalog_epoch_is_exact_114493()\n RETURNS boolean\n LANGUAGE plpgsql\n STABLE SECURITY DEFINER\n SET search_path TO ''pg_catalog'', ''pg_temp''\nAS $function$\nDECLARE\n\n  v_foundation\n    hotels_published_architecture_private.foundation_certificate%rowtype;\n\n  v_contract text;\n\n  v_expected_hash text;\n\n  v_actual_hash text;\n\nBEGIN\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_published_architecture_private.foundation_certificate\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT *\n  INTO STRICT v_foundation\n\n  FROM\n    hotels_published_architecture_private.foundation_certificate\n\n  WHERE id=1;\n\n\n  /*\n   * Preserve every historical 114489 catalog invariant except\n   * the final \"helpers == actual_catalog()\" comparison.\n   *\n   * That exact comparison necessarily becomes stale after the\n   * legitimate 114493 trigger/catalog evolution.\n   */\n  IF\n    v_foundation.entrypoints->>''epoch''\n      IS DISTINCT FROM ''2''\n\n    OR v_foundation.entrypoints->>''before_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.predecessors\n        )\n\n    OR v_foundation.entrypoints->>''after_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.helpers\n        )\n\n    OR v_foundation.entrypoints->>''transformation_hash''\n      IS DISTINCT FROM\n        hotels_published_architecture_private.digest(\n          v_foundation.relation_catalog\n        )\n\n    OR r5k_catalog_proof.payment_catalog_is_exact()\n      IS DISTINCT FROM true\n\n    OR v_foundation.relation_catalog->''payment_catalog''\n      IS DISTINCT FROM\n        r5k_catalog_proof.payment_catalog()\n\n  THEN\n    RETURN false;\n  END IF;\n\n\n  IF (\n    SELECT count(*)\n    FROM\n      hotels_post_114493_private.catalog_epoch_seal_114493\n  )<>1\n  THEN\n    RETURN false;\n  END IF;\n\n\n  SELECT\n    contract_version,\n    catalog_snapshot_hash\n\n  INTO STRICT\n    v_contract,\n    v_expected_hash\n\n  FROM\n    hotels_post_114493_private.catalog_epoch_seal_114493\n\n  WHERE id=1;\n\n\n  IF v_contract\n       IS DISTINCT FROM\n       ''hotels_114493_post_conversion_catalog_v2''\n  THEN\n    RETURN false;\n  END IF;\n\n\n  v_actual_hash:=\n    hotels_published_architecture_private.digest(\n      hotels_post_114493_private.catalog_snapshot_114493()\n    );\n\n\n  RETURN\n    v_expected_hash\n      IS NOT DISTINCT FROM\n    v_actual_hash;\n\nEND\n$function$\n","identity":"hotels_post_114493_private.catalog_epoch_is_exact_114493()","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","qualified":"hotels_post_114493_private.catalog_epoch_is_exact_114493","result":"boolean","returns_set":false,"security_definer":true,"strict":false,"volatility":"s"}'::jsonb,false);
 IF hotels_published_architecture_private.digest(predecessor) IS DISTINCT FROM '9a07cc47c5c253f21f9970486cd3577f04c55b65e89892b4a17e950cf45ac0d4' THEN RETURN NULL; END IF;
 RETURN predecessor;
END
$functionx$
;

DO $gate$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 IF hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true OR hotels_post_114493_private.reviewed_pricing_receipt_chain_is_exact_114493() IS DISTINCT FROM true OR public.hotel_v2_seven_arches_payment_policy_lineage_is_exact() IS DISTINCT FROM true OR public.hotel_v2_admin_c_seven_kamares_allocation_contract_is_exact() IS DISTINCT FROM true THEN RAISE EXCEPTION 'customer cutover integrity mismatch'; END IF;
 IF has_function_privilege('anon','public.customer_get_hotel_v2_orders(uuid[])','EXECUTE') OR has_function_privilege('anon','public.customer_list_hotel_v2_orders(integer)','EXECUTE') OR has_function_privilege('anon','hotels_public_booking_114494_private.require_guest_transaction_window(uuid,text,boolean)','EXECUTE') OR NOT has_function_privilege('anon','public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'customer cutover authorization mismatch'; END IF;
END $gate$;
COMMIT;