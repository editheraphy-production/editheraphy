# Preview-first orders and daily worksets

## Pilot configuration

The website implementation supports a photo-only pilot with one open unpaid
workset and up to 25 edits for new photographers. It uses Stripe card checkout
for preview-first payments. Matched clients explicitly approved for invoice terms
can download clean photos after quality check and settle a consolidated invoice
on the agreed terms. No existing customer is enrolled automatically.

See [setup and staging checks](../../website/README.md#preview-first-workset-pilot)
before enabling the feature flag. Keep existing production billing and file
handoffs in place until the studio and photographer pass the staging pilot.


## Customer order

1. The photographer chooses edits and quantities, adds a Drive or Dropbox source folder, and sees the quoted USD total. The final action is **Submit for editing**. A verified account owns the workset. Save the quote and quantities when it is submitted.
2. Editheraphy routes the workset to the matched studio or adds it to the operator assignment queue. The photographer sees **Received**, **Editing**, and **Quality check** as the work moves through production.
3. The studio submits finished files for quality check. Editheraphy produces lower-resolution previews with a repeated Editheraphy watermark baked into the image pixels. The photographer sees **Preview ready**, reviews the edits, and can request a revision or select **Pay and download**.
4. The server creates a checkout for the saved quote and the workset's current payment attempt. A verified successful payment unlocks the clean files. The photographer sees **Ready to download**, with the receipt and revision history on the workset.

Keep clean originals in private storage with order-scoped access. Generate short-lived download links only after checking the current user's ownership and the payment or billing release policy. Store preview derivatives separately and keep clean-file paths out of the unpaid page, API responses, notifications, and preview metadata. Use the same storage and access rules for resubmitted revisions. Existing public Google Drive links are suitable for incoming source files when the customer intentionally grants access. Use private storage for clean deliverables.

## Regular photographer and studio

Use the existing Sign in entry point. Each editor uses an individual account provisioned by an administrator and enters their registered email as the username with a temporary password delivered securely. Route editors to the partner dashboard and photographers to their client portal. A photographer can sign in with Google or an email sign-in link to their verified address. The regular client's existing account is linked to Creative Estates by an administrator or the approved sample match. Apply access checks using that membership and user ID.

- **Photographer home** shows a **New workset** button, their studio, saved style instructions, recent worksets, and invoices. The daily form needs the source folder, workset name, edit types and quantities, and any notes for that shoot.
- **Studio home** shows **New**, **Editing**, and **Waiting for quality check**, with the promised delivery time in IST. Team members open the assigned source folder, start work, post questions, and submit the result from the workset.
- **Workset activity** keeps messages, status changes, file versions, and revision requests together. Use an in-app activity feed and email links for submission, questions requiring a reply, preview-ready, and delivery. Track sent notifications and suppress duplicates. Show deadlines in the viewer's time zone and record them in UTC. Give the pilot an explicitly agreed IST deadline.
- **Billing** shows the amount and receipt or invoice on each workset. A regular account can use its agreed billing terms and have each workset linked to a consolidated invoice. Show invoice number, included worksets, due date, amount, and balance. Studio payout requests and photographer invoices are separate records. The existing studio invoice request panel starts an operator request today.

## Implementation sequence

1. **Workset and payment states.** Keep the existing paid-first order route available during rollout. Add an explicit payment policy for preview-first and invoiced worksets. Track fulfillment status and payment status separately. Scope workset queries by the authenticated photographer or assigned studio. Close legacy paths that could expose the clean files for a preview-first workset, including the order status page, admin delivery endpoint, and delivery email.
2. **Preview and release.** Add private asset storage and server-side preview generation for the supported photo formats. Start with photographer-owned requests and operator QC. Create provider checkout only after the approved preview exists, using the saved amount, currency and workset ID. Match the verified payment event against the expected provider reference, amount, currency, and successful paid status. Store payment events idempotently and generate expiring clean downloads only on eligible worksets. Retain payment history through retries and revisions.
3. **Creative Estates pilot.** Associate the existing photographer with their studio in staging using synthetic accounts first. Add workset totals, status, assigned team, latest message, and links to the existing portals. Reuse approved style notes and the current Drive input. Keep the existing commercial agreement for the pilot unless the business owner chooses a replacement.
4. **Daily follow-up and billing.** Add workset-linked notifications and revision threads. Add consolidated invoice lines after billing frequency, due dates, and full-resolution release rules are agreed. Bring the real pilot client across with an explicitly authorized invitation and test the existing evening handoff end to end.

Before enabling the pilot, agree on the unpaid work limit and eligible services for new clients, the existing client's invoice terms, and the file retention window. Start with photo worksets. Video needs its own preview processing and charging rules.

## Release checks

- A photographer can see the preview for their workset. A different photographer and an unassigned editor cannot see its files or activity.
- Unpaid worksets expose only the watermarked preview. An approved checkout that remains unpaid, has the wrong amount, or belongs to a different workset releases no files.
- A successful sandbox payment releases the original files. Replaying the event does not send a second delivery notice, duplicate the ledger entry, or move the workset backward.
- A regular workset goes from submitting a test folder through assignment, QC, download or invoice release, and revision. Its invoice lines and receipt agree with the workset amount.
- Existing orders keep their current status and files. Keep the new flow behind a pilot flag until the database migration, permissions, signed downloads, and sandbox checkout have been verified.
