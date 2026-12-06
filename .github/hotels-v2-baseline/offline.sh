#!/usr/bin/env bash
# CI runtime: a fresh network namespace, loopback only, no inherited secrets.
set -euo pipefail
[[ "$(uname -s)" == Linux && "${GITHUB_ACTIONS:-}" == true && $# -gt 0 ]]
exec sudo -n unshare --net -- /bin/bash -c '
  set -euo pipefail
  uid="$1"; gid="$2"; home="$3"; path="$4"; shift 4
  ip link set lo up
  [[ "$(ip -o link show | wc -l)" -eq 1 ]]
  [[ -z "$(ip route show default)" && -z "$(ip -6 route show default)" ]]
  echo CI_RUNTIME_LOOPBACK_ONLY=PASS
  exec setpriv --reuid "$uid" --regid "$gid" --clear-groups --no-new-privs -- /usr/bin/env -i HOME="$home" PATH="$path" CI=true GITHUB_ACTIONS=true LANG=C.UTF-8 "$@"
' offline "$(id -u)" "$(id -g)" "$HOME" "$PATH" "$@"
