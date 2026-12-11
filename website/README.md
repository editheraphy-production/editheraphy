# Website

The Editheraphy Next.js application lives here. See the [migration plan](MIGRATION.md) for standalone dependency and integration requirements.

## Pull request previews

Vercel builds feature-branch pushes as Preview deployments through its GitHub
integration. Open or update a pull request against `main` to find the latest
preview URL in the Vercel check or deployment on the pull request. The same
GitHub account may need access to the Vercel project to open a protected
preview.

The [Vercel config](vercel.json) disables Git deployments from `main`.
Merging a pull request leaves the live domain on its current deployment.
Preview uses its own Vercel environment variables. Use staging service
credentials there when testing signup, email, or other integrations.

## Manual Vercel deployment

1. Create a dedicated Vercel project in the intended Editheraphy team. Use Next.js, Root Directory `website`, and Production Branch `main` if linking the GitHub repository. Use the Git integration for Preview deployments. GitHub Actions is the manual production release path.
2. Configure runtime and build variables directly in the Vercel project for Preview and Production. Use [.env.example](.env.example) for names and complete the package and Supabase inventory in the migration plan. Use test services in Preview.
3. In Vercel, open [Account Settings → Tokens](https://vercel.com/account/tokens) and create an access token. Select the team that owns the new Editheraphy project and set an expiration. Copy the value when Vercel shows it. Under GitHub Settings → Environments → `preview` → Environment secrets, add it as `VERCEL_TOKEN`. The workflow also needs `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` for that project. GitHub Actions repository secrets with those names work across both environments, while environment secrets let you scope credentials to a release target. Configure `production` before the first live release, restrict it to `main`, and require approval if available. Keep application credentials in Vercel.
4. From `website/`, run `npm ci`, `npm run lint`, and `npm run build`. The app uses its own lockfile and public npm packages. Vercel performs the deployment build.
5. After merging the workflow, use Actions → Deploy Editheraphy website → Run workflow. Preview is the default. Production requires selecting it explicitly from `main`. The workflow submits the repository from its root and Vercel builds the configured website directory once. Verify the Preview deployment before manually deploying the reviewed commit to Production.

## Runtime integrations

Configure an Editheraphy Supabase project, storage, auth, and payment and email settings for each environment before exercising those flows. The standalone schema and worksets migrations are under [database/supabase/migrations](../database/supabase/migrations/). Contact, partner application, and sample requests use the existing app email and database paths without duplicating leads to a shared CRM. Configure Resend and `LEAD_NOTIFY_EMAIL` before accepting submissions.

For optional AI support chat, set `SUPPORT_CHAT_BASE_URL` to an HTTPS OpenAI-compatible API base, plus `SUPPORT_CHAT_API_KEY` and `SUPPORT_CHAT_MODEL`. Without those values, the widget offers a studio callback. Preview uses separate service credentials and test recipients. Existing password-gated admin sessions may require sign-in again after deployment because the session token implementation changed.

## Email and password accounts

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (a Supabase
publishable key also works here), `SUPABASE_SERVICE_ROLE_KEY` and
`NEXT_PUBLIC_SITE_URL` for the intended environment. Keep the service key
server-side. For an empty project, apply the [database migrations](../database/README.md)
in filename order. The baseline creates the account, order, studio, and sample
tables. Photographer onboarding uses a unique auth-user binding and permits
a NULL studio until the photographer is matched.

In Supabase Auth, enable email signup and email confirmation. Set the password
minimum to at least eight characters. Configure
[custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) with a
[verified Resend sending domain](https://resend.com/docs/dashboard/domains/introduction),
`smtp.resend.com`, port `587`, username `resend`, and a domain-scoped sending
API key as the password. Set the SMTP sender name to `Editheraphy` and the sender address to
`accounts@mail.editheraphy.thebraincord.com` in the production Supabase project. The app's `RESEND_API_KEY` and `RESEND_FROM_EMAIL` handle
application emails separately from Auth SMTP.

Set the Supabase Auth Site URL to `https://editheraphy.thebraincord.com` in
production. The verification email uses it to link to the code entry page.
Set these two Supabase Auth email templates to deliver the one-time codes the
site expects. Keep the existing invite and magic-link templates used by
other flows. Replace the examples on a shared Auth project only after checking
all apps that use those templates.

| Template | Subject | HTML body |
| --- | --- | --- |
| Confirm signup | Verify your Editheraphy email | [Copy the branded HTML](../database/supabase/templates/confirm-signup.html) |
| Reset password | Reset your Editheraphy password | `<p>Enter this code on Editheraphy to reset your password:</p><p style="font:bold 28px monospace">{{ .Token }}</p><p>If you did not request a reset, you can ignore this email.</p>` |

For Google sign-in, configure the provider and allow
`<site-origin>/auth/callback` in Supabase before enabling
`NEXT_PUBLIC_AUTH_GOOGLE_ENABLED`. In staging, use a test inbox to exercise
signup, resend, verification, studio setup, portal access, sign-out and password
reset. Confirm that an expired or reused code fails, a signed-out visitor is
redirected from the portal, and another account cannot read the first user's
data. Test sample matching and the assigned studio's messaging and submission
flows with the baseline schema.

## Editor application review

Applicants can apply from `/join/editor`, linked as For Editors in the site navigation. Set a unique, randomly generated
`EDITOR_ADMIN_PASSWORD` of at least 16 characters in the server environment.
The `editor` username opens `/admin/applications` and only grants application
review access. The `admin` username uses `ADMIN_PASSWORD` in password mode.
Google operator sign-in remains available in Google mode.

The review queue can approve an editor account, reject an application, or email
feedback to the registered applicant. Approve and Reject record a decision
and optional internal note. Use Send feedback to contact the applicant about
a decision or ask for more information. Configure Resend and a monitored
`LEAD_NOTIFY_EMAIL` for replies. Editing-team members sign in through
`/signin` after approval using their approved Google email.

## Public studio portfolios

Set the server-side `EDITOR_PUBLIC_PORTFOLIOS` environment variable to a JSON
object keyed by the studio slugs in `lib/partners.ts`. Each entry can have a
`folderUrl` for a public Google Drive or Dropbox folder and a `previewItemId`
for an approved, published row in `edi_portfolio_items`.

```json
{"creative-estates":{"folderUrl":"https://drive.google.com/drive/folders/APPROVED_FOLDER_ID","previewItemId":"PUBLISHED_PORTFOLIO_ITEM_ID"}}
```

Only use folders and images the studio has approved for public display. Keep
the portfolio links submitted with editor applications private. If no folder
is configured, the card links to the team's studio profile. If no published
preview is configured, it displays the studio logo and specialties.

## Preview-first workset pilot

Apply the additive [worksets migration](../database/supabase/migrations/20261211121924_preview_first_worksets.sql)
in staging first. Set `WORKSETS_ENABLED=true` for that environment and use
Stripe test credentials and a webhook signing secret. The Stripe webhook used
by the site must subscribe to `checkout.session.completed`. The workset path
accepts card checkout and validates paid status, attempt, owner, currency and
amount independently of the legacy paid-first order path. PayPal and manual
checkout continue to serve legacy orders.

- From `/order`, a verified photographer can choose preview-first or continue
  using the existing checkout. The pilot allows one open unpaid workset and
  up to 25 photo edits. Video uses the existing checkout.
- At `/admin/worksets`, assign an active studio and an optional deadline in
  IST. The studio starts the workset, uploads finished JPEG, PNG or WebP
  photos (up to 25 MB each), and submits for quality check. The operator checks
  the watermarked previews and publishes them. The customer reviews the
  previews and pays to download the originals from private storage.
- For a matched photographer with agreed invoice terms, an operator can
  enable invoicing for future worksets, group ready worksets into an invoice,
  and record confirmed payments made outside the platform. Invoice-approved
  originals are released at quality check approval. The operator should use
  this only for clients whose agreed terms permit release before settlement.
- Workset activity records messages, status changes and the first pre-payment
  revision. Resend sends best-effort notices with idempotency keys. Files and
  status remain available in the portal if delivery of an email fails.

Keep the production flag off until a sandbox workset has completed the full
cycle with an unassigned test editor and a second photographer used to check
access. Configure the retention policy for workset originals and previews
before using real customer uploads. Admin approval for invoice terms is a
per-account decision. No existing accounts are enrolled by this migration.
