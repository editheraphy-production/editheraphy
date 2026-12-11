# Editheraphy repository guide

## How the application flows

- **Pages and sign-in.** Next.js routes in [website/app](../website/app) render shared [components](../website/components). The request proxy and Supabase Auth manage sessions. The callback or role-resolution endpoint sends each user to the appropriate account or portal.
- **Paid-first orders.** Checkout captures the request and sends it to the order API. The server validates and prices it, records it in Supabase, and starts payment or manual handling. Provider callbacks update payment state, and the operator manages assignment and delivery. The customer tracks progress on their order page.
- **Preview-first worksets.** A photographer submits a workset, a studio edits it, and an operator publishes a watermarked preview after quality check. The customer can request a revision. Verified Stripe payment or approved invoice terms release clean downloads. Follow the [pilot playbook](../operations/customers/preview-first-worksets.md) for the expected workflow.
- **Samples, studio AI and support.** Samples move from request to studio delivery to a customer decision. Studio AI workflows import inputs, run an image provider, and pass through review before delivery. The public AI demo has its own API and limits. Support chat can hand off to a callback.
- **Data and deployment.** Website APIs and shared libraries use Supabase for data and storage, payment providers for checkout, and Resend for app emails. GitHub Actions manually deploys the website through Vercel. See the [website setup](../website/README.md) and [database setup](../database/README.md).

## Where to start with a bug

For a wrong screen or redirect, start with the page and its component, then check [the request proxy](../website/proxy.ts) for sign-in issues. For a failed action, follow its API path to the shared library and check Supabase or the relevant provider. For payment, compare the affected order or workset with the provider callback status. For unexpected studio or customer behavior, compare the observed flow with the corresponding operations guide.

## Folder reference

Each checked-in folder is listed below. Bracketed names such as `[id]` represent a dynamic URL segment.

### Repository, operations, and data

| Folder | Purpose and where to look |
| --- | --- |
| [`.github`](../.github) | GitHub repository configuration. Start here for Actions configuration. |
| [`.github/workflows`](../.github/workflows) | Manually starts Vercel releases. Check the target, branch, environment and job log. |
| [`ai`](../ai) | Home for planned reusable AI assets. Runtime AI lives in `website/lib/`. |
| [`ai/agents`](../ai/agents) | Guidance for future agent prompts, contracts and evaluations. |
| [`ai/utilities`](../ai/utilities) | Guidance for future shared AI adapters and development tools. |
| [`automation`](../automation) | Home for planned standalone business orchestration. |
| [`automation/pipelines`](../automation/pipelines) | Guidance for repeatable processing stages and failure handling. |
| [`automation/workflows`](../automation/workflows) | Guidance for event-triggered workflows and their inputs and outputs. |
| [`database`](../database) | Schema setup and environment notes. Start here for missing tables, access or storage. |
| [`database/supabase`](../database/supabase) | Supabase project SQL used by the website. |
| [`database/supabase/migrations`](../database/supabase/migrations) | Baseline and preview-first schema, storage and policies. Check applied migration history and role access. |
| [`operations`](../operations) | Business procedures. Start here when expected behavior is unclear. |
| [`operations/customers`](../operations/customers) | Intake, handoff, revisions and the preview-first workset playbook. |
| [`operations/editing-teams`](../operations/editing-teams) | Editor onboarding, assignments, quality checks and delivery guidance. |
| [`operations/sales`](../operations/sales) | Lead qualification, proposals and follow-up guidance. |
| [`tests`](../tests) | Placement guide for cross-component tests. The folder currently contains a README. |
| [`website`](../website) | Next.js application, package scripts and environment setup. Start with the website README for startup or deployment. |
| [`docs`](./) | Repository flow and folder-level bug reference. |

### Website pages

Paths in this table are relative to [`website/app/`](../website/app). A dot refers to that folder itself.

