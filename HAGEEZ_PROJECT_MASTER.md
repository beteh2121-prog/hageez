# HaGeez Website — Project Master & Handover Guide

**Last updated:** 2026-12-23  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Default branch:** `main`

> **Purpose:** This document is the source of truth for future AI assistants and developers working on HaGeez. Read it before changing code, infrastructure, database objects, deployment configuration, or project documentation. When verified facts change, update this file in the same task.

---

## 1. Critical rules — read first

1. **Use the correct project.** The HaGeez Supabase project reference is `ppyvxclxdyyvtrmeklqq`. Its URL is `https://ppyvxclxdyyvtrmeklqq.supabase.co`. Never substitute another project reference.
2. **Never change credentials or project targets based on guesswork.** Do not ask the user to change GitHub secrets when logs already prove the configured target is correct.
3. **Verify before modifying.** Confirm the repository, branch, project ID, environment, and target resource before any write operation. If a target cannot be verified or accessed, stop and explain the exact blocker.
4. **Do not expose secrets.** Never print, commit, or request API keys, service-role keys, passwords, tokens, or secret values in chat, logs, Markdown, or source control. Use GitHub/Supabase secret stores. Public project URLs and project references are not secrets.
5. **Preserve the working architecture.** Do not reintroduce Vercel. Keep Sanity Studio separately deployed unless the user approves a verified alternative.
6. **Limit scope.** Make only the changes authorized for the current task. Do not create unrelated SQL objects, migrations, policies, settings, or deployments.
7. **Test before declaring success.** Run relevant type checks, tests, build/CI, and verify the actual deployed behavior. A successful deployment is not proof that every external integration works.
8. **Report evidence.** State what was changed, where, the commit/PR/run reference, what passed, what failed, and what remains unverified. Never claim a file was uploaded to Project Files unless that action was actually completed.
9. **Avoid stale-document errors.** Older KDP/POD planning files contain obsolete Vercel instructions and placeholders. Treat this document and current repository configuration as authoritative for current decisions; use older files only as historical design references.

---

## 2. Current architecture

| Area | Current known setup | Notes |
|---|---|---|
| Web application | Next.js 14.2.35 (last known version) | Verify `package.json` before changing versions or assumptions. |
| Database and authentication | Supabase | Correct project reference is listed in Section 3. |
| Editorial CMS | Sanity | Sanity Studio is intentionally deployed separately. |
| Merchandise / checkout | Fourthwall | Preserve existing webhook and order integration. |
| Digital products | Gumroad | Preserve existing integration unless scope explicitly changes. |
| Hosting / application deployment | Cloudflare Workers using OpenNext/Wrangler | Do not deploy the application to Vercel. |
| CI/CD | GitHub Actions | Check workflow files in the repository before editing. |
| Source control | GitHub repository `beteh2121-prog/hageez` | Default branch: `main`. |

Known Worker URL:
`https://ethio-orthodox-store.beteh2121.workers.dev`

The URL is a previously recorded deployment address. Verify it against current Cloudflare configuration before using it as proof of the latest deployment.

### Sanity Studio separation

Sanity Studio is intentionally separate from the main Cloudflare Worker deployment because of platform/resource limits discussed in the project. Do not merge it into the main deployment or remove its separate deployment without first verifying a viable alternative and obtaining the user's approval.

---

## 3. Supabase — authoritative target

**Correct HaGeez project reference:**

```text
ppyvxclxdyyvtrmeklqq
```

**Project URL:**

```text
https://ppyvxclxdyyvtrmeklqq.supabase.co
```

**REST base URL:**

```text
https://ppyvxclxdyyvtrmeklqq.supabase.co/rest/v1/
```

### Target verification checklist

Before running SQL or changing Supabase:

- Confirm the project reference in the Supabase dashboard / connected Supabase account.
- Confirm it exactly matches `ppyvxclxdyyvtrmeklqq`.
- Confirm the SQL editor or tool session is attached to that exact project.
- If the correct project is not visible or accessible, do not use another project as a substitute. Ask the user to connect the Supabase account that owns the correct project or provide the minimum access needed.
- Never infer the target from a project display name alone.

