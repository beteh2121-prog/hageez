#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 <baseline.json> <candidate.json>" >&2
  exit 2
}

[[ $# -eq 2 ]] || usage
baseline=$1
candidate=$2

for file in "$baseline" "$candidate"; do
  [[ -f "$file" ]] || { echo "Snapshot file not found: $file" >&2; exit 2; }
done

command -v jq >/dev/null 2>&1 || {
  echo "jq is required to compare catalog snapshots." >&2
  exit 2
}

tmpdir=$(mktemp -d)
trap 'rm -rf "$tmpdir"' EXIT

for pair in "baseline:$baseline" "candidate:$candidate"; do
  label=$(printf '%s' "$pair" | cut -d: -f1)
  file=$(printf '%s' "$pair" | cut -d: -f2-)
  jq -e '.format_version == 1' "$file" >/dev/null || {
    echo "$label snapshot has an unsupported or missing format_version." >&2
    exit 2
  }
  jq -S . "$file" > "$tmpdir/$label.json"
done

if cmp -s "$tmpdir/baseline.json" "$tmpdir/candidate.json"; then
  echo "SEO catalog snapshots are identical (format_version 1)."
  exit 0
fi

echo "SEO catalog snapshot difference detected:" >&2
diff -u \
  --label "baseline: $baseline" \
  --label "candidate: $candidate" \
  "$tmpdir/baseline.json" "$tmpdir/candidate.json" || true
exit 1