| Folder | Purpose and where to look |
| --- | --- |
| [`.`](../website/app) | App Router layouts, global styles and home page. Start here for app-wide rendering. |
| [`about`](../website/app/about) | Public company information. |
| [`account`](../website/app/account) | Customer account and order lookup entry. |
| [`account/login`](../website/app/account/login) | Legacy account login redirect. |
| [`admin`](../website/app/admin) | Operator dashboard and shared admin layout. |
| [`admin/applications`](../website/app/admin/applications) | Application review UI. |
| [`admin/login`](../website/app/admin/login) | Operator sign-in UI. |
| [`admin/orders`](../website/app/admin/orders) | Parent path for operator order detail. |
| [`admin/orders/[id]`](../website/app/admin/orders/%5Bid%5D) | Operator view for a single order, its studio assignment and delivery. |
| [`admin/partners`](../website/app/admin/partners) | Partner team administration UI. |
| [`admin/partners/[teamId]`](../website/app/admin/partners/%5BteamId%5D) | Individual team details and ledger UI. |
| [`admin/samples`](../website/app/admin/samples) | Operator sample queue. |
| [`admin/samples/[id]`](../website/app/admin/samples/%5Bid%5D) | Single sample review and actions. |
| [`admin/worksets`](../website/app/admin/worksets) | Workset assignment and quality-check UI. |
| [`auth`](../website/app/auth) | Server-side authentication return routes. |
| [`auth/callback`](../website/app/auth/callback) | OAuth callback and account redirect. |
| [`auth/confirm`](../website/app/auth/confirm) | Supabase email confirmation callback. |
| [`client-portal`](../website/app/client-portal) | Signed-in photographer portal for submissions and messages. |
| [`client-portal/login`](../website/app/client-portal/login) | Legacy client login redirect. |
| [`contact`](../website/app/contact) | Public contact form. |
| [`editors`](../website/app/editors) | Public editor and studio directory. |
| [`editors/[slug]`](../website/app/editors/%5Bslug%5D) | Public editor or studio profile. |
| [`join`](../website/app/join) | Onboarding entry and role selection. |
| [`join/editor`](../website/app/join/editor) | Editor application page. |
| [`join/pending`](../website/app/join/pending) | Pending approval screen. |
| [`join/photographer`](../website/app/join/photographer) | Photographer registration page. |
| [`listings`](../website/app/listings) | Public listings index. |
| [`listings/[slug]`](../website/app/listings/%5Bslug%5D) | Listing detail and inquiry entry. |
| [`order`](../website/app/order) | Paid-first ordering and checkout screen. |
| [`order/success`](../website/app/order/success) | Post-checkout return screen. |
| [`orders`](../website/app/orders) | Parent path for customer order tracking. |
| [`orders/[id]`](../website/app/orders/%5Bid%5D) | Status and delivery view for a specific order. |
| [`partners`](../website/app/partners) | Parent area for studio access. |
| [`partners/dashboard`](../website/app/partners/dashboard) | Signed-in studio dashboard for clients, jobs and samples. |
| [`partners/dashboard/ai-workflows`](../website/app/partners/dashboard/ai-workflows) | Studio AI image workflow workspace. |
| [`partners/login`](../website/app/partners/login) | Legacy partner login redirect. |
| [`portfolio`](../website/app/portfolio) | Public galleries and editing examples. |
| [`pricing`](../website/app/pricing) | Public pricing page. |
| [`privacy`](../website/app/privacy) | Privacy policy page. |
| [`reset-password`](../website/app/reset-password) | Password reset screen. |
| [`samples`](../website/app/samples) | Parent area for public sample submission and review. |
| [`samples/[token]`](../website/app/samples/%5Btoken%5D) | Customer review page for one sample. |
| [`samples/request`](../website/app/samples/request) | Sample request form. |
| [`services`](../website/app/services) | Public editing service descriptions. |
| [`signin`](../website/app/signin) | Shared sign-in and role-based redirect entry. |
| [`terms`](../website/app/terms) | Terms page. |
| [`verify-email`](../website/app/verify-email) | Email code verification screen. |
| [`worksets`](../website/app/worksets) | Photographer preview-first workset screen. |

### Website API routes

Paths in this table are relative to [`website/app/api/`](../website/app/api). A dot refers to that folder itself.

