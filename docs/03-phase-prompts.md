# Passion Scribbles: phase-by-phase build prompts

Written 6 Nov 2026. Use these after `docs/02-master-prompt.md` has been given to the AI tool once.

## How to use this file (for the human)

1. Do the phases **in order**. Each one builds on the last. Don't start a phase until the previous one's "Done when" checks all pass.
2. For each phase: start a fresh AI session (or clear the chat), then paste the **standard opening** below followed by that phase's block.
3. The AI should reply with a plan first. Read it. Say "go" only when it makes sense. In red-zone phases (marked 🔴) read every line of every diff.
4. Inside a phase, work in **small steps**: one step → checks pass → you read the diff → commit. A phase is usually 5–15 commits, not one.
5. When the phase is done, the AI updates `PROGRESS.md` and `DECISIONS.md` and makes the final commit for the phase. You merge.
6. Anything that costs money, creates an account or sends a real message is done **by you**, not the AI. The phase says when.

Rough effort, for one developer working with an AI tool part-time: phases 0–3 about 3–4 weeks, 4–8 (including 6b, customer accounts) about 5–7 weeks, 9–10 about 3 weeks. The championship and LMS are separate projects.

### Standard opening (paste before every phase)

```
We're building passionscribbles.com. Before anything else, read AGENTS.md, PROGRESS.md and
DECISIONS.md, then the sections of docs/02-master-prompt.md listed under "Read first" below.

Work the AGENTS.md way: think first, simplest thing that works, touch only what this phase
needs, small diffs, checks before claiming anything works. Start by replying with:
1) what you understand the goal to be, 2) a numbered list of small steps, each with its own
check, 3) anything unclear or risky. Then wait for my "go". After each step: run the checks,
show me the diff summary, and commit only when they pass and I say so.

This phase:
```

---

## Phase 0: Setup

**Goal:** an empty, safe, working project on your computer and in a private GitHub repo, with the rules files in place. No features yet.

**You do first (costs/accounts, not the AI):**
- Create a private GitHub repo. Turn on secret scanning, push protection and Dependabot alerts.
- Create the Supabase project in the **Mumbai** region (start on the free plan for building; move to Pro before launch, ~₹2,200/month).
- Create the Vercel project (Pro is needed before launch for a commercial site, ~₹1,800/month; you can build on a preview first).
- Create the Sentry project (free tier).
- Install Node.js LTS and pnpm.

**Read first:** `docs/01-tech-stack-and-security.md` (whole file), `docs/02` sections 0, 5, 18.

