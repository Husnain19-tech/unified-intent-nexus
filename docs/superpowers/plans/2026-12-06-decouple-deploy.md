# OmniFlow Plan 1: Decouple from Lovable and Deploy Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** OmniFlow runs with zero Lovable dependency on the owner's own Supabase, with CI/CD from GitHub and a working Azure staging deployment, by 2026-12-10.

**Architecture:** Replace the Lovable AI gateway, Lovable auth, and Lovable Vite wrapper with direct Anthropic, an embeddings provider (Voyage) behind one interface, native Supabase Auth, and explicit Vite/Nitro config. Validate env at startup. Deploy a Nitro `node-server` build to Azure App Service (F1) through GitHub Actions.

**Tech Stack:** TanStack Start 1.168, React 19, Vite 8, Nitro 3 beta, Bun, `ai` + `@ai-sdk/anthropic`, Supabase (supabase-js, CLI), drizzle, Zod, GitHub Actions, Azure App Service, gitleaks.

**Spec:** `claude/omniflow-design-2026-12-06.md` (OmniFlow project doc). Later plans (2: roadmap phases 3-8 and requirement completion; 3: integrations; 4: README-vision items) depend on this one.

## Global Constraints

- Repo `Husnain19-tech/unified-intent-nexus`; all work on branch `chore/decouple-lovable`; never push to `main`; never force-push or rewrite published history (AGENTS.md).
- Delivery date 2026-12-18; Azure staging deployed by 2026-12-10.
- Secrets only in GitHub/Azure secrets; never in git, logs, chat or reports. `.env.example` holds placeholders only.
- Spend no money without the owner's approval. Azure staging uses App Service plan F1 (free) only.
- Nothing is marked done without a passing test or command output as evidence.
- Existing lockfile discipline: `bun install --frozen-lockfile` stays green in CI.
- Existing data is demo/seed only: no data migration, only `supabase/migrations` plus seed.
- No client domain yet: default `*.azurewebsites.net` URL, email+password auth.

## Review Focus

1. Embedding dimension differs from the existing `vector(N)` column: inserts fail or search returns nonsense. Expect a migration, a reindex, and a test that asserts equal dimension (Task 4).
2. Missing or invalid env (paused Supabase, absent key) at startup: expect one clear startup error naming the variable, not a blank page (Task 7).
3. Anthropic 429/overloaded/timeout mid-stream: expect a friendly mapped error and no crash (Task 3).
4. Cron endpoint with no secret, wrong secret, or the previous secret during rotation: expect 401, 401, 200, using constant-time compare (Task 6).
5. Azure F1 cold start or CPU quota exceeded, and server not binding `PORT`: expect `/api/public/health` to pass after warm-up and the app to listen on `process.env.PORT` (Task 9).
6. Supabase Auth redirect/site URL still pointing at Lovable or localhost after deploy: expect sign-in and email links to work on the Azure URL (Task 5, Task 10).

## File Structure

- Create `src/lib/env.server.ts`: validated env (single source), exports `getEnv()`.
- Rename `src/lib/ai-gateway.server.ts` to `src/lib/ai-provider.server.ts`: chat provider, chunking, cosine.
- Create `src/lib/embeddings.server.ts`: `embedTexts` via Voyage.
- Create `src/lib/cron-auth.server.ts`: `verifyCronRequest`.
- Create `src/routes/api/public/health.ts`: health endpoint.
- Modify `vite.config.ts`, `package.json`, `.env.example`, `.github/workflows/ci.yml`; `src/routes/auth.tsx`; delete `src/integrations/lovable/`, `src/lib/lovable-error-reporting.ts`.
- Create `.github/workflows/deploy-staging.yml`, `docs/runbooks/azure-staging.md`, `docs/security/secret-scan-2026-12-06.md`, `supabase/seed.sql` if absent.

---

### Task 1: Baseline and working branch

**Files:** none changed.

**Interfaces:** Produces: a local clone at `/home/claude/omniflow` on branch `chore/decouple-lovable` with a recorded baseline.