| Folder | Purpose and where to look |
| --- | --- |
| [`.`](../website/app/api) | HTTP endpoints between the browser, external services and server libraries. Start with the failing request path. |
| [`admin`](../website/app/api/admin) | Operator-only actions. For access errors also check `website/proxy.ts`. |
| [`admin/ai-edits`](../website/app/api/admin/ai-edits) | Operator AI edit submission and listing. |
| [`admin/ai-edits/[id]`](../website/app/api/admin/ai-edits/%5Bid%5D) | One operator AI edit and its status. |
| [`admin/ai-edits/[id]/accept`](../website/app/api/admin/ai-edits/%5Bid%5D/accept) | Accepts an AI output. |
| [`admin/ai-edits/[id]/preview`](../website/app/api/admin/ai-edits/%5Bid%5D/preview) | Serves the operator AI preview. |
| [`admin/applications`](../website/app/api/admin/applications) | Parent path for application review actions. |
| [`admin/applications/[id]`](../website/app/api/admin/applications/%5Bid%5D) | Updates an individual application. |
| [`admin/auth`](../website/app/api/admin/auth) | Starts the password-based admin session. |
| [`admin/logout`](../website/app/api/admin/logout) | Clears the admin session. |
| [`admin/orders`](../website/app/api/admin/orders) | Operator order queue API. |
| [`admin/orders/[id]`](../website/app/api/admin/orders/%5Bid%5D) | Groups actions for one order. |
| [`admin/orders/[id]/deliver`](../website/app/api/admin/orders/%5Bid%5D/deliver) | Records delivery and triggers customer notification. |
| [`admin/orders/[id]/queue-batch`](../website/app/api/admin/orders/%5Bid%5D/queue-batch) | Queues order images for batch editing. |
| [`admin/orders/[id]/status`](../website/app/api/admin/orders/%5Bid%5D/status) | Updates order status. |
| [`admin/orders/[id]/studio`](../website/app/api/admin/orders/%5Bid%5D/studio) | Changes the assigned studio. |
| [`admin/partners`](../website/app/api/admin/partners) | Operator partner team API. |
| [`admin/partners/[teamId]`](../website/app/api/admin/partners/%5BteamId%5D) | Groups actions for one studio. |
| [`admin/partners/[teamId]/ledger`](../website/app/api/admin/partners/%5BteamId%5D/ledger) | Records studio ledger entries. |
| [`admin/partners/provision`](../website/app/api/admin/partners/provision) | Provisions studio access. |
| [`admin/samples`](../website/app/api/admin/samples) | Parent path for operator sample actions. |
| [`admin/samples/[id]`](../website/app/api/admin/samples/%5Bid%5D) | Updates one sample from the operator queue. |
| [`admin/worksets`](../website/app/api/admin/worksets) | Operator workset actions using the shared workset server. |
| [`ai-edit`](../website/app/api/ai-edit) | Parent path for AI integration diagnostics. |
| [`ai-edit/health`](../website/app/api/ai-edit/health) | Reports AI readiness. Check provider configuration here. |
| [`auth`](../website/app/api/auth) | API session and role resolution. |
| [`auth/resolve`](../website/app/api/auth/resolve) | Resolves the signed-in role and next page after password sign-in. |
| [`contact`](../website/app/api/contact) | Processes contact form submissions. |
| [`demo-edit`](../website/app/api/demo-edit) | Starts public demo edits. Check provider readiness and request limits. |
| [`demo-edit/[id]`](../website/app/api/demo-edit/%5Bid%5D) | Checks one demo job and returns its result when ready. |
| [`join`](../website/app/api/join) | Onboarding endpoints. |
| [`join/photographer`](../website/app/api/join/photographer) | Registers photographer accounts. |
| [`listings`](../website/app/api/listings) | Parent path for public listing actions. |
| [`listings/inquiry`](../website/app/api/listings/inquiry) | Submits a listing inquiry. |
| [`messages`](../website/app/api/messages) | Sends and reads portal messages. |
| [`messages/threads`](../website/app/api/messages/threads) | Loads conversation threads. |
| [`orders`](../website/app/api/orders) | Paid-first order endpoints. |
| [`orders/[id]`](../website/app/api/orders/%5Bid%5D) | Parent path for order-specific upload actions. |
| [`orders/[id]/upload`](../website/app/api/orders/%5Bid%5D/upload) | Handles uploads tied to one order. |
| [`orders/create`](../website/app/api/orders/create) | Validates and creates an order, then starts the selected payment or manual flow. |
| [`partners`](../website/app/api/partners) | Studio and partner application endpoints. |
| [`partners/ai-workflows`](../website/app/api/partners/ai-workflows) | Creates and lists studio AI runs. |
| [`partners/ai-workflows/execute`](../website/app/api/partners/ai-workflows/execute) | Submits imported inputs for provider processing. |
| [`partners/ai-workflows/import`](../website/app/api/partners/ai-workflows/import) | Imports source assets into a workflow. |
| [`partners/ai-workflows/jobs`](../website/app/api/partners/ai-workflows/jobs) | Parent path for per-job actions. |
| [`partners/ai-workflows/jobs/[id]`](../website/app/api/partners/ai-workflows/jobs/%5Bid%5D) | Groups actions for one job. |
| [`partners/ai-workflows/jobs/[id]/assets`](../website/app/api/partners/ai-workflows/jobs/%5Bid%5D/assets) | Accesses job assets. |
| [`partners/ai-workflows/jobs/[id]/deliver`](../website/app/api/partners/ai-workflows/jobs/%5Bid%5D/deliver) | Delivers reviewed job output. |
| [`partners/ai-workflows/jobs/[id]/review`](../website/app/api/partners/ai-workflows/jobs/%5Bid%5D/review) | Records review decisions. |
| [`partners/apply`](../website/app/api/partners/apply) | Submits a partner application. |
| [`partners/notify`](../website/app/api/partners/notify) | Handles partner event notifications. |
| [`partners/orders`](../website/app/api/partners/orders) | Lists studio orders. |
| [`partners/orders/[id]`](../website/app/api/partners/orders/%5Bid%5D) | Handles studio actions for one order. |
| [`partners/samples`](../website/app/api/partners/samples) | Loads the studio sample queue. |
| [`partners/samples/[id]`](../website/app/api/partners/samples/%5Bid%5D) | Parent path for actions on one studio sample. |
| [`partners/samples/[id]/deliver`](../website/app/api/partners/samples/%5Bid%5D/deliver) | Submits the edited sample for delivery. |
| [`samples`](../website/app/api/samples) | Public sample endpoints. |
| [`samples/[token]`](../website/app/api/samples/%5Btoken%5D) | Groups actions for a sample review link. |
| [`samples/[token]/decision`](../website/app/api/samples/%5Btoken%5D/decision) | Records approval or revision and links eligible approved clients to a studio. |
| [`samples/[token]/login-link`](../website/app/api/samples/%5Btoken%5D/login-link) | Requests a portal sign-in link from the sample flow. |
| [`samples/request`](../website/app/api/samples/request) | Creates a sample request. |
| [`support`](../website/app/api/support) | Support widget endpoints. |
| [`support/chat`](../website/app/api/support/chat) | Answers support questions. Check model settings and request limits. |
| [`support/handoff`](../website/app/api/support/handoff) | Requests a human callback. |
| [`webhooks`](../website/app/api/webhooks) | Payment-provider callbacks. Check the provider delivery log for missing updates. |
| [`webhooks/paypal`](../website/app/api/webhooks/paypal) | Reconciles PayPal order events. |
| [`webhooks/stripe`](../website/app/api/webhooks/stripe) | Confirms Stripe checkout for orders and eligible worksets. |
| [`worksets`](../website/app/api/worksets) | Portal workset actions. Check the feature flag, role and shared workset handlers. |

