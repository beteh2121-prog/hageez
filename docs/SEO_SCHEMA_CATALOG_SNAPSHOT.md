# SEO schema catalog snapshot and drift checks

## Purpose

The clean SEO SQL replay produces a normalized PostgreSQL catalog snapshot in JSON. CI uploads it as the `seo-schema-catalog-snapshot` artifact. The snapshot is an engineering baseline for the tracked SQL artifacts, not a dump of either persistent Supabase project.

## Snapshot coverage

Format version 1 includes:

- The five `public.seo_*` workspace tables, ordered columns, PostgreSQL types, nullability, defaults, and RLS/force-RLS flags.
- Constraints and foreign-key definitions, including validation and deferrability.
- Index definitions.
- RLS policy roles, command, USING and WITH CHECK expressions.
- Table-level and column-level grants.
- The three tracked trigger functions, full definitions, owner, language, SECURITY DEFINER state, function configuration and ACL.
- Non-internal workspace trigger definitions, enabled state and function mapping.
- Public view definitions.
- Installed extensions and extension-owned object identities.

The exporter intentionally excludes OIDs and capture timestamps. JSON object keys are canonicalized by PostgreSQL `jsonb`; arrays are ordered by stable catalog names/ordinals.

## Pinned clean-replay baseline

- Format: `1`
- SHA-256: `339c3b6256a83bee8280af6d743bfebbc24e1ccfab47650581b215c86e1c1032`
- Initial verified capture: [CI run #53024187582](https://github.com/beteh2121-prog/hageez/actions/runs/53024187582)
- Exact source head: `b35b88f2223cb25a7da4c0d550d2ca0f2211382c`

Two independent CI clean replays produced byte-identical JSON at this baseline. CI checks the current snapshot against the committed SHA-256 file `supabase/tests/fixtures/seo_schema_catalog.sha256`; an unreviewed schema change therefore fails closed.

## Reviewing an intentional change

1. Download `seo-schema-catalog-snapshot` from the prior known-good workflow run and the candidate workflow run.
2. Extract both `seo-schema-catalog.json` files.
3. Run:

   `bash supabase/tests/seo_schema_snapshot_diff.sh prior/seo-schema-catalog.json candidate/seo-schema-catalog.json`

4. Review every changed table, constraint, index, policy, grant, function, trigger, view or extension dependency. Confirm the change is intentional and security-compatible.
5. Only then update the pinned SHA-256 and this document with the reason, PR, commit and CI evidence.

Do not update the hash merely to make CI green.

## Scope and limitations

- This is a clean replay of tracked SQL artifacts in an ephemeral PostgreSQL 16 CI database.
- It does not prove that production `ppyvxclxdyyvtrmeklqq` or isolated test project `bqqyypubmndfvonortbr` matches the replay.
- It does not reconstruct or rewrite historical Supabase migration records.
- It is not a production migration, deployment artifact or authorization to modify either persistent database.
