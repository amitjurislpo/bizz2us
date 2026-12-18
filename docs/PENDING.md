# Pending work and discussions (project memory — keep this updated)

Every agent: update this file when you finish or stop. Move items to "Done" with the date and PR link.
For active public website progress and handoff details, see [WORK_MEMORY.md](./WORK_MEMORY.md).

## 2026-12-17 — admin messages, portal tables and payment lock (branch `feat/admin-toasts`)

Done:

- Every admin action reports in the floating message, worded for its page; it disappears by itself.
- Portal tables have search, sort and pages (`LocalTable`, now in `packages/ui`). The dashboard scroll box keeps room for its scrollbar, so pages no longer jump sideways.
- Until the first paid order a customer has only the dashboard (with "Pay now" for a draft) and a locked "My account"; every other `/account` page redirects there, and there is no Contact us.
- New `/account/contact` (details and a 100-character message, saved as an enquiry). Portal buttons that are links have white text again.

Open:

- The phone numbers and email on the new page are a copy of the website's (`apps/web/content/contact.ts`), not yet editable in admin.
- An unpaid customer has no way to reach the team from the portal (asked for by Amit); the website Contact page still works.

## 2026-12-17 — customer log in, same as admin (branch `feat/customer-lockout`)

Done:

- Wrong password and wrong emailed code: numbered attempt, live countdown, buttons off (server refuses too), survives reload (DECISIONS #32). Countdown code is shared: `lockInfo` in `packages/core`, `LockNotice`/`useLock` in `packages/ui`.
- Code screen: centred, shorter message, "Back" and "Sign in with a different account" links. Less space above the heading. Disabled buttons now look disabled.
- "Sign up" / "Log in" cross-links removed from both screens (`/signup` still works by URL; log in by emailed code or Google creates the account).
- Admin browser tab has the same icon as the website.
- Shield badge on both sign-in screens (`ShieldBadge` in `packages/ui`; customer text "For Bizz2US Customers", wording to be confirmed). Sign-up code button says "Sign in".
- Customer code screen: "Valid for 10 minutes." with a "Resend Code" link (admin keeps the button). Shorter sign-up subtitle.
- Staff page: enable/disable messages say that portal access was enabled or disabled.

## 2026-12-17 — admin panel UI round (branch `feat/admin-tables`, PR into `dev`)

Done:

- Every admin table has search, sortable columns and pagination; status columns tidied.
- Documents, Invoices and Reports pages built. Report contents and the `INV-...` numbering are proposals, see below.
- Dashboard: custom From - To date range (charts, numbers, CSV export).
- Result messages float and disappear after 4 s; role, enable/disable, enquiry status and state switches change on click.
- Sign-in and reset: countdown after a wrong try with buttons off (the server refuses every try during the block), back / different account, compact centred card, new wording. The countdown survives reload and Back; every typed email is counted (DECISIONS #32 updated). Password boxes have a show button. Reset asks to confirm the password and now ENFORCES: 12+ characters, capital, small letter, number, symbol (server side too).
- Settings tested end to end and gaps fixed (business types, states, headlines; migration `20261217000000_business_types_and_home_text`).

Local only: 8 sample deliverables (`sample-deliv-1..8`, "illustrative sample", no real files).

Before deploy:

- `prisma migrate deploy` (also `20261216000000_performance_indexes`). The new migration OVERWRITES `home.headline`, `home.subline` and `home.badge` with the text the site shows today.

Open questions (Amit):

- Which reports are wanted? Invoice issuer, tax and numbering rules?
- On phones the table headings are hidden, so sorting is not available there. Needed?
- "No state is open for new companies right now. Please contact us." (shown when both states are off) needs approval.

## 2026-12-17 — pending fixes finished (PR #60, merged into `dev`)

- All items in the 2026-12-16 list below are fixed. New password lockout for admin and customer: 15 s, 1 min, 10 min, 1 h, 1 day (DECISIONS #32). Public prices cached 60 s (DECISIONS #55).
- Verified locally: typecheck, unit tests, lint (2 old warnings), production build, 21 Playwright e2e, payment failure (`MOCK_PAYMENT_MODE=fail`), lockout messages on both sites.
- Deploy note: apply migration `20261216000000_performance_indexes`.
- Known limit: Vercel caps uploads at about 4.5 MB although the app allows 10 MB (web) / 16 MB (admin).
- Foundation to review: new `packages/core/src/lockout.ts`, status changes, schema indexes.
- Added: admin can record the company EIN on the order page (stored on `Company.ein`, written to the activity log, shown in the customer profile).
- Done: registered agent add-on orders go straight to COMPLETED (DECISIONS #56).

## 2026-12-15 — AWS deployment prepared (branch `aws/lightsail-deploy`, NOT deployed, NOT committed upstream)

- Target agreed with the requester: ap-south-1, both apps on **Lightsail container services (Nano)**, Neon kept, Vercel Blob kept, Doppler for secrets, no hosted CI, deploys from a YubiKey sign-in on a scoped role. Budget USD 10–20/month. App Runner was the first choice but AWS closed it to new customers on 30 Apr 2026.
- Added: `Dockerfile`, `.dockerignore`, `deploy/aws/` (bootstrap CloudFormation, deploy script, Doppler start-up loader, runbook `deploy/aws/README.md`). `next.config.ts` builds standalone output only when `BUILD_STANDALONE=1` (Vercel is unchanged). `siteUrl` now honours `SITE_URL` outside Vercel.
- Tested locally: both apps run from the image layout against PostgreSQL, secrets loaded from a mock Doppler, about 150 MB RAM each. Not yet tested: a real Docker build, a real Lightsail deploy.
- Open: local storage is switched off only when `VERCEL_ENV=production`; on AWS the deploy script refuses it instead (the default OTP only warns, see 2026-12-16). A host-neutral production flag in the code would be cleaner (needs Amit's decision).
- Open: `docs/ARCHITECTURE.md` and `CLAUDE.md` still describe web on Vercel and admin on ECS; update them if Amit approves this plan.

## 2026-12-16 — end-to-end test findings (local, not yet fixed)

Passed: customer and admin OTP login, order flow with mock payment, admin order workflow, role access, 390/768px layout. "(run)" = reproduced, "(code)" = from reading only.

Fix first:

- [x] fixed (`fix/checkout-account-kyc`) (run) Parallel "Pay" creates several paid orders; registered agent add-on too (`apps/web/app/(marketing)/start/actions.ts`).
- [x] fixed (`fix/checkout-account-kyc`) (run) Account takeover: password account can be created for someone else's email; password stays valid after the owner signs in by code (`start/actions.ts`, `apps/web/auth.ts`).
- [x] fixed (`fix/checkout-account-kyc`) (run) After one KYC rejection the order can never reach review/filing (`packages/core/src/status.ts`).
- [x] fixed (`fix/pending-items`) (run) Uploads over 1 MB crash (`serverActions.bodySizeLimit` unset; Vercel also caps about 4.5 MB).
- [x] fixed (`fix/pending-items`) (run) Admin has no deliverable upload: `DeliverableUpload` is not rendered anywhere.
- [x] fixed (`fix/pending-items`) (run) OTP attempt limit, admin lockout and resend cooldown can be bypassed with parallel requests.
- [x] fixed (`fix/pending-items`) (code) KYC uploads can attach to the add-on order instead of the formation order (`portal-actions.ts`).

Next:

- [x] fixed (`fix/pending-items`) (run) No limit on customer password guesses; no per-IP limit on OTP or contact form.
- [x] fixed (`fix/pending-items`) (run) Member ownership can exceed 100%.
- [x] fixed (`fix/pending-items`) (code) Required KYC documents not enforced; EIN_RECEIVED unreachable for /start orders; KYC rejection changes status without history.
- [x] fixed (`fix/pending-items`) (code) `ALLOW_INDEXING` is not passed at Docker build, so the AWS site would stay blocked from search.
- [x] fixed (`fix/pending-items`) (code) `[timeline to confirm]` placeholders appear after switching service tabs; live board shows invented activity.
- [x] fixed (`fix/pending-items`) (code) Missing DB indexes; public pages query the database on every request.
- [x] fixed (`fix/pending-items`) (run) Hydration warning on admin tables (`table-labels.tsx`); `/login` has no password field.
- [x] fixed (`fix/pending-items`) (code) FAQ has no h1; service pages share one description; no favicon, canonical or not-found page.

Amit, 2026-12-16: leave both as they are for now: checkout charges only the plan price (no separate state fee), and the default OTP also works for admin password reset. Revisit before real customers.

Load (production build, this laptop): no errors up to 200 concurrent; home about 180 req/s, dashboard about 47 req/s (p95 4.7 s at 200).

## 2026-12-16 — default test OTP (branch `feat/default-otp`)

- Emailed codes are random 6-digit for customers and admins; `999963` is also accepted (DECISIONS #33). A failed code email no longer blocks sign-in while the default code is on.
- Before real customers: set `DEFAULT_OTP=off` or delete the default code in `packages/core/src/otp.ts`. This replaces the older `FIXED_TEST_OTP` notes below.
- Foundation to review: new `packages/core/src/otp.ts` export.

## Done in planning

- 2026-11-23 · Hero headline + sub-line written (see DECISIONS #22).

## Waiting on Amit / business (do not block on these — use placeholders/mocks)

- [ ] **AWS setup** — postponed. Later: IAM user/role for the project, region choice (ap-south-1 Mumbai vs us-east-1), move admin + DB + files + email + auth to AWS (Cognito user pool + admin pool, RDS, S3, SES, WAF, Secrets Manager).
- [ ] **Google login** — needs a Google Cloud OAuth client. Which company Google account owns it: to discuss later. Until then: email OTP only (keep the Google button behind a feature flag).
- [ ] **Payment gateway** — Razorpay or Stripe + test keys (Amit will share). Until then: MockPaymentProvider; build the real provider behind the same PaymentProvider interface when keys arrive.
- [ ] **Sender + support email** addresses and credentials (Amit will share). Until then: Resend test mode / console logging; FROM and REPLY-TO from env vars.
- [ ] **Final prices** for plans, add-ons, express service, consultations — team to confirm. Until then seed values marked PLACEHOLDER; final values entered in admin, no code change.
- [ ] **KYC document list** per service (operations). Until then seed: passport + address proof per owner; list editable in admin.
- [ ] **BOIR** — legal view pending; add-on exists but stays OFF (US-formed companies exempt since Mar 2025).
- [ ] **Calendly** account and event links (expert call, warehousing call). Until then: env vars with placeholder URLs; booking step shows "link not configured" in test.
- [ ] **Legal pages** content: Privacy Policy, Terms, Refund Policy (payment gateways require them).
- [ ] **Invoice entity** — which company issues receipts (India or US entity) and GST treatment.
- [ ] **Tracking** — Google Analytics / Search Console / Meta Pixel: which, and who has access.
- [ ] **Content** — final review/approval of the 12 service-page drafts and blog content; which old blog URLs to migrate (keep old URLs or 301).
- [ ] **Real testimonials / client logos** with permission (section hidden until provided).
- [ ] **Language** — English only? (assume yes)
- [x] **WhatsApp / phone** — decided 2026-12-18: no phone numbers, WhatsApp or contact email anywhere on the site. People contact us through the message form only (a chatbot replaces the customer messages later).
- [ ] **Custom domains** — staging/admin subdomains later; Vercel preview URLs for now.
- [ ] **Marketing visual sign-off** — site is now an exact port of the final design HTML (see WORK_MEMORY 2026-11-24). Amit to review; later move prices/states/copy into DB-driven admin content, replace `[bracket]` placeholders with confirmed copy, and re-generate via `tools/port-final-design`.

## Open questions raised by agents

(add here: date · agent · question)

- [ ] 2026-11-23 · Foundation agent · What labels should replace the placeholder business types in the seed? Confirm the admin-facing business-type list; seed currently contains only an inactive `PLACEHOLDER business type`.
- [ ] 2026-11-23 · Foundation agent · `.env.local` and a database connection are not present in this workspace. Before running the real seed, supply `DATABASE_URL`, `SEED_SUPER_ADMIN_EMAIL`, `SEED_SUPER_ADMIN_PASSWORD` (12+ characters), and `SEED_SUPER_ADMIN_TOTP_SECRET` (base32); configure `RESEND_API_KEY` and `AUTH_EMAIL_FROM` for live OTP delivery. Then run `pnpm db:push` and `pnpm db:seed`.

## Requests to Foundation (schema / shared types)

(add here: date · agent · request)

- 2026-11-25 · Admin orders agent · Add an explicit `detailsComplete` flag (or a `DETAILS_SUBMITTED` marker) on Order. Admin now treats details as complete when the order has a company with at least one member, so staff cannot send an order back for incomplete details unless a KYC document is rejected.
- 2026-11-25 · Admin orders agent · Add a `reason` column on Order status changes (or a StatusChange model). The rejection reason is stored in the AuditLog `after` JSON for now.
- 2026-11-25 · Admin orders agent · Decide how admin knows an EIN was bought. Admin uses the catalog item slug `ein` (`einOrdered` for the status machine).

- 2026-11-25 · admin settings/staff/activity/export · (1) `User.mfaSecret` is stored in clear text (needed to verify TOTP); production should encrypt it (KMS) or move MFA to Cognito. (2) No audit `before` column is written by the shared `writeAudit` helper; settings changes store `{ before, after }` (changed fields only) inside the `after` column. Add a `before` argument to the helper when convenient. (3) Staff creation shows the authenticator secret and otpauth link as text; adding a QR image needs a `qrcode` dependency in apps/admin.

- 2026-11-24 · Admin leads/customers · `Note` requires an `orderId`, so notes on leads and customers cannot use it. They are stored as `AuditLog` rows (`LEAD_CONTACTED`, `CUSTOMER_NOTE`, note text in `after.note`). Request: make `Note.orderId` optional and add optional `userId` and `leadId`, then move these notes over.

## Done

(date · what · PR)

- 2026-11-23 · Phase 0 Foundation scaffold; build, test, lint, typecheck, format, Playwright smoke, Prisma validation, and client generation pass. Database seed awaits the required local connection/bootstrap values. · https://github.com/amitjurislpo/juris-consultants-usa/pull/1
- 2026-11-24 · Agent A public marketing site updated to the user-provided final design selections (Theme 11, Hero 12, Layout 20; globe, story route, take-off, document folder, blur-in headings, comet cursor, and lift-and-glow cards). Fixed mobile take-off positioning and removed an overlapping documents disclaimer. Responsive and reduced-motion scenes checked; build, lint, typecheck, and four route probes pass. Core's 15 Vitest tests pass; the aggregate test parser reports `parse-failed` for mixed package output, including packages with no tests. Final copy, prices, and legal text remain pending. · https://github.com/amitjurislpo/juris-consultants-usa/pull/5
- 2026-11-24 · Hero globe now follows the supplied HTML's detailed land/water mask, 18,000 desktop / 9,000 mobile dots, ten illustrative routes with animated aircraft, origin labels and markers, and split orbit ring with satellite; mobile uses fewer routes and reduced-motion remains static. Desktop and mobile visuals checked. Build, lint, typecheck, and route probes pass; aggregate test task exits 0 but its parser reports `parse-failed` with zero tests counted. · https://github.com/amitjurislpo/juris-consultants-usa/pull/5
- 2026-11-24 · Final design comparison reviewed for hero, story, plane, departures board, documents, and pricing on desktop and mobile. Fixed mobile story milestone state and header alignment; comparison runs without browser console errors. Web build, lint, typecheck, and formatting pass; the web package has no test files. · https://github.com/amitjurislpo/juris-consultants-usa/pull/5
- 2026-11-24 · Follow-up Theme 11 color pass: browser-computed styles match the final HTML for global glows/grid, hero background/title/body/CTA, story route and milestones, take-off scene, departures board, and documents background. Globe route markers and story accents now resolve to Theme 11 cyan; intentional gold flight-board details remain gold. Lint, typecheck, Prettier, and `git diff --check` pass. Localhost is responsive. Build was not rerun to avoid disturbing the active dev server's Next output; the PR's prior build passed. · https://github.com/amitjurislpo/juris-consultants-usa/pull/5
- 2026-11-24 · Latest visual follow-up: updated the hero headline/gradient/CTAs and reduced mobile menu-to-hero spacing; rebuilt the d6 document-folder animation with sequential cards and a 0–5 counter; completed the departures board with a live IST clock, five desktop columns, six illustrative rows, and its explanatory footer. Mobile and desktop checked in the browser. Web lint, typecheck, formatting, and whitespace checks pass; no web test files exist. Build not rerun to avoid disrupting the active localhost dev server. · https://github.com/amitjurislpo/juris-consultants-usa/pull/5
- In progress · Removed the preview notice and sticky "Formation fees to be confirmed" title; reduced desktop and mobile menu-to-hero spacing. Browser confirms a 20px gap; lint, typecheck, formatting, and whitespace checks pass. Changes are uncommitted and unpushed on `fix/web-marketing-final-design`; resume in Claude Code and commit/push only when requested. The detached localhost dev process on port 3000 has exited and will need restarting.

## 2026-11-24 — marketing flow update (web)

- Done: announce bar and header CTA buttons removed, menu aligned right, Log in / My account button, /login (email OTP) and /account pages, hero CTAs follow the flow PDF (start / manage / expert / global), /start?flow=... steps, pricing card-and-chips builder, globe no longer clipped, document cards hidden until scroll.
- `components/marketing/final/generated.ts` is now hand-maintained (no longer regenerated from the design HTML).
- Open: leads for people who leave before paying are not saved yet (needs Lead API + DB); Calendly link comes from env `CALENDLY_EXPERT_URL` (unset = placeholder message); login and /account need DATABASE_URL, AUTH_SECRET to be tested end to end; payment steps are still demo.

## 2026-11-24 — content fill (web)

- Stats set by owner: 500+ US companies, 7+ years, 4.5 Google rating (review count not given, so not shown).
- Terms, Privacy and Refund pages written as DRAFTS by Claude. Must be reviewed by a lawyer / CA before launch. Assumptions to confirm: India law and New Delhi courts, 2-business-day reply and 7-10 day refund time, 24h reschedule rule, cancel-before-work = full refund.
- Still open: state fees for 7 states, EIN timeline, Registered Agent / Compliance / Tax Filing prices, mailbox terms, warehousing details, client logos, testimonials, team names, office address, Calendly URL, payment provider, blog URL (plan: redirect /blog to the existing blog).

## 2026-11-24 — test-link defaults (TEAM MUST CONFIRM BEFORE LIVE)

- Timelines used: formation ~7 business days; EIN ~7-10 days after formation; IRS EIN letter 20-25 more days; warehousing ~7 business days.
- State filing fees used (approximate, confirm): DE $90, FL $125, NV $425 (articles + initial list + business licence), NY $200, CA $70, NM $50, WA $200; WY $103.75 and TX $310 unchanged. NY also has a newspaper publication cost and CA an $800 yearly franchise tax, not included.
- Blog: /blog redirects (temporary) to https://www.jurisconsultantsusa.com/blogs, override with NEXT_PUBLIC_BLOG_URL. If the new site later takes over that same domain, move the blog or the redirect will loop.
- Removed until real content exists: client logos and testimonials (home), team section (about), office address (contact).

## 2026-11-24 — login, architecture, memory

- Checkout now sends logged-out users to /login (Google or email code) and returns them to their order. /track-order and /account need login. Cannot be tested end to end locally (needs DATABASE_URL, AUTH_SECRET, AUTH_GOOGLE_ID/SECRET).
- Real order creation must check the session on the server. The pay button is still a demo.
- Waiting on owner: approval of docs/ARCHITECTURE.md, old-site sitemap (URL mapping), Google OAuth client, Calendly link, payment provider.
- Before go-live set ALLOW_INDEXING=true on the live website project.

## 2026-11-25 — localhost verification (web + admin)

- Web (3000): 18 routes return 200 with no console errors; old URLs (/contact, /legal/*) redirect; /signup shows login; customer email-OTP login and the 5-step order flow work. Fixed LegalDoc import paths after the folder rename.
- Admin (3001): fixed two crashes (`"use server"` file exporting a constant in login/actions.ts; missing `"use client"` in packages/ui Modal.tsx). Verified: login with password + TOTP (bad password/TOTP rejected), reauth for settings/staff/export, order status change, notes, KYC approve (unlocks "Ready for review"), activity log.
- Gaps: web "Pay (demo)" shows "Payment received" but creates no Order/Payment row (only a Lead); catalog prices are seeded as 0.00 while the site shows hard-coded prices; no admin Dockerfile yet; KYC file preview needs Vercel Blob token; one React hydration warning in admin order page.
- Local test setup: Docker Postgres `juris-pg` on 127.0.0.1:5440; `.env.local` in apps/web, apps/admin, packages/db (gitignored); admin@test.local / TestAdmin!2345 / TOTP secret JBSWY3DPEHPK3PXP. Port 5433 on this PC is taken by another Postgres.

## 2026-11-25 — admin email-OTP, 6-digit codes

- Done: admin login now password + emailed 6-digit code (no TOTP); admin forgot-password; reauth via emailed code; staff create/reset show a temporary password only; seed creates amit@ and ritz@ super admins (bcrypt). Customer + admin codes are 6 boxes, digits only, with a resend button (30 s). Google button is now always visible on the customer login (disabled until AUTH_GOOGLE_ID/SECRET are set).
- To deliver codes by real email set RESEND_API_KEY and AUTH_EMAIL_FROM in both apps (a verified sender domain is needed). Until then codes print in the dev server console.
- Cleanup later: `User.mfaSecret` column and `otplib` dependency are now unused (Foundation to drop). Starting passwords for amit@/ritz@ are temporary test values: change before real use.
- 2026-11-25 · Strict admin lockout (DECISIONS #32) and fixed test OTP 999963 (DECISIONS #33) added. New table `AdminLoginLock` (schema change made by admin agent at Amit's request; Foundation to review). Before go-live: unset FIXED_TEST_OTP, set RESEND_API_KEY + AUTH_EMAIL_FROM, change the temporary amit@/ritz@ passwords. Customer-side lockout is not escalating yet (only 5 tries per code).
- 2026-11-25 · Removed the "confirm it is you" re-authentication step (password + code again for settings/staff/export) at Amit's request. Sign-in itself needs password + emailed code; role checks still protect those pages. `requireRecentAuth` is now just `requireAdmin` (kept so callers did not change). Reconsider before production if stricter control is wanted.
- 2026-11-25 · Admin UI pass: all pages responsive (slide-in menu on tablet/phone, one filter/pager style, tables become labelled cards on phones); time zone dropdown + seconds on all dates (DECISIONS #34); account menu with avatar/photo and My details (DECISIONS #35). New column `User.timezone`. NOT done: the same photo/My-details option for customers on the website account page (`User.image` already exists, needs the customer dashboard).
- 2026-11-25 · Customer portal built at /account (DECISIONS #36-38). Done: profile + business details, My Orders (+ order page with progress), Documents (checklist from KYC requirements, uploads, team deliverables with signed download), Payments, logout confirmation, avatar pencil. NOT built: customer KYC file upload (needs the storage token and the upload UI), editing business/company details, paying a pending order from the portal. Customer dates are shown as plain dates (UTC); the time zone switcher is admin-only.
- 2026-11-25 · `packages/db` now has a baseline migration and `db:bootstrap` (DECISIONS #39). From now on schema changes need a migration (`db:migrate:dev`), not only `db push`. The local dev database was created with `db push`; to move it onto migrations run `prisma migrate resolve --applied 20261125000000_init`.
- Known dev-only noise: Next shows a React style-mixing warning on the marketing /about page (from the ported final design) and "Could not sign KYC file URL" on the KYC detail page until a Blob token exists.
- 2026-11-25 · Completed the items listed as "not built" for the portal (DECISIONS #40-41): customer KYC upload (+ admin preview/approve works end to end), company address/member editing with a lock after filing, "Pay now" for unpaid orders (mock provider), customer time zone. Tested end to end with Playwright; core has 4 new tests for the local storage adapter.
- Still open: (1) the website checkout still does not create Order/Payment rows (it only saves a lead), so real orders from the site do not exist yet; the portal and admin work on orders created in the database. Needs the order-creation step with DB prices. (2) Catalog prices in the database are 0.00 placeholders while the site shows fixed prices. (3) Email delivery (Resend) and Google login keys. (4) Company-name change requests and EIN entry stay admin-only by design.

## 2026-11-26 — checkout, catalog prices, enquiries

- Done: website checkout now creates a DRAFT order (+ company) from database prices and sends the customer to the order page to pay (DECISIONS #42, #43). Catalog and state fees seeded with the launch prices; the order pages read them from `/api/catalog`. Enquiries inbox in admin (#44). Time shown on the departures board is US Eastern.
- WAITING (decided by Amit 2026-11-26): payment provider (Stripe or Razorpay) is not chosen. Keep `MockPaymentProvider`; real webhook that marks orders paid comes after the choice.
- TOMORROW (2026-11-27): (1) email integration (Resend / SES, real delivery of OTPs, receipts, enquiry notices); (2) Google login client ID/secret; (3) admin Dockerfile and AWS deploy.
- Open questions: is "Total today" meant to include the first month of monthly add-ons (current behaviour)? Price of Registered agent (inactive for now). Static prices written in page text (home, pricing cards, service pages) are not read from the database yet; the compliance and tax prices still show "[Price]" in places.
- Before go-live (unchanged): remove FIXED_TEST_OTP, change the temporary admin passwords, distinct AUTH_SECRETs, drop `User.mfaSecret` / `otplib`.

## 2026-11-26 — admin dashboard (admin fork)

- Done: new admin shell (dashboard design kit in packages/ui/src/dashboard) and Dashboard at `/` with all widgets (revenue, paid orders, details pending, KYC, revenue chart, status donut, pipeline, needs attention, orders by state/service, States on/off switches, latest orders), 7/30/90 day range and Export CSV (`/export/dashboard`, super admin only). Orders list accepts `stale=3|7` (used by the "needs attention" buttons). New pages: States on/off, and "Coming soon" for Reports, Documents, Invoices, Email templates.
- To confirm with Gopal: STAFF currently does NOT see revenue widgets (Revenue KPI, Revenue by week, Amount column). The list is one constant `STAFF_HIDDEN_WIDGETS` in `apps/admin/src/lib/dashboard.ts`.
- "Assigned" column in Latest orders always shows "Unassigned": orders have no assigned-staff field yet (needs a schema change by Foundation).
- "Details pending over 3 days" / "waiting on state over 7 days" use the order's last-updated time, because status changes are not stored with their own dates.
- Local sample data: `pnpm --filter @bizz2us/db db:seed-sample-admin` (dev only, never in production). Local staff test user: sample-staff@example.com.

## 2026-11-27 — website polish (web)

- Removed the "1-minute quiz" section from the home page (it also held the LLC / C-Corp / S-Corp cards) and every link to it; FAQ and footer text no longer mention a quiz. `docs/SPEC.md` and `docs/DECISIONS.md` still describe the quiz: update them if the quiz is meant to be gone for good.
- Removed "India"-only wording from marketing copy ("from anywhere in the world"). Kept the company name "Juris Consultants India", the India phone line and the legal-page facts (governing law, team location).
- About page now has real sections (who we are, what we do, how we work) and a placeholder illustration at `apps/web/public/about/team.svg`; replace with a real team photo. Page text is in `components/marketing/final/generated.ts` (`about`).
- Desktop (>1000px) content is scaled to 90% via CSS `zoom` at the end of `public/final.css`; containers widened to keep side gaps. Mobile/tablet unchanged.
- Tightened the gap between the departures board and "What you receive".

## 2026-11-27 — FAQ flip cards (branch feat/faq-flip-cards)

- Done: every FAQ on the website now uses the shared `@bizz2us/ui/faq` component (Home, /faq, pricing, services, all 12 service pages). Old accordion markup/CSS and the old `faqs` list in `components/marketing/content.ts` are removed. Unit tests (`apps/web/content/faq/faq.test.ts`) and Playwright (`e2e/faq.spec.ts`: mouse and keyboard flip, one valid FAQPage JSON-LD per page, Show all) pass.
- Changes from the brief, on purpose: (1) no "Ask on WhatsApp" button (Amit's request); (2) cards about 40% smaller than the demo file, plus hover/flip animations; (3) the "[Draft: to confirm]" text is NOT shown on the site (rule: no bracket placeholders in the live UI); items needing wording sign-off carry `draft: true` in `content/faq/general.ts`; (4) answer-face links work, so the back face is a div with a "flip back" button instead of one big button.
- To confirm with Vansh: the new short lines (every item in `general.ts` is marked draft), the money-back guarantee wording (terms), and the two extra /faq questions. All service pages still share the same 6 questions; per-service content can be added as `content/faq/<service>.ts`.
- Not changed: the legacy demo templates inside `public/final-runtime.js` still contain old FAQ markup but are not rendered by the site.
- Dev-only: the portal "help" pages have no FAQ today, nothing to replace there.

## 2026-11-27 — breadcrumbs

- Done: breadcrumbs on all website pages (not Home), the customer portal and the admin panel (DECISIONS #46). Checked in the browser: website pages, portal pages incl. order details, phone view of the portal. The old static "Services / Start / …" line on service pages is removed.
- Not checked in the browser: the admin panel trail (the temporary admin password did not match and the strict lockout blocked more tries; the lock was cleared). The code is the same shared component and type-checks.
- Detail pages show a generic name ("Order details", "Customer details", "KYC details"), not the order number or customer name. Needs a server-side lookup if wanted.

## 2026-11-27 — pending list cleared (branch feat/pending-cleanup)

- Answers from Amit: "Total today" includes the first month of monthly add-ons (OK); BOIR stays OFF until the legal view; **business types: no list yet** (seed keeps the inactive placeholder, still open); **STAFF never sees revenue**, only SUPER_ADMIN does.
- Done: breadcrumbs show real names (Order #REF, customer name, KYC document) via `CrumbLabel`; admin panel trail checked in the browser (login with the owner's admin account works); order **assignment** (order page + dashboard column); `Order.detailsSubmittedAt` replaces the "has a member" guess; `OrderStatusChange` table (reason + date) and the "stale" counts/filter now use it; notes on leads and customers moved from AuditLog to `Note`; `before` column written by `writeAudit` (settings changes); `User.mfaSecret` and `otplib` removed; chart axis shows `$1,469`; story scene cards no longer cut off on phones; customer mobile dashboard checked; heading alignment scanned on all marketing pages at 1440 and 390 px (FAQ headings fixed); dead in-browser page templates removed from `public/final-runtime.js` (-28 KB); SPEC/DECISIONS no longer mention the quiz.
- Staff creation QR: not needed any more (no authenticator app; staff get a temporary password).
- Still open: business types list; known dev-only React hydration warning on admin list tables (`TableLabels` sets attributes before hydration ends; harmless in production, fix by labelling cells in the Table component); status history rows exist only for changes made after this release (older orders fall back to their last update time); payment provider, email, Google login, AWS (waiting on Amit).

## 2026-12-01 — client inputs, part 1 (branch feat/client-inputs, uncommitted)

Done (from "Juris USA Inputs.pdf"): "CA / CS experts" → "Certified professionals"; every "Talk to an
Expert" CTA, the paid expert call page/service and the `EXPERT` checkout flow removed
(`/services/talk-to-an-expert` → 308 to `/services`); 500+ → 100+; sticky bar now "LLC from $249"
only; business-day counter removed from the journey animation and the plane replaced by a cargo
container; bank account assistance is no longer sold with a formation or from pricing. It unlocks in
the dashboard once a FORMATION order reaches APPROVED_BY_STATE / EIN_RECEIVED / COMPLETED (checked
again in `/api/checkout`); the bank service page stays for SEO with "Available after formation".

Left / open questions:

- Prices on hold (Amit has no figures yet): plan prices (≤ USD 299 target), whether $249 includes
  the state fee, "EIN included in $249". Bank/card logos: not now.
- The `expert-call` catalog row ($49) is kept: the Global (warehousing) consultation is priced from it.
- Should bank help also unlock for customers whose company was formed elsewhere (Manage flow)? Now: no.
- "~7 business days" still shows in the hero, service cards, pricing and FAQ; only the bar and the
  counter were changed. Remove everywhere?
- The large plane "flying" scene and the "Departures" flight board still use the airline theme.
- Refund/Terms pages still mention expert consultations (legal text, not changed).
- Still to build: LegalZoom-style plan feature table; Wolters Kluwer-style entity comparison chart.

## 2026-12-01 — journey section (same branch, uncommitted)

Done: home journey section rebuilt from the approved design (container, constellation, skyline,
day counter, mobile step list, reduced motion, IntersectionObserver pause). Old plane story code,
canvas background and its CSS removed from `final-runtime.js` / `final.css`. Desktop compensates for
the site-wide 90% zoom so the pinned stage fills the screen. Playwright: `e2e/journey.spec.ts`.

Still showing an airline look (not changed, Amit to decide): the "Take-off" section (big plane,
runway, "Now flying in the US") and the "Departures" live board (FLIGHT column, CHECK-IN / BOARDING /
IN FLIGHT statuses), both on the home page.

- Amit 2026-12-01: the US destination (USA label, "ready" text, skyline, last star, route end) sits
  20% of the drawing height lower than in the design file (`DEST_SHIFT` in geometry.ts). The
  "EIN from the IRS" card now sits above its star so it does not cover the skyline.
- The "US bank account" card sits just under the lowered skyline (it was at the top, far from its star).

## 2026-12-03 · Hero visual "Bridge from the world to the US" (branch `feat/hero-bridge`, PR into `dev`)

Done: globe canvas replaced by `components/marketing/hero/*`; globe code removed from `final-runtime.js` and `final.css`; DECISIONS #51.
Left: Amit review and merge. After the design file, Amit asked for: larger drawing, 5 buildings that glow in random order, ringed worldwide dots, message above the bridge (typed in `hero/markup.ts`).

Open questions:

- In the approved design the five chips are 50 units apart but about 100-170 wide, so they overlap on the bridge. Kept as designed; confirm.
- Business types are a typed constant (`hero/business-types.ts`), not yet editable in admin.
- Other plane visuals remain: Home `#fly` take-off section and departures board; unused design-gallery code in `final-runtime.js`.

## 2026-12-07 · New Pricing + "Start my business" onboarding + checkout (branch `feat/pricing-onboarding-checkout`, NOT committed)

Built from `docs/design/final/pricing-onboarding/Bizz2US_Pricing_Onboarding_Checkout_Prototype.html` (decisions #52–#54).

**Done:** `/pricing` (new page), `/start` (6 steps, URL `?step=`, browser Back works, live certificate, confetti/toast, focus to heading, reduced motion = no confetti/animation), `/start/checkout` (USD/INR display, card/Amazon Pay/Cash App Pay via MockPaymentProvider, promo message, server-side summary), `/start/success` (receipt, registered agent add-on or "included"), `/api/auth/verify-email`, dashboard "Action needed" card, admin flags + filing gate, migration `20261207000000_onboarding_drafts` (`OnboardingDraft`, `Company.industry`, `Company.nameEnding`), `@bizz2us/core/client` (browser-safe entry), funnel events (`window.dataLayer` + `juris:funnel` DOM event). Tests: core unit tests for every total and password/name rules; Playwright `e2e/start-flow.spec.ts` (3 flows, pass).

**Waiting (owners in brackets):**

- Final prices and the plan name "Juris One" [Vansh / management]. Then set `PRICING_DRAFT=false`.
- Non-US single-member LLC tax filing price (shows "Price to confirm") [Vansh].
- Is the state filing fee added to the second payment with the registered agent? (not charged anywhere in the new flow today) [Ritu / Vansh].
- Old pricing had 9 states; onboarding offers 3 options (Delaware LLC, Wyoming LLC, Delaware C-Corp) [Vansh].
- INR rate (`INR_DISPLAY_RATE`, default 84.50, display only) and whether to charge in INR [Gopal].
- Stripe account and live payment methods (Card, Amazon Pay, Cash App Pay map to the Stripe Payment Element; Juris One monthly needs a real subscription; "Save payment preferences" and "Use another method" do nothing until then) [Gopal].
- Google OAuth credentials (`AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`; button hidden until set) [Amit].
- Email sender domain (verify-email and payment emails log to the console in dev) [Gopal].

**Old prices replaced (same branch, Amit asked):** sticky bar now "Start from $99" (read from `PRICING_CATALOG`, links to `/start?plan=start`); home hero tick "Start from $99"; home pricing section (old Premium $849 / Starter $249 / Global $49 picker with 9-state fees) replaced by a two-card Start / Juris One section linking to `/pricing`; FAQ "EIN … $80 add-on" → EIN setup and bank account help included in Start and Juris One; LLC service page "EIN is a separate step ($80)" → included; registered agent service page → "Included in Juris One. With Start: $299 a year per state". Home and service page HTML in `generated.ts` now uses `{{price:key}}` tokens that `FinalPage` fills from `pricing.catalog.ts` (`fillPriceTokens`; unknown key throws), so the catalog is the one place to change a price. Warehousing consultation set to $99 (Amit, 2026-12-07; `PRICING_CATALOG.warehousing`). Also by Amit the same day: Accounting $199/mo ($1,990/yr, 10 × monthly as before), Mailroom Basic $49/mo ($441/yr, 25% off as before), Tax Filing C-Corp/multi-member $1,699; the "required" notes on the Pricing page got our own quiet style (small cyan info icon on a soft cyan box, no "Required" word, instead of the orange dot). Open: Mailroom Premium is still $50/mo, only $1 above Basic [Vansh / Amit].

**Later (Amit, 2026-12-07):** move these prices from `pricing.catalog.ts` into a database table that admins can edit any time (CLAUDE.md rule). Config file is accepted for now. [Foundation]

**Open questions:** Mailbox ($25/mo), office address ($200/mo) and bookkeeping ($200/mo) old prices remain only in the unused prototype data in `public/final-runtime.js` and the old, no longer rendered `FINAL_PAGES.pricing`. Sign-up has no rate limit yet. The stale `e2e/foundation.spec.ts` (expects a home heading that no longer exists) fails; it was already failing before this work.

## 2026-12-08 — Home hero photo + pricing polish (uncommitted)

**Done**

- Home hero now uses the real Brooklyn Bridge night photo. See WORK_MEMORY 2026-12-08.
- Pricing page:
  - "Pay once" is highlighted as Best value (Save $389).
  - The heading is centred, with a gradient on "start and run".
  - Plan cards are compact: max 1060px wide and about 605px tall at desktop.
  - Add-on icons sit beside their text.
  - New motion: entrance, hover lift and shine, a travelling glow border on Juris One, and a price pop when billing switches. All of it is off with reduced motion.

**Open**

- Hero photo licence: resolved 2026-12-08 by the AI-generated Gemini photo (v6, branch feat/hero-gemini-photo). Open instead: regenerate it in 4K from a paid Gemini account before launch (same composition = jpg swap only).
- Commit plan: the hero should go to its own branch `feat/hero-real-photo`. The pricing work shares `generated.ts` and `Shell.tsx`, so decide the order. The options are to commit pricing first, or to split by hand.
- `e2e/foundation.spec.ts` is stale: it looks for a "Juris Consultants USA" heading that the home page has not had since the design port. It needs updating.
- 2026-12-08 (later), Amit's round 2:
  - Hero: photo credit removed, water ripple 20% stronger (scale 6, dx 168, dy 7.2), less gap under the header on desktop.
  - Pricing: heading and cards left-aligned on the header's line, plan buttons turn into the brand gradient on hover.
  - "Draft prices" text removed everywhere (`PRICING_DRAFT = false`; home pricing note deleted).
- 2026-12-08, round 3 (hero):
  - "LIVE World → USA" moved right of the One WTC spire, with its own position below 1400px.
  - "Formed in ~7 business days" highlighted in cyan with a clock icon.
  - The "NEW YORK · USA" caption is now a glowing glass card.
  - Mouse parallax removed: Amit wants the photo still on hover. This differs from the reference HTML.

## 2026-12-08 — Home page business requirements v1 (branch `feat/home-br-v1`, NOT committed)

Source: "USA Company Formation Website – Home Page Business Requirements (v1)" (BR-01 to BR-07).

Done:

- BR-01/02: hero headline "Your USA Business. Built Beyond Borders." and the new tagline ("fulfilment" spelling, as on the rest of the site).
- BR-03: "Manage your business" button removed from the hero.
- BR-04 (home part): the warehousing link is removed from the hero.
- BR-05: hero points are "Formation plans from as low as {{price:start}}" and "Support for Indian businesses expanding to the USA". The "Formed in ~7 business days" hero tag is removed too (Amit).
- BR-06: "Pick your business" has 3 tabs (Import-Export dropped). Each card shows "Start plan from {{price:start}}". Old per-service prices are removed, and the links are real URLs (`/start`, `/services/...`) instead of `#/...`.
- Home meta title/description updated; the brand stays "Juris Consultants USA" until C6 is confirmed.
- FAQ "Can I start an order or log in?" no longer mentions "Manage your business".
- BR-07: new last section "Already have a US company? Bring it to one dashboard for compliance, bookkeeping and taxes." with the button "Onboard your own business" → `/start` (Amit chose option b). It sits after the Free guide (`#onboard`, `order:7` in the L7 layout).
- BR-04 (dashboard part): a "Selling products in the US?" card links to `/start?flow=global` on `/account/dashboard`, below the bank help card. Only customers with at least one order see it (Amit). Checked in the browser with the local test customer.
- "Pick your business" card layout confirmed by Amit.

Open:

- Onboarding has no "I already have a US company" step yet. Add it later, so the Onboard button leads somewhere that fits (Amit, option b).
- C1, C2, C5, C6 are still with Ritu ma'am (Start price/inclusions per card, "+ state fees", brand/meta).

## 2026-12-09 — Full test pass of the web app (same branch, NOT committed)

Checked: typecheck, lint, unit tests (core 39, web 36, admin 101), Playwright e2e 18/18, `next build` (web). Every public and portal page was checked at 320/375/414/768/1024/1440 px for cut-off content, plus JS errors and broken internal links. 22 click-through checks passed: menu, tabs, contact form, login/logout, dashboard, order detail, start flows.

Fixed:

- Footer: on phones the right column was cut off at the screen edge. The long email made the grid too wide; `html,body{overflow-x:clip}` hid it instead of scrolling. It is now one column under 640px, two columns up to 1000px.
- Contacts page at 320px: the header/form block was wider than the screen. `.hero-grid` and similar grids now use `minmax(0,1fr)`.
- Onboard button is full width on phones.
- Marketing body classes (`dm L20 L7 …`) moved from an inline `<script>` in `FinalShell` to `<body className>` in the root layout. Before, a client-side navigation from the portal to a marketing page (e.g. dashboard → `/start?flow=global`) skipped the script. The page then showed the design tool's dashed outlines, and React logged "Encountered a script tag…". Only `final.css` uses these classes.
- `e2e/foundation.spec.ts` was stale (old scaffold heading). It now checks the new hero, the 3 business cards and the Onboard section.

Open:

- Admin panel pages behind login are not tested yet: they need the admin test password from Amit. The admin login and forgot-password pages pass, and the protected routes redirect to login.
- ~~Two prices disagree for the warehousing consultation~~ — done 2026-12-09: $99, see below.
- Local setup: Docker Desktop must be running (Postgres on port 5440), or `/start`, login and the portal fail with a server error.

## 2026-12-09 — All prices in the database (same branch, NOT committed)

Amit decided:

- The warehousing consultation and the expert call are both $99. $49 is not used for a consultation anywhere on the website.
- All prices live in the database (`CatalogItem`), editable in admin Settings.
- The old price rows are deleted, not made inactive.
- EIN $80, bank account help $100 and office address $200 stay for now.

Done:

- Migration `20261209000000_prices_in_database`:
  - adds `CatalogItem.listPriceUsd` (the struck-through "was" price)
  - makes `OrderItem.catalogItemId` optional (`ON DELETE SET NULL`), so old orders keep their name and price snapshot
  - deletes `starter-llc`, `premium-c-corp`, `warehousing`, `virtual-mailbox`, `bookkeeping` and `boir`
  - inserts the current prices: Start, Juris One (once and monthly), registered agent, Mailroom Basic/Premium (monthly and yearly), Accounting (monthly and yearly), C-Corp tax, warehousing consultation and expert call
  - the seed uses the same list
- `packages/core/src/pricing.catalog.ts` no longer holds prices. `buildPricingCatalog(rows)` turns database rows into the catalog and works out discounts and yearly totals. It throws `MissingPriceError` if a required row is missing.
- The web app reads prices on every request through `apps/web/src/lib/pricing-server.ts`, so an admin change shows at once. This was tested by changing two prices in the database and reloading.
- Admin Settings has a "List price (USD)" field. It refuses to deactivate a price the website needs.
- The existing-company page (`/start?flow=manage`) now offers EIN, Mailroom Basic/Premium, Accounting, C-Corp tax and the office address. Bank account help is offered only after formation with us. Yearly items show "/year".
- The Global plan (`/start?flow=global`) charges the warehousing consultation ($99).
- `/api/checkout` accepts only MANAGE and GLOBAL. New companies are ordered through `/start` onboarding.
- Old prototype prices were removed from `public/final-runtime.js`, and the unused `pricing` markup was removed from `generated.ts`.
- The sample seed scripts use the new slugs.

Tested: typecheck, lint, unit tests (core 86, web 36, admin 102), e2e 18/18, flow checks 0 failures, `next build`, no cut-off content at 6 widths. Test orders on the local database (customer2) were correct: Mailroom Basic + C-Corp tax = $1,748, and Global = $99.

Check with Amit:

- ~~Mailroom prices~~ — done 2026-12-09, see "Mailroom prices" below.

Notes:

- Vercel/Neon needs `prisma migrate deploy` before this code goes live, or the website shows an error (missing prices).
- Every marketing page now reads the database on each request. Locally the database must be up. On Vercel this adds one small query per page.

## 2026-12-09 — Home: "Ready to launch" removed, Onboard card redesigned (same branch, NOT committed)

- Amit: the "Ready to launch your US company?" banner (`#final`) is removed from the home page. The hero button and the sticky "Start from $99" bar still lead to `/start`.
- The "Already have a US company?" card (`#onboard`, still the last section) is redesigned:
  - gradient border and a soft blue glow
  - a building icon
  - a "For existing US companies" label
  - three points: Compliance, Bookkeeping, Taxes
  - a primary button "Onboard your own business →"
    The text is unchanged (BR-07).
- Checked at desktop, tablet and phone widths. e2e foundation tests pass, flow checks have 0 failures, and no page has cut-off content.

## 2026-12-09 — Mailroom prices (NOT committed)

- Amit set Mailroom Basic to $29 a month and Premium to $49 a month.
- Yearly keeps 25% off 12 months (Amit chose this): Basic $261, Premium $441.
- New migration `20261209010000_mailroom_prices` updates the four rows. The seed and the core test fixture use the same prices.
- The Juris One "Save up to" line is now $2,041 a year ($441 + $299 + $1,990 + $1,699 − $2,388).
- Checked on `/pricing`: Basic $29 with $261 annually, 25% off; Premium $49 with $441 annually, 25% off. The order API returns the new prices.

## 2026-12-09 — Registered agent price (NOT committed)

- Amit set the registered agent to $289 per state per year (was $299).
- New migration `20261209020000_registered_agent_price`. The seed, the core test fixture and `e2e/start-flow.spec.ts` ("Pay $289") are updated.
- The Juris One "Save up to" line is now $2,031 a year ($441 + $289 + $1,990 + $1,699 − $2,388).
- Checked: `/pricing`, the home page and `/services/registered-agent` show $289, and $299 appears nowhere. Core tests 86/86 and the start-flow e2e 3/3 pass.

## 2026-12-09 — Vercel outage after PR #39/#40, price fallback (branch `fix/price-fallback`)

- Production (juris-consultants-usa.vercel.app) showed "This page couldn't load" on every page. The likely cause: Neon has not run the new migrations, so the price query fails (missing `listPriceUsd` column and missing rows). The Vercel build does not run migrations.
- Fix to keep the site up (Amit: "abhi ke liye avoid karo, website live honi chahiye"):
  - `apps/web/src/lib/pricing-server.ts`: if the database cannot give a price, the website uses `FALLBACK_ROWS` (the approved prices) and logs `[pricing] … Run prisma migrate deploy`.
  - `apps/web/src/lib/catalog.ts` reads only the columns it needs.
- Tested against a copy of the database without the new column and price rows. All pages return 200 with the right prices and no JS errors.
- Still open: run `prisma migrate deploy` on Neon. If it fails with P3005 (the schema was created with `db push`), baseline the older migrations first. Until then:
  - prices edited in admin do not reach the website
  - existing-company and Global orders cannot be placed
  - admin pages that read the catalog may fail
    Remove `FALLBACK_ROWS` once every environment is migrated.

## 2026-12-11 — About Us / state options / sign-up BR v1 (branch `feat/about-br-states-signup`, uncommitted)

**Done**

- About Us: new hero + intro, Who We Are, What Makes Us Different, Our Approach, new SEO title/description (BR-01 to BR-05).
- Held back until confirmed (flags in `apps/web/app/(marketing)/about/confirmed.ts`, all `false`): C1 New York paragraph, C2 in-house paragraph, C4 closing button.
- Login: "Don't have an account? Sign up"; new `/signup` page (same OTP + Google flow, `next` kept); old `/signup` → `/login` rewrite removed (BR-09).
- Wyoming C-Corp added as the 4th option (`WY-CCORP`) (BR-06).
- About Us layout: Title Case headings, full-width intro, home flip stat cards (3), animated icon cards for What We Do / How We Work (`about.css`).

**Not done yet**

- BR-07 "Choose another state" dropdown: waiting for the file "US Company Formation by State (1).xlsx" (Amit said to leave it for now).
- BR-08 state filing fee line at checkout: checkout does not charge a state fee today. Needs decisions (see Open questions).

**Open questions**

- Is the state fee different for LLC vs C-Corp (C3)? Today `StateFee` is one row per state.
- Same Start plan price for every state? Does the fee also apply to Juris One?
- C1, C2 (Ritu ma'am), C4 (Marketing) still open. Texas as a presence office: not touched.

## 2026-12-11 — Rebrand to Bizz2US (branch `feat/rebrand-biz2us`, uncommitted)

**Done:** all visible "Juris Consultants USA / India", "JC" and "Juris One" text in apps, packages and e2e is now "Bizz2US" / "Bizz2US One" (header wordmark "Bizz2" + accent "US"). Migration `20261211000000_rename_to_bizz2us` renames existing CatalogItem names in the database.

**Kept on purpose:** email `contact@jurisconsultantsusa.com` (Amit will give the new one), `docs/`. (Plan slugs, cookie names and the funnel event were already renamed to `bizz2us`.)

**Still to do:** new logo (Amit will provide; `apps/web/public/logo-mark.png` and the "B2" placeholders in BuildPanel / dashboard shell are temporary); new domain bizz2us.com (URLs, metadata base, email sender); new contact emails; copy to confirm: A1 intro now says "the experience of our core team", stats label "of experience in corporate & secretarial work", footer "by the Bizz2US team".

## 2026-12-17 — Admin Settings checked end to end and wired to the website (branch `feat/admin-tables`, uncommitted)

**Fixed:** switched-off states are no longer offered or charged in Start my business; business types and the home badge / headline / sub-line now come from the database (data-only migration `20261217000000_business_types_and_home_text`, run `prisma migrate deploy`); service-page state list follows admin; rejected settings forms keep what was typed; seeded KYC rows (`PASSPORT`) can be edited again; "Add" no longer overwrites an existing setting; list price / zero price checks; unchanged saves are not logged. The admin screens say which fields the website does not use.

**Open questions (Amit)**

- State fee amount and "Premium available": not shown or charged anywhere. Keep, remove, or add to checkout?
- Intake questions (warehousing): no page asks them. Should the Global flow collect them?
- KYC "Order" / "Service" documents: nobody asks for them. When should they be required?
- `expert-call` price, `boir.enabled`, catalog description / warnings / mandatory: no place on the website.
- Start my business offers Delaware and Wyoming only; marketing text ("9 US states", "Delaware or Wyoming") is typed in the pages and does not follow States on/off.

- 2026-12-19 · Naming: workspace packages renamed `@juris/*` to `@bizz2us/*`; CLAUDE.md, KICKOFF_PROMPTS and docs now say Bizz2US (design files in `docs/design` and `references` are renamed `Bizz2US_*` and their HTML text says Bizz2US; "Juris Consultants India", the legal company name, is left in them; the two PDFs cannot be edited, only renamed). Phone numbers, WhatsApp copy and the WhatsApp build variable are removed. Still open: rename the local folder `juris-consultant-usa` (needs the editor closed; `tools/port-final-design` has paths to it).
