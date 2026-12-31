#!/usr/bin/env bash
set -euo pipefail

script="$(dirname "$0")/seo_schema_snapshot_diff.sh"
tmpdir=$(mktemp -d)
trap 'rm -rf "$tmpdir"' EXIT

cat > "$tmpdir/baseline.json" <<'JSON'
{"format_version":1,"tables":[{"name":"alpha","rls":true}],"policies":[]}
JSON
cat > "$tmpdir/reordered.json" <<'JSON'
{
  "policies": [],
  "tables": [{"rls": true, "name": "alpha"}],
  "format_version": 1
}
JSON
cat > "$tmpdir/changed.json" <<'JSON'
{"format_version":1,"tables":[{"name":"alpha","rls":false}],"policies":[]}
JSON

bash "$script" "$tmpdir/baseline.json" "$tmpdir/reordered.json"

if bash "$script" "$tmpdir/baseline.json" "$tmpdir/changed.json" >/dev/null 2>&1; then
  echo "Expected a semantic catalog difference to fail comparison." >&2
  exit 1
fi

echo "SEO catalog snapshot diff tests passed."
