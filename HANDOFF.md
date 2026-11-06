# Passion Scribbles: project handoff (read this first)

Moved here on 6 Nov 2026 from a chat that started inside an unrelated project. Everything you need is in this file, in `docs/` and in `assets/reference/`.

## Who is who
- **The user** is a developer/consultant who will build the site with AI coding tools ("vibe coding"). They want a Karpathy-style AI workflow.
- **The founder** is Maimoon Prince (she/her). She's a calligrapher, artist, handwriting coach, tutor and women's empowerment mentor in Mogappair West, Chennai. Socials: @passion_scribbles (art), @maimoonprince (empowerment), @mp_tutoringacademy (learning).

## The three brands
1. **Passion Scribbles**: the parent brand and main company. Its established product is handwriting practice workbooks plus courses (English, Tamil, Hindi; straight and slanting styles; calligraphy and hand-lettering). It's expanding into TNPSC books and courses.
2. **MP Tutoring Academy**: tutoring up to Grade 12 (all boards), subject coaching for Grades 9–12, Hindi Prachar Sabha exam coaching, TNPSC/UPSC counselling, spoken English soon. Will later grow into an LMS and an app.
3. **Modern Kannamma** (this spelling): women's empowerment and entrepreneurship training, clarity sessions, community events.

## What the current site really is (checked 6 Nov 2026)
- passionscribbles.com runs **OpenCart** (not WordPress) with a "Plaza" template, and it's still mostly the template's demo content. The banner sells "Anti-Oxidant Marine Face Creams", the products are the demo "Apple Cinema 30"" / "Canon EOS 5D" in USD, the tab title is "Your Store", and the footer has a fake helpline. The theme loads jQuery 2.1.1.
- The only real content is the founder's story on the home page ("From a Whisper to a Symphony": mom of two, BA Tamil Literature, MPA, DCA; calligrapher, illustrator, graphic designer, handwriting coach; workbooks for English/Tamil/Hindi; Faux & Brush Calligraphy workbook; Clarity Call Sessions).
- Sales today are manual: UPI or bank transfer, then a payment screenshot on WhatsApp. **Don't put raw bank or UPI details on the new site.** Razorpay only.

## 3D design references (for ideas only, never copy)
- https://promptbase.shop/demos/lanternhare/: night sky, connect-the-stars game, flip-through picture book
- https://promptbase.shop/demos/nudge/: pixel buddy character that reacts to your actions
- https://promptbase.shop/demos/ada-okafor/: big editorial founder portrait, draggable speaking strip
- https://promptbase.shop/demos/presswork/: drag the print to misregister its ink layers, loupe on hover

What they share: **one signature interaction per site that only makes sense for that business**, with calm pages around it. Ideas proposed for this site:
- "Trace to begin" hero: trace a letter on ruled notebook paper, with ink that flows like a calligraphy nib
- A 3D spiral workbook you can flip to see real sample pages
- A before/after handwriting slider
- Modern Kannamma: a kolam that draws itself from dots as women join or events happen (confirm the motif with the founder)

Light fallback for cheap phones, one heavy effect per screen, and respect `prefers-reduced-motion`.

## Reference images (`assets/reference/`)
- `before-after-handwriting.webp`: a child holding "Before" and "After" notebooks (proof of results)
- `workbook-kit-packaging.jpg`: Handwriting Workbook and "Creative Learning English-Vinglish Workbook by Maimoon Prince" in the kit, with a personalised name bookmark, pencil, thank-you card and brand badges
- `mp-academy-classes-poster.jpg`: MP Tutoring Academy poster in gold and dark green (prices below)

## Courses and prices as given (all must be editable in admin; several conflict, so confirm with the founder)
- **Poster:** Handwriting classes (English/Tamil/Hindi) ₹2,499/month, 3-month course · Language & Academic Basics (English/Tamil/Maths/Hindi) ₹2,299/month, 3 months · Drawing ₹1,499/month, 3 months · 3 classes/week, 1.5 h each, alternate days, online and offline. Workbooks are mandatory: English Handwriting ₹1,800, Tamil Handwriting ₹1,800, Drawing ₹1,600, Language Basics ₹1,600 each.
- **Phonics Launchpad: English Basics (Read & Write Fluent):** 2 months, 4 phases (letter sounds/CVC → blends, digraphs, long vowels → sight words, sentences, punctuation → fluency passages, dictation, story writing, final assessment). Course fee ₹2,299 (not clear if per month or total) + mandatory 92-page printed workbook ₹1,599. Includes a reading fluency workshop. Tue/Thu/Fri or Mon/Wed/Fri, 6:30–8:00 pm.
- **Kids Handwriting cum Hand-Lettering Workshop:** 2-month package, ₹2,499 each month; Tue/Thu/Fri; online and offline. Workbook 1 hard copy (straight + slanting) ₹1,800 · Workbook 2 hard copy (one style) ₹1,500 · Workbook PDF ₹1,299 · packing and shipping ₹180. The kit has a ~70-page workbook, pencil, eraser, ruler, tracing sheets, rainbow name card, sketch pens and freebies. The listed benefits of handwriting can feed the copy.
- Current policy: fees paid before class starts, non-refundable. A refund/cancellation policy is already live on her Razorpay account.