### Important incident — wrong-project function (historical)

A previous assistant created a copy of `public.hageez_keepalive()` in the wrong project:

```text
gbtvtdiyxbhidjhegeih
```

That project is not HaGeez. Do not use, modify, or treat it as the HaGeez target.

**Later verified correction:** The user subsequently ran the function-creation SQL in the correct project `ppyvxclxdyyvtrmeklqq`, received “Success. No rows returned”, and ran `SELECT public.hageez_keepalive();`, which returned `true`. Therefore, the earlier statement that the correct project still lacked the function is outdated.

The workflow previously used `NEXT_PUBLIC_SUPABASE_URL`, but the latest inspected run (51382714674) logged the wrong host `gbtvtdiyxbhidjhegeih.supabase.co`. The correction pins the verified HaGeez project URL directly in the workflow and rejects unexpected hostnames.

The earlier HTTP `404 / PGRST202` is historical. The latest reported workflow attempt progressed to the RPC endpoint and returned HTTP `401` with `Invalid API key`. See the current status below.

### Authorized keep-alive task and intended function

The user authorized a narrowly scoped, read-only keep-alive RPC and corresponding GitHub workflow. The intended function definition is:

```sql
create or replace function public.hageez_keepalive()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select true;
$$;

revoke all on function public.hageez_keepalive() from public;
revoke all on function public.hageez_keepalive() from anon;
grant execute on function public.hageez_keepalive() to anon;
revoke all on function public.hageez_keepalive() from authenticated;
revoke all on function public.hageez_keepalive() from service_role;
grant execute on function public.hageez_keepalive() to anon;
```

**Correct-project verification recorded 2026-12-23:** The user executed the function SQL in `ppyvxclxdyyvtrmeklqq`; Supabase reported success. The user then ran `SELECT public.hageez_keepalive();` and confirmed the result was `true`.

This verifies SQL-level existence and execution in the correct project. It does **not** yet verify that PostgREST RPC authentication succeeds with the GitHub Actions key. The function performs no application-table reads or writes; it simply returns `true`. It is not a guarantee against Supabase pausing.

---

## 4. GitHub repository and deployment

Repository:
`https://github.com/beteh2121-prog/hageez`

Default branch: `main`.

Known repository facts:
- GitHub integration has previously been connected with permissions to maintain/push to the repository.
- The user requested removal of Vercel from the deployment setup. Do not reintroduce it.
- Cloudflare Workers is the application deployment target.
- Sanity Studio remains separately deployed.

### GitHub Actions keep-alive workflow

Workflow file:
`.github/workflows/supabase-keepalive.yml`

The workflow calls:

```text
POST ${SUPABASE_URL%/}/rest/v1/rpc/hageez_keepalive
```

It uses the existing GitHub Actions secret `NEXT_PUBLIC_SUPABASE_ANON_KEY` for authentication. The public HaGeez project URL is configured directly in the workflow (it is not a secret), with a hostname guard that refuses unexpected project targets.

The workflow sends the existing API key in the `apikey` and bearer authorization headers, posts `{}`, retries up to three times, and checks both the HTTP success status and a `true` response. The correction pins the public URL to `https://ppyvxclxdyyvtrmeklqq.supabase.co`, validates the hostname before making a request, and logs only the hostname, never the key.

**Existing credential constraint:** The user confirmed that `NEXT_PUBLIC_SUPABASE_ANON_KEY` contains a legacy `eyJ...` key and is already used for other purposes. Do not ask the user to replace, delete, or repurpose that existing secret without explicit approval. Never ask the user to paste the key into chat.

The latest run `51382714674` (2026-12-23 16:32 UTC) logged `gbtvtdiyxbhidjhegeih.supabase.co`, not the correct HaGeez host. This proves the effective workflow URL at runtime was wrong. The correction pins the public URL in the workflow and adds a guard; it does not alter the existing API key.

### Relevant merged pull requests

