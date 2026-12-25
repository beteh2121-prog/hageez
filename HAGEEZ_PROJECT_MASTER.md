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

This verifies SQL-level existence and execution in the correct project. **PostgREST RPC authentication was subsequently verified by GitHub Actions Run #13**, which received a successful response from the corrected workflow. The function performs no application-table reads or writes; it simply returns `true`. It is not a guarantee against Supabase pausing.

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

### Keep-alive status — verified 2026-12-23

- Workflow schedule: every 12 hours (`0 */12 * * *`) and manual `workflow_dispatch`.
- The current `main` workflow pins `SUPABASE_URL` to `https://ppyvxclxdyyvtrmeklqq.supabase.co` and rejects any unexpected hostname before making the RPC request.
- The workflow uses the existing `NEXT_PUBLIC_SUPABASE_ANON_KEY` secret in both `apikey` and bearer authorization headers. No API key was changed or replaced.
- **Run #13 (ID `51387014522`) completed successfully** on 2026-12-23. The configuration check passed, the read-only `hageez_keepalive` RPC request passed, and the final job succeeded. The run's target was the correct `ppyvxclxdyyvtrmeklqq.supabase.co` host.
- This proves that the corrected workflow successfully authenticated to PostgREST and received the expected successful RPC response using the existing secret.
- The workflow file and job steps were inspected live after the run; all steps completed with `success`.
- The earlier 404 and 401 runs listed above are historical incidents, not the current status. Their results must not be used to diagnose the now-successful Run #13.
- The scheduled trigger remains configured, but no scheduled execution had yet been observed at the time of this verification. Confirm the first scheduled run when it occurs; do not treat the manual run as proof that the schedule has fired.
- Supabase inactivity protection is not guaranteed by periodic requests. Do not promise that this workflow prevents pausing.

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

1. Keep the existing keep-alive workflow unchanged unless a real failure is observed; Run #13 has verified the current implementation.
2. Verify the first automatic scheduled execution in GitHub Actions. The schedule is configured for every 12 hours, but a scheduled run had not yet been observed at the time of Run #13 verification.
3. Do not change or replace `NEXT_PUBLIC_SUPABASE_ANON_KEY`; it worked successfully in Run #13.
4. Do not merge or otherwise act on historical PRs without inspecting their live state and contents first.
5. Do not describe Supabase inactivity prevention as guaranteed.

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


## 11. Mandatory reliability rules after production regressions — added 2026-12-24

The user explicitly requires safer, evidence-based development after changes to the deployment configuration contributed to wasted time and production troubleshooting. These requirements apply to every future HaGeez task and take priority over speed.

### Required behavior before and during changes

1. **Inspect before editing.** Read this master file, inspect the live repository state and Git history, and examine the relevant code, configuration, deployment workflow, and dependencies. Establish the actual cause before changing anything.
2. **Protect working features.** Do not make unrelated edits or redesigns. Do not remove or hide homepage products, change database contents, alter admin access, change secrets, or modify production settings unless the task requires it and the user has authorized it.
3. **Make small, targeted changes.** Keep each fix narrowly scoped. Avoid combining unrelated fixes in one change. Review the complete diff for unintended effects before committing or opening a PR.
4. **Test before merging or deploying.** Run the applicable lint, TypeScript, tests, and build checks. Inspect CI results. Do not merge or deploy while required checks are failing or still pending unless the user explicitly authorizes that risk after it is explained.
5. **Verify the live behavior after deployment.** A successful build or deployment is not proof that the affected feature works. Test the actual affected user flow where access permits (for example, real sign-in/admin access, homepage book display, and merchandise display). If a real-user login cannot be safely tested without the user's credentials, state that limitation and request only the minimum necessary user-side confirmation.
6. **Report evidence, not assumptions.** Clearly separate what was changed, what checks passed, what was tested on the live site, and what remains unverified. Never say a problem is fixed solely because a workflow succeeded.
7. **Warn before risky or uncertain work.** Explain the concrete risk and obtain approval before changes outside the user's existing authorization. If the cause or target cannot be verified, stop rather than guessing.
8. **Own mistakes accurately.** Acknowledge assistant-introduced changes and their consequences without defensiveness. Do not claim responsibility for an original change unless Git history or other evidence establishes who made it. Explain the known facts and corrective action.
9. **Do not make the user repeat known information.** Use this file and the current repository history to recover established project details. Ask only for information that is genuinely missing and necessary to proceed.
10. **Do not declare completion prematurely.** State the exact verification evidence and any remaining user-side checks. Keep the user informed when a task is blocked; do not silently stop or ask vague “what next?” questions.

### Production incident record — Supabase URL / admin sign-in

- On 2026-12-23, the production deployment configuration was changed so the build used the GitHub secret `NEXT_PUBLIC_SUPABASE_URL`. The deployment was therefore dependent on that secret containing the correct project URL. The assistant later corrected this by pinning the known public HaGeez URL, `https://ppyvxclxdyyvtrmeklqq.supabase.co`, in the deployment workflow.
- PR #10 applied the URL correction. PR #11 added a deployment-time Auth API key check that uses the existing `NEXT_PUBLIC_SUPABASE_ANON_KEY` without printing the key.
- Main deployment run `51442760277` completed successfully. The workflow's Supabase Auth settings request returned HTTP success, and the Cloudflare deployment completed.
- **Important limitation:** Those checks validate the configured URL/key pair against the Auth settings endpoint and confirm deployment. They do not prove that a user's password sign-in or admin session works in a browser. Real admin login has not been independently verified by the assistant. Do not mark admin access as restored until the actual sign-in flow is confirmed.
- The exact historical value of the GitHub URL secret was not inspected in the recorded evidence. Do not state as fact that the secret contained a particular wrong URL or that this was the sole cause unless new evidence establishes it.
- The homepage book query was separately changed in PR #9 to include all published books while sorting featured books first. That code change does not establish that the live homepage or merchandise section is now correct. Verify actual production results before claiming either section is fixed.
- No existing Supabase API key was intentionally replaced as part of PR #10 or #11. Preserve the user's existing key and do not request that it be pasted into chat.

**Current rule:** Before further production changes related to this incident, inspect the current deployed code and configuration, identify the exact failing behavior, and make only the smallest evidence-supported correction. Do not repeat the same configuration change or assume deployment success means user-facing functionality is restored.


## 12. Blog Studio editorial workspace — added 2026-12-24

- Blog publishing remains on the existing standalone Sanity Studio; do not embed Sanity Studio in the Cloudflare Worker or move editorial content into Supabase.
- The Sanity post editor now has grouped Content, Publishing, Organization, and SEO/Social sections; headline/subtitle, excerpt, featured image with alt/caption, rich article body, author, category references, tags, featured flag, reading time, related posts, editorial status, publication toggle/date, SEO title/description/keywords, focus keyword, canonical URL, no-index, and social image.
- Blog categories are managed as their own Sanity documents. Authors remain managed as Sanity documents.
- The Studio editorial navigation groups All Articles, Drafts, In Review, Approved, Published, Categories, and Authors.
- Existing rich-text blocks remain in use, including images, YouTube/audio embeds, callouts, book embeds, dividers, and tables.
- Sanity Studio deployment workflow must use the recognized .yml extension at .github/workflows/deploy-sanity-studio.yml. The former .ym filename was not a recognized GitHub Actions workflow extension and has been removed.
- The changes are schema/configuration-only for Sanity Studio. They do not modify Supabase tables, RLS, credentials, store products, checkout, admin authentication, or Cloudflare application code.
- Editorial schema changes require the standalone Sanity Studio deployment workflow to run after merge to main. Confirm its run succeeds before claiming the new Studio interface is live.
- Scheduled publishing automation is not implemented by this change; publishedAt remains editorial metadata and does not itself schedule publication.

## 13. Deployment decision reaffirmed — 2026-12-25

The user's explicit deployment decision is that **Vercel must not be used for HaGeez**. This is not an open platform choice.

- Do not reintroduce Vercel configuration, deployment workflows, environment variables, preview deployments, or Vercel-specific instructions.
- Do not ask the user to open Vercel, inspect Vercel logs, configure Vercel, or restore a Vercel integration.
- The application deployment target remains **Cloudflare Workers with OpenNext/Wrangler**. Sanity Studio remains separately deployed as recorded above.
- This records the project's deployment direction; it does not by itself prove that every historical Vercel account/project/integration has been deleted externally. Do not claim external deletion without evidence.
- If repository cleanup reveals a Vercel reference, first determine whether it is an active dependency or merely historical documentation/configuration. Remove only in-scope active references using a reviewed, narrowly scoped change; do not delete unrelated resources.

## 14. User's cost and continuity requirements — reaffirmed 2026-12-25

