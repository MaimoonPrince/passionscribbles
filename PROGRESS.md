# PROGRESS.md

Where the build stands. The AI updates this at the end of every session; the human checks it. Newest notes at the top of each section.

## Current phase

**R11 (creative refresh, docs/10) started 30 Dec 2026 on the branch `r11-creative`: steps 1 to 3 done (speed baseline, skills, wallpaper on the home page), then two things the owner asked for the same day: a light, painted top section and a light/dark switch on every page. The owner said yes to those, and step 4 (less formal, no "[to confirm]" labels; D-063, D-064) is built too. Step 5, the Art & Gifts gallery (/art-and-gifts, D-065), is built; its WhatsApp buttons appear once admin → Settings has the number. Lighthouse mobile (local production build, simulated, 4 runs): 93, 96, 99, 99; accessibility 100, CLS 0; /en 91 in the same session. Step 6, picture storage (D-066), is built: whose-picture question, file rules, the consent rule on every file, uncached student pictures and the storage adapter (1026 unit tests; two migrations, `media_whose_and_card` and `media_storage_fields`, already on the shared database through push mode). A real upload was proven on the laptop on 30 Dec 2026 against the bucket `site-pictures`: one plain square (2400 px JPG with a made-up location) was stored as a 1600 px WebP with an 800 px copy and no hidden data; a visitor got 403 while it was marked a student's and 200 while ours; it still opened after a restart; Supabase's own address refused it; deleting it removed both files and the row. Not yet proven: uploads on Vercel (needs the four keys there and a push), or a picture opened by a real consent record (the integration tests cover it). No real student pictures until this branch is live: the live site shares the database and still runs the old open rule. Pushed 30 Dec 2026 (d987e76): GitHub CI green (run 52777420615: 1009 unit, 31 integration, 17 Playwright tests, build), after two setup faults fixed in 78bdadb and 29c71bd; the Vercel preview built but needs a Vercel login and has not been looked at. Merged as pull request 1 (d106f74) and live the same day: the main pages answer 200, no "[to confirm]" label, orders, consent records and files refuse visitors. Step 7 is under way on `r11-pictures`: photos on the two brand pages are in (D-067); four workbook covers are uploaded and live (pictures 2 to 5; the first real uploads, and Vercel serves them from the bucket); the empty cover boxes are replaced by a coloured title (D-068, on the branch). Still needed: covers for Drawing Workbook and Language Basics, better photos of the Tamil and red covers; twelve students' pages wait for the founder to say whose they are, and for consent records. Step 8, the clips (D-069), is built on `r11-pictures`: "Watch Maimoon write" on the home page, four silent clips, one at a time and only in view. Checked in Chrome on the local dev site: 1280, 820 and 390 px, light and dark, en/ta/hi, no sideways scroll; no clip file is requested before the section is reached; it pauses off screen; in Lite mode no clip is requested; types, lint and 1,029 unit tests pass. The owner said yes to the clips. Step 9, speed (D-070), is built: Lighthouse mobile on the local production build (simulated) /en 95 and 94, /ta 94, /hi 100, /en/workbooks 99, a workbook page 99, Art & Gifts 96; accessibility 100 and CLS 0 on all. The live site, still without this, measured 88 the same evening. Checked in Chrome: add to bag, drawer, bag page, a broken bag cookie, smooth scrolling on a computer and off on a touch screen; types, lint and 1,029 unit tests pass. Not checked: a real phone, Safari, the live site with these changes, CI on `r11-pictures`. Next: the human pushes `r11-pictures`.** Step 4's speed on /en (production builds alternated, Lighthouse mobile, simulated, 4 runs each): 90, 86, 86, 89 before and 90, 89, 88, 87 after; accessibility 100, CLS 0. Before that: **R10 (home: moving hero columns, flip cards, students' work, reviews, FAQ; docs/09) built, 6 Dec 2026: 11 commits, 30657bf…(this commit). Not yet pushed or run on GitHub CI.** Before that: **Redesign v2 (R9, docs/08) built, 3 Dec 2026: 12 commits, b13bc71…e5c209d. Pushed 3 Dec 2026; GitHub CI green (run 47087570800, after one rerun). Lighthouse mobile performance is below 90 on the home pages (see R9 below); a real-phone check and a PageSpeed run on the Vercel preview are next.** Before that: **Redesign phase R7 (content pages) built, 24 Nov 2026: 19 commits, 4a69757…(this commit). Not yet pushed or run on GitHub CI (its integration and Playwright tests run only there).** R6 is pushed and green on CI; its paper test still waits on the human. R5 is pushed and green on CI; its Razorpay test-mode check is postponed to a later combined test. R4 still waits on the human's phone scroll test. R2 is paused: steps 1–2 done; the hero still, scroll replay and Lite mode wait for a real handwriting recording.

`docs/05` replaces the customer-facing design in phases 3, 8 and 9 of `docs/03` and changes the order flow in phase 4. Decisions D-014 to D-021 record what changed.

## Redesign checklist (docs/05)

- [x] R0. Still mockups: `docs/mockups/home-v2.html` and `docs/mockups/invoice-v1.html`. Approved by the human on 14 Nov 2026 ("Approve both", given in the planning session and relayed here). These two files are the visual reference for R1 onwards; the hero button wording ("See the workbooks", "Find a class") and the line "Calligrapher · handwriting coach · tutor" were accepted with them.
- [x] R1. Tokens, type, shell (14 Nov 2026): tokens and radii, grain, Anek fonts, Settings global, /en /ta /hi routing and copy files, header, footer, language switch, placeholder, coming-soon pages. Lighthouse accessibility 100 on /en, /ta, /en/modern-kannamma; Tamil labels doubled at 360px break nothing.
- [~] R2. The handwriting hero: paused 20 Nov 2026 at the human's request until the recording exists. Done: handwriting maths (176a293), Handwriting global + GET /api/handwriting (daa478f). Built but NOT committed (awaiting review): the staff recorder at /tools/handwriting and POST /api/handwriting/save. A shareable recorder for the founder is a private Claude artifact (https://claude.ai/artifact/ThvCi57594Ge64chZf3KY8); she copies her strokes into WhatsApp. To do when the recording arrives: load it, then the still, the scroll replay, Lite mode and the R2 checks.
- [x] R3. The listing and product pages (20 Nov 2026): content in en/ta/hi; workbook fields, Courses and Batches with published-only access (reviewed); sample catalogue (`pnpm seed`); card, tabs, /workbooks, /courses; workbook and course pages with sticky buy box, pickers, batch picker, phone bottom bar; 308 from /shop. Keyboard tabs, Tamil at 360px (strings doubled), Lighthouse accessibility 100 on five pages.
- [~] R4. Home sections and scroll motion (20 Nov 2026): Home global in admin (staff-only); the eleven home sections, still, in the 6.2 order with placeholders and `[to confirm]` where content is missing; Lite mode before first paint; scroll motion (reel by scroll, promise word by word, stacking reasons, section entrances, Lenis, sliding tab pill); before/after slider. Section 14 items 4, 5, 6 checked; item 11 by `?lite=1` and the lite unit tests (the browser can't emulate reduced motion). First-load JS ~145 KB on /en (budget 170). Lighthouse mobile: /en perf 96 a11y 100, /ta perf 90–98 a11y 100, /en/workbooks perf 100 a11y 100. Left: the human scrolls it on a real Android phone.
- [~] R5. Bag, checkout and the two payment paths 🔴 (21–22 Nov 2026, ccc0b22…this commit). Built: migrations from now on (D-031); the order state machine with compare-and-set and history (D-035); Settings shipping charge (₹180, unconfirmed) and order-alert email; server price and shipping recompute; Orders, PaymentEvents and RateLimits collections with access tests; a Postgres rate limiter (D-033); the bag cookie, drawer, header count and /bag; checkout page and form (English-only name and address, D-034); POST /api/checkout (guest only, no login ever); Razorpay client through fetch with a CI-only fake (D-032); checkout and webhook signatures; verify route; webhook with event-ID dedupe and amount checks; Razorpay popup; the WhatsApp message builder; the order page with status, Pay now and "Confirming…"; staff actions and admin buttons (Mark as paid (UPI), Mark shipped, Mark delivered, Cancel); order emails after commit (Resend through fetch); daily reconcile job; "Find my order" (D-037); Playwright for both paths. `pnpm check`: 652 unit tests. Not yet verified: the CI run (integration tests, Playwright, migrations on an empty database) and the human's test-mode and phone checks below.
- [~] R6. Invoice and labels 🔴 (24 Nov 2026, 90b069d…2ed2ce8). Built: gap-free invoice numbers `PS/26-27/0001` taken in the paid transaction (D-040); seller details frozen at payment; Settings seller state and hidden GST fields, with GST refusing to switch on (D-039); the invoice model (only stored amounts, refuses sums that don't add up); the A4 sheet from the mockup (cut line 197 mm, labels 88 × 76 mm, long addresses step down); the customer invoice page by order or invoice link, rate-limited, "View invoice" on the order page; the invoice email on payment (both paths); the staff print page (Owner, Fulfilment); "Send invoice on WhatsApp" (fresh link, then a real link to tap) and "Send tracking on WhatsApp" in admin (D-041). Checked here: `pnpm check` (825 unit tests) every commit; three migrations read; `pnpm dev` probes (unknown tokens and anonymous staff → 404 with no-referrer and noindex; anonymous or cross-site invoice-link POST → 403); the sheet measured in the browser with sample data (210 × 297 mm, cut line 197.00 mm, boxes 88.00 × 76.00 mm, a usual 5-line address fits at full size). GitHub CI green on 2ed2ce8: 808 unit tests; migrations on an empty database, 49 of 49 tables with RLS; 9 invoice integration tests (numbering, races, rollback, April boundary, frozen seller, link rotation); 4 invoice Playwright flows (cut line 197 mm and 88 × 76 mm labels measured in Chromium, long address fits, customer copy without labels or phone, old invoice link stops working, anonymous 404/403, PDF-only without labels). Left: the paper test and a signed-in click on the admin buttons.
- [~] R7. Content pages (24 Nov 2026, 4a69757…this commit). Built: admin → Pages (Shipping, Refunds, Privacy, Terms and the two brand sentences) and the four policy pages; per-language reading with `lang="en"` on English fallback text (D-043); Consent records (Owner only) and Testimonials with the publish rule, withdrawal unpublishing and a second consent check at read time (D-042); /student-results with a course filter, and real stories and pairs on the home page (placeholders until any exist); the About global and /about; Blog (Posts) with /blog and /blog/[slug]; Enquiries (Owner, Fulfilment) and POST /api/contact behind a rate limit, a bot trap and Turnstile; /contact with WhatsApp, email and the new Settings **Area**, the form only once the Turnstile keys exist (D-044); docs/06 guidance on the admin fields; the rich-text editor's admin import map. Checked here: `pnpm check` (910 unit tests) every commit; seven migrations read (RLS on every new table); `pnpm dev` probes of every new page in en/ta/hi; 375 px Tamil screenshots of Privacy, Student Results and Contact; /api/contact answers 503 without keys and 400 on bad input; clean-worktree `pnpm build`. Not yet verified: CI (integration tests for the consent rule, withdrawal and deletion; Playwright for every page in three languages, the `lang="en"` fallback and the contact form switch); real content (no testimonials, posts or pages exist yet); the form with real Turnstile keys; Lighthouse on the new pages (R8).
- [ ] R8. Quality gate
- [~] R11. Creative refresh (docs/10; 30 Dec 2026, branch `r11-creative`). Steps 1 to 3 built: eleven skills in `.claude/skills/` (D-060); the wallpaper from Maimoon's paintings, home page only (D-059). Baseline on 59158cd, local production build, Lighthouse 13 mobile, /en, 3 runs, middle value: simulated 97, real throttling 87, accessibility 100, CLS 0; first-load JS 279 KB gzipped. With the wallpaper: simulated 95; real throttling 82 in one block of runs, so old and new builds were alternated (6 runs each): 80 and 80.5, no difference beyond the laptop's own drift; first-load JS 279 KB, page weight +35 KB, accessibility 100, CLS 0. (R10's simulated 78 was not reproduced today; compare only numbers taken the same way on the same day.) Checked: `pnpm check` (984 tests); 390 and 1440 px, light and dark; en/ta/hi at 360 px without sideways scroll; still under Lite mode and reduced motion; absent on bag and checkout; weakest text contrast on the pattern 6.9:1. Not yet verified: a real phone, Safari, CI. **Added at the owner's request, same day:** the light painted top section with Maimoon's lettering, flowers and twelve of her pieces in the columns (D-061), and the light/dark switch (D-062). Checked: `pnpm check` (993 tests); every kind of public page in dark at 1100 px; the switch by mouse and keyboard, kept after a reload and a language change; en/ta/hi at 360, 390, 768 and 1440 px; Lite and reduced motion (still lettering); printing is light from the dark theme. Speed on /en against 59158cd, old and new builds alternated on the same machine: real throttling 88 before and 90 after (averages of 6), simulated 92 to 93 before and 88 after (averages of 4: the real pictures replace empty boxes), accessibility 100, CLS 0, first-load JS 280 KB. Known: at 320 px the header takes a third row in English (as Tamil did before) and the page scrolls 6 px sideways, which it already did. **Found, not fixed (older than R11):** with six real browsers opening the home pages at the same moment, the local production build of 59158cd stops answering (all six over 12 s, two rounds in a row), and so does the new one at times; ten plain requests at once are fine, so the pages the links pre-load are suspected of using up the database connections (`pool` in `src/payload.config.ts` has no settings). Not checked on Vercel. Next: steps 4 to 9; for step 9, /en also downloads a 253 KB and a 51 KB font file after the first paint, probably for the Tamil and Hindi letters in the language switch.
- [~] R10. Home columns and student content (docs/09; 6 Dec 2026, 30657bf…this commit). Built: decisions D-055 to D-058; admin → Home page gets two hero columns of pictures (handwriting, drawings; up to 16 each, each marked Maimoon's own or a student's, a student's with a consent record that only the owner links) and a review summary (average, count, Google link); Testimonials gets the kinds Review and Work with their fields (two migrations); the read rules hide a student's hero picture, review or work without a website consent record, checked again at read time (unit tests, plus integration tests for reviews and works); the silk threads and the proof reel are gone; the night hero has the two columns drifting in opposite directions beside the lettering (rows above and below on phones; CSS only; paused on hover, off screen, under Lite mode and reduced motion); "Meet a few of our students" as flip cards (the child's work on the front, the parent's words on the back, never a photo; keyboard and Lite cross-fade); "Our students' work" with Handwriting and Drawing tabs and a picture dialog; "What parents say" with stars, Read more, Show more on phones, and the star badge only when both real numbers are entered; the FAQ as rounded cards with FAQPage data for real questions only; a ground-coloured strip above the sticky header. The same pieces on /student-results (reviews only once real ones exist). Placeholders everywhere until the founder uploads. Checked here: `pnpm check` every commit (979 unit tests at the end); 360 px and 1280 px; light and dark; en/ta/hi with Tamil and Hindi at 360 px; tabs by arrow keys, flip cards by Enter, FAQ one-open; `?lite=1` (columns still); sample reviews and FAQ items fed in locally (not committed, nothing written to the database) to check Read more, Show more, the badge, the review cards and the escaped FAQ data; clean-worktree `pnpm build`. Lighthouse mobile (local production build, same machine and method as R9): accessibility 100 on /en, /ta, /hi; performance with simulated throttling /en 78, /ta 70, /hi 74 (R9: 76, 69, 73), with real throttling /en 88, /ta 77, /hi 80 (R9: 77–88, noisy); CLS 0 to 0.003. Still under 90, as after R9: the columns cost nothing visible, and the lettering image is still the slow first paint. First-load JS 278 KB gzipped on /en (R9: 276 KB). Not yet verified: a real phone; GitHub CI (migrations, RLS, integration and Playwright run only there); the work picture dialog with a real upload.
- [~] R9. Redesign v2 (docs/08; 3 Dec 2026, b13bc71…this commit). Built: decisions D-045 to D-054 and the never-list; the new palette (night, dusk, cream, paper, ink, sun, coral, blue, mint, lilac, blush) with theme roles and a dark theme that follows the device; header with the MP Tutoring Academy and Modern Kannamma pills and a Drawing link; soft rounded cards, tabs, badges and buttons; the night hero with Maimoon's lettering taken from her video (`scripts/lettering/`, still image + reveal-order map), which writes itself once per visit in WebGL, with silk threads (Canvas 2D) from the pen tip, one shared animation loop and a quality governor that steps down and stops on slow frames; the lilac Drawing band with the painting board (four CC0 paintings, credit line, Next painting / Let it paint / Clear); Courses `subject` (one migration) and a third listing tab, Drawing; the home sections in the docs/08 order and the three-brands band (also on About). Effects load only with full motion (D-024 Lite rule unchanged, D-053), after load, a pause and an idle moment, as lazy chunks (hero 4.4 KB, board 3.9 KB gzipped); Lite gets the still lettering, no silk and a board that paints at once (D-054). Checked here: `pnpm check` (940 unit tests) every commit; clean-worktree `pnpm build`; 1280 px and 360 px, light and dark, en/ta/hi; Tamil at 360 px (header, tabs, hero, Drawing band, brands band); keyboard (header pills with the blue focus ring, tabs, board buttons by Enter); `?lite=1` in the production build (no hero chunk, no `lettering.webp`, board chunk only); no canvases on bag, checkout, contact, listing or policy pages. Lighthouse mobile (local production build, the same machine and method for both): accessibility 100 on /en, /ta, /hi; performance with simulated throttling /en 76, /ta 69, /hi 73 (pre-R9: 99, 94), with real throttling /en 77–87, /ta 88, /hi 67–87, noisy (pre-R9: 92, 93). The cost is the hero: its largest paint is now the lettering image instead of text, and the simulated run puts it at ~5.3 s on localhost's HTTP/1.1; one fix is in (7a7f91a: the still loads first, the effects start later and in small steps). First-load JS is 276 KB gzipped on /en, but it was already 275 KB before R9: the bag drawer brings zod to every page (an 88 KB chunk). GitHub CI green on e5c209d (run 47087570800): 77 unit test files and the build; migrations from an empty database including `subject`, RLS on every table, 24 integration tests, 17 Playwright flows. The first try failed only on downloading the Anek Devanagari font from Google Fonts during the build (fonts unchanged since R7); rerunning that job passed. Not yet verified: a real phone; PageSpeed on the Vercel preview.

## Build checklist (docs/03; phases 3, 8 and 9 are replaced by the redesign)

- [x] 0. Setup (GitHub repo private, CI green on GitHub; Vercel preview live, see phase 1 step 10)
- [~] 1. Walking skeleton: steps 1–7 and 9 done; step 8 (Sentry) built but not committed; step 10 (Vercel preview) done 21 Nov 2026: https://passionscribbles-32f9.vercel.app (Mumbai region, same Supabase database as local dev; checked: pages 200, /api/health ok, anonymous Users/Home/Settings/Handwriting reads 403, headers present). Every *.vercel.app address sends `X-Robots-Tag: noindex, nofollow`; the real domain never does. Vercel uses the Supabase transaction pooler (port 6543, D-029); the duplicate Vercel project is deleted
- [ ] 2. Content model and admin
- [~] 4. Shop and Razorpay 🔴 (order flow changed by D-016; built as R5, see above; the reconcile job runs daily, not every 15 minutes, on Vercel Hobby: D-036)
- [ ] 5. PDF workbooks 🔴
- [ ] 6. Courses, batches and the workbook bundle 🔴
- [ ] 6b. Customer accounts 🔴
- [ ] 7. International (USD, Razorpay International, PayPal) 🔴
- [ ] 10. Hardening, SEO and launch 🔴
- [ ] 11. Championship 🔴
- [ ] 12. MP Academy LMS and app (decide first)
- Later: 9. 3D layer (postponed by D-020)

## Done recently

- R10 home columns and student content (6 Dec 2026), commits 30657bf…(this commit). Not pushed; CI still to run.
- R9 redesign v2 (3 Dec 2026), commits b13bc71…e5c209d. Pushed, CI green; the real-phone check and PageSpeed on the preview still to do.
- R7 (24 Nov 2026), commits 4a69757…(this commit). CI run still to do.
- R6 (24 Nov 2026), commits 90b069d…2ed2ce8. Pushed, CI green; the paper test still to do.
- R5 (21–22 Nov 2026), commits ccc0b22…90b2731. Pushed, CI green; Razorpay test-mode checks postponed.
- R4 (20 Nov 2026), commits 3bd7dda…7cc7eb2 (phone check by the human still to do).
- R3 (20 Nov 2026), commits 81bd975…35f29a2.
- R1 (14 Nov 2026), commits 696eefb…eab5561. See the session log.
- R0 mockups approved (14 Nov 2026).
- Phase 1 (7 Nov 2026): staff roles (owner, editor, fulfilment) with access tests; minimal Products; home list and `/shop/[slug]`; `/api/health`; server-side checkout pricing stub; baseline security headers; Playwright shop test with a throwaway Postgres in CI; `zod` and `@sentry/nextjs` added (D-013).
- Phase 0 (7 Nov 2026): repo, Payload 3.93 + Next.js 16.3 starter, Tailwind 4 + shadcn/ui, CI, Supabase (Mumbai) connected.

## Next step

- Human: look at the R11 wallpaper, the new top section and the dark theme, and say go or what to change; then the AI does docs/10 steps 4 to 9.
- Human, for R11: the reference website link; the four storage keys in Vercel too (`S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`; the bucket and `.env.local` are done); consent records in admin for the students, parents and portrait clients to be shown.
- Human: push R10 when ready and report CI (two migrations: `home_hero_columns`, `testimonials_reviews_works`).
- Human: the R10 real-phone check below (Waiting on the human).
- Founder: the R10 uploads below (Waiting on the founder); they show on the live site only after the storage phase.
- Done 3 Dec 2026: R9 pushed (e5c209d, with 6b31c4d), GitHub CI green after rerunning the build job once (a Google Fonts download failure).
- Human: the R9 real-phone check below (Waiting on the human), and PageSpeed Insights (mobile) on the Vercel preview's /en, /ta and /hi after the deploy.
- AI: if PageSpeed on the preview is still under 90, choose with the human between starting the lettering on the first scroll or tap, a smaller still image, or accepting a lower score for the home page only; and slim the bag drawer's zod out of first-load JS (R8).
- Done 24 Nov 2026: R6 pushed (2ed2ce8), GitHub CI green (check and e2e).
- Human: on the preview (as Fulfilment), print one hard-copy order's sheet on A4 at 100% / Actual size; check the cut line is at 197 mm and each label is 88 × 76 mm with a ruler; cut it; read the TO label at arm's length. Note: every test order paid on the shared database uses up a real invoice number in FY 26-27 (see Follow-ups).
- Done 23 Nov 2026: R5 pushed, GitHub CI green (check and e2e), Vercel deployed 90b2731.
- Human: Razorpay test mode (see Waiting on the human), then place a test order on the preview with Razorpay's test card or UPI and check it ends "Paid"; open the WhatsApp button on an Android phone and check the message.
- Human: scroll the home page on an Android phone (R4 check, unchanged).
- Human: push R7 and report CI.
- AI: fix whatever CI finds in R7; then the storage phase (Payload's S3 adapter for public images and the private bucket, before content goes in on the live site), R8 (quality gate), or R2 once the recording arrives.

## Waiting on the human

- R10, on a real phone, on the Vercel preview after the push:
  1. /en: a row of handwriting placeholders above the lettering and a row of drawing placeholders below the buttons, sliding slowly in opposite directions; the lettering still writes itself. On a laptop, the two columns beside it drift up and down and stop while the mouse is over them.
  2. "Meet a few of our students": tap a card, it turns over; tap again, it turns back. Swipe the row; the arrows move it.
  3. "Our students' work": the Handwriting and Drawing tabs switch.
  4. "What parents say" shows three placeholders and no star badge (no reviews yet).
  5. FAQ: one question open at a time.
  6. Scroll down fast: nothing from the page shows above the floating header.
  7. Reduce Motion or `?lite=1`: the columns and rows stand still; cards cross-fade instead of turning.
  8. /ta and /hi: nothing cut off in the rows, cards, tabs or FAQ.
- R10: the Tamil and Hindi wording for the new sections (flip hints, works tabs, reviews) is an AI draft for the native readers.
- R9, on a real Android phone (Chrome) and, if possible, an iPhone (Safari), on the Vercel preview:
  1. /en: the still lettering shows at once; after about two seconds it writes itself in cream with a warm sun edge, once per visit (reload in the same tab: no rewrite). Silk threads trail the pen and drift.
  2. Scroll the whole home page: smooth, no stutter, no sudden jumps; the header pills stay on their own row.
  3. Drawing band: scribble with a finger; the page must not scroll while drawing on the board. Next painting, Let it paint and Clear work; the credit line changes.
  4. Turn on dark mode in the phone settings and reload: the page turns night-coloured and every text is readable.
  5. Turn on "Remove animations" / Reduce Motion (or open `?lite=1`): no writing and no silk; the still shows; the board still paints, at once.
  6. /ta and /hi: nothing cut off or overlapping in the header, the hero, the tabs and the Drawing band.
  7. Battery and warmth: leave the home page open for two minutes; the phone shouldn't get warm (the effects stop when off screen and step down on slow frames).
- R9: if any of the three D-053 defaults should change (Lite rule, where Drawing links, dark theme following the device), say so.
- R9: the founder's drawing course outline (the band's three sample steps are hidden until then, D-064; to bring them back, see `src/components/home/drawing-band.tsx` before this change) and the first drawing course in admin (Courses → Subject: Drawing).

- R7: a free Cloudflare account → Turnstile → add the site; put `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in `.env.local` and in Vercel. Until then /contact shows WhatsApp and email only.
- R7: once storage exists (next phase), the founder can add consent records, testimonials, posts, the About story, the four policies and the brand sentences (docs/06 steps 3, 7, 11).

- R5, Razorpay dashboard in **Test mode**: generate the test key ID and secret; add a webhook to `https://passionscribbles-32f9.vercel.app/api/webhooks/razorpay` with a secret you generate, events `payment.captured`, `payment.failed`, `refund.processed`; set payment capture to automatic.
- R5, settings: put `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` and `SITE_URL` in `.env.local` and in Vercel; `CRON_SECRET` in Vercel only. Check Vercel Deployment Protection lets Razorpay reach the webhook URL.
- R5, optional: a Resend account, then `RESEND_API_KEY` and `EMAIL_FROM` (until the domain is verified, Resend only delivers to the account's own address). Without them, emails are skipped and logged by subject.
- R5, admin → Settings: the WhatsApp number (switches on Pay on WhatsApp), the order-alert email, and the shipping charge once the founder confirms ₹180.
- R5, admin: once the Owner account exists, try the order buttons on a test order; make one Fulfilment user and check they don't see Cancel.
- R5, ask the founder: is international payment active on her Razorpay account (phase 7)? Are English-only name and address fields fine (D-034)? Pay before WhatsApp opens (D-016, to confirm)?
- The R4 phone scroll test (see Next step).
- Fill admin → Home page (promise paragraph, three reasons, featured offer, Maimoon's portrait and story, FAQ); until then those parts are not shown (D-064).
- The handwriting recording (send the copied text from the shared recorder); then R2 resumes.
- Review of the parked recorder code (src/app/(tools), src/app/api/handwriting/save, src/components/handwriting, src/lib/handwriting/save.ts, its test, src/content/copy/tools.ts).
- A native Tamil reader and a native Hindi reader for `src/content/copy/ta.ts` and `hi.ts` (AI drafts).
- Fill admin → Settings (WhatsApp number, email, social links, seller name, FROM address and its new State field, label phone) when the founder form comes back, and before any real order is paid: invoices freeze the seller details at payment (D-040).
- Review and commit (or drop) the Sentry step from phase 1: `src/instrumentation.ts`, `src/lib/sentry-scrub.ts`, `tests/unit/lib/sentry-scrub.test.ts`.
- `git push` for new commits (the AI does not push). The repo is now https://github.com/MaimoonPrince/passionscribbles (D-027); main was pushed up to d5b2e74 on 20 Nov 2026. In this terminal, git may still offer the saved Techmyst login: if a push is refused, run `gh auth setup-git` once while MaimoonPrince is the active `gh` account.
- Create the first Owner account at http://localhost:3000/admin.
- Sentry project DSN in `.env.local` (`SENTRY_DSN=...`), if Sentry stays.
- Hosting choice before launch (D-019, to confirm).

## Waiting on the founder

- R10 uploads, all through admin (they appear on the live site after the storage phase):
  - Admin → Home page → Hero columns → Handwriting: 8 to 16 pictures, 3:4 (tall), 900 × 1200 px, WebP or JPG, each labelled Before, After or Handwriting and marked Maimoon's own or a student's. At least 4 that may be shown, or the column keeps its placeholders.
  - Hero columns → Drawings: the same, 8 to 16 pictures, 3:4, 900 × 1200 px.
  - A student's picture needs a consent record for this website (the owner links it); without one it stays hidden.
  - Testimonials → Quote, with the work picture (4:5, 1200 × 1500 px) and the parent's words: the flip cards.
  - Testimonials → Work (4:5, 1200 × 1500 px, Handwriting or Drawing) and Before/after pairs (4:3, 1600 × 1200 px): "Our students' work".
  - Testimonials → Review: the review text exactly as written, stars, date, where it came from (Google, WhatsApp, other) and its link; each with a consent record.
  - Admin → Home page → Review summary: the real average and number of reviews from the Google profile, and its link. The badge shows only when both numbers are filled.
  - Crop out children's names unless the consent covers them; never a child's face in these places.

- R11, now hidden or marked on the site until it is filled in (D-064):
  - Admin → Settings: the WhatsApp number, email and area. **Contact says "the quickest way to reach us is WhatsApp" but has no number or email yet**, and the Art & Gifts buttons need the number too.
  - Admin → Products and Courses: confirm each price (tick **Price confirmed**); until then it says "Price may change". Pages, writing style, ages, what's inside and who it's for are missing on most workbooks.
  - Admin → Courses → Drawing Classes: set **Subject** to Drawing, so it moves to the Drawing tab, which says 0 today.
- R7: the four policy texts (Shipping, Refunds, Privacy, Terms), ideally checked by someone qualified; her longer About story and one line for each brand; the area line for Contact (e.g. "Mogappair, Chennai"); testimonials, each with a real consent record. [all to confirm]

- R6, for the invoice: the seller name (her own name or "Passion Scribbles"), the FROM address, the label phone and the invoice email (form Q1–Q5); the invoice prefix `PS` and numbering from 0001 in FY 26-27; the thank-you line "Thank you for learning with Passion Scribbles."; whether an English-only invoice is fine. [all to confirm]
- R6, ask her chartered accountant: how long invoices must be kept, and whether a refund needs a credit note while she is not GST-registered.

- The details form: `docs/07-founder-form.md` (business details, numbers, workbooks, courses, shipping, her words, testimonials with consent, decisions).
- The handwriting recording (`docs/06`, step 2) and her logo files.

## Blockers

- (none)

## Follow-ups noticed (not done)

- `.env.example` has uncommitted edits holding real secret keys. Never commit it like that: move the values to `.env.local` and Vercel, blank the example, and replace the keys.
- GraphQL (/api/graphql) answers 500 for everyone since R7: the consent records' field `where` clashes with a built-in type name. Nothing leaks and the site doesn't use it; either rename the field (a migration) or switch GraphQL off.
- R10: the Home `proofReel` field is no longer shown; retire it in a later migration.
- R10: every hero column picture loads lazily (the plan said the first two eagerly); the lettering stays the page's first image. Revisit if the columns look empty for a moment on phones.
- R10: no integration test for the hero column pictures (Media uploads aren't available in the integration tests); the rule is unit-tested in `tests/unit/content/hero-columns.test.ts`.
- R10: the works gallery's picture dialog was not tried with a real picture (none uploaded yet).
- R10: the Hindi headings use both छात्र (flip cards) and विद्यार्थी (works); the native reader can pick one.
- R10: the migration `testimonials_reviews_works` down step fails while Review or Work rows exist (the enum can't shrink); delete them first if it ever has to be rolled back.

- R9: Lighthouse mobile performance under 90 on the home pages (see R9 above); first-load JS 276 KB against the 170 KB budget, mostly from before R9 (the bag drawer's zod chunk, 88 KB).
- R9: the Anek width axis (docs/08) was not added; the headings use the existing weights.
- R9: the proof reel is still two rows; docs/08 asks for one.
- R9: the lettering tilts with the pointer only; tilting with the phone's angle (device orientation) was not built.
- R9: the parked recorder (uncommitted) still uses the old colour names; it will fail the no-raw-colours test and type checks if committed as is.
- R9: `public/grain.webp` and `scripts/make-grain.mjs` are no longer used (the grain overlay is gone); remove them in a later chore.
- R9: the Tamil and Hindi Drawing band, header and brands wording are AI drafts for the native readers.
- R9: no drawing courses exist yet, so the Drawing tab shows its empty message.
- R9: the `subject` column was added to the shared Supabase database by the dev server's push mode; the committed migration runs for real only on CI and future databases.
- R9: CI's build downloads the Anek fonts from Google Fonts and failed once when that download broke; if it happens again, serve the fonts from the repo (`next/font/local`).

- R7: uploaded images (blog covers, testimonial photos, portrait) don't persist on Vercel until the storage phase (D-023); content should go into admin only after it.
- R7: the private PDF field and the consent evidence upload wait for the private bucket (same phase).
- R7: on the before/after placeholders the Tamil "Before" label is cut by the slider at two columns (seen at 375 px; the same on the home page since R4).
- R7: a seventh migration (Settings **Area**) was added beyond the six planned, so the Contact page never shows the seller's street.
- R7: the first rich-text fields needed the admin import map regenerated (d6963ab); without it, admin couldn't edit those fields on Vercel.
- R7: the Tamil and Hindi wording for policies, About, Student Results, Blog and Contact are AI drafts for the native readers.
- R7: not checked in a signed-in admin: the consent and testimonial screens, the Owner-only Published tick, the Pages, About and Blog editors (component and access tests only).

- R6: test orders paid on the shared database (local dev and the Vercel preview) take real invoice numbers in FY 26-27. Before launch, production needs its own database (already listed below); otherwise resetting the counter means deleting data, which needs the human's yes.
- R6: the plan's integration test "a product price change leaves the invoice unchanged" became a unit test: the invoice model takes no product or price input at all (tests/unit/invoice/model.test.ts).
- R6: eight parallel payments (not ten) in the integration race test, to stay inside the database pool of ten connections.
- R6: the invoice page sends Next.js's own no-store header for dynamic pages; no extra Cache-Control rule was added (Next.js overrides it on pages). Check the header on the preview.
- R6: test orders already paid before R6 have no invoice number and are not backfilled; their invoice pages answer 404.
- R6: the admin buttons were checked by component tests only; nobody has clicked them in a signed-in admin yet (the human, with the Owner or Fulfilment account).
- R6: the Tamil and Hindi invoice email, "View invoice" and WhatsApp invoice/tracking messages are AI drafts for the native readers.

- Optional, human: Supabase → Project Settings → Data API, switch it off (or remove `public` from exposed schemas). The site never uses it; RLS already blocks it (D-038).
- docs/06 step 6 used to name a free-shipping amount and a dispatch time in Settings; neither exists yet. Build them (or drop them from docs/06) by R7.
- `checkout-form.tsx` is 166 lines (guideline ~150); the payment cards could move to their own component.
- Turnstile on checkout and on "Find my order": the contact form has it now (D-044); checkout and find-my-order still rely on rate limits only. Add it there once the keys exist.
- Course "Add to bag" stays disabled until phase 6; there is no Playwright check for it because CI has no course.
- First-load JS was not re-measured after the bag drawer joined every page (R8 bundle check).
- The order list in admin shows totals in paise; a rupee column would read better.
- Sentry is still uncommitted, so payment errors reach only the logs.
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

## R5 self-check (docs/05 section 15)

- Not built from the brief: course enrolment in the bag (phase 6); international shipping and USD (phase 7); Turnstile (R7); PDF download (phase 5). Instead: India only, workbooks only, rate limits.
- Numbers chosen: shipping ₹180 per order with a hard copy (unconfirmed); limits 20 checkouts / 10 min / IP, 30 verifies, 60 status checks, 120 quotes, 5 + 3 find-my-order per hour; unpaid online orders cancelled after 24 h; order page checks for ~30 s; Razorpay cap ₹5,00,000.
- Packages added: none (D-033).
- Handwriting: unchanged (placeholder recording still in use).
- Motion on a timer: none added. The order page polls the server while confirming a payment; that is a network check, not motion.
- Radii and colours: only the three radii and the ten tokens; the Razorpay popup is themed with the slate token; admin styles use Payload's own theme variables.
- `[to confirm]` and placeholders: no new ones.
- Personal data in URLs: none. The order page address holds only the private token; the WhatsApp message carries code, items, total and payment line only; order pages send no referrer.
- Tested on a real phone: nothing yet. Desktop and emulated 360 px only (bag drawer, checkout, find-my-order in Tamil).
- Human next: push and report CI; Razorpay test mode; WhatsApp on a phone.

## Session log

| Date | Phase / step | What happened | Checks run | Commit |
|---|---|---|---|---|
| 2026-12-30 | R11, owner's requests | Light painted top section with Maimoon's own art (D-061); light/dark switch on every page (D-062) | `pnpm check` (993 tests); production build; screenshots en/ta/hi, 360 to 1440 px, both themes; mouse, keyboard, reload, language change, print; Lite and reduced motion; Lighthouse alternated with the old build | branch `r11-creative` |
| 2026-12-30 | R11 steps 1–3 | Baseline; eleven skills (text only); wallpaper from Maimoon's paintings on the home page | `pnpm check` (984 tests); clean-worktree `pnpm build` before and after; Lighthouse mobile, simulated and real throttling, plus alternating runs; screenshots at 390 and 1440 px, light and dark; Lite, reduced motion, en/ta/hi | branch `r11-creative` |
| 2026-12-06 | R10 | Home: decisions D-055 to D-058; hero column pictures and review summary (Home); review and work kinds (Testimonials); consent read rules; silk and proof reel removed; moving hero columns; flip cards; students' work tabs; reviews and star badge; FAQ cards with FAQPage data; header strip; the same pieces on Student Results | `pnpm check` every commit (979 tests); 360/1280 px, light and dark; en/ta/hi, Tamil and Hindi 360 px; keyboard; `?lite=1`; local sample data for reviews and FAQ (not committed); clean-worktree `pnpm build`; Lighthouse mobile ×3 languages, simulated and real throttling; first-load JS | 30657bf…(this commit) |
| 2026-12-03 | R9 | Redesign v2: decisions, palette and dark theme, header pills, cards and tabs, video lettering, WebGL writing with a quality governor, silk, painting board, Courses subject and Drawing tab, home order and brands band, hero performance fix | `pnpm check` (940 tests) every commit; GitHub CI green (run 47087570800, one rerun); clean-worktree `pnpm build`; first-load JS and chunk sizes measured; Lighthouse mobile ×3 languages, simulated and real throttling, against a pre-R9 build; 360/1280 px, light and dark; Tamil 360 px; keyboard; `?lite=1` in production | b13bc71…e5c209d |
| 2026-11-24 | R7 | Pages and policy pages, language fallback with lang, consent records, testimonials with the publish rule, Student Results, About, Blog, Enquiries and the contact endpoint, Contact page, field help, docs/06 | `pnpm check` (910 tests) every commit; migrations read; `pnpm dev` probes in en/ta/hi; 375 px Tamil screenshots; clean-worktree `pnpm build`; CI not yet run | 4a69757…(this commit) |
| 2026-11-24 | R6 CI | R6 pushed at the human's request; CI green | GitHub CI run 45437353490: check (808 unit tests, build) and e2e (migrations, RLS 49/49, 19 integration tests, 11 Playwright tests) | (this commit) |
| 2026-11-24 | R6 | Invoice numbers in the paid transaction, frozen seller, hidden GST fields, invoice model, A4 sheet and labels, customer invoice page, invoice email, staff print page, WhatsApp invoice and tracking buttons, Playwright checks | `pnpm check` (825 tests) every commit; migrations read; `pnpm dev` probes; sheet measured in the browser with sample data; clean-worktree `pnpm build`; CI green after the push | 90b069d…2ed2ce8 |
| 2026-11-23 | Security | R5 pushed (CI green, Vercel deployed); row level security on all 48 tables (D-038) | `pnpm check` (653 tests), migration reviewed (48 ENABLE only), live SQL count 48/48, anon REST reads empty, live and local pages 200 | 99785c3…(this commit) |
| 2026-11-22 | R5 | Bag, checkout, Razorpay India, Pay on WhatsApp, order page, staff actions, emails, reconcile job, find my order, Playwright for both paths | `pnpm check` (652 tests) every commit; live route probes on `pnpm dev`; 360 px Tamil for drawer, checkout, find page; CI not yet run | ccc0b22…(this commit) |
| 2026-11-21 | Phase 1 step 10 | Vercel preview live; noindex on *.vercel.app; commits authored as MaimoonPrince; database connection limit fixed by the transaction pooler | `pnpm check`, live page/health/header/403 probes, Supabase pooler logs | 6eaac84…(this commit) |
| 2026-11-20 | R4 | Home global, home sections, Lite mode, motion maths, scroll motion, Lenis, tab pill, before/after slider | `pnpm check` (208 tests), clean-worktree build, first-load JS measured, Lighthouse mobile ×3 (+2 reruns), 360px Tamil, keyboard tabs and slider, `?lite=1` | 3bd7dda…7cc7eb2 |
| 2026-11-20 | R3 | Localization, catalogue fields, courses/batches, seed, listing, product pages, 308 | `pnpm check` (166 tests), clean-worktree build, live access probes, keyboard, 360/1280px, doubled Tamil, Lighthouse a11y 100 ×5 | 81bd975…35f29a2 |
| 2026-11-14 | R1 | Tokens, grain, fonts, Settings, i18n routing, shell, placeholder, coming-soon pages | `pnpm check` (85 tests), build, live route/403 checks, 360/1280px, doubled-Tamil test, Lighthouse a11y 100 ×3 | 696eefb…eab5561 |
| 2026-11-14 | R0 | Still mockups for home and A4 invoice; approved | Colour/radius audit, 360 px + 1280 px, headless Edge print to A4 PDF | (this commit) |
| 2026-11-07 | Phase 1 | Roles, products, pages, health, checkout stub, headers, e2e | `pnpm check` (44 tests), build, live route checks | 5c83e9d…244cfb0 |
| 2026-11-07 | Phase 0 | Repo, starter, Tailwind/shadcn, CI file, Vercel region; Supabase connected | `pnpm check`, `pnpm build`, `/admin` opens on Supabase | fde3f71…caebab0 |
