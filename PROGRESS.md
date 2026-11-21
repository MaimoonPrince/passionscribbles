# PROGRESS.md

Where the build stands. The AI updates this at the end of every session; the human checks it. Newest notes at the top of each section.

## Current phase

**Redesign phase R4 built and checked (20 Nov 2026); waiting on the human's phone scroll test. Next: R5, bag, checkout and the two payment paths 🔴** (or R2 first, once the handwriting recording arrives). R2 is paused: steps 1–2 done; the hero still, scroll replay and Lite mode wait for a real handwriting recording.

`docs/05` replaces the customer-facing design in phases 3, 8 and 9 of `docs/03` and changes the order flow in phase 4. Decisions D-014 to D-021 record what changed.

## Redesign checklist (docs/05)

- [x] R0. Still mockups: `docs/mockups/home-v2.html` and `docs/mockups/invoice-v1.html`. Approved by the human on 14 Nov 2026 ("Approve both", given in the planning session and relayed here). These two files are the visual reference for R1 onwards; the hero button wording ("See the workbooks", "Find a class") and the line "Calligrapher · handwriting coach · tutor" were accepted with them.
- [x] R1. Tokens, type, shell (14 Nov 2026): tokens and radii, grain, Anek fonts, Settings global, /en /ta /hi routing and copy files, header, footer, language switch, placeholder, coming-soon pages. Lighthouse accessibility 100 on /en, /ta, /en/modern-kannamma; Tamil labels doubled at 360px break nothing.
- [~] R2. The handwriting hero: paused 20 Nov 2026 at the human's request until the recording exists. Done: handwriting maths (176a293), Handwriting global + GET /api/handwriting (daa478f). Built but NOT committed (awaiting review): the staff recorder at /tools/handwriting and POST /api/handwriting/save. A shareable recorder for the founder is a private Claude artifact (https://claude.ai/artifact/ThvCi57594Ge64chZf3KY8); she copies her strokes into WhatsApp. To do when the recording arrives: load it, then the still, the scroll replay, Lite mode and the R2 checks.
- [x] R3. The listing and product pages (20 Nov 2026): content in en/ta/hi; workbook fields, Courses and Batches with published-only access (reviewed); sample catalogue (`pnpm seed`); card, tabs, /workbooks, /courses; workbook and course pages with sticky buy box, pickers, batch picker, phone bottom bar; 308 from /shop. Keyboard tabs, Tamil at 360px (strings doubled), Lighthouse accessibility 100 on five pages.
- [~] R4. Home sections and scroll motion (20 Nov 2026): Home global in admin (staff-only); the eleven home sections, still, in the 6.2 order with placeholders and `[to confirm]` where content is missing; Lite mode before first paint; scroll motion (reel by scroll, promise word by word, stacking reasons, section entrances, Lenis, sliding tab pill); before/after slider. Section 14 items 4, 5, 6 checked; item 11 by `?lite=1` and the lite unit tests (the browser can't emulate reduced motion). First-load JS ~145 KB on /en (budget 170). Lighthouse mobile: /en perf 96 a11y 100, /ta perf 90–98 a11y 100, /en/workbooks perf 100 a11y 100. Left: the human scrolls it on a real Android phone.
- [ ] R5. Bag, checkout and the two payment paths 🔴
- [ ] R6. Invoice and labels 🔴
- [ ] R7. Content pages
- [ ] R8. Quality gate

## Build checklist (docs/03; phases 3, 8 and 9 are replaced by the redesign)

- [x] 0. Setup (GitHub repo private, CI green on GitHub; Vercel preview live, see phase 1 step 10)
- [~] 1. Walking skeleton: steps 1–7 and 9 done; step 8 (Sentry) built but not committed; step 10 (Vercel preview) done 21 Nov 2026: https://passionscribbles-32f9.vercel.app (Mumbai region, same Supabase database as local dev; checked: pages 200, /api/health ok, anonymous Users/Home/Settings/Handwriting reads 403, headers present). Every *.vercel.app address sends `X-Robots-Tag: noindex, nofollow`; the real domain never does. Vercel uses the Supabase transaction pooler (port 6543, D-029); the duplicate Vercel project is deleted
- [ ] 2. Content model and admin
- [ ] 4. Shop and Razorpay 🔴 (order flow changed by D-016; built as R5)
- [ ] 5. PDF workbooks 🔴
- [ ] 6. Courses, batches and the workbook bundle 🔴
- [ ] 6b. Customer accounts 🔴
- [ ] 7. International (USD, Razorpay International, PayPal) 🔴
- [ ] 10. Hardening, SEO and launch 🔴
- [ ] 11. Championship 🔴
- [ ] 12. MP Academy LMS and app (decide first)
- Later: 9. 3D layer (postponed by D-020)

## Done recently

- R4 (20 Nov 2026), commits 3bd7dda…7cc7eb2 (phone check by the human still to do).
- R3 (20 Nov 2026), commits 81bd975…35f29a2.
- R1 (14 Nov 2026), commits 696eefb…eab5561. See the session log.
- R0 mockups approved (14 Nov 2026).
- Phase 1 (7 Nov 2026): staff roles (owner, editor, fulfilment) with access tests; minimal Products; home list and `/shop/[slug]`; `/api/health`; server-side checkout pricing stub; baseline security headers; Playwright shop test with a throwaway Postgres in CI; `zod` and `@sentry/nextjs` added (D-013).
- Phase 0 (7 Nov 2026): repo, Payload 3.93 + Next.js 16.3 starter, Tailwind 4 + shadcn/ui, CI, Supabase (Mumbai) connected.

## Next step

- Human: scroll the home page on an Android phone (same Wi-Fi, `pnpm dev`, then http://192.168.1.4:3000/en). Check the reel stops when you stop, the words resolve, the cards stack, and nothing jumps. Also try it with the phone's "Remove animations" setting on: the page should be complete and still.
- AI: R5 plan (bag, checkout, the two payment paths 🔴), after the human confirms.

## Waiting on the human

- The R4 phone scroll test (see Next step).
- Fill admin → Home page (promise paragraph, three reasons, featured offer, Maimoon's portrait and story, FAQ); until then the home page shows placeholders and `[to confirm]`.
- The handwriting recording (send the copied text from the shared recorder); then R2 resumes.
- Review of the parked recorder code (src/app/(tools), src/app/api/handwriting/save, src/components/handwriting, src/lib/handwriting/save.ts, its test, src/content/copy/tools.ts).
- A native Tamil reader and a native Hindi reader for `src/content/copy/ta.ts` and `hi.ts` (AI drafts).
- Fill admin → Settings (WhatsApp number, email, social links, seller name and FROM address) when the founder form comes back.
- Review and commit (or drop) the Sentry step from phase 1: `src/instrumentation.ts`, `src/lib/sentry-scrub.ts`, `tests/unit/lib/sentry-scrub.test.ts`.
- `git push` for new commits (the AI does not push). The repo is now https://github.com/MaimoonPrince/passionscribbles (D-027); main was pushed up to d5b2e74 on 20 Nov 2026. In this terminal, git may still offer the saved Techmyst login: if a push is refused, run `gh auth setup-git` once while MaimoonPrince is the active `gh` account.
- Create the first Owner account at http://localhost:3000/admin.
- Sentry project DSN in `.env.local` (`SENTRY_DSN=...`), if Sentry stays.
- Hosting choice before launch (D-019, to confirm).

## Waiting on the founder

- The details form: `docs/07-founder-form.md` (business details, numbers, workbooks, courses, shipping, her words, testimonials with consent, decisions).
- The handwriting recording (`docs/06`, step 2) and her logo files.

## Blockers

- (none)

## Follow-ups noticed (not done)

- The Vercel site and local `pnpm dev` share one Supabase database (the real one). Before launch, give production its own database and switch to migrations (see the push-mode note below).
- Anyone you share the Vercel link with sees placeholder content; that is expected for now.

- The parked recorder's second root layout (src/app/(tools)/layout.tsx) breaks `pnpm build` locally (Turbopack can't resolve the next/font module there). It is uncommitted, so CI is unaffected; fix it (share fonts differently or move the tool under the main layout) before committing the recorder.
- The language switch's "EN" link is named "English" for screen readers; Lighthouse flags this (zero weight) as label-content-name-mismatch. Make the name start with the visible text.
- The before/after wall shows placeholder pairs; real pairs need consent records (R7).
- Lenis's chunk costs ~80 ms of script time on a mobile Lighthouse run; watch it in R8.
- "Add to bag" is shown disabled with "Online ordering opens soon" until R5.
- Course batch rows (seats left / Full) are unit-tested but not seen on screen: no real batches exist yet and inventing dates is not allowed.
- Translated content falls back to English until Tamil and Hindi versions are entered in admin (e.g. course length "2 months").
- Nav, footer and bag links point at pages built in R3, R5 and R7; until then they 404. The old /shop/[slug] address 404s until R3 adds its 308.
- The `shadcn` and `tw-animate-css` packages are no longer imported by our CSS; remove them (and the unused shadcn button) once R3 confirms nothing needs them.
- Supabase free projects pause after 7 days without traffic (it paused once, 14 Nov). Until the site is hosted with an uptime ping on /api/health, expect to press Restore after quiet weeks.
- Payload dev "push" mode changes the Supabase schema automatically while developing. Before launch, switch to migrations (`pnpm payload migrate:create`) and use a separate database for tests and production.
- `PAYLOAD_SECRET` generated by the starter is 24 characters; use a longer one (48+) in any hosted environment.
- GitHub secret scanning is not available on this private personal repo; propose a free secret check in CI.
- Playwright's browser can't start inside the AI's sandbox on this machine; browser tests are verified on GitHub CI.

## Session log

| Date | Phase / step | What happened | Checks run | Commit |
|---|---|---|---|---|
| 2026-11-21 | Phase 1 step 10 | Vercel preview live; noindex on *.vercel.app; commits authored as MaimoonPrince; database connection limit fixed by the transaction pooler | `pnpm check`, live page/health/header/403 probes, Supabase pooler logs | 6eaac84…(this commit) |
| 2026-11-20 | R4 | Home global, home sections, Lite mode, motion maths, scroll motion, Lenis, tab pill, before/after slider | `pnpm check` (208 tests), clean-worktree build, first-load JS measured, Lighthouse mobile ×3 (+2 reruns), 360px Tamil, keyboard tabs and slider, `?lite=1` | 3bd7dda…7cc7eb2 |
| 2026-11-20 | R3 | Localization, catalogue fields, courses/batches, seed, listing, product pages, 308 | `pnpm check` (166 tests), clean-worktree build, live access probes, keyboard, 360/1280px, doubled Tamil, Lighthouse a11y 100 ×5 | 81bd975…35f29a2 |
| 2026-11-14 | R1 | Tokens, grain, fonts, Settings, i18n routing, shell, placeholder, coming-soon pages | `pnpm check` (85 tests), build, live route/403 checks, 360/1280px, doubled-Tamil test, Lighthouse a11y 100 ×3 | 696eefb…eab5561 |
| 2026-11-14 | R0 | Still mockups for home and A4 invoice; approved | Colour/radius audit, 360 px + 1280 px, headless Edge print to A4 PDF | (this commit) |
| 2026-11-07 | Phase 1 | Roles, products, pages, health, checkout stub, headers, e2e | `pnpm check` (44 tests), build, live route checks | 5c83e9d…244cfb0 |
| 2026-11-07 | Phase 0 | Repo, starter, Tailwind/shadcn, CI file, Vercel region; Supabase connected | `pnpm check`, `pnpm build`, `/admin` opens on Supabase | fde3f71…caebab0 |
