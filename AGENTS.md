# AGENTS.md: how to work on passionscribbles.com

Rules for any AI coding tool (Claude Code, Codex, Cursor, Copilot and others) and for humans. Claude Code reads this through `CLAUDE.md`.

## What this project is

The website and shop for Passion Scribbles (parent brand), MP Tutoring Academy and Modern Kannamma, founded by Maimoon Prince in Chennai. It sells handwriting workbooks (printed and PDF) and course enrolments in batches, to parents in India and abroad, in English, Tamil and Hindi.

- Full specification: `docs/02-master-prompt.md`
- Stack and security plan: `docs/01-tech-stack-and-security.md`
- Build order: `docs/03-phase-prompts.md`
- Where we are: `PROGRESS.md` · Why things are the way they are: `DECISIONS.md`

Read `PROGRESS.md` and `DECISIONS.md` at the start of every session.

## The four working rules

1. **Think before coding.** For anything bigger than a one-line fix, reply first with: your understanding of the goal, a numbered list of small steps each with its own check, and anything unclear or risky. Wait for a "go". If something is unclear, ask; don't guess.
2. **Simplicity first.** Write the smallest thing that meets the goal. No speculative features, no abstractions for one use, no new layers. Three similar lines beat a clever helper.
3. **Surgical changes.** Touch only what the task needs. Don't rename, reformat, reorder or "improve" code you weren't asked to change. If you notice something else that needs fixing, list it as a follow-up instead of doing it.
4. **Goal-driven checks.** Every task ends with proof: a passing test, `pnpm check`, a page that opens, a test payment that ends `paid`. Say exactly what you ran and what happened. Never say "should work".

## Small steps and commits

- One step = one idea = one commit. Aim for diffs a person can read in five minutes; stop and split anything over ~300 changed lines.
- After each step: run `pnpm check` (and `pnpm test:e2e` if the step touched a user flow), show a short summary of the diff, and commit only when the checks pass and the human agrees.
- Commit messages: `type(area): what changed` (types: feat, fix, test, refactor, docs, chore). Example: `feat(checkout): recompute prices on the server`.
- Never commit with failing checks. Never skip hooks. Never rewrite pushed history.
- Build the end-to-end path first, thin, then thicken it. A working ugly path beats a beautiful half.

## Autonomy zones

| Zone | Areas | How you work |
|---|---|---|
| 🟢 Green | Page layout, styling, copy, components, translations, content pages | Plan briefly, build, show the result |
| 🟡 Amber | Payload collections and migrations, access rules for content, emails, SEO, redirects, 3D | Plan and wait for "go"; one migration per commit; tests for access rules |
| 🔴 Red | **Payments, webhooks, order states, prices and totals, PDF delivery and signed links, staff and customer login, account linking, roles and access to orders/children/consent/customer data, secrets, security headers, rate limits** | Plan in detail and wait for "go". Write the tests first. Smallest possible diffs. The human reads every line. No "while I'm here" changes. Never disable a check to make something pass. |

When in doubt, treat it as red.

## Security rules (always)

- **Card details never touch our code.** Razorpay Checkout and PayPal collect them.
- **Prices come only from the database**, recomputed on the server for every checkout. Ignore any amount sent by the browser.
- **Webhooks are the final word on payment.** Verify the signature on the raw body, store the event ID, ignore repeats, check amount and currency.
- **Order status changes only in server code**, through the one state-machine module. Fulfilment runs only on `pending → paid`.
- **No hand-written login code.** Staff and customers both log in only through Payload's built-in auth, in separate collections: `Users` (staff, the only ones who can open `/admin`) and `Customers` (parents). Never write your own password hashing, sessions or tokens.
- **Customers see only their own data.** Every customer-facing read is filtered to the logged-in customer, and tests prove customer A can't reach customer B's orders, children, enrolments or downloads through pages, the REST API or GraphQL.
- **Guest checkout always works.** An account is never required to buy or enrol.
- **The browser never talks to the database or private storage.** No database or service keys in client code.
- **Secrets only in `.env.local` and Vercel settings.** Never in code, logs, tests or `NEXT_PUBLIC_` variables. Use `.env.example` for names only.
- **Validate every input on the server with zod.** Rate-limit login, checkout, verify, downloads, order lookup and enquiries.
- **Children's data:** collect the minimum; never put names, emails or phones in URLs, logs, analytics or Sentry; no testimonial without a consent record.
- **Never put bank account or UPI details anywhere in the site.**
- PDFs live in the private bucket and are delivered only as watermarked copies through links that expire.

## New packages

AI tools sometimes invent package names, and attackers register those names. Before adding **any** npm package:

1. Say why it's needed and why existing code or the platform can't do it.
2. Give the exact name and link to its npm page and repository.
3. Check and report: weekly downloads, last publish date (within about 12 months), open issues, licence, whether it's from a known maintainer.
4. Wait for the human's "yes". Then add it with an exact version and record it in `DECISIONS.md`.

Prefer what's already in the stack: Next.js, Payload CMS 3 and its official plugins, Tailwind CSS, shadcn/ui, zod, three.js, React Three Fiber, drei, GSAP, Resend, Sentry, Vitest, Playwright.

## Conventions

- **Language:** TypeScript strict. No `any` without a comment saying why.
- **Money:** whole numbers in the smallest unit (paise, cents). Never floats. Format only at display time.
- **Time:** store in UTC; batch times are defined in Asia/Kolkata and shown in IST plus the visitor's local time.
- **Text:** no user-facing strings in components; use the message files (`en`, `ta`, `hi`). Content comes from Payload.
- **Brand names:** "Passion Scribbles", "MP Tutoring Academy", "Modern Kannamma" (double m). Founder: Maimoon Prince.
- **Design:** colours, fonts and spacing only from each brand's tokens. One heavy effect per screen; none on cart, checkout, order or admin pages. Respect `prefers-reduced-motion`. Never copy the reference demos or another brand's look.
- **Performance budget:** first-load JS under 170 KB compressed per page; 3D loaded later and under 600 KB; Lighthouse mobile Performance ≥ 90. Check with the bundle report before adding weight.
- **Data:** schema changes only through Payload migrations, one per commit, never edited after they've run in production.
- **Tests:** Vitest for logic (prices, shipping, state machine, signatures, access rules); Playwright for flows (buy, enrol, download). Payment and access code is not done without tests.
- **Files:** follow the folder layout already in the repo. Don't create new top-level folders without asking.

## Commands

```
pnpm dev            # run locally
pnpm check          # typecheck + lint + unit tests (must pass before every commit)
pnpm test           # unit tests (tests/unit, no database)
pnpm test:int       # integration tests (tests/int, need a test database)
pnpm test:e2e       # Playwright flows
pnpm build          # production build
pnpm payload migrate:create   # new migration after a schema change
pnpm payload migrate          # apply migrations
pnpm seed                     # sample workbooks and courses for development (re-runnable, never deletes)
```

(Update this list in the same commit if a command changes.)

## Things you must ask before doing

- Anything that costs money, creates an account, or sends a real email/SMS/WhatsApp to a real person.
- Adding a package, a new service or a new environment variable.
- Changing the data model of Orders, Enrolments, PaymentEvents, Downloads, ConsentRecords, Customers or ChildProfiles.
- Touching anything in the 🔴 zone not named in the current task.
- Deleting data, files or migrations.

## At the end of every session

1. Update `PROGRESS.md`: what's done, what's next, any blockers, anything the human must do.
2. Add a dated entry to `DECISIONS.md` for every decision made (what, why, what we didn't choose).
3. List follow-ups you noticed but didn't do.
4. Commit.
