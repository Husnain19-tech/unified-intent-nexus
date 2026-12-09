# OmniFlow: Decouple, Complete, Deploy — Design (2026-12-06)

## Intent and why
Husnain (Infinibit Tech founder; OmniFlow is also his university FYP) must hand a complete, working OmniFlow to a client on **2026-12-18**. His Azure subscription ends **2026-12-10**. He wants to leave Lovable.dev (performance and security), run CI/CD from GitHub, use his own Supabase project, and cannot accept an incomplete or inaccurate result. He delegated technical choices to the builder: "safe plan, full proof".

Repo: `Husnain19-tech/unified-intent-nexus` (public, TanStack Start + React 19 + Vite 8 + Nitro, Supabase, drizzle, Bun, Vercel AI SDK, Claude via Lovable gateway). Existing assets: `project-requirements.json` (acceptance criteria and statuses), `roadmap.md`, `docs/IMPLEMENTATION_STATUS.md`, `evaluator/` (deterministic JS evaluator), `.github/workflows/ci.yml` (test, lint, typecheck, evaluate, build). Static baseline (Nov 1) says only Tasks/Projects and Docs/Wiki are implemented-by-evidence; the four intelligence models and agents are partial/unknown; Roadmap phases 3-8 are unbuilt.

## Goals
1. Zero Lovable runtime dependency: AI chat direct to Anthropic; embeddings via a non-Lovable provider; native Supabase Auth; plain Vite/Nitro config; GitHub Actions cron; Lovable-named env vars and error reporting replaced.
2. Own Supabase project, migrations applied from `supabase/migrations`, RLS verified by tests. Existing Lovable data is demo/seed only, so no data migration.
3. GitHub Actions CI/CD: PR checks (test, lint, typecheck, evaluate, build) and automatic deploy.
4. **Azure staging** (App Service) deployed before Dec 10 as the owner's Azure-by-Dec-10 requirement, from zero, with a runbook. Client production target is portable (Vercel Pro, Azure paid tier, or the client's own accounts) because free tiers do not permit commercial/production use (see Budget findings).
5. Complete requirements in `project-requirements.json` to "implemented" only with passing verification (unit/integration/e2e/AI-evaluation as listed there). Complete roadmap Phases 3-8 natively; build Slack, Outlook/Microsoft 365, meetings, and Twilio telephony against real APIs.
6. Secrets: history-aware secret scan of the public repo, rotate anything found, placeholders only in git, credentials only in GitHub/Vercel/Azure secrets.
7. Final deliverable: working client deployment, verified status report, runbook.

## Non-goals
Rewriting the app from scratch; spending the owner's money without his approval.

