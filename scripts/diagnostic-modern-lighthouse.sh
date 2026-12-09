#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true ]]
[[ "$#" == 2 && ( "$1" == mobile || "$1" == desktop ) ]]
profile="$1"
cli="$2"
root="$(pwd)"
mkdir -p "$root/.modern-evidence"
baseline="$(mktemp -d)"
git archive 21d5c4ec8b91a8680d110fd844a4001619127ed2 | tar -xf - -C "$baseline"
ln -s "$root/node_modules" "$baseline/node_modules"
flags=()
if [[ "$profile" == desktop ]]; then flags+=(--preset=desktop); fi
server=""
cleanup() { if [[ -n "$server" ]]; then kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; fi; rm -rf "$baseline"; }
trap cleanup EXIT
for version in baseline candidate; do
  dir="$root"
  if [[ "$version" == baseline ]]; then dir="$baseline"; fi
  (cd "$dir"; exec node server.js) > "$root/.modern-evidence/$version-server.log" 2>&1 &
  server=$!
  ready=false
  for attempt in $(seq 1 60); do
    if curl --silent --fail --max-time 2 http://127.0.0.1:3001/index.html >/dev/null; then ready=true; break; fi
    kill -0 "$server"
    sleep 1
  done
  [[ "$ready" == true ]]
  for page in index packing vip; do
    for run in 1 2 3; do
      node "$cli" "http://127.0.0.1:3001/$page.html" "${flags[@]}" --chrome-flags="--headless --no-sandbox" --output=json --output-path="$root/.modern-evidence/$version-$page-$run.json" --quiet
    done
  done
  kill "$server"; wait "$server" 2>/dev/null || true; server=""
done
node --input-type=module <<'NODE'
import {readFileSync,readdirSync} from 'node:fs';
for(const f of readdirSync('.modern-evidence').filter(f=>f.endsWith('.json'))){
 const r=JSON.parse(readFileSync('.modern-evidence/'+f));
 console.log(JSON.stringify({f,version:r.lighthouseVersion,profile:r.configSettings.formFactor,categories:Object.fromEntries(Object.entries(r.categories).map(([k,v])=>[k,v.score])),lcp:r.audits['largest-contentful-paint'].numericValue,cls:r.audits['cumulative-layout-shift'].numericValue,error:r.runtimeError||null}));
}
NODE
