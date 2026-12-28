# HaGeez Website — Project Master & Handover Guide

**Last updated:** 2026-12-28  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Default branch:** `main`

> **Purpose:** This document is the source of truth for future AI assistants and developers working on HaGeez. Read it before changing code, infrastructure, database objects, deployment configuration, or project documentation. When verified facts change, update this file in the same task.

---

## 1. Critical rules — read first

1. **Use the correct project.** The HaGeez Supabase project reference is `ppyvxclxdyyvtrmeklqq`. Its URL is `https://ppyvxclxdyyvtrmeklqq.supabase.co`. Never substitute another project reference.
2. **Never change credentials or project targets based on guesswork.** Do not ask the user to change GitHub secrets when logs already prove the configured target is correct.
3. **Verify before modifying.** Confirm the repository, branch, project ID, environment, and target resource before any write operation. If a target cannot be verified or accessed, stop and explain the exact blocker.
4. **Do not expose secrets.** Never print, commit, or request API keys, service-role keys, passwords, tokens, or secret values in chat, logs, Markdown, or source control. Use GitHub/Supabase secret stores. Public project URLs and project references are not secrets.
5. **Preserve the working architecture.** Do not reintroduce Vercel. The user authorized replacing Sanity with the native Supabase Blog CMS; remove Sanity only after native public blog routing and content rendering are switched and verified.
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
| Editorial CMS | Native HaGeez Blog CMS on Supabase | PR #35 removes the Sanity application integration and switches public blog reads to Supabase. CI and production deployment verification are pending; B2 media upload is not yet complete. |
| Merchandise / checkout | Fourthwall | Preserve existing webhook and order integration. |
| Digital products | Gumroad | Preserve existing integration unless scope explicitly changes. |
| Hosting / application deployment | Cloudflare Workers using OpenNext/Wrangler | Do not deploy the application to Vercel. |
| CI/CD | GitHub Actions | Check workflow files in the repository before editing. |
| Source control | GitHub repository `beteh2121-prog/hageez` | Default branch: `main`. |

Known Worker URL:
`https://ethio-orthodox-store.beteh2121.workers.dev`

The URL is a previously recorded deployment address. Verify it against current Cloudflare configuration before using it as proof of the latest deployment.

### Editorial CMS migration

The user confirmed there is no content in Sanity and authorized replacing it with the native HaGeez Blog CMS. PR #35 removes the Studio workflow/configuration, Sanity runtime packages and application integration, and switches public blog routes to Supabase `blog_posts`; the admin editor is under `/admin/blog`. The latest CI build exposed a static-generation cookie-scope issue, now fixed by using the request-independent Supabase anon client for public blog reads. CI is being rerun. Do not delete the external Sanity provider project without account access. The CMS is not fully production-ready until CI, Cloudflare deployment, publishing, and B2 media upload/read/delete behavior are verified.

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
- Sanity Studio was previously used as a separate deployment; PR #35 removes its repository workflow/configuration. The external provider project has not been inspected or deleted.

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
- Check connected services when the task depends on live Supabase or Cloudflare state. External Sanity account state is unverified and is not part of the application deployment.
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
- External Sanity project deletion/status, if the user later requests account-level cleanup and provider access is available.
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


## 12. Historical Sanity Studio editorial workspace — superseded 2026-12-26

The following bullets document the former Sanity implementation and are retained only as historical context. They are not current architecture or instructions.

- Historical: blog publishing previously used a standalone Sanity Studio. This was superseded by the user's authorization to use the native Supabase CMS.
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
- The application deployment target remains **Cloudflare Workers with OpenNext/Wrangler**. The repository's Sanity integration and Studio deployment workflow are removed by PR #35; external provider account status is unknown.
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
- Historical PR #30 review note: Sanity image rendering was supported at that time. It is not a current requirement after the native CMS replacement.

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


## 17. Native Supabase Blog CMS replacement — status 2026-12-26

- PR #35: https://github.com/beteh2121-prog/hageez/pull/35 — open draft; do not merge until CI and review pass.
- The branch removes all Sanity-named repository paths and direct package references; Cloudflare deploy and CI workflows no longer configure Sanity environment variables.
- Public blog listing and article reads use the Supabase anon client through `createStaticClient()`, which is safe for published rows under the public-read RLS policies and avoids calling Next.js request cookies during static generation.
- A prior production build failed because the cookie-aware server client was called during `generateStaticParams()`. This was fixed in commits `4b8277d` and `b99c00d`; a fresh CI run is in progress.
- Production Supabase project `ppyvxclxdyyvtrmeklqq` has the native blog schema/migrations. The isolated blog CMS RLS CI test passed on the latest run before the last docs update.
- The native admin editor currently supports article text/Portable Text blocks, authors, categories, tags, publishing status, and SEO fields. A complete B2 featured-image upload/media lifecycle is not yet verified; do not call the CMS fully complete until this is implemented and tested.
- Do not merge unrelated PRs #31 or #33. The external Sanity provider project has not been deleted; the user confirmed it has no content, but account-level deletion requires provider access.


## 18. Native CMS and B2 media status — verified 2026-12-26 (latest)

This section supersedes earlier status statements in Sections 2, 12, 15, 16, and 17 where they conflict with the verified state below.

### Native CMS / Sanity
- PR #35 is merged at `f6f277e4e26baaba9a522a81e68f19a1e98b8f84`.
- Main CI run #323 passed all five jobs and Cloudflare production deployment run #97 succeeded.
- Public blog listing/article routes now use Supabase; Sanity Studio configuration, schemas, workflows, runtime integration and direct dependencies were removed from the repository.
- User confirmed Sanity contained no content, so no content migration was required.
- External Sanity account/project deletion is not verified and has not been performed; provider account access is unavailable here.
- Production route-level rendering and the live editor workflow have not been independently acceptance-tested. A successful Worker deployment is not proof of route correctness.

### Backblaze B2 media integration / PR #36
- PR #36: https://github.com/beteh2121-prog/hageez/pull/36
- Branch: `feat/native-cms-b2-media`; latest head: `1e501efd1f80b84fe87a1bf46825ad00c310e73d`.
- PR remains **open, draft, unmerged, and undeployed**. It is mergeable, but must not be merged or deployed without the user's explicit authorization.
- CI run #356 (ID `51854193535`) completed successfully on the exact latest head. All five jobs passed: lint/TypeScript, isolated B2 diagnostic Worker build, Blog CMS RLS tests, unit tests, and production Worker build verification.
- The PR includes multi-account B2 signing, authenticated image uploads, media delivery, interrupted-upload reconciliation, editor image insertion, reference-aware deletion, exact B2 object-version/delete-marker cleanup, 30-minute exclusive deletion leases, tombstones, exactly-once storage-ledger finalization, and fail-closed XML parsing.
- PR description was updated after CI to record the exact-head green result and remaining production gates.

### Production gates still outstanding
- No live B2 upload/read/delete or failover/reconciliation test has been performed. B2 provider-side access is not connected, so app-key capabilities and Worker secrets cannot be independently inspected.
- Required B2 app-key capabilities documented for this workflow: `readFiles`, `writeFiles`, `deleteFiles`, and `listAllBucketNames`. Do not request or expose secret values.
- The new deletion migration `supabase/sql/blog_media_b2_deletion.sql` is present in PR #36 and covered by isolated CI tests only; it has **not** been applied to production Supabase.
- No production Supabase schema, Cloudflare secrets, B2 objects, or Cloudflare deployment were changed by PR #36 work.
- A 30-minute deletion lease reduces concurrent duplicate claims, but an exceptionally slow provider cleanup exceeding the lease remains a theoretical concurrency edge case; consider claim-token/renewal hardening before relying on the deletion path for large version histories.
- Before calling the native CMS complete, obtain explicit authorization for production steps, verify provider permissions, review/apply the deletion migration to the correct Supabase project, deploy via Cloudflare (never Vercel), and complete live upload/read/delete/reconciliation and public-route acceptance tests.
- Do not merge PR #36, apply production SQL, modify secrets, or deploy without explicit user authorization.


## 19. PR #36 merge and production rollout — 2026-12-26

- PR #36 is merged into `main`: https://github.com/beteh2121-prog/hageez/pull/36
- Squash merge commit: `0d2f32b7bc32f6b7916ee315ef0ee819921fa49e`; merged 2026-12-25 22:21 UTC.
- The exact PR head `a72cba085349e2d7766967bb84803f6bb5f0db98` passed all five CI jobs in run #359 (ID `51855584412`): isolated B2 diagnostic Worker build, Blog CMS RLS tests, lint/TypeScript, unit tests, and production Worker build verification.
- Production Supabase project `ppyvxclxdyyvtrmeklqq` has the additive migration `20261225221304_blog_media_b2_deletion` applied and verified. It adds the deletion lifecycle RPCs and article/revision reference guards.
- Post-merge Cloudflare deployment run #51856710045 completed successfully on the merge commit; this confirms the Worker deployment action succeeded.
- Post-merge main-branch CI run #51856710076 (run #360) completed successfully on merge commit `0d2f32b7bc32f6b7916ee315ef0ee819921fa49e`. All five jobs passed, including the final production Cloudflare Worker build verification.
- Attempts to inspect the live Worker routes through the available web and container network checks were inconclusive because the endpoints could not be reached from those check environments. This is not evidence that the Worker is down; public route rendering remains unverified.
- B2 provider app-key capabilities and Cloudflare B2 secret configuration have not been independently inspected. No live B2 upload, public image read, version deletion, failover, or reconciliation test has yet been verified. Do not call the media workflow production-accepted until these tests pass.
- External Sanity provider account deletion remains unverified; only repository integration removal is confirmed.


