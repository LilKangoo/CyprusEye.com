#!/usr/bin/env bash
set -euo pipefail

# Requires the user's explicitly selected synthetic-only CI run.
# Uses authentic production 114494 confirm_core/lock_inventory source,
# but all schema/quote_core/customers/inventory constraints are simulated.
[ "${HOTELS_114497_SYNTHETIC_ONLY:-}" = "YES" ] || {
  echo "STOP: synthetic-only test gate not set"; exit 2;
}
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BOOT="$ROOT/tests/integration/hotels-v2-114497-postgres-synthetic-bootstrap.sql"
MIG="$ROOT/supabase/migrations/20260811449700_hotels_v2_public_request_only_partner_accept.sql"
SETUP="$ROOT/tests/integration/hotels-v2-114497-authentic-confirm-setup.sql"
CORE="$ROOT/tests/integration/hotels-v2-114497-authentic-confirm-core-114494.sql"
BEGIN_CORE="$ROOT/tests/integration/hotels-v2-114497-authentic-begin-core-114494.sql"
BEGIN_ACCEPT="$ROOT/tests/integration/hotels-v2-114497-authentic-begin-setup-and-tests.sql"
GROUP_SETUP="$ROOT/tests/integration/hotels-v2-114497-authentic-group-setup.sql"
IMAGE="postgres:17.6-alpine"
CTR="hotel-114497-real-core-${GITHUB_RUN_ID:-local}-$$"
for f in "$BOOT" "$MIG" "$SETUP" "$CORE" "$BEGIN_CORE" "$BEGIN_ACCEPT" "$GROUP_SETUP"; do
  [ -f "$f" ] || { echo "STOP: missing $f"; exit 2; }
done
docker info >/dev/null
if docker container inspect "$CTR" >/dev/null 2>&1; then
  echo "STOP: generated Docker name is not unique";exit 2
fi
TMP="$(mktemp -d)"
started=false
cleanup() {
  if [ "$started" = true ]; then docker rm -f "$CTR" >/dev/null 2>&1 || true;fi
  rm -rf "$TMP"
}
trap cleanup EXIT

echo "===== HOTEL 114497 AUTHENTIC 114494 CORE COMPETITION ====="
echo "PRODUCTION_DATA=NONE"
echo "PRODUCTION_NETWORK=NONE"
echo "SYNTHETIC_PRICE_CORE=YES"
docker pull "$IMAGE" >/dev/null
docker run -d --name "$CTR" --network none --read-only \
  --security-opt no-new-privileges \
  --tmpfs /var/lib/postgresql/data:rw,nosuid,nodev,size=268435456 \
  --tmpfs /var/run/postgresql:rw,nosuid,nodev,size=16777216 \
  --tmpfs /tmp:rw,nosuid,nodev,size=67108864 \
  -e POSTGRES_HOST_AUTH_METHOD=trust \
  "$IMAGE" >/dev/null
started=true
ready=false
for n in $(seq 1 45);do
  if docker exec "$CTR" pg_isready -q -U postgres -d postgres;then ready=true;break;fi
  sleep 1
done
[ "$ready" = true ] || { echo "STOP: test PostgreSQL not started";exit 1; }

run_sql() {
  local path="$1"
  docker exec -i -u postgres "$CTR" psql -X -v ON_ERROR_STOP=1 \
    -q -P pager=off -U postgres -d postgres < "$path"
}
run_sql "$BOOT"
run_sql "$MIG"
run_sql "$SETUP"
run_sql "$CORE"
echo "AUTHENTIC_SHA_PINNED_114494_CORE=PASS"

# Both sessions attempt Confirm on two distinct mode-A orders for
# identical room/date. Winning request is nondeterministic by design.
run_accept() {
  local order="$1"
  docker exec -i -u postgres "$CTR" \
    psql -X -q -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -P pager=off -U postgres -d postgres <<SQL
BEGIN;
SET LOCAL statement_timeout='15s';
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
SELECT pg_sleep(0.25);
SELECT public.hotel_v2_partner_accept_request_114497(
  '$order'::uuid,
  '40000000-0000-4000-8000-000000000001'::uuid
);
COMMIT;
SQL
}
require_business_rejection() {
  local log=$1 state
  if grep -Eq 'ERROR: +P0001: hotels_114494_final_revalidation[[:space:]]*$' "$log"; then return 0; fi
  state=$(sed -nE 's/^.*ERROR: +([A-Z0-9]{5}):.*$/\1/p' "$log" | head -1)
  echo "STOP: competition loser SQLSTATE=${state:-NOT_OBSERVED}; expected final availability revalidation"
  return 1
}
run_accept '91111111-1111-4111-8111-111111111111' >"$TMP/first.log" 2>&1 & pid1=$!
run_accept '92222222-2222-4222-8222-222222222222' >"$TMP/second.log" 2>&1 & pid2=$!
result1=0;result2=0
wait "$pid1" || result1=$?
wait "$pid2" || result2=$?

