#!/usr/bin/env bash
set -euo pipefail
[ "${HOTELS_114496_SYNTHETIC_ONLY:-}" = YES ] || exit 2
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MIG="$ROOT/supabase/migrations/20260811449600_hotels_v2_partner_ical_direct_self_service.sql"
TESTS="$ROOT/tests/integration"
CTR="hotels-114496-wrapper-${GITHUB_RUN_ID:-local}-$$"
TMP="$(mktemp -d)"
started=false
cleanup(){ if [ "$started" = true ]; then docker rm -f "$CTR" >/dev/null 2>&1 || true; fi; rm -rf "$TMP"; }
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
sql(){ docker exec -i -u postgres "$CTR" psql -X -v ON_ERROR_STOP=1 -P pager=off -U postgres -d postgres < "$1"; }
# First verify the full migration does not install on an empty DB.
# The historical ledger is never invented here.
if sql "$MIG" >"$TMP/empty.log" 2>&1; then echo 'STOP: exact native migration accepted empty DB'; exit 1; fi
grep -q 'supabase_migrations.schema_migrations' "$TMP/empty.log" || { echo 'STOP: unexpected native preflight failure'; exit 1; }
residue=$(docker exec -u postgres "$CTR" psql -X -qAt -U postgres -d postgres -c "SELECT to_regnamespace('hotels_calendar_direct_114496_private') IS NULL;")
[ "$residue" = t ] || exit 1
echo 'NATIVE_PREFLIGHT_EMPTY_DB_DENIED=PASS'
# Compile only the exact marked wrapper segment against intentionally fake helpers.
# Never assert the source pin or native migration certification in this fixture.
awk '/^-- BEGIN ISOLATED WRAPPER OBJECTS/{if(n++)exit 2;ok=1;next} /^-- END ISOLATED WRAPPER OBJECTS/{ok=0;end++;next} ok{print} END{if(n!=1||end!=1||ok)exit 2}' "$MIG" >"$TMP/wrapper.sql"
[ -s "$TMP/wrapper.sql" ] || exit 2
sql "$TESTS/hotels-v2-114496-direct-wrapper-fixture.sql"
sql "$TMP/wrapper.sql"
sql "$TESTS/hotels-v2-114496-direct-wrapper-assert.sql"
echo 'PRODUCTION_CONNECTIONS=NONE'