### Website components

Paths in this table are relative to [`website/components/`](../website/components). A dot refers to that folder itself.

| Folder | Purpose and where to look |
| --- | --- |
| [`.`](../website/components) | Shared marketing UI and feature components. Start here for rendering and interaction bugs. |
| [`account`](../website/components/account) | Account menu, session state and order lookup UI. |
| [`admin`](../website/components/admin) | Operator forms, queues and order, AI and sample controls. |
| [`auth`](../website/components/auth) | Sign-in, signup and Google login forms. |
| [`brand`](../website/components/brand) | Shared logo component. |
| [`client-portal`](../website/components/client-portal) | Photographer portal layout, submissions and messages. |
| [`home`](../website/components/home) | Home-page service, trust and partner sections. |
| [`layout`](../website/components/layout) | Reusable marketing layout and order controls. |
| [`listings`](../website/components/listings) | Listing cards and inquiries. |
| [`messaging`](../website/components/messaging) | Shared message thread UI. |
| [`order`](../website/components/order) | Paid-first checkout form, service selection and summary. |
| [`orders`](../website/components/orders) | Customer order status timeline. |
| [`partners`](../website/components/partners) | Studio directory cards and partner application UI. |
| [`partners/dashboard`](../website/components/partners/dashboard) | Studio panels for orders, clients, samples, messages and AI tools. |
| [`portfolio`](../website/components/portfolio) | Public galleries and studio portfolio UI. |
| [`samples`](../website/components/samples) | Sample request, decision and portal-link controls. |
| [`ui`](../website/components/ui) | Shared buttons, badges, sliders and other UI primitives. |
| [`worksets`](../website/components/worksets) | Workset portal UI for roles, previews, revisions and billing. |

### Website libraries, assets, and tooling

Paths in this table are relative to [`website/`](../website). A dot refers to that folder itself.

| Folder | Purpose and where to look |
| --- | --- |
| [`lib`](../website/lib) | Shared business rules and integrations for auth, orders, payments, AI, storage and support. |
| [`lib/email`](../website/lib/email) | Order, delivery, operator, partner and sample email templates and notification helpers. |
| [`lib/validations`](../website/lib/validations) | Request schemas. Start here when submitted data is rejected. |
| [`lib/worksets`](../website/lib/worksets) | Shared workset actions, access, image processing and payment rules. |
| [`public`](../website/public) | Static icons, brand assets and web manifest. Check paths and filename casing for missing files. |
| [`public/images`](../website/public/images) | Static imagery served by the site. |
| [`public/images/before-after`](../website/public/images/before-after) | Source and edited comparison images. |
| [`public/images/partners`](../website/public/images/partners) | Partner logos. |
| [`public/images/portfolio`](../website/public/images/portfolio) | Portfolio gallery photos. |
| [`scripts`](../website/scripts) | Operator utilities for provisioning partner access and seeding review data. |
| [`store`](../website/store) | Client-side order form state. Start here when selections reset or totals go stale. |
| [`types`](../website/types) | Shared TypeScript types used by the website. |
