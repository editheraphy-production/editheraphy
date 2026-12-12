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

Configure an Editheraphy Supabase project, storage, auth, and payment and email settings for each environment before exercising those flows. The standalone schema and worksets migrations are under [database/supabase/migrations](../database/supabase/migrations/). Contact, partner application, and sample requests use the existing app email and database paths without duplicating leads to a shared CRM. Configure Resend before accepting submissions. Replies and notifications default to the business email unless `LEAD_NOTIFY_EMAIL` is set to a different destination.

Set server-side `GEMINI_API_KEY` to use Gemini 2.5 Flash for Ask Edit. The existing HTTPS OpenAI-compatible provider settings are an optional fallback. Without either provider, Edit replies from its built-in support answers and links to editors and sample requests. Preview uses separate service credentials and test recipients. Existing password-gated admin sessions may require sign-in again after deployment because the session token implementation changed.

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
site expects. The Confirm signup template offers both the email code and a
token link that verifies the address on the server. Keep the existing invite
and magic-link templates used by other flows. Replace the examples on a shared Auth project only after checking
all apps that use those templates.

| Template | Subject | HTML body |
| --- | --- | --- |
| Confirm signup | Verify your Editheraphy email | [Copy the branded HTML](../database/supabase/templates/confirm-signup.html) |
| Reset password | Reset your Editheraphy password | `<p>Enter this code on Editheraphy to reset your password:</p><p style="font:bold 28px monospace">{{ .Token }}</p><p>If you did not request a reset, you can ignore this email.</p>` |

For Google sign-in, configure the provider and allow
`<site-origin>/auth/callback` in Supabase before enabling
`NEXT_PUBLIC_AUTH_GOOGLE_ENABLED`. Deploy the Confirm signup HTML in Supabase first so new signup and resend messages contain a numeric code. Supabase email OTPs have a minimum length of six digits. Keep `<site-origin>/auth/callback` allowed for existing confirmation links. In staging, use a test inbox to exercise
signup, resend, verification, studio setup, portal access, sign-out and password
reset. Confirm that an expired or reused code fails, a signed-out visitor is
redirected from the portal, and another account cannot read the first user's
data. Test sample matching and the assigned studio's messaging and submission
flows with the baseline schema.

## Sample requests

The public sample form lists active studios once an editor has activated their
login and signed in. **Match me** accepts a request for the main admin's queue
when no named studio is available. A chosen studio is a preference until the
main admin assigns the request in `/admin/samples`. The assigned studio can
then find the request in its dashboard under an anonymous client code.

## Photographer and editor admin

Use the full admin account at `/admin/login` and open
`/admin/photographers` to see completed photographer profiles and studio matches.
Password mode uses the server-only `ADMIN_PASSWORD`. Google operator mode uses
`ADMIN_AUTH_MODE=google` and `ADMIN_GOOGLE_EMAIL`, plus a configured Google provider.

Applicants use `/join/editor`. Set a unique, randomly generated server-only
`EDITOR_ADMIN_PASSWORD` of at least 16 characters. Select Editor Team Admin
at `/admin/login` to review applications. Apply the editor application review
migration before deploying this code. Approval saves the studio and a
team-derived username atomically, then emails a one-time setup code. The
applicant chooses a password and can sign in at `/signin` with their studio
username or email. An approved applicant with an existing account gets a
password reset code instead. Use the Approved tab to edit the studio name and
bio or resend its invitation.

Configure server-only `RESEND_API_KEY`, a verified `RESEND_FROM_EMAIL` such as
`Editheraphy <accounts@mail.editheraphy.thebraincord.com>`, and a monitored
`LEAD_NOTIFY_EMAIL`. Studio invitations use the Resend API. Photographer
confirmation and ordinary password reset use Supabase Auth's SMTP and
templates. Store deployment secrets in Vercel and SMTP settings in Supabase.

Before releasing the updated approvals and assignment flows, apply the
[editor onboarding migration](../database/supabase/migrations/20261212002230_editor_onboarding_and_availability.sql).
Approval publishes the team and produces a one-time setup passcode. The editor
verifies their application email first, then enters the passcode and sets a
password. The passcode expires after 24 hours and allows five incorrect
attempts. A resend replaces the previous passcode. Set a stable,
server-only `EDITOR_SETUP_SECRET` to keep the hash key independent of
Supabase credential rotation. When omitted, the server uses the Supabase
service key.

Editors Admin can mark active studios Available, Busy, or On Leave. In
**Sample requests → Assigned**, Quick assign prefers the photographer’s
requested Available studio and otherwise picks an Available studio with the
fewest open samples. Teams need an activated editor login to receive samples.

## Public studio portfolios

Set the server-side `EDITOR_PUBLIC_PORTFOLIOS` environment variable to a JSON
object keyed by the studio slugs in `lib/partners.ts`. Each entry can have a
`folderUrl` for a public Google Drive or Dropbox folder and a `previewItemId`
for an approved, published row in `edi_portfolio_items`. Add an optional
`itemIds` array to credit the team on additional published images in the home
and Portfolio galleries. Bundled examples display without a team attribution.

```json
{"creative-estates":{"folderUrl":"https://drive.google.com/drive/folders/APPROVED_FOLDER_ID","previewItemId":"PUBLISHED_PORTFOLIO_ITEM_ID"}}
```

Only use folders and images the studio has approved for public display. Keep
the portfolio links submitted with editor applications private. If no folder
is configured, the card links to the team's studio profile. If no published
preview is configured, it displays the studio logo and specialties.

## AI Editor early access

Apply the [AI Editor waitlist migration](../database/supabase/migrations/20261212002220_ai_editor_waitlist.sql)
to the target Supabase database before releasing the form. The form stores
one entry per email in `edi_ai_editor_waitlist`, using the existing
server-side Supabase credentials. The table is available in Supabase Table
Editor for the project owner. Launch messages are managed separately.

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