if [ "$result1" -eq 0 ] && [ "$result2" -ne 0 ];then
  require_business_rejection "$TMP/second.log"
  echo "FIRST_CONFIRMATION=COMMITTED"
  echo "SECOND_CONFIRMATION=BLOCKED"
elif [ "$result1" -ne 0 ] && [ "$result2" -eq 0 ];then
  require_business_rejection "$TMP/first.log"
  echo "FIRST_CONFIRMATION=BLOCKED"
  echo "SECOND_CONFIRMATION=COMMITTED"
else
  echo "STOP: expected one success and one rejected overlap, got $result1/$result2"
  exit 1
fi

WIN="$(docker exec -u postgres "$CTR" psql -X -qAt -v ON_ERROR_STOP=1 \
  -U postgres -d postgres -c "
  SELECT
    (SELECT count(*) FROM hotels_public_booking_114494_private.orders
      WHERE status='confirmed')=1
    AND (SELECT count(*) FROM hotels_public_booking_114494_private.orders
      WHERE status='request_pending')=1
    AND (SELECT count(*) FROM public.hotel_bookings
      WHERE status='confirmed')=1
    AND (SELECT count(*) FROM public.hotel_booking_room_allocations)=1
    AND (SELECT count(*) FROM public.hotel_inventory_commitments)=2
    AND (SELECT count(*) FROM public.hotel_inventory_holds)=0
    AND (SELECT count(*) FROM hotels_public_booking_114494_private.orders
      WHERE mode<>'A')=0;
  ")"
if [ "$WIN" != "t" ];then
  echo "STOP: persisted synthetic inventory does not match one approved stay"
  exit 1
fi
echo "COMPETING_SAME_ROOM_APPROVALS=ONE_ONLY_PASS"
echo "AUTHENTIC_LOCK_INVENTORY_AND_CONFIRM_CORE=PASS"
run_sql "$BEGIN_CORE"
echo "AUTHENTIC_SHA_PINNED_114494_BEGIN_CORE=PASS"
run_sql "$ROOT/tests/integration/hotels-v2-114497-notification-sink.sql"
# Keep the real insert trigger unchanged, importing no other product trigger.
awk '/^CREATE OR REPLACE FUNCTION public\.trg_enqueue_customer_received_hotel_booking\(\)/{ok=1}
  ok{print} ok && /^  EXECUTE FUNCTION public\.trg_enqueue_customer_received_hotel_booking\(\);$/{exit}' \
  "$ROOT/supabase/migrations/061_customer_received_notifications.sql" > "$TMP/customer-trigger.sql"
[[ "$(shasum -a 256 "$TMP/customer-trigger.sql" | cut -d' ' -f1)" == 088f524b262f51e36e4891532467803876ea5f8c5df3cf36fcb8f0c30cb03746 ]] || exit 2
run_sql "$TMP/customer-trigger.sql"
run_sql "$BEGIN_ACCEPT"
echo "AUTHENTIC_BEGIN_CORE_IDEMPOTENCY_AND_NO_PAYMENT=PASS"

run_sql "$GROUP_SETUP"
run_accept '95555555-5555-4555-8555-555555555555' >"$TMP/group1.log" 2>&1 & gpid1=$!
run_accept '96666666-6666-4666-8666-666666666666' >"$TMP/group2.log" 2>&1 & gpid2=$!
group1=0;group2=0
wait "$gpid1" || group1=$?
wait "$gpid2" || group2=$?
if { [ "$group1" -eq 0 ] && [ "$group2" -ne 0 ]; } ||
   { [ "$group1" -ne 0 ] && [ "$group2" -eq 0 ]; }; then
  loser="$TMP/group1.log"
  if [ "$group1" -eq 0 ]; then loser="$TMP/group2.log"; fi
  require_business_rejection "$loser"
  echo "COMPETING_5_GUEST_TWO_ROOM_APPROVALS=ONE_ONLY_PASS"
