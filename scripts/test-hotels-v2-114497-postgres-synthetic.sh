#!/usr/bin/env bash
set -euo pipefail

# This script tests ONLY the new SQL against synthetic copies of 114494
# signatures in a freshly created, network-isolated PostgreSQL 17.6 container.
# It cannot test production Hotels V2 prices, actual inventory, or real JWT RLS.
[ "${HOTELS_114497_SYNTHETIC_ONLY:-}" = "YES" ] || {
  echo "STOP: set HOTELS_114497_SYNTHETIC_ONLY=YES"
  exit 2
}

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MIGRATION="$ROOT/supabase/migrations/20260811449700_hotels_v2_public_request_only_partner_accept.sql"
BOOT="$ROOT/tests/integration/hotels-v2-114497-postgres-synthetic-bootstrap.sql"
ASSERT="$ROOT/tests/integration/hotels-v2-114497-postgres-synthetic-assert.sql"
IMAGE="postgres:17.6-alpine"
CTR="hotels-114497-synthetic-${GITHUB_RUN_ID:-local}-$$"

for required in "$MIGRATION" "$BOOT" "$ASSERT"; do
  [ -f "$required" ] || { echo "STOP: missing tracked test file: $required"; exit 2; }
done
docker info >/dev/null
if docker container inspect "$CTR" >/dev/null 2>&1; then
  echo "STOP: generated container name already in use"
  exit 2
fi

