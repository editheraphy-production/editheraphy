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