- The user requires the project to remain on free services/free tiers. Do not propose paid plans by default.
- Do not configure or recommend a service that can automatically incur charges, enable paid billing, or upgrade a quota tier without the user's explicit approval. A card requirement or a provider's billing prompt is not permission to incur charges.
- For blog media, the user has stated that the available **15 GB Google Drive storage is sufficient** for the intended modest blog-image workload. Third-party product assets and downloads remain hosted by their respective providers where applicable.
- Preserve this cost constraint when evaluating storage, CDN, hosting, APIs, and automation. Explain quota limits and throttling plainly; never describe a free tier as unlimited.
- Keep instructions concise and step-by-step. Do not make the user repeat decisions already documented here.
- Maintain this file as the durable handover and change record. At the end of every task that changes code, configuration, infrastructure, integrations, or verified project status, update this file in the same task with the date, exact changes, commit/PR/run references, checks, deployment/verification state, and remaining risks. Do not update it with unverified assumptions.
- A documentation update itself must be reported with its commit SHA. Never claim a change was recorded unless the GitHub write succeeded.

## 15. Google Drive blog-media integration — status checked 2026-12-25

**PR #30:** [Use Google Drive for blog media storage](https://github.com/beteh2121-prog/hageez/pull/30)

- Current PR state checked on 2026-12-25: **open, draft, not merged**, targeting `main`.
- Head branch: `feat/blog-google-drive-media`.
- Inspected head commit: `05340963376c679caf7745e3a9aeb955802b423b`.
- GitHub Actions CI run `51769406358` (run #200) completed with conclusion **success**. This confirms that the reported CI workflow passed; it does not prove live OAuth or image-upload behavior.
- PR scope: Google Drive API image storage, server-side OAuth, Supabase `blog_media` metadata/index, Cloudflare Worker image delivery/cache, and preservation of existing native/Sanity image rendering.
- The PR description states that it does not perform a production deployment or database migration.

**Outstanding verification and safeguards:**

1. Google Drive OAuth has not yet been verified end to end against the deployed Cloudflare Worker.
2. Cloudflare Worker secrets for the Google Drive OAuth client and refresh token have not yet been confirmed as configured.
3. A real editor upload followed by public image retrieval/cache behavior has not yet been verified on the deployed Worker.
4. A complete media-library deletion/cleanup workflow is not yet implemented; unused Drive files may remain.
5. Do not merge PR #30 or deploy it until the OAuth and upload/read flow is tested and the remaining security/permission behavior is reviewed. Obtain the user's explicit approval before merging or deploying.
6. Keep Google Drive on its free Standard API tier and the user's existing 15 GB storage allowance. Do not enable Cloud billing, enroll in a paid API tier, or create any paid storage/CDN dependency.
7. Preserve existing Sanity image blocks and existing blog/editor behavior. Do not replace or migrate existing content as part of this integration without explicit authorization.

**Next safe action:** Continue reviewing PR #30's actual code, Cloudflare Worker compatibility, authorization/RLS behavior, OAuth callback handling, and image-delivery route. Use Cloudflare—not Vercel—as the deployment target. Record new findings here only after they are verified.

## 16. PR #30 code review checkpoint — 2026-12-25

Reviewed the PR #30 head branch source files and Cloudflare deployment configuration at commit `05340963376c679caf7745e3a9aeb955802b423b`. No application code was changed during this review.

**Confirmed from source:**
- `wrangler.jsonc` names the Cloudflare Worker `ethio-orthodox-store`, uses OpenNext's `.open-next/worker.js`, and enables `nodejs_compat`.
- `.github/workflows/deploy-cloudflare.yml` is a Cloudflare Workers deployment workflow triggered by pushes to `main` or manual dispatch. It builds with `npm run cf:build` and deploys with Wrangler. This PR's deployment path does not depend on Vercel.
- Google Drive OAuth connect and callback endpoints require an authenticated HaGeez admin; the callback checks the OAuth state cookie and exact configured origin.
- Upload endpoint requires an authenticated admin/editor, checks same-origin, enforces a 5 MB image limit, validates MIME type and file signature, uploads to Drive, and registers metadata in `blog_media`.
- Public media endpoint serves only Drive file IDs registered in `blog_media` and uses a server-only Supabase service client. It checks the metadata registry before serving cached or fetched media.
- The CMS migration includes authenticated editor policies for selecting, inserting, updating, and deleting `blog_media`; the metadata update performed by the editor is permitted by the reviewed migration policy.
- Existing Sanity image rendering remains supported alongside the new `url` field for uploaded images.

**Review risks / items not proven by CI:**
1. OAuth callback displays the refresh token once in a no-store, no-referrer plain-text response for the administrator to copy into a Cloudflare Worker secret. This is a sensitive manual step: do not share the response, take screenshots of it, or commit the token. A safer secret-provisioning flow could be considered later.
2. The public media route queries Supabase before checking the Cloudflare cache. This preserves the registered-media gate but means every image request still depends on a database lookup; it is a performance consideration, not a confirmed correctness defect.
3. The reviewed CI run validates build/type/lint/unit/RLS checks, but does not prove real Google OAuth, Drive upload, public image delivery, or edge-cache behavior on the deployed Worker.
4. The complete media deletion/cleanup workflow remains absent.
5. Confirm the exact deployed Worker hostname and Google OAuth authorized redirect URI match the constants in `src/lib/google-drive.ts` before OAuth testing.

**Review decision:** No confirmed code defect in the inspected paths requires an immediate patch based on source inspection alone. PR #30 remains **draft and unmerged**. Do not merge or deploy yet. The next verification must be an end-to-end OAuth + editor upload + public image read test on Cloudflare after the secrets are configured, with the user approving the actions. No Vercel work is required.

**Change record:** This section records a source review only. No application code, configuration, database, secrets, or deployment was changed.



## 17. Google Drive OAuth hostname check — 2026-12-25

- Re-fetched PR #30 metadata and the current feat/blog-google-drive-media source. PR #30 remains open, draft, and unmerged; head commit remains 05340963376c679caf7745e3a9aeb955802b423b.
- Re-verified src/lib/google-drive.ts: both GOOGLE_DRIVE_REDIRECT_URI and GOOGLE_DRIVE_CONNECT_ORIGIN use https://ethio-orthodox-store.beteh2121.workers.dev. The exact authorized redirect URI is https://ethio-orthodox-store.beteh2121.workers.dev/api/admin/google-drive/callback.
- Re-verified wrangler.jsonc: Worker name is ethio-orthodox-store. The source hostname and configured Worker name are consistent.
- Re-checked the PR head's GitHub Actions CI run 51769406358 (run #200): completed successfully. This is still build/test evidence only, not a live OAuth or upload test.
- Attempted to open the Workers.dev hostname through the available web check; the check could not access the URL. This does not establish that the Worker is down; live availability remains unverified.
- No code, secrets, Cloudflare settings, OAuth client settings, or deployment were changed.
- Next safe setup step: In the existing Google OAuth Web application client, verify that the Authorized redirect URI exactly matches the callback URI above. Do not create another Google Cloud project or enable billing. Then, before any OAuth test, verify the Worker is deployed and the callback URL is reachable; keep any refresh token private and store it only as a Cloudflare Worker secret.

## 18. Mandatory evidence-based technical decision standard — added 2026-12-25

The user explicitly requires independent, technically deep, reality-based recommendations. Do not agree with a proposal merely because the user suggests it, and do not defend an earlier recommendation when new evidence changes the assessment. The assistant acts as the project's lead developer and must explain the engineering reasoning, including disadvantages and uncertainty.

### Required research and decision method

For significant architecture, hosting, storage, database, CDN, security, or vendor decisions:

1. Inspect the actual current HaGeez implementation and its dependencies before recommending a migration or redesign.
2. Research current official vendor documentation, pricing, free-tier terms, API limits, billing requirements, account restrictions, and failure behavior. Use credible independent evidence where it adds value. Prefer primary sources for contractual/pricing claims.
3. Separate:
   - **Verified facts:** directly supported by current documentation, live configuration, source code, or reproducible tests.
   - **Engineering assessment:** reasoned implications of those facts for HaGeez.
   - **Unknowns:** behavior or terms that have not been verified.
   - **Recommendation:** the option that best meets the project's requirements, with explicit trade-offs.
4. Evaluate total operational cost, not just headline free storage: request/operation limits, egress, API quotas, payment-method requirements, overages, throttling, suspension, data retrieval, and migration/exit costs.
5. For any no-card / no-surprise-charge requirement, distinguish carefully between:
   - no card required to sign up;
   - no card required to use the free allowance;
   - no ability to incur a payable balance;
   - provider behavior when free limits are exceeded;
   - whether service is throttled, suspended, restricted, or later requires payment.
   These are different claims. Never infer that "no card required" guarantees all usage remains free or that the provider's service continues without restriction. Conversely, do not claim a provider can charge a card that was never supplied. Verify the provider's actual terms and enforcement behavior.
6. Do not make a final vendor choice from a single feature comparison. Assess performance, reliability, security, maintainability, compatibility with Cloudflare Workers/OpenNext, and realistic migration effort.
7. Do not overstate performance. Distinguish theoretical architecture benefits from measured production latency, cache-hit ratio, origin requests, and real-user experience.
8. Compare viable alternatives when useful, but do not introduce unnecessary services or replace working components without a demonstrated benefit.
9. If evidence is incomplete, say exactly what remains unknown and design a low-risk test to resolve it. Do not fill gaps with confident assumptions.
10. Give a clear recommendation, including reasons not to choose the alternatives. Change the recommendation when verified evidence warrants it.

### Free-service and billing guardrails

- The user's standing requirement remains: use free services/free tiers and avoid unexpected charges. Do not add a payment method, enable billing, accept a paid tier, or create a billable resource without explicit user approval.
- Do not equate a free allowance with unlimited free use. Document the exact allowance and what the provider says happens at/after each limit.
- Before recommending a service as safe without a payment method, verify the account and service requirements, including bucket visibility/access restrictions and whether a payment method is needed for the intended production configuration.
- Prefer configurations that can fail closed or stop accepting new uploads rather than silently create cost. Where possible, recommend explicit application-side quotas, alerts, and upload guards; do not imply these alone prevent provider-side charges.
- If a service's billing behavior cannot be verified sufficiently, label it unresolved rather than calling it safe or unsafe.

### Current blog-media architecture evaluation — decision remains open

As of 2026-12-25:
- The current implementation under review is PR #30, Google Drive blog-media integration. It is still **open, draft, and unmerged**; current checked head is `05340963376c679caf7745e3a9aeb955802b423b`. Its CI passed, but end-to-end OAuth/upload/public-read behavior is not verified.
- The user has asked whether Backblaze B2 may be preferable. B2 must be evaluated seriously on its actual free-tier and no-payment-method terms, private-bucket access model, Cloudflare Worker integration, API/transaction limits, egress, over-limit behavior, and practical operations.
- A no-card signup/free-tier statement by itself does not settle whether B2 is suitable for HaGeez production. In particular, verify whether the intended private-bucket + Cloudflare Worker design can be operated without a payment method, and verify the provider's documented behavior if limits are exceeded. Do not assume a public bucket is available without payment verification; inspect current official requirements.
- Google Drive, Backblaze B2, Cloudflare R2, and Supabase Storage are candidates for comparison. Keep Supabase as the existing database/auth platform unless a separate, evidence-supported database decision is made. Do not conflate a media-storage choice with a database migration.
- No decision to migrate from Google Drive to B2 (or another provider) has been made. Do not change PR #30, application code, storage resources, billing settings, or deployment until the comparison is completed and the user explicitly authorizes implementation.
- The prior recommendation to stay with Google Drive was provisional, not a permanent architecture decision. The later statement that B2 should become the preferred candidate was also premature without completing the verification. Treat both as opinions superseded by this evidence-based evaluation requirement.
- The next safe step is a source-backed comparison of the providers and a targeted review of PR #30's actual caching and image-delivery code. Present the findings and migration implications before changing anything.

### Documentation and continuity

Apply this decision standard in future sessions, even if conversation context is missing. Read this section before giving significant technical recommendations. Keep this master file current when a durable decision or verified status changes; do not record hypotheses as facts.


## 19. Backblaze B2 multi-account blog-media implementation — added 2026-12-25

**PR #31:** [Use Backblaze B2 for multi-account blog media storage](https://github.com/beteh2121-prog/hageez/pull/31)

- PR #31 is **open, draft, unmerged**, targets `main`, and is currently reported mergeable. Its branch is `feat/backblaze-b2-multi-account-media`.
- Latest checked PR head at this update: `02980fbe415f63409896a885f10d5e5fafeb5707`.
- The PR is a separate B2 implementation based on current `main`; it does not reuse or merge the Google Drive provider code from PR #30.
- PR #30 remains open/draft/unmerged. Do not merge both storage implementations. Review and verify PR #31 first; only after approval should PR #30 be closed as superseded.

### Implemented in PR #31

- `src/lib/backblaze-b2.ts`: small S3-compatible request signer using AWS Signature Version 4 and Web Crypto; no additional npm dependency was added.
- `src/app/api/admin/blog/media/route.ts`: authenticated/editor-only upload route, same-origin check, 5 MB limit, MIME/signature checks, atomic storage reservation, and failover across configured B2 accounts after explicit provider rejection.
- `src/app/api/blog-media/[mediaId]/route.ts`: stable HaGeez image URL; Cloudflare edge-cache lookup happens before Supabase metadata lookup; cache misses fetch from the exact B2 account recorded for that media row.
- `supabase/sql/blog_media_b2_multi_account.sql`: proposed additive schema for B2 account metadata, media account mapping, upload status, atomic byte reservation, and reservation cancellation. It has **not** been applied to the live Supabase project.
- `src/components/admin/BlogContentEditor.tsx`, `src/components/admin/BlogPostEditor.tsx`, and `src/features/blog/components/PortableTextComponents.tsx`: native blog image upload, alt/caption metadata, and rendering, while preserving Sanity image rendering.
- `supabase/tests/blog_cms_rls.sql`: SQL checks for service-role-only account metadata, priority allocation, capacity failover, and reservation release.
- `docs/backblaze-b2-multi-account.md`: setup, configuration, capacity, and operational notes.

### Multi-account design

- Each B2 account is represented by one row in `public.blog_media_storage_accounts`, with an alphanumeric alias, one private dedicated bucket, regional S3 endpoint, priority, `capacity_bytes`, and `used_bytes`.
- Each alias maps to two Cloudflare Worker secrets:
  - `B2_<ALIAS>_KEY_ID`
  - `B2_<ALIAS>_APPLICATION_KEY`
- Adding a second or later account does not require code changes: create a private bucket with a globally unique name, create a bucket-restricted application key, add the two Worker secrets, and insert one metadata row in Supabase.
- Credentials are not stored in Supabase, source control, or browser code. The implementation uses the B2 S3-compatible API; the Backblaze master application key is not supported by that API, so use a standard scoped application key.
- HaGeez allocates new uploads by priority. The SQL reservation update is atomic, so concurrent uploads cannot over-reserve the same configured capacity. If B2 explicitly rejects an upload, the route excludes that account and tries the next eligible account.
- Network timeouts and provider 5xx responses are treated as ambiguous: the reservation remains held to avoid silently under-counting bytes or duplicating an object.
- If no configured account has capacity, the upload is rejected. The application has no paid fallback, no automatic billing action, and no automatic account creation.

### Important limits and verified provider facts

- `capacity_bytes` is an application-side safety cap, **not** a live reading of total B2 account usage. `used_bytes` counts only uploads managed by HaGeez. Use one dedicated bucket per registered account and seed `used_bytes` if the bucket is not empty before HaGeez starts using it.
- Backblaze's Storage Usage API documentation says it is available only to customers with access to the Enterprise Web Console. Therefore, this implementation does not depend on that API to determine account usage.
- Backblaze S3-compatible requests use AWS Signature Version 4 and regional endpoints. Standard app keys are used; the master application key is not supported by the S3-compatible API.
- B2 bucket names are globally unique across accounts and must follow B2/S3 naming restrictions. The code and SQL constrain bucket names and endpoint/region consistency.
- B2 buckets are versioned by default. A simple S3 `DELETE` can create a delete marker while older versions remain stored. The first implementation therefore does not attempt automatic media deletion or decrement capacity after a simple delete. A proper deletion workflow must account for object versions before reducing `used_bytes`.
- Edge image cache TTL is one hour. A removed image could remain in cache until expiry; deletion/cache invalidation is not implemented yet.
- The ledger cannot account for files added outside HaGeez. Continue monitoring the B2 console and do not describe the ledger as a provider-reported quota.

Official Backblaze references reviewed:
- S3-compatible API: https://www.backblaze.com/docs/cloud-storage-s3-compatible-api
- Getting started / scoped application keys / regional endpoint: https://www.backblaze.com/docs/cloud-storage-get-started-with-a-backblaze-integration
- S3-compatible application keys: https://www.backblaze.com/docs/cloud-storage-s3-compatible-app-keys
- Storage Usage API availability: https://www.backblaze.com/docs/storage-usage-api
- Bucket naming and global uniqueness: https://www.backblaze.com/docs/cloud-storage-buckets
- S3-compatible API behavior and versioning: https://www.backblaze.com/apidocs/introduction-to-the-s3-compatible-api

### Verification and production status

- No B2 account credentials have been added to Cloudflare Worker secrets.
- No B2 bucket has been connected to HaGeez.
- The Supabase SQL script has not been applied to the live HaGeez project.
- No production code has been merged or deployed.
- No end-to-end private-bucket upload, retrieval, cache-hit, or two-account failover test has been completed.
- The first CI attempt on the initial PR head failed because the new SQL test block had an invalid dollar-quote delimiter. That test source was corrected in subsequent commits. The latest observed CI run when this section was drafted was still in progress; re-check the current head's GitHub Actions results before treating CI as passed.
- The repository's existing Vercel GitHub App automatically posted a `Vercel Preview Comments` check and preview reference on PR #31. The assistant did not open or use that preview. The no-Vercel deployment decision in Section 13 remains unchanged. This existing GitHub App integration should be disconnected by the repository owner if automatic Vercel preview activity is not wanted; do not use Vercel as a deployment target.

### Next safe actions

1. Inspect the latest PR #31 diff and current CI results, including TypeScript/lint and the PostgreSQL SQL test.
2. Fix any failing checks on the PR branch; do not merge.
3. After CI passes, test one private B2 account and then a second account with real credentials supplied through Cloudflare Worker secrets. Keep all credentials private.
4. Confirm actual Worker image delivery and cache behavior. Do not claim production performance until measured.
5. Complete a version-aware media deletion/reconciliation design before enabling a media-library deletion workflow.
6. Obtain explicit approval before applying the Supabase SQL, changing Cloudflare secrets, merging, or deploying.


### Verification update — 2026-12-25 13:04

- Read-only inspection of the verified live Supabase project `ppyvxclxdyyvtrmeklqq` confirms that `public.blog_media` already exists and currently contains **0 rows**. Its existing columns include `object_key`, nullable `public_url`, `file_name`, `mime_type`, `size_bytes`, `alt_text`, `caption`, and `uploaded_by`. The B2 SQL is an additive extension of this existing table. No live SQL was executed.
- The live `blog_media` ACL shows anon cannot SELECT, authenticated has the existing editorial SELECT grant, and service_role has its service access. The live database also has default privileges that can grant broad rights on newly created public tables. Therefore PR #31 explicitly revokes table privileges from PUBLIC, anon, and authenticated on the new account-registry table, then grants service_role access only.
- The SQL test now checks account-table access while running as anon/authenticated and tests capacity allocation while running as service_role. The earlier CI failure on the previous head showed that the new table was still readable by anon; the latest migration revision adds an explicit `REVOKE ALL PRIVILEGES ON TABLE ...`. This fix is not yet confirmed by a completed CI run.
- The latest checked PR head before this addendum was `36d7ad25bc353a0918a8d71f6430ee5ea264c6b7`; PR #31 was reported mergeable and still draft/open. Latest CI run observed for that head: run `51789300640`, queued/in progress at the time of this update.
- A previous CI run on head `5d032223ad2e85731368d70e441340f40812eb09` passed lint and TypeScript after the Web Crypto/Fetch ArrayBuffer typing fix, but its SQL test failed on an earlier malformed migration version. Do not treat the PR as green until the latest head completes all CI jobs.


### Verification update — 2026-12-25 13:18

- Fixed the CI privilege assertion test: the earlier test used a constant `1 / 0` expression inside a SQL `CASE`, which PostgreSQL can constant-fold during planning. It did not prove that anonymous access was actually granted. The replacement uses PL/pgSQL role-context assertions and avoids that false failure.
- On PR head `b3ae758206bdbe817d87c7b82a3e1efab0d2ec2e`, GitHub Actions run `51790977205` has passed:
  - Blog CMS RLS tests, including B2 account metadata privilege checks and primary/secondary allocation/capacity reservation tests.
  - ESLint.
  - TypeScript `tsc --noEmit`.
- At the time of this update, Unit tests were still running through dependency installation; build verification had not yet started. Do not call the entire CI pipeline green until every job completes successfully on the latest PR head.
- After that run began, the B2 setup guide was clarified: Backblaze's free storage allowance is account-level, not per bucket. To make HaGeez's per-bucket ledger a safe approximation, dedicate each B2 account to HaGeez and use one registered bucket in that account; do not add untracked files/buckets to the same account. This documentation-only change is commit `e01b8de9a11448faeed5e13252a0af306f6a2ef8`; verify CI for this newer head too.

## 20. PR #31 CI and Cloudflare cache review — 2026-12-25

### Latest CI verification

- PR #31 head before this documentation update was `4e2a1a41f5bd61194ffa5cef9bc6177070f692d7`.
- GitHub Actions CI run `51791338428` completed with **success** on that exact head.
- All four jobs passed: Blog CMS RLS tests; lint and TypeScript; unit tests; and build verification, including the Cloudflare Worker build check.
- This confirms the repository's automated checks on that commit. It does **not** prove a real B2 Signature V4 request, private-bucket upload/read, edge-cache hit, or two-account failover against live B2 accounts.
- A documentation correction was then committed to `docs/backblaze-b2-multi-account.md` as `8998fc686014bda7883d78871809db938cfe1475`. This creates a newer PR head and triggers another CI run; re-check CI for the new head before treating the PR's current head as green.

### Cache behavior — important qualification

- The reviewed media route attempts `caches.default.match/put` before Supabase metadata lookup. It catches cache errors, so an unavailable cache does not prevent image delivery.
- The reviewed `wrangler.jsonc` does not enable the newer Workers Cache feature. The recorded Worker URL is `https://ethio-orthodox-store.beteh2121.workers.dev`.
- Cloudflare's Cache API documentation says functional Cache API operations are available on custom domains. Therefore, do not claim that the current `workers.dev` deployment receives the intended Cache API benefit. The code can still deliver images, but repeated requests may still invoke the Worker and Supabase/B2 origin.
- Cloudflare's newer Workers Cache is designed to work on `workers.dev` and can return cached responses before Worker execution. However, Cloudflare states that every inbound request is charged at the normal Workers request rate even when served from cache. Workers Free currently includes 100,000 requests/day; exceeding the daily limit returns Error 1027. The connected account's actual plan and usage are not verified.
- **Cost guardrail:** Do not enable Workers Cache, change the Worker compatibility date, or upgrade Wrangler solely to activate caching until the account's actual plan and billing behavior are checked. No billing setting or deployment was changed during this review.
- The B2 setup guide was corrected in commit `8998fc686014bda7883d78871809db938cfe1475` so it no longer promises active edge caching on the current hostname.

### Remaining code-review and operational gaps

1. No deterministic unit tests currently prove the custom AWS Signature Version 4 signer against a known test vector or live B2 endpoint.
2. No live test proves private-bucket PUT/GET, actual MIME/content delivery, or a two-account rejection/capacity failover.
3. Ambiguous uploads and failed finalization intentionally retain reservations. There is no automated expiry/reconciliation workflow; manual reconciliation is required and can strand capacity until reviewed.
4. No complete media deletion/version cleanup/cache invalidation workflow exists. Do not manually delete B2 objects while referenced by HaGeez.
5. No live B2 account credentials, Cloudflare secrets, SQL migration, production merge, or deployment have been performed.

### Current decision

- PR #31 remains **draft, open, and unmerged**. Do not merge until the cache behavior is accurately understood, signer tests and operational reconciliation are reviewed, and live B2 testing is completed.
- PR #30 remains a separate draft Google Drive implementation. Do not merge both competing media-storage implementations.
- The current work has changed documentation on the PR branch only. No production database, Cloudflare settings/secrets, or deployed application was changed.


## 21. PR #31 B2 request preparation safety review — 2026-12-25

### Changes committed to the PR branch

- The B2 adapter now distinguishes failures detected before `fetch()` from failures after the network request begins.
- `B2RequestPreparationError` represents failures that occur before a request can reach Backblaze. Account-specific configuration failures (missing alias secrets, invalid endpoint/bucket/object-key configuration) are marked separately from Worker signing/runtime failures.
- The upload route now releases a reservation after a confirmed pre-network preparation failure. If the failure is account-specific, it excludes that account and continues to the next configured account. If request signing/runtime preparation fails globally, it releases the reservation and returns an error.
- Network/fetch failures remain ambiguous and keep the reservation. Provider 5xx responses and failed media-record finalization also continue to retain capacity for reconciliation.
- Added `src/lib/__tests__/backblaze-b2.test.ts` for missing secrets, invalid endpoint and object-key validation, Worker environment validation, and a successful mocked PUT's AWS Signature V4 header structure and payload hash.
- No new dependency was added.

### Verification qualification

- These are code changes on the PR branch only. They have not been merged or deployed.
- The new unit tests check request construction and signature-header structure; they are **not** an official AWS Signature Version 4 known-answer test vector and do not prove that Backblaze accepts the signature. A known-vector test and live B2 test remain required.
- Re-check the latest PR head's GitHub Actions after these commits. Do not infer CI success from the previous head's successful run.
- No B2 credentials, buckets, Cloudflare secrets, Supabase SQL, production database, or deployment were changed.


## 22. PR #31 SigV4 canonical URI and deterministic signature review — 2026-12-25

- Reviewed the request-signing implementation against AWS's official S3 Signature V4 documentation and Backblaze's S3-compatible API documentation.
- Found a canonical URI edge case: JavaScript `encodeURIComponent` leaves `!`, `'`, `(`, `)`, and `*` unescaped, while AWS SigV4 requires RFC 3986 encoding of these characters. The B2 adapter now percent-encodes those characters in each object-key path segment while preserving slash separators.
- Added an exact deterministic signature assertion for a fixed timestamp, payload, B2-style region/host, and object key containing reserved punctuation. The expected signature was independently calculated from the SigV4 HMAC-SHA256 steps; this is a reproducible known-answer fixture for this exact request shape, not Backblaze's live acceptance test.
- AWS documents the canonical request format, URI-encoding rules, and a published signature test suite. Backblaze confirms its S3-compatible API requires SigV4 and uses regional endpoints. References: https://docs.aws.amazon.com/AmazonS3/latest/developerguide/sig-v4-header-based-auth.html and https://www.backblaze.com/apidocs/introduction-to-the-s3-compatible-api
- This change remains PR-branch-only. Re-check all CI jobs on the new head. It still does not prove a live B2 PUT/GET or account failover.


## 23. PR #31 reservation cancellation and ledger integrity review — 2026-12-25

- Tightened `cancelReservation` in the upload API: it now requires the Supabase RPC to return boolean `true`. A successful HTTP/RPC call returning `false` is no longer mistaken for a confirmed capacity release.
- Tightened `cancel_blog_media_upload`: it now subtracts the reservation only when the account ledger has at least the reserved byte count. If the ledger would underflow, the function raises `BLOG_MEDIA_STORAGE_LEDGER_UNDERFLOW`; PostgreSQL rolls back the preceding media-row deletion, preserving evidence for review instead of silently resetting usage to zero.
- Extended the isolated SQL test to verify that a second cancellation returns false and that a simulated ledger-underflow failure rolls back the media-row deletion.
- These changes are on PR #31 only. CI must be checked on the newest head. No live Supabase migration or production database change was performed.


## 24. PR #31 URL builder CI failure and correction — 2026-12-25

- The first CI run after the reserved-character test failed because the URL builder's inserted code contained literal backslash-n sequences in a line comment. That commented out the path-building statements; the function consequently returned the endpoint root. The failure was isolated to the new URL path builder and was not a live upload issue because no B2 credentials or production deployment exist.
- Corrected the source to use real line breaks and explicitly construct the URL from the validated endpoint origin plus the encoded bucket/object path. This retains the bucket and key path and applies RFC 3986 escaping to reserved punctuation.
- Replaced the loose Authorization-header format assertion with an exact deterministic signature fixture. Expected signature: `b153791b5a9292de2734d1fe320f068a235b8e355d9f24d2b80f592875ee983e` for the fixed test request. It is independently reproduced from the canonical request and HMAC-SHA256 derivation, not a live B2 acceptance test or an AWS published fixture.
- The preceding CI run failed one B2 unit test (URL pathname was `/`); SQL RLS tests, lint, and TypeScript passed. The new head must pass the full CI workflow before proceeding.



## 25. PR #31 latest CI and AWS SigV4 test — 2026-12-25

- Verified PR #31 head `b3acb38483b285db062a00a6bd61ab4ac26712db` with GitHub Actions run `51800298487`: all four jobs passed (Blog CMS RLS tests, lint/TypeScript, unit tests, and Cloudflare build verification).
- Continued code review of the B2 upload route, image-delivery route, signer, and SQL reservation/cancellation functions. The reviewed implementation enforces authenticated admin/editor uploads, same-origin requests, 5 MB size and image-signature checks, private-bucket access through Worker secrets, atomic capacity reservations, and conservative handling of ambiguous provider outcomes.
- Added `signAwsV4CanonicalRequest` to `src/lib/backblaze-b2.ts` so the canonical-request signing step can be tested independently, and added a test based on the AWS S3 published PUT-object signature example in `src/lib/__tests__/backblaze-b2.test.ts`.
- The changes are on PR branch `feat/backblaze-b2-multi-account-media` at head `ca48fa70aa28049a10060ed197edb36178abdcbe`. CI run `51801275340` is still in progress at this update: Blog CMS RLS tests and lint/TypeScript have passed; the Unit tests job is still installing dependencies; build verification has not yet been reported. Re-check the exact head and every job before treating CI as green.
- The AWS documentation example is a test fixture only. It does not prove that Backblaze accepts a real request or that live B2 upload/download works.
- No B2 credentials, Cloudflare Worker secrets, live Supabase SQL, production deployment, merge, or production code change has been performed. PR #31 remains draft/open/unmerged.
- Remaining production gates: finish CI on the newest head; complete real private-bucket PUT/GET and second-account failover tests after the user configures credentials securely; decide a version-aware deletion/reconciliation workflow; verify deployed Worker caching. Do not merge or deploy until these gates and user approval are complete.


## 26. PR #31 AWS SigV4 published-fixture correction — 2026-12-25

- Re-checked the latest PR #31 branch and found two mistakes in the new AWS published PUT-object signature test fixture: the canonical request was joined with the literal two-character sequence `\\n` instead of actual newline characters, and the published example secret key had a plus sign where AWS documents a slash.
- Corrected both fixture values in commit `d9d3eb1cbd1797c13226160f3d09327288394333` on `feat/backblaze-b2-multi-account-media`.
- Independently recomputed the corrected AWS example using the documented canonical-request hash and HMAC-SHA256 key derivation; the resulting signature matches AWS's published expected signature `98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd`.
- This correction is test-only; it does not change the production signer implementation.
- The new commit has been pushed to the PR branch. GitHub Actions for this exact head had not yet appeared at the time of this update; verify a fresh CI run and all jobs before treating the current PR head as green.
- PR #31 remains open, draft, and unmerged. No production code, Supabase database, Cloudflare secrets, B2 accounts, or deployment were changed.


## 27. PR #31 latest CI checkpoint — 2026-12-25 17:46 Addis Ababa time

- Re-fetched PR #31 after the branch advanced. It remains open, draft, unmerged, and targets `main`.
- Current head: `fdd2a5a96703fef3c2bf488d7120f873fc027e0c`.
- Latest GitHub Actions run for this exact head: [#253](https://github.com/beteh2121-prog/hageez/actions/runs/51801935978).
- At this checkpoint, Lint & TypeScript is in progress at Node setup; Blog CMS RLS tests are in progress initializing containers. Unit tests and Build verification have not yet reported results.
- The prior run #251 was for an older head (`7480e2ac62fa6cf116cd5ef32f224bd24f2d662f`) and cannot be used to certify the new head.
- The branch's latest Section 26 records a test-only correction to the AWS published SigV4 fixture (literal escaped newline corrected to actual newlines; secret key corrected to the AWS-documented value). The expected signature is the AWS-published value. Verify the test actually passes in the current CI run.
- No code changes, merge, deployment, live Supabase migration, Cloudflare secret changes, or live B2 operations were performed in this checkpoint.
- Next: poll run #253 until every job completes. If any job fails, inspect its logs and fix only on the PR branch. Do not merge or deploy. Live B2 verification and a version-aware deletion/reconciliation design remain outstanding.


## 28. PR #31 full CI pass and static review — 2026-12-25

### Verified CI

- Re-fetched PR #31. It remains open, draft, and unmerged.
- Latest code/documentation head at verification: `a818c6d2f8db6fa94fa92011c1c1674bf003466a`.
- GitHub Actions run [#254](https://github.com/beteh2121-prog/hageez/actions/runs/51801974993) completed successfully on that exact head.
- All four jobs passed: Lint & TypeScript; Blog CMS RLS tests; Unit tests; Build verification (including the Cloudflare Worker build).
- Earlier run #253 was on the preceding code head and is superseded for current verification.

### Additional static review

- Re-read the current B2 signer, upload route, image-delivery route, SQL migration, and SQL tests.
- The AWS S3 published Signature V4 PUT example is now represented as a deterministic unit test; CI passing confirms the fixture and current signer calculation pass together.
- The SQL allocation test exercises priority selection, capacity-based selection of the secondary account, capacity exhaustion, reservation cancellation, repeated cancellation, and ledger-underflow rollback. These are sequential isolated-database tests; they are not a concurrent stress test and do not prove race behavior under production load.
- The upload route rejects unauthenticated/non-editor users, checks same-origin, limits the request/file size, validates the declared image MIME against basic file signatures, reserves capacity before B2 PUT, and retains reservations for ambiguous network/5xx outcomes.
- Image retrieval is cache-first and then checks ready media metadata before issuing a signed private B2 GET. The route sends public cache headers; actual cache hit behavior and deletion staleness still need deployed verification.
- No code changes were made during this review. No live database migration, Worker secrets, B2 credentials, merge, or deployment occurred.

### Remaining blockers before production

1. Live private-bucket PUT/GET test using credentials stored only as Cloudflare Worker secrets.
2. Real failover test with two independently configured B2 accounts, including a deliberately unavailable/rejected first account.
3. Reservation reconciliation for ambiguous upload outcomes and failed finalization. Do not automatically expire/release an ambiguous reservation without proving the object is absent; otherwise the ledger can undercount storage.
4. Version-aware deletion and cache invalidation. A delete marker alone may not reclaim prior B2 object versions; do not decrement the ledger until physical versions are accounted for.
5. Verify actual edge caching and stale-content behavior on the chosen production hostname.
6. Consider a concurrent reservation test before relying on capacity allocation under multiple simultaneous editors.

### Decision

- Keep PR #31 draft/open/unmerged. CI is green on the current head, but live B2 and operational safety gates remain.
- Do not merge, deploy, apply the SQL migration, or change Cloudflare secrets without explicit user approval.


## 29. PR #31 reconciliation cancellation test and CI correction — 2026-12-25

- PR #31 remains open, draft, and unmerged.
- Added a SQL regression test for the confirmed-absent reconciliation branch: an old reservation is claimed into `reconciling`, cancellation releases its reserved bytes exactly once, and a second cancellation returns false.
- Test commit: `cf198ae33b6fbee4d1cb142bcb133ab69095ee42`.
- CI run [#262](https://github.com/beteh2121-prog/hageez/actions/runs/51805281608) passed Lint & TypeScript, Unit tests, and Build verification, but the Blog CMS RLS test failed because an apostrophe inside the single-quoted PL/pgSQL test body terminated the body early. This was a test-fixture syntax error, not a failing storage assertion.
- Corrected the comment without changing test behavior in commit `456d79a6e19d1b08240eb6e4c288042f59048da6`.
- New CI run [#263](https://github.com/beteh2121-prog/hageez/actions/runs/51806623888) was queued and had started at the time of this update; it must complete successfully on the exact current head before this test is considered verified.
- Static concurrency review: `reserve_blog_media_upload` iterates candidate accounts and performs a conditional atomic `UPDATE` that rechecks enabled status and remaining capacity while acquiring the row lock. This structure prevents two concurrent reservations from both consuming the same remaining bytes. It is a code-level assessment only; a multi-session stress test has not yet been run.
- Reconciliation claiming uses `FOR UPDATE SKIP LOCKED` plus a five-minute lease, preventing concurrent reconcilers from claiming the same row simultaneously. A crashed invocation can be reclaimed after lease expiry.
- No concurrent stress test, live B2 request, production SQL migration, Worker secret change, merge, or deployment was performed.
- Next: verify run #263; add a genuine multi-session reservation stress test if practical; then review object-version-aware deletion and cache invalidation. Do not merge or deploy.


## 30. PR #31 concurrent capacity reservation test added — 2026-12-25

- Re-verified PR #31 before making changes: it remained open, draft, unmerged, and targeted `main`. The prior CI run [#264](https://github.com/beteh2121-prog/hageez/actions/runs/51806677146) passed all four existing jobs on the then-current head.
- Added `supabase/tests/blog_media_b2_concurrency.sh`, which starts 40 independent PostgreSQL client processes concurrently against one isolated 100-byte test account. Each requests a 10-byte reservation through the real `reserve_blog_media_upload` RPC.
- The test requires exactly 10 successful reservations, exactly 30 explicit `NO_CONFIGURED_STORAGE_CAPACITY` rejections, a final `used_bytes=100` ledger, and exactly 10 pending media rows. It cleans up its test account and media rows on exit.
- Updated `.github/workflows/ci.yml` to run this multi-session test after the existing isolated Blog CMS/RLS SQL suite, using only the disposable PostgreSQL service in GitHub Actions.
- Code/workflow commit: `a6127037bdb8f5f8505df36491975619de43f67f`. CI run [#266](https://github.com/beteh2121-prog/hageez/actions/runs/51807757865) was still in progress at this documentation update. The new concurrency test is not yet verified; check its step result and the other CI jobs before relying on it.
- No live Supabase project, production database, B2 bucket, Worker secret, merge, or deployment was touched. PR #31 remains draft/open/unmerged.
- Next: confirm run #266; if it fails, inspect the exact failure and correct only the PR branch. Then continue the deletion/versioning and cache-invalidation review. Never decrement the B2 ledger merely because a delete marker was created; account for retained object versions first.


## 31. PR #31 media permission hardening and deletion/cache review — 2026-12-25

### Confirmed permission flaw and correction
- Reviewed the original CMS schema and the B2 migration together. The initial schema granted authenticated editors broad INSERT, UPDATE, and DELETE privileges on `public.blog_media`. Without hardening, a client could bypass the B2 reservation/cancellation RPCs by inserting, changing storage fields, or deleting media metadata directly.
- Updated `supabase/sql/blog_media_b2_multi_account.sql` to revoke client INSERT/DELETE and broad UPDATE on `blog_media`. Authenticated editors retain column-level UPDATE only for `alt_text` and `caption`, which `BlogPostEditor.tsx` currently updates. The service role retains full table access for the upload/reconciliation flows. Removed the now-unneeded editor INSERT and DELETE policies.
- Added SQL checks in `supabase/tests/blog_media_b2_multi_account.sql` to verify anonymous roles have no write access, authenticated roles cannot insert/delete or update storage-accounting fields, and editors retain descriptive-field updates.
- Commits: migration `bfd309e43254f4bd553aa2d4c40897105aed0a4b`; SQL permission tests `bfa793a5c1962711ba06c7816fe5aabfeb81a4dd`.

### B2 deletion research and decision
- Verified against Backblaze's official documentation that an S3 `DELETE` without `versionId` creates a delete marker; it does not reclaim the prior object version. Deleting a specific `versionId` permanently removes that version. Backblaze buckets are versioned by default. References are recorded in `docs/backblaze-b2-multi-account.md`.
- A safe deletion flow must check current post content and retained revision snapshots, atomically claim the media row, list all versions for the exact object key (including markers and pagination), delete each by version ID, re-list to verify absence, and only then decrement `used_bytes` and finalize metadata deletion. Any ambiguous provider outcome keeps the ledger reservation held.
- Do not enable automatic B2 lifecycle expiry for these buckets until there is a reconciliation mechanism for provider-side deletions; otherwise the application ledger can drift.
- The editor's current remove-block action only removes a block from the unsaved content state. There is no complete media-library deletion workflow in this PR. Preserve media until a safe reference-aware deletion design is implemented.

### Cache review
- Current media response headers are `max-age=300, s-maxage=3600`; the shared-cache TTL is one hour.
- Cloudflare documents that Cache API storage is data-center-local and does not replicate globally. The current `workers.dev` hostname does not provide functional `caches.default` operations. The newer Workers Cache is separate and is not enabled in `wrangler.jsonc`.
- Therefore, do not claim current edge-cache hits or global cache invalidation. A future deletion workflow must use a tested global invalidation design or explicitly accept and document stale-cache TTL behavior. No cache settings or production deployment were changed.

### CI checkpoint
- The concurrent reservation test passed in run [#266](https://github.com/beteh2121-prog/hageez/actions/runs/51807757865): 40 parallel database sessions yielded exactly 10 accepted reservations, 30 capacity rejections, and a 100-byte ledger.
- The permission-hardening changes triggered run [#268](https://github.com/beteh2121-prog/hageez/actions/runs/51807967772). At this documentation update, its RLS/permission test job was still in progress; verify the complete run before considering the new SQL permission assertions verified.
- PR #31 remains open, draft, and unmerged. No live Supabase migration, B2 credentials, Worker secrets, merge, or deployment was performed.


## 32. Latest CI and editor-reference review — 2026-12-25

- Rechecked PR #31 at head `3416430be9ead6dcc768a81904031160e0cde028`. PR remains open, draft, unmerged, and mergeable.
- Latest CI run [#270](https://github.com/beteh2121-prog/hageez/actions/runs/51808038009) passed all four jobs on this head: Blog CMS RLS + multi-session concurrency test, Lint & TypeScript, Unit tests, and Build verification (Next.js + Cloudflare Worker build).
- The permission-hardening run [#268](https://github.com/beteh2121-prog/hageez/actions/runs/51807967772) also passed all four jobs, including the new media-table permission assertions. The latest #270 run repeated the same SQL/concurrency checks.
- Updated PR #31 description to remove the inaccurate implication that effective cache-first edge delivery is already established on `workers.dev`. It now explicitly says the route has best-effort Cache API integration and that live caching remains unverified.
- Reviewed `BlogContentEditor.tsx`: removing an image block only removes it from the in-memory article content; it does not delete the B2 object or metadata. Saving revisions snapshots the prior article content, so a safe future deletion flow must search both current post content and retained revision snapshots before considering an image unused. The current behavior intentionally leaves orphaned media stored rather than deleting potentially referenced versions.
- Reviewed `BlogPostEditor.tsx`: editor writes only `alt_text` and `caption` to `blog_media`, consistent with the new column-level grants. These are the only client-side media-table update fields in the current editor.
- No further code change was required for this reference/deletion review. No B2 live request, production migration, Worker secret, merge, or deployment was performed.
- Remaining blockers: live one-account B2 upload/retrieval, second-account failover/rejection, verified Worker secret configuration, effective cache behavior on the real hostname, and reference-aware/version-aware deletion.


## 33. PR #31 latest-head CI and reconciliation review — 2026-12-25

- Rechecked PR #31 at head `2aace90bd2e9d0184c5f0e9690da14465a26b76c`. It remains open, draft, unmerged, and mergeable.
- CI run [#271](https://github.com/beteh2121-prog/hageez/actions/runs/51809135584) completed successfully on that exact head. All four jobs passed: Blog CMS RLS tests (including concurrent B2 capacity reservations), Lint & TypeScript, Unit tests, and Build verification (Next.js + Cloudflare Worker).
- Re-read the B2 signer, upload endpoint, media-delivery endpoint, reconciliation endpoint, and SQL migration. The current code contains the previously documented safeguards: private signed B2 requests; atomic capacity reservation; explicit rejection failover; retained reservations for ambiguous network/5xx outcomes; service-role-only storage RPCs; and a leased HEAD-based reconciliation process for stale pending uploads.
- Reconciliation only releases capacity after B2 returns 404, and only finalizes a record when HEAD content-length and content-type match the reserved metadata. Ambiguous results and mismatches remain reserved for review. This has CI coverage, but live behavior against real B2 credentials and buckets remains unverified.
- The media-delivery route still has best-effort Cache API integration. Do not count on effective caching or global invalidation on the current `workers.dev` hostname.
- No additional code change was made during this review. No live B2 request, Supabase migration, Worker secret configuration, merge, or deployment occurred.
- Production gates remain: live private-bucket upload/retrieval, two-account failover test, verified Worker secrets/deployment, a tested caching strategy for the chosen hostname, and reference-aware/version-aware deletion. PR #31 remains draft and must not be merged or deployed without explicit approval.


## 34. Live Supabase target and migration baseline verified — 2026-12-25

- Read-only Supabase project discovery confirmed the intended project exists and is healthy: project name `My PODKDP web`, project ref `ppyvxclxdyyvtrmeklqq`, region `us-east-1`, PostgreSQL 17, status `ACTIVE_HEALTHY`.
- Read-only migration history currently lists only `20261224142457 native_blog_cms_initial_schema` and `20261224153134 create_blog_media_storage_bucket`. The B2 multi-account migration is not recorded as applied.
- A read-only catalog query confirmed `public.blog_media` exists, while `public.blog_media_storage_accounts` does not. None of the three B2 media columns (`storage_account_id`, `upload_status`, `reconciliation_started_at`) are present, and none of the four B2 reservation/reconciliation RPCs are present.
- This is the expected pre-migration baseline. No SQL was written, no migration was applied, and no live schema, data, credentials, Worker secrets, deployment, merge, or billing settings were changed.
- PR #31 latest head at this checkpoint: `af3625e05ca5ad0b40532ec6ef02dc4e9fdfca2b`; PR remains open, draft, unmerged, and mergeable. CI run [#272](https://github.com/beteh2121-prog/hageez/actions/runs/51810161777) passed all four jobs on the latest head.
- Next: before any B2 integration request, establish whether the user has one or two existing B2 accounts/buckets and whether the Cloudflare Worker secrets are configured. Do not ask for or accept secret values in chat. Prepare a test-only B2 account/bucket and isolated configuration first; do not apply the migration to the live Supabase project merely to experiment. Do not merge or deploy without explicit approval.


## 35. Supabase B2 migration and primary account setup — 2026-12-25 (supersedes the pre-migration baseline in Section 34)

- The verified live project is `ppyvxclxdyyvtrmeklqq` (project name `My PODKDP web`, region `us-east-1`, PostgreSQL 17; previously confirmed `ACTIVE_HEALTHY`).
- The B2 multi-account migration was explicitly approved and successfully applied. Migration history records `20261225170526 blog_media_b2_multi_account`.
- Post-migration verification confirmed `public.blog_media_storage_accounts` exists with RLS enabled; B2 media columns and four reservation/reconciliation functions exist; client roles have no access to the account registry or B2 RPC execution.
- Primary registry row:
  - alias: `primary`
  - bucket: `hageez-blog-media-primary`
  - endpoint: `https://s3.us-east-005.backblazeb2.com`
  - region: `us-east-005`
  - application-side capacity: `9,000,000,000` bytes
  - initial ledger: `0` bytes
  - priority: `1`, enabled.
- The user's B2 dashboard setup shows a private, encrypted bucket and a bucket-restricted Read/Write application key. Never request or store either credential in chat.
- The user reports adding the primary credentials as Cloudflare Worker secrets: `B2_PRIMARY_KEY_ID` and `B2_PRIMARY_APPLICATION_KEY`. This is user-reported and has not been independently verified through a Cloudflare connector.
- No real B2 PUT/GET has been performed by the deployed HaGeez Worker. The secrets do not activate the feature while PR #31 remains unmerged.
- The B2 capacity ledger is an application-side cap, not a provider-reported account quota. No billing or paid fallback was configured.

## 36. PR #31 current checkpoint after primary B2 setup — 2026-12-25

- PR #31 remains open, draft, and unmerged; it targets `main`. Latest checked head: `07ca879b96c923432ade3c789311101dd294903b`.
- GitHub Actions run [#273](https://github.com/beteh2121-prog/hageez/actions/runs/51811623495) completed successfully on this head. All four jobs passed: Blog CMS RLS/concurrency tests, Lint & TypeScript, Unit tests, and Next.js/Cloudflare Worker build verification.
- The user confirmed that the primary B2 Worker secrets have been added in Cloudflare. Secret values must remain private; no screenshot or value is needed.
- The live Supabase migration and primary registry row are in place, but the PR's upload and delivery routes are not active in production until code is merged and deployed.
- No merge or deployment has been authorized or performed. No live B2 upload, retrieval, or two-account failover test has been performed.
- Remaining release gates: safely exercise one-account private PUT/GET, design and test second-account failover before adding a second account, confirm Worker secret binding on a controlled deployment, and decide on a tested caching approach. Version-aware/reference-aware deletion remains unimplemented; do not delete media or decrement capacity on a simple delete marker.
- Keep PR #31 draft/open. Do not merge or deploy until live verification and outstanding operational safeguards are completed and the user explicitly approves.


## 37. Isolated B2 diagnostic Worker prepared — 2026-12-25

- Added `scripts/b2-smoke-test-worker.ts`, configured separately by `wrangler.b2-smoke-test.jsonc`; its Worker name is `hageez-b2-smoke-test`, not the production `ethio-orthodox-store`.
- The diagnostic endpoint uses the existing `b2Request` SigV4 helper and targets only the primary private bucket `hageez-blog-media-primary` in `us-east-005`.
- It exposes only token-protected `POST /write` (fixed small plain-text payload, random object key under `hageez-smoke-tests/`) and `GET /read/<uuid>` (exact payload verification). It has no arbitrary upload, list, delete, bucket-management, Supabase, or blog-media operation.
- Added `docs/b2-smoke-test.md` with setup and manual verification steps. The separate diagnostic Worker requires its own three secret bindings: `B2_PRIMARY_KEY_ID`, `B2_PRIMARY_APPLICATION_KEY`, and a distinct high-entropy `B2_SMOKE_TEST_TOKEN`. Do not reuse or copy the test token into source control.
- Added CI job `b2-smoke-worker-build` to run Wrangler's `--dry-run` build against the separate config. This is a build-only check; it must not deploy.
- No diagnostic Worker has been deployed, no diagnostic secrets have been configured, and no live B2 PUT/GET has been performed. The test objects are not automatically deleted; the docs require removing every object version by exact identity after testing.
- PR #31 remains draft/open/unmerged. No production Worker change, merge, deployment, billing change, or resource creation was performed by this preparation.


## 38. Isolated diagnostic deployment workflow prepared — 2026-12-25

- Added `.github/workflows/deploy-b2-smoke-test.yml`. It is manual-only and requires the exact dispatch confirmation `DEPLOY hageez-b2-smoke-test`; its default is `NO`.
- The workflow explicitly deploys `wrangler.b2-smoke-test.jsonc`, checks that its configured Worker name is `hageez-b2-smoke-test`, and never invokes the production `wrangler.jsonc` deployment.
- The workflow requires separate GitHub Actions secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `B2_PRIMARY_KEY_ID`, `B2_PRIMARY_APPLICATION_KEY`, and a distinct `B2_SMOKE_TEST_TOKEN`. It does not read or change production Worker secrets.
- Updated the diagnostic Worker with a fail-closed `B2_SMOKE_TEST_ENABLED === 'true'` guard. The deployment workflow deliberately does not set this flag, so a deployed diagnostic Worker remains inert and returns HTTP 503 until separately enabled after cleanup safeguards are verified.
- Updated `docs/b2-smoke-test.md` with the workflow, secret names, disable-by-default behavior, and live-test gates.
- The diagnostic currently has no version-aware cleanup endpoint. B2 version deletion permissions and lifecycle cleanup for `hageez-smoke-tests/` are not yet verified. Do not enable the Worker or issue a test PUT until exact-version cleanup and an automatic lifecycle backstop are tested.
- Pushed these additive commits onto the existing PR #31 feature branch. PR #31 remains open, draft, and unmerged. The updated head is `eee94e6c0f2966342008531740907bb2a8719cfd`.
- No workflow was dispatched, no Cloudflare deployment or secret mutation was performed, no live B2 request was made, and no production configuration was changed. CI status for the new head must be checked before treating the changes as verified.
- The user's local stash was not accessed or modified.


## 39. Diagnostic deployment security refinement and dispatch constraint — 2026-12-25

- Refined `.github/workflows/deploy-b2-smoke-test.yml` so GitHub Actions uses only the existing `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets. B2 application credentials and the diagnostic bearer token are not copied into GitHub Actions secrets; they belong only in the isolated diagnostic Worker's Cloudflare secret bindings.
- The workflow deploys the diagnostic Worker with its dedicated config and leaves it inert. It does not set `B2_SMOKE_TEST_ENABLED` or bind B2 credentials.
- Updated `docs/b2-smoke-test.md` to document the exact secret placement and the outstanding cleanup requirements.
- GitHub's `workflow_dispatch` trigger is available only for a workflow file present on the repository's default branch. This workflow currently exists only in PR #31. Merging PR #31 would trigger the existing production deploy workflow on push to `main`; therefore do not merge PR #31 just to expose the diagnostic workflow. A safe way to publish/dispatch it without production deployment must be established first.
- PR #31 remains open, draft, and unmerged. No workflow dispatch, Cloudflare deployment, Worker secret mutation, B2 request, or production change has occurred.
- The diagnostic Worker remains fail-closed until exact B2 object-version cleanup and a safe lifecycle/reconciliation strategy are implemented and verified. Do not enable writes yet.
- CI for the preceding commit was still running at this update. Recheck the latest run on the current PR head before treating the final refinements as verified.
- The user's local stash remains untouched.

## 40. Latest diagnostic workflow CI verification — 2026-12-25

- Rechecked PR #31. It remains open, draft, and unmerged; current verified head before this documentation-only checkpoint was `d9c765a5dd15ef05c2863bdd6353883dcef8de10`.
- GitHub Actions run [#285](https://github.com/beteh2121-prog/hageez/actions/runs/51835492975) completed successfully on that exact head. All five jobs passed: isolated B2 diagnostic Worker build, Blog CMS RLS and concurrent capacity tests, Lint & TypeScript, Unit tests, and Next.js/Cloudflare Worker build verification.
- This supersedes the pending-CI statement in Section 39. It verifies build and automated tests only; it does not prove diagnostic deployment, live B2 PUT/GET, deployed Worker secrets, object cleanup, or production behavior.
- Reviewed the current diagnostic workflow and Worker source. The workflow remains manual-only, deploys only `wrangler.b2-smoke-test.jsonc`, and requires the exact confirmation input. The Worker fails closed with HTTP 503 unless `B2_SMOKE_TEST_ENABLED=true`; the workflow does not set this flag or bind B2 credentials.
- The diagnostic Worker still has no version-aware cleanup operation. Do not enable it or create a test object until exact-version deletion permissions and a tested cleanup/reconciliation backstop are established.
- GitHub's default-branch `workflow_dispatch` restriction remains a blocker: the workflow is only in PR #31. Do not merge PR #31 just to expose it, because a push to `main` triggers the existing production deployment workflow. A safe publication/dispatch method is still required.
- No workflow was dispatched, no Cloudflare deployment or secret mutation occurred, no live B2 request or object creation occurred, and no production deployment/configuration was changed. The user's local stash remains untouched.

## 41. Isolated B2 version-aware cleanup implementation — 2026-12-25

- Extended the shared B2 SigV4 signer to support bucket-level ListObjectVersions requests, canonical query-string signing, and object DELETE requests with an exact versionId. Bucket-level listing uses the documented trailing-slash path and Backblaze's documented versions=null query form.
- Reworked the isolated diagnostic Worker to use a separate least-privilege key binding pair: B2_SMOKE_KEY_ID and B2_SMOKE_APPLICATION_KEY. It no longer uses the website's B2_PRIMARY_* credentials. The distinct B2_SMOKE_TEST_TOKEN and fail-closed B2_SMOKE_TEST_ENABLED guard remain.
- Added authenticated POST /cleanup/<uuid>. It derives the exact test object key from a validated UUID, lists versions only for that key, rejects malformed/incomplete/truncated listings or any unexpected key before deletion, permanently deletes each listed version/delete marker using its exact version ID, then lists again and reports success only if no versions remain. A partial or ambiguous failure can be retried because each retry starts with a fresh version listing.
- The cleanup endpoint does not accept caller-supplied object keys and does not expose arbitrary list/delete operations. The diagnostic key must be restricted to bucket hageez-blog-media-primary and prefix hageez-smoke-tests/, with only listFiles, readFiles, writeFiles, and deleteFiles object-level capabilities. Do not add deletion permissions to the production key or grant bucket/lifecycle-management permissions to the diagnostic key.
- Updated docs/b2-smoke-test.md with the exact secret names, key restrictions, cleanup flow, and a manual prefix-only B2 lifecycle backstop: daysFromUploadingToHiding = 1 and daysFromHidingToDeleting = 1 for exactly hageez-smoke-tests/. Lifecycle configuration is not performed by code or the diagnostic key.
- Added unit tests for canonical version-list/delete signing, XML version and delete-marker parsing, successful exact-version cleanup and post-delete verification, refusal to delete an unexpected key, and the disabled-by-default guard.
- Current CI run [#296](https://github.com/beteh2121-prog/hageez/actions/runs/51837028418) is running on code head 78291ba9b4d4ffe2502a9616156f3570a0361b55. The isolated PostgreSQL RLS/concurrency job has passed; Lint & TypeScript and the isolated Worker build were still in progress at this checkpoint. Unit tests and the full build run after the lint/typecheck dependency passes. Recheck the final CI result before treating the code as verified.
- PR #31 remains open, draft, and unmerged. No B2 list, PUT, GET, or DELETE request was sent; no test object was created; no diagnostic Worker was deployed; no B2 key/secret or lifecycle setting was changed; no production deployment or configuration was changed; and the user's local stash remains untouched.


## 42. Latest B2 diagnostic cleanup CI verification — 2026-12-25

- GitHub Actions run [#297](https://github.com/beteh2121-prog/hageez/actions/runs/51837122344) completed successfully on the exact PR #31 head `9e48a40caf5b6285d1598319a313d446d12e36bf`.
- All five jobs passed: Blog CMS RLS/concurrent capacity tests, isolated B2 diagnostic Worker build, Lint & TypeScript, Unit tests, and Next.js/Cloudflare Worker build verification.
- This supersedes the pending-CI statement in Section 41. It verifies automated checks and builds only; it does not prove a live B2 request, deployed diagnostic Worker, configured diagnostic secrets, lifecycle rule, or production behavior.
- PR #31 remains open, draft, and unmerged. No diagnostic workflow was dispatched, no Cloudflare deployment or secret mutation occurred, no B2 API request or test-object creation occurred, and no production configuration or deployment was changed.
- The user's existing local stash remains untouched.