started=false
cleanup() {
  if [ "$started" = true ]; then
    docker rm -f "$CTR" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

echo "===== HOTELS 114497 / EPHEMERAL POSTGRES CONTRACT ====="
echo "DATABASE=NEW_SYNTHETIC_ONLY"
echo "POSTGRES_IMAGE=$IMAGE"
echo "NETWORK=NONE"
echo "HOST_PORTS=NONE"
echo "PRODUCTION_CONNECTIONS=NONE"

docker pull "$IMAGE" >/dev/null
docker run -d \
  --name "$CTR" \
  --network none \
  --read-only \
  --security-opt no-new-privileges \
  --tmpfs /var/lib/postgresql/data:rw,nosuid,nodev,size=268435456 \
  --tmpfs /var/run/postgresql:rw,nosuid,nodev,size=16777216 \
  --tmpfs /tmp:rw,nosuid,nodev,size=67108864 \
  -e POSTGRES_HOST_AUTH_METHOD=trust \
  "$IMAGE" >/dev/null
started=true

ready=false
for attempt in $(seq 1 45); do
  # The image briefly starts a temporary server during initialization.
  # Wait for the final postgres PID 1, not that transient socket.
  if docker exec "$CTR" sh -c 'test "$(cat /proc/1/comm)" = postgres && pg_isready -q -U postgres -d postgres'; then
    ready=true
    break
  fi
  sleep 1
done
[ "$ready" = true ] || { echo "STOP: disposable Postgres did not start"; exit 1; }

run_sql() {
  local label="$1" path="$2"
  echo "===== $label ====="
  docker exec -i -u postgres "$CTR" \
    psql -X -v ON_ERROR_STOP=1 -P pager=off -U postgres -d postgres \
    < "$path"
}

run_sql "SYNTHETIC SCHEMA BOOTSTRAP" "$BOOT"

# Assert the exact migration aborts atomically without its certified predecessor.
# These DELETE/INSERT statements affect only this new disposable synthetic DB.
docker exec -u postgres "$CTR" psql -X -qAt -v ON_ERROR_STOP=1   -U postgres -d postgres   -c "DELETE FROM supabase_migrations.schema_migrations WHERE version='20260811449400';" >/dev/null

if GATE_OUTPUT="$(docker exec -i -u postgres "$CTR"     psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres < "$MIGRATION" 2>&1)"; then
  echo "STOP: MIGRATION_ACCEPTED_MISSING_PREDECESSOR"
  exit 1
fi
if ! grep -Fq "hotels_114497_release_preflight_failed" <<< "$GATE_OUTPUT"; then
  echo "STOP: MIGRATION_FAILED_FOR_WRONG_REASON"
  exit 1
fi
ROLLED_BACK="$(docker exec -u postgres "$CTR"   psql -X -qAt -v ON_ERROR_STOP=1 -U postgres -d postgres   -c "SELECT to_regnamespace('hotels_public_booking_114497_private') IS NULL
    AND to_regprocedure('public.hotel_v2_public_begin_request_114497(uuid,text,jsonb)') IS NULL;")"
if [ "$ROLLED_BACK" != "t" ]; then
  echo "STOP: MISSING_PREDECESSOR_DID_NOT_ROLL_BACK"
  exit 1
fi
echo "MISSING_PREDECESSOR_DENIED_WITH_ZERO_CATALOG_CHANGES=PASS"

docker exec -u postgres "$CTR" psql -X -qAt -v ON_ERROR_STOP=1   -U postgres -d postgres   -c "INSERT INTO supabase_migrations.schema_migrations(version) VALUES('20260811449400');" >/dev/null

run_sql "EXACT TRACKED 114497 MIGRATION" "$MIGRATION"
# The exact candidate must be applied before the current inbox assertions.
docker exec -i -u postgres "$CTR" psql -X -1 -v ON_ERROR_STOP=1 -q -P pager=off -U postgres -d postgres < "$ROOT/supabase/migrations/20261207235258_hotels_v2_stage42_pending_contact_privacy.sql"
run_sql "AUTH, ACL AND A-ONLY ROUTE ASSERTIONS" "$ASSERT"
run_sql "SCOPED DECLINE, LEGACY INTERLOCK AND TERMINAL STATUS" "$ROOT/tests/integration/hotels-v2-114497-decline-synthetic.sql"

# The real-schema gate must reject an empty predecessor before any writes.
docker exec -u postgres "$CTR" createdb -U postgres hotels114497_rehearsal
if native_error=$(docker exec -i -u postgres "$CTR" psql -X -q -v ON_ERROR_STOP=1 \
  -U postgres -d hotels114497_rehearsal < "$ROOT/tests/integration/hotels-v2-114497-native-price-gate.sql" 2>&1); then
  echo "STOP: native gate accepted empty DB"; exit 1
fi
[[ "$native_error" == *"native_source_not_verified: require_safety()"* ]] || { echo "STOP: wrong failure at native gate"; exit 1; }
echo "NATIVE_GATE_DENIES_EMPTY_DATABASE=PASS"


# Isolated regression for the exact optional-referral guard installed on production.
# Reproduces the PL/pgSQL unassigned-record error before applying the tracked
# migration, then checks absent, matching and mismatching referral paths.
docker exec -u postgres "$CTR" createdb -U postgres hotels_referral_guard
{
  cat <<'SQL'
CREATE SCHEMA hotels_public_booking_114494_private;
CREATE FUNCTION hotels_public_booking_114494_private.begin_core(p_id uuid,p_token text,p_customer jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog' AS $fixture$
DECLARE ref_code text:=p_customer->>'referral_code'; ref_match record; saved record;
BEGIN
 SELECT (p_customer->>'saved_referrer')::uuid AS referral_referrer_user_id INTO saved;
 IF ref_code IS NOT NULL THEN
  SELECT '11111111-1111-4111-8111-111111111111'::uuid AS referrer_user_id INTO ref_match;
 END IF;
 IF ref_code IS NOT NULL AND saved.referral_referrer_user_id IS DISTINCT FROM ref_match.referrer_user_id
 THEN RAISE EXCEPTION 'hotels_v2_referral_write_mismatch'; END IF;
 RETURN jsonb_build_object('status','request_pending');
END $fixture$;
REVOKE ALL ON FUNCTION hotels_public_booking_114494_private.begin_core(uuid,text,jsonb) FROM PUBLIC;
DO $before$
BEGIN
 BEGIN
  PERFORM hotels_public_booking_114494_private.begin_core(NULL,NULL,'{}');
  RAISE EXCEPTION 'expected original regression';
 EXCEPTION WHEN SQLSTATE '55000' THEN
  IF SQLERRM NOT LIKE '%ref_match%not assigned%' THEN RAISE; END IF;
 END;
END $before$;
SQL
  cat "$ROOT/supabase/migrations/20261208223816_hotels_v2_optional_referral_guard.sql"
  printf '\n'
  # The guard is idempotent and preserves the function definition and ACL.
  cat "$ROOT/supabase/migrations/20261208223816_hotels_v2_optional_referral_guard.sql"
  printf '\n'
  cat <<'SQL'
DO $after$
BEGIN
 IF hotels_public_booking_114494_private.begin_core(NULL,NULL,'{}')->>'status' IS DISTINCT FROM 'request_pending'
 OR hotels_public_booking_114494_private.begin_core(NULL,NULL,'{"referral_code":"fixture","saved_referrer":"11111111-1111-4111-8111-111111111111"}')->>'status' IS DISTINCT FROM 'request_pending'
 THEN RAISE EXCEPTION 'optional_referral_guard_success_paths'; END IF;
 BEGIN
  PERFORM hotels_public_booking_114494_private.begin_core(NULL,NULL,'{"referral_code":"fixture","saved_referrer":"22222222-2222-4222-8222-222222222222"}');
  RAISE EXCEPTION 'expected referral mismatch rejection';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'hotels_v2_referral_write_mismatch' THEN RAISE; END IF;
 END;
 IF EXISTS (SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(p.proacl) a WHERE p.oid='hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)'::regprocedure AND a.grantee=0 AND a.privilege_type='EXECUTE')
 OR NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid='hotels_public_booking_114494_private.begin_core(uuid,text,jsonb)'::regprocedure AND prosecdef AND proconfig @> ARRAY['search_path=pg_catalog'])
 THEN RAISE EXCEPTION 'optional_referral_guard_security_drift'; END IF;
END $after$;
\echo OPTIONAL_REFERRAL_ABSENT_MATCH_MISMATCH_REPLAY_ACL=PASS
SQL
} | docker exec -i -u postgres "$CTR" psql -X -v ON_ERROR_STOP=1 -P pager=off -U postgres -d hotels_referral_guard

echo "MIGRATION_COMPILE=PASS"
echo "SYNTHETIC_RLS_AND_ACL=PASS"
echo "SYNTHETIC_A_ONLY_AND_PARTNER_ROUTE=PASS"
echo "REAL_114494_INVENTORY_CONCURRENCY=NOT_TESTED"
echo "PRODUCTION_CHANGES=NONE"
echo "===== POSTGRES CONTRACT TEST COMPLETE ====="
