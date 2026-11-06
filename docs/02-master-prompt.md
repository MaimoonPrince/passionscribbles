# Passion Scribbles: master build prompt

Written 6 Nov 2026. Read `HANDOFF.md` and `docs/01-tech-stack-and-security.md` before this file.

## How to use this file (for the human)

- This is the **whole picture** for the AI coding tool. Paste it (or point the tool at it) at the start of the project, together with `AGENTS.md`.
- **Don't ask the AI to build everything at once.** Build one phase at a time using `docs/03-phase-prompts.md`. Each phase prompt tells the AI which parts of this file to read.
- When the founder confirms a price or a decision, change it in the admin screen (prices) or in `DECISIONS.md` (decisions), not in this file. This file describes *how the site works*, not today's numbers.
- Everything between the two lines below is the prompt.

---

## 0. Your role and how you work

You are building the new **passionscribbles.com** with a human developer who reads every change. Follow `AGENTS.md` at all times. In short:

- Think before coding. For any task bigger than a small fix, write a short plan first (files you'll touch, what could go wrong, how we'll check it worked) and wait for a "go".
- Simplicity first. The smallest thing that meets the goal. No extra abstractions, no "might need it later" code.
- Surgical changes. Touch only what the task needs. Don't reformat, rename or "tidy" unrelated code.
- Goal-driven. Every task ends with checks that prove it works (tests, a typecheck, a page you can open, a test payment).
- Small diffs. If a change goes past ~300 changed lines, stop and split it.
- Payments, login, access rules, webhooks, PDF delivery and secrets are **red zone**: plan first, wait for approval, write tests first, no shortcuts.
- Never add an npm package without the human checking it (see `AGENTS.md`, "New packages").
- After each green step: update `PROGRESS.md`, record any decision in `DECISIONS.md`, commit.

## 1. The business in one page

**Maimoon Prince** is a calligrapher, artist, handwriting coach, tutor and women's empowerment mentor based in Mogappair West, Chennai. She is a mother of two, with a BA in Tamil Literature, an MPA and a DCA. Her story on the current site is called "From a Whisper to a Symphony". She works under three brands:

| Brand | What it is | Instagram |
|---|---|---|
| **Passion Scribbles** (parent) | Handwriting practice workbooks and courses (English, Tamil, Hindi; straight and slanting styles), calligraphy and hand-lettering, drawing. Growing into TNPSC books and courses. | @passion_scribbles |
| **MP Tutoring Academy** | Tutoring up to Grade 12 (all boards), subject coaching for Grades 9–12, Hindi Prachar Sabha exam coaching, TNPSC/UPSC counselling, spoken English (soon). Will become an LMS and app later. | @mp_tutoringacademy |
| **Modern Kannamma** | Women's empowerment and entrepreneurship training, clarity sessions, community events. | @maimoonprince |

**Spelling:** always "Modern Kannamma" (double m). An old poster says "Modern Kannama"; don't copy that.

**Who buys:** Chennai parents, NRI parents abroad, and schools. Prices differ between India and abroad.

**What sells on day one:** workbooks (printed hard copy and PDF) and course enrolments. The design must leave room for more product types later (kits, merchandise, championship entries, event tickets).

**How she sells today:** UPI or bank transfer, then a screenshot on WhatsApp. The new site replaces this with Razorpay (India) and Razorpay International + PayPal (abroad). **Never show bank account or UPI details anywhere on the site.**

**Today's site** is an OpenCart store full of template demo content. Nothing is migrated except her story text and logo.

## 2. Brand architecture

- **One website** on passionscribbles.com. Passion Scribbles is the home. MP Tutoring Academy and Modern Kannamma are **sections** with their own landing pages, colours and signature interaction. They may become separate sites later, so keep each brand's look in its own theme file and every piece of content tagged with a `brand` field.
- Shared across all brands: header, footer, cart, checkout, customer accounts (optional), order pages, guest order lookup, blog, events, testimonials, policies, admin.
- Header shows the Passion Scribbles logo plus a brand switcher ("Passion Scribbles · MP Tutoring Academy · Modern Kannamma"). Inside a brand section, the section's own mark sits next to the parent logo ("MP Tutoring Academy, by Passion Scribbles").
- Every product, course, post, event and testimonial has a `brand` field. Brand landing pages list only their own items; the shared listing pages (shop, courses, blog, events) can filter by brand.
- Which course belongs to which brand is a field the founder can change. The starting guess: handwriting, calligraphy, hand-lettering and drawing under Passion Scribbles; language basics, phonics, tutoring, Hindi Prachar Sabha and TNPSC/UPSC under MP Tutoring Academy; clarity sessions and events under Modern Kannamma. (Her poster puts all classes under MP Tutoring Academy, so this is on the "confirm" list.)
- The Passion Scribbles logo exists; a brand refresh may come. Logos, colours and fonts must be swappable from one place per brand (design tokens), never hard-coded in components.

## 3. Sitemap

English pages have no prefix. Tamil pages live under `/ta/…` and Hindi under `/hi/…`, with the same paths after the prefix.

```
/                                 Passion Scribbles home
/about                            Founder story ("From a Whisper to a Symphony")
/shop                             All workbooks and kits (filter by brand, language, format)
/shop/[product-slug]              Product page with format picker (hard copy / PDF)
/courses                          All courses (filter by brand, age, language, mode)
/courses/[course-slug]            Course page with batch picker and workbook bundle
/academy                          MP Tutoring Academy home (course finder)
/academy/tutoring                 Grade 1–12 tutoring and Grade 9–12 subject coaching (enquiry)
/academy/hindi-prachar-sabha      Exam coaching (enquiry; fees vary per exam)
/academy/tnpsc-upsc               Counselling (enquiry; full courses later in the LMS)
/academy/spoken-english           Coming soon + waitlist
/modern-kannamma                  Story, kolam signature, clarity sessions, upcoming events
/events                           All events (filter by brand)
/events/[event-slug]              Event page with registration or enquiry
/results                          Before/after wall and testimonials (consented only)
/blog                             All posts (filter by brand)
/blog/[post-slug]                 Post
/schools                          For schools: workbook supply, in-school programme, coach licensing (enquiry form)
/championship                     Handwriting + memory championship ("register interest" until the championship phase)
/faq
/contact                          Enquiry form + WhatsApp button + map
/cart
/checkout
/order/[token]                    Order page for guests: status, receipt, PDF downloads, batch details
/orders/find                      "Email me my order links" for guests (enter email; links sent if orders exist)
/account                          Parent dashboard: upcoming classes, fees due, recent orders
/account/orders                   Order history; each order opens the same details as the order page
/account/children                 Child profiles (first name, age or grade)
/account/addresses                Saved shipping addresses
/account/settings                 Email, password, language, delete account
/account/login                    Log in
/account/signup                   Create an account (optional; never required to buy)
/account/forgot-password          Ask for a reset link
/account/reset-password           Set a new password from the emailed link
/account/verify                   Confirm email address from the emailed link
/policies/privacy
/policies/terms
/policies/refunds                 Must match the refund policy on her Razorpay account
/policies/shipping
/verify/[certificate-id]          Certificate check (championship phase)
/admin                            Payload admin (staff only)
```