## 20. PR #36 final CI verification — 2026-12-26

- Rechecked main-branch CI run #51856710076 (run #360) against merge commit `0d2f32b7bc32f6b7916ee315ef0ee819921fa49e`; workflow conclusion is `success`.
- All five jobs completed successfully: lint/TypeScript, isolated B2 diagnostic Worker build, Blog CMS RLS tests, unit tests, and production Worker build verification (`npm ci`, `npm run build`, and Worker artifact verification).
- This completes automated CI verification for the merged code. It does not prove live B2 credentials/capabilities, upload/read/delete behavior, or route-level rendering.
- Remaining operational gate: verify the primary B2 application key has `readFiles`, `writeFiles`, `deleteFiles`, and `listAllBucketNames` for the intended bucket, and verify the matching Cloudflare Worker secrets are configured. Do not share secret values in chat.
- After credentials/capabilities are confirmed, perform controlled acceptance tests using a disposable test image/object only; verify upload, public delivery, exact-version cleanup, and ledger reconciliation without touching real blog media. Multi-account failover remains unverified until a second account and its Worker secrets are configured.
- Production blog/admin route rendering remains unverified by the available remote checks. External Sanity account deletion also remains unverified; repository integration removal is complete.


## 21. Final deployment and credential confirmation — 2026-12-26

- Latest main commit checked: `74a681d7228b091eeb6f80cef5ff32a39b6fc98d`.
- Latest Cloudflare deployment workflow run #102 (ID `51857646112`) completed successfully. Its deployment log confirms OpenNext built the Worker, Wrangler uploaded the assets, and Cloudflare reported `Deployed ethio-orthodox-store`; deployed Worker version ID: `51cffb79-a155-487e-a569-5e6758dc27c2`.
- Latest main CI run #363 (ID `51857646126`) completed successfully; all five jobs passed: Blog CMS RLS tests, lint/TypeScript, isolated B2 diagnostic Worker build, unit tests, and production Worker build verification.
- `wrangler.jsonc` on main has `keep_vars: true`, preserving dashboard-managed Worker variables across deployments.
- User confirmed that the primary B2 application key has `readFiles`, `writeFiles`, `deleteFiles`, and `listAllBucketNames`, and that both Worker secrets `B2_PRIMARY_KEY_ID` and `B2_PRIMARY_APPLICATION_KEY` are present. These are user-reported confirmations, not independently inspected provider/account state. Secret values must never be shared in chat.
- The production deletion migration is applied to Supabase project `ppyvxclxdyyvtrmeklqq` as recorded in Section 19; the earlier outstanding-migration bullet in Section 18 is historical and superseded.
- Live runtime acceptance is still outstanding: no verified B2 upload, image delivery, exact-version deletion, or ledger reconciliation has been completed. Available remote checks cannot load the production home, blog, or admin routes; this is inconclusive and is not evidence that the Worker is down.
- Do not mark B2 or the CMS as fully production-accepted until a controlled disposable-image upload/read/delete/reconciliation test and route-level admin/public acceptance test succeed.
- External Sanity account/project deletion remains unverified; only the repository integration removal is confirmed.


## 22. Admin navigation and mandatory article preview — 2026-12-26

- PR #37 merged the Admin sidebar correction: **Blog & Editorial** now links to the native CMS route `/admin/blog`; the obsolete Sanity Studio link and external-link rendering branch were removed. Merge commit: `3884e2c2dd014eecc71eedc72bde8dfb835cfecc`.
- Main CI run #366 (ID `51860028244`) passed all five jobs. Cloudflare deployment run #104 (ID `51860028234`) completed successfully.
- PR #38 added a private article-preview step before publishing. Draft saving remains separate; publishing requires reviewing the preview and then explicitly selecting Publish. Saving changes to an already-published article also routes through preview first.
- PR #38 merged at `597150bc8e6b5b5582395a89425dc9096e55e761`.
- Main CI run #369 (ID `51862467604`) completed successfully on that exact merge commit. All five jobs passed: Blog CMS RLS tests, lint/TypeScript, isolated B2 diagnostic Worker build, unit tests, and production Worker build verification.
- Cloudflare production deployment run #105 (ID `51862467593`) completed successfully on the same merge commit.
- Admin entry point: `https://ethio-orthodox-store.beteh2121.workers.dev/admin/blog`.
- These CI/deployment results verify the code build and deployment action, not authenticated visual acceptance of the admin workflow. Public route rendering and editor interaction remain unverified by an authenticated browser session.
- B2 live upload, public image delivery, exact-version deletion, and ledger reconciliation remain untested. User-reported primary key permissions and Worker secret presence are recorded in Section 21; do not ask for or expose secret values.
- External Sanity provider account/project deletion remains unverified. Repository integration removal is complete; account-level deletion requires provider access.


## 23. Superseded media PR cleanup and latest-main verification — 2026-12-26

- Closed, without merging, obsolete PRs #28 (Supabase Storage uploads), #29 (Cloudflare R2 media), #30 (Google Drive media), and #31 (earlier B2 implementation). Their competing media approaches are superseded by the merged native CMS + B2 implementation in PRs #35 and #36.
- Closed, without merging, PR #33 because its historical deployment notes are superseded by this master record and the verified merge/deployment history.
- These closures changed PR state only; no source code, production data, secrets, storage configuration, or deployment settings were changed by the closures.
- Remaining open PRs #8 (admin/webhook security) and #12 (Cloudflare next/font build fix) are unrelated to this blog-media cleanup and were left open for separate review.
- The master-record update in commit `9f3022bd772604652129ee06257641a9f86c1468` triggered main CI run #370 (ID `51863434729`) and Cloudflare deployment #106 (ID `51863434775`).
- Main CI #370 completed successfully on the exact commit: all five jobs passed (lint/TypeScript, isolated B2 diagnostic Worker build, Blog CMS RLS tests, unit tests, and production Worker build verification).
- Cloudflare deployment #106 completed successfully. This verifies the Cloudflare deployment workflow action for that commit; it does not independently verify authenticated admin UI behavior or live B2 object operations.
- Live acceptance gates remain: authenticated admin/editor/public-route testing, controlled B2 disposable-object upload and public delivery, exact-version deletion and ledger reconciliation, and external Sanity account/project deletion if desired. The latter requires provider account access not available through the connected tools.



## 24. Unified blog editor improvements — PR #49 — 2026-12-26

- PR #49: https://github.com/beteh2121-prog/hageez/pull/49 — merged into `main`.
- PR head: `bcd2ce27bfe37e50f8f33eeab36c404fb8df88ba`; merge commit: `08f135b75b563371b06e136128dba6e0d96fe031`.
- Production Cloudflare deployment run #118 (ID `51952594138`) completed successfully against the merge commit.
- Main CI run #422 (ID `51952594095`) completed successfully on the same merge commit. All five jobs passed: lint/TypeScript, isolated B2 diagnostic Worker build, Blog CMS RLS tests, unit tests, and production Worker build verification.
- PR #49 adds a visible Save Draft action and unsaved-change warning; unifies preset/custom font-size selection; adds reset/default controls for text colour and highlighting; improves embedded YouTube, callout, book, and audio previews; preserves custom image widths in public rendering; adds an authenticated image Media Library with search, pagination, and reuse; and updates preview to use the latest editor content and public article renderer.
- The Media Library currently covers supported image media already stored through the B2 image workflow; it is not a general audio/video asset manager.
- No database migration was required for PR #49.
- Automated CI and the production deployment workflow are verified. Authenticated visual acceptance of saving, media selection, editing, and preview remains unverified because no authenticated browser session is available. Do not equate successful deployment with proof that every editor interaction works in production.


---

## 14. AI assistant operating protocol and durable project plans

Before every HaGeez development task, the AI assistant must follow the repository's [AI Working Protocol](docs/AI_ASSISTANT_WORKING_PROTOCOL.md). This applies across conversations and tools; do not rely on chat history or assumed memory as the source of truth.

For the SEO and AI-search Blogging Assistant, use the [SEO & AI-Search Implementation Roadmap](docs/seo-ai-search-implementation-roadmap.md), the [Phase 0 Architecture Audit](docs/seo-ai-search-phase-0-audit.md), and the existing [Product and Technical Blueprint](docs/seo-ai-search-blogging-assistant-blueprint.md). These documents describe planned work; they do not prove that any proposed feature has been implemented.

When verified architecture, decisions, project identifiers, operational procedures, or phase status change, update this master guide and the relevant detailed document in the same task. Keep dates and verification evidence current. Never overwrite newer facts with older handover notes.


## 25. SEO & AI-Search Assistant — Phase 0 audit completed — 2026-12-28

