#!/usr/bin/env bash
# Local PR acceptance only. No Git writes, Pages, Supabase project, or mail transport.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(git branch --show-current)" == feature/hotels-v2-request-only-114497-20261123 ]] || { echo 'STOP: wrong branch'; exit 2; }
git merge-base --is-ancestor 6a9caf3133da4831dfdadd1cda98e42863ba3e53 HEAD
git diff --quiet && git diff --cached --quiet || { echo 'STOP: tracked files differ from HEAD'; exit 2; }
[[ -x node_modules/.bin/playwright ]] || { echo 'STOP: install the root lockfile in this isolated copy first'; exit 2; }
unset DOCKER_CONTEXT
if [[ -z "${DOCKER_HOST:-}" ]]; then
  if [[ -S "${HOME}/.docker/run/docker.sock" ]]; then export DOCKER_HOST="unix://${HOME}/.docker/run/docker.sock";
  else export DOCKER_HOST=unix:///var/run/docker.sock; fi
fi
[[ "$DOCKER_HOST" == unix:///* && -S "${DOCKER_HOST#unix://}" ]] || { echo 'STOP: local Docker socket required'; exit 2; }
node --test tests/hotelsV2RequestOnly114497.test.mjs tests/hotels114497NotificationRouting.test.mjs
node_modules/.bin/playwright test --config=playwright.hotels114497.config.ts
export HOTELS_114497_SYNTHETIC_ONLY=YES
for gate in postgres-synthetic authentic-confirm-concurrency; do
  bash "scripts/test-hotels-v2-114497-$gate.sh" 2>&1 | awk '/^STOP|^(MIGRATION_COMPILE|NATIVE_GATE_DENIES_EMPTY_DATABASE|COMPETING_SAME_ROOM_APPROVALS|COMPETING_5_GUEST_TWO_ROOM_APPROVALS|AUTHENTIC_BEGIN_CORE_IDEMPOTENCY_AND_NO_PAYMENT|FULL_REAL_114494_INTEGRATION)=/{print}'
done
echo 'LOCAL_PR_CONTRACT=PASS; AUTHENTIC_FULL_SCHEMA=NOT_CERTIFIED; NO_DEPLOY'
