# Website

This directory contains the imported Editheraphy Next.js application. Routes and API handlers are in `app/`. Shared website code is in `components/` and `lib/`, and public assets are in `public/`.

## Implementation order

1. Resolve the six TheBrainCord workspace dependencies and the install helper listed in the [migration plan](MIGRATION.md). Keep imported behavior while replacing monorepo paths with verified dependencies. Generate a standalone npm lockfile after the dependencies resolve.
2. Validate the base website with Node 24, the initial CI target. Work from `website/` and run `npm ci`, `npm run lint`, and `npm run build`. Use `npm run dev` for local development once the dependencies are available.
3. Configure enabled integrations using the names in `.env.example`. Start with isolated Preview settings and verify the marketing pages, sign-in, orders, and payment callbacks before scheduling production cutover. Review the missing Supabase migrations before enabling features that write data.

## GitHub Actions and Vercel

**Website CI** runs for relevant pull requests and on demand under GitHub Actions. It checks the source tree and reports missing build prerequisites. When those prerequisites are present, it installs locked dependencies, lints, and builds. It cancels superseded checks, uses no deployment secrets, and skips installation while the import is incomplete.

Use the Vercel project rooted at `website/` for hosting, with on-demand Preview and explicit production releases. The imported `vercel.json` disables automatic Git deployments. Keep one release mechanism to avoid duplicate builds. Connecting a Vercel plugin here is optional for project management and is unnecessary for GitHub CI. Hosting eligibility and cost depend on the Vercel plan and project usage. Check the terms for commercial projects before relying on a free tier.
