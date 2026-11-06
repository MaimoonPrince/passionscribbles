# Passion Scribbles: which tech to use, and how to keep it safe

Written 6 Nov 2026. Prices are approximate. Check each vendor's pricing page before you sign up.

## What the site has to handle

- A shop with physical workbooks (shipped in India and abroad) and PDF workbooks (downloaded).
- Course enrolment with batches, seat limits and a mandatory workbook bundled in.
- Razorpay for India, plus international payments (Razorpay International and PayPal).
- Different prices for India and abroad.
- English, Tamil and Hindi, with a language switch.
- An admin screen the founder can use herself: products, prices, courses, batches, blogs, events, testimonials, orders.
- Three brand sections: Passion Scribbles (parent), MP Tutoring Academy and Modern Kannamma.
- An interactive 3D layer that still works on cheap Android phones.
- Later: a championship with paid entries, an LMS and an app.
- Children's data (names, ages, handwriting photos), which the law treats with extra care.

## The four options, compared

| | A. Custom Next.js + Payload CMS + Postgres | B. Shopify + custom theme | C. WordPress + WooCommerce | D. Stay on OpenCart |
|---|---|---|---|---|
| Payment security | Strong if done right: card data never touches your server (Razorpay/PayPal hosted checkout) | Strongest: Shopify carries it | Depends on plugins and updates | Weak: the theme runs jQuery 2.1.1 (2014) |
| Who patches security holes | You (small surface, framework-maintained auth) | Shopify | You, across 20–40 plugins | You, on an old stack |
| 3D and custom interaction | Full freedom | Limited by the theme system; full freedom only with headless (more cost) | Awkward, slow page builders | Very hard |
| Courses + batches + seat limits | Built to fit | Needs paid apps | Needs paid plugins | Needs custom PHP |
| PDF watermark per buyer | Built in, free | Paid app | Paid plugin | Custom PHP |
| English / Tamil / Hindi | Built into Payload (field-level translation) | Free Shopify app | Plugin (WPML is paid) | Basic |
| Admin for a non-technical founder | Good (Payload admin, customised to her words) | Excellent | Good but cluttered | Clunky |
| Monthly cost | ~₹4,000–5,000 | ~₹2,000 plan + ₹2,000–5,000 in apps | ~₹1,500 hosting + paid plugins | Current hosting |
| Building with an AI tool | Very good: AI tools know Next.js best | Medium: Liquid themes are niche | Medium | Poor |
| Grows into LMS + app later | Same database and API serve the app | Separate system needed | Separate system needed | No |
| Lock-in | Low (open source, your database) | High | Low | Low |

## Recommendation: option A

**Next.js (front end and server) + Payload CMS 3 (admin and data, installed inside the same Next.js app) + Postgres on Supabase (Mumbai region) + Razorpay and PayPal hosted checkouts, hosted on Vercel (Mumbai functions).**

Why this is the safest bet *for this project*:

1. **Card details never reach your code.** Razorpay Checkout and PayPal Checkout collect them on their own pages and popups. Your server only creates an order, then checks a signed result. That removes the biggest risk.
2. **You don't write login or admin code by hand.** Payload ships admin login, lockout after failed attempts, roles and access rules. Vibe-coded login screens are where most small-site breaches start, and here the AI never writes one.
3. **The browser never talks to the database.** Every read and write goes through server code that checks who is asking. No database keys in the browser at all.
4. **One small codebase.** Fewer moving parts than 30 WordPress plugins, each with its own update cycle.
5. **It grows.** The same Postgres database and API later feed the MP Academy LMS, the app and the championship. Nothing gets thrown away.

Runner-up: **Shopify** if you decide you never want to own security. You'd give up most of the 3D freedom and pay for apps for courses, batches and PDF watermarks. Pick it only if the custom build stalls.

Don't pick: staying on OpenCart (old, unpatched libraries, nothing real to keep), or WordPress (most attacked platform; a 3D site on it would be slow).

## The stack, piece by piece