- The read-only architecture audit is complete. Full findings and evidence are recorded in [docs/seo-ai-search-phase-0-audit.md](docs/seo-ai-search-phase-0-audit.md).
- Verified current `main` commit at audit time: `a3d6862a4d79cba49131c25c8cb09fc273c7a5d4`. Current stack: Next.js 14.2.35, Supabase/Postgres 17.6, and Cloudflare Workers/OpenNext.
- The native CMS is live in the authoritative Supabase project `ppyvxclxdyyvtrmeklqq`. Live introspection confirmed blog editorial tables, RLS enabled, and five applied migrations through `20261226133118_blog_featured_image_metadata`. The older statement in `docs/native-blog-cms.md` that the initial schema was still unapplied is superseded; that file is being corrected in the SEO documentation PR.
- Aggregate-only live post summary: 2 published posts, no drafts or scheduled posts; one post has SEO title and description, none has a canonical URL, and both have a social image URL.
- The blog editor currently exposes SEO title and description only. The public article route still exports generic static metadata rather than article-specific `generateMetadata()`. Existing database fields for canonical URL and social image are not fully editable/used in public metadata. The generic SEO editor component is not wired into the blog editor.
- Main CI run #530 (ID `52168725398`) passed all five jobs. Cloudflare deployment run #154 (ID `52168725282`) succeeded; its workflow's published article smoke test requires HTTP 200 and passed. This does not prove metadata correctness or authenticated visual acceptance.
- Supabase advisor review found two existing critical SECURITY DEFINER view findings (`public.affiliate_stats`, `public.featured_content`) outside the blog scope, plus warnings involving the blog `is_blog_editor()` helper and multiple permissive read policies. No security changes were made; handle those findings in a separate review.
- No source code, live database object, RLS policy, secret, or Cloudflare setting was changed during Phase 0.
- **Phase 0 is complete.** The recommended first implementation is Phase 1A: connect existing CMS fields to article-specific metadata, add canonical/social-image controls, structured data, sitemap/robots behavior, and tests. Phase 1B is the authenticated research-assistant foundation. See the roadmap for acceptance criteria.
- The SEO/AI assistant itself is not implemented yet. No SERP/AI provider has been selected or connected.


## 26. Expanded professional SEO scope — products and blog — 2026-12-28

- The SEO roadmap now covers the full HaGeez catalog and the native Blog CMS as separate content families sharing technical SEO conventions.
- Product families in scope: Fourthwall merchandise, digital downloads/eBooks, and Amazon KDP books, plus public collection/category pages.
- A read-only product architecture audit is recorded in [docs/product-seo-architecture-audit.md](docs/product-seo-architecture-audit.md). It confirms existing SEO fields and reusable metadata/schema helpers for merchandise, downloads, and books. Book and download detail routes already use dynamic metadata and structured data; the exact currency-aware merchandise detail route and its SEO wiring still require location and verification before code changes.
- The product audit also identifies collection/category metadata as an improvement area. Do not duplicate existing SEO columns or helpers; inspect production schema and actual admin editor persistence before proposing migrations.
- Blog SEO remains a separate track: article-specific public metadata is incomplete, and the blog editor's canonical/social image controls need to be completed using existing CMS fields.
- Professional acceptance includes unique metadata, stable canonical URLs, explicit indexability, accurate Open Graph/Twitter previews, valid content-matched structured data, sitemap/robots behavior, category metadata, internal discovery, and deterministic editor diagnostics.
- Core SEO must not depend on paid SERP APIs. Optional Search Console or Merchant Center integrations require a separate free-tier, permissions, privacy, and terms review.
- This is planning/audit documentation only. No application code, database schema, RLS, secrets, external integrations, or production settings were changed by this scope expansion.
- Product SEO and blog SEO implementation have not started. Follow the phased roadmap and preserve existing checkout, affiliate, media, and blog preview/publishing behavior.


## 27. Professional product and blog SEO implementation — PR #88 — 2026-12-28

- A detailed follow-up audit located the actual currency-aware merchandise route and confirmed the existing shared SEO editor is already connected to MerchForm, DownloadForm, and BookForm. Existing SEO fields and validation are reused; no product SEO migration is needed.
- Aggregate-only live SEO coverage is recorded in [docs/product-seo-architecture-audit.md](docs/product-seo-architecture-audit.md): 13 merch rows, 2 downloads, and 2 KDP books currently have no custom SEO title, description, social image, or focus keyword. Among 2 published blog posts, one has SEO title/description, both have social images, and neither has a canonical URL.
- PR #88: https://github.com/beteh2121-prog/hageez/pull/88 — Upgrade product and blog SEO foundation. It adds safer shared metadata helpers, product/book/download Open Graph and Twitter metadata, article-specific blog metadata and BlogPosting schema, canonical/social image controls in the blog editor, improved product schema, category/collection metadata, and dynamic sitemap/robots routes with focused tests.
- The implementation uses existing Supabase fields and does not add a database migration or change production content. It excludes unpublished books and articles from public indexation and avoids publishing unsupported stock/review facts in structured data.
- PR #88 CI, merge, Cloudflare deployment, and live metadata/sitemap smoke tests are pending. Do not claim production SEO is complete until these gates pass.


## 28. Professional product and blog SEO — PR #88 merged and deployed — 2026-12-28

This section supersedes the interim implementation statuses recorded in Sections 25–27, which are historical snapshots from before PR #88 was merged and deployed.

- PR #88: https://github.com/beteh2121-prog/hageez/pull/88 — merged at `ce73a448ac518ab91fdeb3ec503ecac4cec7f48a`.
- Final PR CI passed all five jobs: lint/TypeScript, Blog CMS RLS, isolated B2 diagnostic Worker build, 140 unit tests across 23 files, and production/Cloudflare Worker build verification.
- Cloudflare production deployment run #156 completed successfully. The published blog article route and static/plain/article/sidebar diagnostic modes returned HTTP 200; middleware and Worker health checks passed.
- The implementation delivers shared metadata-base/canonical/image validation; merchandise, book, and download metadata and social previews; accurate Product/Book/DigitalDocument structured data; article-specific blog metadata and BlogPosting schema; canonical/social-image controls in the native Blog editor; collection/category metadata; and sitemap/robots routes.
- No database migration, production content write, secret change, or paid provider integration was required. Existing checkout, affiliate, blog rendering, and preview workflows were not intentionally changed.
- Direct external retrieval of Worker `sitemap.xml` and `robots.txt` was not available during this verification. The deployment workflow did verify the published article route and diagnostics. Add explicit sitemap/robots deployment smoke assertions in a follow-up.
- **Technical product/blog SEO phases 1A–1C are complete.** Phase 1D is the next priority: authenticated SEO health dashboard, missing/duplicate metadata checks, and editor-approved suggestions. The audit found custom SEO fields empty on all 13 merchandise, 2 downloads, and 2 KDP book records; one of 2 published blog posts has a custom SEO title/description, both have social images, and neither has a canonical override. The technical layer provides safe fallbacks, but genuinely unique editorial copy remains to be written and approved.
- The separate research-assistant foundation is not implemented. Keep the core SEO system free of paid SERP/AI API dependencies.


## 30. SEO health dashboard — PR #90 merged and deployed — 2026-12-28

This section supersedes the Phase 1D status in Section 28, which listed the SEO health dashboard as the next task before PR #90 was merged and deployed.

- PR #90: https://github.com/beteh2121-prog/hageez/pull/90 — merged at 2b8d72c13fd4f9b98026292bfc4e5c573e3c4603.
- Final PR CI passed all five jobs: lint/TypeScript, Blog CMS RLS, isolated B2 diagnostic Worker build, 146 unit tests across 24 files, and production/Cloudflare Worker build verification.
- Cloudflare production deployment run #158 completed successfully. The published blog route and static/plain/article/sidebar diagnostics returned HTTP 200.
- The authenticated admin SEO dashboard is deployed at /admin/seo and appears in the admin navigation. It audits active merch, public downloads, published KDP books, and published blog articles.
- Dashboard checks include missing custom titles/descriptions, duplicate/overlong metadata, missing social images, and short source descriptions. It provides locally generated suggestions and copy actions only; it does not write to the database, overwrite existing fields, or publish content.
- No migration, RLS change, secret change, paid API, or external integration was required.
- Authenticated visual acceptance of the admin dashboard is not independently verified because no authenticated browser session was available. The route compiled and deployed successfully.
- Product/blog technical SEO phases 1A–1D are implemented. Editorial completion remains: 13 merch, 2 downloads, and 2 KDP books still need unique, editor-approved custom metadata; one of two published blog posts has a custom SEO title/description. The dashboard exposes this work for review.
- Direct external retrieval of Worker sitemap.xml and robots.txt remains unverified; add explicit deployment smoke assertions in a follow-up.
- The separate research-assistant foundation remains unimplemented and should continue to avoid paid SERP/AI API dependencies.

## 31. Merchandise product HTTP 500 incident — follow-up — 2026-12-28

- PR #104, **Fix merchandise rendering when Supabase is unavailable**, merged at `b734aa63d6a66ea1a1b301e9d8c0b35c414e8924`. Cloudflare deployment run #169 (ID `52293639956`) completed successfully.
- Production verification after that deployment did **not** pass for merchandise. Three fresh requests to `/USD/product/2017-2nd-quarter-construction-works-only-direct-cost` returned HTTP 500. Production SEO smoke run #12 (ID `52294106338`) failed only the merchandise check; blog (BlogPosting), KDP book (Book), digital download (DigitalDocument), robots.txt, and sitemap.xml checks passed.
- Cloudflare Worker logs show the product route starts, Supabase client initialization succeeds, and metadata generation starts. The request then fails with Next.js's generic production Server Components render error. The expected product-data-loaded checkpoint is absent in the captured trace; the underlying exception is not yet identified.
- Read-only verification against the authoritative Supabase project `ppyvxclxdyyvtrmeklqq` confirmed the project is `ACTIVE_HEALTHY`, the active merchandise row exists for the exact failing slug, and the matching PostgREST merch lookup returned HTTP 200. The row has a Fourthwall ID, USD price, one stored image, and an empty tags array. No database data or schema was changed.
- PR #105, **Diagnose merchandise product render failure**, is open and unmerged: https://github.com/beteh2121-prog/hageez/pull/105. Its diagnostic-only changes add safe checkpoints around the Fourthwall slug lookup and Supabase merch lookup. It does not intentionally change rendering or checkout behavior, modify database/RLS/secrets, or log credentials/tokens.
- PR #104 is therefore **not a verified fix**. Do not close the merchandise incident until a later root-cause correction is deployed and the exact production merchandise URL returns HTTP 200 with valid Product structured data and usable product/checkout content.
- Main CI run #602 (ID `52293639575`) subsequently completed successfully with all five jobs passed, including production build and Cloudflare Worker build verification. This confirms the merged PR #104 code passes CI; it does not change the failed merchandise production smoke result.