| PR | Status / purpose |
|---|---|
| #2 | Merged — introduced the scheduled Supabase keep-alive workflow. |
| #3 | Merged — added an Auth health check. |
| #4 | Merged — changed the workflow to call the `hageez_keepalive` RPC with retries and response validation. |
| #5 | Merged — added safe logging of the target hostname only. |

Known PR links:
- https://github.com/beteh2121-prog/hageez/pull/2
- https://github.com/beteh2121-prog/hageez/pull/3
- https://github.com/beteh2121-prog/hageez/pull/4
- https://github.com/beteh2121-prog/hageez/pull/5

PR #5 merge commit previously recorded:
`130d1699044a22113496711cda1a979f935ea9c2`

Earlier PR #4 merge commit previously recorded:
`841cfd1e77c45f5e554bbc930b9f10596afcf5e1`

Earlier PR #2 merge commit previously recorded:
`6ad430d2b0441a77ada13ca77d96908968b04bc3`

Do not assume these are the latest repository commits; check GitHub before further work.

### Keep-alive status — updated 2026-12-23

- Workflow schedule: every 12 hours (`0 */12 * * *`) and manual `workflow_dispatch`.
- Auth health endpoint previously returned HTTP 200. This checks Auth availability, not database RPC availability.
- Workflow hostname logging showed the correct `ppyvxclxdyyvtrmeklqq.supabase.co` project.
- The user created `public.hageez_keepalive()` in the correct project and confirmed the SQL call returned `true`.
- Run `51358309063` (14:38 UTC) targeted the correct `ppyvxclxdyyvtrmeklqq.supabase.co` project and returned HTTP `404 / PGRST202` because the function was not yet found in the PostgREST schema cache.
- Runs `51360189459` and `51360466225` also targeted the correct `ppy...` project and returned the same HTTP 404.
- Later runs `51361434601`, `51361542896`, and `51367160531`, plus latest run `51382714674`, targeted `gbtvtdiyxbhidjhegeih.supabase.co` (the wrong project) and returned HTTP `401 Invalid API key`.
- Therefore, the 401 is not evidence by itself that the existing key is invalid. The run logs prove the workflow was calling the wrong project. The correction removes dependence on the URL secret and pins the verified public project URL.
- The correct project's SQL function was subsequently created and verified by the user. The remaining check is to run the corrected workflow and verify that it calls `ppyvxclxdyyvtrmeklqq.supabase.co` and receives HTTP 2xx with JSON `true`; do not change the existing key as the first response.
- The user confirmed the existing key begins with `eyJ` and is already used for other purposes. Preserve the existing secret and its other uses. Do not create a duplicate secret or require a key change without first establishing why it is needed and obtaining approval.
- PR #6 is open and unmerged. It was created to remove the `Authorization: Bearer` header and changes the workflow to expect a separate secret. This approach is not approved and must not be merged as-is. Reinspect the live PR and workflow before further action.
- Do not claim the RPC is verified through PostgREST until the GitHub workflow receives HTTP 2xx and JSON `true`.
- Supabase Free inactivity protection is not guaranteed by periodic requests. Do not promise that this workflow prevents pausing.

---

## 5. Current and historical implementation notes

### TypeScript issue previously encountered

A previous CI error in:

`src/app/api/admin/books/fetch-asin/route.ts`

reported:

```text
Property 'user' does not exist on type '{ session: Session; } | { session: null; } | { session: null; }'.
```

The exact current code and current CI status must be inspected before attempting a fix. Do not apply a guessed type cast or assume the error remains present.

### Older planning-file warning

Older `KDP_POD.txt` and related blueprint files contain initial architecture plans and obsolete deployment instructions, including Vercel references. Those are historical references, not the current deployment authority. Do not copy old Vercel commands or environment assumptions into current code or workflows.

---

## 6. Safe development workflow

For every coding task:

1. Read this document.
2. Inspect the current repository state and relevant files on the actual working branch.
3. Check package versions, scripts, workflow configuration, and existing patterns before proposing changes.
4. Identify the smallest safe change that solves the issue.
5. Check for secret leakage and accidental environment/project switching.
6. Run the narrowest relevant test first, then broader checks when practical:
   - `npm run typecheck` if present
   - `npm test` if present
   - `npm run lint` if present
   - `npm run build` if practical
   - GitHub Actions CI and deployment workflows
