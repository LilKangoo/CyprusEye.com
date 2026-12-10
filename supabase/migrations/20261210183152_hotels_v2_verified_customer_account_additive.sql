BEGIN;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='30s';
DO $gate$
BEGIN
 IF to_regnamespace('hotels_v2_customer_account_private') IS NOT NULL OR to_regprocedure('public.customer_list_hotel_v2_orders(integer)') IS NOT NULL THEN
  RAISE EXCEPTION 'customer account foundation already installed';
 END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $gate$;
CREATE SCHEMA hotels_v2_customer_account_private;
REVOKE ALL ON SCHEMA hotels_v2_customer_account_private FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA hotels_v2_customer_account_private TO authenticated;

-- One permanent owner binding per V2 order, independent of email changes.
-- Deliberately no FK to auth.users: account deletion must not reopen an order
-- for automatic claiming by a newly registered account with the same email.
-- No modification to booking, quote, hold, order or payment tables.
CREATE TABLE hotels_v2_customer_account_private.order_owners (
  order_id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  claimed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE hotels_v2_customer_account_private.order_owners ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE hotels_v2_customer_account_private.order_owners FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION hotels_v2_customer_account_private.verified_email()
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path TO pg_catalog
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_jwt_email text := nullif(lower(btrim(auth.jwt()->>'email')), '');
  v_session text := auth.jwt()->>'session_id';
BEGIN
  IF v_uid IS NULL OR v_jwt_email IS NULL OR v_session IS NULL THEN
    RAISE EXCEPTION USING errcode='42501', message='hotel_v2_customer_account_auth_required';
  END IF;
  -- Check live Auth state, not just a JWT or a client-supplied email.
  -- Lock the account row during the claim to avoid a concurrent email change.
  SELECT lower(btrim(u.email)) INTO v_email
  FROM auth.users u
  WHERE u.id=v_uid AND u.email_confirmed_at IS NOT NULL
    AND u.deleted_at IS NULL AND u.is_anonymous IS FALSE
    AND (u.banned_until IS NULL OR u.banned_until <= clock_timestamp())
    AND lower(btrim(u.email))=v_jwt_email
    AND EXISTS (
      SELECT 1 FROM auth.sessions s
      WHERE s.user_id=u.id AND s.id::text=v_session
        AND (s.not_after IS NULL OR s.not_after>clock_timestamp())
    )
  FOR SHARE OF u;
  IF NOT FOUND OR v_email IS NULL THEN
    RAISE EXCEPTION USING errcode='42501', message='hotel_v2_customer_account_verified_email_required';
  END IF;

  -- Fail closed on ambiguous normalized email ownership (e.g. SSO identities).
  IF EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id<>v_uid AND u.deleted_at IS NULL AND u.is_anonymous IS FALSE
      AND u.email_confirmed_at IS NOT NULL AND lower(btrim(u.email))=v_email
  ) THEN
    RAISE EXCEPTION USING errcode='42501', message='hotel_v2_customer_account_ambiguous_email';
  END IF;

  RETURN v_email;