## The user's answers (final decisions)
- **Structure:** one site on passionscribbles.com; MP Tutoring Academy and Modern Kannamma are sections inside it for now (separate sites later).
- **Logo:** Passion Scribbles has one; a brand refresh may come soon.
- **Languages:** English, plus Tamil and Hindi where needed, with a UI language switch.
- **Audience:** Chennai parents, NRI parents and schools. Prices differ by region.
- **Phones:** yes to a lighter fallback.
- **Day-one sales:** workbooks (hard copy + PDF) and course enrolments. Leave room for more product types later.
- **Razorpay:** account active under the founder's name, refund policy in place. International: both Razorpay International and PayPal; physical workbooks ship abroad too.
- **Shipping rates/courier:** unknown for now, so make them editable.
- **PDFs:** auto-download after payment, watermarked with the buyer's details.
- **Courses:** batch picker with seat limits shown.
- **LMS/app:** a later phase. TNPSC/UPSC (and spoken English) will go through a dedicated MP Academy LMS/app.
- **Admin:** yes. The founder adds blogs, events and testimonials herself.
- **Testimonials:** many exist; only use the ones with consent.
- **Modern Kannamma:** story + events page for now, expanded later.
- **Stack:** the user asked for the safest, most secure option after weighing every angle. **Decision written up in `docs/01-tech-stack-and-security.md`:** Next.js + Payload CMS 3 + Postgres on Supabase (Mumbai) + Razorpay/PayPal hosted checkout, on Vercel Pro (Mumbai). Shopify is the runner-up.
- **Budget:** ₹5,000–8,000/month. No target date given.
- **Build method:** AI coding with a master prompt + phase prompts, using the Karpathy technique: think before coding, simplicity first, surgical changes, goal-driven checks, small diffs the human reads, commit after each green step, end-to-end skeleton first, low autonomy for payments/auth.
- **Scale-up:** all three school models (sell workbooks to schools, in-school programmes, teacher licensing/franchise). Partners and sponsors welcome; the founder is willing to appear on Reels and YouTube.
- **Competition:** not called "Spell Bee". **Handwriting + memory testing**, Chennai first then scale, online and offline, paid entry with certificates and prizes.
- **12-month ambition:** ₹12 crore revenue / 50 lakh students reached. Treat this as a stretch target and show the honest maths (for example, ₹12 Cr ≈ 1 lakh paid workbooks at ~₹1,200 ≈ 400 schools × 250 students).

## Deliverables
- [x] `docs/01-tech-stack-and-security.md`: options compared, recommendation, costs, security plan, migration
- [x] `docs/02-master-prompt.md`: the full build prompt (brand architecture, sitemap, design direction per brand, data model, shop/courses/batches/region pricing, Razorpay + PayPal, PDF watermarking, i18n, admin roles, testimonial consent, performance budget and device tiers, SEO, acceptance criteria)
- [x] `docs/03-phase-prompts.md`: phase-by-phase prompts (setup → skeleton → content model/admin → 2D design system → shop + Razorpay → PDFs → courses/batches → international → content sections → 3D layer → hardening/SEO/launch → championship → LMS later), each with goal / build / don't / done-when checks
- [x] `CLAUDE.md` / `AGENTS.md` for the new repo: Karpathy rules + security rules + conventions, plus `PROGRESS.md` and `DECISIONS.md` starters. Phase 0 (6 Nov 2026) made this folder the repo, so they now sit at its root.
- [x] `docs/04-growth-playbook.md`: school programmes, teacher licensing (Modern Kannamma women as certified coaches is the flywheel linking the brands), the handwriting + memory championship (original name ideas + trademark check, age categories, rounds school → zone → city → state → national, judging rubric, anti-cheating for online rounds, fees, QR-verifiable certificates, sponsors), brand architecture, content pillars and promotion calendar, 12-month milestones with base and stretch numbers

## How to use these files (in this order)
1. **Founder first:** send her the "Confirm with the founder" list in `docs/02-master-prompt.md` section 21, and the "next 30 days" list at the end of `docs/04-growth-playbook.md`.
2. **Read once:** `docs/01` (why this stack), then `docs/02` (what the site does).
3. **The repo:** this folder is the repo (set up in phase 0 of `docs/03-phase-prompts.md`).
4. **Build phase by phase:** fresh AI session each time, paste the standard opening plus one phase block, approve the plan, review each small diff.
5. **Keep in step:** the AI updates `PROGRESS.md` and `DECISIONS.md` after each step; founder answers become admin settings, not code changes.
6. **Growth work runs alongside:** `docs/04` sets the school, coach and championship timeline; the website launch is planned for March 2027.

## Ground rules
- Ask before anything that costs money, creates accounts or sends messages.
- Plain-English explanations; the user will pass things on to the founder.
- Never copy the reference demos or any other brand's look.
