#!/usr/bin/env bash
# Existing authentic, locally restored, synthetic-actor baseline REQUIRED.
# No production connections, downloads, Docker start, or creation of a paid branch.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
[[ "${HOTELS_114497_ISOLATED_FIXTURE:-}" == APPROVED_LOCAL_TEST_ONLY ]] || { echo 'BLOCKED=explicit_local_test_approval'; exit 2; }
[[ "${DOCKER_HOST:-}" == unix:///* && -S "${DOCKER_HOST#unix://}" ]] || { echo 'BLOCKED=explicit_local_docker_socket'; exit 2; }
unset DOCKER_CONTEXT
container=hotels114497-rehearsal
image=sha256:49f20cbfd908e3699561162d61ab27b20f30c8fda1e323e7033879b2b4af3387
baseline=hotels114497_baseline
target=hotels114497_rehearsal
cid=$(docker inspect --type container -f '{{.Id}}' "$container" 2>/dev/null) || { echo 'BLOCKED=authentic_local_container_missing'; exit 2; }
[[ "$cid" =~ ^[0-9a-f]{64}$ ]] || exit 2
guards=$(docker inspect --type container -f '{{.Image}} {{.State.Running}} {{.HostConfig.NetworkMode}} {{len .HostConfig.PortBindings}} {{.HostConfig.Privileged}} {{.Config.Labels.pr191_fixture}}{{range .Mounts}}{{if ne .Type "tmpfs"}} UNSAFE{{end}}{{end}}' "$cid")
[[ "$guards" == "$image true none 0 false synthetic-actors-only" ]] || { echo 'BLOCKED=fixture_identity_or_isolation'; exit 2; }
logs=$(mktemp -d)
created=false
run(){ local db="$1"; shift; docker exec -i "$cid" psql -X -q -w -v ON_ERROR_STOP=1 -P pager=off -U postgres -h /var/run/postgresql -d "$db" "$@"; }
cleanup(){
  local rc=$?
  if [ "$created" = true ]; then
    if ! run postgres -c 'DROP DATABASE hotels114497_rehearsal;' >"$logs/cleanup.log" 2>&1; then
      echo 'STOP=disposable_clone_cleanup_failed'; rc=1
    else echo 'DISPOSABLE_CLONE_REMOVED=PASS'; fi
  fi
  if [ "$rc" -ne 0 ]; then
    echo "PRIVATE_DIAGNOSTIC_DIRECTORY=$logs"
    echo 'Do not publish these logs, database dump, credentials or customer data.'
  else rm -rf "$logs"; fi
  trap - EXIT
  exit "$rc"
}
trap cleanup EXIT
check(){ local stage="$1" db="$2"; shift 2; if ! run "$db" "$@" >"$logs/$stage.log" 2>&1; then echo "BLOCKED_OR_FAILED=$stage"; return 1;fi;echo "$stage=PASS"; }
# Never adopt, rename or delete a pre-existing rehearsal DB.
existing=$(run postgres -At -c "SELECT count(*) FROM pg_database WHERE datname='$target';")
[ "$existing" = 0 ] || { echo 'BLOCKED=target_already_exists'; exit 2; }
# Baseline remains untouched; all prechecks are read-only.
check NATIVE_BASELINE "$baseline" <<'SQL'
BEGIN TRANSACTION READ ONLY;
DO $verify$
BEGIN
 IF current_database()<>'hotels114497_baseline' OR inet_server_addr() IS NOT NULL
 OR current_setting('server_version_num')<>'170006'
 OR to_regnamespace('hotels_public_booking_114497_private') IS NOT NULL
 OR (SELECT count(*) FROM supabase_migrations.schema_migrations WHERE version='20260811449400')<>1
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders)
 OR (SELECT count(*) FROM auth.users WHERE email IN('pr191-assigned@example.invalid','pr191-unassigned@example.invalid'))<>2
 OR EXISTS(SELECT 1 FROM auth.users WHERE email IS NOT NULL AND email NOT LIKE '%@example.invalid')
 OR EXISTS(SELECT 1 FROM public.hotel_bookings WHERE customer_email IS NOT NULL AND customer_email NOT LIKE '%@example.invalid')
 THEN RAISE EXCEPTION 'baseline_not_authentic_or_not_sanitized'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $verify$;
ROLLBACK;
SQL
check CREATE_DISPOSABLE_CLONE postgres -c 'CREATE DATABASE hotels114497_rehearsal TEMPLATE hotels114497_baseline;'
created=true
check NATIVE_MIGRATION "$target" < supabase/migrations/20260811449700_hotels_v2_public_request_only_partner_accept.sql
check DEFAULT_OFF "$target" <<'SQL'
BEGIN TRANSACTION READ ONLY;
DO $verify$
BEGIN
 IF public.hotel_v2_public_request_capability_114497()->'can_submit' IS DISTINCT FROM 'false'::jsonb
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 THEN RAISE EXCEPTION 'migration_default_off_or_catalog'; END IF;
END $verify$;
ROLLBACK;
SQL
# Activation is deliberately confined to the newly created disposable DB.
check LOCAL_TEST_ACTIVATION "$target" <<'SQL'
BEGIN;
DO $enable$
BEGIN
 IF current_database()<>'hotels114497_rehearsal' OR inet_server_addr() IS NOT NULL
 THEN RAISE EXCEPTION 'not_local_clone'; END IF;
 UPDATE hotels_public_booking_114497_private.request_mode_gate
 SET request_mode_enabled=true WHERE singleton AND request_mode_enabled=false;
 IF NOT FOUND THEN RAISE EXCEPTION 'gate_not_default_off'; END IF;
END $enable$;
COMMIT;
SQL
bash scripts/test-hotels-v2-114497-native-fixture.sh
check ROLLBACK_AND_CERTIFICATES "$target" <<'SQL'
BEGIN TRANSACTION READ ONLY;
DO $verify$
BEGIN
 IF EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.request_orders)
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114497_private.decision_delivery)
 OR EXISTS(SELECT 1 FROM hotels_public_booking_114494_private.orders)
 OR hotels_post_114493_private.catalog_epoch_is_exact_114493() IS DISTINCT FROM true
 OR hotels_public_booking_114494_private.public_booking_state() IS DISTINCT FROM false
 THEN RAISE EXCEPTION 'native_test_residue_or_catalog'; END IF;
 PERFORM hotels_public_booking_114494_private.require_safety();
END $verify$;
ROLLBACK;
SQL
echo 'NATIVE_DATABASE_REHEARSAL=PASS'
echo 'SIGNED_JWT_POSTGREST_AND_MAIL_TRANSPORT=NOT_TESTED'
echo 'PRODUCTION_CONNECTIONS=NONE'