**Customer accounts are optional.** Anyone can add to the cart and pay as a guest; a guest reaches their order through the private link in their email (`/order/[token]`) or asks for the links again at `/orders/find`. A parent who creates an account gets order history, PDF re-downloads, fees due, saved child profiles, saved addresses and a cart that follows them across devices. Accounts use Payload's built-in login on a separate **Customers** collection, never the staff login. The same accounts later carry the MP Academy LMS and app.

## 4. Design direction

### What we learned from the reference demos (ideas only; never copy them)

The four demos the user liked (promptbase.shop: lanternhare, nudge, ada-okafor, presswork) share one idea: **one signature interaction per site that only makes sense for that business, with calm pages around it.** We take that idea, not their look, code, layout, characters, fonts or colours.

| Demo | The idea we borrow | How it becomes ours |
|---|---|---|
| Night sky, connect-the-stars, flip-through book | Joining dots makes a picture; a book you can page through | Kolam drawn from dots (Modern Kannamma); a spiral workbook you can flip (shop) |
| Pixel buddy that reacts | The page notices what you do | The nib's ink reacts to how you trace (home hero) |
| Big editorial founder portrait | The founder is the brand | Large portrait and story on `/about`, set like a magazine page |
| Drag the print, loupe on hover | Let people look closely at real craft | Magnifier over real workbook pages so parents can inspect the lines |

### Shared feel (all brands)

- **Paper and ink.** Warm off-white paper, real ruled-notebook lines, ink in deep blue-black. Texture is subtle, never noisy.
- **Calm pages.** One heavy effect per screen at most. Everything else is clear type, generous space, real photos of real workbooks and real children's work (with consent).
- **Proof over claims.** Before/after handwriting, the packed kit (personalised name bookmark, pencil, thank-you card), class photos. Show, don't boast.
- **Readable in three scripts.** Latin, Tamil and Devanagari must all look good. Pair a display face for English headings with Noto Sans Tamil / Noto Serif Tamil and Noto Sans Devanagari (or equivalents with full script support). Tamil text needs more line height (about 1.7–1.8).
- **Mobile first.** Most parents will visit from a phone via Instagram or WhatsApp.
- **Clear actions.** Every page has one main action: "Buy workbook", "Pick a batch", "Enquire on WhatsApp", "Join the next event".

### Passion Scribbles (parent)

- **Palette:** paper white, ink blue-black, a warm accent taken from the logo (check the logo before choosing; keep it in tokens).
- **Type:** an elegant script or calligraphic display face *only* for short headings; a clean sans for body.
- **Signature interaction: "Trace to begin."** The home hero is a sheet of ruled notebook paper with one dotted letter (an English letter, or a Tamil letter like அ when the page is in Tamil, or अ in Hindi). The visitor traces it with a finger or mouse. Ink flows from the cursor like a calligraphy nib: thick on downstrokes, thin on upstrokes, slightly wet at first, then drying. When the letter is done, the page "writes" the brand line in the same ink and the rest of the home page fades in. A "Skip" link is always visible. On low-end phones and with reduced motion, the letter is shown already written with a short CSS stroke animation (or none).
- **Second interaction (product pages only): the 3D spiral workbook.** A spiral-bound workbook you can flip with a drag or swipe to see 4–6 real sample pages, plus a magnifier on hover/long-press to inspect the ruling. It loads only when the visitor taps "Look inside". Lite fallback: a swipeable gallery of page images.
- **Results:** a before/after slider on `/results` and on handwriting course pages (2D, light: two images and a drag handle).

### MP Tutoring Academy