else
  echo "STOP: both-room competition expected one winner, got $group1/$group2"
  exit 1
fi

BUNDLE="$(docker exec -u postgres "$CTR" psql -X -qAt -v ON_ERROR_STOP=1   -U postgres -d postgres -c "
  WITH confirmed_group AS (
    SELECT o.booking_id FROM hotels_public_booking_114494_private.orders o
    JOIN public.hotel_bookings b ON b.id=o.booking_id
    WHERE b.arrival_date='2027-06-10' AND o.mode='A' AND o.status='confirmed'
  )
  SELECT (SELECT count(*) FROM confirmed_group)=1
    AND (SELECT count(*) FROM public.hotel_booking_room_allocations a
      JOIN confirmed_group g ON g.booking_id=a.booking_id)=2
    AND (SELECT count(*) FROM public.hotel_inventory_commitments c
      WHERE c.stay_date IN ('2027-06-10','2027-06-11'))=4
    AND (SELECT sum(x) FROM (
      SELECT unnest(a.allocated_guest_counts)::int AS x
      FROM public.hotel_booking_room_allocations a
      JOIN confirmed_group g ON g.booking_id=a.booking_id) z)=5
    AND (SELECT sum(x) FROM (
      SELECT unnest(a.pricing_guest_counts)::int AS x
      FROM public.hotel_booking_room_allocations a
      JOIN confirmed_group g ON g.booking_id=a.booking_id) z)=4
    AND (SELECT count(*) FROM public.hotel_inventory_commitments)=6
    AND (SELECT count(*) FROM hotels_public_booking_114494_private.payment_jobs)=0;
  ")"
if [ "$BUNDLE" != "t" ]; then
  echo "STOP: 5-person group allocation or calendar inventory invariant failed"
  exit 1
fi
echo "FIVE_GUESTS_TWO_ROOMS_ALLOCATED_3_PLUS_2_PRICE_2_PLUS_2=PASS"
echo "AUTHENTIC_114494_GROUP_ATOMICITY=PASS"

# Race two decisions for the SAME order, using the original pinned confirm_core
# and the real new decline RPC. No production table, customer or payment transport.
run_sql "$ROOT/tests/integration/hotels-v2-114497-authentic-decision-race-seed.sql"
run_decline() {
  local order="$1"
  docker exec -i -u postgres "$CTR" \
    psql -X -q -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -P pager=off -U postgres -d postgres <<SQL
BEGIN;
SET LOCAL statement_timeout='15s';
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
SELECT pg_sleep(0.25);
SELECT public.hotel_v2_partner_decline_request_114497(
  '$order'::uuid,'40000000-0000-4000-8000-000000000001'::uuid,'Synthetic no availability');
COMMIT;
SQL
}
decision_order='99999999-9999-4999-8999-999999999991'
run_accept "$decision_order" >"$TMP/decision-accept.log" 2>&1 & apid=$!
run_decline "$decision_order" >"$TMP/decision-decline.log" 2>&1 & dpid=$!
accept_rc=0;decline_rc=0
wait "$apid" || accept_rc=$?
wait "$dpid" || decline_rc=$?
if [ "$accept_rc" -eq 0 ] && [ "$decline_rc" -ne 0 ];then
  grep -Eq 'ERROR: +PT409: hotels_114497_decline_not_pending_unpaid[[:space:]]*$' "$TMP/decision-decline.log" || { echo "STOP: unexpected decline loser";exit 1; }
  expected='confirmed'
elif [ "$accept_rc" -ne 0 ] && [ "$decline_rc" -eq 0 ];then
  grep -Eq 'ERROR: +(42501: hotels_114497_acceptance_denied|P0001: hotels_114494_terminal_order)[[:space:]]*$' "$TMP/decision-accept.log" || { echo "STOP: unexpected accept loser";exit 1; }
  expected='declined'
else
  echo "STOP: same-order competing decisions must have exactly one winner, got $accept_rc/$decline_rc"
  exit 1
