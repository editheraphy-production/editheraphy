# Website

The Editheraphy Next.js application lives here. See the [migration plan](MIGRATION.md) for standalone dependency and integration requirements.

## Local development

Use Node.js 24 and run these commands from `website/`.

```sh
npm ci
npm run dev
```

Use `.env.example` as the starting point for an untracked `.env.local` when exercising integrations. Use test service credentials for local development.

Run `npm run lint` and `npm run build` before opening a pull request. The website check workflow runs both commands after a clean install for pull requests targeting `main`.

## Manual Vercel deployment

1. Create a dedicated Vercel project in the intended Editheraphy team. Use Next.js, Root Directory `website`, and Production Branch `main` if linking the GitHub repository. Keep Git-triggered deploys disabled for the project so Actions is the manual release path. The imported [Vercel config](vercel.json) also disables Git-triggered deployments.
2. Configure runtime and build variables directly in the Vercel project for Preview and Production. Use [.env.example](.env.example) for names and complete the package and Supabase inventory in the migration plan. Use test services in Preview.
3. In Vercel, open [Account Settings → Tokens](https://vercel.com/account/tokens) and create an access token. Select the team that owns the new Editheraphy project and set an expiration. Copy the value when Vercel shows it. Under GitHub Settings → Environments → `preview` → Environment secrets, add it as `VERCEL_TOKEN`. The workflow also needs `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` for that project. GitHub Actions repository secrets with those names work across both environments, while environment secrets let you scope credentials to a release target. Configure `production` before the first live release, restrict it to `main`, and require approval if available. Keep application credentials in Vercel.
4. From `website/`, run `npm ci`, `npm run lint`, and `npm run build`. The app uses its own lockfile and public npm packages. Vercel performs the deployment build.
5. After merging the workflow, use Actions → Deploy Editheraphy website → Run workflow. Preview is the default. Production requires selecting it explicitly from `main`. The workflow submits the repository from its root and Vercel builds the configured website directory once. Verify Preview before the first production release and leave the live domain on the old project until cutover is approved.

## Runtime integrations

Configure an Editheraphy Supabase project, storage, auth, and payment and email settings for each environment before exercising those flows. The source export did not contain the database migration history. Contact, partner application, and sample requests use the existing app email and database paths without duplicating leads to a shared CRM. Configure Resend and `LEAD_NOTIFY_EMAIL` before accepting submissions.

For optional AI support chat, set `SUPPORT_CHAT_BASE_URL` to an HTTPS OpenAI-compatible API base, plus `SUPPORT_CHAT_API_KEY` and `SUPPORT_CHAT_MODEL`. Without those values, the widget offers a studio callback. Preview uses separate service credentials and test recipients. Existing password-gated admin sessions may require sign-in again after deployment because the session token implementation changed.
