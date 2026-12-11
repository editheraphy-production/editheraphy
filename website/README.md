# Website

The Editheraphy Next.js application lives here. See the [migration plan](MIGRATION.md) for standalone dependency and integration requirements.

## Manual Vercel deployment

1. Create a dedicated Vercel project in the intended Editheraphy team. Use Next.js, Root Directory `website`, and Production Branch `main` if linking the GitHub repository. Keep Git-triggered deploys disabled for the project so Actions is the manual release path. The imported [Vercel config](vercel.json) also disables Git-triggered deployments.
2. Configure runtime and build variables directly in the Vercel project for Preview and Production. Use [.env.example](.env.example) for names and complete the package and Supabase inventory in the migration plan. Use test services in Preview.
3. In Vercel, open [Account Settings → Tokens](https://vercel.com/account/tokens) and create an access token. Select the team that owns the new Editheraphy project and set an expiration. Copy the value when Vercel shows it. Under GitHub Settings → Environments → `preview` → Environment secrets, add it as `VERCEL_TOKEN`. The workflow also needs `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` for that project. GitHub Actions repository secrets with those names work across both environments, while environment secrets let you scope credentials to a release target. Configure `production` before the first live release, restrict it to `main`, and require approval if available. Keep application credentials in Vercel.
4. From `website/`, run `npm ci`, `npm run lint`, and `npm run build`. The app uses its own lockfile and public npm packages. Vercel performs the deployment build.
5. After merging the workflow, use Actions → Deploy Editheraphy website → Run workflow. Preview is the default. Production requires selecting it explicitly from `main`. The workflow submits the repository from its root and Vercel builds the configured website directory once. Verify Preview before the first production release and leave the live domain on the old project until cutover is approved.

## Runtime integrations

Configure an Editheraphy Supabase project, storage, auth, and payment and email settings for each environment before exercising those flows. The source export did not contain the database migration history. Contact, partner application, and sample requests use the existing app email and database paths without duplicating leads to a shared CRM. Configure Resend and `LEAD_NOTIFY_EMAIL` before accepting submissions.

For optional AI support chat, set `SUPPORT_CHAT_BASE_URL` to an HTTPS OpenAI-compatible API base, plus `SUPPORT_CHAT_API_KEY` and `SUPPORT_CHAT_MODEL`. Without those values, the widget offers a studio callback. Preview uses separate service credentials and test recipients. Existing password-gated admin sessions may require sign-in again after deployment because the session token implementation changed.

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

Apply the additive [worksets migration](../database/supabase/migrations/20261211090000_preview_first_worksets.sql)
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