## 32. Merchandise HTTP 500 — PR #105 diagnostics deployed; incident remains open — 2026-12-28

This section supersedes the PR #105 status and interim verification statements in Section 31.

- PR #105, **Diagnose merchandise product render failure**, was merged. Merge commit: `2e6e4b6f89794511e547841f95c03e939c6f088a`.
- Cloudflare deployment run #170 (ID `52295533220`) completed successfully on that commit. The deployment workflow's own diagnostic step completed, but that step's success is not merchandise acceptance.
- Main CI run #603 (ID `52295533300`) completed successfully with all five jobs passed: lint/TypeScript, Blog CMS RLS tests, isolated B2 diagnostic Worker build, unit tests, and production/Cloudflare Worker build verification.
- Production SEO smoke run #13 (ID `52295930475`) failed on the exact merchandise URL `/USD/product/2017-2nd-quarter-construction-works-only-direct-cost`, which returned HTTP 500. The same run verified: blog HTTP 200 with BlogPosting schema; KDP book HTTP 200 with Book schema; digital download HTTP 200 with DigitalDocument schema; and robots.txt/sitemap.xml checks passed.
- The existing `.github/workflows/production-seo-smoke.yml` already enforces merchandise HTTP 200 plus canonical, Open Graph, Twitter, JSON-LD, and Product schema checks. No duplicate smoke workflow is needed. The separate deployment workflow's success does not override the failed production SEO smoke.
- New Worker trace confirms the product request reaches the route, initializes the optional Supabase client, begins the Supabase merchandise lookup, and starts metadata generation. The captured trace then contains Next.js's generic production Server Components render error. It does not contain the Supabase lookup completion/error/thrown checkpoint or the primary-data-loaded checkpoint. This narrows the failure to the product data/render path but does not yet prove which awaited operation or component is responsible.
- Source inspection confirms `loadProduct` runs the Fourthwall slug lookup and Supabase merch lookup concurrently with `Promise.all`. The Supabase lookup has error/throw fallbacks and the Fourthwall lookup catches fetch errors. No root cause is established; do not assume the Supabase query, Fourthwall API, metadata, or a component is responsible without more evidence.
- No product code, Supabase data/schema/RLS, secrets, or Cloudflare settings were changed by this diagnostic deployment. No fix is claimed.
- **Incident remains unresolved.** Acceptance still requires the exact production merchandise URL to return HTTP 200 with valid Product structured data and usable product content/checkout, while blog, book, download, sitemap, and robots remain healthy.
- Next diagnostic step: capture a safe, explicit error digest and per-operation completion/failure timing around the product metadata/page load on Cloudflare, then isolate the failing operation before applying a narrowly scoped correction. Do not add speculative timeouts or bypass the product data source without evidence.

Links:
- PR #105: https://github.com/beteh2121-prog/hageez/pull/105
- Merge commit: https://github.com/beteh2121-prog/hageez/commit/2e6e4b6f89794511e547841f95c03e939c6f088a
- Cloudflare deployment run #170: https://github.com/beteh2121-prog/hageez/actions/runs/52295533220
- Main CI run #603: https://github.com/beteh2121-prog/hageez/actions/runs/52295533300
- Production SEO smoke run #13: https://github.com/beteh2121-prog/hageez/actions/runs/52295930475


## 33. Merchandise HTTP 500 — provider isolation follow-up — 2026-12-28

- PR #107 diagnostics are deployed in Cloudflare deployment run #172 (ID `52297601346`), but production SEO smoke run #15 (ID `52298021680`) still returns HTTP 500 for the exact merchandise URL `/USD/product/2017-2nd-quarter-construction-works-only-direct-cost`.
- The same production smoke confirms blog HTTP 200 with BlogPosting schema, KDP book HTTP 200 with Book schema, digital download HTTP 200 with DigitalDocument schema, and robots/sitemap pass.
- Retrieved the actual Cloudflare Worker tail from deployment #172. For repeated merchandise requests, both `[fourthwall] product-by-slug lookup start` and `[product-route] supabase-merch-lookup-start` are emitted, followed by the generic Next.js Server Components render error. Neither lookup emits a completion/error/thrown checkpoint, and no primary-data-ready checkpoint appears. The captured Worker event has no uncaught exception detail or usable digest. This confirms the earlier trace gap; it does not identify either provider as the cause.
- The deployment's isolation probes all returned HTTP 200 for the minimal App Router handler, minimal root-layout-bypassed Server Component, static and dynamic pages inside the storefront route group, Worker/middleware health, and a middleware-bypassed page. The blog diagnostic modes also returned HTTP 200. This makes a general Worker, middleware, or shared storefront-layout failure less likely; it does not prove the merchandise page's dependencies are healthy.
- Main CI #610 (ID `52297601321`) has four jobs passed; Build verification was still running at the latest check. Deployment #172 itself completed successfully.
- A focused follow-up branch `diagnostics/isolate-merchandise-provider-lookups` adds an authenticated, CRON_SECRET-protected diagnostic endpoint that independently exercises the exact Fourthwall slug lookup or a minimal Supabase merch-row lookup. It returns only provider outcome/timing metadata, never product data, tokens, or request URLs. The deployment workflow is updated to invoke both modes and capture their safe responses.
- This is diagnostic-only. It does not change normal product-page behavior, provider priority, checkout, product data, Supabase schema/RLS, or production secrets.
- **Historical status — superseded by Section 35.** At the time of deployment #172 and smoke #15, the merchandise incident was unresolved. The later PR #112 rendering-mode correction restored the route; see Section 35 for the verified production evidence.

Links:
- PR #107: https://github.com/beteh2121-prog/hageez/pull/107
- Cloudflare deployment #172: https://github.com/beteh2121-prog/hageez/actions/runs/52297601346
- Main CI #610: https://github.com/beteh2121-prog/hageez/actions/runs/52297601321
- Production SEO smoke #15: https://github.com/beteh2121-prog/hageez/actions/runs/52298021680


## 34. Merchandise provider diagnostics — Worker secret mismatch follow-up — 2026-12-28

- PR #108 deployed successfully in Cloudflare deployment #173 (run ID `52299569005`, merge commit `f7d16dc7fb0897645a082da4b791617d208fef0d`). The Cloudflare build and Worker deployment steps passed, and the deployment job completed successfully.
- The deployment workflow's three exact merchandise requests all returned HTTP 500. The Worker tail again captured the product route, Supabase client readiness, Fourthwall lookup start, Supabase lookup start, and metadata start, but neither provider lookup emitted a completion checkpoint before the request failed.
- The newly deployed `/api/diagnostics/merchandise-provider` route was included in the Worker build, but both isolated provider requests returned HTTP 404. The endpoint intentionally returns 404 when its runtime diagnostic secret is absent or does not match the request's bearer token. The GitHub deployment job has access to the GitHub Actions secret, but the workflow previously did not explicitly synchronize that secret into the Cloudflare Worker runtime. Therefore these 404s do not reveal provider health; they expose an authentication/configuration gap in the diagnostic setup. The precise Worker-side condition (missing vs mismatched secret) has not been independently observed.
- Follow-up PR adds an explicit Wrangler synchronization step that copies the existing GitHub Actions `CRON_SECRET` into a dedicated Worker secret named `MERCH_DIAGNOSTIC_SECRET`, scoped to Worker `ethio-orthodox-store`, before the authenticated provider probes. The diagnostic step also receives the same GitHub Actions `CRON_SECRET` explicitly (step-level environment variables do not persist between GitHub Actions steps), so its bearer header matches the dedicated Worker secret. The value is piped to Wrangler and is never printed. The endpoint validates against this dedicated secret; the Worker’s existing `CRON_SECRET` binding is left untouched, avoiding side effects on other cron-protected routes.
- Production SEO smoke #16 (run ID `52300032965`) failed only on the merchandise page: exact merchandise URL HTTP 500. Blog HTTP 200 with BlogPosting schema; book HTTP 200 with Book schema; digital download HTTP 200 with DigitalDocument schema; robots.txt and sitemap.xml passed.
- Main CI #612 (run ID `52299569117`) had four jobs passed; its final production/Cloudflare build-verification job was still running at the time this section was written.
- This section's unresolved status was superseded by Section 35 after the provider probes were authenticated and the merchandise route was restored.

Links:
- PR #108: https://github.com/beteh2121-prog/hageez/pull/108
- Deployment #173: https://github.com/beteh2121-prog/hageez/actions/runs/52299569005
- Main CI #612: https://github.com/beteh2121-prog/hageez/actions/runs/52299569117
- Production SEO smoke #16: https://github.com/beteh2121-prog/hageez/actions/runs/52300032965


## 35. Merchandise product route restored — 2026-12-28

