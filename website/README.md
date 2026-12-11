# Website

The Editheraphy Next.js application lives here. See the [migration plan](MIGRATION.md) for standalone dependency and integration requirements.

## Manual Vercel deployment

1. Create a dedicated Vercel project in the intended Editheraphy team. Use Next.js, Root Directory `website`, and Production Branch `main` if linking the GitHub repository. Keep Git-triggered deploys disabled for the project so Actions is the manual release path. The imported [Vercel config](vercel.json) also disables Git-triggered deployments.
2. Configure runtime and build variables directly in the Vercel project for Preview and Production. Use [.env.example](.env.example) for names and complete the package and Supabase inventory in the migration plan. Use test services in Preview.
3. In Vercel, open [Account Settings → Tokens](https://vercel.com/account/tokens) and create an access token. Select the team that owns the new Editheraphy project and set an expiration. Copy the value when Vercel shows it. Under GitHub Settings → Environments → `preview` → Environment secrets, add it as `VERCEL_TOKEN`. The workflow also needs `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` for that project. GitHub Actions repository secrets with those names work across both environments, while environment secrets let you scope credentials to a release target. Configure `production` before the first live release, restrict it to `main`, and require approval if available. Keep application credentials in Vercel.
4. Resolve the local TheBrainCord packages and install helper, generate `website/package-lock.json`, and validate a clean install and build. The [release workflow](../.github/workflows/deploy-website.yml) stops before calling Vercel while these prerequisites are missing.
5. After merging the workflow, use Actions → Deploy Editheraphy website → Run workflow. Preview is the default. Production requires selecting it explicitly from `main`. The workflow submits the repository from its root and Vercel builds the configured website directory once. Verify Preview before the first production release and leave the live domain on the old project until cutover is approved.