fi
DECISION="$(docker exec -u postgres "$CTR" psql -X -qAt -v ON_ERROR_STOP=1 \
  -U postgres -d postgres -c "
  SELECT o.status='$expected'
   AND b.status=CASE WHEN o.status='confirmed' THEN 'confirmed' ELSE 'cancelled' END
   AND (SELECT count(*) FROM public.hotel_booking_room_allocations a WHERE a.booking_id=b.id)
      =CASE WHEN o.status='confirmed' THEN 1 ELSE 0 END
   AND (SELECT count(*) FROM public.hotel_inventory_commitments c JOIN public.hotel_booking_room_allocations a
     ON a.id=c.booking_allocation_id WHERE a.booking_id=b.id)
      =CASE WHEN o.status='confirmed' THEN 2 ELSE 0 END
   AND (SELECT f.status FROM public.partner_service_fulfillments f WHERE f.resource_type='hotels' AND f.booking_id=b.id)
      =CASE WHEN o.status='declined' THEN 'rejected' ELSE 'pending_acceptance' END
   AND (SELECT count(*) FROM public.partner_audit_log WHERE metadata->>'order_id'=o.id::text)
      =CASE WHEN o.status='declined' THEN 1 ELSE 0 END
   AND NOT EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.payment_jobs WHERE order_id=o.id)
   AND o.hold_id IS NULL AND o.paid_at IS NULL
  FROM hotels_public_booking_114494_private.orders o JOIN public.hotel_bookings b ON b.id=o.booking_id
  WHERE o.id='$decision_order';
  ")"
[ "$DECISION" = t ] || { echo "STOP: same-order terminal state/inventory mismatch";exit 1; }
echo "AUTHENTIC_CONFIRM_VS_DECLINE_ONE_WINNER=PASS"
echo "DECISION_PAYMENT_JOBS_ZERO=PASS"

# Stage42: do not certify a pause while a request transaction is still in flight.
# This runs ONLY in the synthetic, network-isolated container created above.
docker exec -i -u postgres "$CTR" psql -X -1 -v ON_ERROR_STOP=1 -q -P pager=off -U postgres -d postgres < "$ROOT/supabase/migrations/20261207233433_hotels_v2_stage42_request_gate_serialization.sql"
gate_psql() {
  docker exec -i -u postgres "$CTR" psql -X -qAt -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -U postgres -d postgres "$@"
}
gate_psql -c "UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true WHERE singleton;" >/dev/null
gate_psql >"$TMP/gate-holder.log" 2>&1 <<'SQL' & gate_pid=$!
BEGIN;
SET LOCAL application_name='stage42_gate_holder';
SET LOCAL statement_timeout='20s';
SELECT hotels_public_booking_114497_private.require_request_only();
SELECT pg_sleep(8);
COMMIT;
SQL
gate_locked=false
for attempt in $(seq 1 40); do
  if [ "$(gate_psql -c "SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE application_name='stage42_gate_holder' AND state='active' AND wait_event='PgSleep')")" = t ]; then
    gate_locked=true;break
  fi
  sleep 0.1
done
[ "$gate_locked" = true ] || { echo "STOP: Stage42 guard holder not established";exit 1; }
if gate_psql >"$TMP/gate-pause.log" 2>&1 <<'SQL'
BEGIN;
SET LOCAL lock_timeout='500ms';
UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=false WHERE singleton;
COMMIT;
SQL
then
  echo "STOP: request gate disabled while an admitted transaction held the guard";exit 1
fi
grep -Eq 'ERROR: +55P03:' "$TMP/gate-pause.log" || { echo "STOP: unexpected gate pause error";exit 1; }
wait "$gate_pid" || { echo "STOP: admitted guard transaction failed";exit 1; }
gate_psql -c "UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=false WHERE singleton;" >/dev/null
if gate_psql -c "SELECT hotels_public_booking_114497_private.require_request_only()" >"$TMP/gate-denied.log" 2>&1; then
  echo "STOP: disabled request gate admitted another transaction";exit 1
fi
grep -Eq 'ERROR: +42501: hotels_114497_requests_not_enabled[[:space:]]*$' "$TMP/gate-denied.log" || { echo "STOP: unexpected disabled gate error";exit 1; }
echo "REQUEST_GATE_PAUSE_SERIALIZATION=PASS"
gate_psql -c "UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=true WHERE singleton;" >/dev/null
gate_psql <<'SQL'
BEGIN READ ONLY;
SELECT hotels_public_booking_114497_private.require_request_only();
ROLLBACK;
SQL
gate_psql -c "UPDATE hotels_public_booking_114497_private.request_mode_gate SET request_mode_enabled=false WHERE singleton;" >/dev/null
echo "REQUEST_GATE_READ_ONLY_COMPATIBILITY=PASS"