- The incident route is `/USD/product/2017-2nd-quarter-construction-works-only-direct-cost`.
- PR #110 briefly changed the provider reads to sequential execution, but its deployment still returned HTTP 500. PR #111 added an opt-in uncached Fourthwall lookup for Server Component use; that deployment also still returned HTTP 500. PR #111 restored parallel provider reads, so the current route does not depend on serializing the providers.
- The effective production change was PR #112: the merchandise detail route now declares `dynamic = 'force-dynamic'` and `revalidate = 0`. This matches the route's requirement for live Fourthwall data and runtime Cloudflare Worker secrets rather than five-minute ISR.
- PR #111's route-specific `noStore` option is retained for the single-product Fourthwall read and its fallback. Other existing Fourthwall callers retain their previous five-minute Next data-cache behavior.
- PR #112 merge commit: `43112c33cb6fdf0dcd249d78214e2c3a1be56353`. Cloudflare deployment #177 (GitHub Actions run ID `52307249714`) completed successfully. Main CI #622 (run ID `52307249581`) passed all five jobs: Blog CMS RLS tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and production/Cloudflare build verification.
- Production SEO smoke run `52307749783` passed four executions against the deployed commit (initial run plus three job reruns). Each execution returned HTTP 200 for the exact merchandise URL and verified canonical/social metadata and Product structured data. Blog, KDP book, digital download, robots.txt, and sitemap.xml also passed.
- A successful Worker tail request recorded both provider results as found, `load-product-complete`, `hasView=true`, `canBuyHere=true`, a configured checkout origin, four related products, and entry into `ProductExperience` with one image and one variant. This verifies that the page reached its product purchase UI, not merely that its route returned a status.
- The subsequent documentation-only merge commit `70ff096582ab649af919f8dbc916366fef8acc53` also triggered Cloudflare deployment #178 (run ID `52308478278`), which completed successfully. Its authenticated Fourthwall and Supabase diagnostic probes both returned HTTP 200 with outcome `found` (66 ms and 296 ms respectively). The production SEO smoke on that same current-main commit (run ID `52308845806`) again passed: merchandise HTTP 200 with canonical/social metadata and Product structured data; blog, book, digital download, robots.txt, and sitemap.xml also passed.
- One of the three immediate deployment warm-up requests returned HTTP 500 while the other two returned HTTP 200. Four full production SEO smoke executions on the application-fix deployment passed, and a further full smoke on the latest main/deployment #178 passed. Treat the route as restored and repeatedly verified, but continue monitoring for recurrence rather than claiming the isolated warm-up anomaly is impossible.
- The precise internal Next.js exception digest was not exposed by the production build. The ISR/runtime mismatch is the effective configuration corrected by PR #112; do not claim a more specific hidden exception than the available evidence supports.

Links:
- PR #110: https://github.com/beteh2121-prog/hageez/pull/110
- PR #111: https://github.com/beteh2121-prog/hageez/pull/111
- PR #112: https://github.com/beteh2121-prog/hageez/pull/112
- Cloudflare deployment #177: https://github.com/beteh2121-prog/hageez/actions/runs/52307249714
- Latest Cloudflare deployment #178: https://github.com/beteh2121-prog/hageez/actions/runs/52308478278
- Latest production SEO smoke: https://github.com/beteh2121-prog/hageez/actions/runs/52308845806
- Main CI #622: https://github.com/beteh2121-prog/hageez/actions/runs/52307249581
- Production SEO smoke: https://github.com/beteh2121-prog/hageez/actions/runs/52307749783


## 36. SEO & AI-search research assistant — Phase 1 architecture audit — 2026-12-28

- The read-only Phase 1 architecture audit is documented in [docs/seo-ai-search-phase-1-architecture-audit.md](docs/seo-ai-search-phase-1-architecture-audit.md). The native Blog CMS, custom Portable Text-compatible editor, admin auth boundary, SEO dashboard, and current blog RLS model were inspected.
- The research assistant must be additive: keep the existing CMS/editor and publishing flow as the only article-authoring and publishing system. Research projects, source references, and content briefs must be stored separately from `blog_posts`.
- The authoritative Supabase project `ppyvxclxdyyvtrmeklqq` was confirmed ACTIVE_HEALTHY on PostgreSQL 17.6. Live table inspection confirmed the existing blog tables are present and RLS-enabled. Supabase checks report two pre-existing critical SECURITY DEFINER view findings on `public.affiliate_stats` and `public.featured_content`, plus other existing warnings. These are not introduced by the research-assistant work and are not changed in this phase; track them as a separate security-hardening task.
- Phase 1A is defined as a manual-first research workspace: topic/keyword context, source URL capture with provenance, and editable content briefs. No arbitrary URL fetching, SERP scraping, paid API dependency, auto-writing, auto-publishing, or changes to the current editor in this first release.
- No application code, database schema, production data, secrets, or deployment configuration was changed during the audit. The implementation PR must add only reviewed schema/UI/API changes, explicit RLS policies and isolated tests, and pass full CI/Cloudflare/production regression checks before any production migration or deployment.


## 37. SEO & AI-search assistant — expanded whole-catalog scope — 2026-12-28

- The assistant is **not blog-only**. It must support the complete HaGeez content and product ecosystem: blog articles, physical merchandise, KDP books, eBooks, digital downloads, and public collections/categories; future content types can be added through the same extensible content-type model.
- Build one unified research and optimization workspace with content-type-specific workflows, templates, validation, metadata recommendations, structured-data checks, internal-link suggestions, and AI-search readiness diagnostics. Do not build disconnected SEO tools for each product family.
- Reuse the existing technical SEO foundation, product/blog metadata helpers, structured-data implementation, native Blog CMS, and /admin/seo health dashboard. Extend them additively; do not duplicate or replace working systems.
- Research projects should identify a target content type and, where applicable, a stable reference to an existing HaGeez article/product/category record. Research/source/brief records remain separate from existing commerce and blog records; no duplicate catalog or publishing system.
- Phase 1A remains manual-first and provider-optional, but its project model and brief templates must be content-type-neutral and support the whole catalog. Initial scope includes project context, source provenance, intent notes, and editable briefs for all supported content types. Do not silently assume every type is a blog article.
- Keep the current BlogContentEditor and existing publishing flow untouched. Product and book/download editors also remain unchanged in the foundation phase. A future deliberate handoff from an approved brief to an existing editor must preserve existing records and require user action.
- No arbitrary URL fetching, fabricated metrics, automatic content mutation, auto-publishing, or paid provider dependency in the MVP. Maintain explicit RLS, role checks, source provenance, and regression gates across blog, product, book, download, collection, storefront, and checkout routes.


## 38. Unified SEO & AI-search assistant — Phase 1A implementation in progress — 2026-12-28