7. Review the diff for unrelated changes and regressions.
8. Use a branch and pull request where appropriate; do not silently overwrite unrelated work.
9. After merge/deploy, verify the actual result using logs or a safe endpoint check.
10. Update this master file when a durable architecture, deployment, integration, or operational fact changes.

### Delegating to other AI coding tools

Use ChatGPT directly when it can perform the task well. Recommend a different tool only when there is a concrete task-specific advantage. Before delegating, explain:
- Why that tool is likely to do materially better;
- The exact task to delegate;
- What ChatGPT will continue to inspect, coordinate, test, or review.

Prefer free tools/free tiers. Do not assume the user has a paid subscription. Be explicit about uncertain availability or usage limits.

---

## 7. Security and change-control rules

- Never commit `.env.local`, service-role keys, access tokens, webhook secrets, database passwords, or other credentials.
- Keep `.env.local.example` free of real values.
- Do not use a service-role key for a public keep-alive request.
- Do not weaken Row Level Security or broaden grants to solve an unrelated error.
- Do not create a cron job, scheduled database task, migration, policy, or additional function without explicit authorization.
- Before any database write, verify the exact project reference and explain the intended change if the authorization does not already cover it.
- Do not delete or replace existing deployment resources without explicit approval.
- Treat log output and tool results as evidence, but verify that the evidence refers to the correct project and current run.

---

## 8. Open items / next actions

1. Inspect the current GitHub `main` workflow and PR #6; do not merge PR #6 as-is.
2. Review and merge the targeted workflow correction that pins the public URL to `https://ppyvxclxdyyvtrmeklqq.supabase.co` and rejects unexpected hosts.
3. Do not change `NEXT_PUBLIC_SUPABASE_ANON_KEY`; preserve its existing uses. After the workflow correction is merged, rerun the workflow.
4. If the correct URL still produces an authentication error, investigate the key separately using safe checks that never reveal it.
5. Review current Supabase API-key authentication guidance before changing request headers or key format.
6. Make the smallest correction after the cause is established; explain any required secret/configuration change before making it.
7. Run the GitHub workflow manually and confirm HTTP success plus JSON `true`.
8. Record the verification date and run ID here.
9. Do not describe Supabase inactivity prevention as guaranteed.

---

## 9. Ongoing assistant continuity and change-control requirements

This file is the durable project handover reference, but it does not replace inspection of the live repository and services.

At the start of every future HaGeez development session, the assistant must:
- Read this master file before proposing or making project changes.
- Inspect the current GitHub branch, commit, relevant files, open PRs, and recent workflow runs.
- Check the relevant connected service or dashboard when the task depends on live Supabase, Cloudflare, Sanity, or other service state.
- Separate confirmed current facts from historical incidents, assumptions, and unverified reports.
- Trace related code/configuration and dependencies before editing.
- Stop and ask for clarification when authoritative sources conflict or access is insufficient; never guess a project, credential, branch, or deployment target.
- Explain potentially risky changes before making them and obtain the user's approval when the change is not already covered by their authorization.
- Use the smallest change, review the diff, run relevant checks, and report evidence and remaining uncertainty.
- Update this master file in the same task whenever a durable project fact, architecture decision, integration, workflow, deployment, or operational status changes. Include dates and distinguish historical events from current status.
- Never claim that the master file or repository was updated unless the write actually succeeded.

## 10. What must be re-verified at the start of a future session

These values can change and must not be treated as permanently current without checking:

- Current GitHub `main` commit and open PRs.
- Current workflow file contents and latest run status.
- Current Cloudflare Worker deployment URL and status.
- Current `package.json` version and scripts.
- Whether the correct Supabase project is accessible to the connected account.
- Whether the keep-alive RPC exists in the correct project.
- Current Sanity Studio deployment and CORS origins.
- Current status of any previously reported TypeScript or CI errors.

**Never confuse “known historical fact” with “verified current state.”**
