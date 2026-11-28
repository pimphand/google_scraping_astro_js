#!/usr/bin/env bash
set -u
umask 077
repo=$(cd -- "${1:-.}" && pwd -P) || exit 2
out=$(mktemp -d "${TMPDIR:-/tmp}/security-audit.XXXXXXXX") || exit 2
cd -- "$repo" || exit 2
run() {
  local name=$1 rc=0
  shift
  if ! command -v "$1" >/dev/null 2>&1; then
    printf '%s: SKIPPED (tool missing)\n' "$name" | tee -a "$out/status.txt"
    return
  fi
  "$@" >"$out/$name.log" 2>&1 || rc=$?
  printf '%s: exit=%s (review log)\n' "$name" "$rc" | tee -a "$out/status.txt"
}
run git-status git status --short
run secrets gitleaks dir --redact=100 --no-banner .
# Local rules only; avoid fetching remote rules or sending telemetry.
if [[ -n ${SEMGREP_RULES:-} ]]; then
  run sast semgrep scan --metrics=off --disable-version-check --config "$SEMGREP_RULES" .
else
  echo 'sast: SKIPPED (set SEMGREP_RULES to trusted local rules)' | tee -a "$out/status.txt"
fi
# Offline scanner; requires an existing vulnerability database.
run filesystem trivy fs --skip-db-update --skip-java-db-update --offline-scan --scanners vuln,misconfig .
if [[ ${ALLOW_NETWORK_AUDIT:-0} == 1 && -f package-lock.json ]]; then
  run npm-audit npm audit --json --ignore-scripts
else
  echo 'npm-audit: SKIPPED (network opt-in or npm lockfile missing)' | tee -a "$out/status.txt"
fi
printf 'Private reports: %s\n' "$out"