- Phase 1A implementation is underway on [branch `feat/unified-seo-research-workspace-phase-1a`](https://github.com/beteh2121-prog/hageez/tree/feat/unified-seo-research-workspace-phase-1a). The work follows the whole-catalog scope in Section 37 and the [Phase 1 architecture audit](docs/seo-ai-search-phase-1-architecture-audit.md).
- The first implementation slice adds an additive research data foundation for `seo_research_projects`, `seo_research_sources`, and `seo_content_briefs`. Projects distinguish blog articles, merchandise, KDP books, eBooks, digital downloads, and collections/categories; source references and briefs are linked to projects rather than existing catalog records.
- The new admin workspace route is `/admin/seo-research`. It is designed for editor/admin-only use through the existing admin layout and RLS helper. It provides project creation/listing, manual source URL capture with editor-entered evidence, and an editable brief. It does not fetch source URLs, fabricate metrics, generate content with an external model, mutate catalog records, or publish.
- The existing blog, merchandise, book, download, category, storefront, and checkout editors/routes remain unchanged. Existing SEO Health remains a separate read-only dashboard.
- The schema SQL and isolated role tests are being added to the repository CI harness. **No production Supabase migration has been applied and no production deployment has been made.** Before production use, convert the reviewed SQL into a proper Supabase migration using the project CLI workflow, run isolated RLS/security checks, review the PR, and only then plan a separately authorized production migration/deployment.
- Current status: implementation is in progress. CI run #52338879926 passed all five jobs, including PostgreSQL RLS tests. UI/runtime acceptance, project/source lifecycle review, migration preparation, and PR review remain pending. Do not mark Phase 1A complete yet.


## 39. PR #118 — second CI finding, correction, and successful rerun — 2026-12-28

- CI run [#52337545944](https://github.com/beteh2121-prog/hageez/actions/runs/52337545944) passed lint/TypeScript, unit tests, application build, and Cloudflare Worker build. The Blog CMS RLS test failed while parsing `supabase/sql/seo_research_assistant_foundation.sql`.
- PostgreSQL reported a syntax error at `unverified`. Inspection found that the `normalized_url` CHECK expression was truncated and stale SQL fragments remained after the transaction terminator. The SQL file has been repaired and deduplicated; branch verification confirms one source-table definition, one transaction terminator, and a complete URL regex constraint.
- Fresh CI run [#52338879926](https://github.com/beteh2121-prog/hageez/actions/runs/52338879926) passed all five jobs: lint/TypeScript, unit tests, integrated PostgreSQL RLS tests, application build, and Cloudflare Worker build. PR #118 remains open and unmerged pending review and UI/runtime acceptance. No production Supabase migration or deployment has occurred. See the [Phase 1 architecture audit](docs/seo-ai-search-phase-1-architecture-audit.md) and [implementation roadmap](docs/seo-ai-search-implementation-roadmap.md) for the detailed verification and remaining gates.


## 40. PR #118 — project/source lifecycle review — 2026-12-28

- The /admin/seo-research workspace now includes project edit/delete and source edit/delete controls. Project deletion asks for confirmation and relies on the schema's ON DELETE CASCADE relationships for source references and the content brief.
- Source edits apply the same HTTP/HTTPS-only validation and URL normalization as source creation. Project edits update the project title, topic, primary keyword, and audit timestamp/actor.
- The isolated PostgreSQL RLS suite has been extended to exercise editor source update/delete permissions and verify that project deletion cascades to both source and brief records. This additional lifecycle test was committed as 6550c6936f868c280d91853e92d1bd2ab0d5551e; it still requires a CI run against that exact head.
- CI run [#52341650756](https://github.com/beteh2121-prog/hageez/actions/runs/52341650756) passed the RLS job, but its two remaining jobs were still installing dependencies at the last poll. That run predates the lifecycle-test commit and must not be treated as validation of the added assertions.
- No production migration or deployment has occurred. The CLI baseline and authenticated UI acceptance remain open gates.


## 41. Lifecycle test coverage correction — 2026-12-28

- A deeper review found that the earlier lifecycle-test commit message and this guide described source update/delete and project cascade assertions that were not actually present in the checked-in `supabase/tests/seo_research_rls.sql` file.
- Corrected the test file in commit [`b922e7e`](https://github.com/beteh2121-prog/hageez/commit/b922e7e94a957520d09f46b1639d80c901dc3d8a). It now explicitly exercises editor source update, source deletion, project deletion, and cascading deletion of the project's source and content brief.
- CI run #52342049953 passed its then-current RLS suite, but it ran before this correction and does **not** validate the new assertions. A fresh CI run against the corrected head is required.
- PR #118 remains open. No production migration or deployment has occurred.


## 42. Corrected lifecycle-test CI verification — 2026-12-28

- Fresh CI run [#52343080375](https://github.com/beteh2121-prog/hageez/actions/runs/52343080375), against the corrected lifecycle assertions, completed successfully across all five jobs: PostgreSQL RLS/lifecycle tests, isolated B2 diagnostic Worker build, lint and TypeScript, unit tests, and application plus Cloudflare Worker build.
- The application build (`npm run build`) and Cloudflare Worker build both passed. The corrected RLS suite passed, including editor source update/delete and project-deletion cascade assertions.
- This validates the current automated CI scope only. Authenticated admin UI/runtime acceptance and proper Supabase CLI baseline/migration preparation remain outstanding. No production migration, merge, or deployment has occurred. PR #118 remains open.


## 43. Read-only Supabase migration readiness check — 2026-12-28

- Read-only inspection of the linked Supabase project (`ppyvxclxdyyvtrmeklqq`) confirmed the database is healthy and currently has five recorded migrations, ending with `20261226133118` (`blog_featured_image_metadata`).
- The existing `public.is_blog_editor()` helper is present. The three Phase 1A tables (`seo_research_projects`, `seo_research_sources`, and `seo_content_briefs`) are **not present** in the live schema. This confirms the PR's new SQL has not been applied to production.
- No database writes, DDL, migration application, or deployment were performed. The repository still needs a reviewed Supabase CLI configuration/baseline and a tracked migration before production use. Authenticated UI acceptance against a non-production schema remains outstanding.
- A read-only Supabase security scan also surfaced pre-existing findings on unrelated views/functions and Auth settings. They were not changed in this feature PR; track and review them separately to avoid expanding this PR's scope.


## 44. Latest PR #118 CI and documentation reconciliation — 2026-12-28

- Latest branch head: `0fe10c0f77cbcdc130ca2ffb7eaad056a941ff2a`; PR [#118](https://github.com/beteh2121-prog/hageez/pull/118) remains open and unmerged.
- CI run [#52345990184](https://github.com/beteh2121-prog/hageez/actions/runs/52345990184) completed successfully. All five jobs passed: PostgreSQL RLS/lifecycle tests, isolated B2 Worker build, lint/TypeScript, unit tests, and application/Cloudflare build verification. This is the latest verified CI run for the documentation-updated branch head.
- The architecture audit, implementation roadmap, product blueprint, and this master guide were reconciled with the completed five-job CI run #52345990184; stale 'still running' status text was corrected.
- The production Supabase database remains unchanged: no new research tables, migration, DDL, or deployment has been applied. Authenticated UI acceptance and proper CLI baseline/migration preparation remain open gates.
- Existing blog editor, merchandise, books, downloads, publishing, storefront, and checkout workflows remain outside this PR's change scope.


## 45. Latest PR #118 verification — 2026-12-28

- Fresh CI run [#52347631113](https://github.com/beteh2121-prog/hageez/actions/runs/52347631113) ran on the documentation-updated branch commit and completed successfully across all five jobs: isolated B2 diagnostic Worker build, PostgreSQL RLS/lifecycle tests, lint/TypeScript, unit tests, and application plus Cloudflare Worker build verification.
- This is the latest verified CI run and supersedes the earlier run references in Sections 40–44. The corrected lifecycle assertions are included in the passing RLS suite.
- Earlier statements that lifecycle assertions were still awaiting CI are historical notes only; the corrected assertions passed in run #52343080375 and again in #52347631113.
- PR #118 remains open and unmerged. No production migration, DDL, or deployment has occurred. Authenticated admin UI acceptance against a non-production schema and reviewed Supabase CLI baseline/migration preparation remain outstanding.
- No code changes were made to the existing blog, merchandise, book, download, publishing, storefront, or checkout workflows.


## Latest verification reconciliation — 2026-12-28

- Fresh GitHub Actions run [#52348925947](https://github.com/beteh2121-prog/hageez/actions/runs/52348925947) completed successfully against commit `e85ca5b3b27a27a46b691b0dc6f2c49234412fab`. All five jobs passed: PostgreSQL RLS/lifecycle tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and application plus Cloudflare Worker build verification.
- This run supersedes earlier CI references in this document. Any earlier statement that corrected lifecycle assertions are awaiting CI is historical and no longer current; those assertions passed in this run.
- The automated CI gate is green. Authenticated admin UI/runtime acceptance against a non-production schema, Supabase CLI baseline/reconciliation, and reviewed tracked migration preparation remain open. The live Supabase database has not been changed; no production migration, merge, or deployment has occurred.
- PR #118 remains open and unmerged. Existing blog, merchandise, book, download, publishing, storefront, and checkout workflows remain outside the feature's change scope.


## Follow-up code review — brief status consistency — 2026-12-28

A focused review of the Phase 1A workspace found that saving a content brief updated the project status to `brief_ready` but ignored a possible database error from that second update, while still showing the new status locally. The brief-save path now reports that partial outcome accurately and only updates the displayed project status when the status write succeeds. This is a narrow additive fix in `SeoResearchWorkspace.tsx`; it does not change existing editors or publishing flows. Commit: `6b15de27466296890cbed642a00777269936cf48`. Fresh CI for this commit is still required; the in-progress run #52349886346 was started on the preceding documentation-only commit and does not validate this fix. Do not treat it as evidence for the new head.

## PR #118 follow-up RLS coverage review — 2026-12-28

- Both current CI runs were checked after completion: [#52350057698](https://github.com/beteh2121-prog/hageez/actions/runs/52350057698) validates the brief-status error-handling fix, and [#52350110922](https://github.com/beteh2121-prog/hageez/actions/runs/52350110922) validates the latest documentation-updated branch head. All five jobs passed in each run.
- A further focused review found that the customer-role RLS test explicitly checked project read/insert behavior but did not exercise read/insert denial for the source and brief tables. The test now checks customer SELECT visibility across all three research tables and verifies that customer INSERT attempts against projects, sources, and briefs are rejected.
- This is test-only hardening; no application behavior, existing editor, catalog, storefront, checkout, database, or deployment was changed. The new assertion commit is `f972773d1a7707dd4c24c3bfa07dce6c0a4d9e62` and requires a fresh CI run against its exact head.
- PR #118 remains open and unmerged. Production Supabase remains unchanged. Authenticated UI acceptance against a non-production schema and proper Supabase CLI baseline/reconciliation plus reviewed migration preparation remain outstanding.

## Customer RLS test delimiter correction — 2026-12-28

- CI run [#52351257790](https://github.com/beteh2121-prog/hageez/actions/runs/52351257790) completed with four of five jobs passing. The PostgreSQL RLS job failed immediately in the newly expanded customer-role test block because its dollar-quote delimiters had been reduced to a single `$` during the GitHub file update. PostgreSQL reported a syntax error at the opening `DO $` statement; this was a test-file syntax issue, not an application or policy failure.
- Corrected both delimiters to PostgreSQL `$$` in commit [76319e7](https://github.com/beteh2121-prog/hageez/commit/76319e7423fbc867b79a8f8141c73625dce37e7e). No application code, production database, existing editor, catalog, storefront, checkout, or deployment was changed.
- A fresh CI run against the corrected exact head is required. Do not count the failed RLS job as a successful security verification.
- PR #118 remains open and unmerged. Authenticated UI acceptance on a non-production schema and proper Supabase CLI baseline/reconciliation plus reviewed migration preparation remain outstanding. No production migration or deployment has occurred.

## RLS customer-block delimiter follow-up — 2026-12-28

- Fresh CI run [#52352541147](https://github.com/beteh2121-prog/hageez/actions/runs/52352541147) completed with four of five jobs passing. The PostgreSQL job reached `supabase/tests/seo_research_rls.sql` and failed at line 33 because the customer-role `DO` block still used a single-dollar delimiter (`DO $`). The remaining four jobs—lint/TypeScript, unit tests, isolated Worker build, and application/Cloudflare build—passed.
- The earlier correction note was not sufficient: inspection of the exact PR branch file showed the customer block still had the single-dollar opener and closer. Replaced that block's delimiters with the explicit PostgreSQL tag `$customer_rls$` in commit [1b0c90c](https://github.com/beteh2121-prog/hageez/commit/1b0c90c1c02737844a67871d2fb3f3ef64089b5a), avoiding ambiguity in the GitHub file-update path. This is test-only; no application code, production database, migration, merge, or deployment changed.
- A fresh CI run against the updated exact branch head is required. Do not count the failed RLS job as a successful RLS verification. PR #118 remains open and unmerged; non-production authenticated UI acceptance and reviewed Supabase CLI baseline/migration preparation remain outstanding.

## Customer RLS delimiter fix — successful exact-head CI — 2026-12-28

- Fresh CI run [#52353817172](https://github.com/beteh2121-prog/hageez/actions/runs/52353817172) completed successfully against branch head `0a2e6195fec57b4dffbe312eef83fbbb4212a1ed`. All five jobs passed: PostgreSQL RLS/lifecycle tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and application plus Cloudflare Worker build.
- The PostgreSQL suite now parses and passes with the customer-role `DO` block using the explicit `$customer_rls$` delimiter introduced in commit [1b0c90c](https://github.com/beteh2121-prog/hageez/commit/1b0c90c1c02737844a67871d2fb3f3ef64089b5a). This confirms the automated RLS test suite and lifecycle assertions passed in the isolated CI database; it is not a substitute for authenticated UI acceptance against a prepared non-production Supabase schema.
- No production database writes/DDL, migration, merge, or deployment occurred. PR #118 remains open and unmerged. Authenticated non-production UI acceptance and reviewed Supabase CLI baseline/migration preparation remain outstanding.


## Latest PR #118 verification and focused review — 2026-12-28

- Documentation-updated branch head `6b51d0151ca9ffb43f452e5722a22f258173dcb9` passed all five jobs in [GitHub Actions run #52355190000](https://github.com/beteh2121-prog/hageez/actions/runs/52355190000): lint/TypeScript, isolated B2 diagnostic Worker build, PostgreSQL RLS/lifecycle tests, unit tests, and application plus Cloudflare Worker build verification.
- A focused source review re-read the research foundation SQL, the integrated RLS test entry point, the dedicated SEO RLS/lifecycle test, the workspace Supabase operations, the admin layout, and the existing `public.is_blog_editor()` helper. No confirmed defect requiring an immediate untested patch was identified. The helper is the existing SECURITY DEFINER function with restricted search_path and authenticated-only execution; the workspace uses the browser Supabase client rather than the service-role client.
- Review scope confirmed the workspace's project/source/brief operations correspond to the additive table relationships and constraints; source URL handling is HTTP/HTTPS-only and does not fetch remote URLs; project deletion explicitly confirms cascading removal of dependent research records. This is source-level review plus isolated CI, not authenticated UI acceptance against a non-production Supabase schema.
- Remaining acceptance gates are unchanged: (1) authenticated UI/runtime acceptance against a prepared non-production schema; (2) Supabase CLI initialization and remote schema baseline/reconciliation, followed by review and preparation of a tracked migration; (3) full PR review and separately authorized production migration/deployment. The repository still lacks the CLI configuration and migrations baseline needed to do this safely.
- PR #118 remains open, unmerged, and undeployed. No production DDL, data mutation, migration, or deployment was performed. Existing blog editing, publishing, catalog, merchandise, checkout, and storefront flows remain outside this feature change.


## Read-only Supabase baseline and CI confirmation — 2026-12-28

- GitHub Actions run [#52356329586](https://github.com/beteh2121-prog/hageez/actions/runs/52356329586) completed successfully against commit `f7fafa5eab86e66ed3c842fbd4129bedf3938655`. All five workflow jobs passed, including lint, TypeScript, PostgreSQL RLS tests, isolated B2 diagnostic Worker build, unit tests, and application/Cloudflare build verification.
- Read-only inspection of the connected HaGeez Supabase project `ppyvxclxdyyvtrmeklqq` found five recorded remote migrations, ending at `20261226133118` (`blog_featured_image_metadata`). The database reports PostgreSQL 17.6.1.121. The three Phase 1A tables (`seo_research_projects`, `seo_research_sources`, and `seo_content_briefs`) are not present in the inspected public schema; the feature foundation SQL remains isolated CI SQL and has not been applied to the connected database.
- The repository tree at this head contains `supabase/sql/` and `supabase/tests/`, but no `supabase/config.toml`, `supabase/config.jsonc`, or `supabase/migrations/`. The connected Supabase account currently exposes no development branches. These facts mean there is not yet a verified non-production database target for authenticated UI acceptance or migration rehearsal.
- No database writes, DDL, migration, project/branch creation, merge, or deployment were performed. Do not treat the five remote migration records as a complete schema baseline: the live schema contains existing application tables beyond those migration names, so baseline reconciliation must account for the full existing schema and migration history rather than converting legacy SQL scripts blindly.
- Next safe gate: establish a separately verified non-production Supabase target (including its free-tier/cost implications and access), then validate the CLI version/configuration and reconcile the existing remote schema before generating any tracked migration. Production remains unchanged; PR #118 stays open and unmerged.


## Documentation-head CI and staging-cost gate — 2026-12-28

- GitHub Actions run [#52357539876](https://github.com/beteh2121-prog/hageez/actions/runs/52357539876) completed successfully against exact branch head `27c54fd6d2e48d5888a960bfd03c227e9abf5b62`. All five jobs passed: PostgreSQL RLS tests, lint, TypeScript, unit tests, application/Cloudflare build verification, and isolated B2 diagnostic Worker build (the workflow reports five jobs, with the build-verification job covering the application and Cloudflare build steps).
- PR #118 remains open and unmerged; GitHub reported it mergeable at this check. The successful CI run validates this documentation-updated head but does not replace authenticated UI acceptance.
- The connected Supabase organization is `Hageez Main` (`xltexhusafciutvfjnfd`); the production project `ppyvxclxdyyvtrmeklqq` is healthy in `us-east-1`. The account currently lists no development branches.
- A read-only-safe attempt to provision a dedicated development branch was stopped by Supabase's cost-confirmation gate. No branch or project was created. Creating the branch requires obtaining a quoted cost for the selected organization and the user's explicit agreement before confirmation. Do not assume this is free or proceed without that approval. No production database changes were made.
- Until a no-cost or explicitly approved non-production target is available, keep the authenticated workspace acceptance and migration rehearsal blocked. Do not substitute production for staging, do not create migrations from legacy SQL files by guesswork, and do not merge/deploy PR #118 solely on CI success.


## Latest exact-head CI and continued Phase 1A audit — 2026-12-28

- GitHub Actions run [#52359268365](https://github.com/beteh2121-prog/hageez/actions/runs/52359268365) completed successfully against exact PR head `891581b292ebf80ee044bd5eeafd8dc548646265`. All five jobs passed: lint/TypeScript, unit tests, Blog CMS RLS tests (including the integrated SEO research RLS/lifecycle suite), isolated B2 diagnostic Worker build, and application plus Cloudflare Worker build verification.
- PR #118 remains open and unmerged. This exact-head CI result closes the current automated CI gate only; it does not establish authenticated browser/UI acceptance against a database containing the new schema.
- Continued source review rechecked the additive three-table foundation SQL, anonymous/customer/editor/admin RLS tests, admin route protection, and the workspace's project/source/brief CRUD. The six content types remain blog article, merchandise, KDP book, eBook, digital download, and collection/category. Source links are stored with HTTP/HTTPS validation and are not fetched. The workspace uses the browser Supabase client; existing editors, publishing, catalog, storefront, and checkout flows remain outside the change scope. No new defect requiring an immediate patch was confirmed in this review.
- Repository inspection still finds legacy SQL under `supabase/sql/` and isolated tests under `supabase/tests/`, but no Supabase CLI config (`config.toml` or `config.jsonc`) and no `supabase/migrations/` directory. The five remote migration records must not be mistaken for a complete schema baseline; the existing live schema needs full reconciliation.
- Cost policy: do not create a paid Supabase branch, paid compute, or other cost-incurring resource. If authenticated acceptance or migration rehearsal requires another database, wait for the owner to provide a separate project and connection details; assess free-tier limits before using it. Do not use production as staging.
- No production SQL/DDL, data writes, migration, branch/project creation, merge, or deployment occurred. Keep PR #118 open until a non-production schema is available, authenticated UI acceptance is complete, the CLI baseline is reconciled and a tracked migration is reviewed, and the PR receives full review.


## PR #118 status update — 2026-12-28

- Latest code commit: [87e7b3b](https://github.com/beteh2121-prog/hageez/commit/87e7b3b165c7e401fd1b3fe8344f11a004249728), which resets the detail-loading state when no research project is selected. This is a narrow workspace UI correction.
- GitHub Actions run [#52362444602](https://github.com/beteh2121-prog/hageez/actions/runs/52362444602) completed successfully against that exact commit. All five jobs passed: Blog CMS RLS tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and application/Cloudflare build verification.
- PR [#118](https://github.com/beteh2121-prog/hageez/pull/118) remains open and unmerged. CI success is not authenticated UI acceptance or release approval.
- Authenticated admin UI acceptance still requires a separate non-production Supabase project. The owner has rejected cost-incurring resources and will create a separate Free project if needed. Do not create paid branches/compute or use production as staging.
- The production Supabase project remains unchanged: no SQL writes, DDL, migration, merge, or deployment was performed. Supabase CLI configuration, full remote schema/migration-history reconciliation, and reviewed tracked migration preparation remain open gates.
- Existing blog/editorial, merchandise, books, downloads, catalog, storefront, checkout, and publishing flows remain outside this Phase 1A change scope.

## PR #118 exact-head CI verification — 2026-12-28

- GitHub Actions run [#52363529139](https://github.com/beteh2121-prog/hageez/actions/runs/52363529139) completed successfully against the documentation-updated PR head `a384b4596a1dafbb6dcf545b078f61369dfe6cf5`. All five jobs passed: lint/TypeScript, Blog CMS and SEO research PostgreSQL RLS tests, isolated B2 diagnostic Worker build, unit tests, and application plus Cloudflare Worker build verification.
- PR #118 remains open and unmerged. GitHub reports the PR as mergeable, but that does not satisfy the remaining release gates.
- Review-thread inspection found no outstanding inline review threads. This is not a substitute for a complete human/maintainer review.
- Authenticated admin UI acceptance against a non-production Supabase schema and proper CLI baseline/reconciliation plus reviewed migration preparation remain outstanding. The current conversation does not expose Supabase database tools, so no database inspection or writes were performed in this continuation.
- No production DDL, data writes, migration, merge, deployment, paid branch, or additional database project was created. Keep the existing storefront, checkout, catalog, book/download, and blog publishing systems protected.


## Follow-up UI state isolation fix — 2026-12-28

- Focused review found that when switching between research projects, the previous project's source references and brief could remain visible until the newly selected project's detail queries completed.
- Fixed in commit [`fda111d`](https://github.com/beteh2121-prog/hageez/commit/fda111dae144e4063c444975354190edea567515): clear the detail state immediately when a project selection changes, before loading the selected project's sources and brief. The existing cancellation guard remains in place to prevent stale asynchronous responses from replacing the current selection.
- This is an isolated UI-state correction. It does not change the database schema, existing blog/product/book/download editors, storefront, checkout, publishing, or production data.
- Fresh CI against the updated branch head is required. Authenticated UI acceptance against the connected non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged; no migration or deployment occurred.

## Follow-up asynchronous workspace isolation fix — 2026-12-28

- A second focused review found that an in-flight source/brief/project action could finish after the editor switched to another research project and then update the newly selected project's local UI state.
- Fixed in commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3): capture the target project ID for source and brief writes, and apply project/source/brief UI updates only when the active selection still matches the request's project. Project edit/delete completion also avoids closing the edit UI for a different selection.
- This is confined to `SeoResearchWorkspace`; no database schema, SQL, existing editor, catalog, storefront, checkout, book/download, or publishing code was changed.
- CI run [#52374788508](https://github.com/beteh2121-prog/hageez/actions/runs/52374788508) is still running and predates commit `d9bf980`; it does not verify this follow-up fix. Fresh CI against the latest branch head is required before considering the correction verified.
- PR #118 remains open and unmerged. No production database writes/DDL, migration, merge, or deployment occurred.

## Fresh CI verification — 2026-12-28

- CI run [#52375161385](https://github.com/beteh2121-prog/hageez/actions/runs/52375161385) completed successfully against branch head `64bf952472a0ce03a2637cd10d7538010bd5b15d`.
- All five jobs passed: lint/TypeScript, Blog CMS RLS tests, isolated B2 diagnostic Worker build, unit tests, and application/Cloudflare build verification.
- This run includes the asynchronous workspace project-isolation correction in commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3).
- The result verifies this exact head. Any subsequent commits require their own CI verification. Authenticated UI acceptance against the non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged; no production migration, merge, or deployment occurred.

## Follow-up synchronous project-selection guard — 2026-12-28

- Focused review identified a narrow timing window: the selected-project ref used by asynchronous response guards was synchronized in a React effect, so an old request could briefly pass the guard immediately after a selection event.
- Corrected in commit [`aaaf3e0`](https://github.com/beteh2121-prog/hageez/commit/aaaf3e0e594338ea3beb600c88a8ee22f40131d0): the workspace now updates the selected-project ref and React state together through one selection helper. Project-list auto-selection, project creation, project switching, and deletion all use that helper.
- This is limited to `SeoResearchWorkspace.tsx`. No database schema, SQL, existing blog/product/book/download editor, catalog, storefront, checkout, publishing flow, production data, or deployment was changed.
- Fresh CI is required for this commit. Authenticated UI acceptance against the connected non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged.

## Non-production test database readiness audit — 2026-12-28

- The user-designated isolated test project `gbtvtdiyxbhidjhegeih` (display name `HaGeez second`, organization `Hageez Testing`, region `eu-west-1`) is now accessible for read-only inspection. It is **not** the authoritative production HaGeez project; the production reference remains `ppyvxclxdyyvtrmeklqq`.
- Read-only inspection found no application base tables in the test project's `public` schema. The only recorded Supabase migrations are `20261223134338` (`add_hageez_keepalive_function`) and `20261223134345` (`restrict_hageez_keepalive_execute`). The project does not currently contain `public.profiles` or `public.is_blog_editor()`, both required by the Phase 1A research foundation and existing editorial authorization model.
- The repository does not contain a canonical `profiles` table baseline/migration. The legacy `profile_trigger.sql` assumes a pre-existing profiles table and is not a complete schema definition. Do not invent a profiles schema or apply the SEO foundation by itself.
- Supabase security advisor reports a warning for the pre-existing `public.rls_auto_enable()` SECURITY DEFINER event-trigger function being executable by `anon` and `authenticated`. Its definition and grants were inspected read-only. This is outside PR #118 scope and was not changed; review it separately before treating the test project as a trusted acceptance environment.
- No SQL writes, DDL, migration, seed data, user creation, or configuration changes were performed in this audit. The next prerequisite is to obtain/establish a verified, minimal non-production baseline compatible with the actual HaGeez `profiles` and role model before running authenticated UI acceptance.
- CI run [#52377727339](https://github.com/beteh2121-prog/hageez/actions/runs/52377727339) passed all five jobs against exact PR head `8a809ef15cf58eff2b92d6a382552933c73bec35`. PR #118 remains open and unmerged. No production migration, merge, or deployment occurred.


## Exact-head CI and profile-baseline investigation — 2026-12-28

- GitHub Actions run [#52379041272](https://github.com/beteh2121-prog/hageez/actions/runs/52379041272) completed successfully against exact PR head `8b46091329a9e8d94ae958cb193426fdb83eff6d`. All five jobs passed: lint/TypeScript, Blog CMS and SEO research PostgreSQL RLS tests, isolated B2 diagnostic Worker build, unit tests, and application plus Cloudflare Worker build verification.
- PR #118 remains open and unmerged. This CI result does not complete authenticated admin UI acceptance or Supabase baseline/migration preparation.
- Historical inspection of commit [`854a8a6`](https://github.com/beteh2121-prog/hageez/commit/854a8a6cee7fe47b2c5e6a5fe3caebacc6b8d9f5), which introduced the native blog CMS foundation, confirms that `supabase/tests/blog_cms_rls.sql` creates a minimal test-only `public.profiles` table containing `id` and `role`. This is a synthetic RLS fixture, not the canonical HaGeez production profile schema and must not be reused as a production baseline.
- The historical blog schema and `profile_trigger.sql` depend on an existing `public.profiles` table; neither supplies the complete original profile-table definition. Repository history and the current SQL tree still do not establish the canonical baseline.
- The test Supabase project remains without application base tables, `public.profiles`, or `public.is_blog_editor()`. The existing read-only audit also identified the unrelated pre-existing `rls_auto_enable()` security-advisor warning; it remains outside this PR and unchanged.
- No SQL writes, DDL, seed data, Auth user creation, production changes, migration, merge, or deployment were performed. Do not invent a profile schema or apply the Phase 1A SQL foundation alone.
- Next gate: locate an authoritative original schema artifact or establish a reviewed, minimal test-only baseline from verified application contracts, then run authenticated acceptance without touching production. Review the pre-existing test-project event-trigger warning separately before relying on that project for acceptance.


## Exact-head CI verification — 2026-12-28 (run #52381030708)

- GitHub Actions run [#52381030708](https://github.com/beteh2121-prog/hageez/actions/runs/52381030708) completed successfully against exact PR head `0d4f7e863e52810e98eccef4dd2f067129c67a85`.
- All five jobs passed: isolated B2 diagnostic Worker build, Blog CMS and SEO research PostgreSQL RLS tests, lint/TypeScript, unit tests, and application plus Cloudflare Worker build verification.
- This verifies automated CI for the exact documentation-updated head. It does not constitute authenticated admin UI acceptance, canonical database-baseline verification, production migration approval, or release approval.
- PR [#118](https://github.com/beteh2121-prog/hageez/pull/118) remains open and unmerged. The outstanding gates remain authenticated acceptance against a properly prepared non-production schema, verified Supabase CLI baseline/history reconciliation and reviewed migration preparation, and final PR review.
- No Supabase SQL writes, DDL, seed data, Auth-user creation, production changes, migration, merge, or deployment were performed. Existing blog/editorial, merchandise, books, downloads, catalog, storefront, checkout, and publishing flows remain protected and outside this Phase 1A change.