END;
$function$;
REVOKE ALL ON FUNCTION hotels_v2_customer_account_private.verified_email() FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION hotels_v2_customer_account_private.list_orders(p_limit integer)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE SECURITY DEFINER
SET search_path TO pg_catalog
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_result jsonb;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 200 THEN
    RAISE EXCEPTION USING errcode='22023', message='hotel_v2_customer_account_invalid_limit';
  END IF;

  v_email := hotels_v2_customer_account_private.verified_email();

  -- A booking made for someone else is owned by the verified booking email,
  -- not necessarily by orders.actor_id (the person submitting the form).
  -- Any explicit existing booking owner/creator must also agree.
  -- Limit claims and reads to the same deterministically sorted scope.
  INSERT INTO hotels_v2_customer_account_private.order_owners(order_id,user_id)
  SELECT o.id,v_uid
  FROM hotels_public_booking_114494_private.orders o
  JOIN public.hotel_bookings b ON b.id=o.booking_id
  JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
  LEFT JOIN hotels_v2_customer_account_private.order_owners own ON own.order_id=o.id
  WHERE lower(btrim(b.customer_email))=v_email
    AND (b.user_id IS NULL OR b.user_id=v_uid)
    AND (b.created_by IS NULL OR b.created_by=v_uid)
    AND (own.order_id IS NULL OR own.user_id=v_uid)
  ORDER BY o.created_at DESC,o.id
  LIMIT p_limit
  ON CONFLICT (order_id) DO NOTHING;

  -- Recheck permanent ownership after insertion; a concurrent claim cannot
  -- replace an owner. Build a strict allowlist, not the raw booking/quote rows.
  SELECT coalesce(jsonb_agg(x.payload ORDER BY x.created_at DESC,x.order_id),'[]'::jsonb)
  INTO v_result
  FROM (
    SELECT o.created_at,o.id AS order_id,
      jsonb_build_object(
        'order_id',o.id,
        'booking_id',b.id,
        'status',o.status,
        'mode',o.mode,
        'created_at',o.created_at,
        'confirmed_at',o.confirmed_at,
        'hotel_id',b.hotel_id,
        'hotel_slug',coalesce(b.hotel_slug,h.slug),
        'hotel_name',coalesce(b.hotel_name,h.title_i18n,h.title),
        'hotel_cover_image_url',h.cover_image_url,
        'customer_name',b.customer_name,
        'customer_email',b.customer_email,
        'arrival_date',b.arrival_date,
        'departure_date',b.departure_date,
        'nights',b.nights,
        'num_adults',b.num_adults,
        'num_children',b.num_children,
        'room_type_name',b.room_type_name,
        'rooms',coalesce((
          SELECT jsonb_agg(jsonb_build_object(
            'room_type_id',rt.id,
            'name',rt.name_i18n,
            'units',item.value->'units'
          ) ORDER BY item.ordinality)
          FROM jsonb_array_elements(q.authority->'allocation') WITH ORDINALITY AS item(value,ordinality)
          JOIN public.hotel_room_types rt
            ON rt.id::text=item.value->>'room_type_id' AND rt.hotel_id=b.hotel_id
        ),'[]'::jsonb),
        'currency',q.authority->'currency',
        'total_price',q.authority->'gross',
        'base_total',q.authority->'base_total',
        'extras_total',q.authority->'extras_total',
        'discount_amount',q.authority#>'{coupon,discount_amount}',
        'coupon_code',q.authority#>'{coupon,code}',
        'payment_recorded_at',o.paid_at
      ) AS payload
    FROM hotels_public_booking_114494_private.orders o
    JOIN public.hotel_bookings b ON b.id=o.booking_id
    JOIN hotels_public_booking_114494_private.quotes q ON q.id=o.id
    JOIN hotels_v2_customer_account_private.order_owners own
      ON own.order_id=o.id AND own.user_id=v_uid
    LEFT JOIN public.hotels h ON h.id=b.hotel_id
    WHERE lower(btrim(b.customer_email))=v_email
      AND (b.user_id IS NULL OR b.user_id=v_uid)
      AND (b.created_by IS NULL OR b.created_by=v_uid)
    ORDER BY o.created_at DESC,o.id
    LIMIT p_limit
  ) x;
  RETURN v_result;
END;
$function$;
REVOKE ALL ON FUNCTION hotels_v2_customer_account_private.list_orders(integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION hotels_v2_customer_account_private.list_orders(integer) TO authenticated;

-- The public RPC is SECURITY INVOKER; privileged access remains private.
-- Authenticated receives no direct privileges on the ownership table.
CREATE FUNCTION public.customer_list_hotel_v2_orders(p_limit integer DEFAULT 100)
RETURNS jsonb LANGUAGE sql VOLATILE SECURITY INVOKER
SET search_path TO pg_catalog
AS $function$
  SELECT hotels_v2_customer_account_private.list_orders(p_limit);
$function$;
REVOKE ALL ON FUNCTION public.customer_list_hotel_v2_orders(integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.customer_list_hotel_v2_orders(integer) TO authenticated;


COMMIT;