| Job | Tool | Why |
|---|---|---|
| Framework | Next.js (App Router, TypeScript, Tailwind CSS, shadcn/ui) | AI tools write it well; server code and pages in one place |
| Admin + content + data rules | Payload CMS 3 | Admin screen, roles, drafts, media, en/ta/hi translation fields, access control in code |
| Database | Postgres on Supabase, Mumbai region | Close to Indian customers; daily backups on the Pro plan |
| File storage | Supabase Storage via Payload's S3 adapter. Public bucket for images, **private** bucket for PDFs | PDFs are only reachable through short-lived signed links |
| 3D | three.js + React Three Fiber + drei; GSAP for scroll animation | Standard, well documented, lazy-loaded |
| Payments, India | Razorpay Standard Checkout (Orders API + webhooks) | Account already active |
| Payments, abroad | Razorpay international cards / multi-currency (if activated on her account) **and** PayPal Checkout | Two ways to pay; PayPal is the one NRI parents trust most |
| Email | Resend (free tier: 3,000 emails/month to start) | Order, download, batch and reminder emails |
| Bot protection on forms | Cloudflare Turnstile (free) | Stops spam enquiries and fake sign-ups |
| Errors | Sentry (free tier) | Shows bugs before customers complain |
| Uptime | UptimeRobot or Better Stack (free tier) | Alerts if the site goes down |
| Analytics | Google Analytics 4 + Meta Pixel, loaded only after cookie consent; Vercel Speed Insights | Ads measurement without breaking privacy rules |
| Hosting | Vercel Pro (the free Hobby plan doesn't allow commercial sites) | Preview link for every change, Mumbai functions, built-in firewall |
| DNS | Cloudflare DNS (free), DNS-only mode in front of Vercel | Fast, free, easy to move later |

## Monthly cost estimate

| Item | Approx. per month |
|---|---|
| Vercel Pro ($20) | ₹1,800 |
| Supabase Pro ($25) | ₹2,200 |
| Resend, Sentry, Turnstile, UptimeRobot, Cloudflare | ₹0 at the start |
| Domain (already owned) | ~₹100 averaged |
| **Total fixed** | **~₹4,100** |
| Razorpay fees | ~2% per domestic payment; higher for international cards |
| PayPal fees | ~4–5% + a fixed fee per international payment |
| One-time: 3D models / illustration commissions | ₹5,000–25,000, only if needed |

That leaves ₹1,000–4,000 a month inside the ₹5–8k budget for later items: paid email volume, WhatsApp Business API, or a Shiprocket plan.

## Security plan

### 1. Payments (highest risk)
- The server works out every price from the database. Never trust an amount sent by the browser.
- Flow: server creates a Razorpay order → customer pays in Razorpay's popup → the server verifies the signature → **the webhook (`payment.captured`) is the final word** that money arrived.
- Webhooks: verify the signature with the webhook secret, store each event id and ignore repeats (so a replayed webhook can't fulfil twice).
- Orders move through fixed states: `pending → paid → fulfilled / shipped → delivered`, or `failed / refunded`. Only server code changes them.
- PayPal: create and capture the order on the server; confirm with the PayPal webhook.
- Test everything with Razorpay test keys and the PayPal sandbox before going live. Live keys go into Vercel only on launch day.
- **Remove raw bank account and UPI details from the website.** They're widely shared on social media today. On the site, Razorpay alone is cleaner, gives automatic receipts, and stops anyone copying "pay to this account" posts to impersonate her.

### 2. PDF workbooks (piracy)
- PDFs sit in a private bucket. No public link exists.
- After payment the server makes a **personal copy**: the buyer's name, email and order number on every page footer, plus hidden metadata.
- Download links expire after 15 minutes, and each order allows a fixed number of downloads (for example 5, editable in admin). The buyer can ask for a fresh link from their order page or email.
- Watermarking won't stop every leak, but it shows who leaked a copy, and that stops most people from sharing.

### 3. Admin screen
- Separate admin accounts for each person. No shared login. Roles: **Owner** (everything), **Editor** (blogs, events, testimonials, products; no customer exports), **Fulfilment** (orders and shipping only).
- Payload's built-in lockout: 5 failed attempts → 10-minute lock. Long passphrases. Add two-factor login if a maintained Payload plugin exists when you build; if not, add a Vercel Firewall rate limit on `/admin`.
- A log of who changed prices, orders or refunds, and when.

### 4. Children's and parents' data (law: DPDP Act 2023 and its Rules)
- Collect the minimum: parent name, phone, email, address for shipping; the child's first name, age or grade only when a course needs it.
- A consent checkbox at checkout and enrolment (stored with date and time), worded in plain language and linked to the privacy policy.
- **Testimonial consent record** for every before/after photo, video or quote: which child, what may be shown (work only / work + first name / face), where (website / social), the date, and how it was given. The admin won't publish a testimonial without one.
- A "remove my child's photo" request option in the privacy policy, handled within a set number of days.
- Never put names or phone numbers in URLs.

### 5. Secrets and code
- All keys only in `.env.local` and Vercel environment settings. Never in code, never in `NEXT_PUBLIC_` variables.
- GitHub: private repo, secret scanning and push protection on, Dependabot alerts on.
- Vibe-coding rule: **the AI may not add a new npm package without you checking it exists, is popular and is maintained.** AI tools sometimes invent package names, and attackers register those names.

### 6. Website hardening
- Security headers: Content-Security-Policy (allow only Razorpay, PayPal, Turnstile, analytics), HSTS, `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy.
- Validate every form and API input on the server (zod).
- Rate limits on login, enquiry, checkout and download endpoints (Vercel Firewall rules).
- Uploads: check type and size, re-encode images, strip location data from photos (EXIF). That matters for children's photos.

### 7. Backups and recovery
- Supabase daily backups (Pro plan) **plus** a weekly database export to a separate place (a GitHub Action to a private storage bucket).
- Once before launch and once a quarter, restore a backup to a test project to prove it works.

### 8. Watching it
- Sentry for errors, an uptime alert to the founder's and your phones, and a weekly look at failed payments in the Razorpay dashboard.

## Moving off the current site

- Nothing on the current store is worth migrating except the founder's story text and logo. Check the OpenCart admin for any real customer list or orders first and export them if they exist.
- Build the new site on a Vercel preview URL. Switch DNS only when the launch checklist passes.
- Redirect old OpenCart URLs (`/index.php?route=...`, `/about_us`, `/privacy`, `/terms`, `/delivery`) to the matching new pages with permanent (301) redirects.
- Keep the old hosting for 30 days after the switch, then cancel it.
