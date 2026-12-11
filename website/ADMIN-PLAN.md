# Editheraphy admin access plan

Share the sign-in entry point at `/admin/login`. Keep the photographer and studio
portals outside the admin area. Role membership and permissions are checked
server-side on every protected page and action.

| Role | Landing page | Responsibilities |
| --- | --- | --- |
| Photographer | `/client-portal` | Maintain their profile, view their own worksets and invoices, and contact their assigned studio. |
| Studio member | `/partners/dashboard` | Work on assigned jobs, submit deliverables for review, and manage studio-facing records. |
| Editor reviewer | `/admin/applications` | Review applications, approve or reject applicants, manage studio profiles and invitations, and review assigned editing work. |
| Main admin | `/admin` | Manage photographers and studios, assign work, administer invoices and settlements, and manage confidential settings and audit activity. |

## Phase 1 – Sign-in and permissions

Confirm the supported destinations after sign-in and provide distinct navigation
for reviewers and main admins. Verify that a reviewer cannot load photographer
contact records, customer invoices, or operator-only endpoints. Use separate
test accounts for both roles and check the server responses for denied access.

## Phase 2 – Editor review workspace

Extend the existing applications queue with a separate editing work queue.
Show only fields needed to assess each submission, including the assigned
studio, workset reference, previews, status and prior review notes. Support
approval and return for changes with a required reason. Restrict reviewer
actions to the review lifecycle. Keep customer identity, payment controls and
original downloads out of the reviewer workspace.

## Phase 3 – Main admin workspace

Keep separate directories for photographers and studios. Add searchable status
and assignment views with links to the relevant workset or order. Give invoices
a dedicated view for issued, overdue and settled items. Main admin owns changes
to billing terms, settlements and invitations to privileged roles. Add
individual staff identities, audit records for decisions and financial changes,
and tests for both cross-studio and cross-photographer access.

Use synthetic records in Preview to exercise login, review, rework, and
settlement before a manual production release.

## Release checklist

- Apply the staff and audit migration before enabling the updated admin pages
  in an environment. Use a separate Supabase project with synthetic users for
  functional Preview tests.
- Bootstrap the first named main admin from the existing admin sign-in. In
  **Staff access**, invite a new email or grant a role to an existing verified
  Supabase Auth user ID. After activating the emailed setup code, choose
  **Individual staff account** at `/admin/login`.
- Reviewers share the quality queue for studio-assigned worksets. Use
  **Applications** to manage studio applicants and **Editing review** to
  check submitted previews and record a decision.
- Configure `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for invitation delivery.
  Shared sign-in remains available while its existing environment variables
  are configured. Audit entries from those sessions show the role and
  “Shared login.” Named staff decisions record the staff account ID.
- Check both staff logins, a review returned and resubmitted by a studio, a
  photographer’s preview and invoice, and a settlement before releasing.
