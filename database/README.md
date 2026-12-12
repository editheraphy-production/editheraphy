# Database

The standalone Supabase project uses the SQL in [supabase/migrations](supabase/migrations/).
Apply the migrations in filename order when provisioning an empty project.
Use separate project credentials for local or preview tests.

- The baseline defines the tables, foreign keys, functions, storage buckets and
  access policies that the website uses. It was reconstructed from the
  standalone app and contains no legacy customer or studio data.
- The worksets migration adds preview-first ordering and private asset
  storage. Its hosted migration version is `20261211121924`. Environments
  that already applied the identical SQL under the previous
  `20261211090000` version should reconcile migration history before pushing.
- The editor application and staff audit migrations are recorded in the
  production project as `20261211214333` and `20261211214348`. If a
  development or Preview database applied the same SQL under the original
  versions `20261211160638` and `20261211200549`, reconcile its migration
  history before applying migrations again.
- The AI Editor waitlist and editor onboarding migrations are recorded in
  production as `20261212002220` and `20261212002230`. If a development or
  Preview database applied the same SQL as `20261211230703` and
  `20261211233342`, reconcile that database’s migration history before
  applying migrations again.
- Browser roles can access only the portal rows and columns used by their
  account. Orders, applications, messages and payment processing go through
  the website's server routes. Workset and working-asset buckets are private.
  The existing final AI delivery links reference public objects with
  unguessable paths.

Project-level settings such as Auth email templates and custom SMTP, OAuth,
application secrets and payment webhooks are configured outside the database
migrations. See the [website setup](../website/README.md#email-and-password-accounts).
Keep credentials, backups and production data outside Git.

Run the admin role and audit regression check on a disposable development
database after applying the migrations.

```sh
psql "$EDITHERAPHY_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 \
  -f database/tests/admin_access.sql -f database/tests/editor_onboarding.sql
```
