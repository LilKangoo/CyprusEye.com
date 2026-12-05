#!/usr/bin/env bash
# No provisioning, Docker pull, DB restore, role setup or flag activation.
set -euo pipefail
cd "$(dirname "$0")/.."
name=hotels114497-rehearsal
image=sha256:49f20cbfd908e3699561162d61ab27b20f30c8fda1e323e7033879b2b4af3387
[[ "${HOTELS_114497_ISOLATED_FIXTURE:-}" == APPROVED_LOCAL_TEST_ONLY ]] || { echo 'BLOCKED: isolated fixture not supplied'; exit 2; }
[[ "${DOCKER_HOST:-}" == unix:///* && -S "${DOCKER_HOST#unix://}" ]] || { echo 'BLOCKED: explicit local socket required'; exit 2; }
unset DOCKER_CONTEXT
# Capture only non-secret fields. Refuse volumes, host paths, ports or privileged containers.
cid=$(docker inspect --type container -f '{{.Id}}' "$name")
[[ "$cid" =~ ^[0-9a-f]{64}$ ]] || exit 2
guards=$(docker inspect --type container -f '{{.Image}} {{.State.Running}} {{.HostConfig.NetworkMode}} {{len .HostConfig.PortBindings}} {{.HostConfig.Privileged}} {{.Config.Labels.pr191_fixture}}{{range .Mounts}}{{if ne .Type "tmpfs"}} UNSAFE{{end}}{{end}}' "$cid")
[[ "$guards" == "$image true none 0 false synthetic-actors-only" ]] || { echo 'BLOCKED: fixture identity/isolation'; exit 2; }
for test in native-price-gate native-request-rehearsal; do
  # Never export rows, lookup tokens, exception details or session claims. A failed
  # psql disconnect aborts its transaction before the next script can run.
  if ! docker exec -i "$cid" psql -X -q -w -v ON_ERROR_STOP=1 -U postgres -h /var/run/postgresql \
    -d hotels114497_rehearsal < "tests/integration/hotels-v2-114497-$test.sql" >/dev/null 2>&1; then
    echo "BLOCKED_OR_FAILED=$test"; exit 1
  fi
  echo "PASS_ISOLATED_DB=$test"
done