**Build:**
- Create the app with Payload's official Next.js starter (`create-payload-app`), Postgres adapter, TypeScript.
- The planning folder is the repo: `AGENTS.md`, `CLAUDE.md`, `PROGRESS.md`, `DECISIONS.md`, `docs/` and `HANDOFF.md` sit at its root. `assets/reference/` stays out of git (it holds a child's photo and name without a consent record).
- `.env.example` with every variable name and a one-line comment each (no values). `.env.local` in `.gitignore`.
- Scripts: `dev`, `build`, `typecheck`, `lint`, `test` (Vitest), `test:e2e` (Playwright), `check` (typecheck + lint + test).
- GitHub Actions: run `check` on every push and pull request.
- Add Tailwind CSS and shadcn/ui as the starter allows.
- Set Vercel functions region to Mumbai (`bom1`).

**Don't:**
- Don't build any pages or collections beyond what the starter creates.
- Don't add packages beyond the starter, Tailwind, shadcn/ui, Vitest and Playwright. Each extra one needs the package check.
- Don't put any key in code or in `NEXT_PUBLIC_` variables.

**Done when:**
- [ ] `pnpm check` passes locally and in GitHub Actions.
- [ ] `pnpm dev` opens the site and `/admin` shows Payload's "create first user" screen, connected to the Supabase Mumbai database.
- [ ] `git log` shows no `.env` file ever committed; GitHub secret scanning is on.
- [ ] A Vercel preview deploy builds.

**Then:** update `PROGRESS.md` (phase 0 done, what's next), record the Node/Payload/Next.js versions in `DECISIONS.md`, commit.

---

## Phase 1: Walking skeleton

**Goal:** the thinnest possible path from database to deployed page, so every later phase plugs into something that already works end to end.

**Read first:** `docs/02` sections 2, 3, 5, 6 (Products only), 13 (roles table), 18.

**Build:**
- A `Users` collection with the three roles (owner, editor, fulfilment), and one Owner account created by you.
- A minimal `Products` collection (title, slug, one variant with an INR price in paise and `confirmed`).
- A home page and `/shop/[slug]` that read from Payload on the server and show the product and price.
- A stub `POST /api/checkout` that takes a variant ID and returns the price **looked up on the server** (no payment yet), validated with zod, with a unit test.
- Baseline security headers (HSTS, Referrer-Policy, `frame-ancestors 'none'`, Permissions-Policy; CSP in report-only mode for now).
- Sentry wired up with personal data scrubbing on.
- A `/api/health` route for the uptime monitor.
- Deployed to a Vercel preview with the Supabase connection.

**Don't:**
- No design work, no translations, no real payment, no 3D.
- Don't write any custom login code. Payload's admin login is the only login.

**Done when:**
- [ ] You add a product in `/admin`, and it appears on the preview URL.
- [ ] The checkout stub returns the database price even if the request includes a different price (test proves it).
- [ ] A test error shows in Sentry without personal data.
- [ ] `pnpm check` and one Playwright test (open home, open product) pass in CI.

**Then:** update `PROGRESS.md`, commit.

---

## Phase 2: Content model and admin

**Goal:** every collection and global from the master prompt exists, with the right access rules, so the founder can start entering real content while design work begins.

**Read first:** `docs/02` sections 6, 13, 14, 21.

**Build:**
- All collections and globals in section 6 except Customers and ChildProfiles (those come in phase 6b), with translated fields (Payload localization: `en`, `ta`, `hi`, default `en`, fallback on).
- Access rules per role (section 13) as Payload access functions, with a test per role per sensitive collection (Orders, ConsentRecords, PrivateFiles, Users, settings globals).
- The "no consent record, no testimonial" rule (validation hook) and "withdrawn consent unpublishes testimonials" (hook), both tested.
- AuditLog hook on prices, orders, roles, consent and settings changes.
- Money fields stored in paise/cents, shown in rupees/dollars in admin.
- The yellow "Confirm with Maimoon" badge for unconfirmed prices, and an Owner dashboard widget listing them.
- Admin labels in the founder's words (section 13).
- A seed script with the figures in section 21 (all `confirmed = false`), the three brands' landing content placeholders and two sample batches (clearly marked "SAMPLE").
- Redirects plugin installed (rules added in phase 10). SEO plugin installed.
- Private storage set up: Supabase public bucket for Media, private bucket for PrivateFiles (S3 adapter).
- Upload checks: type, size, re-encode, strip EXIF.

**Don't:**
- No public page design yet beyond what phase 1 made.
- Don't let the browser read the database or storage directly.
- Don't build checkout logic.

**Done when:**
- [ ] `pnpm payload migrate` creates the full schema on a fresh database; the seed runs.
- [ ] Access tests pass: an Editor can't read Orders or ConsentRecords; Fulfilment sees only paid orders with hard copies and can't change prices.
- [ ] A testimonial without consent fails to publish; withdrawing a consent unpublishes it (tests).
- [ ] A photo uploaded with GPS data comes out without it (test).
- [ ] The founder (or you, acting as Editor) can add a product, a course, a batch and a blog post in admin on a phone.

**Then:** update `PROGRESS.md`, write the role table and storage layout into `DECISIONS.md`, commit. **You:** send the founder the "Confirm with the founder" list from `docs/02` section 21.

---

## Phase 3: 2D design system and pages

**Goal:** the whole site looks finished in plain 2D, in three languages, on a cheap phone. The 3D layer comes later and sits on top.

**Read first:** `docs/02` sections 2, 3, 4 (shared feel and each brand, not the 3D details), 12, 15 (Lite tier), 16, 17.

**Build:**
- Design tokens per brand (colours, fonts, radii, spacing) in one place each; a brand theme wrapper used by brand sections.
- Fonts: English display + body, Noto Sans Tamil / Noto Serif Tamil, Noto Sans Devanagari; subset and self-hosted.
- Core components: header with brand switcher and language switch, footer with Lite-mode toggle, buttons, cards (product, course, batch, event, post, testimonial), price (with region currency), before/after slider (2D), WhatsApp button (number from SiteSettings), enquiry form (Turnstile), empty and error states.
- Every page in the sitemap (section 3) except cart/checkout/order (phase 4), filled from Payload.
- The **Lite versions** of the signature interactions: written letter with CSS stroke, swipeable sample-page gallery, two-question course finder with a list, finished kolam SVG.
- i18n routing: no prefix for English, `/ta`, `/hi`; message files for interface text; fallback note on untranslated pages; `hreflang` tags.
- Region switch ("Shopping from: India / Outside India") in the header, stored in a cookie (prices in USD show only once phase 7 adds them; until then International shows "Prices coming soon").

**Don't:**
- No WebGL, three.js or GSAP yet.
- Don't copy the reference demos or any other brand's layout.
- Don't hard-code colours, prices, phone numbers or text in components.

**Done when:**
- [ ] Every page in the sitemap (except checkout ones) renders with seeded content in English, and in Tamil and Hindi where translations exist (fallback note elsewhere).
- [ ] Tamil and Hindi render correctly on a real Android phone and iOS Safari (screenshots in the PR).
- [ ] Lighthouse mobile on home, a product, a course and Modern Kannamma: Performance ≥ 90, Accessibility ≥ 95.
- [ ] Keyboard-only walk-through of home → product → course works with visible focus.
- [ ] Contrast checked for all three palettes (gold used only where it passes).

**Then:** update `PROGRESS.md`, record font choices and licences in `DECISIONS.md`, commit. **You:** show the founder the preview link and collect feedback before phase 4.

---

## Phase 4: Shop and Razorpay 🔴

**Goal:** a buyer in India can buy a hard-copy workbook and pay with Razorpay (test mode), and the founder can post it.

**You do first:** get the Razorpay **test** key ID, key secret and webhook secret from her Razorpay dashboard (test mode) and put them in `.env.local` and Vercel preview settings. Set the test webhook URL to the preview's `/api/webhooks/razorpay`.

**Read first:** `docs/01` section "Security plan" 1; `docs/02` sections 6 (Orders, PaymentEvents), 7, 9 (India part), 10 (Razorpay + Shared rules), 13 (Fulfilment), 18, 19.

**Build (in this order, one commit each):**
1. Order state machine as one small server module with tests for every allowed and forbidden transition.
2. Price and shipping calculation on the server (India zone) with tests.
3. Cart (cookie-based, only IDs and quantities) and the cart page.
4. Checkout page and `POST /api/checkout`: zod, Turnstile, recompute, create `pending` order, create Razorpay order.
5. Razorpay Checkout in the browser; `POST /api/payments/razorpay/verify` (signature check, tests with known test vectors).
6. `POST /api/webhooks/razorpay`: raw-body signature check, event-ID de-duplication, amount/currency match, `pending → paid`, shared fulfilment function (tests: valid, bad signature, repeat event, wrong amount).
7. Reconciliation cron (Vercel Cron, every 15 minutes) for pending orders older than 10 minutes.
8. Order page `/order/[token]` (token hashed in the database, `noindex`, `no-referrer`) with polling while confirming; `/orders/find`.
9. Emails: order received, payment confirmed, shipped.
10. Admin "Orders to post" view, "Mark shipped" (courier + tracking) and "Mark delivered" actions, packing slip.

**Don't:**
- Don't trust any amount from the browser.
- Don't mark an order paid from the verify route; only the webhook or reconciliation does that.
- Don't log full webhook bodies with personal data; log event ID, type, order number.
- Don't use live keys. Don't add a refund button.

**Done when:**
- [ ] Playwright: buy a hard copy end to end in Razorpay test mode; the order ends `paid` after the webhook.
- [ ] Tampering with the price in the request changes nothing (test).
- [ ] Replaying the same webhook doesn't send a second email or change anything (test).
- [ ] With the webhook disabled, reconciliation marks the order `paid` within 15 minutes (manual check, written in PROGRESS.md).
- [ ] A failed test payment ends `failed`.
- [ ] Fulfilment role marks it shipped; the buyer gets the tracking email.
- [ ] You have read every line of the payment diffs.

**Then:** update `PROGRESS.md`, record the order states and webhook events handled in `DECISIONS.md`, commit.

---

## Phase 5: PDF workbooks 🔴

**Goal:** a buyer can buy a PDF and download a personal, watermarked copy through short-lived links.

**Read first:** `docs/01` section "Security plan" 2; `docs/02` sections 6 (Downloads, PrivateFiles), 11, 19.

**Build:**
- Choose the PDF library under the package rule (check `pdf-lib` and maintained alternatives); record the choice.
- Watermark function: footer on every page (name, email, order number, "Not for sharing") + metadata; saved to the private bucket under the order. Unit test on a small sample PDF.
- Run it from the shared fulfilment function on `pending → paid`. Measure the time on the largest real workbook (~92 pages); if it's close to the function limit, move it to a background step and email when ready.
- `POST /api/downloads/[id]` issues a signed link valid 15 minutes (setting), counts downloads, refuses past `maxDownloads`; rate-limited.
- Order page download buttons; "PDF ready" email (links to the order page, never attaches the file).
- Owner action: reset download count.

**Don't:**
- Never expose the original PDF or a permanent URL.
- Don't put the buyer's details in the file name or URL.

**Done when:**
- [ ] Buy a PDF in test mode: the file shows the buyer's details on every page and in metadata.
- [ ] A link older than 15 minutes fails; the download after `maxDownloads` is refused (tests).
- [ ] The original file's storage path returns "access denied" when opened directly.
- [ ] Watermarking the largest workbook completes reliably (time recorded in PROGRESS.md).

**Then:** update `PROGRESS.md`, record the PDF library and timing in `DECISIONS.md`, commit.

---

## Phase 6: Courses, batches and the workbook bundle 🔴

**Goal:** a parent picks a batch, sees seats left, enrols with the mandatory workbook, pays, and gets the batch details; later months are paid by link.

**Read first:** `docs/02` sections 6 (Courses, Batches, Enrolments, InstalmentRequests), 8, 10 (Shared rules), 19, 21 (questions 1, 2, 6, 8, 11, 12, 13).

**Build:**
- Course page batch picker: days, IST time (and local time abroad), mode, start date, seats left, Full/waitlist.
- Enrolment checkout: course fee (month 1 or full if allowed) + required workbook variant (locked in the cart) + shipping if hard copy; student details form (minimum fields).
- Seat hold in one transaction with a row lock on the batch; hold expiry setting; test with two parallel requests for the last seat.
- On `paid`: enrolment `confirmed`, workbook fulfilled (PDF or "to post"), confirmation email with batch details and private meeting link.
- Payment arrives for a batch that filled meanwhile: `waitlisted`, Owner alert, parent email.
- Waitlist sign-up and "spot opened" email (Owner triggers it from admin).
- InstalmentRequests: created for each later month; email 5 days and 1 day before due; paying creates an order and bumps `monthsPaid`.
- Admin: batch roster (students, payment status, months paid), export for the founder (Owner only).
- Enquiry-only and waitlist course types show the right action instead of a price.

**Don't:**
- No automatic recurring debits. No public display of meeting links.
- Don't ask for more student data than section 8 lists.

**Done when:**
- [ ] Playwright: enrol in a batch with a hard-copy workbook; seats left drops by one after payment.
- [ ] The required workbook can't be removed from the enrolment cart (test).
- [ ] Two parallel attempts at the last seat: one wins, one gets "Full" (test).
- [ ] An expired hold frees the seat (test with a short hold time).
- [ ] An instalment email arrives in test and paying it updates the enrolment.
- [ ] Batch times show correctly for a visitor set to a US time zone.

**Then:** update `PROGRESS.md`, record the instalment approach in `DECISIONS.md`, commit.

---

## Phase 6b: Customer accounts 🔴

**Goal:** parents can create an optional account to see orders, re-download PDFs, pay fees due, save child profiles and addresses, and keep their cart across devices, while guest checkout keeps working exactly as before.

**Read first:** `docs/01` section "Security plan" 3 and 4; `docs/02` sections 3 (account pages), 6 (Customers, ChildProfiles, Orders, Enrolments, "Linking guest orders"), 7, 8, 11, 13 ("What a logged-in customer can reach"), 14, 18, 19, 20 (Accounts).

**Build (in this order, one commit each):**
1. `Customers` auth collection in Payload, separate from `Users`: email verification on, 5 failed logins → 10-minute lock, reset links that expire, HTTP-only Secure SameSite=Lax cookie. Confirm the admin panel accepts only `Users`. Turn Payload GraphQL off if nothing uses it.
2. Access rules for customers on every collection (section 13), **tests first**: customer A asking for customer B's orders, children, enrolments, downloads and instalments through the pages, the REST API and GraphQL (if on) gets nothing.
3. `ChildProfiles` collection (first name, age or grade; owned by a customer).
4. Sign-up, verify, log in, log out, forgot and reset password pages using Payload's own auth endpoints; Turnstile on sign-up and forgot-password; replies that never reveal whether an email exists.
5. Linking guest orders on email verification, and linking new paid orders to a matching verified account (tests: matching, case differences, unverified account gets nothing).
6. Saved cart for logged-in customers and the guest-cart merge on login (tests: quantities, PDFs max 1, required workbook kept).
7. Checkout and enrolment: "Log in" or "Continue as guest"; prefill from the account; pick or add a child profile; save a new address.
8. Account pages: dashboard (upcoming classes, fees due, recent orders), orders with downloads, children, addresses, settings (change email with re-verification, change password, language).
9. Download and instalment routes accept the order token **or** an owning session, nothing else (tests).
10. "Delete my account" (profile, children, addresses, cart removed; orders detached and kept for the tax period) and the matching privacy policy text.
11. Emails: confirm your email, password reset, account deleted.

**Don't:**
- Don't write password hashing, session or token code. Use Payload's auth only.
- Don't make an account required for any purchase, and don't hide the guest option.
- Don't let customers set an order's `customer`, `status` or amounts.
- Don't store more about children than first name and age or grade.

**Done when:**
- [ ] Every "Accounts" box in `docs/02` section 20 passes.
- [ ] The cross-customer access tests pass for pages, REST and GraphQL (if on).
- [ ] The phase 4–6 Playwright tests (guest buying and enrolling) still pass unchanged.
- [ ] You have read every line of the auth and access-rule diffs.

**Then:** update `PROGRESS.md`, record the session length and the guest-order linking rule in `DECISIONS.md`, commit.

---

## Phase 7: International (USD, Razorpay International, PayPal) 🔴

**Goal:** NRI parents can buy and enrol in USD, paying with PayPal or (if enabled) Razorpay International, and hard copies ship abroad at editable rates.

**You do first:** create a PayPal **sandbox** app and get its client ID, secret and webhook ID. Ask the founder whether international payments and multi-currency are active on her Razorpay account; set `razorpayInternationalEnabled` accordingly.

**Read first:** `docs/02` sections 6 (PriceRegions, Shipping, Payments globals), 9, 10 (PayPal + Shared rules), 21 (questions 7, 9, 10).

**Build:**
- USD prices on every variant and course (seeded empty; a product with no USD price isn't sold abroad and says "Enquire").
- Region detection (Vercel geolocation header) for first visits; the existing switch; **shipping country decides the region for hard copies** (test).
- International shipping zones and rates (weight bands or flat), packing, "contact us for shipping" when no zone covers the country; customs note at checkout.
- PayPal: server create order → PayPal buttons → server capture → verified webhook → the same fulfilment function.
- Razorpay International: same Razorpay flow in USD when enabled.
- Checkout shows only the providers allowed for the region.

**Don't:**
- No automatic currency conversion. No showing two currencies at once.
- Don't offer PayPal to the India region.

**Done when:**
- [ ] Playwright: PayPal sandbox purchase of a PDF in USD ends `paid` after the webhook.
- [ ] A hard copy to the UK with the switch on "India" is priced in USD (test).
- [ ] A country with no shipping zone can't check out a hard copy (test).
- [ ] Replayed PayPal webhook does nothing (test).

**Then:** update `PROGRESS.md`, record the region rule in `DECISIONS.md`, commit.

---

## Phase 8: Content sections

**Goal:** the founder can run the story side of the site herself: blog, events, results, Modern Kannamma, Academy pages, schools and championship interest.

**Read first:** `docs/02` sections 2, 3, 6 (Posts, Events, Testimonials, ConsentRecords, Enquiries), 14, 17 (structured data), and `docs/04` sections on schools and the championship (for the page copy).

**Build:**
- Blog list and post pages with brand filter; Article structured data.
- Events list and event pages; free sign-up or enquiry; Event structured data; past events with gallery.
- `/results`: before/after wall and testimonials, showing only what each consent allows.
- `/modern-kannamma`: story, clarity sessions, events, kolam counters from admin (Lite kolam for now).
- Academy pages: tutoring, Hindi Prachar Sabha, TNPSC/UPSC, spoken English waitlist; enquiry forms tagged by type.
- `/schools`: the three school programmes in plain words, enquiry form (school name, city, students, programme of interest).
- `/championship`: "register interest" form (parent or school), no payments yet.
- `/about`: the founder's story, set like an editorial magazine page with a large portrait.
- Enquiry notifications to the founder by email.

**Don't:**
- Don't publish any testimonial or child's photo without a consent record, including the reference images.
- No paid event tickets.

**Done when:**
- [ ] The founder publishes a post, an event and a testimonial herself on her phone (watch her do it; note anything confusing and fix the labels).
- [ ] Rich Results Test passes for a post and an event.
- [ ] Every enquiry type reaches the founder's inbox and the Enquiries list.

**Then:** update `PROGRESS.md`, commit.

---

## Phase 9: The 3D and interactive layer

**Goal:** each brand's signature interaction works beautifully on good devices, degrades to the Lite version on weak ones, and never slows down the rest of the site.

**Read first:** `docs/02` sections 4 (all), 15, 16. Look at the four reference demos again **for ideas only**.

**Build (one interaction per step, each behind the tier check):**
1. Device tier detection (section 15), stored in a cookie, with the footer override; WebGL context-loss fallback to Lite.
2. "Trace to begin" home hero (Passion Scribbles): nib ink that thickens on downstrokes, letter per language, Skip link, keyboard "complete" button.
3. 3D spiral workbook "Look inside" on product pages, with magnifier; loads only on tap.
4. "Stack of books" course finder (MP Tutoring Academy).
5. Self-drawing kolam (Modern Kannamma) with counters, **only after the founder has approved the motif**.
- three.js / React Three Fiber / drei / GSAP each pass the package check; all loaded with dynamic import after the page is usable.
- Models and textures compressed; licences recorded.

**Don't:**
- No 3D on cart, checkout, order, admin or policy pages. Never two heavy effects on one screen.
- No autoplaying motion under `prefers-reduced-motion`.
- Don't copy any demo's code, models, characters or visual style.

**Done when:**
- [ ] First-load JavaScript is still under 170 KB on every page; the 3D bundle is under 600 KB and loads only when needed (bundle report in the PR).
- [ ] Lighthouse mobile still meets the section 15 targets on home, product, course and Modern Kannamma.
- [ ] On a low-end Android (or Chrome's CPU 6× slowdown), the site picks Lite and looks finished.
- [ ] Each interaction can be completed or skipped with the keyboard; screen readers get the text equivalent.

**Then:** update `PROGRESS.md`, record asset sources and licences in `DECISIONS.md`, commit. **You:** show the founder on her own phone.

---

## Phase 10: Hardening, SEO and launch 🔴

**Goal:** the site is safe, findable and live on passionscribbles.com, with the old OpenCart URLs redirected.

**You do first:** move Supabase and Vercel to Pro (money; check with the user/founder). Check the OpenCart admin for real customers or orders and export them if they exist. Get Razorpay **live** keys and live webhook secret ready (add them only on launch day). PayPal live app.

**Read first:** `docs/01` (whole file, especially security and "Moving off the current site"); `docs/02` sections 15, 17, 18, 20.

**Build:**
- Content-Security-Policy enforced (Razorpay, PayPal, Turnstile, analytics, storage only), HSTS, other headers; securityheaders.com grade A.
- Vercel Firewall rate limits on `/admin`, `/api/checkout`, verify, webhooks (by path), `/orders/find`, downloads, enquiries, and customer login, sign-up, forgot-password and email-verify routes.
- Cookie consent banner; GA4 and Meta Pixel load only after consent; no personal data in events.
- A script that fails the build if any secret-looking value or the words "UPI ID"/"account number" appear in the client bundle.
- Weekly database export (GitHub Action) to separate private storage; **restore test** to a test project, written up.
- SEO: metadata, Open Graph images, structured data, sitemaps per language, robots.txt, canonical, `hreflang`.
- Redirect rules from `docs/02` section 17, plus any other old URLs found in Search Console or a crawl.
- Launch check script: unconfirmed live prices, missing translations on key pages, missing shipping zones, products without images, policies without text.
- Uptime monitor on `/api/health` alerting the founder's and your phones.
- Final Lighthouse and acceptance-criteria run (`docs/02` section 20).

**Launch day (you, with the founder):**
1. Add live Razorpay and PayPal keys in Vercel; set live webhooks.
2. Make one real ₹1 (or smallest-price) test purchase, check the webhook, refund it from the dashboard and see `refunded`.
3. Switch DNS in Cloudflare to Vercel. Check HTTPS, redirects, `/admin`.
4. Submit sitemaps in Search Console; update Google Business Profile and Instagram bio links.
5. Keep the old hosting 30 days, then cancel.

**Don't:**
- Don't switch DNS until every acceptance criterion passes.
- Don't leave test keys in production or live keys in previews.

**Done when:**
- [ ] Every box in `docs/02` section 20 is ticked.
- [ ] The launch check script passes (no unconfirmed live prices).
- [ ] A real live payment and refund worked.
- [ ] Old URLs return 301 to the right pages on the live domain.

**Then:** update `PROGRESS.md` ("Launched on …"), write the launch notes and restore-test result in `DECISIONS.md`, commit and tag `v1.0.0`.

---

## Phase 11: Championship 🔴

**Goal:** run the handwriting + memory championship online and offline: registrations, paid entries, rounds, results and QR-verifiable certificates.

**Before starting:** the championship name has passed a trademark search (see `docs/04`), the rules and fees are approved by the founder, and the season dates are set.

**Read first:** `docs/04-growth-playbook.md` (championship section, whole); `docs/02` sections 6, 10, 14, 17.

**Build:**
- Collections: Seasons, Categories (age group × language), Rounds (school, zone, city, state, national; online/offline; dates), Entries (participant first name, age/grade, school, parent contact, category, consent), Scores (per judge, per rubric line), Results, Certificates (unique ID, status: valid/revoked), Schools (championship partners).
- Paid entry through the existing checkout (new product kind "championship entry"); school bulk registration by enquiry + invoice first, online later.
- Online rounds: time-slot booking, prompt revealed only at start, a session code to write on the sheet, upload window, proctor checklist (section in `docs/04`).
- Judging screen: scripts shown by entry code only (no names), two judges per script, third judge when scores differ by more than the set gap.
- Results and qualification to the next round.
- Certificates as PDFs with a QR code linking to `/verify/[certificate-id]`, showing only what consent allows (e.g. first name + initial, category, round, result, date). Owner can revoke.
- Parent consent for under-18s recorded per entry (DPDP verifiable parental consent).

**Don't:**
- Don't show children's full names, schools or scores publicly without consent.
- Don't let judges see names.

**Done when:**
- [ ] A test season runs end to end: registration → paid entry → online round upload → two judges score → result → certificate → QR check shows "Valid".
- [ ] A revoked certificate shows "Not valid".
- [ ] Judges' screens show no participant names (test).

**Then:** update `PROGRESS.md`, commit.

---

## Phase 12: MP Academy LMS and app (later; decide first)

**Goal:** decide how to deliver TNPSC/UPSC, spoken English and recorded courses, then build or buy.

**Read first:** `PROGRESS.md`, `DECISIONS.md`, `docs/01` (the "it grows" point), `docs/04` milestones.

**Do first (a decision, not code):** write a one-page comparison in `DECISIONS.md` of (a) building the LMS on the same Payload + Postgres backend, (b) a hosted LMS linked by single sign-on, and (c) an Indian course app platform, judged on cost per student, video hosting cost, piracy protection, offline access on phones, and effort. Get the founder's choice.

**If building:** reuse the Customers accounts from phase 6b (adding separate logins for older students under a parent account if needed, reviewed line by line), lessons, video through a streaming provider with signed URLs, quizzes, progress, certificates (reuse phase 11), then a mobile app reading the same API.

**Don't:** start this before the shop and courses have run smoothly for a few months.

**Done when:** the decision is recorded and approved; the build phases for it are written in the same Goal / Read first / Build / Don't / Done when format.

**Then:** update `PROGRESS.md`, commit.
