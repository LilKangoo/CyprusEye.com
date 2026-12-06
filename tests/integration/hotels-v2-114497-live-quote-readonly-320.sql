\set ON_ERROR_STOP on
-- PR #191 evidence only. Execute via psql with a read-only, scoped operator connection.
-- No token/credential stored here; do not print customer records.
-- Real installed 114494 quote_core and independent price-product resolver.
-- No 114497 functions are required; this is NOT a booking/Partner certification.
-- The availability counts reflect only the snapshot at execution time.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '55s';
SET LOCAL lock_timeout = '2s';
SET LOCAL TIME ZONE 'UTC';

WITH
rooms AS MATERIALIZED (
  SELECT id FROM public.hotel_room_types
  WHERE hotel_id='9b6d99a0-923a-4fbc-be54-c066e856e6ca'::uuid AND status='active'
),
inputs AS MATERIALIZED (
  SELECT a.arrival, dur.nights, p.guests, age.age AS child_age,
    jsonb_build_object(
      'hotel_id','9b6d99a0-923a-4fbc-be54-c066e856e6ca',
      'arrival_date',a.arrival::text,
      'departure_date',(a.arrival+dur.nights)::text,
      'adults',p.guests-(age.age>0)::int,
      'child_ages',CASE WHEN age.age=0 THEN '[]'::jsonb ELSE jsonb_build_array(age.age) END,
      'room_type_id',CASE WHEN p.guests<=4 THEN r.id ELSE NULL::uuid END,
      'selected_extra_ids','[]'::jsonb
    ) AS req
  FROM (VALUES(date '2027-04-10'),(date '2027-06-10')) a(arrival)
  CROSS JOIN (VALUES(2),(6),(7),(13),(14)) dur(nights)
  CROSS JOIN generate_series(1,8) p(guests)
  CROSS JOIN LATERAL unnest(
    CASE WHEN p.guests=1 THEN ARRAY[0] ELSE ARRAY[0,15,17] END
  ) age(age)
  LEFT JOIN rooms r ON p.guests<=4
  WHERE p.guests>4 OR r.id IS NOT NULL
),
quotes AS MATERIALIZED (
  SELECT i.*,hotels_public_booking_114494_private.quote_core(i.req) AS q
  FROM inputs i
),
quote_checks AS MATERIALIZED (
  SELECT quotes.*,
    (SELECT count(*) FROM jsonb_array_elements(q->'allocation')) AS allocation_count,
    (SELECT count(DISTINCT x->>'room_type_id') FROM jsonb_array_elements(q->'allocation') x) AS distinct_rooms,
    (SELECT sum((x->>'allocated_guests')::int) FROM jsonb_array_elements(q->'allocation') x) AS assigned_guests,
    (SELECT sum((x->>'stay_total')::numeric) FROM jsonb_array_elements(q->'allocation') x) AS assigned_total
  FROM quotes
),
parts AS MATERIALIZED (
  SELECT q.arrival,q.nights,p.value AS item
  FROM quotes q CROSS JOIN LATERAL jsonb_array_elements(q.q->'allocation') p(value)
),
priced_parts AS MATERIALIZED (
  SELECT parts.*,
    public.hotel_v2_admin_c_resolve_price_product(
      (item->>'room_rate_id')::uuid,arrival,arrival+nights,
      (item->>'pricing_guests')::integer
    ) AS price
  FROM parts
),
results AS (
  SELECT
    (SELECT count(*) FROM quote_checks) AS cases,
    (SELECT count(*) FROM quote_checks
      WHERE q->>'mode'='A' AND q->'due_now'='0'::jsonb AND q->>'currency'='EUR') AS mode_a_zero_due,
    (SELECT count(*) FROM quote_checks
      WHERE allocation_count=CASE WHEN guests<=4 THEN 1 ELSE 2 END
        AND distinct_rooms=allocation_count AND assigned_guests=guests) AS allocations_ok,
    (SELECT count(*) FROM quote_checks
      WHERE assigned_total=(q->>'base_total')::numeric
        AND (q->>'gross')::numeric=(q->>'base_total')::numeric+(q->>'extras_total')::numeric) AS totals_ok,
    (SELECT count(*) FROM quote_checks WHERE q->'available'='true'::jsonb) AS available_at_snapshot,
    (SELECT count(*) FROM quote_checks WHERE q->'available'='false'::jsonb) AS unavailable_at_snapshot,
    (SELECT count(*) FROM quote_checks WHERE q->'available' IS NULL
      OR q->'due_now' IS NULL OR q->'allocation' IS NULL) AS missing_essential_fields,
    (SELECT count(*) FROM priced_parts) AS room_price_components,
    (SELECT count(*) FROM priced_parts WHERE price->'ok'='true'::jsonb) AS resolvers_ok,
    (SELECT count(*) FROM priced_parts WHERE price->'total'=item->'stay_total') AS resolved_totals_ok,
    (SELECT count(*) FROM priced_parts
      WHERE price->'nightly_breakdown'=item->'nightly_breakdown') AS nightly_breakdowns_ok
)
SELECT results.*,
  CASE WHEN cases=320 AND mode_a_zero_due=320 AND allocations_ok=320
    AND totals_ok=320 AND missing_essential_fields=0
    AND room_price_components=440 AND resolvers_ok=440
    AND resolved_totals_ok=440 AND nightly_breakdowns_ok=440
    THEN 'PASS' ELSE 'FAIL' END AS read_only_quote_parity,
  1/CASE WHEN cases=320 AND mode_a_zero_due=320 AND allocations_ok=320
    AND totals_ok=320 AND missing_essential_fields=0
    AND room_price_components=440 AND resolvers_ok=440
    AND resolved_totals_ok=440 AND nightly_breakdowns_ok=440
    THEN 1 ELSE 0 END AS fail_closed
FROM results;

DO $negative$
DECLARE
  v_hotel_id constant uuid:='9b6d99a0-923a-4fbc-be54-c066e856e6ca';
  room_id uuid;
  req jsonb;
BEGIN
  SELECT id INTO STRICT room_id FROM public.hotel_room_types
  WHERE hotel_id=v_hotel_id AND status='active' ORDER BY code LIMIT 1;
  req:=jsonb_build_object('hotel_id',v_hotel_id,
    'arrival_date','2027-04-10','departure_date','2027-04-11',
    'adults',2,'child_ages','[]'::jsonb,
    'room_type_id',room_id,'selected_extra_ids','[]'::jsonb);
  BEGIN
    PERFORM hotels_public_booking_114494_private.quote_core(req);
    RAISE EXCEPTION 'ONE_NIGHT_WAS_ACCEPTED';
  EXCEPTION WHEN invalid_parameter_value THEN
    IF SQLERRM <> 'hotels_114494_invalid_stay' THEN RAISE; END IF;
  END;
  req:=jsonb_build_object('hotel_id',v_hotel_id,
    'arrival_date','2027-04-10','departure_date','2027-04-12',
    'adults',1,'child_ages','[14]'::jsonb,
    'room_type_id',room_id,'selected_extra_ids','[]'::jsonb);
  BEGIN
    PERFORM hotels_public_booking_114494_private.quote_core(req);
    RAISE EXCEPTION 'CHILD_AGE_14_WAS_ACCEPTED';
  EXCEPTION WHEN invalid_parameter_value THEN
    IF SQLERRM <> 'hotels_114494_child_policy' THEN RAISE; END IF;
  END;
END $negative$;
SELECT 'PASS: 1-night stay and age-14 child both rejected' AS negative_contract;
ROLLBACK;