- **Palette:** dark green and gold (from her academy poster), on the same paper base. Gold is an accent, not a background. Make sure gold text passes contrast; usually it can't, so use gold for rules, icons and borders and keep text dark.
- **Feel:** a well-kept school library. Organised, trustworthy, calm.
- **Signature interaction: "The stack of books" course finder.** The visitor answers two quick questions (child's grade or age; what they need: handwriting, language basics, phonics, school subjects, exam coaching). Books drop onto a small stack, one per matching course, with the course name on each spine. Tapping a spine opens it like a book cover to show the course summary, next batch and price, with "Pick a batch". Lite fallback: the same two questions and a plain list of course cards.

### Modern Kannamma

- **Palette:** warmer and bolder: deep rose or turmeric with ink, on the paper base. Final colours wait for the founder (and for any brand refresh).
- **Feel:** community and courage. Women's faces and voices (with consent), event photos, her own words.
- **Signature interaction: the kolam.** A grid of dots sits on the page. As the visitor scrolls, a kolam draws itself line by line around the dots. Each completed loop stands for something real (a community member who joined, an event held, a woman who started a business), with counts the founder updates in admin. **Confirm the kolam motif with the founder before building it**; if she prefers another motif, keep the "dots joined into a pattern as the community grows" idea. Lite fallback: the finished kolam as an SVG with a short stroke animation.

### Rules for all interactive and 3D work

- At most **one** heavy (WebGL/3D) effect on any screen. Never on checkout, cart, order or admin pages.
- 3D code loads **after** the page is usable and only when the effect scrolls into view or is tapped.
- Respect `prefers-reduced-motion`: no automatic motion; static or a single fade.
- Every interaction has a keyboard-usable and screen-reader-friendly equivalent (a button that completes the trace, a list of the courses in the stack, text describing the kolam numbers).
- Never copy the reference demos or any other brand's look. If you use a free 3D model, texture or font, record its source and licence in `DECISIONS.md`.

## 5. Tech stack (fixed; reasons in `docs/01`)

- **Next.js** (App Router, TypeScript, Tailwind CSS, shadcn/ui).
- **Payload CMS 3** installed inside the same Next.js app: admin, content, data rules, field-level translation, versions/drafts.
- **Postgres on Supabase, Mumbai region**, through Payload's Postgres adapter. Schema changes go through Payload migrations, never by hand in production.
- **Supabase Storage** through Payload's S3 storage adapter: a **public** bucket for images, a **private** bucket for PDFs and consent evidence.
- **three.js + React Three Fiber + drei** for 3D, **GSAP** for scroll animation. All lazy-loaded.
- **Razorpay Standard Checkout** (Orders API + webhooks) for India; **Razorpay International** (if active on her account) **and PayPal Checkout** for abroad.
- **Resend** for email, **Cloudflare Turnstile** on forms, **Sentry** for errors, **UptimeRobot or Better Stack** for uptime.
- **Google Analytics 4 + Meta Pixel** only after cookie consent; **Vercel Speed Insights**.
- **Vercel Pro**, functions in Mumbai (`bom1`); **Cloudflare DNS** in DNS-only mode.
- Input validation on the server with **zod**.

Don't introduce another database, auth system, CMS, state library or UI kit.

## 6. Data model (Payload collections and globals)

Money is always stored as **whole numbers in the smallest unit** (paise for INR, cents for USD). Never floats. Every price field shows in admin in rupees/dollars but saves in paise/cents.

Every collection that the public sees has: `brand` (passion-scribbles | mp-academy | modern-kannamma), `slug`, `status` (draft | published), SEO fields, and translated text fields (en/ta/hi) where noted with *(t)*.

### Catalogue

**Products**: workbooks, kits, later other goods.
- `title` *(t)*, `slug`, `brand`, `kind` (workbook | kit | other), `language` (english | tamil | hindi | maths | multi), `summary` *(t)*, `description` *(t, rich text)*, `whatsInside` *(t, list)* (e.g. pencil, eraser, ruler, tracing sheets, rainbow name card, sketch pens), `pageCount`, `ageRange`, `images`, `samplePages` (images for the flip-book and magnifier), `benefits` *(t, list)*.
- `personalisation` (optional): e.g. "Child's first name for the bookmark", max 20 characters, letters and spaces only.
- `variants` (array, at least one):
  - `label` *(t)* (e.g. "Hard copy: straight + slanting", "Hard copy: one style", "PDF")
  - `format` (hardcopy | pdf)
  - `sku`
  - `prices`: one row per price region (see Region pricing), each with `amount` and `confirmed` (checkbox)
  - `weightGrams` (hard copy only, used for shipping)
  - `stock` (optional; empty means "made to order")
  - `pdfFile` (relation to a private file; PDF only)
  - `maxDownloads` (default from settings, e.g. 5)
  - `active`

**Courses**
- `title` *(t)*, `slug`, `brand`, `summary` *(t)*, `description` *(t)*, `ageRange`, `languages`, `phases` *(t, array: title + topics)*, `includes` *(t, list)* (e.g. reading fluency workshop), `durationMonths`, `classesPerWeek`, `sessionMinutes`, `modes` (online | offline | both), `faq` *(t)*.
- `saleType`: `enrol` (pay on site) | `enquire` (enquiry/WhatsApp only, e.g. tutoring, Hindi Prachar Sabha, TNPSC/UPSC) | `waitlist` (coming soon).
- `fee`: `billing` (per-month | full-course), `prices` per region with `confirmed`, `allowPayInFull` (and an optional pay-in-full price).
- `requiredWorkbook`: `required` (yes/no), `allowedVariants` (relation to product variants that satisfy it, e.g. hard copy or PDF), `allowAlreadyOwn` (default no; confirm with founder).

**Batches**
- `course`, `name` (e.g. "Jan 2027 · Tue/Thu/Fri · Evening"), `mode` (online | offline), `venue` (offline only), `days` (Mon–Sun checkboxes), `startTime`, `endTime` (always Asia/Kolkata), `startDate`, `endDate`, `seatLimit`, `status` (draft | open | closed), `meetingLink` (**private**: sent only in emails to confirmed students, never shown on public pages), `waitlistEnabled`.
- Seats taken = confirmed enrolments + unexpired seat holds. "Full" is computed, not typed.

**Enrolments**
- `batch`, `order`, `customer` (if logged in), `childProfile` (if chosen), `studentFirstName`, `studentAgeOrGrade` (copied from the child profile at enrolment, so later profile edits don't change past records), `parentName`, `email`, `phone`, `status` (held | confirmed | cancelled | completed | waitlisted), `holdExpiresAt`, `monthsPaid`, `nextInstalmentDue`, `notes` (staff only).

### Orders and payments

**Orders**
- `number` (human-friendly, e.g. PS-2027-000123), `customer` (relation; empty for guest orders), `accessTokenHash` (the order link token is stored only as a hash), `email`, `phone`, `name`, `shippingAddress` (only if a hard copy is in the order), `country`, `priceRegion`, `currency`.
- `items` (snapshot at purchase time: product/course title, variant label, unit amount, quantity, batch, personalisation text). A later price change must not change old orders.
- `subtotal`, `shipping`, `tax` (if GST applies; see confirm list), `total`.
- `provider` (razorpay | paypal), `providerOrderId`, `providerPaymentId`.
- `status`: `pending → paid → fulfilled` (digital and courses) or `pending → paid → shipped → delivered` (hard copies); side exits `failed`, `refunded`. A mixed order is `fulfilled` for its digital part and tracks shipping for the rest; keep one order status and a per-item `fulfilment` status.
- `statusHistory` (who/what changed it, when, why).
- `consentAt`, `consentTextVersion` (the checkbox wording the buyer agreed to).
- `courier`, `trackingNumber`, `shippedAt` (Fulfilment role fills these).
- Only server code changes `status`. Admin users can't type a new status; they press named actions ("Mark shipped", "Mark delivered") that run server checks.

**PaymentEvents** (webhook log)
- `provider`, `eventId` (unique), `type`, `orderRef`, `receivedAt`, `processedAt`, `result`. A repeat `eventId` is ignored.

**Downloads**
- `order`, `variant`, `watermarkedFileKey` (private bucket), `downloadCount`, `maxDownloads`, `lastLinkIssuedAt`.

**InstalmentRequests** (monthly course fees)
- `enrolment`, `monthNumber`, `amount`, `currency`, `dueDate`, `order` (created when paid), `status` (due | paid | waived | cancelled).

### Content

**Posts** (blog): `title` *(t)*, `slug`, `brand`, `cover`, `excerpt` *(t)*, `body` *(t, rich text)*, `tags`, `publishedAt`, `author`.

**Events**: `title` *(t)*, `slug`, `brand`, `startsAt`, `endsAt`, `mode` (online | offline), `venue`, `summary` *(t)*, `body` *(t)*, `capacity`, `registration` (enquiry | free sign-up | paid ticket later), `gallery`, `status`.

**Testimonials**: `brand`, `kind` (quote | photo | video | before-after), `quote` *(t)*, `media`, `beforeImage`, `afterImage`, `displayName` (follows the consent: "Parent of a Grade 4 student", "Aadhya, 8", etc.), `course`/`product` (optional), `consent` (**required** relation to a ConsentRecord to publish).

**ConsentRecords** (private; Owner role only)
- `subjectChildFirstName` (if a child), `parentOrAdultName`, `contact`.
- `mayShow`: work only | work + first name | face.
- `where`: website | social | both.
- `givenOn` (date), `howGiven` (signed form | WhatsApp message | email | online form), `evidence` (private file).
- `withdrawnOn` (date). Withdrawing a consent **unpublishes every testimonial that uses it** within minutes (a hook), and the admin shows a task to remove it from social posts.

**Enquiries**: `type` (general | course | school | partnership | coach licensing | championship | event), `name`, `email`, `phone`, `organisation`, `message`, `brand`, `status` (new | replied | closed), `source page`. Protected by Turnstile.

**Media** (public bucket): images with alt text *(t)*. Uploads are type- and size-checked, re-encoded and stripped of location data (EXIF).

**PrivateFiles** (private bucket): workbook PDFs, consent evidence. Never served directly.

**AuditLog**: who changed prices, orders, refunds, roles, consent, settings; what changed; when.

**Redirects**: through Payload's official redirects plugin (see SEO).

**Users** (staff only; the only collection that can open `/admin`): `name`, `email`, `role` (owner | editor | fulfilment).

**Customers** (parents and adult learners; Payload auth collection, separate from Users)
- `name`, `email` (verified before the account is used), `phone`, `preferredLanguage`, `addresses` (array), `cart` (saved cart: variant IDs, quantities, batch IDs, personalisation), `consentAt`, `consentTextVersion`.
- Payload auth settings: email verification on, 5 failed logins → 10-minute lock, password reset by emailed link that expires, session in an HTTP-only, Secure, SameSite=Lax cookie (session length recorded in `DECISIONS.md`). Passwords at least 10 characters; long passphrases welcome.
- **Can never open `/admin`.**

**ChildProfiles**
- `customer` (owner), `firstName`, `ageOrGrade`. Nothing else: no surname, school, photo or date of birth.

**Linking guest orders to an account:** when a customer verifies their email, every earlier order with the same email (case-insensitive) is linked to them. A paid guest order whose email matches a **verified** account is linked too. Unverified accounts are never linked to anything, and nothing on the site reveals whether an email has an account.

### Globals (site settings)

- **SiteSettings**: contact email, WhatsApp number (for the WhatsApp button; editable), address line for the contact page, social links per brand, default `maxDownloads`, seat hold minutes (default 15), download link minutes (default 15), lite-mode default rules.
- **PriceRegions**: list of regions with `code`, `label`, `currency`, `paymentProviders`. Start with **India (INR; Razorpay)** and **International (USD; Razorpay International if enabled, PayPal)**. Adding a region (e.g. UAE in AED) must not need code changes beyond adding prices.
- **Shipping**: zones (India; International zones such as Gulf, UK/Europe, USA/Canada, Rest of world), countries in each zone, and per-zone rules: flat per order **or** weight bands, rate per currency, packing charge, optional free-shipping threshold, `confirmed` checkbox. A country with no zone **can't** check out a hard copy; it sees "Contact us for shipping to your country".
- **Payments**: `razorpayInternationalEnabled`, `paypalEnabled`, test/live indicator (read-only, from environment).
- **Tax**: `gstRegistered`, `gstin`, rates, invoice prefix (all empty until the founder confirms).
- **Home**, **About**, **Academy**, **ModernKannamma**, **Schools**, **Championship** page content *(t)*, plus the kolam counters.
- **Policies** *(t)*: privacy, terms, refunds, shipping text, each with a `version` and `updatedOn`.

## 7. Shop (workbooks and kits)

- Product page: photos, "Look inside" (flip-book or gallery), format picker (hard copy / PDF, each with its own price for the visitor's region), personalisation field when the product has one, quantity (hard copy only; PDF is always 1), "Add to cart", what's inside, benefits, related course.
- Cart: lines with format, personalisation and price; shipping shown as "calculated at checkout" until the address is known; region switch visible. A guest's cart lives in a cookie (IDs and quantities only); a logged-in customer's cart is saved to their account. On login the two are merged (quantities added, a PDF never more than 1, a course's required workbook kept).
- Checkout starts with "Log in" or "Continue as guest" (guest is never hidden or discouraged). Logged-in customers get their name, email, phone and saved address filled in, and may save a new address.
- Checkout (one page): contact (name, email, phone), shipping address only if the cart has a hard copy, consent checkbox (plain words, links to privacy policy and refund policy), order summary with shipping, payment button(s) for the region.
- The **server** recomputes everything: prices from the database for the order's region, shipping from the Shipping global, totals. Anything the browser sends except product IDs, variant IDs, quantities, batch IDs, address and personalisation is ignored.
- After payment: order page with status, receipt, PDF download buttons (PDFs), shipping status and tracking (hard copies).
- Fulfilment screen in admin ("Orders to post"): paid orders with hard copies, address, personalisation text, buttons "Mark shipped" (asks for courier + tracking number; emails the customer) and "Mark delivered". Printable packing slip.

## 8. Courses, batches and the mandatory workbook

- Course page: what's taught (phases), schedule pattern, mode, fee (per month or full), the required workbook, benefits, FAQ, results.
- **Batch picker**: cards for each open batch showing days, time in IST **and** in the visitor's local time (if outside India), mode, start date and **seats left** ("4 of 12 seats left"). Full batches show "Full" and "Join waitlist" if enabled.
- **Enrolment checkout** adds three things in one order: the course fee (first month, or full course if the visitor chooses and the course allows it), the **mandatory workbook** (the visitor picks one of the allowed variants, e.g. hard copy or PDF; it can't be removed), and shipping if the workbook is a hard copy. The page explains plainly why the workbook is required.
- Student details asked at enrolment: student's first name, age or grade, parent name, email, phone. Nothing more. A logged-in parent picks one of their child profiles (or adds one) instead of typing them again.
- Logged-in parents see their children's batches, class times and fees due on `/account`, and pay instalments from there as well as from the email link.
- **Seat holds:** starting payment holds a seat for 15 minutes (editable). The hold and the seat check happen in one database transaction with a row lock on the batch, so two people can't take the last seat. Unpaid holds expire on their own (seats left counts only unexpired holds); no cron needed for that.
- If the batch fills while someone is paying and their payment still arrives: keep the payment, mark the enrolment `waitlisted`, alert the Owner, and email the parent. Never silently over-fill.
- **Monthly instalments:** for per-month courses, month 1 is paid at enrolment. For each later month the server creates an InstalmentRequest and emails a "Pay month 2" link 5 days before the due date (reminder 1 day before). Paying it creates a normal order. No automatic card debits on day one.
- Confirmation email: batch, days, times (IST and local), start date, mode, venue or meeting link, what to bring, workbook delivery or download link.
- Policy shown before paying: fees are paid before class starts and are non-refundable, per the refund policy (text from the Policies global; must match her Razorpay policy).
- Enquiry-only courses (tutoring, Hindi Prachar Sabha, TNPSC/UPSC) show an enquiry form and WhatsApp button, not a price.

## 9. Region pricing (India vs abroad) and shipping

- Every price has one amount **per price region**. Start with two: India (INR) and International (USD). The founder sets each amount in admin; there's no automatic currency conversion.
- **How the region is chosen:**
  1. First visit: guess from the visitor's country (Vercel's geolocation header). India → India; anything else → International.
  2. The visitor can switch at any time ("Shopping from: India / Outside India"); the choice is kept in a cookie.
  3. **At checkout, a hard copy's shipping country decides the region.** If the address is outside India, the order uses International prices, whatever the switch says. For PDFs and online courses, the visitor's choice is used. (Whether to tighten this is on the confirm list.)
- Show prices in the region's currency only. Never show both.
- **Shipping:** worked out on the server from the Shipping global: zone from the country, then flat rate or weight band, plus packing. Shipping amounts are editable and start **unconfirmed**. The only known figure is ₹180 packing and shipping (India, from the workshop flyer). International rates are unknown: until the founder sets them, international hard-copy checkout is blocked with a friendly message.
- Customs/duties abroad: say plainly on the shipping policy and at checkout that the buyer may have to pay import duties.

## 10. Payments

### Razorpay (India, and international if enabled)

1. Browser posts the cart to `/api/checkout` (validated with zod; Turnstile token checked).
2. Server: recomputes prices; creates the Order (`pending`); creates seat holds; creates a Razorpay Order (`amount` in paise/cents, `currency`, `receipt` = order number, `notes.orderId`). Returns the Razorpay order ID and the **public** key ID only.
3. Browser opens Razorpay Checkout (loaded from Razorpay's own script). Card/UPI details never touch our code.
4. On the success callback, the browser posts `razorpay_order_id`, `razorpay_payment_id` and `razorpay_signature` to `/api/payments/razorpay/verify`. The server checks the signature (HMAC-SHA256 with the key secret). If it's valid, the customer is sent to the order page, which says "Confirming your payment…" and polls the status for up to ~30 seconds.
5. **The webhook is the final word.** `/api/webhooks/razorpay` reads the raw body, checks `X-Razorpay-Signature` with the **webhook secret**, stores the event ID (ignores repeats), and on `payment.captured` checks that amount and currency match the order, then moves it `pending → paid` and runs fulfilment (confirm seats, make watermarked PDFs, send emails). `payment.failed` → `failed` (releases holds). `refund.processed` → `refunded`.
6. **Reconciliation:** a Vercel Cron job every 15 minutes asks Razorpay about orders still `pending` after 10 minutes and applies the same transition if the payment was captured (covers a missed webhook). It never double-fulfils: fulfilment runs only on the `pending → paid` change.
7. Payments are set to auto-capture in the Razorpay dashboard.

### PayPal (abroad)

1. Server creates a PayPal order (Orders v2, intent CAPTURE, amount in USD from the database).
2. Browser shows PayPal's own buttons (PayPal JS SDK).
3. On approval, the server **captures** the order and records the capture ID.
4. The PayPal webhook (`PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED`, `PAYMENT.CAPTURE.DENIED`) is verified through PayPal's verify-signature API, logged by event ID, and drives the same state changes as Razorpay.
5. PayPal is offered only for the International region.

### Shared rules

- Fulfilment is one server function used by both providers, triggered only by the `pending → paid` transition, safe to run once.
- Refunds are made by the Owner in the Razorpay or PayPal dashboard; the webhook updates the order. The site has no "refund" button on day one.
- Build and test with Razorpay **test keys** and the PayPal **sandbox**. Live keys are added in Vercel on launch day only.
- Log every state change in `statusHistory` and the AuditLog.

## 11. PDF workbooks: delivery and watermarking

- Original PDFs live in the private bucket. No public URL exists for them.
- When an order with a PDF becomes `paid`, the server makes a **personal copy**: a footer on every page with the buyer's name, email and order number ("Licensed to … · Order PS-2027-000123 · Not for sharing"), plus the same details in the PDF metadata. The copy is saved in the private bucket under the order.
- Large workbooks (around 92 pages) must watermark within the function time limit. If they don't, do it in a background step after payment and email the link when ready. Measure it in the PDF phase.
- The order page and email show "Download". Each click asks the server for a **signed link that expires after 15 minutes**. Each order allows `maxDownloads` (default 5, editable per variant). When used up, the page says to contact support; the Owner can reset the count in admin.
- `/orders/find` lets a guest buyer get their order links emailed again (rate-limited, Turnstile, same reply whether or not the email exists). Logged-in customers download from `/account/orders`. The download route accepts either the order token or a logged-in session that owns the order, and nothing else.
- Pick the PDF library under the package rule: `pdf-lib` is widely used but hasn't had a release in years, so check it and any maintained alternatives before choosing, and record the choice in `DECISIONS.md`.

## 12. Languages: English, Tamil, Hindi

- English is the default. Tamil and Hindi are added where the founder has translations; pages without a translation fall back to English with a small note ("This page isn't in Tamil yet").
- Content translation: Payload localization with locales `en`, `ta`, `hi`, default `en`, fallback on.
- Interface strings (buttons, labels, errors, emails) live in message files per language, never hard-coded in components.
- A **language switch** in the header (English · தமிழ் · हिन्दी) keeps the visitor on the same page and remembers the choice in a cookie. Don't auto-switch by browser language; offer it once with a small banner.
- `hreflang` tags and per-language sitemaps.
- Fonts: load only the scripts used on the page, subset them, `font-display: swap`.
- Course and product slugs stay in English in all languages (simpler links, simpler redirects).
- The admin screen stays in English.

## 13. Admin screen and roles

The founder runs the site herself, so label things in her words: "Workbooks & kits", "Classes", "Batches", "Orders", "Orders to post", "Blog", "Events", "Testimonials", "Consent records", "Enquiries", "Prices & regions", "Shipping", "Site settings".

| Role | Can | Can't |
|---|---|---|
| **Owner** | Everything: prices, settings, users, consent records, customer exports | – |
| **Editor** | Blog, events, testimonials (only with an existing consent record), products and courses (text, images; prices only if the Owner allows) | Users, settings, consent evidence, customer exports, orders |
| **Fulfilment** | "Orders to post": addresses, personalisation, mark shipped/delivered, packing slips | Prices, content, customer exports, other orders |

- Separate account per person; no shared logins. Payload's lockout: 5 failed attempts → 10-minute lock. Long passphrases. Two-factor login if a maintained Payload plugin exists at build time; otherwise a Vercel Firewall rate limit on `/admin`.
- Access rules are written in Payload access functions and **tested** (one test per role per sensitive collection).
- Drafts and versions on content; "Preview" before publishing.
- Dashboard for the Owner: today's paid orders, orders to post, batches filling up, enquiries waiting, prices still unconfirmed.
- Customers are a separate collection. A customer login can never open `/admin`, and staff roles never come from the Customers collection.
- Owner can see a customer's account (orders, enrolments) to help them, but can't see or set their password.

**What a logged-in customer can reach (and nothing more):** their own Customers record, their own ChildProfiles, Orders, Enrolments, Downloads and InstalmentRequests. Never anyone else's, and never ConsentRecords, PaymentEvents, AuditLog, Users or settings. Customers can't set an order's `customer`, `status` or amounts. Payload's auto-generated REST and GraphQL APIs follow the same rules (turn GraphQL off if it isn't used), proven by tests that call the APIs directly as customer A asking for customer B's data.

## 14. Testimonials, consent and children's data

- Follow the DPDP Act 2023 and its Rules. Collect the minimum: parent name, phone, email, shipping address; the child's first name and age or grade only when a course needs it.
- Consent checkbox at checkout and enrolment, stored with date, time and wording version.
- **No consent record, no testimonial.** The admin won't let a testimonial be published without a linked ConsentRecord, and the display follows `mayShow` (work only / work + first name / face) and `where`.
- The reference photos in `assets/reference/` (a child with before/after notebooks; a kit with a child's name on a bookmark) may only be used on the site after a consent record exists for them.
- **Delete my account** in `/account/settings`: removes the profile, child profiles, saved addresses and saved cart straight away. Orders and invoices are kept only as long as tax law requires (period confirmed with her chartered accountant), detached from the deleted account. The privacy policy says this in plain words.
- Withdrawal: the privacy policy explains how to ask for a child's photo or quote to be removed, and the deadline (set by the founder, e.g. 7 days). Withdrawing a consent unpublishes linked testimonials automatically.
- Never put names, phones or emails in URLs, analytics events or error reports. Scrub them in Sentry.

## 15. Performance budget, device tiers and lite mode

**Budget (checked in CI and before launch):**

| Measure | Target |
|---|---|
| Largest Contentful Paint | under 2.5 s on a mid-range Android on 4G (Lighthouse mobile) |
| Interaction to Next Paint | under 200 ms |
| Cumulative Layout Shift | under 0.1 |
| JavaScript on first load (any page, before 3D) | under 170 KB compressed |
| 3D bundle (three.js + scene code), loaded later | under 600 KB compressed |
| Each 3D model | under 1.5 MB, compressed geometry and textures |
| Hero image | under 150 KB (AVIF/WebP, correct sizes) |
| Lighthouse mobile | Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 |

**Device tiers** (decided once per visit in the browser, stored in a cookie, overridable):

| Tier | Who | What they get |
|---|---|---|
| **Full** | Desktops, recent phones (WebGL2 works, 4+ CPU cores, 4+ GB memory where reported, not on Save-Data, not slow connection) | The signature 3D interactions |
| **Reduced** | Mid-range phones | Same interactions at lower pixel ratio, fewer particles, simpler shaders, frame cap |
| **Lite** | Low-end phones, Save-Data on, 2G/3G, no WebGL, `prefers-reduced-motion`, or a quick frame-rate check below ~30 fps | No WebGL at all: SVG/CSS versions described in section 4 |

- A "Lite mode" toggle in the footer lets anyone switch.
- If WebGL crashes or the context is lost, drop to Lite without breaking the page.
- Lite mode must look finished and intentional, not broken.

## 16. Accessibility

- WCAG 2.2 AA. Text contrast checked in all three brand palettes.
- All interactions usable by keyboard and screen reader; visible focus.
- Forms: labels, clear errors in the visitor's language, no reliance on colour alone.
- Images: alt text (translated). Decorative 3D canvases are `aria-hidden` with a text equivalent nearby.

## 17. SEO and redirects

- Per page: title, description, canonical, Open Graph image (generated per product/course/post), `hreflang` for en/ta/hi.
- Structured data (JSON-LD): Organization and LocalBusiness (Mogappair West, Chennai), Product with Offer (price in the page's region currency), Course with CourseInstance (per batch), Event, Article, BreadcrumbList, FAQPage.
- `sitemap.xml` (per language) and `robots.txt` (block `/admin`, `/account`, `/order/`, `/checkout`, `/cart`, `/api`).
- Order pages, account pages and anything with a token: `noindex`, `Referrer-Policy: no-referrer`.
- **301 redirects from the old OpenCart site**, managed in the Redirects collection so the founder can add more:
  - `/index.php?route=common/home` → `/`
  - `/index.php?route=product/category…` → `/shop`
  - `/index.php?route=product/product…` → `/shop`
  - `/index.php?route=information/contact` → `/contact`
  - `/index.php?route=information/information&information_id=…` → matching policy or `/about`
  - `/index.php?route=account/…` and `/index.php?route=checkout/…` → `/orders/find`
  - `/about_us` → `/about`, `/privacy` → `/policies/privacy`, `/terms` → `/policies/terms`, `/delivery` → `/policies/shipping`
  - any other `/index.php?route=…` → `/`
  Before launch, crawl the old site (or check Google Search Console) for other indexed URLs and add them.
- Google Search Console and Google Business Profile linked at launch.

## 18. Security (summary; full plan in `docs/01`)

- Card details never reach our server. Prices only from the database. Webhooks verified and de-duplicated. Fixed order states, changed only by server code.
- No database keys in the browser; all reads/writes go through server code that checks who is asking.
- Logins (staff and customers) only through Payload's built-in auth. No hand-written password hashing, sessions or tokens. Staff (Users) and customers (Customers) are separate collections; only Users can open `/admin`.
- Login, sign-up, forgot-password and verify routes are rate-limited; sign-up and forgot-password also use Turnstile. Error messages never reveal whether an email has an account.
- Secrets only in `.env.local` and Vercel environment settings; never in `NEXT_PUBLIC_` variables or code.
- Security headers: Content-Security-Policy (allow only Razorpay, PayPal, Turnstile, analytics, our storage), HSTS, `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy.
- zod validation on every API input. Rate limits on login, enquiry, checkout, verify, order lookup and download routes.
- Uploads checked, re-encoded and stripped of EXIF.
- Backups: Supabase daily + weekly export to separate private storage; a restore test before launch and every quarter.
- Private GitHub repo, secret scanning and push protection on, Dependabot alerts on.

## 19. Emails (Resend)

Confirm your email, password reset, account deleted, order received (pending, with "complete payment" link), payment confirmed + receipt, PDF ready (download link to the order page, never the file itself), shipped (courier + tracking), enrolment confirmed (batch details), instalment due and reminder, waitlist spot opened, order links resent, enquiry received (to the customer) and new enquiry (to the founder). Every email in the buyer's chosen language where a translation exists. Plain, short, branded per brand of the main item.

## 20. Acceptance criteria (the site is ready to launch when all are true)

**Buying**
- [ ] A buyer in India buys a hard-copy workbook with Razorpay test mode; the order goes `pending → paid` only after the webhook; the founder gets an "order to post" entry; marking it shipped emails tracking details.
- [ ] A buyer buys a PDF; the downloaded file shows their name, email and order number on every page; the link stops working after 15 minutes; the 6th download (with max 5) is refused.
- [ ] Changing the price in the browser's network request has no effect on the amount charged.
- [ ] Sending the same webhook twice fulfils once (one email, one PDF, one seat).
- [ ] Turning off the webhook for a test payment still ends with a `paid` order within 15 minutes (reconciliation).
- [ ] An international buyer pays with PayPal sandbox in USD; a hard copy to a country without a shipping zone is blocked with a friendly message.
- [ ] A hard copy shipped abroad is charged International prices even if the switch says India.

**Courses**
- [ ] A parent picks a batch, sees seats left, and must add one of the allowed workbook variants; it can't be removed.
- [ ] Two browsers racing for the last seat: only one gets it; the other sees "Full" or the waitlist.
- [ ] An unpaid hold frees the seat after 15 minutes.
- [ ] A month-2 instalment link is emailed before the due date and paying it updates `monthsPaid`.
- [ ] Batch times show in IST and in the visitor's local time abroad.

**Accounts**
- [ ] A guest can buy and enrol without ever creating an account.
- [ ] A parent signs up, confirms their email, adds a child profile, enrols that child, sees the order and fees due on `/account`, re-downloads a PDF and pays a month-2 instalment from the dashboard.
- [ ] Earlier guest orders with the same email appear in the account after the email is confirmed; nothing links to an unconfirmed account.
- [ ] Customer A can't see customer B's orders, children, downloads or enrolments through any page, Payload REST/GraphQL call or download link (tests).
- [ ] A customer login can't open `/admin` (test).
- [ ] Five wrong passwords lock the account for 10 minutes; the reset link expires; login and reset messages don't reveal whether an email exists.
- [ ] A guest cart merges into the account cart on login without duplicating PDFs or dropping a required workbook.
- [ ] "Delete my account" removes profile, children, addresses and cart; past orders stay only as the tax rule requires.

**Content and admin**
- [ ] The founder (Editor or Owner) publishes a blog post, an event and a testimonial without help, from her phone.
- [ ] A testimonial without a consent record can't be published; withdrawing consent unpublishes it.
- [ ] Each role can do exactly what the table in section 13 says, proven by tests.
- [ ] Every price and shipping rate can be changed in admin, and the launch check lists any still unconfirmed.

**Languages, design, performance**
- [ ] The language switch works on every page; untranslated pages fall back to English with a note.
- [ ] Tamil and Hindi text render correctly (no broken conjuncts or boxes) on Android Chrome and iOS Safari.
- [ ] Each brand's signature interaction works in Full tier, and Lite tier shows the fallback; reduced motion is respected.
- [ ] Lighthouse mobile scores meet section 15 on home, a product page, a course page and the Modern Kannamma page.

**Security, SEO, operations**
- [ ] Security headers score A on securityheaders.com; no secrets in the client bundle (checked by a script).
- [ ] Old OpenCart URLs return 301 to the right new pages.
- [ ] Structured data passes Google's Rich Results Test for a product, a course and an event.
- [ ] A backup restore to a test project has been done and written up in `DECISIONS.md`.
- [ ] Sentry receives a test error with no personal data in it; the uptime monitor alerts the founder's phone.
- [ ] No bank account or UPI details appear anywhere on the site (search the build output).

## 21. Confirm with the founder (seed these as **unconfirmed**)

Seed the database with the figures below, each price with `confirmed = false`. The admin shows a yellow "Confirm with Maimoon" badge on every unconfirmed price, and the launch check fails while any **live** price is unconfirmed.

### Figures as given

| Item | Figure given | Source |
|---|---|---|
| Handwriting classes (English / Tamil / Hindi) | ₹2,499 per month, 3-month course | Academy poster |
| Language & Academic Basics (English / Tamil / Maths / Hindi) | ₹2,299 per month, 3 months | Academy poster |
| Drawing classes | ₹1,499 per month, 3 months | Academy poster |
| Schedule (poster courses) | 3 classes a week, 1.5 h each, alternate days, online and offline | Academy poster |
| English Handwriting Workbook | ₹1,800 (mandatory) | Academy poster |
| Tamil Handwriting Workbook | ₹1,800 (mandatory) | Academy poster |
| Drawing Workbook | ₹1,600 (mandatory) | Academy poster |
| Language Basics Workbooks (English / Tamil / Maths / Hindi) | ₹1,600 each (mandatory) | Academy poster |
| Phonics Launchpad: English Basics (Read & Write Fluent) | ₹2,299 course fee, 2 months, 4 phases, includes a reading fluency workshop | Phonics flyer |
| Phonics Launchpad workbook (92 pages, printed) | ₹1,599 (mandatory) | Phonics flyer |
| Phonics schedule | Tue/Thu/Fri or Mon/Wed/Fri, 6:30–8:00 pm | Phonics flyer |
| Kids Handwriting cum Hand-Lettering Workshop | ₹2,499 per month, 2-month package, Tue/Thu/Fri, online and offline | Workshop flyer |
| Workshop Workbook 1, hard copy (straight + slanting) | ₹1,800 | Workshop flyer |
| Workshop Workbook 2, hard copy (one style) | ₹1,500 | Workshop flyer |
| Workshop Workbook PDF | ₹1,299 | Workshop flyer |
| Packing and shipping | ₹180 | Workshop flyer |
| Kit contents | ~70-page workbook, pencil, eraser, ruler, tracing sheets, rainbow name card, sketch pens, freebies | Workshop flyer |
| Hindi Prachar Sabha coaching | "Fees vary per exam" | Academy poster |
| Fees policy | Paid before class starts, non-refundable; refund policy live on Razorpay | Founder |

### Questions to settle (each one changes a setting, not code)

1. **Handwriting course length:** the poster says a 3-month course at ₹2,499/month; the workshop flyer says a 2-month package at ₹2,499/month. Are these two different courses, or one course that changed?
2. **Phonics fee:** is ₹2,299 per month or for the whole 2 months? Is Phonics Launchpad part of "Language & Academic Basics" (also ₹2,299/month) or separate?
3. **Handwriting workbooks:** is the poster's "English Handwriting Workbook ₹1,800" the same as the workshop's "Workbook 1 (straight + slanting) ₹1,800"? Where does "Workbook 2 (one style) ₹1,500" fit? Is there a Hindi handwriting workbook, and its price?
4. **Language Basics vs Phonics workbook:** ₹1,600 (poster) vs ₹1,599 (92-page Phonics workbook). Same book? And is the "Creative Learning English-Vinglish Workbook" in the kit photo one of these?
5. **Page count:** ~70 pages (kit) vs 92 pages (Phonics). Which workbooks have which?
6. **PDF versions:** which workbooks are sold as PDF, at what price? Does a PDF satisfy the "mandatory workbook" rule for a course?
7. **Shipping:** is ₹180 per order or per workbook, and is it the same everywhere in India? What should international shipping cost, by zone? Which courier?
8. **Schedules:** "alternate days" vs Tue/Thu/Fri vs Mon/Wed/Fri. What batches will run first, at what times, with how many seats each?
9. **International prices:** what should each course and workbook cost in USD? (None given yet.) Same course fee for online students abroad?
10. **Region rule for PDFs and online courses:** is it fine that someone abroad can choose India prices for PDFs and online classes, or should the payment card's country decide?
11. **Already own the workbook:** can a sibling or a returning student skip the mandatory workbook?
12. **Pay in full:** offer paying the whole course upfront? With a discount?
13. **Online vs offline:** same fee for both?
14. **Brand of each course:** handwriting and drawing under Passion Scribbles or MP Tutoring Academy (the poster puts everything under the Academy)?
15. **Faux & Brush Calligraphy workbook:** price, format, and is it on sale at launch?
16. **Clarity Call Sessions (Modern Kannamma):** paid booking or enquiry only? Price?
17. **GST:** is the business GST-registered? Invoice details?
18. **Refund policy text:** copy it exactly from her Razorpay account.
19. **Kolam motif** for Modern Kannamma: yes, or another motif?
20. **WhatsApp number** for the site button, and the address line to show on the contact page.
21. **Consent:** which existing testimonials have consent, and how was it given?
22. **Poster spelling:** the site uses "Modern Kannamma"; update the poster next time it's printed.

## 22. Not now (leave room, don't build)

- LMS course access, separate logins for older students under a parent account, mobile app (MP Academy: TNPSC/UPSC, spoken English). They'll reuse the Customers accounts.
- Google or phone-OTP sign-in (email and password only at launch).
- Automatic recurring card debits (Razorpay Subscriptions).
- Paid event tickets (events start as enquiry or free sign-up).
- Coupons, gift cards, reviews, wishlists.
- Separate domains for MP Tutoring Academy and Modern Kannamma.
- Championship registration and certificates (their own phase; see `docs/03` and `docs/04`).

---