- [ ] **Step 1: Clone while public** (token for `gh` is invalid; if the repo is already private, use the GitHub MCP `get_file_contents`/`push_files` tools instead of git push). Run: `git clone https://github.com/Husnain19-tech/unified-intent-nexus /home/claude/omniflow && cd /home/claude/omniflow && git checkout -b chore/decouple-lovable`.
- [ ] **Step 2: Install Bun and deps.** Run: `curl -fsSL https://bun.sh/install | bash` (if blocked, `npm i -g bun`), then `bun install --frozen-lockfile`. Expected: exit 0.
- [ ] **Step 3: Record baseline.** Run `bun run test; bun run lint; bun run typecheck; bun run build` and save pass/fail per command to `docs/engineering/baseline-2026-12-06.md`. Expected: matches CI run #24 (all green) or the differences are written down.
- [ ] **Step 4: Commit** `docs: record 2026-12-06 baseline`.

### Task 2: History-aware secret scan

**Files:** Create `docs/security/secret-scan-2026-12-06.md`.

**Interfaces:** Produces: a list of credential types and commit SHAs to rotate, with values redacted.

- [ ] **Step 1: Run gitleaks over full history.** `docker run --rm -v "$PWD":/repo zricethezav/gitleaks:latest detect --source /repo --redact --report-format json --report-path /repo/../gitleaks.json`. If Docker is unavailable, download the gitleaks release binary.
- [ ] **Step 2: Write the report** listing rule id, file, commit SHA, and "rotate: yes/no", with no secret values. Include the previously tracked `.env` (Supabase publishable key only per IMPLEMENTATION_STATUS.md; verify, do not assume).
- [ ] **Step 3: Verify redaction.** Run `grep -E '(sk-|eyJ|service_role)' docs/security/secret-scan-2026-12-06.md`. Expected: no matches.
- [ ] **Step 4: Tell the owner what to rotate** (message, not commit). Commit the report.

### Task 3: Direct Anthropic chat provider

**Files:** Rename `src/lib/ai-gateway.server.ts` to `src/lib/ai-provider.server.ts`; Test: `src/lib/ai-provider.server.test.ts`; Modify every importer (find with `grep -rl "ai-gateway.server\|createLovableClaudeProvider\|OMNIFLOW_CLAUDE_MODEL" src`).

**Interfaces:**
- Produces: `createClaudeProvider(apiKey: string): ReturnType<typeof createAnthropic>`; `CLAUDE_MODEL: string` (from env `ANTHROPIC_MODEL`, default `claude-sonnet-5-5`); `chunkText(text: string, target?: number, overlap?: number): string[]`; `cosine(a: number[], b: number[]): number` (unchanged behavior).
- Consumes: `getEnv()` from Task 7 is not required here; the key is passed in.

