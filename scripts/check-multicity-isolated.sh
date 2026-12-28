#!/usr/bin/env bash
# Run in a disposable CI environment with PostgreSQL 16, PostgREST 18 and Playwright installed.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
export PGDATA="$work/db" PGUSER=postgres PGHOST=127.0.0.1 PGPORT=55432 PGDATABASE=car_multicity_stage2c
unset PGSERVICE PGHOSTADDR PGOPTIONS
cleanup() {
  if [[ -n ${proxy:-} ]]; then kill "$proxy" 2>/dev/null || true; fi
  if [[ -n ${rest:-} ]]; then kill "$rest" 2>/dev/null || true; fi
  if [[ -f "$PGDATA/postmaster.pid" ]]; then pg_ctl -m fast stop; fi
  rm -rf -- "$work"
}
trap cleanup EXIT
initdb --no-locale -E UTF8 -U postgres -A trust >"$work/init.log"
pg_ctl -l "$work/db.log" -o "-h 127.0.0.1 -p 55432 -c unix_socket_directories=''" start
createdb car_multicity_stage2c
# Only load the car RPCs and triggers required by this synthetic schema.
{
  sed -n '174,193p' supabase/migrations/20260809150000_car_rental_threshold_authoritative_booking.sql
  sed -n '690,1069p;1230,1231p;1245,1246p' supabase/migrations/20260810140000_car_rental_end_to_end_public_eligibility.sql
  sed -n '117,505p' supabase/migrations/20260811120000_car_fleet_operations.sql
  echo 'alter table public.car_offers alter column deposit_amount drop not null, alter column insurance_per_day drop not null, alter column young_driver_cost drop not null;'
} >"$work/rpc.sql"
for f in tests/integration/car-rental-multicity-postgrest-base.sql \
  supabase/migrations/20260802120000_car_rental_multicity_foundation.sql \
  supabase/migrations/20260802130000_car_rental_multicity_admin_city_place_types.sql \
  supabase/migrations/20260803120000_car_rental_multicity_offer_city_fees.sql \
  tests/integration/car-rental-flexible-pricing-stage3ab-base.sql \
  supabase/migrations/20260809130000_car_rental_flexible_pricing_foundation.sql "$work/rpc.sql"; do
  psql -X -q -v ON_ERROR_STOP=1 -f "$f"
done
env -i PATH="$PATH" postgrest tests/integration/car-rental-multicity-postgrest.conf +RTS -N2 -RTS >"$work/rest.log" 2>&1 & rest=$!
export CAR_MULTICITY_POSTGREST_PORT=53000 CAR_MULTICITY_SUPABASE_GATEWAY_PORT=52999
node tests/integration/car-rental-multicity-postgrest-proxy.mjs >"$work/proxy.log" 2>&1 & proxy=$!
sleep 2
kill -0 "$rest" "$proxy"
export CAR_MULTICITY_REAL_POSTGREST=1 PORT=3012 PLAYWRIGHT_HOST=127.0.0.1
export CAR_MULTICITY_POSTGREST_URL=http://127.0.0.1:52999 CAR_MULTICITY_TEST_APP_URL=http://127.0.0.1:3012
node_modules/.bin/playwright test tests/e2e/car-rental-multicity*postgrest.spec.ts --workers=1 --output="$work/results"