## Added scope (owner review comment, 2026-12-06: "done entirely with all these things")
The README vision items are now in scope: 50+ connectors, 3D visualization (Three.js knowledge-graph view), an Angular admin/config interface, Neo4j / Weaviate / Elasticsearch / Kubernetes, and a local-LLM (Ollama / llama.cpp) option.
Rules for these items:
- Sequenced after Tier 1 (the client-critical work above), each delivered with its own tests/evidence. Daily progress reports say exactly which are done.
- "Live" is claimed only against a real account or instance. Connectors are labelled live, sandbox-verified, or built-not-live; the live count equals the accounts the owner provides.
- Neo4j, Weaviate, Elasticsearch and Kubernetes are built as containerized services (docker-compose plus Kubernetes manifests, verified locally in CI). Postgres/pgvector stays the default runtime until the owner approves hosting for them, because self-hosting costs money beyond free tiers.
- Angular admin is a separate package in the same repo, using the same API and Supabase Auth.
- Ollama is a configurable AI-provider adapter (works on the owner's machine); not a hosted production dependency.
- Risk stated up front: this is far more than 12 days at zero budget can fully verify. If Tier 2 items do not finish by Dec 18, they ship labelled "in progress", never as done.

## Anti-goals (failure even if it "works")
- Marking anything "done" without a passing test/evidence; counting UI routes as features.
- A live integration claimed without a sandbox/test account run.
- Secrets in git, chat, or reports. Force-pushing or rewriting history on `main`.
- A free-tier production that breaks ToS or silently pauses (Supabase free pause, Vercel Hobby non-commercial) during the client's use.
- Spending the owner's money without telling him first.

## Owner answers (2026-12-06)
- Lovable-hosted data is demo/seed only: no data migration; apply migrations + seed to new Supabase projects.
- Owner creates: Anthropic key, Supabase prod + staging projects, Azure service principal, embeddings key, all as GitHub secrets by Dec 7-8. Slack/M365/Twilio test accounts by Dec 11, else "built, not live".
- Scope: everything in the roadmap and requirements must be delivered; nothing skipped. Work order is still critical-first.
- Repo goes private now; no history rewrite; any leaked key is rotated by the owner.
- No client domain yet: default Vercel/Azure URL, email+password auth until a domain/Google OAuth is supplied.
- Owner is new to Azure/DevOps and has a free-tier subscription with nothing on it: start from zero, with a written runbook.
- **Budget is effectively zero** (can borrow if truly needed): free tiers wherever terms allow; any paid item must be flagged to the owner first with its exact reason.

## Budget findings (checked 2026-12-06)
- Vercel Hobby is non-commercial only; a client deployment needs Pro. Vercel is therefore fine for staging/demo but not for the client's production on a free plan.
- Supabase Free: 2 active projects, 0.5 GB DB each, projects pause after 1 week of inactivity. Fine for dev/staging; a client production project should be on a paid plan or be kept active.
- Azure App Service F1: 60 CPU min/day, no SLA, not supported for production. Fine for staging only.
- Voyage embeddings: 200M free tokens per account, enough for this app.
- Anthropic API is pay-per-use; a small prepaid credit is the one unavoidable cost, and CI AI-evaluation runs must be capped.
- Consequence: free stack = build, staging, demo. Client production should live on the client's own accounts/paid plans (standard agency practice) or the owner chooses to pay; the app is built portable so either works.

## Constraints
- Dec 18 client delivery. The Dec 10 Azure expiry is no longer a hard stop: the owner will first try Azure for Students (needs his university email; $100 credit, no card, eligibility to be confirmed by him), and if unavailable will upgrade his current Azure account to pay-as-you-go with only the free App Service plan (F1) plus a budget alert, so staging costs $0. No second Azure account will be created (Azure free account is one per customer).
- Third-party credentials (Anthropic key, Supabase project, Azure deploy identity, Slack/Microsoft 365/Twilio test accounts) must come from the user, stored as secrets, never pasted in chat.
- Session currently has GitHub, Vercel, Lovable (read/inspect), Supabase-less, no Azure CLI/connector; Azure access must be provided (service principal as GitHub secret) or staging falls back to a documented path.
- Work on branches/PRs, never push to `main` directly; AGENTS.md warns against rewriting published history (Lovable sync).

## Approaches considered
1. **Decouple first, then finish features (chosen).** By Dec 10: Lovable removed, own Supabase, CI/CD, Vercel prod + Azure staging, secret scan. Dec 10-17: features, tests, hardening. Dec 18 delivery. Trade-off: features get less calendar time but deploy risk is retired early.
2. Features first, decouple last. Rejected: squeezes deploy and keeps Lovable credits/gateway in the critical path.
3. Rewrite on another stack. Rejected: no time, no benefit.
Scope chosen: **live integrations**, with the rule that any connector not verified against a real test account is labelled "built, not live".
Hosting chosen: Azure App Service free tier for staging; client production target decided with the owner by Dec 14 (see Budget findings); build stays portable.

## Design decisions
- AI chat: `@ai-sdk/anthropic` default base URL with `ANTHROPIC_API_KEY`; keep model id configurable via env. Single provider module (existing `ai-gateway.server.ts`, renamed) keeps one place to change.
- Embeddings: provider chosen behind one interface; default Voyage or OpenAI-compatible embeddings (cost/dimension check against existing pgvector column; reindex job required since vectors change).
- Auth: Supabase Auth (email + Google OAuth configured in the user's Supabase project); remove `@lovable.dev/cloud-auth-js` and `src/integrations/lovable`.
- Build: replace `@lovable.dev/vite-tanstack-config` with explicit TanStack Start, React, Tailwind, tsconfig-paths and Nitro (`vercel` preset for prod; `node-server` or Azure preset for staging).
- Cron/agents: GitHub Actions schedule (or Vercel Cron) hitting authenticated endpoints; rename `LOVABLE_CRON_SECRET` to `CRON_SECRET`.
- Observability: replace Lovable error reporting with Sentry-compatible or Vercel/Azure logs.
- Acceptance: every requirement ID gets its verification (per the JSON) run in CI; the evaluator's weighted score is the progress number, not an LLM guess.

## Left to the builder
Exact embedding provider; Nitro preset details; test framework layout for integration/e2e (Playwright suggested); module-by-module feature design for phases 3-8; ordering within Dec 10-17 by priority (critical first).
