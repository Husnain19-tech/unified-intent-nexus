# Azure staging and Supabase setup (first-time guide)

Goal: a free staging copy of OmniFlow on Azure App Service, deployed automatically from GitHub. Nothing here needs a paid plan. Never paste secrets into chat, issues or git: enter them only in the Azure portal, the Supabase dashboard, or GitHub repository secrets.

## 0. Accounts
1. Try **Azure for Students** with your university email (https://azure.microsoft.com/free/students): $100 credit, no card.
2. If unavailable, upgrade your existing free account to pay-as-you-go and use **only** the Free (F1) App Service plan, then do step 6 (budget alert) first. Do not create a second Azure account (Microsoft allows one free account per customer).

## 1. Supabase (staging and production are separate projects)
1. supabase.com > New project, name `omniflow-staging`, strong database password (save it in a password manager).
2. Project Settings > API: note the Project URL, the publishable key, and the service role key.
3. (After step 2.2 gives you the web app name) Authentication > URL Configuration: set **Site URL** to the web app's **Default domain** (Overview page; new apps get a random suffix, e.g. `name-xxxx.westus3-01.azurewebsites.net`) and add `https://<default domain>/**` to **Redirect URLs**.
4. Account > Access Tokens: create a token for CI.
5. Authentication > Providers > Email: Supabase's built-in email is limited to a few messages per hour. For staging testing switch **Confirm email** off, or configure your own SMTP.
6. Voyage (embeddings): accounts without a payment method are limited to about 3 requests per minute, so the first reindex can report "busy". Add a payment method (free allowance still applies) or retry.
7. Repeat for `omniflow-prod` later (client production host is decided by Dec 14).

## 2. Azure resources (portal.azure.com)
1. Resource groups > Create: `omniflow-rg`, region near you.
2. App Services > Create > Web App: resource group `omniflow-rg`, a globally unique name (e.g. `omniflow-staging-<yourname>`), Publish **Code**, Runtime **Node 22 LTS**, OS **Linux**, Pricing plan **Free F1**.
3. Web App > Settings > Configuration > General settings > Startup Command: `node server/index.mjs`. Save.
4. Web App > Settings > Environment variables > App settings: add (values from your accounts, never from git)
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` (optional), `VOYAGE_API_KEY`, `CRON_SECRET` (a long random string, used by scheduled jobs), `NODE_ENV=production`. Apply.
5. F1 limits: no SLA, apps sleep when idle, so the first request after idle is slow. Fine for staging, not for the client's production.

## 3. Let GitHub deploy (service principal)
In Azure Cloud Shell (portal top bar `>_`, Bash):

```sh
az ad sp create-for-rbac --name omniflow-github --role contributor \
  --scopes /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/omniflow-rg --sdk-auth
```

Copy the whole JSON output into the GitHub secret `AZURE_CREDENTIALS` (step 4), then close Cloud Shell. If `--sdk-auth` is reported as deprecated, or Azure says "Insufficient privileges" (common on university tenants), tell me in the project chat: the fallback is a **publish profile** (Web App > Overview > Get publish profile, stored as a GitHub secret) and I will switch the workflow to it.

## 4. GitHub secrets (repo > Settings > Secrets and variables > Actions)
| Secret | Value |
|---|---|
| `AZURE_CREDENTIALS` | JSON from step 3 |
| `AZURE_WEBAPP_NAME` | the Web App name from step 2 |
| `STAGING_SUPABASE_URL` | staging Project URL (browser build) |
| `STAGING_SUPABASE_PUBLISHABLE_KEY` | staging publishable key (browser build) |
| `SUPABASE_ACCESS_TOKEN` | token from Supabase step 4 |
| `SUPABASE_STAGING_PROJECT_REF` | the staging project reference (the ID in its URL) |
| `SUPABASE_DB_PASSWORD` | staging database password |

Until these exist the deploy workflow skips with a notice instead of failing.

## 5. First deploy and checks
1. Actions > "Deploy staging" > Run workflow (or push to `main`/`chore/decouple-lovable`). Migrations in `supabase/migrations` apply first, then the build deploys.
2. Wait for the post-deploy health check (up to ~2.5 minutes for F1 cold start). It calls `https://<default domain>/api/public/health`.
3. Open the site, create an account (email + password), sign in, create a task.
4. Open `https://<default domain>/api/public/ready`: `ready` means all settings are present; otherwise it answers 503 with the missing variable names. Web App > Log stream also prints a `[config]` line.
5. If the F1 plan cannot be created in your region (quota 0), pick another region.

## 6. Budget alert (do this first on pay-as-you-go)
Cost Management + Billing > Budgets > Add: scope the subscription, amount $5/month, alert at 50% and 100% to your email.

## 7. Cleanup after verification
Pause or delete the old Lovable Cloud Supabase project so the key that appears in git history is inert.

## Not automated yet
There is no `supabase/seed.sql`; demo data is created through the app. Scheduled agent runs (GitHub Actions cron calling authenticated endpoints) arrive in the next plan.