- [ ] **Step 1: Write failing tests** in `ai-provider.server.test.ts`: `chunkText("")` returns `[]`; a 3000-char text returns chunks each `<= 1100 + 180`; `cosine([1,0],[1,0]) === 1`; `cosine([],[1]) === 0`; `createClaudeProvider("k")` does not reference `lovable` (assert the provider's configured base URL is not a string containing "lovable").
- [ ] **Step 2: Run** `bun test src/lib/ai-provider.server.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** by `git mv` then editing: drop `baseURL` and the `X-Lovable-AIG-SDK` header; keep chunk/cosine bodies. Update all importers and the 429/overloaded mapping in `ai-errors.server.ts` if it matches Lovable-specific status text (keep existing tests green).
- [ ] **Step 4: Run** `bun test`. Expected: PASS including `ai-errors.server.test.ts`, `agents.server.test.ts`, `knowledge.server.test.ts`.
- [ ] **Step 5: Commit** `refactor(ai): call Anthropic directly`.

### Task 4: Embeddings via Voyage with matching dimension

**Files:** Create `src/lib/embeddings.server.ts`, `src/lib/embeddings.server.test.ts`; Modify `src/lib/knowledge.server.ts` (replace `embedTexts` import); Create migration `supabase/migrations/<timestamp>_embedding_dimension.sql` only if needed.

**Interfaces:**
- Produces: `embedTexts(apiKey: string, inputs: string[], inputType: "document" | "query"): Promise<number[][]>`; `EMBEDDING_DIMENSION: number`.
- Consumes: `chunkText` from Task 3.

- [ ] **Step 1: Find the column dimension.** `grep -rn "vector(" supabase/migrations drizzle`. Record N in the test file as a constant.
- [ ] **Step 2: Write failing tests** with a mocked `fetch`: 120 inputs produce 3 batched requests of `<= 50`; result order matches input order; HTTP 429 throws a message containing "busy"; HTTP 402/401 throws a message naming the key/credits, not the key itself; every returned vector has length `EMBEDDING_DIMENSION`; `EMBEDDING_DIMENSION === N`.
- [ ] **Step 3: Implement** `embedTexts` against Voyage's embeddings endpoint using model `voyage-4` with `output_dimension` set to N when N is one of 256/512/1024/2048. If N is not a supported value, add a migration changing the column to 1024, truncate `knowledge` vectors (demo data), and set `EMBEDDING_DIMENSION = 1024`.
- [ ] **Step 4: Reindex path.** Confirm the existing reindex function in `knowledge.server.ts` re-embeds all rows; add a test that a row with a stale-dimension vector is re-embedded.
- [ ] **Step 5: Run** `bun test`. Expected: PASS. **Commit** `feat(ai): voyage embeddings with enforced dimension`.

### Task 5: Native Supabase Auth

**Files:** Modify `src/routes/auth.tsx`, `src/routes/_authenticated/route.tsx` (only if it imports Lovable); Delete `src/integrations/lovable/`; Modify `package.json` (remove `@lovable.dev/cloud-auth-js`); Test: `src/lib/auth-actions.test.ts`; Create `src/lib/auth-actions.ts`.

**Interfaces:** Produces: `signInWithPassword(email: string, password: string): Promise<{ error: string | null }>`, `signUpWithPassword(email: string, password: string, redirectTo: string): Promise<{ error: string | null }>`, both using the existing Supabase client.

- [ ] **Step 1: Write failing tests** with a mocked supabase client: success returns `{ error: null }`; wrong password returns a non-empty error and no raw provider stack; empty email returns an error without calling the client.
- [ ] **Step 2: Run** `bun test src/lib/auth-actions.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `auth-actions.ts`; update `auth.tsx` to call it (email + password sign-in and sign-up, no Google until a domain exists); `bun remove @lovable.dev/cloud-auth-js`; delete `src/integrations/lovable/`.
- [ ] **Step 4: Run** `bun test && bun run typecheck && bun run build`. Expected: PASS.
- [ ] **Step 5: Commit** `refactor(auth): native Supabase email auth`.

### Task 6: Cron endpoint auth and rename

**Files:** Create `src/lib/cron-auth.server.ts`, `src/lib/cron-auth.server.test.ts`; Modify `src/routes/api/public/**` handlers that read `LOVABLE_CRON_SECRET` (find with `grep -rn LOVABLE_CRON src`).

**Interfaces:** Produces: `verifyCronRequest(authHeader: string | null, current: string, previous?: string): boolean`, constant-time via `crypto.timingSafeEqual`.

- [ ] **Step 1: Write failing tests:** null header is false; wrong secret is false; current secret is true; previous secret is true only when provided; different-length secrets are false without throwing.
- [ ] **Step 2: Run** the test file. Expected: FAIL.
- [ ] **Step 3: Implement** and use it in every cron/agent-run route; env names become `CRON_SECRET` and `CRON_SECRET_PREVIOUS`.
- [ ] **Step 4: Run** `bun test`. Expected: PASS. **Commit** `refactor(cron): rename secret, constant-time check`.

### Task 7: Validated environment and Lovable-free build

**Files:** Create `src/lib/env.server.ts`, `src/lib/env.server.test.ts`; Modify `vite.config.ts`, `package.json`, `.env.example`; Delete `src/lib/lovable-error-reporting.ts` and its imports.

**Interfaces:** Produces: `getEnv(source?: Record<string, string | undefined>): Env` with fields `SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, ANTHROPIC_MODEL, VOYAGE_API_KEY, CRON_SECRET, CRON_SECRET_PREVIOUS?`; throws `Error` whose message names each missing variable and never includes values.

- [ ] **Step 1: Write failing tests:** all required present returns typed object; missing `ANTHROPIC_API_KEY` throws message containing that name; thrown message does not contain any provided value.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** with Zod; use `getEnv()` at server start.
- [ ] **Step 4: Replace `@lovable.dev/vite-tanstack-config`** in `vite.config.ts` with explicit plugins: `tanstackStart({ server: { entry: "server" } })`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-tsconfig-paths`, `nitro()` with preset `node-server` (Azure) selected by env `NITRO_PRESET`; keep the `@` alias. Remove the Lovable devDependency; rewrite `.env.example` with the new names (placeholders only).
- [ ] **Step 5: Run** `bun run build`. Expected: exit 0 and `.output/server/index.mjs` exists. **Commit** `build: remove Lovable vite wrapper and error reporting`.

### Task 8: Lovable removal gate

**Files:** none new.

- [ ] **Step 1: Run** `grep -rniE "lovable" --exclude-dir=node_modules --exclude-dir=.git --exclude=bun.lock .`. Expected: only `AGENTS.md` banner and historical docs; fix or annotate every other hit.
- [ ] **Step 2: Run** `bun run test && bun run lint && bun run typecheck && bun run build && bun run evaluate`. Expected: all exit 0.
- [ ] **Step 3: Update `AGENTS.md`** line about `createLovableClaudeProvider` to the new module name. **Commit.**

### Task 9: Health endpoint, PORT binding and CI/CD to Azure staging

**Files:** Create `src/routes/api/public/health.ts`, `src/routes/api/public/health.test.ts`, `.github/workflows/deploy-staging.yml`; Modify `.github/workflows/ci.yml` (add gitleaks job and `permissions` for deploy).

**Interfaces:** Produces: `GET /api/public/health` returning `200 {"status":"ok","time":<ISO>}` without touching the database or secrets; workflow `deploy-staging` triggered on push to `chore/decouple-lovable` and `main`, needing secrets `AZURE_CREDENTIALS` (service principal JSON), `AZURE_WEBAPP_NAME`.

- [ ] **Step 1: Write failing test** that the handler returns status 200 and body status "ok".
- [ ] **Step 2: Implement** handler; confirm the Nitro build listens on `process.env.PORT` (default Nitro behavior; verify by running `PORT=3456 node .output/server/index.mjs` and `curl localhost:3456/api/public/health`, expected 200).
- [ ] **Step 3: Write `deploy-staging.yml`:** checkout, setup Bun, install frozen, build with `NITRO_PRESET=node-server`, `azure/login` with `AZURE_CREDENTIALS`, `azure/webapps-deploy` from `.output`, then `curl --retry 10 --retry-delay 15 --fail https://$AZURE_WEBAPP_NAME.azurewebsites.net/api/public/health` as the post-deploy gate (cold start allowance for F1).
- [ ] **Step 4: Add gitleaks job to `ci.yml`** failing the build on findings.
- [ ] **Step 5: Run** `bun test` and `actionlint` (or `yamllint`) on both workflows. Expected: PASS. **Commit.**

### Task 10: Azure and Supabase setup runbook with owner handoff

**Files:** Create `docs/runbooks/azure-staging.md`.

- [ ] **Step 1: Write the runbook for a first-time Azure user,** click-by-click: create resource group `omniflow-rg`; create App Service plan F1 (Linux) and Web App (Node 22); set app settings from the env list (values entered in the portal, never in git); `az ad sp create-for-rbac` scoped to the resource group, with output stored as GitHub secret `AZURE_CREDENTIALS`; create a budget alert of a few dollars; add the Supabase Auth Site URL and Redirect URL for `https://<app>.azurewebsites.net/**` in the Supabase dashboard.
- [ ] **Step 2: Add Supabase migration step to CI:** `supabase link` and `supabase db push` against staging using secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_STAGING_PROJECT_REF`, `SUPABASE_DB_PASSWORD`; seed from `supabase/seed.sql`.
- [ ] **Step 3: Verify (after the owner adds secrets):** push the branch; the `deploy-staging` run is green; `curl https://<app>.azurewebsites.net/api/public/health` returns 200; sign up with email and see the dashboard. Record the run URL and curl output in `docs/engineering/staging-verification-2026-12.md`.
- [ ] **Step 4: Open a PR** `chore/decouple-lovable` into `main` (do not merge without owner review). Update `project-requirements.json` statuses only where tests now prove them.

---

## Self-Review

- **Spec coverage:** Goals 1 (Tasks 3-8), 2 (Task 10), 3 and 4 (Tasks 9-10), 6 (Task 2); Goal 5, the added scope, and phases 3-8 belong to Plans 2-4. Anti-goals: no history rewrite (Global Constraints), secret handling (Tasks 2, 7), free tier only (Task 10).
- **Open dependency on owner:** Anthropic key, Voyage key, Supabase prod/staging keys, Azure credential, repo privacy, Azure for Students check. Tasks 1-8 can proceed with test doubles; Tasks 9-10 verification needs the secrets.
- **Type consistency:** `embedTexts` now takes `inputType`; Task 4 updates all callers. Env names match across Tasks 6, 7, 9.
