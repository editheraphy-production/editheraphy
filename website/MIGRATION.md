# Website migration from TheBrainCord

The export contains a Next.js 16.2.1 App Router application with React 19, TypeScript, and Tailwind. It includes marketing pages, orders and payment callbacks, customer and partner portals, admin screens, samples, messaging, and AI editing and support routes. This review used the ZIP source tree, application manifest and config, environment variable names, and both deployment workflows. A standalone install and build remain to be verified.

## File placement

| Exported material | Destination for the import |
| --- | --- |
| `Editheraphy/editheraphy/app/`, `components/`, `lib/`, `public/`, `store/`, `types/`, and `proxy.ts` | Preserve relative paths under `website/`. Keep website API handlers, auth, and AI runtime adapters with their callers. |
| `design-system/` and application config | Keep under `website/`. Review `vercel.json` against the chosen trigger policy. Keep a sanitized `website/.env.example` with variable names and safe examples. |
| `scripts/` | Put reviewed provisioning and seed scripts under `website/scripts/`. Document required credentials, target selection, and effects before using them. |
| `CLAUDE.md`, `editheraphy.md`, and `Editheraphy-brand-plan.md` | Review for obsolete TheBrainCord paths. Merge verified app commands into the website README, app-specific agent guidance into `website/AGENTS.md`, and reusable brand and sales guidance into `operations/sales/`. |
| `clients/` notes | Review for retention and access. Move reusable guidance to `operations/customers/`. Store account-specific notes in the approved customer system. |
| Sibling `Editheraphy/logo/` | Select approved website assets for `website/public/`. Preserve the existing public paths used by the app. |
| Supabase migrations and fixtures, once obtained | Store migration history under `database/supabase/migrations/` and synthetic fixtures under `database/`. Identify each Supabase project before applying any migration. |
| Standalone agent definitions, reusable AI tools, and external orchestration | Use `ai/agents/`, `ai/utilities/`, and `automation/` as these are developed. Move app modules only after establishing a tested package boundary. |
| GitHub Actions | Place new, tested workflows under the repository root at `.github/workflows/`. Keep application tests in `website/` and cross-component tests in `tests/`. |

Exclude the ZIP, `.env.local`, `.next/`, `node_modules/`, `.vercel/`, and compiler caches from Git. Treat the original ZIP as potentially sensitive because it contains `.env.local` and generated server output. Check exposure through the appropriate credential owner before reusing any credentials from the export.

## Standalone build prerequisites

1. Obtain the authorized source or supported distributions for the six `file:../../packages/` dependencies: `@tbc/admin-auth`, `@tbc/auth`, `@tbc/ai`, `@tbc/crm`, `@tbc/rate-limit`, and `@tbc/support-chat`. Check their transitive dependencies and matching source revision. For packages used only by this app, `website/packages/` is the proposed location. Update the manifest paths after choosing the packaging approach.
2. Resolve the `postinstall` dependency on `../../scripts/link-workspace-peers.mjs` and verify the `transpilePackages` configuration. Audit Linux builds for case-sensitive paths and stale monorepo references. Generate and commit a standalone npm lockfile under `website/` and verify a clean `npm ci`, lint, and production build. Use a Vercel-supported Node version verified against the imported dependencies. The old workflows used Node 20.
3. Obtain the deployed Supabase migration history and inventory the tables, functions, storage buckets, and row-level security policies used by website and shared packages. Verify whether the identity and CRM services are intentionally shared with TheBrainCord. Decide service ownership and test with isolated Preview resources before switching production. A Vercel migration can reuse the existing production backend if continued access is intended.
4. Reconcile variable names from app source and shared packages with the old Vercel settings and sync helper. The workflow uses `EDITHERAPHY_*` GitHub aliases, while the app reads names such as `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `STRIPE_SECRET_KEY`. Configure values securely in Vercel Preview and Production separately. Inventory Supabase and Google auth, Stripe and PayPal, Resend, AI providers, and identity and CRM integrations. Keep privileged credentials out of public build variables.

## Validation and deployment

The old `deploy-editheraphy.yml` validates PRs and manual runs. Its build uses `apps/editheraphy`; its lint, Zod, environment, and RLS checks depend on a root evaluation runner. The old `manual-deploy-editheraphy.yml` dispatches Preview or Production, defaults to Production, syncs runtime variables, and uses the old Vercel project link and root CI helpers. The export also contains `website/vercel.json` settings that suppress Git builds. Both attached workflows are reference material for the migration.

1. Add PR validation after the standalone build is reproducible. Run installation, lint, build, and applicable schema and RLS checks against imported source. Adapt the old evaluation runner only if its source and dependencies are available.
2. Create a new Vercel project linked to this GitHub repository with Root Directory `website` and framework Next.js. Preserve manual-only production as the default migration assumption. Configure and verify the Git trigger policy before merging deployable code. Use explicit Preview deployments first, then an approved production deployment of a verified `main` commit. If deployment is driven by GitHub Actions, add a new dispatch workflow after setup, default it to Preview, use the new project identifiers, and scope production credentials to the protected Production environment. Verify that merge alone does not publish.
3. Check public pages and assets, redirects, customer and partner login, admin access, uploads, and order and sample flows. Test Stripe and PayPal webhooks in sandbox mode, email delivery to test recipients, and AI routes with test data. Verify OAuth callback URLs, allowed origins, and webhook endpoints against the Preview setup.
4. Record the current production deployment and domain configuration for rollback. After Preview passes, deploy the approved commit, transfer or repoint `editheraphy.thebraincord.com` with the domain owner, verify TLS and redirects, and switch provider callbacks and webhooks as required. Test the live site before retiring its old deployment. Roll back by restoring the prior domain routing and provider endpoints if cutover checks fail.
5. Disable the old Editheraphy release path and remove its source from TheBrainCord in a separate reviewed change after the new site is verified and the rollback window closes. Preserve shared packages and workflows that other TheBrainCord apps still use.
