# Secret scan, full git history (2026-12-07)

Tool: gitleaks 8.28.0, `gitleaks git . --redact`, 147 commits scanned.

| Rule | File | Commit | Content (values redacted) | Rotate? |
|---|---|---|---|---|
| generic-api-key | `.env` | c454927 (2026-09-06) | Supabase **publishable** key of the old Lovable Cloud project (plus its project ID and URL) | No: publishable keys are meant for browsers. Retire the old project when migration is verified. |
| generic-api-key | `.env` | c454927 (2026-09-06) | Duplicate entry (`VITE_` copy of the same key) | No |

Classification was done by key prefix and role, without printing values: no `service_role`, Anthropic, Voyage, or other secret key appears in history. The `.env` was removed from the tree in d0507ed; only `.env.example` is tracked now.

## Actions
1. History is not rewritten (published history is shared; no rewrite is needed for a publishable key). Exposure is limited to the old project's public client key.
2. After the new Supabase projects are live and verified, delete or pause the old Lovable Cloud Supabase project so the exposed URL/key are inert.
3. A gitleaks job is added to CI (Task 9) so future commits are scanned.