# Isolated second database for automatic Mode B; no production actors, calendar or transport.
docker exec -u postgres "$CTR" createdb -U postgres hotels_stage42_auto_rehearsal
auto_sql() {
  docker exec -i -u postgres "$CTR" psql -X -v ON_ERROR_STOP=1 -q -P pager=off -U postgres -d hotels_stage42_auto_rehearsal
}
# Roles already exist at cluster level, from the first isolated fixture.
sed -E '/^CREATE ROLE (anon|authenticated|service_role) NOLOGIN;$/d' "$BOOT" | auto_sql
auto_sql < "$MIG"
auto_sql < "$ROOT/tests/integration/hotels-v2-paid-v1-native-fixture.sql"
auto_sql < "$CORE"
auto_sql < "$BEGIN_CORE"
docker exec -i -u postgres "$CTR" psql -X -1 -v ON_ERROR_STOP=1 -q -P pager=off -U postgres -d hotels_stage42_auto_rehearsal < "$ROOT/supabase/migrations/20261208001633_hotels_v2_stage42_auto_mode_b.sql"
auto_sql < "$ROOT/tests/integration/hotels-v2-stage42-auto-b-synthetic.sql"
echo "STAGE42_AUTO_B_NO_PAYMENT_SYNTHETIC=PASS"

# Reuse the same isolated database and existing lifecycle fixtures. Payment
# worker must not be used by Mode B; the sentinel fails on any invocation.
auto_sql < "$ROOT/supabase/manual/hotels_v2_paid_release_v1_candidate.sql"
auto_sql < "$ROOT/tests/integration/hotels-v2-cancel-v1-native-fixture.sql"
auto_sql <<'SQL'
CREATE FUNCTION public.hotel_v2_service_claim_paid_job_v2() RETURNS jsonb
LANGUAGE plpgsql AS $f$ BEGIN RAISE EXCEPTION 'synthetic_auto_b_must_not_claim_payment'; END $f$;
CREATE FUNCTION hotels_public_booking_114494_private.require_service()
RETURNS void LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $f$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION USING errcode='42501',message='hotels_114494_trusted_service_required'; END IF;
END $f$;
CREATE FUNCTION public.hotel_v2_public_booking_status_114494(p_order_id uuid,p_lookup_token text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog' AS $f$
BEGIN
 PERFORM hotels_public_booking_114494_private.require_safety();
 PERFORM hotels_public_booking_114494_private.require_quote(p_order_id,p_lookup_token);
 RETURN hotels_public_booking_114494_private.status_core(p_order_id);
END $f$;
REVOKE ALL ON FUNCTION public.hotel_v2_public_booking_status_114494(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.hotel_v2_public_booking_status_114494(uuid,text) TO anon,authenticated;
CREATE TABLE public.partners(id uuid PRIMARY KEY,status text NOT NULL,email text,notification_email text);
INSERT INTO public.partners VALUES('40000000-0000-4000-8000-000000000001','active','partner-fallback@example.invalid','partner@example.invalid');
SQL
auto_sql < "$ROOT/supabase/manual/hotels_v2_confirmed_cancellation_v1_candidate.sql"
auto_sql < "$ROOT/supabase/manual/hotels_v2_stay_notice_v1_candidate.sql"
docker exec -i -u postgres "$CTR" psql -X -1 -v ON_ERROR_STOP=1 -q -P pager=off -U postgres -d hotels_stage42_auto_rehearsal < "$ROOT/supabase/migrations/20261208001640_hotels_v2_stage42_auto_mode_b_integration.sql"
auto_sql < "$ROOT/tests/integration/hotels-v2-stage42-auto-b-lifecycle-synthetic.sql"
echo "STAGE42_AUTO_B_LIFECYCLE_SYNTHETIC=PASS"

echo "SIMULATED_CALENDAR_PRICE_AND_CONSTRAINTS=YES"
echo "FULL_REAL_114494_INTEGRATION=NOT_TESTED"
echo "PRODUCTION_CHANGES=NONE"
echo "===== AUTHENTIC CORE TEST COMPLETE ====="
